package analysis

import (
    "strings"
    txpkg "sherlock/sherlock/internal/tx"
)


func DetectChange(tx *txpkg.ParsedTx, inputTypes []string) ChangeSignal {
	if len(tx.Vout) < 2 || len(inputTypes) == 0 {
		return ChangeSignal{Detected: false, Index: -1, Method: "none", Confidence: "low"}
	}

	dominantInputType, _ := dominantType(inputTypes)
	values := getOutputValues(tx)
	equalValue, equalCount := countEqualOutputs(values)

	bestScore := -999
	bestIndex := -1
	bestReasons := []string{}
	tied := false

	for idx, output := range tx.Vout {
		scriptType, _, _ := txpkg.ClassifySPK(output.ScriptPubKey)
		score := 0
		var reasons []string

		if scriptType == dominantInputType {
			score += 3
			reasons = append(reasons, "script_type_match")
		}
		if idx == len(tx.Vout)-1 {
			score++
			reasons = append(reasons, "last_output")
		}
		if ok, label := isRoundAmount(output.ValueSats); ok {
			reasons = append(reasons, "payment_like_"+label)
		} else {
			score++
			reasons = append(reasons, "non_round_value")
		}
		if equalCount >= 3 && output.ValueSats == equalValue {
			score -= 2
			reasons = append(reasons, "equal_value_cluster")
		}
		if scriptType == "op_return" {
			score -= 5
			reasons = append(reasons, "op_return")
		}

		if score > bestScore {
			bestScore = score
			bestIndex = idx
			bestReasons = reasons
			tied = false
		} else if score == bestScore {
			tied = true
		}
	}

	if bestIndex < 0 || bestScore < 2 || tied {
		return ChangeSignal{Detected: false, Index: -1, Method: "ambiguous", Confidence: "low"}
	}

	confidence := "medium"
	if bestScore >= 4 {
		confidence = "high"
	}

	return ChangeSignal{
		Detected:   true,
		Index:      bestIndex,
		Method:     strings.Join(bestReasons, "+"),
		Confidence: confidence,
	}
}

func ClassifyOpReturnProtocol(script []byte) string {
	_, _, extra := txpkg.ClassifySPK(script)
	hexData, _ := extra["op_return_data_hex"].(string)
	utf8Data, _ := extra["op_return_data_utf8"].(string)

	lowerHex := strings.ToLower(hexData)
	upperUTF8 := strings.ToUpper(utf8Data)
	lowerUTF8 := strings.ToLower(utf8Data)

	switch {
	case strings.HasPrefix(lowerHex, "6f6d6e69") || strings.HasPrefix(lowerUTF8, "omni"):
		return "omni"
	case strings.HasPrefix(lowerHex, "4f5453") || strings.HasPrefix(upperUTF8, "OTS"):
		return "opentimestamps"
	case strings.HasPrefix(lowerHex, "434e545250525459"):
		return "counterparty"
	default:
		return "unknown"
	}
}

// func ClassifyTransaction(heuristics map[string]any) string {
// 	hasDetection := func(id string) bool {
// 		payload, ok := heuristics[id].(map[string]any)
// 		if !ok {
// 			return false
// 		}
// 		detected, _ := payload["detected"].(bool)
// 		return detected
// 	}

// 	switch {
// 	case hasDetection("coinjoin"):
// 		return "coinjoin"
// 	case hasDetection("consolidation"):
// 		return "consolidation"
// 	case hasDetection("self_transfer"):
// 		return "self_transfer"
// 	case hasDetection("change_detection") || hasDetection("round_number_payment"):
// 		return "simple_payment"
// 	default:
// 		return "unknown"
// 	}
// }

func ClassifyTransaction(heuristics map[string]any) string {
	hasDetection := func(id string) bool {
		payload, ok := heuristics[id].(map[string]any)
		if !ok {
			return false
		}
		detected, _ := payload["detected"].(bool)
		return detected
	}

	getInt := func(id, key string) int {
		payload, ok := heuristics[id].(map[string]any)
		if !ok {
			return 0
		}

		switch v := payload[key].(type) {
		case int:
			return v
		case int32:
			return int(v)
		case int64:
			return int(v)
		case float64:
			return int(v)
		default:
			return 0
		}
	}

	switch {
	case hasDetection("coinjoin"):
		return "coinjoin"

	case hasDetection("consolidation"):
		return "consolidation"

	case hasDetection("self_transfer"):
		return "self_transfer"

	case hasDetection("change_detection") && hasDetection("cioh"):
		outputCount := getInt("change_detection", "output_count")
		if outputCount >= 3 {
			return "batch_payment"
		}
		return "simple_payment"

	case hasDetection("change_detection") || hasDetection("round_number_payment"):
		return "simple_payment"

	default:
		return "unknown"
	}
}

