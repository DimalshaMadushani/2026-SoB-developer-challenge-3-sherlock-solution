package cli

import (
    "errors"
    "sherlock/sherlock/internal/analysis"
)

func Run(args []string) ([]byte, int, error) {
    if len(args) != 4 || args[0] != "--block" {
        return nil, 1, errors.New("Usage: sherlock --block <blk> <rev> <xor>")
    }
    out, code := analysis.RunChainAnalysisMode(args[1], args[2], args[3])
    return out, code, nil
}
