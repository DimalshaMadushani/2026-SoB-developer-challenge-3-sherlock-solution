
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import {
  CLASSIFICATION_COLORS, HEURISTIC_INFO,
  fmt, fmtHash,confidenceColor,
} from "./constants";
import type { Transaction, Block, FeeRateStats, HeuristicResult } from "./constants";

// ── Tooltip ───────────────────────────────────────────────────────────────────
export function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const W = 260;

  let left = 0, caretLeft = "50%";
  if (pos) {
    const raw = pos.x - W / 2;
    const clamped = Math.max(8, Math.min(raw, window.innerWidth - W - 8));
    left = clamped;
    caretLeft = `${Math.max(12, Math.min(pos.x - clamped, W - 12))}px`;
  }

  const bubble = pos ? createPortal(
    <div style={{
      position: "fixed", left, top: pos.y - 10, transform: "translateY(-100%)",
      width: W, background: "white", color: "black", padding: "9px 13px",
      borderRadius: 9, fontSize: 12, lineHeight: 1.65, zIndex: 2147483647,
      whiteSpace: "normal", textAlign: "left", boxShadow: "0 10px 28px rgba(0,0,0,0.35)",
      fontFamily: "'IBM Plex Mono', monospace", border: "1px solid #f59e0b", pointerEvents: "none",
    }}>
      {text}
      <span style={{
        position: "absolute", top: "100%", left: caretLeft,
        transform: "translateX(-50%)", width: 0, height: 0,
        borderLeft: "7px solid transparent", borderRight: "7px solid transparent",
        borderTop: "7px solid #1c1917",
      }} />
    </div>,
    document.body
  ) : null;

  return (
    <>
      <span style={{ display: "inline-block" }}
        onMouseMove={e => setPos({ x: e.clientX, y: e.clientY })}
        onMouseLeave={() => setPos(null)}>
        {children}
      </span>
      {bubble}
    </>
  );
}

