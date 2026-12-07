package main

import "testing"

func TestReplaceVersionUpdatesAndReusesCacheBust(t *testing.T) {
	versioned := "main.min.js?v=1234abcd"
	for _, input := range []string{
		`<script src="/js/main.min.js"></script>`,
		`<script src="/js/main.min.js?v=deadbeef"></script>`,
		`<script src="/js/main.min.js?v=1234abcd"></script>`,
	} {
		got := replaceVersion(input, "main.min.js", versioned)
		want := `<script src="/js/main.min.js?v=1234abcd"></script>`
		if got != want {
			t.Fatalf("replaceVersion() = %q, want %q", got, want)
		}
	}
}
