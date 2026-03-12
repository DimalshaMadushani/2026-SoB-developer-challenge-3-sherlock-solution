package analysis

import (
    "encoding/hex"
    "encoding/json"
    "errors"
    "fmt"
    "os"
    "path/filepath"

    block "sherlock/sherlock/internal/block"
    enc "sherlock/sherlock/internal/encoding"
    txpkg "sherlock/sherlock/internal/tx"
    "sherlock/sherlock/internal/util"
)

func AnalyzeBlock(blockPayload, undoPayload []byte) (*AnalyzedBlock, error) {
	blockCursor := util.NewCursor(blockPayload)
	header, err := block.ParseBlockHeader(blockCursor)
	if err != nil {
		return nil, err
	}

	txCount, _, err := enc.ReadVarInt(blockCursor)
	if err != nil {
		return nil, err
	}

	transactions := make([]*txpkg.ParsedTx, 0, txCount)
	txIDLittleEndian := make([][]byte, 0, txCount)
	for i := 0; i < int(txCount); i++ {
		tx, err := block.ParseTxFromBlockStream(blockCursor)
		if err != nil {
			return nil, err
		}
		transactions = append(transactions, tx)

		txIDBigEndian, _ := hex.DecodeString(tx.Txid)
		txIDLE := make([]byte, 32)
		for j := 0; j < 32; j++ {
			txIDLE[j] = txIDBigEndian[31-j]
		}
		txIDLittleEndian = append(txIDLittleEndian, txIDLE)
	}

	if blockCursor.Remaining() != 0 {
		return nil, errors.New("trailing bytes after block transactions")
	}
	if string(block.MerkleRootFromTxids(txIDLittleEndian)) != string(header.MerkleRootLE) {
		return nil, fmt.Errorf("computed merkle root does not match header")
	}

	prevoutsByTx, err := block.ParseBlockUndo(undoPayload, transactions)
	if err != nil {
		return nil, err
	}

	coinbase := transactions[0]
	if len(coinbase.Vin) != 1 {
		return nil, errors.New("coinbase must have exactly one input")
	}

	blockHeight := -1
	if heightPtr := block.DecodeBIP34Height(coinbase.Vin[0].ScriptSig); heightPtr != nil {
		blockHeight = *heightPtr
	}

	blockAddressReuse := make(map[string]int)
	reports := make([]map[string]any, 0, len(transactions))
	for idx, tx := range transactions {
		isCoinbase := idx == 0
		var prevouts []map[string]any
		if !isCoinbase {
			prevouts = prevoutsByTx[idx-1]
		}

		report, err := block.BuildTxReportFromParsed(tx, prevouts, isCoinbase)
		if err != nil {
			return nil, err
		}
		reports = append(reports, report)

		for _, address := range addressesFromReport(report, "vout") {
			blockAddressReuse[address]++
		}
	}

	results := make([]AnalyzedTxContext, 0, len(transactions))
	for idx, tx := range transactions {
		report := reports[idx]
		result := AnalyzeTransaction(tx, report, idx == 0, blockAddressReuse)
		results = append(results, AnalyzedTxContext{
			Tx:          tx,
			Report:      report,
			Result:      result,
			OutputTypes: scriptTypesFromReport(report, "vout"),
			FeeRate:     GetFloat64(report["fee_rate_sat_vb"]),
			IsCoinbase:  idx == 0,
		})
	}

	return &AnalyzedBlock{
		BlockHash:   header.BlockHash,
		BlockHeight: blockHeight,
		Timestamp:   header.Timestamp,
		TxCount:     len(transactions),
		Results:     results,
	}, nil
}

func BuildTransactionsJSON(results []AnalyzedTxContext, includeDetails bool) []map[string]any {
	if !includeDetails {
		return []map[string]any{}
	}

	transactions := make([]map[string]any, 0, len(results))
	for _, result := range results {
		transactions = append(transactions, map[string]any{
			"txid":           result.Result.TxID,
			"heuristics":     result.Result.Heuristics,
			"classification": result.Result.Classification,
		})
	}
	return transactions
}

func BuildFileSummary(blocks []*AnalyzedBlock) fileSummary {
	allFees := []float64{}
	scriptDistribution := make(map[string]int)
	flaggedTransactions := 0
	totalTransactions := 0

	for _, block := range blocks {
		blockSummary := BuildBlockSummary(block.Results)
		allFees = AppendFeeRates(allFees, block.Results)
		flaggedTransactions += blockSummary.FlaggedTransactions
		totalTransactions += block.TxCount
		for scriptType, count := range blockSummary.ScriptTypeDistribution {
			scriptDistribution[scriptType] += count
		}
	}

	return fileSummary{
		TotalTransactionsAnalyzed: totalTransactions,
		HeuristicsApplied:         append([]string(nil), HeuristicIDs...),
		FlaggedTransactions:       flaggedTransactions,
		ScriptTypeDistribution:    scriptDistribution,
		FeeRateStats:              FeeStats(allFees),
	}
}

