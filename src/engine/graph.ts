import type { GraphEdge, VaultFile } from "./types";
import { vault } from "./vault";

export interface GraphNode {
  id: string;
  title: string;
  path: string;
  folder: VaultFile["folder"];
  x: number;
  y: number;
  links: number;
}

export interface Graph {
  nodes: GraphNode[];
  edges: GraphEdge[];
}

export function buildGraph(): Graph {
  const files = vault.all();
  const byTitle = new Map<string, VaultFile>();
  files.forEach((f) => byTitle.set(f.title.toLowerCase(), f));

  const edges: GraphEdge[] = [];
  const degree = new Map<string, number>();
  files.forEach((f) => degree.set(f.id, 0));

  files.forEach((f) => {
    f.links.forEach((link) => {
      const target = byTitle.get(link.toLowerCase());
      if (target && target.id !== f.id) {
        edges.push({ from: f.id, to: target.id });
        degree.set(f.id, (degree.get(f.id) ?? 0) + 1);
        degree.set(target.id, (degree.get(target.id) ?? 0) + 1);
      }
    });
  });

  // Deterministic layout based on folder + index
  const nodes: GraphNode[] = files.map((f, i) => {
    const folderY = f.folder === "wiki" ? 0.3 : f.folder === "raw" ? 0.6 : 0.85;
    const cols = Math.max(files.length, 6);
    const jitter = Math.sin(i * 12.9898) * 0.08;
    return {
      id: f.id,
      title: f.title,
      path: f.path,
      folder: f.folder,
      x: ((i + 0.5) / cols + jitter * 0.1) * 0.9 + 0.05,
      y: folderY + jitter,
      links: degree.get(f.id) ?? 0,
    };
  });

  return { nodes, edges };
}
