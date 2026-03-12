package tx

import (
    "encoding/hex"
    "encoding/json"
    "fmt"

    enc "sherlock/sherlock/internal/encoding"
    "sherlock/sherlock/internal/util"
)

func RunTxMode(fixturePath string) ([]byte, int) {
	txt, err := util.ReadText(fixturePath)
	if err != nil {
		return util.JSONError("INVALID_FIXTURE", fmt.Sprintf("Cannot read fixture JSON: %v", err)), 1
	}

	var fx TxFixture
	if err := json.Unmarshal([]byte(txt), &fx); err != nil {
		return util.JSONError("INVALID_FIXTURE", fmt.Sprintf("Cannot read fixture JSON: %v", err)), 1
	}

	if fx.Network == "" || fx.RawTx == "" {
		return util.JSONError("INVALID_FIXTURE", "Fixture must include: network, raw_tx, prevouts"), 1
	}
	if fx.Network != "mainnet" {
		return util.JSONError("UNSUPPORTED_NETWORK", "Only mainnet is supported in Week 1 evaluation"), 1
	}

	raw, err := enc.HexToBytesStrict(fx.RawTx)
	if err != nil {
		return util.JSONError("INVALID_HEX", fmt.Sprintf("raw_tx is not valid hex: %v", err)), 1
	}

	tx, err := ParseTx(raw)
	if err != nil {
		return util.JSONError("INVALID_TX", err.Error()), 1
	}

	// build prevout map
	type key struct {
		Txid string
		Vout int
	}
	prevMap := map[key]map[string]any{}
	for _, p := range fx.Prevouts {
		if p.Txid == "" || p.ScriptPubKeyHex == "" {
			return util.JSONError("INVALID_FIXTURE", "Each prevout needs txid, vout, value_sats, script_pubkey_hex"), 1
		}
		k := key{Txid: p.Txid, Vout: p.Vout}
		if _, ok := prevMap[k]; ok {
			return util.JSONError("INCONSISTENT_PREVOUTS", fmt.Sprintf("Duplicated prevout entry for %s:%d", p.Txid, p.Vout)), 1
		}
		spk, err := hex.DecodeString(p.ScriptPubKeyHex)
		if err != nil {
			return util.JSONError("INVALID_FIXTURE", "prevout.script_pubkey_hex is not valid hex"), 1
		}
		prevMap[k] = map[string]any{
			"value_sats":        int64(p.ValueSats),
			"script_pubkey":     spk,
			"script_pubkey_hex": p.ScriptPubKeyHex,
		}
	}

	used := map[key]bool{}
	var totalIn int64
	vinOut := []map[string]any{}

	for _, in := range tx.Vin {
		k := key{Txid: in.Txid, Vout: int(in.Vout)}
		prev, ok := prevMap[k]
		if !ok {
			return util.JSONError("MISSING_PREVOUT", fmt.Sprintf("Missing prevout for input outpoint %s:%d", in.Txid, in.Vout)), 1
		}
		if used[k] {
			return util.JSONError("INCONSISTENT_PREVOUTS", fmt.Sprintf("Duplicated input outpoint %s:%d", in.Txid, in.Vout)), 1
		}
		used[k] = true

		totalIn += prev["value_sats"].(int64)

		scriptSigHex := hex.EncodeToString(in.ScriptSig)
		scriptAsm := DisassembleScript(in.ScriptSig)

		prevSpk := prev["script_pubkey"].([]byte)
		inType, inAddr, wscriptAsm := ClassifyInputSpend(prevSpk, in.ScriptSig, in.Witness)

		entry := map[string]any{
			"txid":           in.Txid,
			"vout":           int(in.Vout),
			"sequence":       int(in.Sequence),
			"script_sig_hex": scriptSigHex,
			"script_asm":     scriptAsm,
			"witness": func() []string {
				if tx.SegWit {
					return in.Witness
				}
				return []string{}
			}(),
			"script_type": inType,
			"address":     inAddr,
			"prevout": map[string]any{
				"value_sats":        prev["value_sats"].(int64),
				"script_pubkey_hex": prev["script_pubkey_hex"].(string),
			},
			"relative_timelock": RelativeTimelock(uint32(in.Sequence)),
		}
		if wscriptAsm != nil && (inType == "p2wsh" || inType == "p2sh-p2wsh") {
			entry["witness_script_asm"] = *wscriptAsm
		}
		vinOut = append(vinOut, entry)
	}

	if len(prevMap) != len(used) {
		return util.JSONError("INCONSISTENT_PREVOUTS", "Fixture contains prevouts that do not match any input"), 1
	}

	var totalOut int64
	voutOut := []map[string]any{}
	unknownOutput := false
	dust := false

	for _, o := range tx.Vout {
		spkHex := hex.EncodeToString(o.ScriptPubKey)
		asm := DisassembleScript(o.ScriptPubKey)
		stype, addr, extra := ClassifySPK(o.ScriptPubKey)

		totalOut += int64(o.ValueSats)
		if stype == "unknown" {
			unknownOutput = true
		}
		if stype != "op_return" && o.ValueSats < 546 {
			dust = true
		}

		entry := map[string]any{
			"n":                 o.N,
			"value_sats":        int64(o.ValueSats),
			"script_pubkey_hex": spkHex,
			"script_asm":        asm,
			"script_type":       stype,
			"address":           addr,
		}
		for k, v := range extra {
			entry[k] = v
		}
		voutOut = append(voutOut, entry)
	}

	fee := totalIn - totalOut
	if fee < 0 {
		return util.JSONError("INVALID_ACCOUNTING", "total_output_sats exceeds total_input_sats"), 1
	}
	feeRate := 0.0
	if tx.VBytes > 0 {
		feeRate = float64(fee) / float64(tx.VBytes)
	}

	rbf := IsRBF(tx.Vin)
	ltType, ltVal := LocktimeTypeValue(tx.Locktime)
	segwitSavings := ComputeSegwitSavings(tx.SegWit, tx.WitnessBytes, tx.NonWitnessBytesSavings, tx.SizeBytes)

	warnings := []map[string]any{}
	if fee > 1_000_000 || feeRate > 200 {
		warnings = append(warnings, map[string]any{"code": "HIGH_FEE"})
	}
	if dust {
		warnings = append(warnings, map[string]any{"code": "DUST_OUTPUT"})
	}
	if unknownOutput {
		warnings = append(warnings, map[string]any{"code": "UNKNOWN_OUTPUT_SCRIPT"})
	}
	if rbf {
		warnings = append(warnings, map[string]any{"code": "RBF_SIGNALING"})
	}

	out := map[string]any{
		"ok":      true,
		"network": "mainnet",
		"segwit":  tx.SegWit,
		"txid":    tx.Txid,
		"wtxid": func() any {
			if tx.SegWit && tx.WTXID != nil {
				return *tx.WTXID
			}
			return nil
		}(),
		"version":           int(tx.Version),
		"locktime":          int(tx.Locktime),
		"size_bytes":        tx.SizeBytes,
		"weight":            tx.Weight,
		"vbytes":            tx.VBytes,
		"total_input_sats":  totalIn,
		"total_output_sats": totalOut,
		"fee_sats":          fee,
		"fee_rate_sat_vb":   Round2(feeRate),
		"rbf_signaling":     rbf,
		"locktime_type":     ltType,
		"locktime_value":    ltVal,
		"segwit_savings":    segwitSavings,
		"vin":               vinOut,
		"vout":              voutOut,
		"warnings":          warnings,
	}

	b, _ := json.Marshal(out)
	return b, 0
}

