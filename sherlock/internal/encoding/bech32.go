package encoding

import "strings"

const BechCharset = "qpzry9x8gf2tvdw0s3jn54khce6mua7l"
func Bech32Polymod(values []int) int {
    generator := []int{0x3b6a57b2, 0x26508e6d, 0x1ea119fa, 0x3d4233dd, 0x2a1462b3}
    checksum := 1
    for _, value := range values {
        top := checksum >> 25
        checksum = ((checksum & 0x1ffffff) << 5) ^ value
        for i := 0; i < 5; i++ { if ((top >> i) & 1) == 1 { checksum ^= generator[i] } }
    }
    return checksum
}
func Bech32HRPExpand(hrp string) []int {
    out := make([]int, 0, len(hrp)*2+1)
    for _, r := range hrp { out = append(out, int(r>>5)) }
    out = append(out, 0)
    for _, r := range hrp { out = append(out, int(r&31)) }
    return out
}
func Bech32CreateChecksum(hrp string, data []int, spec string) []int {
    constant := 1; if spec == "bech32m" { constant = 0x2bc830a3 }
    values := append(Bech32HRPExpand(hrp), data...); values = append(values, 0,0,0,0,0,0)
    polymod := Bech32Polymod(values) ^ constant
    out := make([]int, 6)
    for i := 0; i < 6; i++ { out[i] = (polymod >> (5*(5-i))) & 31 }
    return out
}
func Bech32Encode(hrp string, data []int, spec string) string {
    checksum := Bech32CreateChecksum(hrp, data, spec)
    var sb strings.Builder; sb.WriteString(hrp); sb.WriteByte('1')
    for _, value := range append(data, checksum...) { sb.WriteByte(BechCharset[value]) }
    return sb.String()
}
func ConvertBits(data []byte, fromBits, toBits int, pad bool) ([]int, bool) {
    acc, bits, maxValue := 0, 0, (1<<toBits)-1
    out := make([]int, 0, len(data))
    for _, value := range data {
        if int(value)>>fromBits != 0 { return nil, false }
        acc = (acc << fromBits) | int(value); bits += fromBits
        for bits >= toBits { bits -= toBits; out = append(out, (acc>>bits)&maxValue) }
    }
    if pad { if bits != 0 { out = append(out, (acc<<(toBits-bits))&maxValue) } } else {
        if bits >= fromBits { return nil, false }
        if ((acc << (toBits-bits)) & maxValue) != 0 { return nil, false }
    }
    return out, true
}
func SegwitAddr(hrp string, witnessVersion int, witnessProgram []byte) string {
    spec := "bech32"; if witnessVersion != 0 { spec = "bech32m" }
    data5, _ := ConvertBits(witnessProgram, 8, 5, true)
    return Bech32Encode(hrp, append([]int{witnessVersion}, data5...), spec)
}
