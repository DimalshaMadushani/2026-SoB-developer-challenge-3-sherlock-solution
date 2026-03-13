import { useState, useEffect, useMemo, useRef } from "react";

// ── Global Styles ─────────────────────────────────────────────────────────────
const globalStyles = `
  @import url('https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500;600;700&family=IBM+Plex+Sans:wght@400;500;600;700&display=swap');

  *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

  :root {
    --cream: #faf9f6;
    --cream-dark: #f5f0e8;
    --cream-border: #e8e0d4;
    --amber: #f59e0b;
    --amber-light: #fef3c7;
    --amber-dark: #d97706;
    --amber-deep: #92400e;
    --stone-900: #1c1917;
    --stone-800: #292524;
    --stone-700: #44403c;
    --stone-600: #57534e;
    --stone-500: #78716c;
    --stone-400: #a8a29e;
    --stone-300: #d6d3d1;
    --stone-200: #e7e5e4;
    --stone-100: #f5f5f4;
    --font-mono: 'IBM Plex Mono', monospace;
    --font-sans: 'IBM Plex Sans', sans-serif;
    --radius-sm: 6px;
    --radius-md: 10px;
    --radius-lg: 14px;
    --shadow-sm: 0 1px 3px rgba(28,25,23,0.08);
    --shadow-md: 0 4px 16px rgba(28,25,23,0.10);
    --shadow-lg: 0 8px 32px rgba(28,25,23,0.14);
    --transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  }

  body { background: var(--cream); font-family: var(--font-sans); color: var(--stone-900); }

  ::selection { background: var(--amber-light); color: var(--amber-deep); }

  ::-webkit-scrollbar { width: 6px; height: 6px; }
  ::-webkit-scrollbar-track { background: var(--stone-100); }
  ::-webkit-scrollbar-thumb { background: var(--stone-300); border-radius: 3px; }
  ::-webkit-scrollbar-thumb:hover { background: var(--amber); }

  @keyframes fadeUp {
    from { opacity: 0; transform: translateY(12px); }
    to   { opacity: 1; transform: translateY(0); }
  }
  @keyframes fadeIn {
    from { opacity: 0; }
    to   { opacity: 1; }
  }
  @keyframes pulse-amber {
    0%, 100% { box-shadow: 0 0 0 0 rgba(245,158,11,0.4); }
    50%       { box-shadow: 0 0 0 6px rgba(245,158,11,0); }
  }
  @keyframes spin {
    from { transform: rotate(0deg); }
    to   { transform: rotate(360deg); }
  }
  @keyframes shimmer {
    0%   { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes bar-grow {
    from { width: 0; }
    to   { width: var(--bar-width); }
  }

  .fade-up { animation: fadeUp 0.4s cubic-bezier(0.4, 0, 0.2, 1) both; }
  .fade-up-1 { animation-delay: 0.05s; }
  .fade-up-2 { animation-delay: 0.1s; }
  .fade-up-3 { animation-delay: 0.15s; }
  .fade-up-4 { animation-delay: 0.2s; }
  .fade-up-5 { animation-delay: 0.25s; }

  .card {
    background: #fff;
    border: 1px solid var(--cream-border);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-sm);
    transition: var(--transition);
  }
  .card:hover { box-shadow: var(--shadow-md); }

  .btn {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 6px 14px; border-radius: var(--radius-sm);
    font-family: var(--font-mono); font-size: 11px; font-weight: 600;
    cursor: pointer; transition: var(--transition); border: 1px solid transparent;
    text-decoration: none; white-space: nowrap; letter-spacing: 0.02em;
  }
  .btn-amber {
    background: var(--amber); color: var(--stone-900); border-color: var(--amber-dark);
  }
  .btn-amber:hover { background: var(--amber-dark); transform: translateY(-1px); box-shadow: 0 4px 12px rgba(245,158,11,0.3); }
  .btn-ghost {
    background: transparent; color: var(--stone-500); border-color: var(--stone-200);
  }
  .btn-ghost:hover { background: var(--stone-100); color: var(--stone-700); border-color: var(--stone-300); }

  .tab-btn {
    background: none; border: none; cursor: pointer; padding: 10px 18px;
    font-family: var(--font-mono); font-size: 12px; font-weight: 500;
    color: var(--stone-400); border-bottom: 2px solid transparent;
    margin-bottom: -2px; transition: var(--transition); letter-spacing: 0.05em;
    text-transform: uppercase;
  }
  .tab-btn:hover { color: var(--stone-700); }
  .tab-btn.active { color: var(--amber); border-bottom-color: var(--amber); font-weight: 700; }

  .heuristic-row {
    display: flex; align-items: center; gap: 12; padding: 10px 12px;
    border-radius: var(--radius-sm); cursor: pointer; transition: var(--transition);
  }
  .heuristic-row:hover { background: var(--amber-light); }

  select, input {
    font-family: var(--font-mono); font-size: 12px;
    border: 1px solid var(--cream-border); border-radius: var(--radius-sm);
    padding: 6px 12px; background: #fff; color: var(--stone-700);
    outline: none; transition: var(--transition);
    appearance: none; -webkit-appearance: none;
  }
  select:hover, input:hover { border-color: var(--stone-300); }
  select:focus, input:focus { border-color: var(--amber); box-shadow: 0 0 0 3px rgba(245,158,11,0.15); }

  .tx-row {
    border-radius: var(--radius-sm);
    border: 1px solid var(--cream-border);
    border-left-width: 3px;
    margin-bottom: 6px;
    overflow: hidden;
    transition: var(--transition);
    background: #fff;
  }
  .tx-row:hover { box-shadow: var(--shadow-sm); transform: translateX(2px); }

  .stat-pill {
    display: inline-flex; align-items: center; gap: 6px;
    padding: 4px 10px; border-radius: 999px;
    font-family: var(--font-mono); font-size: 11px; font-weight: 600;
    background: var(--stone-100); color: var(--stone-600);
    border: 1px solid var(--stone-200);
  }

  .info-icon {
    display: inline-flex; align-items: center; justify-content: center;
    width: 16px; height: 16px; border-radius: 50%;
    background: var(--stone-200); color: var(--stone-500);
    font-size: 10px; font-style: normal; cursor: help;
    font-family: var(--font-sans); font-weight: 700;
    transition: var(--transition);
  }
  .info-icon:hover { background: var(--amber-light); color: var(--amber-deep); }

  .section-label {
    font-family: var(--font-mono); font-size: 10px; font-weight: 700;
    letter-spacing: 0.12em; text-transform: uppercase; color: var(--stone-400);
    margin-bottom: 4px;
  }
`;

// ── Types ──────────────────────────────────────────────────────────────────────
interface FileEntry { name: string; stem: string; }
interface FilesResponse { ok: boolean; files: FileEntry[]; }

interface FeeRateStats { min_sat_vb: number; max_sat_vb: number; median_sat_vb: number; mean_sat_vb: number; }
interface ScriptDist { [key: string]: number; }
interface AnalysisSummary {
  total_transactions_analyzed: number;
  heuristics_applied: string[];
  flagged_transactions: number;
  script_type_distribution: ScriptDist;
  fee_rate_stats: FeeRateStats;
}