// ── DonutChart ────────────────────────────────────────────────────────────────
export function DonutChart({ data, size = 160 }: { data: { label: string; value: number; color: string }[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const [hovered, setHovered] = useState<string | null>(null);
  const slices = data.reduce<{ label: string; value: number; color: string; start: number; end: number }[]>((acc, d) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
    acc.push({ ...d, start, end: start + d.value / total });
    return acc;
  }, []);

  function describeArc(cx: number, cy: number, r: number, inner: number, start: number, end: number) {
    const gap = 0.01;
    const sa = (start + gap / 2) * 2 * Math.PI - Math.PI / 2;
    const ea = (end - gap / 2) * 2 * Math.PI - Math.PI / 2;
    const x1 = cx + r * Math.cos(sa), y1 = cy + r * Math.sin(sa);
    const x2 = cx + r * Math.cos(ea), y2 = cy + r * Math.sin(ea);
    const xi1 = cx + inner * Math.cos(ea), yi1 = cy + inner * Math.sin(ea);
    const xi2 = cx + inner * Math.cos(sa), yi2 = cy + inner * Math.sin(sa);
    const large = end - start > 0.5 ? 1 : 0;
    return `M ${x1} ${y1} A ${r} ${r} 0 ${large} 1 ${x2} ${y2} L ${xi1} ${yi1} A ${inner} ${inner} 0 ${large} 0 ${xi2} ${yi2} Z`;
  }

  const cx = size / 2, cy = size / 2, r = size * 0.44, inner = size * 0.27;
  const hoveredSlice = slices.find(s => s.label === hovered);

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 16, width: "100%" }}>
      <svg width={size} height={size} style={{ flexShrink: 0 }}>
        {slices.map(s => (
          <path key={s.label} d={describeArc(cx, cy, r, inner, s.start, s.end)} fill={s.color}
            opacity={hovered && hovered !== s.label ? 0.3 : 1}
            style={{ cursor: "pointer", transition: "opacity 0.2s, transform 0.2s", transformOrigin: `${cx}px ${cy}px`,
              transform: hovered === s.label ? "scale(1.04)" : "scale(1)" }}
            onMouseEnter={() => setHovered(s.label)} onMouseLeave={() => setHovered(null)} />
        ))}
        <circle cx={cx} cy={cy} r={inner - 2} fill="white" />
        <text x={cx} y={cy - 7} textAnchor="middle" fontSize={10} fill="#a8a29e" fontFamily="'IBM Plex Mono', monospace" fontWeight="500">
          {hoveredSlice ? hoveredSlice.label.toUpperCase() : "TOTAL"}
        </text>
        <text x={cx} y={cy + 10} textAnchor="middle" fontSize={15} fontWeight="700" fill="#1c1917" fontFamily="'IBM Plex Mono', monospace">
          {hoveredSlice ? fmt(hoveredSlice.value) : fmt(total)}
        </text>
        {hoveredSlice && (
          <text x={cx} y={cy + 24} textAnchor="middle" fontSize={9} fill="#f59e0b" fontFamily="'IBM Plex Mono', monospace" fontWeight="600">
            {((hoveredSlice.value / total) * 100).toFixed(1)}%
          </text>
        )}
      </svg>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px 12px", width: "100%" }}>
        {slices.map(s => (
          <div key={s.label}
            style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer",
              opacity: hovered && hovered !== s.label ? 0.4 : 1,
              transition: "opacity 0.2s", padding: "3px 6px", borderRadius: 4,
              background: hovered === s.label ? "#fafaf9" : "transparent" }}
            onMouseEnter={() => setHovered(s.label)} onMouseLeave={() => setHovered(null)}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#57534e", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{s.label}</span>
            <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917", fontWeight: 700, flexShrink: 0 }}>
              {((s.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── AnimatedBar ───────────────────────────────────────────────────────────────
export function AnimatedBar({ pct, color, height = 18 }: { pct: number; color: string; height?: number }) {
  const [width, setWidth] = useState(0);
  useEffect(() => { const t = setTimeout(() => setWidth(pct), 100); return () => clearTimeout(t); }, [pct]);
  return (
    <div style={{ flex: 1, background: "#f5f5f4", borderRadius: 999, overflow: "hidden", height }}>
      <div style={{
        width: `${width}%`, background: color, height: "100%", borderRadius: 999,
        transition: "width 0.7s cubic-bezier(0.4, 0, 0.2, 1)", minWidth: width > 0 ? 4 : 0
      }} />
    </div>
  );
}

// ── FeeRateBar ────────────────────────────────────────────────────────────────
export function FeeRateBar({ stats }: { stats: FeeRateStats }) {
  const max = stats.max_sat_vb;
  const bars = [
    { label: "Min",    value: stats.min_sat_vb,    color: "#10b981" },
    { label: "Median", value: stats.median_sat_vb, color: "#f59e0b" },
    { label: "Mean",   value: stats.mean_sat_vb,   color: "#f97316" },
    { label: "Max",    value: stats.max_sat_vb,     color: "#ef4444" },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      {bars.map(b => (
        <div key={b.label} style={{ display: "flex", alignItems: "center", gap: 12 }}>
          <span style={{ width: 50, fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", textAlign: "right", fontWeight: 600 }}>{b.label}</span>
          <AnimatedBar pct={Math.max(2, (b.value / max) * 100)} color={b.color} />
          <span style={{ width: 80, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917", fontWeight: 700 }}>
            {b.value.toFixed(1)} <span style={{ fontSize: 10, color: "#a8a29e", fontWeight: 400 }}>sat/vB</span>
          </span>
        </div>
      ))}
    </div>
  );
}

// ── ClassBadge ────────────────────────────────────────────────────────────────
export function ClassBadge({ cls }: { cls: string }) {
  const c = CLASSIFICATION_COLORS[cls] || CLASSIFICATION_COLORS.unknown;
  return (
    <span style={{
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      borderRadius: 999, padding: "2px 10px", fontSize: 11,
      fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700,
      whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4, letterSpacing: "0.01em",
    }}>
      <span style={{ fontSize: 10 }}>{c.icon}</span> {c.label}
    </span>
  );
}

// ── HeuristicPill ─────────────────────────────────────────────────────────────
export function HeuristicPill({ id, result }: { id: string; result: HeuristicResult }) {
  const info = HEURISTIC_INFO[id] || { icon: "🔍", name: id, description: id, layman: id };
  return (
    <Tooltip text={info.layman}>
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 4,
        background: result.detected ? "#fef3c7" : "#f3f4f6",
        color: result.detected ? "#92400e" : "#6b7280",
        border: `1px solid ${result.detected ? "#f59e0b" : "#e5e7eb"}`,
        borderRadius: 999, padding: "2px 9px", fontSize: 11,
        fontFamily: "'IBM Plex Mono', monospace", cursor: "help", transition: "all 0.2s",
      }}>
        {info.icon} {info.name}
        {result.detected && result.confidence && (
          <span style={{ width: 6, height: 6, borderRadius: "50%", background: confidenceColor(result.confidence), display: "inline-block", flexShrink: 0 }} />
        )}
      </span>
    </Tooltip>
  );
}

// ── ConfidenceLegend ──────────────────────────────────────────────────────────

export function ConfidenceLegend() {
  const items = [
    { color: "#22c55e", label: "High" },
    { color: "#f59e0b", label: "Medium" },
    { color: "#9ca3af", label: "Low" },
  ];
  return (
    <div style={{
      display: "inline-flex", alignItems: "center", gap: 14,
      background: "#fafaf9", border: "1px solid #e7e5e4",
      borderRadius: 8, padding: "6px 14px",
      fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#78716c",
    }}>
      <span style={{ fontWeight: 700, letterSpacing: "0.05em", color: "#a8a29e" }}>CONFIDENCE LEVEL</span>
      {items.map(({ color, label }) => (
        <span key={label} style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: color, flexShrink: 0, display: "inline-block" }} />
          {label}
        </span>
      ))}
    </div>
  );
}

// ── ClassificationBreakdown ───────────────────────────────────────────────────

const CLASSIFICATION_DESCRIPTIONS: Record<string, string> = {
  simple_payment:
    "A typical payment from one user to another. The transaction usually gathers one or more inputs controlled by the sender and creates a primary output paying the recipient. Any leftover value is returned to the sender as a change output.",

  consolidation:
    "A wallet combines many smaller UTXOs into a single larger output. This pattern is commonly used to tidy up fragmented coins, reduce future transaction size, or prepare funds for a larger payment. It strongly links all inputs to the same owner.",

  coinjoin:
    "A privacy-focused transaction where multiple users collaborate to mix their coins together. Inputs from different participants are combined and outputs are intentionally made equal in value, making it difficult to determine which input funded which output.",

  self_transfer:
    "Funds move between addresses that appear to belong to the same wallet or user. This often happens when wallets reorganize UTXOs, upgrade address types, or move coins internally. No real payment occurs because the same owner likely controls both sides.",

  batch_payment:
    "A single transaction sends funds to multiple recipients at once. Exchanges, mining pools, and payment services often use this pattern to process many withdrawals efficiently. It reduces blockchain fees and improves efficiency compared to sending many separate transactions.",

  unknown:
    "The transaction structure does not clearly match any known pattern used by Sherlock’s heuristics. It may represent uncommon wallet behavior, a novel script type, or a complex transaction that does not strongly fit the characteristics of existing classifications."
};

interface ClassificationBreakdownProps {
  classDistrib: { label: string; value: number; color: string }[];
  totalTxs: number;
  onFilterClick: (cls: string) => void;
}

export function ClassificationBreakdown({ classDistrib, totalTxs, onFilterClick }: ClassificationBreakdownProps) {
  // Map label back to key so we can look up colors & descriptions
  const labelToKey = Object.fromEntries(
    Object.entries(CLASSIFICATION_COLORS).map(([k, v]) => [v.label, k])
  );

  console.log("classDistrib", classDistrib);

  return (
    <div className="card" style={{ padding: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
        <span style={{ fontSize: 16 }}>🏷️</span>
        <span style={{ fontWeight: 700, fontSize: 13, color: "#1c1917" }}>Classification Breakdown</span>
      </div>
      <div style={{ fontSize: 12, color: "#a8a29e", marginBottom: 18, fontFamily: "'IBM Plex Sans', sans-serif" }}>
        What each transaction in this block is doing — click any row to inspect those transactions
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {classDistrib.map(({ label, value, }) => {
          console.log("label", label, "value", value);
          const key = labelToKey[label] || "unknown";
          const c   = CLASSIFICATION_COLORS[key] || CLASSIFICATION_COLORS.unknown;
          const pct = totalTxs > 0 ? (value / totalTxs) * 100 : 0;
          const desc = CLASSIFICATION_DESCRIPTIONS[key] || "";

          return (
            <div
              key={label}
              onClick={() => onFilterClick(key)}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr auto",
                gap: "10px 14px",
                alignItems: "start",
                padding: "12px 14px",
                borderRadius: 8,
                border: `1px solid ${c.border}40`,
                borderLeft: `3px solid ${c.border}`,
                background: c.bg,
                cursor: "pointer",
                transition: "all 0.2s",
              }}
              onMouseEnter={e => { e.currentTarget.style.boxShadow = "0 2px 10px rgba(0,0,0,0.07)"; e.currentTarget.style.transform = "translateX(2px)"; }}
              onMouseLeave={e => { e.currentTarget.style.boxShadow = "none"; e.currentTarget.style.transform = "translateX(0)"; }}
            >
              {/* Icon */}
              <span style={{ fontSize: 18, lineHeight: 1, paddingTop: 1 }}>{c.icon}</span>

              {/* Label + description */}
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.text, fontFamily: "'IBM Plex Mono', monospace" }}>{c.label}</span>
                </div>
                <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.55, fontFamily: "'IBM Plex Sans', sans-serif" }}>{desc}</div>
              </div>

              {/* Count + pct + arrow */}
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, flexShrink: 0 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1 }}>{value.toLocaleString()}</span>
                <span style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>{pct.toFixed(1)}%</span>
                <span style={{ fontSize: 11, color: c.border, fontFamily: "'IBM Plex Mono', monospace", marginTop: 4 }}>View →</span>
              </div>
            </div>
          );
        })}

        {/* For the other CLASSIFICATION TYPES which are not present in ClassDistrib, they should appear similar to above types with 0 value and percentage */}
        {Object.entries(CLASSIFICATION_COLORS).map(([key, c]) => {
          const label = c.label;
          if (classDistrib.some(d => d.label === label)) return null; // already rendered above

          return (
            <div
              key={key}
              style={{
                display: "grid",
                gridTemplateColumns: "28px 1fr auto",
                gap: "10px 14px",
                alignItems: "start",
                padding: "12px 14px",
                borderRadius: 8,
                border: `1px solid ${c.border}40`,
                borderLeft: `3px solid ${c.border}`,
                background: c.bg,
              }}
            >
              <span style={{ fontSize: 18, lineHeight: 1, paddingTop: 1 }}>{c.icon}</span>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 4 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: c.text, fontFamily: "'IBM Plex Mono', monospace" }}>{c.label}</span>
                </div>
                <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.55, fontFamily: "'IBM Plex Sans', sans-serif" }}>
                  {CLASSIFICATION_DESCRIPTIONS[key] || ""}
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 2, flexShrink: 0 }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1 }}>0</span>
                <span style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>0.0%</span>
              </div>
            </div>  
       ) })}
      </div>
    </div>
  );
}

