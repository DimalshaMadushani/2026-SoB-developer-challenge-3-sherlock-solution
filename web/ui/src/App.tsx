import { useState, useEffect, useMemo } from "react";
import "./styles.css";

import {
  CLASSIFICATION_COLORS, HEURISTIC_INFO, SCRIPT_TYPE_COLORS,
  fmt,fmtTimestamp
} from "./constants";
import type { FileEntry, FilesResponse, ReportData} from "./constants";

import {
  Tooltip, DonutChart, AnimatedBar, FeeRateBar,
  TransactionRow, BlockOverviewCard, StatCard, ExplainerBanner,
  ConfidenceLegend,ClassificationBreakdown
} from "./components";

const TX_PER_PAGE = 50;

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

  useEffect(() => {
    fetch("/api/files").then(r => r.json()).then((d: FilesResponse) => {
      if (d.ok) { setFiles(d.files); if (d.files.length > 0) setSelectedStem(d.files[0].stem); }
    }).catch(() => setError("Failed to load files"));
  }, []);

  useEffect(() => {
    if (!selectedStem) return;
    queueMicrotask(() => { setLoading(true); setError(null); setReport(null); });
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
    return Object.entries(counts).map(([k, v]) => ({ label: CLASSIFICATION_COLORS[k]?.label || k, value: v, color: CLASSIFICATION_COLORS[k]?.border || "#9ca3af" })).sort((a, b) => b.value - a.value);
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
    return Object.entries(counts).map(([id, count]) => ({ id, count, info: HEURISTIC_INFO[id] || { icon: "🔍", name: id } })).sort((a, b) => b.count - a.count);
  }, [selectedBlock]);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <>
      <div style={{ minHeight: "100vh", background: "var(--cream)", fontFamily: "var(--font-sans)" }}>

        {/* ── Header ── */}
        <header style={{ background: "#ffffff", borderBottom: "2px solid #f59e0b", padding: "0 28px", display: "flex", alignItems: "center", height: 60, gap: 16, position: "sticky", top: 0, zIndex: 100, boxShadow: "0 2px 12px rgba(0,0,0,0.08)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{ width: 36, height: 36, background: "#f59e0b", borderRadius: 10, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18, fontWeight: 700, flexShrink: 0, boxShadow: "0 2px 8px rgba(245,158,11,0.4)" }}>🔍</div>
            <div>
              <div style={{ fontSize: 17, fontWeight: 700, color: "#1c1917", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.04em" }}>SHERLOCK</div>
              <div style={{ fontSize: 10, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.06em" }}>BITCOIN CHAIN ANALYSIS</div>
            </div>
          </div>
          <div style={{ width: 1, height: 32, background: "#e7e5e4", margin: "0 8px" }} />
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace" }}>Select a Block file:</span>
            <div style={{ position: "relative" }}>
              <select value={selectedStem} onChange={e => { setSelectedStem(e.target.value); setSelectedBlockIdx(0); setTxPage(0); }} style={{ background: "#fafaf9", color: "#1c1917", border: "1px solid #e7e5e4", borderRadius: 6, padding: "5px 32px 5px 12px", fontSize: 12, fontFamily: "'IBM Plex Mono', monospace", cursor: "pointer", outline: "none" }}>
                {files.map(f => <option key={f.stem} value={f.stem}>{f.name}</option>)}
              </select>
              <span style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)", color: "#f59e0b", pointerEvents: "none", fontSize: 10 }}>▾</span>
            </div>
          </div>
          <div style={{ marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>frontend: 3000 · api: 8000</span>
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
            <div className="fade-up" style={{ background: "#fff", borderRadius: 14, padding: "20px 24px", marginBottom: 28, border: "2px solid #f59e0b", display: "flex", flexWrap: "wrap", gap: 28, alignItems: "center", boxShadow: "0 4px 20px rgba(245,158,11,0.12)" }}>
              <div>
                <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700 }}>ANALYSIS FILE</div>
                <div style={{ fontSize: 18, color: "#1c1917", fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{report.file}</div>
              </div>
              {[
                { label: "#BLOCKS",     value: fmt(report.block_count) },
                { label: "TOTAL TRANSACTIONS", value: fmt(report.analysis_summary.total_transactions_analyzed) },
                { label: "FLAGGED TRANSACTIONS",   value: fmt(report.analysis_summary.flagged_transactions) },
                { label: "HEURISTICS",value: String(report.analysis_summary.heuristics_applied.length) },
                { label: "MEDIAN FEE RATE",value: report.analysis_summary.fee_rate_stats.median_sat_vb + " sat/vB" },
              ].map(s => (
                <div key={s.label} style={{ borderLeft: "1px solid #e7e5e4", paddingLeft: 24 }}>
                  <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700 }}>{s.label}</div>
                  <div style={{ fontSize: 22, color: "#f59e0b", fontWeight: 700, fontFamily: "'IBM Plex Mono', monospace", marginTop: 2 }}>{s.value}</div>
                </div>
              ))}
              <div style={{ marginLeft: "auto" }}>
                <div style={{ fontSize: 10, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace", letterSpacing: "0.1em", fontWeight: 700, marginBottom: 8 }}>HEURISTICS APPLIED</div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {report.analysis_summary.heuristics_applied.map(h => (
                    <span key={h} style={{ background: "#fef3c7", color: "#92400e", border: "1px solid #f59e0b", borderRadius: 6, padding: "3px 10px", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", transition: "all 0.2s", display: "inline-flex", alignItems: "center", gap: 5 }}
                      onMouseEnter={e => { e.currentTarget.style.background = "#f59e0b"; e.currentTarget.style.color = "#1c1917"; }}
                      onMouseLeave={e => { e.currentTarget.style.background = "#fef3c7"; e.currentTarget.style.color = "#92400e"; }}>
                      {HEURISTIC_INFO[h]?.icon || "🔍"} {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* Explainer */}
            <div className="fade-up fade-up-1"><ExplainerBanner /></div>

            {/* Block Selector */}
            <div className="fade-up fade-up-2" style={{ marginBottom: 24 }}>
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                <div style={{ fontSize: 11, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, letterSpacing: "0.08em" }}>
                  SELECT BLOCK <span style={{ color: "#a8a29e", fontWeight: 400 }}>({report.block_count} blocks in file)</span>
                </div>
                {report.block_count > 7 && (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <button className="btn btn-ghost" disabled={Math.floor(selectedBlockIdx / 7) === 0}
                      onClick={() => { const newIdx = (Math.floor(selectedBlockIdx / 7) - 1) * 7; setSelectedBlockIdx(newIdx); setTxPage(0); setFilterClass(""); setFilterHeuristic(""); }}
                      style={{ opacity: Math.floor(selectedBlockIdx / 7) === 0 ? 0.4 : 1 }}>‹ Prev</button>
                    <span style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", padding: "0 4px" }}>
                      Page {Math.floor(selectedBlockIdx / 7) + 1} / {Math.ceil(report.block_count / 7)}
                    </span>
                    <button className="btn btn-ghost" disabled={Math.floor(selectedBlockIdx / 7) >= Math.ceil(report.block_count / 7) - 1}
                      onClick={() => { const newIdx = Math.min((Math.floor(selectedBlockIdx / 7) + 1) * 7, report.block_count - 1); setSelectedBlockIdx(newIdx); setTxPage(0); setFilterClass(""); setFilterHeuristic(""); }}
                      style={{ opacity: Math.floor(selectedBlockIdx / 7) >= Math.ceil(report.block_count / 7) - 1 ? 0.4 : 1 }}>Next ›</button>
                  </div>
                )}
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(160px, 1fr))", gap: 10 }}>
                {report.blocks.slice(Math.floor(selectedBlockIdx / 7) * 7, Math.floor(selectedBlockIdx / 7) * 7 + 7).map((block, pageIdx) => {
                  const idx = Math.floor(selectedBlockIdx / 7) * 7 + pageIdx;
                  return (
                    <BlockOverviewCard key={block.block_hash} block={block} isSelected={idx === selectedBlockIdx}
                      onClick={() => { setSelectedBlockIdx(idx); setTxPage(0); setFilterClass(""); setFilterHeuristic(""); }} />
                  );
                })}
              </div>
            </div>

            {/* Selected Block Detail */}
            {selectedBlock && (
              <div className="fade-up fade-up-2">

                {/* Block Info Bar */}
                <div className="card" style={{ padding: "16px 20px", marginBottom: 20, display: "flex", flexWrap: "wrap", gap: 24, alignItems: "center" }}>
                  <div style={{ flex: 1, minWidth: 200 }}>
                    <div className="section-label">BLOCK HASH</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#57534e", wordBreak: "break-all", marginTop: 4 }}>{selectedBlock.block_hash}</div>
                  </div>
                  {[
                    { label: "HEIGHT",       value: fmt(selectedBlock.block_height) },
                    { label: "TIMESTAMP",    value: fmtTimestamp(selectedBlock.timestamp) },
                    { label: "TRANSACTIONS", value: fmt(selectedBlock.tx_count) },
                    { label: "FLAGGED",      value: `${fmt(selectedBlock.analysis_summary.flagged_transactions)} (${(selectedBlock.analysis_summary.flagged_transactions / selectedBlock.tx_count * 100).toFixed(1)}%)` },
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
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(400px, 1fr))", gap: 16, marginBottom: 20 }}>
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
                    <ClassificationBreakdown
                      classDistrib={classDistrib}
                      totalTxs={selectedBlock.tx_count}
                      onFilterClick={(cls) => { setFilterClass(cls); setActiveTab("transactions"); setTxPage(0); }}
                    />
                  </div>
                )}

                {/* ── TAB: Block Stats ── */}
                {activeTab === "blocks" && (
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))", gap: 16, animation: "fadeUp 0.3s ease" }}>
                    <div className="card" style={{ padding: 20, gridColumn: "1 / -1" }}>
                      <div style={{ fontWeight: 700, fontSize: 13, color: "#1c1917", marginBottom: 14 }}>📊 #{selectedBlockIdx} Block Summary</div>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 16 }}>
                        {[
                          { label: "TOTAL TRANSACTIONS",   value: fmt(selectedBlock.tx_count),                                       tooltip: "Total number of transactions in this Bitcoin block" },
                          { label: "FLAGGED TRANSACTIONS", value: fmt(selectedBlock.analysis_summary.flagged_transactions),          tooltip: "Transactions where at least one heuristic was detected" },
                          { label: "HEURISTICS APPLIED",   value: String(selectedBlock.analysis_summary.heuristics_applied.length), tooltip: "Number of different detection patterns tested" },
                          { label: "BLOCK HEIGHT",          value: fmt(selectedBlock.block_height),                                  tooltip: "The position of this block in the Bitcoin blockchain" },
                        ].map(s => (
                          <div key={s.label} style={{ flex: "1 1 150px" }}>
                            <StatCard label={s.label} value={s.value} tooltip={s.tooltip} />
                          </div>
                        ))}
                      </div>
                    </div>
                    <div style={{ fontWeight: 700, fontSize: 16, color: "#1c1917", marginBottom: 8, gridColumn: "1 / -1", marginLeft: 4 }}>📊 Distribution of Heuristics</div>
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
                          <button className="text-black btn bg-amber-200" style={{ marginTop: 14, width: "100%", justifyContent: "center" }}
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
                    <div className="card" style={{ padding: "14px 18px", marginBottom: 16 }}>
                      <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                        <span style={{ fontSize: 12, color: "#78716c", fontWeight: 600, fontFamily: "'IBM Plex Mono', monospace" }}>Filter:</span>
                        <select value={filterClass} onChange={e => { setFilterClass(e.target.value); setTxPage(0); }} style={{ paddingRight: 28 }}>
                          <option value="">All Classifications</option>
                          {Object.entries(CLASSIFICATION_COLORS).map(([k, v]) => <option key={k} value={k}>{v.icon} {v.label}</option>)}
                        </select>
                        <select value={filterHeuristic} onChange={e => { setFilterHeuristic(e.target.value); setTxPage(0); }} style={{ paddingRight: 28 }}>
                          <option value="">All Heuristics</option>
                          {selectedBlock.analysis_summary.heuristics_applied.map(h => (
                            <option key={h} value={h}>{HEURISTIC_INFO[h]?.icon || "🔍"} {HEURISTIC_INFO[h]?.name || h}</option>
                          ))}
                        </select>
                        <input placeholder="Search TXID…" value={txSearch} onChange={e => { setTxSearch(e.target.value); setTxPage(0); }} style={{ width: 200 }} />
                        {(filterClass || filterHeuristic || txSearch) && (
                          <button className="btn btn-ghost" onClick={() => { setFilterClass(""); setFilterHeuristic(""); setTxSearch(""); }}>✕ Clear filters</button>
                        )}
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                      <div style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace" }}>
                        Showing <strong style={{ color: "#1c1917" }}>{fmt(Math.min(TX_PER_PAGE, filteredTxs.length))}</strong> of <strong style={{ color: "#1c1917" }}>{fmt(filteredTxs.length)}</strong> transactions
                      </div>
                      <ConfidenceLegend />
                    </div>
                    <div>{pagedTxs.map(tx => <TransactionRow key={tx.txid} tx={tx} />)}</div>
                    {totalPages > 1 && (
                      <div style={{ display: "flex", gap: 6, justifyContent: "center", marginTop: 20, alignItems: "center" }}>
                        {[
                          { label: "«",      action: () => setTxPage(0),          disabled: txPage === 0 },
                          { label: "‹ Prev", action: () => setTxPage(p => p - 1), disabled: txPage === 0 },
                        ].map(b => (
                          <button key={b.label} className="btn btn-ghost" disabled={b.disabled} onClick={b.action} style={{ opacity: b.disabled ? 0.4 : 1, cursor: b.disabled ? "not-allowed" : "pointer" }}>{b.label}</button>
                        ))}
                        <span style={{ fontSize: 12, color: "#78716c", fontFamily: "'IBM Plex Mono', monospace", padding: "0 8px" }}>Page {txPage + 1} / {totalPages}</span>
                        {[
                          { label: "Next ›", action: () => setTxPage(p => p + 1), disabled: txPage >= totalPages - 1 },
                          { label: "»",      action: () => setTxPage(totalPages - 1),     disabled: txPage >= totalPages - 1 },
                        ].map(b => (
                          <button key={b.label} className="btn btn-ghost" disabled={b.disabled} onClick={b.action} style={{ opacity: b.disabled ? 0.4 : 1, cursor: b.disabled ? "not-allowed" : "pointer" }}>{b.label}</button>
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
        <footer style={{ borderTop: "1px solid #e7e5e4", padding: "16px 28px", marginTop: 48, textAlign: "center", background: "linear-gradient(to top, #f5f0e8, transparent)" }}>
          <span style={{ fontSize: 12, color: "#a8a29e", fontFamily: "'IBM Plex Mono', monospace" }}>
            SHERLOCK — Bitcoin Chain Analysis Engine · Built with ⛏️ for privacy research
          </span>
        </footer>
      </div>
    </>
  );
}