interface HeuristicResult {
  detected: boolean;
  confidence?: string;
  input_count?: number;
  likely_change_index?: number | null;
  method?: string;
  reused_addresses?: string[];
  same_transaction?: boolean;
  cross_transaction_in_block?: boolean;
  equal_output_count?: number;
  equal_output_value_sats?: number | null;
  dominant_input_script_type?: string;
  input_count_consolidation?: number;
  output_count?: number;
  dominant_input_share?: number;
  count?: number;
  protocols?: string[];
  output_indexes?: number[] | null;
  round_kinds?: string[] | null;
}

interface Transaction {
  txid: string;
  classification: string;
  heuristics: { [key: string]: HeuristicResult };
}

interface Block {
  block_hash: string;
  block_height: number;
  timestamp?: number;
  tx_count: number;
  analysis_summary: AnalysisSummary;
  transactions: Transaction[];
}

interface ReportData {
  ok: boolean;
  mode: string;
  file: string;
  block_count: number;
  analysis_summary: AnalysisSummary;
  blocks: Block[];
}

// ── Constants ─────────────────────────────────────────────────────────────────
const CLASSIFICATION_COLORS: Record<string, { bg: string; text: string; border: string; label: string; icon: string }> = {
  simple_payment:  { bg: "#fef9ee", text: "#92400e", border: "#f59e0b", label: "Simple Payment", icon: "💸" },
  consolidation:   { bg: "#fdf4ff", text: "#6b21a8", border: "#a855f7", label: "Consolidation", icon: "📦" },
  coinjoin:        { bg: "#fff1f2", text: "#9f1239", border: "#f43f5e", label: "CoinJoin", icon: "🎭" },
  self_transfer:   { bg: "#f0fdf4", text: "#14532d", border: "#22c55e", label: "Self Transfer", icon: "↩️" },
  batch_payment:   { bg: "#eff6ff", text: "#1e3a8a", border: "#3b82f6", label: "Batch Payment", icon: "📨" },
  unknown:         { bg: "#f9fafb", text: "#374151", border: "#9ca3af", label: "Unknown", icon: "❓" },
};

const HEURISTIC_INFO: Record<string, { icon: string; name: string; description: string; layman: string }> = {
  cioh: {
    icon: "🔗",
    name: "Common Input Ownership",
    description: "All inputs likely belong to same entity",
    layman: "When multiple Bitcoin coins are spent together in one transaction, they probably all belong to the same person or wallet. This is the most powerful chain analysis tool — it links many transactions to one owner."
  },
  change_detection: {
    icon: "🔄",
    name: "Change Detection",
    description: "Identifies the likely 'change' output",
    layman: "Like getting change back after paying cash, Bitcoin transactions often return leftover funds to the sender. We can often spot which output is 'change' vs the actual payment — revealing the sender's wallet."
  },
  address_reuse: {
    icon: "♻️",
    name: "Address Reuse",
    description: "Same address appears multiple times",
    layman: "Reusing a Bitcoin address is like always using the same mailbox — it makes it easy to track all your activity and link different transactions to the same person across time."
  },
  coinjoin: {
    icon: "🎭",
    name: "CoinJoin Detection",
    description: "Multiple users mixing coins to hide identities",
    layman: "CoinJoin is a privacy technique where multiple people combine their transactions so outsiders can't tell who paid whom. We detect this by spotting equal-value outputs."
  },
  consolidation: {
    icon: "📦",
    name: "Consolidation",
    description: "Many inputs merged into fewer outputs",
    layman: "This is like gathering scattered coins from your couch and putting them in your wallet. A user is cleaning up many small Bitcoin amounts into one larger amount."
  },
  self_transfer: {
    icon: "↩️",
    name: "Self Transfer",
    description: "Funds moving between own addresses",
    layman: "The sender appears to be moving Bitcoin between their own wallets — like moving money between your own bank accounts. No external payment is happening."
  },
  op_return: {
    icon: "📝",
    name: "OP_RETURN Data",
    description: "Data embedded in the blockchain",
    layman: "Some transactions store tiny amounts of data on Bitcoin's blockchain — like leaving a note. These outputs can't be spent and are used for timestamping or messaging."
  },
  round_number_payment: {
    icon: "🎯",
    name: "Round Number Payment",
    description: "Output value is a round BTC amount",
    layman: "Payments tend to be round numbers (like 0.01 BTC), while change is often an irregular amount. Round outputs are likely the actual payment to someone else."
  },
};

