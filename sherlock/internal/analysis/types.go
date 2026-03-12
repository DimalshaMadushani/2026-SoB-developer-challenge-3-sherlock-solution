package analysis

import (
    "math"
    txpkg "sherlock/sherlock/internal/tx"
)


var HeuristicIDs = []string{
	"cioh",
	"change_detection",
	"address_reuse",
	"coinjoin",
	"consolidation",
	"self_transfer",
	"op_return",
	"round_number_payment",
}

type TxHeuristicResult struct {
	TxID           string         `json:"txid"`
	Heuristics     map[string]any `json:"heuristics"`
	Classification string         `json:"classification"`
}

type AnalyzedTxContext struct {
	Tx          *txpkg.ParsedTx
	Report      map[string]any
	Result      TxHeuristicResult
	OutputTypes []string
	FeeRate     float64
	IsCoinbase  bool
}

type AnalyzedBlock struct {
	BlockHash   string
	BlockHeight int
	Timestamp   uint32
	TxCount     int
	Results     []AnalyzedTxContext
}

type ChangeSignal struct {
	Detected   bool
	Index      int
	Method     string
	Confidence string
}

type fileSummary struct {
	TotalTransactionsAnalyzed int            `json:"total_transactions_analyzed"`
	HeuristicsApplied         []string       `json:"heuristics_applied"`
	FlaggedTransactions       int            `json:"flagged_transactions"`
	ScriptTypeDistribution    map[string]int `json:"script_type_distribution"`
	FeeRateStats              map[string]any `json:"fee_rate_stats"`
}

func Round3(v float64) float64 {
	return math.Round(v*1000) / 1000
}
