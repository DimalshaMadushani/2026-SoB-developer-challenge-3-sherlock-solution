package main

import (
	"log"
	"net/http"
	"os"

	"sherlock/sherlock/internal/web/server"
)

func main() {
	port := os.Getenv("PORT")
	if port == "" {
		port = "3000"
	}

	handler := server.NewRouter(server.Config{
		OutDir:     "out",
		WebDistDir: "web/ui/dist",
	})

	addr := "127.0.0.1:" + port
	log.Fatal(http.ListenAndServe(addr, handler))
}