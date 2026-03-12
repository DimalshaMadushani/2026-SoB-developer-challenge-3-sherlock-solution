package encoding

import "sherlock/sherlock/internal/util"

func ReadVarInt(c *util.Cursor) (uint64, int, error) {
    firstByte, err := c.U8()
    if err != nil { return 0, 0, err }
    switch firstByte {
    case 0xFD:
        v, err := c.U16LE(); return uint64(v), 3, err
    case 0xFE:
        v, err := c.U32LE(); return uint64(v), 5, err
    case 0xFF:
        v, err := c.U64LE(); return v, 9, err
    default:
        return uint64(firstByte), 1, nil
    }
}
func EncodeVarInt(n uint64) []byte {
    switch {
    case n < 0xFD:
        return []byte{byte(n)}
    case n <= 0xFFFF:
        return []byte{0xFD, byte(n), byte(n >> 8)}
    case n <= 0xFFFFFFFF:
        return []byte{0xFE, byte(n), byte(n >> 8), byte(n >> 16), byte(n >> 24)}
    default:
        return []byte{0xFF, byte(n), byte(n>>8), byte(n>>16), byte(n>>24), byte(n>>32), byte(n>>40), byte(n>>48), byte(n>>56)}
    }
}