func RunChainAnalysisMode(blkPath, revPath, xorPath string) ([]byte, int) {
	if err := mustFile(blkPath); err != nil {
		return util.JSONError("FILE_NOT_FOUND", err.Error()), 1
	}
	if err := mustFile(revPath); err != nil {
		return util.JSONError("FILE_NOT_FOUND", err.Error()), 1
	}
	if err := mustFile(xorPath); err != nil {
		return util.JSONError("FILE_NOT_FOUND", err.Error()), 1
	}
	if err := util.EnsureOutDir(); err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}

	xorKey, err := util.ReadAll(xorPath)
	if err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}
	blkRaw, err := util.ReadAll(blkPath)
	if err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}
	revRaw, err := util.ReadAll(revPath)
	if err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}
	if len(blkRaw) < 4 {
		return util.JSONError("INVALID_BLOCK_FILES", "blk file too small"), 1
	}

	magic := blkRaw[:4]
	blkRecords := block.ParseCoreRecordsAligned(blkRaw)
	revRecords := block.ParseCoreRecordsResync(revRaw, magic)
	if len(blkRecords) == 0 || len(revRecords) == 0 {
		return util.JSONError("MISSING_RECORDS", "no block or undo records found"), 1
	}

	decodedBlocks := make([][]byte, 0, len(blkRecords))
	for _, record := range blkRecords {
		decodedBlocks = append(decodedBlocks, block.XORDecode(record, xorKey))
	}
	decodedUndos := make([][]byte, 0, len(revRecords))
	for _, record := range revRecords {
		decodedUndos = append(decodedUndos, block.XORDecode(record, xorKey))
	}

	unusedUndoIndexes := make(map[int]bool)
	for idx := range decodedUndos {
		unusedUndoIndexes[idx] = true
	}

	blocks := make([]*AnalyzedBlock, 0, len(decodedBlocks))
	for idx, blockPayload := range decodedBlocks {
		_, txsForMatch, err := block.ParseBlockForMatching(blockPayload)
		if err != nil {
			return util.JSONError("INVALID_BLOCK", fmt.Sprintf("block parse failed at blk_index=%d: %v", idx, err)), 1
		}

		undoIndex, err := block.FindMatchingUndoIndex(txsForMatch, decodedUndos, unusedUndoIndexes)
		if err != nil {
			return util.JSONError("INVALID_BLOCK", fmt.Sprintf("undo match failed at blk_index=%d: %v", idx, err)), 1
		}
		delete(unusedUndoIndexes, undoIndex)

		analyzed, err := AnalyzeBlock(blockPayload, decodedUndos[undoIndex])
		if err != nil {
			return util.JSONError("INVALID_BLOCK", fmt.Sprintf("analysis failed at blk_index=%d: %v", idx, err)), 1
		}
		blocks = append(blocks, analyzed)
	}

	blocksJSON := make([]map[string]any, 0, len(blocks))
	for idx, block := range blocks {
		blockSummary := BuildBlockSummary(block.Results)
		blocksJSON = append(blocksJSON, map[string]any{
			"block_hash":       block.BlockHash,
			"block_height":     block.BlockHeight,
			"timestamp":        int(block.Timestamp),
			"tx_count":         block.TxCount,
			"analysis_summary": blockSummary,
			"transactions":     BuildTransactionsJSON(block.Results, idx == 0),
		})
	}

	fileLevelSummary := BuildFileSummary(blocks)
	payload := map[string]any{
		"ok":               true,
		"mode":             "chain_analysis",
		"file":             filepath.Base(blkPath),
		"block_count":      len(blocksJSON),
		"analysis_summary": fileLevelSummary,
		"blocks":           blocksJSON,
	}

	jsonBytes, err := json.MarshalIndent(payload, "", "  ")
	if err != nil {
		return util.JSONError("SERIALIZATION_ERROR", err.Error()), 1
	}

	stem := fileStem(blkPath)
	if err := os.WriteFile(filepath.Join("out", stem+".json"), jsonBytes, 0o644); err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}
	if err := os.WriteFile(filepath.Join("out", stem+".md"), []byte(RenderMarkdown(filepath.Base(blkPath), blocks, fileLevelSummary)), 0o644); err != nil {
		return util.JSONError("IO_ERROR", err.Error()), 1
	}

	return jsonBytes, 0
}
