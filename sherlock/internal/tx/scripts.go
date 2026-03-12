package tx

import (
    "encoding/hex"
    "fmt"

    enc "sherlock/sherlock/internal/encoding"
)

func OpcodeName(op byte) string {
	switch op {
	case 0x00:
		return "OP_0"
	case 0x4c:
		return "OP_PUSHDATA1"
	case 0x4d:
		return "OP_PUSHDATA2"
	case 0x4e:
		return "OP_PUSHDATA4"
	case 0x4f:
		return "OP_1NEGATE"
	case 0x50:
		return "OP_RESERVED"
	case 0x61:
		return "OP_NOP"
	case 0x63:
		return "OP_IF"
	case 0x64:
		return "OP_NOTIF"
	case 0x67:
		return "OP_ELSE"
	case 0x68:
		return "OP_ENDIF"
	case 0x69:
		return "OP_VERIFY"
	case 0x6a:
		return "OP_RETURN"
	case 0x76:
		return "OP_DUP"
	case 0xa9:
		return "OP_HASH160"
	case 0x87:
		return "OP_EQUAL"
	case 0x88:
		return "OP_EQUALVERIFY"
	case 0xac:
		return "OP_CHECKSIG"
	case 0xae:
		return "OP_CHECKMULTISIG"
	case 0xb1:
		return "OP_CHECKLOCKTIMEVERIFY"
	case 0xb2:
		return "OP_CHECKSEQUENCEVERIFY"
	}
	if op >= 0x51 && op <= 0x60 {
		return fmt.Sprintf("OP_%d", int(op-0x50))
	}
	return fmt.Sprintf("OP_UNKNOWN_0x%02x", op)
}

func DisassembleScript(script []byte) string {
	if len(script) == 0 {
		return ""
	}
	out := []string{}
	i := 0
	for i < len(script) {
		op := script[i]
		i++

		if op >= 0x01 && op <= 0x4b {
			ln := int(op)
			if i+ln > len(script) {
				out = append(out, fmt.Sprintf("OP_UNKNOWN_0x%02x", op))
				break
			}
			data := script[i : i+ln]
			i += ln
			out = append(out, fmt.Sprintf("OP_PUSHBYTES_%d", ln))
			out = append(out, hex.EncodeToString(data))
			continue
		}

		if op == 0x4c {
			if i+1 > len(script) {
				out = append(out, "OP_PUSHDATA1")
				break
			}
			ln := int(script[i])
			i++
			if i+ln > len(script) {
				out = append(out, "OP_PUSHDATA1")
				break
			}
			data := script[i : i+ln]
			i += ln
			out = append(out, "OP_PUSHDATA1")
			out = append(out, hex.EncodeToString(data))
			continue
		}

		if op == 0x4d {
			if i+2 > len(script) {
				out = append(out, "OP_PUSHDATA2")
				break
			}
			ln := int(script[i]) | int(script[i+1])<<8
			i += 2
			if i+ln > len(script) {
				out = append(out, "OP_PUSHDATA2")
				break
			}
			data := script[i : i+ln]
			i += ln
			out = append(out, "OP_PUSHDATA2")
			out = append(out, hex.EncodeToString(data))
			continue
		}

		if op == 0x4e {
			if i+4 > len(script) {
				out = append(out, "OP_PUSHDATA4")
				break
			}
			ln := int(script[i]) | int(script[i+1])<<8 | int(script[i+2])<<16 | int(script[i+3])<<24
			i += 4
			if i+ln > len(script) {
				out = append(out, "OP_PUSHDATA4")
				break
			}
			data := script[i : i+ln]
			i += ln
			out = append(out, "OP_PUSHDATA4")
			out = append(out, hex.EncodeToString(data))
			continue
		}

		out = append(out, OpcodeName(op))
	}
	return stringsJoin(out, " ")
}

func stringsJoin(parts []string, sep string) string {
	if len(parts) == 0 {
		return ""
	}
	n := 0
	for _, s := range parts {
		n += len(s)
	}
	n += (len(parts) - 1) * len(sep)
	var b []byte
	b = make([]byte, 0, n)
	for i, s := range parts {
		if i > 0 {
			b = append(b, sep...)
		}
		b = append(b, s...)
	}
	return string(b)
}

