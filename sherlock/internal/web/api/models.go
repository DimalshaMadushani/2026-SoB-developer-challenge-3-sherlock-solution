package api

type FileItem struct {
	Name string `json:"name"`
	Stem string `json:"stem"`
}

type FilesResponse struct {
	OK    bool       `json:"ok"`
	Files []FileItem `json:"files"`
}

type HealthResponse struct {
	OK bool `json:"ok"`
}

type ErrorResponse struct {
	OK    bool   `json:"ok"`
	Error string `json:"error"`
}