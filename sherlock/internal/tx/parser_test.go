package tx

import "testing"

func TestParsedTxStruct(t *testing.T) {

	tx := ParsedTx{
		Txid: "test",
	}

	if tx.Txid != "test" {
		t.Fatalf("txid mismatch")
	}
}