func ClassifySPK(script []byte) (string, any, map[string]any) {
	extra := map[string]any{}

	// p2pkh
	if len(script) == 25 && script[0] == 0x76 && script[1] == 0xa9 && script[2] == 0x14 && script[23] == 0x88 && script[24] == 0xac {
		h160 := script[3:23]
		addr := enc.Base58Check(0x00, h160)
		return "p2pkh", addr, extra
	}

	// p2sh
	if len(script) == 23 && script[0] == 0xa9 && script[1] == 0x14 && script[22] == 0x87 {
		h160 := script[2:22]
		addr := enc.Base58Check(0x05, h160)
		return "p2sh", addr, extra
	}

	// p2wpkh
	if len(script) == 22 && script[0] == 0x00 && script[1] == 0x14 {
		prog := script[2:22]
		return "p2wpkh", enc.SegwitAddr("bc", 0, prog), extra
	}

	// p2wsh
	if len(script) == 34 && script[0] == 0x00 && script[1] == 0x20 {
		prog := script[2:34]
		return "p2wsh", enc.SegwitAddr("bc", 0, prog), extra
	}

	// p2tr
	if len(script) == 34 && script[0] == 0x51 && script[1] == 0x20 {
		prog := script[2:34]
		return "p2tr", enc.SegwitAddr("bc", 1, prog), extra
	}

	// op_return
	if len(script) >= 1 && script[0] == 0x6a {
		payloadHex := ExtractOpReturnPayloadHex(script)
		extra["op_return_data_hex"] = payloadHex
		extra["op_return_data_utf8"] = tryUTF8FromHex(payloadHex)
		proto := "unknown"
		if stringsHasPrefix(payloadHex, "6f6d6e69") {
			proto = "omni"
		} else if stringsHasPrefix(payloadHex, "0109f91102") {
			proto = "opentimestamps"
		}
		extra["op_return_protocol"] = proto
		return "op_return", nil, extra
	}

	return "unknown", nil, extra
}

func stringsHasPrefix(s, p string) bool {
	if len(s) < len(p) {
		return false
	}
	return s[:len(p)] == p
}

func tryUTF8FromHex(h string) any {
	if h == "" {
		return ""
	}
	b, err := hex.DecodeString(h)
	if err != nil {
		return nil
	}

	for _, x := range b {
		if x == 0 {
		}
	}
	return string(b)
}

func ExtractOpReturnPayloadHex(script []byte) string {
	if len(script) == 0 || script[0] != 0x6a {
		return ""
	}
	i := 1
	chunks := []byte{}
	for i < len(script) {
		op := script[i]
		i++
		if op >= 0x01 && op <= 0x4b {
			ln := int(op)
			if i+ln > len(script) {
				break
			}
			chunks = append(chunks, script[i:i+ln]...)
			i += ln
			continue
		}
		if op == 0x4c {
			if i+1 > len(script) {
				break
			}
			ln := int(script[i])
			i++
			if i+ln > len(script) {
				break
			}
			chunks = append(chunks, script[i:i+ln]...)
			i += ln
			continue
		}
		if op == 0x4d {
			if i+2 > len(script) {
				break
			}
			ln := int(script[i]) | int(script[i+1])<<8
			i += 2
			if i+ln > len(script) {
				break
			}
			chunks = append(chunks, script[i:i+ln]...)
			i += ln
			continue
		}
		if op == 0x4e {
			if i+4 > len(script) {
				break
			}
			ln := int(script[i]) | int(script[i+1])<<8 | int(script[i+2])<<16 | int(script[i+3])<<24
			i += 4
			if i+ln > len(script) {
				break
			}
			chunks = append(chunks, script[i:i+ln]...)
			i += ln
			continue
		}
		// ignore other opcodes
	}
	return hex.EncodeToString(chunks)
}