func AnalyzeTransaction(tx *txpkg.ParsedTx, report map[string]any, isCoinbase bool, blockAddressReuse map[string]int) TxHeuristicResult {
	inputTypes := scriptTypesFromReport(report, "vin")
	outputTypes := scriptTypesFromReport(report, "vout")
	inputAddresses := addressesFromReport(report, "vin")
	outputAddresses := addressesFromReport(report, "vout")
	outputValues := getOutputValues(tx)

	dominantInputType, dominantShare := dominantType(inputTypes)
	equalValue, equalCount := countEqualOutputs(outputValues)
	roundIndexes, roundKinds := roundAmountsForTx(outputValues)
	change := DetectChange(tx, inputTypes)
	inOutReuse := findAddressIntersections(inputAddresses, outputAddresses)

	var crossBlockReuse []string
	for _, address := range outputAddresses {
		if blockAddressReuse[address] > 1 {
			crossBlockReuse = append(crossBlockReuse, address)
		}
	}
	crossBlockReuse = normalizeStringSet(crossBlockReuse)

	ciohConfidence := "low"
	switch {
	case len(tx.Vin) >= 5:
		ciohConfidence = "high"
	case len(tx.Vin) >= 2:
		ciohConfidence = "medium"
	}

	coinjoinDetected := !isCoinbase && len(tx.Vin) >= 3 && len(tx.Vout) >= 4 && equalCount >= 3
	coinjoinConfidence := "low"
	if coinjoinDetected {
		coinjoinConfidence = "medium"
		if equalCount >= 5 {
			coinjoinConfidence = "high"
		}
	}

	consolidationDetected := !isCoinbase && len(tx.Vin) >= 5 && len(tx.Vout) <= 2 && dominantShare >= 0.6
	consolidationConfidence := "low"
	if consolidationDetected {
		consolidationConfidence = "medium"
		if len(tx.Vin) >= 10 {
			consolidationConfidence = "high"
		}
	}

	sameTypeOutputs := true
	for _, scriptType := range outputTypes {
		if scriptType != dominantInputType && scriptType != "op_return" {
			sameTypeOutputs = false
			break
		}
	}
	selfTransferDetected := !isCoinbase && len(tx.Vout) <= 2 && sameTypeOutputs && len(inOutReuse) > 0 && !coinjoinDetected
	selfTransferConfidence := "low"
	if selfTransferDetected {
		selfTransferConfidence = "medium"
		if len(inOutReuse) > 0 {
			selfTransferConfidence = "high"
		}
	}

	var opReturnProtocols []string
	for _, output := range tx.Vout {
		scriptType, _, _ := txpkg.ClassifySPK(output.ScriptPubKey)
		if scriptType == "op_return" {
			opReturnProtocols = append(opReturnProtocols, ClassifyOpReturnProtocol(output.ScriptPubKey))
		}
	}
	opReturnProtocols = normalizeStringSet(opReturnProtocols)

	roundConfidence := "low"
	if len(roundIndexes) > 0 {
		roundConfidence = "medium"
		for _, kind := range roundKinds {
			if kind == "whole_btc" || kind == "high_round_sat" {
				roundConfidence = "high"
				break
			}
		}
	}

	heuristics := map[string]any{
		"cioh": map[string]any{
			"detected":    len(tx.Vin) >= 2,
			"input_count": len(tx.Vin),
			"confidence":  ciohConfidence,
		},
		"change_detection": map[string]any{
			"detected": change.Detected,
			"likely_change_index": func() any {
				if change.Index < 0 {
					return nil
				}
				return change.Index
			}(),
			"method":     change.Method,
			"confidence": change.Confidence,
		},
		"address_reuse": map[string]any{
			"detected":                   len(inOutReuse) > 0 || len(crossBlockReuse) > 0,
			"same_transaction":           len(inOutReuse) > 0,
			"cross_transaction_in_block": len(crossBlockReuse) > 0,
			"reused_addresses":           normalizeStringSet(append(inOutReuse, crossBlockReuse...)),
			"confidence": func() string {
				if len(inOutReuse) > 0 {
					return "high"
				}
				if len(crossBlockReuse) > 0 {
					return "medium"
				}
				return "low"
			}(),
		},
		"coinjoin": map[string]any{
			"detected": coinjoinDetected,
			"equal_output_value_sats": func() any {
				if !coinjoinDetected {
					return nil
				}
				return int64(equalValue)
			}(),
			"equal_output_count": equalCount,
			"input_count":        len(tx.Vin),
			"confidence":         coinjoinConfidence,
		},
		"consolidation": map[string]any{
			"detected":                   consolidationDetected,
			"input_count":                len(tx.Vin),
			"output_count":               len(tx.Vout),
			"dominant_input_script_type": dominantInputType,
			"dominant_input_share":       Round3(dominantShare),
			"confidence":                 consolidationConfidence,
		},
		"self_transfer": map[string]any{
			"detected":                   selfTransferDetected,
			"dominant_input_script_type": dominantInputType,
			"reused_addresses":           inOutReuse,
			"confidence":                 selfTransferConfidence,
		},
		"op_return": map[string]any{
			"detected":  len(opReturnProtocols) > 0,
			"protocols": opReturnProtocols,
			"count":     len(opReturnProtocols),
			"confidence": func() string {
				if len(opReturnProtocols) > 0 {
					return "high"
				}
				return "low"
			}(),
		},
		"round_number_payment": map[string]any{
			"detected":       len(roundIndexes) > 0,
			"output_indexes": roundIndexes,
			"round_kinds":    roundKinds,
			"confidence":     roundConfidence,
		},
	}

	return TxHeuristicResult{
		TxID:           tx.Txid,
		Heuristics:     heuristics,
		Classification: ClassifyTransaction(heuristics),
	}
}
