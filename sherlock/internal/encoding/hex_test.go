package encoding

import (
	"bytes"
	"testing"
)

func TestSha256Once(t *testing.T) {
	input := []byte("abc")
	got := Sha256Once(input)

	if len(got) != 32 {
		t.Fatalf("expected 32-byte hash, got %d", len(got))
	}
}

func TestHash256(t *testing.T) {
	input := []byte("abc")
	got := Hash256(input)

	if len(got) != 32 {
		t.Fatalf("expected 32-byte hash, got %d", len(got))
	}

	single := Sha256Once(input)
	if bytes.Equal(got, single) {
		t.Fatalf("Hash256 should differ from single SHA256")
	}
}

func TestRevHex(t *testing.T) {
	input := []byte{0x01, 0x02, 0x03, 0x04}
	got := RevHex(input)
	want := "04030201"

	if got != want {
		t.Fatalf("expected %s, got %s", want, got)
	}
}

func TestHexToBytesStrict_Valid(t *testing.T) {
	got, err := HexToBytesStrict("0a0b0c")
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	want := []byte{0x0a, 0x0b, 0x0c}
	if !bytes.Equal(got, want) {
		t.Fatalf("expected %v, got %v", want, got)
	}
}

func TestHexToBytesStrict_WithPrefix(t *testing.T) {
	_, err := HexToBytesStrict("0x0a0b")
	if err == nil {
		t.Fatalf("expected error for 0x prefix")
	}
}

func TestHexToBytesStrict_OddLength(t *testing.T) {
	_, err := HexToBytesStrict("abc")
	if err == nil {
		t.Fatalf("expected error for odd-length hex string")
	}
}