// ── HeuristicCard ─────────────────────────────────────────────────────────────
function Detail({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", background: "#fff", border: "1px solid #e7e5e4", borderRadius: 4, padding: "2px 8px" }}>
      <span style={{ color: "#a8a29e" }}>{label}: </span>
      <span style={{ color: color || "#1c1917", fontWeight: 700 }}>{value}</span>
    </div>
  );
}

export function HeuristicCard({ id, result }: { id: string; result: HeuristicResult }) {
  const info = HEURISTIC_INFO[id] || { icon: "🔍", name: id, description: "", layman: "" };
  const detected = result.detected;
  return (
    <div style={{
      border: `1px solid ${detected ? "#f59e0b" : "#e7e5e4"}`,
      borderLeft: `3px solid ${detected ? "#f59e0b" : "#e7e5e4"}`,
      borderRadius: 8, padding: "12px 14px",
      background: detected ? "#fffbeb" : "#fafaf9", transition: "all 0.2s",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 8 }}>
        <span style={{ fontSize: 18 }}>{info.icon}</span>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, fontWeight: 700, color: "#1c1917", flex: 1 }}>{info.name}</span>
        <span style={{
          fontSize: 10, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace",
          color: detected ? "#92400e" : "#9ca3af",
          background: detected ? "#fef3c7" : "#f3f4f6",
          padding: "2px 8px", borderRadius: 999, border: `1px solid ${detected ? "#f59e0b" : "#e5e7eb"}`
        }}>
          {detected ? "✓ DETECTED" : "NOT FOUND"}
        </span>
      </div>
      {detected && result.confidence && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
          <Detail label="Confidence" value={result.confidence} color={confidenceColor(result.confidence)} />
          {result.input_count   !== undefined && <Detail label="Inputs"     value={String(result.input_count)} />}
          {result.output_count  !== undefined && <Detail label="Outputs"    value={String(result.output_count)} />}
          {result.likely_change_index != null && <Detail label="Change idx" value={String(result.likely_change_index)} />}
          {result.method && result.method !== "none" && result.method !== "ambiguous" && <Detail label="Method" value={result.method.replace(/\+/g, " + ")} />}
          {result.equal_output_value_sats != null && <Detail label="Equal value" value={fmt(result.equal_output_value_sats) + " sats"} />}
          {result.reused_addresses?.length && result.reused_addresses.length > 0 && <Detail label="Reused addrs" value={String(result.reused_addresses?.length ?? 0)} />}
          {result.protocols && result.protocols.length > 0 && <Detail label="Protocols" value={result.protocols.join(", ")} />}
          {result.dominant_input_script_type && <Detail label="Script type" value={result.dominant_input_script_type} />}
        </div>
      )}
      <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.6, fontFamily: "'IBM Plex Sans', sans-serif" }}>{info.layman}</div>
    </div>
  );
}

