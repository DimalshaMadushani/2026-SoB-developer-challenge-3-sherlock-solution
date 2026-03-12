package main

import (
    "os"
    "sherlock/sherlock/internal/cli"
    "sherlock/sherlock/internal/util"
)

func main() {
    out, code, err := cli.Run(os.Args[1:])
    if err != nil { _, _ = os.Stdout.Write(util.JSONError("INVALID_ARGS", err.Error())); os.Exit(1) }
    if code != 0 { _, _ = os.Stdout.Write(out); os.Exit(1) }
}
