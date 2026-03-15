package util

import (
	"encoding/json"
	"os"
	"path/filepath"
	"testing"
)

func TestJSONError(t *testing.T) {
	got := JSONError("TEST_CODE", "something went wrong")

	var parsed StdError
	if err := json.Unmarshal(got, &parsed); err != nil {
		t.Fatalf("unexpected unmarshal error: %v", err)
	}

	if parsed.OK != false {
		t.Fatalf("expected OK=false")
	}
	if parsed.Error.Code != "TEST_CODE" {
		t.Fatalf("expected code TEST_CODE, got %s", parsed.Error.Code)
	}
	if parsed.Error.Message != "something went wrong" {
		t.Fatalf("expected message mismatch")
	}
}

func TestEnsureOutDir(t *testing.T) {
	orig, err := os.Getwd()
	if err != nil {
		t.Fatal(err)
	}

	tmp := t.TempDir()
	if err := os.Chdir(tmp); err != nil {
		t.Fatal(err)
	}
	defer os.Chdir(orig)

	if err := EnsureOutDir(); err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	info, err := os.Stat("out")
	if err != nil {
		t.Fatalf("expected out directory to exist: %v", err)
	}
	if !info.IsDir() {
		t.Fatalf("expected out to be a directory")
	}
}

func TestReadAllAndReadText(t *testing.T) {
	tmp := t.TempDir()
	path := filepath.Join(tmp, "sample.txt")

	err := os.WriteFile(path, []byte("hello"), 0644)
	if err != nil {
		t.Fatal(err)
	}

	b, err := ReadAll(path)
	if err != nil {
		t.Fatalf("unexpected ReadAll error: %v", err)
	}
	if string(b) != "hello" {
		t.Fatalf("expected hello, got %s", string(b))
	}

	s, err := ReadText(path)
	if err != nil {
		t.Fatalf("unexpected ReadText error: %v", err)
	}
	if s != "hello" {
		t.Fatalf("expected hello, got %s", s)
	}
}

func TestMustFile(t *testing.T) {
	tmp := t.TempDir()
	path := filepath.Join(tmp, "sample.txt")

	err := os.WriteFile(path, []byte("hello"), 0644)
	if err != nil {
		t.Fatal(err)
	}

	if err := MustFile(path); err != nil {
		t.Fatalf("unexpected error for file: %v", err)
	}

	if err := MustFile(tmp); err == nil {
		t.Fatalf("expected error for directory")
	}
}