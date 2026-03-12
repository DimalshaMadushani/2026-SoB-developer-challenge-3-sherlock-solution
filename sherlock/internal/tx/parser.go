package tx

import (
    "encoding/hex"
    "errors"
    "fmt"

    enc "sherlock/sherlock/internal/encoding"
    "sherlock/sherlock/internal/util"
)

func ParseTx(raw []byte) (*ParsedTx, error) {
	cur := util.NewCursor(raw)
	version, err := cur.U32LE()
	if err != nil {
		return nil, err
	}

	segwit := false
	markerFlag := []byte{}
	if cur.Remaining() >= 2 {
		if cur.B[cur.I] == 0x00 && cur.B[cur.I+1] >= 0x01 {
			segwit = true
			markerFlag, err = cur.Take(2)
			if err != nil {
				return nil, err
			}
		}
	}

	vinCnt, _, err := enc.ReadVarInt(cur)
	if err != nil {
		return nil, err
	}
	vin := make([]ParsedInput, 0, vinCnt)

	for i := 0; i < int(vinCnt); i++ {
		prev, err := cur.Take(32)
		if err != nil {
			return nil, err
		}
		vout, err := cur.U32LE()
		if err != nil {
			return nil, err
		}
		slen, _, err := enc.ReadVarInt(cur)
		if err != nil {
			return nil, err
		}
		ss, err := cur.Take(int(slen))
		if err != nil {
			return nil, err
		}
		seq, err := cur.U32LE()
		if err != nil {
			return nil, err
		}

		in := ParsedInput{
			PrevTxidLE: prev,
			Txid:       enc.RevHex(prev),
			Vout:       vout,
			ScriptSig:  ss,
			Sequence:   seq,
			Witness:    []string{},
		}
		vin = append(vin, in)
	}

	voutCnt, _, err := enc.ReadVarInt(cur)
	if err != nil {
		return nil, err
	}
	vout := make([]ParsedOutput, 0, voutCnt)
	for n := 0; n < int(voutCnt); n++ {
		val, err := cur.U64LE()
		if err != nil {
			return nil, err
		}
		plen, _, err := enc.ReadVarInt(cur)
		if err != nil {
			return nil, err
		}
		spk, err := cur.Take(int(plen))
		if err != nil {
			return nil, err
		}
		vout = append(vout, ParsedOutput{N: n, ValueSats: val, ScriptPubKey: spk})
	}

	witnessStackBytes := 0
	if segwit {
		for i := range vin {
			itemCnt, itemCntSz, err := enc.ReadVarInt(cur)
			if err != nil {
				return nil, err
			}
			witnessStackBytes += itemCntSz
			items := make([]string, 0, itemCnt)
			for k := 0; k < int(itemCnt); k++ {
				ln, lnSz, err := enc.ReadVarInt(cur)
				if err != nil {
					return nil, err
				}
				witnessStackBytes += lnSz
				it, err := cur.Take(int(ln))
				if err != nil {
					return nil, err
				}
				witnessStackBytes += int(ln)
				items = append(items, hex.EncodeToString(it))
			}
			vin[i].Witness = items
		}
	}

	locktime, err := cur.U32LE()
	if err != nil {
		return nil, err
	}

	if cur.Remaining() != 0 {
		return nil, errors.New("Trailing bytes after transaction")
	}

	stripped := buildStrippedTxBytes(version, vin, vout, locktime)
	txid := enc.RevHex(enc.Hash256(stripped))

	var wtxidPtr *string
	if segwit {
		w := enc.RevHex(enc.Hash256(raw))
		wtxidPtr = &w
	}

	totalBytes := len(raw)
	strippedSize := len(stripped)

	var witnessBytes int
	var weight int
	var vbytes int
	var baseSavings int

	if !segwit {
		witnessBytes = 0
		weight = totalBytes * 4
		vbytes = totalBytes
		baseSavings = totalBytes
	} else {
		witnessBytes = totalBytes - strippedSize
		weight = strippedSize*4 + witnessBytes
		vbytes = (weight + 3) / 4
		baseSavings = strippedSize
	}

	return &ParsedTx{
		Version:                version,
		SegWit:                 segwit,
		Txid:                   txid,
		WTXID:                  wtxidPtr,
		Locktime:               locktime,
		Vin:                    vin,
		Vout:                   vout,
		SizeBytes:              totalBytes,
		Weight:                 weight,
		VBytes:                 vbytes,
		WitnessBytes:           witnessBytes,
		NonWitnessBytesSavings: baseSavings,
		Raw:                    raw,
		Stripped:               stripped,
		MarkerFlag:             markerFlag,
	}, nil
}

func buildStrippedTxBytes(version uint32, vin []ParsedInput, vout []ParsedOutput, locktime uint32) []byte {
	var b []byte
	b = append(b, byte(version), byte(version>>8), byte(version>>16), byte(version>>24))
	b = append(b, enc.EncodeVarInt(uint64(len(vin)))...)
	for _, in := range vin {
		b = append(b, in.PrevTxidLE...)
		v := in.Vout
		b = append(b, byte(v), byte(v>>8), byte(v>>16), byte(v>>24))
		b = append(b, enc.EncodeVarInt(uint64(len(in.ScriptSig)))...)
		b = append(b, in.ScriptSig...)
		s := in.Sequence
		b = append(b, byte(s), byte(s>>8), byte(s>>16), byte(s>>24))
	}
	b = append(b, enc.EncodeVarInt(uint64(len(vout)))...)
	for _, o := range vout {
		val := o.ValueSats
		b = append(b,
			byte(val), byte(val>>8), byte(val>>16), byte(val>>24),
			byte(val>>32), byte(val>>40), byte(val>>48), byte(val>>56),
		)
		b = append(b, enc.EncodeVarInt(uint64(len(o.ScriptPubKey)))...)
		b = append(b, o.ScriptPubKey...)
	}
	b = append(b, byte(locktime), byte(locktime>>8), byte(locktime>>16), byte(locktime>>24))
	return b
}


func Round2(x float64) float64 { s := fmt.Sprintf("%.2f", x); var y float64; _, _ = fmt.Sscanf(s, "%f", &y); return y }
