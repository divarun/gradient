"use client"

const ROLE_OPTIONS = ["ALL", "PM", "EM", "IC"] as const
const DIFF_OPTIONS = ["ALL", "BEGINNER", "INTERMEDIATE", "ADVANCED"] as const
const DIFF_LABELS: Record<string, string> = {
  ALL: "All", BEGINNER: "Beginner", INTERMEDIATE: "Intermediate", ADVANCED: "Advanced",
}

interface FilterBarProps {
  role: string
  showRoleFilter: boolean
  onRoleChange: (r: string) => void
  difficulty?: string
  onDifficultyChange?: (d: string) => void
}

const ROLE_ACTIVE: Record<string, { bg: string; border: string }> = {
  PM:  { bg: "#3A4A6B", border: "#3A4A6B" },
  EM:  { bg: "#6B4A3A", border: "#6B4A3A" },
  IC:  { bg: "#1A1814", border: "#1A1814" },
  ALL: { bg: "#1A1814", border: "#1A1814" },
}

function chipStyle(active: boolean, key: string): React.CSSProperties {
  if (active) {
    const c = ROLE_ACTIVE[key] ?? ROLE_ACTIVE.ALL
    return {
      fontFamily: '"JetBrains Mono", monospace',
      fontSize: 11,
      letterSpacing: "0.1em",
      padding: "6px 12px",
      borderRadius: 999,
      border: `1px solid ${c.border}`,
      background: c.bg,
      color: "#F8F7F5",
      cursor: "pointer",
    }
  }
  return {
    fontFamily: '"JetBrains Mono", monospace',
    fontSize: 11,
    letterSpacing: "0.1em",
    padding: "6px 12px",
    borderRadius: 999,
    border: "1px solid #DDDCD9",
    background: "transparent",
    color: "#65605A",
    cursor: "pointer",
  }
}

const rowLabel: React.CSSProperties = {
  fontFamily: '"JetBrains Mono", monospace',
  fontSize: 11,
  color: "#65605A",
  letterSpacing: "0.12em",
  marginRight: 6,
  flexShrink: 0,
}

export function FilterBar({ role, showRoleFilter, onRoleChange, difficulty, onDifficultyChange }: FilterBarProps) {
  const showDiffFilter = !!onDifficultyChange && difficulty !== undefined
  if (!showRoleFilter && !showDiffFilter) return null

  return (
    <div style={{ paddingBottom: 20, borderBottom: "1px solid #DDDCD9", display: "flex", flexDirection: "column", gap: 10 }}>
      {showRoleFilter && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={rowLabel}>ROLE /</span>
          {ROLE_OPTIONS.map(r => (
            <button key={r} onClick={() => onRoleChange(r)} style={chipStyle(role === r, r)}>{r}</button>
          ))}
        </div>
      )}
      {showDiffFilter && (
        <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
          <span style={rowLabel}>LEVEL /</span>
          {DIFF_OPTIONS.map(d => (
            <button key={d} onClick={() => onDifficultyChange!(d)} style={chipStyle(difficulty === d, "ALL")}>
              {DIFF_LABELS[d]}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
