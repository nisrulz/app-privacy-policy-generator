package main

import "testing"

func TestChangedFileDetectsAddedModifiedAndDeletedFiles(t *testing.T) {
	base := map[string]fileState{"src/a.js": {modified: 1, size: 1}}
	tests := []struct {
		name  string
		after map[string]fileState
		want  string
	}{
		{name: "unchanged", after: map[string]fileState{"src/a.js": {modified: 1, size: 1}}, want: ""},
		{name: "added", after: map[string]fileState{"src/a.js": {modified: 1, size: 1}, "src/b.js": {modified: 1, size: 1}}, want: "src/b.js"},
		{name: "modified", after: map[string]fileState{"src/a.js": {modified: 2, size: 1}}, want: "src/a.js"},
		{name: "deleted", after: map[string]fileState{}, want: "src/a.js"},
	}
	for _, test := range tests {
		t.Run(test.name, func(t *testing.T) {
			if got := changedFile(base, test.after); got != test.want {
				t.Fatalf("changedFile() = %q, want %q", got, test.want)
			}
		})
	}
}
