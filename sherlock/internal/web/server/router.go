package server

import (
	"net/http"

	"sherlock/sherlock/internal/web/api"
)

type Config struct {
	OutDir     string
	WebDistDir string
}

func NewRouter(cfg Config) http.Handler {
	service := api.NewService(cfg.OutDir)
	handler := api.NewHandler(service)

	mux := http.NewServeMux()

	mux.HandleFunc("/api/health", handler.Health)
	mux.HandleFunc("/api/files", handler.Files)
	mux.HandleFunc("/api/report/", handler.Report)

	mux.Handle("/", StaticHandler(cfg.WebDistDir))
	return mux
}