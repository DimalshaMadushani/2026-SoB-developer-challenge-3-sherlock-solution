package util

import "testing"

func TestCursorRemaining(t *testing.T) {
	c := NewCursor([]byte{1, 2, 3, 4})

	if got := c.Remaining(); got != 4 {
		t.Fatalf("expected remaining 4, got %d", got)
	}
}

func TestCursorTake(t *testing.T) {
	c := NewCursor([]byte{1, 2, 3, 4})

	got, err := c.Take(2)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if len(got) != 2 || got[0] != 1 || got[1] != 2 {
		t.Fatalf("unexpected bytes: %v", got)
	}

	if got := c.Remaining(); got != 2 {
		t.Fatalf("expected remaining 2, got %d", got)
	}
}

func TestCursorTakeEOF(t *testing.T) {
	c := NewCursor([]byte{1, 2})

	_, err := c.Take(3)
	if err == nil {
		t.Fatalf("expected EOF error")
	}
}

func TestCursorU8(t *testing.T) {
	c := NewCursor([]byte{0x7f})

	got, err := c.U8()
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if got != 0x7f {
		t.Fatalf("expected 0x7f, got %d", got)
	}
}

func TestCursorU16LE(t *testing.T) {
	c := NewCursor([]byte{0x34, 0x12})

	got, err := c.U16LE()
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if got != 0x1234 {
		t.Fatalf("expected 0x1234, got %#x", got)
	}
}

func TestCursorU32LE(t *testing.T) {
	c := NewCursor([]byte{0x78, 0x56, 0x34, 0x12})

	got, err := c.U32LE()
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if got != 0x12345678 {
		t.Fatalf("expected 0x12345678, got %#x", got)
	}
}

func TestCursorU64LE(t *testing.T) {
	c := NewCursor([]byte{0x08, 0x07, 0x06, 0x05, 0x04, 0x03, 0x02, 0x01})

	got, err := c.U64LE()
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	if got != 0x0102030405060708 {
		t.Fatalf("expected 0x0102030405060708, got %#x", got)
	}
}