// ── TxGraph ───────────────────────────────────────────────────────────────────
export function TxGraph({ tx }: { tx: Transaction }) {
  const cioh = tx.heuristics.cioh;
  const cd = tx.heuristics.change_detection;
  const cons = tx.heuristics.consolidation;
  const inputCount = cioh?.input_count || 1;
  const outputCount = cons?.output_count || (cd?.likely_change_index != null ? 2 : 1);
  const changeIdx = cd?.likely_change_index;
  const maxShow = 6;
  const showInputs = Math.min(inputCount, maxShow);
  const showOutputs = Math.min(outputCount, maxShow);
  const cls = CLASSIFICATION_COLORS[tx.classification] || CLASSIFICATION_COLORS.unknown;

  return (
    <div style={{ background: "#fafaf9", border: "1px solid #e7e5e4", borderRadius: 10, padding: 16, marginTop: 12 }}>
      <div style={{ fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, letterSpacing: "0.1em", color: "#a8a29e", marginBottom: 14 }}>
        TRANSACTION FLOW
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
        {/* Inputs */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", marginBottom: 4 }}>INPUTS ({fmt(inputCount)})</div>
          {Array.from({ length: showInputs }).map((_, i) => (
            <div key={i} style={{
              background: cioh?.detected ? "#fef9ee" : "#f3f4f6",
              border: `1px solid ${cioh?.detected ? "#f59e0b" : "#e5e7eb"}`,
              borderRadius: 6, padding: "5px 10px", fontSize: 11,
              fontFamily: "'IBM Plex Mono', monospace", color: "#57534e",
              display: "flex", alignItems: "center", gap: 6,
            }}>
              <span style={{ fontSize: 12 }}>📥</span>
              <span>Input {i + 1}</span>
              {cioh?.detected && i === 0 && (
                <span style={{ marginLeft: "auto", fontSize: 9, color: "#92400e", background: "#fef3c7", padding: "1px 6px", borderRadius: 3 }}>same owner?</span>
              )}
            </div>
          ))}
          {inputCount > maxShow && <div style={{ textAlign: "center", fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", padding: "4px 0" }}>+{inputCount - maxShow} more inputs</div>}
        </div>

        {/* Center node */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
          <div style={{ width: 40, height: 2, background: `linear-gradient(to right, ${cls.border}, ${cls.border}80)`, borderRadius: 1 }} />
          <div style={{ width: 36, height: 36, borderRadius: "50%", background: cls.bg, border: `2px solid ${cls.border}`, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 14 }}>
            {cls.icon}
          </div>
          <div style={{ width: 40, height: 2, background: `linear-gradient(to right, ${cls.border}80, ${cls.border})`, borderRadius: 1 }} />
          <div style={{ fontSize: 9, color: cls.text, fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", fontWeight: 600 }}>{tx.classification.replace(/_/g, " ")}</div>
        </div>

        {/* Outputs */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", marginBottom: 4 }}>OUTPUTS ({fmt(outputCount)})</div>
          {Array.from({ length: showOutputs }).map((_, i) => {
            const isChange = changeIdx === i;
            return (
              <div key={i} style={{
                background: isChange ? "#f0fdf4" : "#f3f4f6",
                border: `1px solid ${isChange ? "#22c55e" : "#e5e7eb"}`,
                borderRadius: 6, padding: "5px 10px", fontSize: 11,
                fontFamily: "'IBM Plex Mono', monospace", color: "#57534e",
                display: "flex", alignItems: "center", gap: 6,
              }}>
                <span style={{ fontSize: 12 }}>{isChange ? "↩️" : "📤"}</span>
                <span>Output {i}</span>
                {isChange && <span style={{ marginLeft: "auto", fontSize: 9, color: "#14532d", background: "#dcfce7", padding: "1px 6px", borderRadius: 3 }}>change</span>}
              </div>
            );
          })}
          {outputCount > maxShow && <div style={{ textAlign: "center", fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", padding: "4px 0" }}>+{outputCount - maxShow} more outputs</div>}
        </div>
      </div>
    </div>
  );
}

// ── TransactionRow ────────────────────────────────────────────────────────────
export function TransactionRow({ tx }: { tx: Transaction }) {
  const [expanded, setExpanded] = useState(false);
  const c = CLASSIFICATION_COLORS[tx.classification] || CLASSIFICATION_COLORS.unknown;
  const detectedHeuristics = Object.entries(tx.heuristics).filter(([, v]) => v.detected);

  return (
    <div className="tx-row" style={{ borderLeftColor: c.border, background: expanded ? c.bg : "#fff" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "10px 14px", cursor: "pointer", userSelect: "none" }}
        onClick={() => setExpanded(e => !e)}>
        <span style={{ fontSize: 14, color: "#a8a29e", transition: "transform 0.2s", transform: expanded ? "rotate(90deg)" : "rotate(0deg)", display: "inline-block" }}>▶</span>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "#57534e", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {fmtHash(tx.txid, 22)}
        </span>
        <ClassBadge cls={tx.classification} />
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {detectedHeuristics.slice(0, 3).map(([id, r]) => <HeuristicPill key={id} id={id} result={r} />)}
          {detectedHeuristics.length > 3 && (
            <span style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", alignSelf: "center" }}>+{detectedHeuristics.length - 3} more</span>
          )}
        </div>
      </div>
      {expanded && (
        <div style={{ padding: "0 14px 16px", borderTop: `1px solid ${c.border}40`, animation: "fadeIn 0.2s ease" }}>
          <div style={{ marginTop: 12, marginBottom: 10 }}>
            <div className="section-label">FULL TXID</div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#1c1917", background: "#f5f5f4", padding: "6px 10px", borderRadius: 6, wordBreak: "break-all", border: "1px solid #e7e5e4", marginTop: 4 }}>
              {tx.txid}
            </div>
          </div>
          <TxGraph tx={tx} />
          <div style={{ marginTop: 16 }}>
            <div className="section-label" style={{ marginBottom: 10 }}>HEURISTIC ANALYSIS</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 8 }}>
              {Object.entries(tx.heuristics).map(([id, result]) => <HeuristicCard key={id} id={id} result={result} />)}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── BlockOverviewCard ─────────────────────────────────────────────────────────
export function BlockOverviewCard({ block, isSelected, onClick }: { block: Block; isSelected: boolean; onClick: () => void }) {
  const flagPct = block.tx_count > 0 ? (block.analysis_summary.flagged_transactions / block.tx_count * 100) : 0;
  return (
    <div onClick={onClick} style={{
      border: `2px solid ${isSelected ? "#f59e0b" : "#e7e5e4"}`,
      borderRadius: 10, padding: "12px 16px", cursor: "pointer",
      background: isSelected ? "#fffbeb" : "#fff",
      transition: "all 0.2s", minWidth: 170, flexShrink: 0,
      boxShadow: isSelected ? "0 0 0 3px rgba(245,158,11,0.15), 0 4px 12px rgba(0,0,0,0.08)" : "var(--shadow-sm)",
      transform: isSelected ? "translateY(-2px)" : "translateY(0)",
    }}>
      <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, letterSpacing: "0.08em" }}>BLOCK #{fmt(block.block_height)}</div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#78716c", marginTop: 2 }}>{fmtHash(block.block_hash, 10)}</div>
      <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917" }}>{fmt(block.tx_count)}</div>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>transactions</div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color: flagPct > 50 ? "#ef4444" : "#f59e0b" }}>{flagPct.toFixed(0)}%</div>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>flagged</div>
        </div>
      </div>
      {isSelected && <div style={{ marginTop: 8, height: 3, background: "#f59e0b", borderRadius: 999, animation: "pulse-amber 2s infinite" }} />}
    </div>
  );
}

// ── StatCard ──────────────────────────────────────────────────────────────────
export function StatCard({ label, value, sub, color = "#1c1917", tooltip }: { label: string; value: string; sub?: string; color?: string; tooltip?: string }) {
  const inner = (
    <div className="card" style={{ padding: "14px 18px" }}>
      <div className="section-label">{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color, marginTop: 4, lineHeight: 1.1 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", marginTop: 4 }}>{sub}</div>}
    </div>
  );
  if (tooltip) return <Tooltip text={tooltip}>{inner}</Tooltip>;
  return inner;
}

// ── ExplainerBanner ───────────────────────────────────────────────────────────
export function ExplainerBanner() {
  const [open, setOpen] = useState(true);
  const steps = [
    { icon: "🪙", color: "#f59e0b", title: "Your Coins (UTXOs)", sub: "Unspent Transaction Outputs", summary: "Bitcoin stores value as individual coin-like pieces. Each UTXO has a fixed amount and must be spent whole, like a banknote." },
    { icon: "🔗", color: "#8b5cf6", title: "Ownership Links", sub: "Common Input Heuristic", summary: "Coins spent together in one transaction almost certainly share the same owner which links many addresses to one wallet." },
    { icon: "🔄", color: "#3b82f6", title: "Change Detection", sub: "Spotting leftover returns", summary: "Like getting coins back from a cashier, one output is usually 'change' returned to the sender. We identify which one correctly." },
    { icon: "🏷️", color: "#10b981", title: "Classification", sub: "Labelling each transaction", summary: "Each transaction is tagged: Simple Payment, Consolidation, CoinJoin, Self Transfer which reveals the economic intent." },
    { icon: "📊", color: "#ef4444", title: "Block Statistics", sub: "Patterns across the block", summary: "Aggregating all transactions reveals fee trends, dominant script types, and overall privacy of the block. It explains how funds move within that block."  },
  ];
  return (
    <div style={{ background: "linear-gradient(135deg, #fffbeb 0%, #fef9f0 100%)", border: "1px solid #f59e0b", borderRadius: 12, marginBottom: 24, overflow: "hidden", transition: "all 0.3s" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 12, padding: "14px 20px", cursor: "pointer", borderBottom: open ? "1px solid #fde68a" : "none" }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 20 }}>💡</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#92400e", fontFamily: "'IBM Plex Sans', sans-serif" }}>What is Chain Analysis?</div>
          <div style={{ fontSize: 12, color: "#b45309", fontFamily: "'IBM Plex Sans', sans-serif" }}>Understanding what this tool reveals about Bitcoin transactions</div>
        </div>
        <button style={{ background: "transparent", border: "1px solid #f59e0b", borderRadius: 6, padding: "4px 12px", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", cursor: "pointer", color: "#92400e", display: "flex", alignItems: "center", gap: 4 }}>
          {open ? "Hide" : "Show"} <span style={{ transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)", display: "inline-block" }}>▾</span>
        </button>
      </div>
      {open && (
        <div style={{ padding: "20px 24px", animation: "fadeIn 0.2s ease" }}>
          <div style={{ background: "#fff", border: "1px solid #fde68a", borderRadius: 10, padding: "16px 16px", marginBottom: 20 }}>
            <p style={{ fontSize: 13, color: "#78716c", lineHeight: 1.8, fontFamily: "'IBM Plex Sans', sans-serif" }}>
              Bitcoin transactions are public — anyone can see them on the blockchain. Chain analysis uses detective-style techniques called <strong style={{ color: "#92400e" }}>heuristics</strong> to figure out <em>who is doing what</em>. By studying patterns like which coins are spent together or how change is returned, analysts can link transactions to real people or organizations. This is why Bitcoin isn't as private as many think — and why privacy tools like CoinJoin exist.
            </p>
          </div>
          <div style={{ fontSize: 11, color: "#b45309", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, letterSpacing: "0.1em", marginBottom: 12 }}>HOW SHERLOCK ANALYSES A BLOCK — 5 STEPS</div>
          <div style={{ position: "relative" }}>
            <div style={{ position: "absolute", top: 16, left: "10%", right: "10%", height: 2, background: "linear-gradient(to right, #fde68a, #f59e0b, #fde68a)", zIndex: 0, borderRadius: 1 }} />
            <div style={{ display: "flex", gap: 10, position: "relative", zIndex: 1 }}>
              {steps.map((s, i) => (
                <div key={i} style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
                  <div style={{ width: 32, height: 32, borderRadius: "50%", flexShrink: 0, background: s.color, color: "#fff", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 13, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", boxShadow: `0 0 0 4px #fffbeb, 0 0 0 6px ${s.color}55`, marginBottom: 10 }}>{i + 1}</div>
                  <div style={{ width: "100%", background: "#fff", border: `1px solid ${s.color}40`, borderTop: `3px solid ${s.color}`, borderRadius: 10, padding: "12px 12px 14px", textAlign: "justify" }}>
                    <div style={{ fontSize: 22, marginBottom: 6 }}>{s.icon}</div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Sans', sans-serif", lineHeight: 1.3, marginBottom: 4 }}>{s.title}</div>
                    <div style={{ fontSize: 11, color: s.color, fontFamily: "'IBM Plex Mono', monospace", fontWeight: 600, marginBottom: 8 }}>{s.sub}</div>
                    <div style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Sans', sans-serif", lineHeight: 1.55 }}>{s.summary}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 16, padding: "10px 14px", background: "#fff7ed", border: "1px solid #fdba74", borderRadius: 8, fontSize: 12, color: "#9a3412", fontFamily: "'IBM Plex Sans', sans-serif", lineHeight: 1.6, display: "flex", alignItems: "flex-start", gap: 8 }}>
            <span style={{ fontSize: 16, flexShrink: 0 }}>⚠️</span>
            <span><strong>Privacy note:</strong> Chain analysis is probabilistic, not certain. A "flagged" transaction doesn't prove wrongdoing — it simply means a pattern was detected. These same techniques are used by blockchain forensics firms, exchanges for compliance, and researchers studying Bitcoin's privacy properties.</span>
          </div>
        </div>
      )}
    </div>
  );
}