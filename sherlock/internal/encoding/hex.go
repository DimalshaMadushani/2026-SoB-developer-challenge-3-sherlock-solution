package encoding

import (
    "crypto/sha256"
    stdhex "encoding/hex"
    "errors"
    "strings"
)

func Sha256Once(b []byte) []byte { sum := sha256.Sum256(b); return sum[:] }
func Hash256(b []byte) []byte { return Sha256Once(Sha256Once(b)) }
func RevHex(b []byte) string {
    r := make([]byte, len(b))
    for i := range b { r[i] = b[len(b)-1-i] }
    return stdhex.EncodeToString(r)
}
func HexToBytesStrict(h string) ([]byte, error) {
    if strings.HasPrefix(h, "0x") || strings.HasPrefix(h, "0X") { return nil, errors.New("raw_tx must not have 0x prefix") }
    h = strings.TrimSpace(h)
    if len(h)%2 != 0 { return nil, errors.New("hex string must have even length") }
    return stdhex.DecodeString(h)
}
