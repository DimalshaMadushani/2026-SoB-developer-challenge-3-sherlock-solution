package analysis

import (
	"os"
	"path/filepath"
	"reflect"
	"testing"
)

func TestFileStem(t *testing.T) {

	tests := []struct {
		input string
		want  string
	}{
		{"blk00001.dat", "blk00001"},
		{"example.txt", "example"},
		{"/tmp/block.dat", "block"},
	}

	for _, tt := range tests {
		got := fileStem(tt.input)

		if got != tt.want {
			t.Fatalf("expected %s got %s", tt.want, got)
		}
	}
}

func TestMustFile(t *testing.T) {

	tmp := filepath.Join(os.TempDir(), "testfile.txt")

	err := os.WriteFile(tmp, []byte("data"), 0644)
	if err != nil {
		t.Fatal(err)
	}

	if err := mustFile(tmp); err != nil {
		t.Fatalf("unexpected error %v", err)
	}

	if err := mustFile(os.TempDir()); err == nil {
		t.Fatalf("expected error for directory")
	}
}

func TestNormalizeStringSet(t *testing.T) {

	input := []string{"a", "b", "a", "", "c"}

	got := normalizeStringSet(input)

	want := []string{"a", "b", "c"}

	if !reflect.DeepEqual(got, want) {
		t.Fatalf("expected %v got %v", want, got)
	}
}

func TestFindAddressIntersections(t *testing.T) {

	left := []string{"A", "B", "C"}
	right := []string{"C", "D", "A"}

	got := findAddressIntersections(left, right)

	want := []string{"A", "C"}

	if !reflect.DeepEqual(got, want) {
		t.Fatalf("expected %v got %v", want, got)
	}
}