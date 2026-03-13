package api

import (
	"encoding/json"
	"net/http"
	"strings"
)

type Handler struct {
	Service *Service
}

func NewHandler(service *Service) *Handler {
	return &Handler{Service: service}
}

func writeJSON(w http.ResponseWriter, code int, payload any) {
	w.Header().Set("Content-Type", "application/json; charset=utf-8")
	w.WriteHeader(code)
	_ = json.NewEncoder(w).Encode(payload)
}

func (h *Handler) Health(w http.ResponseWriter, r *http.Request) {
	writeJSON(w, http.StatusOK, HealthResponse{OK: true})
}

func (h *Handler) Files(w http.ResponseWriter, r *http.Request) {
	files, err := h.Service.ListReports()
	if err != nil {
		writeJSON(w, http.StatusInternalServerError, ErrorResponse{
			OK:    false,
			Error: err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, FilesResponse{
		OK:    true,
		Files: files,
	})
}

func (h *Handler) Report(w http.ResponseWriter, r *http.Request) {
	stem := strings.TrimPrefix(r.URL.Path, "/api/report/")
	report, err := h.Service.ReadReport(stem)
	if err != nil {
		writeJSON(w, http.StatusNotFound, ErrorResponse{
			OK:    false,
			Error: err.Error(),
		})
		return
	}

	writeJSON(w, http.StatusOK, report)
}