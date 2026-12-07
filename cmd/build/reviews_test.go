package main

import (
	"crypto/sha256"
	"fmt"
	"os"
	"path/filepath"
	"testing"
)

func writeReviewsFixture(t *testing.T, data string, checksum string) {
	t.Helper()
	if err := os.MkdirAll(filepath.Join("public"), 0755); err != nil {
		t.Fatal(err)
	}
	if err := os.WriteFile(reviewsDataPath, []byte(data), 0644); err != nil {
		t.Fatal(err)
	}
	if checksum != "" {
		if err := os.WriteFile(reviewsDataPath+".sha256", []byte(checksum), 0644); err != nil {
			t.Fatal(err)
		}
	}
}

func TestVerifyReviewsDataAcceptsMatchingChecksum(t *testing.T) {
	t.Chdir(t.TempDir())

	data := `[{"author":"reviewer","body":"<p>Helpful</p>"}]`
	sum := sha256.Sum256([]byte(data))
	writeReviewsFixture(t, data, fmt.Sprintf("%x\n", sum))

	if err := verifyReviewsData(); err != nil {
		t.Fatalf("verifyReviewsData() = %v, want nil", err)
	}
}

func TestVerifyReviewsDataRejectsTamperedData(t *testing.T) {
	t.Chdir(t.TempDir())

	sum := sha256.Sum256([]byte(`[{"author":"reviewer"}]`))
	writeReviewsFixture(t, `[{"author":"tampered"}]`, fmt.Sprintf("%x\n", sum))

	if err := verifyReviewsData(); err == nil {
		t.Fatal("verifyReviewsData() should fail on tampered data")
	}
}

func TestVerifyReviewsDataRejectsMissingChecksum(t *testing.T) {
	t.Chdir(t.TempDir())

	writeReviewsFixture(t, `[{"author":"reviewer"}]`, "")

	if err := verifyReviewsData(); err == nil {
		t.Fatal("verifyReviewsData() should fail when the checksum is missing")
	}
}
