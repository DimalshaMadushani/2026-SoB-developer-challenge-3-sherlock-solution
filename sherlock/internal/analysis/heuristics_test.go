package analysis

import "testing"

func TestClassifyTransaction(t *testing.T) {

	tests := []struct {
		name string
		h    map[string]any
		want string
	}{
		{
			"coinjoin",
			map[string]any{
				"coinjoin": map[string]any{"detected": true},
			},
			"coinjoin",
		},
		{
			"consolidation",
			map[string]any{
				"coinjoin":      map[string]any{"detected": false},
				"consolidation": map[string]any{"detected": true},
			},
			"consolidation",
		},
		{
			"self_transfer",
			map[string]any{
				"self_transfer": map[string]any{"detected": true},
			},
			"self_transfer",
		},
		{
			"batch_payment",
			map[string]any{
				"change_detection": map[string]any{
					"detected":     true,
					"output_count": 3,
				},
				"cioh": map[string]any{
					"detected": true,
				},
			},
			"batch_payment",
		},
		{
			"simple_payment",
			map[string]any{
				"change_detection": map[string]any{
					"detected":     true,
					"output_count": 2,
				},
				"cioh": map[string]any{
					"detected": true,
				},
			},
			"simple_payment",
		},
		{
			"unknown",
			map[string]any{},
			"unknown",
		},
	}

	for _, tt := range tests {

		t.Run(tt.name, func(t *testing.T) {

			got := ClassifyTransaction(tt.h)

			if got != tt.want {
				t.Fatalf("expected %s got %s", tt.want, got)
			}
		})
	}
}

func TestClassifyOpReturnProtocol(t *testing.T) {

	tests := []struct {
		name string
		data []byte
	}{
		{"omni", []byte("omni")},
		{"ots", []byte("OTS")},
		{"unknown", []byte("random")},
	}

	for _, tt := range tests {

		t.Run(tt.name, func(t *testing.T) {

			got := ClassifyOpReturnProtocol(tt.data)

			if got == "" {
				t.Fatalf("expected protocol classification")
			}
		})
	}
}