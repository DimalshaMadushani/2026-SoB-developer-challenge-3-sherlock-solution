// ── Types ──────────────────────────────────────────────────────────────────────

export interface FileEntry { name: string; stem: string; }
export interface FilesResponse { ok: boolean; files: FileEntry[]; }

export interface FeeRateStats { min_sat_vb: number; max_sat_vb: number; median_sat_vb: number; mean_sat_vb: number; }
export interface ScriptDist { [key: string]: number; }
export interface AnalysisSummary {
  total_transactions_analyzed: number;
  heuristics_applied: string[];
  flagged_transactions: number;
  script_type_distribution: ScriptDist;
  fee_rate_stats: FeeRateStats;
}

export interface HeuristicResult {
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

export interface Transaction {
  txid: string;
  classification: string;
  heuristics: { [key: string]: HeuristicResult };
}

export interface Block {
  block_hash: string;
  block_height: number;
  timestamp?: number;
  tx_count: number;
  analysis_summary: AnalysisSummary;
  transactions: Transaction[];
}

export interface ReportData {
  ok: boolean;
  mode: string;
  file: string;
  block_count: number;
  analysis_summary: AnalysisSummary;
  blocks: Block[];
}

// ── Constants ─────────────────────────────────────────────────────────────────

export const CLASSIFICATION_COLORS: Record<string, { bg: string; text: string; border: string; label: string; icon: string }> = {
  simple_payment: { bg: "#fef9ee", text: "#92400e", border: "#f59e0b", label: "Simple Payment", icon: "💸" },
  consolidation:  { bg: "#fdf4ff", text: "#6b21a8", border: "#a855f7", label: "Consolidation",  icon: "📦" },
  coinjoin:       { bg: "#fff1f2", text: "#9f1239", border: "#f43f5e", label: "CoinJoin",        icon: "🎭" },
  self_transfer:  { bg: "#f0fdf4", text: "#14532d", border: "#22c55e", label: "Self Transfer",   icon: "↩️" },
  batch_payment:  { bg: "#eff6ff", text: "#1e3a8a", border: "#3b82f6", label: "Batch Payment",   icon: "📨" },
  unknown:        { bg: "#f9fafb", text: "#374151", border: "#9ca3af", label: "Unknown",          icon: "❓" },
};

export const HEURISTIC_INFO: Record<string, { icon: string; name: string; description: string; layman: string }> = {
  cioh: {
    icon: "🔗", name: "Common Input Ownership", description: "All inputs likely belong to same entity",
    layman: "When multiple Bitcoin coins are spent together in one transaction, they probably all belong to the same person or wallet. This is the most powerful chain analysis tool — it links many transactions to one owner.",
  },
  change_detection: {
    icon: "🔄", name: "Change Detection", description: "Identifies the likely 'change' output",
    layman: "Like getting change back after paying cash, Bitcoin transactions often return leftover funds to the sender. We can often spot which output is 'change' vs the actual payment — revealing the sender's wallet.",
  },
  address_reuse: {
    icon: "♻️", name: "Address Reuse", description: "Same address appears multiple times",
    layman: "Reusing a Bitcoin address is like always using the same mailbox — it makes it easy to track all your activity and link different transactions to the same person across time.",
  },
  coinjoin: {
    icon: "🎭", name: "CoinJoin Detection", description: "Multiple users mixing coins to hide identities",
    layman: "CoinJoin is a privacy technique where multiple people combine their transactions so outsiders can't tell who paid whom. We detect this by spotting equal-value outputs.",
  },
  consolidation: {
    icon: "📦", name: "Consolidation", description: "Many inputs merged into fewer outputs",
    layman: "This is like gathering scattered coins from your couch and putting them in your wallet. A user is cleaning up many small Bitcoin amounts into one larger amount.",
  },
  self_transfer: {
    icon: "↩️", name: "Self Transfer", description: "Funds moving between own addresses",
    layman: "The sender appears to be moving Bitcoin between their own wallets — like moving money between your own bank accounts. No external payment is happening.",
  },
  op_return: {
    icon: "📝", name: "OP_RETURN Data", description: "Data embedded in the blockchain",
    layman: "Some transactions store tiny amounts of data on Bitcoin's blockchain — like leaving a note. These outputs can't be spent and are used for timestamping or messaging.",
  },
  round_number_payment: {
    icon: "🎯", name: "Round Number Payment", description: "Output value is a round BTC amount",
    layman: "Payments tend to be round numbers (like 0.01 BTC), while change is often an irregular amount. Round outputs are likely the actual payment to someone else.",
  },
};

export const SCRIPT_TYPE_COLORS: Record<string, string> = {
  p2wpkh: "#f59e0b", p2tr: "#8b5cf6", p2sh: "#3b82f6",
  p2pkh: "#10b981",  p2wsh: "#f97316", op_return: "#6b7280", unknown: "#d1d5db",
};

// ── Helpers ───────────────────────────────────────────────────────────────────

export function fmt(n: number): string { return n.toLocaleString(); }
export function fmtHash(hash: string, len = 12): string { return hash.slice(0, len) + "…" + hash.slice(-6); }
export function fmtTimestamp(ts?: number): string {
  if (!ts) return "N/A";
  return new Date(ts * 1000).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });
}
export function confidenceColor(c?: string): string {
  if (c === "high") return "#22c55e";
  if (c === "medium") return "#f59e0b";
  return "#9ca3af";
}
