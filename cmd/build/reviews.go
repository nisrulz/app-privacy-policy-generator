package main

import (
	"crypto/sha256"
	"fmt"
	"os"
	"strings"
)

const reviewsDataPath = "public/reviews-data.json"

func verifyReviewsData() error {
	data, err := os.ReadFile(reviewsDataPath)
	if err != nil {
		return fmt.Errorf("read %s: %w", reviewsDataPath, err)
	}

	checksum, err := os.ReadFile(reviewsDataPath + ".sha256")
	if err != nil {
		return fmt.Errorf("read %s.sha256: %w", reviewsDataPath, err)
	}

	sum := sha256.Sum256(data)
	got := fmt.Sprintf("%x", sum)
	want := strings.TrimSpace(string(checksum))
	if !strings.EqualFold(got, want) {
		return fmt.Errorf("reviews data checksum mismatch: got %s, want %s. Run make reviews to regenerate", got, want)
	}
	return nil
}
