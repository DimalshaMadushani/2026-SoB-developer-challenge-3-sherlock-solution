package util

import "errors"

type Cursor struct {
	B []byte
	I int
}

func NewCursor(b []byte) *Cursor {
	return &Cursor{B: b}
}

func (c *Cursor) Remaining() int {
	return len(c.B) - c.I
}

func (c *Cursor) Take(n int) ([]byte, error) {
	if c.I+n > len(c.B) {
		return nil, errors.New("Unexpected EOF")
	}

	out := c.B[c.I : c.I+n]
	c.I += n
	return out, nil
}

func (c *Cursor) U8() (byte, error) {
	b, err := c.Take(1)
	if err != nil {
		return 0, err
	}
	return b[0], nil
}

func (c *Cursor) U16LE() (uint16, error) {
	b, err := c.Take(2)
	if err != nil {
		return 0, err
	}
	return uint16(b[0]) | uint16(b[1])<<8, nil
}

func (c *Cursor) U32LE() (uint32, error) {
	b, err := c.Take(4)
	if err != nil {
		return 0, err
	}
	return uint32(b[0]) |
		uint32(b[1])<<8 |
		uint32(b[2])<<16 |
		uint32(b[3])<<24, nil
}

func (c *Cursor) U64LE() (uint64, error) {
	b, err := c.Take(8)
	if err != nil {
		return 0, err
	}
	return uint64(b[0]) |
		uint64(b[1])<<8 |
		uint64(b[2])<<16 |
		uint64(b[3])<<24 |
		uint64(b[4])<<32 |
		uint64(b[5])<<40 |
		uint64(b[6])<<48 |
		uint64(b[7])<<56, nil
}

