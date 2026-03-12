package util

import (
    "encoding/json"
    "io"
    "os"
)

type ErrObj struct { Code string `json:"code"`; Message string `json:"message"` }
type StdError struct { OK bool `json:"ok"`; Error ErrObj `json:"error"` }

func JSONError(code, msg string) []byte {
    b, _ := json.Marshal(StdError{OK:false, Error: ErrObj{Code:code, Message:msg}})
    return b
}

func EnsureOutDir() error { return os.MkdirAll("out", 0o755) }

func ReadAll(path string) ([]byte, error) {
    f, err := os.Open(path)
    if err != nil { return nil, err }
    defer f.Close()
    return io.ReadAll(f)
}

func ReadText(path string) (string, error) {
    b, err := ReadAll(path)
    if err != nil { return "", err }
    return string(b), nil
}
func MustFile(path string) error {
    st, err := os.Stat(path)
    if err != nil { return err }
    if st.IsDir() { return os.ErrInvalid }
    return nil
}
