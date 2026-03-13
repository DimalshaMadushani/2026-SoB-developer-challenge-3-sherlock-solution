package api

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sort"
	"strings"
)

type Service struct {
	OutDir string
}

func NewService(outDir string) *Service {
	return &Service{OutDir: outDir}
}

func (s *Service) ListReports() ([]FileItem, error) {
	entries, err := os.ReadDir(s.OutDir)
	if err != nil {
		return nil, err
	}

	var files []FileItem
	for _, entry := range entries {
		if entry.IsDir() {
			continue
		}
		name := entry.Name()
		if filepath.Ext(name) != ".json" {
			continue
		}
		stem := strings.TrimSuffix(name, ".json")
		files = append(files, FileItem{
			Name: name,
			Stem: stem,
		})
	}

	sort.Slice(files, func(i, j int) bool {
		return files[i].Name < files[j].Name
	})

	return files, nil
}

func (s *Service) ReadReport(stem string) (map[string]any, error) {
	if stem == "" || strings.Contains(stem, "/") || strings.Contains(stem, "\\") {
		return nil, errors.New("invalid report name")
	}

	path := filepath.Join(s.OutDir, stem+".json")
	data, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}

	var payload map[string]any
	if err := json.Unmarshal(data, &payload); err != nil {
		return nil, err
	}

	return payload, nil
}