package analysis

import (
    "fmt"
    "sort"
    "strings"
    "time"

    txpkg "sherlock/sherlock/internal/tx"
)

func IsFlagged(result TxHeuristicResult) bool {
    for _, value := range result.Heuristics {
        payload, ok := value.(map[string]any)
        if !ok {
            continue
        }
        detected, _ := payload["detected"].(bool)
        if detected {
            return true
        }
    }
    return false
}

func FeeStats(values []float64) map[string]any {
    if len(values) == 0 {
        return map[string]any{"min_sat_vb":0.0,"max_sat_vb":0.0,"median_sat_vb":0.0,"mean_sat_vb":0.0}
    }
    copyValues := append([]float64(nil), values...)
    sort.Float64s(copyValues)
    sum := 0.0
    for _, value := range copyValues { sum += value }
    median := 0.0
    mid := len(copyValues)/2
    if len(copyValues)%2==1 { median = copyValues[mid] } else { median = (copyValues[mid-1]+copyValues[mid])/2 }
    return map[string]any{"min_sat_vb":txpkg.Round2(copyValues[0]),"max_sat_vb":txpkg.Round2(copyValues[len(copyValues)-1]),"median_sat_vb":txpkg.Round2(median),"mean_sat_vb":txpkg.Round2(sum/float64(len(copyValues)))}
}

func CountHeuristicHits(results []AnalyzedTxContext, heuristicID string) int {
    hits := 0
    for _, result := range results {
        payload, ok := result.Result.Heuristics[heuristicID].(map[string]any)
        if !ok { continue }
        detected, _ := payload["detected"].(bool)
        if detected { hits++ }
    }
    return hits
}

func BuildBlockSummary(results []AnalyzedTxContext) fileSummary {
    scriptDistribution := make(map[string]int)
    var feeRates []float64
    flagged := 0
    for _, result := range results {
        for _, scriptType := range result.OutputTypes {
            if scriptType == "" { scriptType = "unknown" }
            scriptDistribution[scriptType]++
        }
        if !result.IsCoinbase { feeRates = append(feeRates, result.FeeRate) }
        if IsFlagged(result.Result) { flagged++ }
    }
    return fileSummary{TotalTransactionsAnalyzed:len(results),HeuristicsApplied:append([]string(nil), HeuristicIDs...),FlaggedTransactions:flagged,ScriptTypeDistribution:scriptDistribution,FeeRateStats:FeeStats(feeRates)}
}

func AppendFeeRates(dst []float64, results []AnalyzedTxContext) []float64 {
    for _, result := range results { if !result.IsCoinbase { dst = append(dst, result.FeeRate) } }
    return dst
}
func formatUnixTimestamp(ts uint32) string { if ts==0 { return "0" }; return time.Unix(int64(ts),0).UTC().Format("2006-01-02 15:04:05 UTC") }
func sortedScriptKeys(dist map[string]int) []string { keys:=make([]string,0,len(dist)); for k:=range dist { keys=append(keys,k)}; sort.Strings(keys); return keys }
func heuristicHitTable(blocks []*AnalyzedBlock) map[string]int { totals:=make(map[string]int,len(HeuristicIDs)); for _, block := range blocks { for _, id := range HeuristicIDs { totals[id]+=CountHeuristicHits(block.Results,id) } }; return totals }
func triggeredHeuristics(result TxHeuristicResult) []string { var out []string; for _, id := range HeuristicIDs { if payload,ok:=result.Heuristics[id].(map[string]any); ok { if det,_:=payload["detected"].(bool); det { out=append(out,id) } } }; return out }

func RenderMarkdown(file string, blocks []*AnalyzedBlock, summary fileSummary) string {
    var sb strings.Builder
    sb.WriteString("# Sherlock Chain Analysis Report\n\n")
    sb.WriteString("## File Overview\n\n")
    sb.WriteString(fmt.Sprintf("- **Source file:** `%s`\n", file))
    sb.WriteString(fmt.Sprintf("- **Blocks analyzed:** %d\n", len(blocks)))
    sb.WriteString(fmt.Sprintf("- **Total transactions analyzed:** %d\n", summary.TotalTransactionsAnalyzed))
    sb.WriteString(fmt.Sprintf("- **Flagged transactions:** %d\n\n", summary.FlaggedTransactions))
    sb.WriteString("## Summary\n\n### Fee Rate Summary\n\n| Metric | sat/vB |\n|---|---:|\n")
    fee := summary.FeeRateStats
    sb.WriteString(fmt.Sprintf("| Min | %.2f |\n", GetFloat64(fee["min_sat_vb"])))
    sb.WriteString(fmt.Sprintf("| Median | %.2f |\n", GetFloat64(fee["median_sat_vb"])))
    sb.WriteString(fmt.Sprintf("| Mean | %.2f |\n", GetFloat64(fee["mean_sat_vb"])))
    sb.WriteString(fmt.Sprintf("| Max | %.2f |\n\n", GetFloat64(fee["max_sat_vb"])))
    sb.WriteString("### Script Type Breakdown\n\n| Script Type | Count |\n|---|---:|\n")
    for _, key := range sortedScriptKeys(summary.ScriptTypeDistribution) { sb.WriteString(fmt.Sprintf("| %s | %d |\n", key, summary.ScriptTypeDistribution[key])) }
    sb.WriteString("\n### Heuristic Hit Summary\n\n| Heuristic | Triggered Transactions |\n|---|---:|\n")
    fileHeuristicHits := heuristicHitTable(blocks)
    for _, id := range HeuristicIDs { sb.WriteString(fmt.Sprintf("| %s | %d |\n", id, fileHeuristicHits[id])) }
    sb.WriteString("\n")
    for idx, block := range blocks {
        blockSummary := BuildBlockSummary(block.Results)
        sb.WriteString(fmt.Sprintf("## Block %d\n\n", idx))
        sb.WriteString(fmt.Sprintf("- **Block hash:** `%s`\n", block.BlockHash))
        sb.WriteString(fmt.Sprintf("- **Block height:** %d\n", block.BlockHeight))
        sb.WriteString(fmt.Sprintf("- **Timestamp:** %s\n", formatUnixTimestamp(block.Timestamp)))
        sb.WriteString(fmt.Sprintf("- **Transaction count:** %d\n", block.TxCount))
        sb.WriteString(fmt.Sprintf("- **Flagged transactions:** %d\n\n", blockSummary.FlaggedTransactions))
        sb.WriteString("### Heuristic Findings\n\n| Heuristic | Triggered Transactions |\n|---|---:|\n")
        for _, id := range HeuristicIDs { sb.WriteString(fmt.Sprintf("| %s | %d |\n", id, CountHeuristicHits(block.Results, id))) }
        sb.WriteString("\n### Notable Transactions\n\n| TxID | Classification | Fee Rate | Triggered Heuristics |\n|---|---|---:|---|\n")
        rows := 0
        for _, result := range block.Results {
            if !(result.Result.Classification == "coinjoin" || result.Result.Classification == "consolidation" || result.Result.Classification == "self_transfer" || IsFlagged(result.Result)) { continue }
            sb.WriteString(fmt.Sprintf("| `%s` | %s | %.2f | %s |\n", result.Result.TxID, result.Result.Classification, result.FeeRate, strings.Join(triggeredHeuristics(result.Result), ", ")))
            rows++
            if rows >= 12 { break }
        }
        if rows == 0 { sb.WriteString("| _none_ | unknown | 0.00 | none |\n") }
        sb.WriteString("\n")
    }
    return sb.String()
}
