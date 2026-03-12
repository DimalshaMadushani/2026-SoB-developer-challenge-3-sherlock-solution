package tx

type FixturePrevout struct {
	Txid            string `json:"txid"`
	Vout            int    `json:"vout"`
	ValueSats       int64  `json:"value_sats"`
	ScriptPubKeyHex string `json:"script_pubkey_hex"`
}

type TxFixture struct {
	Network  string           `json:"network"`
	RawTx    string           `json:"raw_tx"`
	Prevouts []FixturePrevout `json:"prevouts"`
}

type ParsedInput struct {
	PrevTxidLE []byte
	Txid       string
	Vout       uint32
	ScriptSig  []byte
	Sequence   uint32
	Witness    []string
}

type ParsedOutput struct {
	N            int
	ValueSats    uint64
	ScriptPubKey []byte
}

type ParsedTx struct {
	Version  uint32
	SegWit   bool
	Txid     string
	WTXID    *string
	Locktime uint32

	Vin  []ParsedInput
	Vout []ParsedOutput

	SizeBytes              int
	Weight                 int
	VBytes                 int
	WitnessBytes           int
	NonWitnessBytesSavings int

	Raw        []byte
	Stripped   []byte
	MarkerFlag []byte
}