func extractLastPush(script []byte) []byte {
	i := 0
	var last []byte
	for i < len(script) {
		op := script[i]
		i++
		if op >= 0x01 && op <= 0x4b {
			ln := int(op)
			if i+ln > len(script) {
				return last
			}
			last = script[i : i+ln]
			i += ln
			continue
		}
		if op == 0x4c {
			if i+1 > len(script) {
				return last
			}
			ln := int(script[i])
			i++
			if i+ln > len(script) {
				return last
			}
			last = script[i : i+ln]
			i += ln
			continue
		}
		if op == 0x4d {
			if i+2 > len(script) {
				return last
			}
			ln := int(script[i]) | int(script[i+1])<<8
			i += 2
			if i+ln > len(script) {
				return last
			}
			last = script[i : i+ln]
			i += ln
			continue
		}
		if op == 0x4e {
			if i+4 > len(script) {
				return last
			}
			ln := int(script[i]) | int(script[i+1])<<8 | int(script[i+2])<<16 | int(script[i+3])<<24
			i += 4
			if i+ln > len(script) {
				return last
			}
			last = script[i : i+ln]
			i += ln
			continue
		}
	}
	return last
}

func ClassifyInputSpend(prevSPK []byte, scriptSig []byte, witness []string) (string, any, *string) {
	prevType, prevAddr, _ := ClassifySPK(prevSPK)
	var wscriptAsm *string

	switch prevType {
	case "p2pkh":
		return "p2pkh", prevAddr, nil
	case "p2wpkh":
		return "p2wpkh", prevAddr, nil
	case "p2wsh":
		if len(witness) >= 1 {
			ws, err := hex.DecodeString(witness[len(witness)-1])
			if err == nil {
				asm := DisassembleScript(ws)
				wscriptAsm = &asm
			} else {
				empty := ""
				wscriptAsm = &empty
			}
		}
		return "p2wsh", prevAddr, wscriptAsm
	case "p2tr":
		if len(witness) == 1 {
			return "p2tr_keypath", prevAddr, nil
		}
		if len(witness) >= 2 {
			cb, err := hex.DecodeString(witness[len(witness)-1])
			if err == nil && len(cb) > 0 && (cb[0] == 0xC0 || cb[0] == 0xC1) {
				return "p2tr_scriptpath", prevAddr, nil
			}
		}
		return "unknown", prevAddr, nil
	case "p2sh":
		redeem := extractLastPush(scriptSig)
		if redeem != nil {
			if len(redeem) == 22 && redeem[0] == 0x00 && redeem[1] == 0x14 {
				return "p2sh-p2wpkh", prevAddr, nil
			}
			if len(redeem) == 34 && redeem[0] == 0x00 && redeem[1] == 0x20 {
				if len(witness) >= 1 {
					ws, err := hex.DecodeString(witness[len(witness)-1])
					if err == nil {
						asm := DisassembleScript(ws)
						wscriptAsm = &asm
					} else {
						empty := ""
						wscriptAsm = &empty
					}
				}
				return "p2sh-p2wsh", prevAddr, wscriptAsm
			}
		}
		return "unknown", prevAddr, nil
	case "op_return":
		return "unknown", nil, nil
	default:
		return "unknown", prevAddr, nil
	}
}

func IsRBF(vin []ParsedInput) bool {
	for _, in := range vin {
		if in.Sequence < 0xFFFFFFFE {
			return true
		}
	}
	return false
}

func LocktimeTypeValue(locktime uint32) (string, int) {
	if locktime == 0 {
		return "none", 0
	}
	if locktime < 500_000_000 {
		return "block_height", int(locktime)
	}
	return "unix_timestamp", int(locktime)
}

func RelativeTimelock(seq uint32) map[string]any {
	const disable = 1 << 31
	const typ = 1 << 22
	const mask = 0xFFFF
	if (seq & disable) != 0 {
		return map[string]any{"enabled": false}
	}
	val := int(seq & mask)
	if (seq & typ) != 0 {
		return map[string]any{"enabled": true, "type": "time", "value": val * 512}
	}
	return map[string]any{"enabled": true, "type": "blocks", "value": val}
}

func ComputeSegwitSavings(segwit bool, witnessBytes int, baseSize int, totalBytes int) any {
	if !segwit {
		return nil
	}
	weightActual := baseSize*4 + witnessBytes
	weightLegacy := totalBytes * 4
	pct := 0.0
	if weightLegacy > 0 {
		pct = float64(weightLegacy-weightActual) / float64(weightLegacy) * 100.0
	}
	return map[string]any{
		"witness_bytes":     witnessBytes,
		"non_witness_bytes": baseSize,
		"total_bytes":       totalBytes,
		"weight_actual":     weightActual,
		"weight_if_legacy":  weightLegacy,
		"savings_pct":       Round2(pct),
	}
}

