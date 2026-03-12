package encoding

import "math/big"

func B58Encode(b []byte) string {
    const alphabet = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz"
    n := new(big.Int).SetBytes(b)
    zero := big.NewInt(0)
    base := big.NewInt(58)
    var out []byte
    for n.Cmp(zero) > 0 {
        q := new(big.Int); r := new(big.Int)
        q.QuoRem(n, base, r)
        out = append(out, alphabet[r.Int64()])
        n = q
    }
    pad := 0
    for _, v := range b { if v != 0 { break }; pad++ }
    for i:=0;i<pad;i++ { out = append(out, '1') }
    for i,j:=0,len(out)-1;i<j;i,j=i+1,j-1 { out[i],out[j]=out[j],out[i] }
    return string(out)
}
func Base58Check(prefix byte, payload []byte) string {
    data := append([]byte{prefix}, payload...)
    checksum := Hash256(data)[:4]
    return B58Encode(append(data, checksum...))
}
