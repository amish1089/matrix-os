import { useEffect, useRef, useState } from "react";
import { useGraph } from "../engine/store";
import type { GraphNode } from "../engine/graph";

const FOLDER_COLORS: Record<string, string> = {
  raw: "#ffb86b",
  wiki: "#7afcff",
  outputs: "#00ff9c",
};

const SIZE = 280;

interface SimNode extends GraphNode {
  vx: number;
  vy: number;
  fx: number;
  fy: number;
}

function useForceGraph(
  rawNodes: GraphNode[],
  edges: { from: string; to: string }[],
) {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const simRef = useRef<SimNode[]>([]);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (rawNodes.length === 0) {
      setPositions({});
      return;
    }

    // Initialise or carry over previous positions
    const prev = new Map(simRef.current.map((n) => [n.id, n]));
    simRef.current = rawNodes.map((n) => {
      const p = prev.get(n.id);
      // Place new nodes on a circle to avoid initial pile-up
      const angle = (rawNodes.indexOf(n) / rawNodes.length) * Math.PI * 2;
      return {
        ...n,
        fx: p ? p.fx : 0.5 + Math.cos(angle) * 0.35,
        fy: p ? p.fy : 0.5 + Math.sin(angle) * 0.35,
        vx: p ? p.vx * 0.5 : 0,
        vy: p ? p.vy * 0.5 : 0,
      };
    });

    const edgeMap = edges.map((e) => ({
      a: simRef.current.findIndex((n) => n.id === e.from),
      b: simRef.current.findIndex((n) => n.id === e.to),
    })).filter((e) => e.a !== -1 && e.b !== -1);

    let alpha = 1.0;

    const tick = () => {
      const nodes = simRef.current;
      if (!nodes.length) return;

      alpha *= 0.97; // cooling
      if (alpha < 0.001) {
        // Snap final positions
        const snap: Record<string, { x: number; y: number }> = {};
        nodes.forEach((n) => { snap[n.id] = { x: n.fx, y: n.fy }; });
        setPositions(snap);
        return;
      }

      // Repulsion between all pairs
      for (let i = 0; i < nodes.length; i++) {
        for (let j = i + 1; j < nodes.length; j++) {
          const dx = nodes[j].fx - nodes[i].fx;
          const dy = nodes[j].fy - nodes[i].fy;
          const dist2 = dx * dx + dy * dy + 0.0001;
          const force = (0.003 * alpha) / dist2;
          nodes[i].vx -= dx * force;
          nodes[i].vy -= dy * force;
          nodes[j].vx += dx * force;
          nodes[j].vy += dy * force;
        }
      }

      // Attraction along edges
      for (const { a, b } of edgeMap) {
        const dx = nodes[b].fx - nodes[a].fx;
        const dy = nodes[b].fy - nodes[a].fy;
        const dist = Math.sqrt(dx * dx + dy * dy) + 0.001;
        const target = 0.18;
        const force = (dist - target) * 0.04 * alpha;
        nodes[a].vx += (dx / dist) * force;
        nodes[a].vy += (dy / dist) * force;
        nodes[b].vx -= (dx / dist) * force;
        nodes[b].vy -= (dy / dist) * force;
      }

      // Gravity toward centre
      for (const n of nodes) {
        n.vx += (0.5 - n.fx) * 0.012 * alpha;
        n.vy += (0.5 - n.fy) * 0.012 * alpha;
      }

      // Integrate + dampen + clamp
      for (const n of nodes) {
        n.vx *= 0.82;
        n.vy *= 0.82;
        n.fx = Math.max(0.04, Math.min(0.96, n.fx + n.vx));
        n.fy = Math.max(0.04, Math.min(0.96, n.fy + n.vy));
      }

      // Emit positions every frame
      const snap: Record<string, { x: number; y: number }> = {};
      nodes.forEach((n) => { snap[n.id] = { x: n.fx, y: n.fy }; });
      setPositions(snap);

      rafRef.current = requestAnimationFrame(tick);
    };

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    rafRef.current = requestAnimationFrame(tick);

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [rawNodes.length, edges.length]); // re-run only when topology changes

  return positions;
}

