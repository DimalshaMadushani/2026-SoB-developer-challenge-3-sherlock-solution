package tx

import "testing"

func TestClassifySPK(t *testing.T) {

	_, _, extra := ClassifySPK([]byte{})

	if extra == nil {
		t.Fatalf("expected extra metadata")
	}
}