const SCRIPT_TYPE_COLORS: Record<string, string> = {
  p2wpkh: "#f59e0b",
  p2tr:   "#8b5cf6",
  p2sh:   "#3b82f6",
  p2pkh:  "#10b981",
  p2wsh:  "#f97316",
  op_return: "#6b7280",
  unknown: "#d1d5db",
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function fmt(n: number): string { return n.toLocaleString(); }
function fmtHash(hash: string, len = 12): string { return hash.slice(0, len) + "…" + hash.slice(-6); }
function fmtTimestamp(ts?: number): string {
  if (!ts) return "N/A";
  return new Date(ts * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
function confidenceColor(c?: string): string {
  if (c === "high") return "#22c55e";
  if (c === "medium") return "#f59e0b";
  return "#9ca3af";
}

// ── Tooltip Component ─────────────────────────────────────────────────────────
function Tooltip({ text, children }: { text: string; children: React.ReactNode }) {
  const [show, setShow] = useState(false);
  const ref = useRef<HTMLSpanElement>(null);
  return (
    <span ref={ref} style={{ position: "relative", display: "inline-block" }}
      onMouseEnter={() => setShow(true)} onMouseLeave={() => setShow(false)}>
      {children}
      {show && (
        <span style={{
          position: "absolute", bottom: "calc(100% + 8px)", left: "50%",
          transform: "translateX(-50%)", background: "#1c1917", color: "#fef3c7",
          padding: "8px 12px", borderRadius: "8px", fontSize: "12px", lineHeight: "1.6",
          width: "260px", zIndex: 9999, whiteSpace: "normal", textAlign: "left",
          boxShadow: "0 8px 24px rgba(0,0,0,0.25)", fontFamily: "'IBM Plex Mono', monospace",
          border: "1px solid #44403c", animation: "fadeIn 0.15s ease",
          pointerEvents: "none",
        }}>
          {text}
          <span style={{
            position: "absolute", top: "100%", left: "50%", transform: "translateX(-50%)",
            width: 0, height: 0, borderLeft: "6px solid transparent",
            borderRight: "6px solid transparent", borderTop: "6px solid #1c1917"
          }} />
        </span>
      )}
    </span>
  );
}

// ── Donut Chart ───────────────────────────────────────────────────────────────
function DonutChart({ data, size = 160 }: { data: { label: string; value: number; color: string }[]; size?: number }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const [hovered, setHovered] = useState<string | null>(null);
  const slices = data.reduce<{ label: string; value: number; color: string; start: number; end: number }[]>((acc, d) => {
    const start = acc.length > 0 ? acc[acc.length - 1].end : 0;
    const end = start + d.value / total;
    acc.push({ ...d, start, end });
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
    <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
      <svg width={size} height={size} style={{ flexShrink: 0 }}>
        {slices.map(s => (
          <path key={s.label}
            d={describeArc(cx, cy, r, inner, s.start, s.end)}
            fill={s.color}
            opacity={hovered && hovered !== s.label ? 0.3 : 1}
            style={{ cursor: "pointer", transition: "opacity 0.2s, transform 0.2s", transformOrigin: `${cx}px ${cy}px`,
              transform: hovered === s.label ? "scale(1.04)" : "scale(1)" }}
            onMouseEnter={() => setHovered(s.label)}
            onMouseLeave={() => setHovered(null)}
          />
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
      <div style={{ display: "flex", flexDirection: "column", gap: 6, flex: 1 }}>
        {slices.map(s => (
          <div key={s.label}
            style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer",
              opacity: hovered && hovered !== s.label ? 0.4 : 1,
              transition: "opacity 0.2s", padding: "2px 6px", borderRadius: 4,
              background: hovered === s.label ? "#fafaf9" : "transparent" }}
            onMouseEnter={() => setHovered(s.label)} onMouseLeave={() => setHovered(null)}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: s.color, flexShrink: 0 }} />
            <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#57534e", flex: 1 }}>{s.label}</span>
            <span style={{ fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917", fontWeight: 700 }}>
              {((s.value / total) * 100).toFixed(1)}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Animated Bar ──────────────────────────────────────────────────────────────
function AnimatedBar({ pct, color, height = 18 }: { pct: number; color: string; height?: number }) {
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

// ── Fee Rate Stats ────────────────────────────────────────────────────────────
function FeeRateBar({ stats }: { stats: FeeRateStats }) {
  const max = stats.max_sat_vb;
  const bars = [
    { label: "Min", value: stats.min_sat_vb, color: "#10b981" },
    { label: "Median", value: stats.median_sat_vb, color: "#f59e0b" },
    { label: "Mean", value: stats.mean_sat_vb, color: "#f97316" },
    { label: "Max", value: stats.max_sat_vb, color: "#ef4444" },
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

// ── Classification Badge ──────────────────────────────────────────────────────
function ClassBadge({ cls }: { cls: string }) {
  const c = CLASSIFICATION_COLORS[cls] || CLASSIFICATION_COLORS.unknown;
  return (
    <span style={{
      background: c.bg, color: c.text, border: `1px solid ${c.border}`,
      borderRadius: 999, padding: "2px 10px", fontSize: 11,
      fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700,
      whiteSpace: "nowrap", display: "inline-flex", alignItems: "center", gap: 4,
      letterSpacing: "0.01em",
    }}>
      <span style={{ fontSize: 10 }}>{c.icon}</span> {c.label}
    </span>
  );
}

// ── Heuristic Pill ────────────────────────────────────────────────────────────
function HeuristicPill({ id, result }: { id: string; result: HeuristicResult }) {
  const info = HEURISTIC_INFO[id] || { icon: "🔍", name: id, description: id, layman: id };
  return (
    <Tooltip text={info.layman}>
      <span style={{
        display: "inline-flex", alignItems: "center", gap: 4,
        background: result.detected ? "#fef3c7" : "#f3f4f6",
        color: result.detected ? "#92400e" : "#6b7280",
        border: `1px solid ${result.detected ? "#f59e0b" : "#e5e7eb"}`,
        borderRadius: 999, padding: "2px 9px", fontSize: 11,
        fontFamily: "'IBM Plex Mono', monospace", cursor: "help",
        transition: "all 0.2s",
      }}>
        {info.icon} {info.name}
        {result.detected && result.confidence && (
          <span style={{
            width: 6, height: 6, borderRadius: "50%",
            background: confidenceColor(result.confidence), display: "inline-block", flexShrink: 0
          }} />
        )}
      </span>
    </Tooltip>
  );
}

// ── Heuristic Card ────────────────────────────────────────────────────────────
function HeuristicCard({ id, result }: { id: string; result: HeuristicResult }) {
  const info = HEURISTIC_INFO[id] || { icon: "🔍", name: id, description: "", layman: "" };
  const detected = result.detected;
  return (
    <div style={{
      border: `1px solid ${detected ? "#f59e0b" : "#e7e5e4"}`,
      borderLeft: `3px solid ${detected ? "#f59e0b" : "#e7e5e4"}`,
      borderRadius: 8, padding: "12px 14px",
      background: detected ? "#fffbeb" : "#fafaf9",
      transition: "all 0.2s",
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
          {result.input_count !== undefined && <Detail label="Inputs" value={String(result.input_count)} />}
          {result.output_count !== undefined && <Detail label="Outputs" value={String(result.output_count)} />}
          {result.likely_change_index != null && <Detail label="Change idx" value={String(result.likely_change_index)} />}
          {result.method && result.method !== "none" && result.method !== "ambiguous" && <Detail label="Method" value={result.method.replace(/\+/g, " + ")} />}
          {result.equal_output_value_sats != null && <Detail label="Equal value" value={fmt(result.equal_output_value_sats) + " sats"} />}
          {result.reused_addresses?.length && result.reused_addresses.length > 0 && (
            <Detail label="Reused addrs" value={String(result.reused_addresses?.length ?? 0)} />
          )}
          {result.protocols && result.protocols.length > 0 && <Detail label="Protocols" value={result.protocols.join(", ")} />}
          {result.dominant_input_script_type && <Detail label="Script type" value={result.dominant_input_script_type} />}
        </div>
      )}
      <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.6, fontFamily: "'IBM Plex Sans', sans-serif" }}>
        {info.layman}
      </div>
    </div>
  );
}

function Detail({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <div style={{
      fontSize: 11, fontFamily: "'IBM Plex Mono', monospace",
      background: "#fff", border: "1px solid #e7e5e4", borderRadius: 4, padding: "2px 8px",
    }}>
      <span style={{ color: "#a8a29e" }}>{label}: </span>
      <span style={{ color: color || "#1c1917", fontWeight: 700 }}>{value}</span>
    </div>
  );
}

// ── Transaction Flow Graph ────────────────────────────────────────────────────
function TxGraph({ tx }: { tx: Transaction }) {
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
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", marginBottom: 4 }}>
            INPUTS ({fmt(inputCount)})
          </div>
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
                <span style={{ marginLeft: "auto", fontSize: 9, color: "#92400e", background: "#fef3c7", padding: "1px 6px", borderRadius: 3 }}>
                  same owner?
                </span>
              )}
            </div>
          ))}
          {inputCount > maxShow && (
            <div style={{ textAlign: "center", fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", padding: "4px 0" }}>
              +{inputCount - maxShow} more inputs
            </div>
          )}
        </div>

        {/* Center Arrow */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 4, flexShrink: 0 }}>
          <div style={{ width: 40, height: 2, background: `linear-gradient(to right, ${cls.border}, ${cls.border}80)`, borderRadius: 1 }} />
          <div style={{
            width: 36, height: 36, borderRadius: "50%", background: cls.bg,
            border: `2px solid ${cls.border}`, display: "flex", alignItems: "center",
            justifyContent: "center", fontSize: 14,
          }}>
            {cls.icon}
          </div>
          <div style={{ width: 40, height: 2, background: `linear-gradient(to right, ${cls.border}80, ${cls.border})`, borderRadius: 1 }} />
          <div style={{ fontSize: 9, color: cls.text, fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", fontWeight: 600 }}>
            {tx.classification.replace(/_/g, " ")}
          </div>
        </div>

        {/* Outputs */}
        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 5 }}>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", textAlign: "center", marginBottom: 4 }}>
            OUTPUTS ({fmt(outputCount)})
          </div>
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
                {isChange && (
                  <span style={{ marginLeft: "auto", fontSize: 9, color: "#14532d", background: "#dcfce7", padding: "1px 6px", borderRadius: 3 }}>
                    change
                  </span>
                )}
              </div>
            );
          })}
          {outputCount > maxShow && (
            <div style={{ textAlign: "center", fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", padding: "4px 0" }}>
              +{outputCount - maxShow} more outputs
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Transaction Row ───────────────────────────────────────────────────────────
function TransactionRow({ tx }: { tx: Transaction }) {
  const [expanded, setExpanded] = useState(false);
  const c = CLASSIFICATION_COLORS[tx.classification] || CLASSIFICATION_COLORS.unknown;
  const detectedHeuristics = Object.entries(tx.heuristics).filter(([, v]) => v.detected);

  return (
    <div className="tx-row" style={{ borderLeftColor: c.border, background: expanded ? c.bg : "#fff" }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 10, padding: "10px 14px",
        cursor: "pointer", userSelect: "none"
      }} onClick={() => setExpanded(e => !e)}>
        <span style={{ fontSize: 14, color: "#a8a29e", transition: "transform 0.2s", transform: expanded ? "rotate(90deg)" : "rotate(0deg)", display: "inline-block" }}>▶</span>
        <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "#57534e", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
          {fmtHash(tx.txid, 22)}
        </span>
        <ClassBadge cls={tx.classification} />
        <div style={{ display: "flex", gap: 4, flexWrap: "wrap" }}>
          {detectedHeuristics.slice(0, 3).map(([id, r]) => (
            <HeuristicPill key={id} id={id} result={r} />
          ))}
          {detectedHeuristics.length > 3 && (
            <span style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", alignSelf: "center" }}>
              +{detectedHeuristics.length - 3} more
            </span>
          )}
        </div>
      </div>

      {expanded && (
        <div style={{ padding: "0 14px 16px", borderTop: `1px solid ${c.border}40`, animation: "fadeIn 0.2s ease" }}>
          <div style={{ marginTop: 12, marginBottom: 10 }}>
            <div className="section-label">FULL TXID</div>
            <div style={{
              fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#1c1917",
              background: "#f5f5f4", padding: "6px 10px", borderRadius: 6,
              wordBreak: "break-all", border: "1px solid #e7e5e4", marginTop: 4,
            }}>
              {tx.txid}
            </div>
          </div>
          <TxGraph tx={tx} />
          <div style={{ marginTop: 16 }}>
            <div className="section-label" style={{ marginBottom: 10 }}>HEURISTIC ANALYSIS</div>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(290px, 1fr))", gap: 8 }}>
              {Object.entries(tx.heuristics).map(([id, result]) => (
                <HeuristicCard key={id} id={id} result={result} />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Block Overview Card ───────────────────────────────────────────────────────
function BlockOverviewCard({ block, isSelected, onClick }: { block: Block; isSelected: boolean; onClick: () => void }) {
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
      <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, letterSpacing: "0.08em" }}>
        BLOCK #{fmt(block.block_height)}
      </div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#78716c", marginTop: 2 }}>
        {fmtHash(block.block_hash, 10)}
      </div>
      <div style={{ display: "flex", gap: 16, marginTop: 10 }}>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917" }}>{fmt(block.tx_count)}</div>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>transactions</div>
        </div>
        <div>
          <div style={{ fontSize: 20, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color: flagPct > 50 ? "#ef4444" : "#f59e0b" }}>
            {flagPct.toFixed(0)}%
          </div>
          <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>flagged</div>
        </div>
      </div>
      {isSelected && (
        <div style={{ marginTop: 8, height: 3, background: "#f59e0b", borderRadius: 999, animation: "pulse-amber 2s infinite" }} />
      )}
    </div>
  );
}

// ── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, sub, color = "#1c1917", tooltip }: { label: string; value: string; sub?: string; color?: string; tooltip?: string }) {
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

// ── Explainer Banner ──────────────────────────────────────────────────────────
function ExplainerBanner() {
  const [open, setOpen] = useState(true);
  return (
    <div style={{
      background: "linear-gradient(135deg, #fffbeb 0%, #fef9f0 100%)",
      border: "1px solid #f59e0b", borderRadius: 12, marginBottom: 24,
      overflow: "hidden", transition: "all 0.3s",
    }}>
      <div style={{
        display: "flex", alignItems: "center", gap: 12, padding: "14px 20px",
        cursor: "pointer", borderBottom: open ? "1px solid #fde68a" : "none",
      }} onClick={() => setOpen(o => !o)}>
        <span style={{ fontSize: 20 }}>💡</span>
        <div style={{ flex: 1 }}>
          <div style={{ fontWeight: 700, fontSize: 15, color: "#92400e", fontFamily: "'IBM Plex Sans', sans-serif" }}>
            What is Chain Analysis?
          </div>
          <div style={{ fontSize: 12, color: "#b45309", fontFamily: "'IBM Plex Sans', sans-serif" }}>
            Understanding what this tool reveals about Bitcoin transactions
          </div>
        </div>
        <button style={{
          background: "transparent", border: "1px solid #f59e0b", borderRadius: 6,
          padding: "4px 12px", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace",
          cursor: "pointer", color: "#92400e", display: "flex", alignItems: "center", gap: 4,
        }}>
          {open ? "Hide" : "Show"} <span style={{ transition: "transform 0.2s", transform: open ? "rotate(180deg)" : "rotate(0deg)", display: "inline-block" }}>▾</span>
        </button>
      </div>
      {open && (
        <div style={{ padding: "16px 20px", animation: "fadeIn 0.2s ease" }}>
          <p style={{ fontSize: 13, color: "#78716c", lineHeight: 1.8, marginBottom: 16, fontFamily: "'IBM Plex Sans', sans-serif", maxWidth: "72ch" }}>
            Bitcoin transactions are public — anyone can see them on the blockchain. Chain analysis uses detective-style techniques
            called <strong style={{ color: "#92400e" }}>heuristics</strong> to figure out <em>who is doing what</em>. By studying patterns
            like which coins are spent together or how change is returned, analysts can link transactions to real people or organizations.
            This is why Bitcoin isn't as private as many think — and why privacy tools like CoinJoin exist.
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            {[
              { step: "Step 1", icon: "🪙", title: "Your Coins (UTXOs)", sub: "Individual pieces of bitcoin" },
              { step: "Step 2", icon: "🔗", title: "Ownership Links", sub: "Common input heuristic" },
              { step: "Step 3", icon: "🔄", title: "Change Detection", sub: "Spot leftover returns" },
              { step: "Step 4", icon: "🏷️", title: "Classification", sub: "Label each transaction" },
              { step: "Step 5", icon: "📊", title: "Block Statistics", sub: "Patterns across the block" },
            ].map((s, i) => (
              <div key={i} style={{
                background: "#fff", border: "1px solid #fde68a", borderRadius: 8,
                padding: "10px 14px", minWidth: 130, flex: "1 1 130px",
              }}>
                <div style={{ fontSize: 10, color: "#b45309", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, marginBottom: 6 }}>{s.step}</div>
                <div style={{ fontSize: 18, marginBottom: 4 }}>{s.icon}</div>
                <div style={{ fontSize: 12, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Sans', sans-serif" }}>{s.title}</div>
                <div style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Sans', sans-serif" }}>{s.sub}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Main App ──────────────────────────────────────────────────────────────────
export default function App() {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [selectedStem, setSelectedStem] = useState<string>("");
  const [report, setReport] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedBlockIdx, setSelectedBlockIdx] = useState(0);
  const [filterClass, setFilterClass] = useState("");
  const [filterHeuristic, setFilterHeuristic] = useState("");
  const [txSearch, setTxSearch] = useState("");
  const [txPage, setTxPage] = useState(0);
  const [activeTab, setActiveTab] = useState<"overview" | "blocks" | "transactions">("overview");
  const TX_PER_PAGE = 50;

  useEffect(() => {
    fetch("/api/files").then(r => r.json()).then((d: FilesResponse) => {
      if (d.ok) { setFiles(d.files); if (d.files.length > 0) setSelectedStem(d.files[0].stem); }
    }).catch(() => setError("Failed to load files"));
  }, []);

  useEffect(() => {
    if (!selectedStem) return;
    queueMicrotask(() => {
      setLoading(true);
      setError(null);
      setReport(null);
    });
    // Only reset selectedBlockIdx and txPage if selectedStem actually changed
    // This avoids cascading renders from multiple setState calls in one effect
    // Move these resets to the onChange handler for selectedStem below
    fetch(`/api/report/${selectedStem}`).then(r => r.json()).then((d: ReportData) => {
      if (d.ok) setReport(d); else setError("Report error");
    }).catch(() => setError("Failed to load report")).finally(() => setLoading(false));
  }, [selectedStem]);

  const selectedBlock = report?.blocks[selectedBlockIdx] ?? null;

  const filteredTxs = useMemo(() => {
    if (!selectedBlock) return [];
    return selectedBlock.transactions.filter(tx => {
      if (filterClass && tx.classification !== filterClass) return false;
      if (filterHeuristic && !tx.heuristics[filterHeuristic]?.detected) return false;
      if (txSearch && !tx.txid.includes(txSearch)) return false;
      return true;
    });
  }, [selectedBlock, filterClass, filterHeuristic, txSearch]);

  const pagedTxs = filteredTxs.slice(txPage * TX_PER_PAGE, (txPage + 1) * TX_PER_PAGE);
  const totalPages = Math.ceil(filteredTxs.length / TX_PER_PAGE);

  const classDistrib = useMemo(() => {
    if (!selectedBlock) return [];
    const counts: Record<string, number> = {};
    selectedBlock.transactions.forEach(tx => { counts[tx.classification] = (counts[tx.classification] || 0) + 1; });
    return Object.entries(counts).map(([k, v]) => ({
      label: CLASSIFICATION_COLORS[k]?.label || k, value: v,
      color: CLASSIFICATION_COLORS[k]?.border || "#9ca3af"
    })).sort((a, b) => b.value - a.value);
  }, [selectedBlock]);

  const scriptDist = useMemo(() => {
    if (!selectedBlock) return [];
    return Object.entries(selectedBlock.analysis_summary.script_type_distribution)
      .map(([k, v]) => ({ label: k, value: v, color: SCRIPT_TYPE_COLORS[k] || "#9ca3af" }))
      .sort((a, b) => b.value - a.value);
  }, [selectedBlock]);

  const heurCount = useMemo(() => {
    if (!selectedBlock) return [];
    const counts: Record<string, number> = {};
    selectedBlock.transactions.forEach(tx => {
      Object.entries(tx.heuristics).forEach(([id, r]) => { if (r.detected) counts[id] = (counts[id] || 0) + 1; });
    });
    return Object.entries(counts)
      .map(([id, count]) => ({ id, count, info: HEURISTIC_INFO[id] || { icon: "🔍", name: id } }))
      .sort((a, b) => b.count - a.count);
  }, [selectedBlock]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <style>{globalStyles}</style>
      <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "var(--font-sans)" }}>

        {/* ── Header ── */}
        <header style={{
          background: "#1c1917",
          borderBottom: "2px solid #f59e0b",
          padding: "0 28px",
          display: "flex", alignItems: "center", height: 60, gap: 16,
          position: "sticky", top: 0, zIndex: 100,
          boxShadow: "0 4px 20px rgba(0,0,0,0.3)",
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 36, height: 36, background: "#f59e0b", borderRadius: 10,
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 18, fontWeight: 700, flexShrink: 0, boxShadow: "0 2px 8px rgba(245,158,11,0.4)"
            }}>
              🔍
            </div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: "#fef3c7", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.04em" }}>
                SHERLOCK
              </div>
              <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.06em" }}>
                BITCOIN CHAIN ANALYSIS
              </div>
            </div>
          </div>

          <div style={{ width: 1, height: 32, background: "#44403c", margin: "0 8px" }} />

          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace" }}>Block file:</span>
            <div style={{ position: "relative" }}>
              <select
                value={selectedStem}
                onChange={e => {
                  setSelectedStem(e.target.value);
                  setSelectedBlockIdx(0);
                  setTxPage(0);
                }}
                style={{
                  background: "#292524", color: "#fef3c7", border: "1px solid #f59e0b40",
                  borderRadius: 6, padding: "5px 32px 5px 12px", fontSize: 12,
                  fontFamily: "'IBM Plex Mono', monospace", cursor: "pointer", outline: "none",
                }}>
                {files.map(f => <option key={f.stem} value={f.stem}>{f.name}</option>)}
              </select>
              <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#f59e0b", pointerEvents: "none", fontSize: 10 }}>▾</span>
            </div>
          </div>

          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 10, color: "#57534e", fontFamily: "'IBM Plex Mono', monospace" }}>
              frontend: 3000 · api: 8000
            </span>
          </div>
        </header>

        {/* ── Loading ── */}
        {loading && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 100, gap: 20 }}>
            <div style={{ width: 48, height: 48, border: "3px solid #e7e5e4", borderTopColor: "#f59e0b", borderRadius: "50%", animation: "spin 0.8s linear infinite" }} />
            <div style={{ fontSize: 14, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace" }}>Analyzing blockchain data…</div>
          </div>
        )}

        {/* ── Error ── */}
        {error && (
          <div style={{ padding: "24px 28px" }}>
            <div style={{ background: "#fef2f2", border: "1px solid #fca5a5", borderRadius: 10, padding: "14px 18px", color: "#991b1b", fontSize: 13, fontFamily: "'IBM Plex Sans', sans-serif", display: "flex", alignItems: "center", gap: 10 }}>
              <span style={{ fontSize: 18 }}>⚠️</span> {error}
            </div>
          </div>
        )}

        {/* ── Empty State ── */}
        {!loading && !error && !report && (
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: 100, gap: 16 }}>
            <div style={{ fontSize: 56, filter: "drop-shadow(0 4px 8px rgba(0,0,0,0.1))" }}>🔍</div>
            <div style={{ fontSize: 16, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace" }}>Select a block file to begin analysis</div>
          </div>
        )}

        {/* ── Main Content ── */}
        {report && !loading && (
          <div style={{ maxWidth: 1400, margin: "0 auto", padding: "28px 24px" }}>

            {/* File Summary Banner */}
            <div className="fade-up" style={{
              background: "#1c1917", borderRadius: 14, padding: "20px 24px", marginBottom: 28,
              border: "1px solid #44403c", display: "flex", flexWrap: "wrap", gap: 28, alignItems: "center",
              boxShadow: "0 8px 32px rgba(0,0,0,0.2)",
            }}>
              <div>
                <div style={{ fontSize: 10, color: "#57534e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700 }}>ANALYSIS FILE</div>
                <div style={{ fontSize: 18, color: "#fef3c7", fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{report.file}</div>
              </div>
              {[
                { label: "BLOCKS", value: fmt(report.block_count) },
                { label: "TOTAL TXS", value: fmt(report.analysis_summary.total_transactions_analyzed) },
                { label: "FLAGGED", value: fmt(report.analysis_summary.flagged_transactions) },
                { label: "HEURISTICS", value: String(report.analysis_summary.heuristics_applied.length) },
                { label: "MEDIAN FEE", value: report.analysis_summary.fee_rate_stats.median_sat_vb + " sat/vB" },
              ].map(s => (
                <div key={s.label} style={{ borderLeft: "1px solid #44403c", paddingLeft: 24 }}>
                  <div style={{ fontSize: 10, color: "#57534e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700 }}>{s.label}</div>
                  <div style={{ fontSize: 22, color: "#f59e0b", fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{s.value}</div>
                </div>
              ))}
              <div style={{ marginLeft: "auto" }}>
                <div style={{ fontSize: 10, color: "#57534e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700, marginBottom: 8 }}>HEURISTICS APPLIED</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {report.analysis_summary.heuristics_applied.map(h => (
                    <Tooltip key={h} text={HEURISTIC_INFO[h]?.layman || h}>
                      <span style={{
                        background: "#292524", color: "#fef3c7", border: "1px solid #44403c",
                        borderRadius: 6, padding: "3px 10px", fontSize: 11,
                        fontFamily: "'IBM Plex Mono', monospace", cursor: "help",
                        transition: "all 0.2s", display: "inline-flex", alignItems: "center", gap: 5,
                      }}
                        onMouseEnter={e => { e.currentTarget.style.borderColor = "#f59e0b"; e.currentTarget.style.color = "#f59e0b"; }}
                        onMouseLeave={e => { e.currentTarget.style.borderColor = "#44403c"; e.currentTarget.style.color = "#fef3c7"; }}
                      >
                        {HEURISTIC_INFO[h]?.icon || "🔍"} {h}
                      </span>
                    </Tooltip>
                  ))}
                </div>
              </div>
            </div>

            {/* Block Selector */}
            <div className="fade-up fade-up-1" style={{ marginBottom: 24 }}>
              <div style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", marginBottom: 10, fontWeight: 700, letterSpacing: "0.08em" }}>
                SELECT BLOCK <span style={{ color: "#a8a29e", fontWeight: 400 }}>({report.block_count} blocks in file)</span>
              </div>
              <div style={{ display: "flex", gap: 10, overflowX: "auto", paddingBottom: 10 }}>
                {report.blocks.map((block, idx) => (
                  <BlockOverviewCard key={block.block_hash} block={block} isSelected={idx === selectedBlockIdx}
                    onClick={() => { setSelectedBlockIdx(idx); setTxPage(0); setFilterClass(""); setFilterHeuristic(""); }} />
                ))}
              </div>
            </div>

            {/* Selected Block Detail */}
            {selectedBlock && (
              <div className="fade-up fade-up-2">

                {/* Block Info Bar */}
                <div className="card" style={{ padding: "16px 20px", marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="section-label">BLOCK HASH</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#57534e", wordBreak: "break-all", marginTop: 4 }}>
                      {selectedBlock.block_hash}
                    </div>
                  </div>
                  {[
                    { label: "HEIGHT", value: fmt(selectedBlock.block_height) },
                    { label: "TIMESTAMP", value: fmtTimestamp(selectedBlock.timestamp) },
                    { label: "TRANSACTIONS", value: fmt(selectedBlock.tx_count) },
                    { label: "FLAGGED", value: `${fmt(selectedBlock.analysis_summary.flagged_transactions)} (${(selectedBlock.analysis_summary.flagged_transactions / selectedBlock.tx_count * 100).toFixed(1)}%)` },
                  ].map(s => (
                    <div key={s.label} style={{ minWidth: 120, borderLeft: "1px solid #e7e5e4", paddingLeft: 20 }}>
                      <div className="section-label">{s.label}</div>
                      <div style={{ fontSize: 15, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace", marginTop: 4 }}>{s.value}</div>
                    </div>
                  ))}
                </div>

                {/* Tabs */}
                <div style={{ display: "flex", gap: 0, borderBottom: "2px solid #e7e5e4", marginBottom: 20 }}>
                  {(["overview", "blocks", "transactions"] as const).map(tab => (
                    <button key={tab} className={`tab-btn ${activeTab === tab ? "active" : ""}`} onClick={() => setActiveTab(tab)}>
                      {tab === "overview" ? "📊 Overview" : tab === "blocks" ? "⛓️ Block Stats" : "📋 Transactions"}
                    </button>
                  ))}
                </div>

                {/* ── TAB: Overview ── */}
                {activeTab === "overview" && (
                  <div style={{ animation: "fadeUp 0.3s ease" }}>
                    <ExplainerBanner />

                    {/* Stats Grid */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 16, marginBottom: 20 }}>
                      <div className="card" style={{ padding: 20 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 2 }}>
                          <Tooltip text="Script types define how Bitcoin outputs can be spent. Modern wallets use P2WPKH or P2TR for efficiency and privacy.">
                            <span style={{ cursor: "help", borderBottom: "1px dashed #a8a29e" }}>Script Type Distribution</span>
                          </Tooltip>
                        </div>
                        <div style={{ fontSize: 11, color: "#a8a29e", marginBottom: 14, fontFamily: "'IBM Plex Sans', sans-serif" }}>How outputs are locked on-chain</div>
                        <DonutChart data={scriptDist} />
                      </div>

                      <div className="card" style={{ padding: 20 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 2 }}>
                          <Tooltip text="Each transaction is classified based on its pattern of inputs and outputs. Simple payments are the most common type.">
                            <span style={{ cursor: "help", borderBottom: "1px dashed #a8a29e" }}>Transaction Classifications</span>
                          </Tooltip>
                        </div>
                        <div style={{ fontSize: 11, color: "#a8a29e", marginBottom: 14, fontFamily: "'IBM Plex Sans', sans-serif" }}>What each transaction is doing</div>
                        <DonutChart data={classDistrib} />
                      </div>

                      <div className="card" style={{ padding: 20 }}>
                        <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 2 }}>
                          <Tooltip text="Fee rate (sat/vB) is how much a user paid per byte of their transaction. Higher fees = faster confirmation. Low fees may indicate spam.">
                            <span style={{ cursor: "help", borderBottom: "1px dashed #a8a29e" }}>Fee Rate Distribution</span>
                          </Tooltip>
                        </div>
                        <div style={{ fontSize: 11, color: "#a8a29e", marginBottom: 14, fontFamily: "'IBM Plex Sans', sans-serif" }}>Satoshis per virtual byte paid to miners</div>
                        <FeeRateBar stats={selectedBlock.analysis_summary.fee_rate_stats} />
                      </div>
                    </div>

                    {/* Heuristic Breakdown */}
                    <div className="card" style={{ padding: 20 }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                        <span style={{ fontSize: 16 }}>🔍</span>
                        <span style={{ fontWeight: 700, fontSize: 13, color: "#1c1917" }}>Heuristic Detections</span>
                      </div>
                      <div style={{ fontSize: 12, color: "#a8a29e", marginBottom: 16, fontFamily: "'IBM Plex Sans', sans-serif" }}>
                        How many transactions triggered each pattern — click any row to filter the transaction list
                      </div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        {heurCount.map(({ id, count, info }) => {
                          const pct = selectedBlock.tx_count > 0 ? (count / selectedBlock.tx_count) * 100 : 0;
                          return (
                            <div key={id}
                              className="heuristic-row"
                              style={{ display: "flex", alignItems: "center", gap: 12, padding: "10px 12px", borderRadius: 8, cursor: "pointer", transition: "all 0.2s" }}
                              onClick={() => { setFilterHeuristic(id); setActiveTab("transactions"); setTxPage(0); }}
                              onMouseEnter={e => { e.currentTarget.style.background = "#fffbeb"; }}
                              onMouseLeave={e => { e.currentTarget.style.background = "transparent"; }}
                            >
                              <Tooltip text={(HEURISTIC_INFO[id]?.layman) || id}>
                                <span style={{ width: 28, textAlign: "center", fontSize: 18, cursor: "help" }}>{info.icon}</span>
                              </Tooltip>
                              <span style={{ width: 190, fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: "#57534e", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{info.name}</span>
                              <AnimatedBar pct={pct} color="#f59e0b" height={14} />
                              <span style={{ width: 55, textAlign: "right", fontSize: 13, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(count)}</span>
                              <span style={{ width: 45, textAlign: "right", fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>{pct.toFixed(1)}%</span>
                              <span style={{ fontSize: 12, color: "#f59e0b" }}>→</span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── TAB: Block Stats ── */}
                {activeTab === "blocks" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16, animation: "fadeUp 0.3s ease" }}>

                    {/* Summary stats */}
                    <div className="card" style={{ padding: 20, gridColumn: "1 / -1" }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 14 }}>📊 Block Summary</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                        {[
                          { label: "TOTAL TRANSACTIONS", value: fmt(selectedBlock.tx_count), tooltip: "Total number of transactions in this Bitcoin block" },
                          { label: "FLAGGED", value: fmt(selectedBlock.analysis_summary.flagged_transactions), tooltip: "Transactions where at least one heuristic was detected" },
                          { label: "HEURISTICS APPLIED", value: String(selectedBlock.analysis_summary.heuristics_applied.length), tooltip: "Number of different detection patterns tested" },
                          { label: "BLOCK HEIGHT", value: fmt(selectedBlock.block_height), tooltip: "The position of this block in the Bitcoin blockchain" },
                        ].map(s => (
                          <div key={s.label} style={{ flex: "1 1 150px" }}>
                            <StatCard label={s.label} value={s.value} tooltip={s.tooltip} />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Classification breakdown */}
                    <div className="card" style={{ padding: 20 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 16 }}>Transaction Types</div>
                      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                        {Object.entries(CLASSIFICATION_COLORS).map(([k, v]) => {
                          const count = selectedBlock.transactions.filter(t => t.classification === k).length;
                          if (count === 0) return null;
                          const pct = (count / selectedBlock.tx_count) * 100;
                          return (
                            <div key={k} style={{ cursor: "pointer" }}
                              onClick={() => { setFilterClass(k); setActiveTab("transactions"); setTxPage(0); }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
                                <span style={{ fontSize: 14 }}>{v.icon}</span>
                                <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: "#57534e", flex: 1 }}>{v.label}</span>
                                <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", color: "#1c1917" }}>{fmt(count)}</span>
                                <span style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", width: 40, textAlign: "right" }}>{pct.toFixed(1)}%</span>
                              </div>
                              <AnimatedBar pct={pct} color={v.border} height={8} />
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Fee Rate */}
                    <div className="card" style={{ padding: 20 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 4 }}>Fee Rate Stats</div>
                      <div style={{ fontSize: 12, color: "#a8a29e", marginBottom: 16, fontFamily: "'IBM Plex Sans', sans-serif" }}>
                        Satoshis per virtual byte — higher = faster confirmation
                      </div>
                      <FeeRateBar stats={selectedBlock.analysis_summary.fee_rate_stats} />
                      <div style={{ marginTop: 16, padding: "12px 14px", background: "#fffbeb", borderRadius: 8, border: "1px solid #fde68a", fontSize: 12, color: "#92400e", fontFamily: "'IBM Plex Sans', sans-serif", lineHeight: 1.6 }}>
                        💡 The spread between min and max fee rates tells us about network congestion. A large spread means some users paid much more for faster inclusion.
                      </div>
                    </div>

                    {/* Script Type */}
                    <div className="card" style={{ padding: 20 }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 4 }}>Script Type Breakdown</div>
                      <div style={{ fontSize: 12, color: "#a8a29e", marginBottom: 16, fontFamily: "'IBM Plex Sans', sans-serif" }}>
                        How outputs are secured on Bitcoin's network
                      </div>
                      {Object.entries(selectedBlock.analysis_summary.script_type_distribution)
                        .sort((a, b) => b[1] - a[1]).map(([type, count]) => {
                          const total = Object.values(selectedBlock.analysis_summary.script_type_distribution).reduce((a, b) => a + b, 0);
                          const pct = (count / total) * 100;
                          return (
                            <div key={type} style={{ marginBottom: 10 }}>
                              <div style={{ display: "flex", gap: 10, marginBottom: 4, alignItems: "center" }}>
                                <span style={{ width: 10, height: 10, borderRadius: 2, background: SCRIPT_TYPE_COLORS[type] || "#9ca3af", flexShrink: 0 }} />
                                <span style={{ fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", color: "#57534e", flex: 1 }}>{type}</span>
                                <span style={{ fontSize: 12, fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(count)}</span>
                                <span style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", width: 40, textAlign: "right" }}>{pct.toFixed(1)}%</span>
                              </div>
                              <AnimatedBar pct={pct} color={SCRIPT_TYPE_COLORS[type] || "#9ca3af"} height={8} />
                            </div>
                          );
                        })}
                    </div>

                    {/* Per-heuristic cards */}
                    {selectedBlock.analysis_summary.heuristics_applied.map(id => {
                      const info = HEURISTIC_INFO[id] || { icon: "🔍", name: id, layman: id, description: "" };
                      const count = heurCount.find(h => h.id === id)?.count || 0;
                      return (
                        <div key={id} className="card" style={{ padding: 20 }}>
                          <div style={{ fontSize: 24, marginBottom: 10 }}>{info.icon}</div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: "#1c1917", marginBottom: 4 }}>{info.name}</div>
                          <div style={{ fontSize: 12, color: "#78716c", lineHeight: 1.6, marginBottom: 14, fontFamily: "'IBM Plex Sans', sans-serif" }}>{info.layman}</div>
                          <div style={{ display: "flex", gap: 20, marginBottom: 14 }}>
                            <div>
                              <div style={{ fontSize: 24, fontWeight: 700, color: "#f59e0b", fontFamily: "'IBM Plex Mono', monospace" }}>{fmt(count)}</div>
                              <div style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>transactions flagged</div>
                            </div>
                            <div>
                              <div style={{ fontSize: 24, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace" }}>
                                {selectedBlock.tx_count > 0 ? (count / selectedBlock.tx_count * 100).toFixed(1) : 0}%
                              </div>
                              <div style={{ fontSize: 11, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>of block</div>
                            </div>
                          </div>
                          <AnimatedBar pct={selectedBlock.tx_count > 0 ? (count / selectedBlock.tx_count) * 100 : 0} color="#f59e0b" height={10} />
                          <button className="btn btn-amber" style={{ marginTop: 14, width: "100%", justifyContent: "center" }}
                            onClick={() => { setFilterHeuristic(id); setActiveTab("transactions"); setTxPage(0); }}>
                            View transactions →
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ── TAB: Transactions ── */}
                {activeTab === "transactions" && (
                  <div style={{ animation: "fadeUp 0.3s ease" }}>
                    {/* Filters */}
                    <div className="card" style={{ padding: "14px 18px", marginBottom: 16 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: "#78716c", fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>Filter:</span>
                        <select value={filterClass} onChange={e => { setFilterClass(e.target.value); setTxPage(0); }} style={{ paddingRight: 28 }}>
                          <option value="">All Classifications</option>
                          {Object.entries(CLASSIFICATION_COLORS).map(([k, v]) => (
                            <option key={k} value={k}>{v.icon} {v.label}</option>
                          ))}
                        </select>
                        <select value={filterHeuristic} onChange={e => { setFilterHeuristic(e.target.value); setTxPage(0); }} style={{ paddingRight: 28 }}>
                          <option value="">All Heuristics</option>
                          {selectedBlock.analysis_summary.heuristics_applied.map(h => (
                            <option key={h} value={h}>{HEURISTIC_INFO[h]?.icon || "🔍"} {HEURISTIC_INFO[h]?.name || h}</option>
                          ))}
                        </select>
                        <input placeholder="Search TXID…" value={txSearch}
                          onChange={e => { setTxSearch(e.target.value); setTxPage(0); }}
                          style={{ width: 200 }} />

                        {(filterClass || filterHeuristic || txSearch) && (
                          <button className="btn btn-ghost" onClick={() => { setFilterClass(""); setFilterHeuristic(""); setTxSearch(""); }}>
                            ✕ Clear filters
                          </button>
                        )}

                        {/* Quick classification badges */}
                        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginLeft: "auto" }}>
                          {Object.entries(CLASSIFICATION_COLORS).map(([k, v]) => {
                            const count = selectedBlock.transactions.filter(t => t.classification === k).length;
                            if (count === 0) return null;
                            return (
                              <button key={k} className="btn" onClick={() => { setFilterClass(filterClass === k ? "" : k); setTxPage(0); }}
                                style={{
                                  background: filterClass === k ? v.bg : "#fff",
                                  color: v.text, borderColor: filterClass === k ? v.border : "#e7e5e4",
                                  fontWeight: filterClass === k ? 700 : 500,
                                }}>
                                {v.icon} {v.label} ({fmt(count)})
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Results count */}
                    <div style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", marginBottom: 12 }}>
                      Showing <strong style={{ color: "#1c1917" }}>{fmt(Math.min(TX_PER_PAGE, filteredTxs.length))}</strong> of <strong style={{ color: "#1c1917" }}>{fmt(filteredTxs.length)}</strong> transactions
                    </div>

                    {/* Transaction List */}
                    <div>
                      {pagedTxs.map(tx => <TransactionRow key={tx.txid} tx={tx} />)}
                    </div>

                    {/* Pagination */}
                    {totalPages > 1 && (
                      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 20, alignItems: "center" }}>
                        {[
                          { label: "«", action: () => setTxPage(0), disabled: txPage === 0 },
                          { label: "‹ Prev", action: () => setTxPage(p => p - 1), disabled: txPage === 0 },
                        ].map(b => (
                          <button key={b.label} className="btn btn-ghost" disabled={b.disabled} onClick={b.action}
                            style={{ opacity: b.disabled ? 0.4 : 1, cursor: b.disabled ? "not-allowed" : "pointer" }}>
                            {b.label}
                          </button>
                        ))}
                        <span style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", padding: "0 8px" }}>
                          Page {txPage + 1} / {totalPages}
                        </span>
                        {[
                          { label: "Next ›", action: () => setTxPage(p => p + 1), disabled: txPage >= totalPages - 1 },
                          { label: "»", action: () => setTxPage(totalPages - 1), disabled: txPage >= totalPages - 1 },
                        ].map(b => (
                          <button key={b.label} className="btn btn-ghost" disabled={b.disabled} onClick={b.action}
                            style={{ opacity: b.disabled ? 0.4 : 1, cursor: b.disabled ? "not-allowed" : "pointer" }}>
                            {b.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Footer */}
        <footer style={{
          borderTop: "1px solid #e7e5e4", padding: "16px 28px",
          marginTop: 48, textAlign: "center",
          background: "linear-gradient(to top, #f5f0e8, transparent)",
        }}>
          <span style={{ fontSize: 12, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>
            SHERLOCK — Bitcoin Chain Analysis Engine · Built with ⛏️ for privacy research
          </span>
        </footer>
      </div>
    </>
  );
}