export function GraphPanel({ onOpen }: { onOpen: (id: string) => void }) {
  const graph = useGraph();
  const [hover, setHover] = useState<string | null>(null);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const dragging = useRef<{ nodeId: string; ox: number; oy: number } | null>(null);
  const panning = useRef<{ ox: number; oy: number; px: number; py: number } | null>(null);

  const positions = useForceGraph(graph.nodes, graph.edges);

  const px = (x: number) => x * SIZE * zoom + pan.x;
  const py = (y: number) => y * SIZE * zoom + pan.y;

  // Wheel zoom
  const onWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? 0.9 : 1.1;
    setZoom((z) => Math.max(0.4, Math.min(4, z * delta)));
  };

  // Pan on background drag
  const onSvgMouseDown = (e: React.MouseEvent) => {
    if ((e.target as SVGElement).tagName !== "svg" && (e.target as SVGElement).tagName !== "rect") return;
    panning.current = { ox: e.clientX, oy: e.clientY, px: pan.x, py: pan.y };
  };

  const onMouseMove = (e: React.MouseEvent) => {
    if (panning.current) {
      setPan({
        x: panning.current.px + (e.clientX - panning.current.ox),
        y: panning.current.py + (e.clientY - panning.current.oy),
      });
    }
    if (dragging.current) {
      const rect = svgRef.current!.getBoundingClientRect();
      const nx = ((e.clientX - rect.left - pan.x) / (SIZE * zoom));
      const ny = ((e.clientY - rect.top - pan.y) / (SIZE * zoom));
      const node = graph.nodes.find((n) => n.id === dragging.current!.nodeId);
      if (node) {
        // update sim node position directly
        const simNodes = (dragging.current as any)._simNodes as SimNode[];
        const simNode = simNodes?.find((n: SimNode) => n.id === dragging.current!.nodeId);
        if (simNode) {
          simNode.fx = Math.max(0.04, Math.min(0.96, nx));
          simNode.fy = Math.max(0.04, Math.min(0.96, ny));
          simNode.vx = 0;
          simNode.vy = 0;
        }
      }
    }
  };

  const onMouseUp = () => {
    panning.current = null;
    dragging.current = null;
  };

  return (
    <div className="bracket bg-[rgba(10,15,20,0.6)] p-3 backdrop-blur-sm">
      <span className="corner-bl" />
      <span className="corner-br" />
      <div className="mb-2 flex items-center justify-between">
        <span className="text-[10px] uppercase tracking-[0.25em] text-[color:var(--violet)]">graph // knowledge map</span>
        <div className="flex items-center gap-2 text-[10px] text-[color:var(--fg-dim)]">
          <span>{graph.nodes.length} nodes · {graph.edges.length} edges</span>
          <button
            onClick={() => { setPan({ x: 0, y: 0 }); setZoom(1); }}
            className="border border-[rgba(199,146,234,0.2)] px-1 text-[9px] text-[color:var(--violet)] hover:border-[color:var(--violet)]"
            title="reset view"
          >
            ⌖
          </button>
        </div>
      </div>

      <div
        className="relative overflow-hidden border border-[rgba(199,146,234,0.12)] bg-[rgba(0,0,0,0.3)]"
        style={{ width: SIZE, height: SIZE }}
      >
        <svg
          ref={svgRef}
          width={SIZE}
          height={SIZE}
          className="absolute inset-0 cursor-grab active:cursor-grabbing select-none"
          onWheel={onWheel}
          onMouseDown={onSvgMouseDown}
          onMouseMove={onMouseMove}
          onMouseUp={onMouseUp}
          onMouseLeave={onMouseUp}
        >
          <defs>
            <radialGradient id="gg" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(199,146,234,0.1)" />
              <stop offset="100%" stopColor="rgba(199,146,234,0)" />
            </radialGradient>
          </defs>
          <rect width={SIZE} height={SIZE} fill="url(#gg)" />

          {/* Edges */}
          {graph.edges.map((e, i) => {
            const a = positions[e.from];
            const b = positions[e.to];
            if (!a || !b) return null;
            return (
              <line
                key={i}
                x1={px(a.x)} y1={py(a.y)}
                x2={px(b.x)} y2={py(b.y)}
                stroke="rgba(199,146,234,0.3)"
                strokeWidth={0.8 * zoom}
              />
            );
          })}

          {/* Nodes */}
          {graph.nodes.map((n) => {
            const pos = positions[n.id];
            if (!pos) return null;
            const isHover = hover === n.id;
            const r = (3 + Math.min(4, n.links * 0.8)) * Math.sqrt(zoom);
            const color = FOLDER_COLORS[n.folder] ?? "#fff";
            return (
              <g key={n.id}>
                {isHover && (
                  <circle
                    cx={px(pos.x)} cy={py(pos.y)}
                    r={r + 4}
                    fill="none"
                    stroke={color}
                    strokeWidth={0.8}
                    opacity={0.4}
                  />
                )}
                <circle
                  cx={px(pos.x)} cy={py(pos.y)}
                  r={r}
                  fill={color}
                  opacity={isHover ? 1 : 0.85}
                  style={{
                    filter: isHover ? `drop-shadow(0 0 6px ${color})` : "none",
                    cursor: "pointer",
                  }}
                  onMouseEnter={() => setHover(n.id)}
                  onMouseLeave={() => setHover(null)}
                  onClick={() => onOpen(n.id)}
                />
              </g>
            );
          })}
        </svg>

        {/* Tooltip */}
        {hover && positions[hover] && (
          <div
            className="pointer-events-none absolute z-10 border border-[rgba(199,146,234,0.4)] bg-[rgba(0,0,0,0.9)] px-2 py-1 text-[10px] text-[color:var(--violet)] max-w-[120px] truncate"
            style={{
              left: Math.min(SIZE - 130, px(positions[hover].x) + 10),
              top: Math.max(0, py(positions[hover].y) - 24),
            }}
          >
            {graph.nodes.find((n) => n.id === hover)?.title}
          </div>
        )}

        {/* Zoom hint */}
        <div className="absolute bottom-1 right-1 text-[9px] text-[color:var(--fg-dim)] pointer-events-none">
          scroll to zoom · drag to pan
        </div>
      </div>

      <div className="mt-2 flex items-center justify-center gap-3 text-[10px]">
        {Object.entries(FOLDER_COLORS).map(([folder, color]) => (
          <span key={folder} className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full" style={{ background: color }} />
            {folder}
          </span>
        ))}
      </div>
    </div>
  );
}
