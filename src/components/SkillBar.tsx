import { skillList } from "../engine/skills";

export function SkillBar({ active }: { active: string | null }) {
  const utility = skillList.filter((s) => s.category === "utility" && s.id !== "system");
  const conversational = skillList.filter((s) => s.category === "conversational");

  return (
    <div className="flex flex-col gap-1">
      {/* utility row */}
      <div className="flex flex-wrap items-center gap-1">
        {utility.map((s) => (
          <SkillChip key={s.id} skill={s} active={active === s.id} size="md" />
        ))}
      </div>
      {/* conversational row — smaller */}
      <div className="flex flex-wrap items-center gap-1">
        {conversational
          .filter((s) => s.id !== "chat") // chat is implicit
          .map((s) => (
            <SkillChip key={s.id} skill={s} active={active === s.id} size="sm" />
          ))}
      </div>
    </div>
  );
}

function SkillChip({
  skill,
  active,
  size,
}: {
  skill: { id: string; name: string; tagline: string; color: string };
  active: boolean;
  size: "md" | "sm";
}) {
  const small = size === "sm";
  return (
    <div
      className={`flex items-center gap-1.5 border transition ${
        small ? "px-1.5 py-0.5" : "px-2 py-1"
      } ${
        active
          ? "border-[color:var(--accent)] bg-[rgba(0,255,156,0.1)]"
          : "border-[rgba(0,255,156,0.12)] bg-[rgba(0,0,0,0.25)]"
      }`}
      title={`${skill.name} · ${skill.tagline}`}
    >
      <span
        className={`rounded-full ${small ? "h-1 w-1" : "h-1.5 w-1.5"}`}
        style={{ background: skill.color, boxShadow: active ? `0 0 8px ${skill.color}` : `0 0 4px ${skill.color}80` }}
      />
      <span
        className={`${small ? "text-[9px]" : "text-[10px]"} uppercase tracking-widest`}
        style={{ color: active ? skill.color : "var(--fg-dim)" }}
      >
        {skill.name}
      </span>
      {!small && (
        <span className="hidden text-[10px] text-[color:var(--fg-dim)] lg:inline">· {skill.tagline}</span>
      )}
    </div>
  );
}
