package analysis

import (
    "fmt"
    "os"
    "path/filepath"
    "sort"
    "strings"

    txpkg "sherlock/sherlock/internal/tx"
)

func fileStem(path string) string {
    base := filepath.Base(path)
    return strings.TrimSuffix(base, filepath.Ext(base))
}

func mustFile(path string) error {
    st, err := os.Stat(path)
    if err != nil {
        return err
    }
    if st.IsDir() {
        return fmt.Errorf("expected file, got directory: %s", path)
    }
    return nil
}

func normalizeStringSet(values []string) []string {
    seen := make(map[string]bool)
    for _, value := range values {
        if value != "" {
            seen[value] = true
        }
    }
    out := make([]string, 0, len(seen))
    for value := range seen {
        out = append(out, value)
    }
    sort.Strings(out)
    return out
}

func findAddressIntersections(left, right []string) []string {
    lookup := make(map[string]bool)
    for _, value := range left {
        if value != "" {
            lookup[value] = true
        }
    }
    var matches []string
    for _, value := range right {
        if value != "" && lookup[value] {
            matches = append(matches, value)
        }
    }
    return normalizeStringSet(matches)
}

func reportEntries(report map[string]any, key string) []map[string]any {
    raw, ok := report[key]
    if !ok {
        return nil
    }
    switch entries := raw.(type) {
    case []map[string]any:
        return entries
    case []any:
        out := make([]map[string]any, 0, len(entries))
        for _, item := range entries {
            if asMap, ok := item.(map[string]any); ok {
                out = append(out, asMap)
            }
        }
        return out
    default:
        return nil
    }
}

func scriptTypesFromReport(report map[string]any, key string) []string {
    items := reportEntries(report, key)
    out := make([]string, 0, len(items))
    for _, item := range items {
        scriptType, _ := item["script_type"].(string)
        out = append(out, scriptType)
    }
    return out
}

func addressesFromReport(report map[string]any, key string) []string {
    items := reportEntries(report, key)
    var out []string
    for _, item := range items {
        if address, ok := item["address"].(string); ok && address != "" {
            out = append(out, address)
        }
    }
    return normalizeStringSet(out)
}

func getOutputValues(tx *txpkg.ParsedTx) []uint64 {
    out := make([]uint64, 0, len(tx.Vout))
    for _, output := range tx.Vout {
        out = append(out, output.ValueSats)
    }
    return out
}

func dominantType(types []string) (string, float64) {
    if len(types) == 0 {
        return "unknown", 0
    }
    counts := make(map[string]int)
    bestType := "unknown"
    bestCount := 0
    for _, scriptType := range types {
        if scriptType == "" {
            scriptType = "unknown"
        }
        counts[scriptType]++
        if counts[scriptType] > bestCount {
            bestCount = counts[scriptType]
            bestType = scriptType
        }
    }
    return bestType, float64(bestCount) / float64(len(types))
}

func countEqualOutputs(values []uint64) (uint64, int) {
    counts := make(map[uint64]int)
    bestValue := uint64(0)
    bestCount := 0
    for _, value := range values {
        counts[value]++
        if counts[value] > bestCount {
            bestCount = counts[value]
            bestValue = value
        }
    }
    return bestValue, bestCount
}

func trailingZeros10(value uint64) int {
    count := 0
    for value > 0 && value%10 == 0 {
        count++
        value /= 10
    }
    return count
}

func isRoundAmount(value uint64) (bool, string) {
    switch zeros := trailingZeros10(value); {
    case zeros >= 8:
        return true, "whole_btc"
    case zeros >= 6:
        return true, "high_round_sat"
    case zeros >= 4:
        return true, "round_sat"
    default:
        return false, ""
    }
}

func roundAmountsForTx(values []uint64) ([]int, []string) {
    var indexes []int
    var labels []string
    for idx, value := range values {
        if ok, label := isRoundAmount(value); ok {
            indexes = append(indexes, idx)
            labels = append(labels, label)
        }
    }
    return indexes, labels
}

func GetFloat64(value any) float64 {
    switch v := value.(type) {
    case float64:
        return v
    case int:
        return float64(v)
    case int64:
        return float64(v)
    default:
        return 0
    }
}
