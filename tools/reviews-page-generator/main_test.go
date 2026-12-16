package main

import (
	"bytes"
	"crypto/sha256"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"testing"
)

type roundTripFunc func(*http.Request) (*http.Response, error)

func (fn roundTripFunc) RoundTrip(request *http.Request) (*http.Response, error) {
	return fn(request)
}

func TestPrepareCommentsEscapesRawHTML(t *testing.T) {
	imageMap = map[string]string{}
	entries := prepareComments([]ghComment{{
		Body:      "Hello <script>alert(1)</script> <img src=x onerror=alert(1)>",
		CreatedAt: "2026-01-01T00:00:00Z",
	}})

	if strings.Contains(entries[0].Body, "<script") || strings.Contains(entries[0].Body, "onerror=") {
		t.Fatalf("unsafe HTML reached rendered review: %s", entries[0].Body)
	}
}

func TestCommentFragmentKeepsOnlyTheFragment(t *testing.T) {
	got := commentFragment("https://github.com/nisrulz/app-privacy-policy-generator/issues/65#issuecomment-42")
	if got != "#issuecomment-42" {
		t.Fatalf("unexpected fragment: %s", got)
	}

	raw := "https://github.com/nisrulz/app-privacy-policy-generator/issues/65"
	if got := commentFragment(raw); got != raw {
		t.Fatalf("expected unchanged URL, got %s", got)
	}
}

func TestPrepareCommentsMapsLegacyGitHubImages(t *testing.T) {
	imgsDir = t.TempDir()
	if err := os.WriteFile(filepath.Join(imgsDir, "123-abc.webp"), []byte("image"), 0644); err != nil {
		t.Fatal(err)
	}
	imageMap = map[string]string{}

	entries := prepareComments([]ghComment{{
		Body:      "![shot](https://user-images.githubusercontent.com/42/123-abc.png)",
		CreatedAt: "2026-01-01T00:00:00Z",
	}})

	if !strings.Contains(entries[0].Body, "./downloaded_images/123-abc.webp") {
		t.Fatalf("legacy image was not mapped to the local asset: %s", entries[0].Body)
	}
}

func TestPrepareCommentsRejectsTraversalLegacyImage(t *testing.T) {
	imgsDir = t.TempDir()
	imageMap = map[string]string{}

	entries := prepareComments([]ghComment{{
		Body:      "![shot](https://user-images.githubusercontent.com/42/..)",
		CreatedAt: "2026-01-01T00:00:00Z",
	}})

	if strings.Contains(entries[0].Body, "./downloaded_images/..") {
		t.Fatalf("legacy image escaped the asset directory: %s", entries[0].Body)
	}
}

func TestAllowedImageURL(t *testing.T) {
	allowed := "https://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86"
	if !isAllowedImageURL(allowed) {
		t.Fatalf("expected URL to be allowed: %s", allowed)
	}

	rejected := []string{
		"http://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86",
		"https://example.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86",
		"https://evil@github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86",
		"https://github.com/user-attachments/assets/../../etc/passwd",
		"https://github.com/user-attachments/assets/07fe6254?redirect=https://example.com",
	}
	for _, rawURL := range rejected {
		if isAllowedImageURL(rawURL) {
			t.Errorf("expected URL to be rejected: %s", rawURL)
		}
	}
}

func TestContentExt(t *testing.T) {
	cases := map[string]string{
		"image/png":                ".png",
		"image/jpeg":               ".jpg",
		"image/jpg":                ".jpg",
		"image/gif":                ".gif",
		"image/webp":               ".webp",
		"image/png; charset=utf-8": ".png",
	}
	for contentType, want := range cases {
		if got, ok := contentExt(contentType); !ok || got != want {
			t.Errorf("contentExt(%q) = %q, %v; want %q, true", contentType, got, ok, want)
		}
	}
	for _, contentType := range []string{"image/svg+xml", "text/html", ""} {
		if got, ok := contentExt(contentType); ok || got != "" {
			t.Errorf("contentExt(%q) = %q, %v; want \"\", false", contentType, got, ok)
		}
	}
}

func TestAllowedRedirectURL(t *testing.T) {
	allowed := []string{
		"https://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86",
		"https://raw.githubusercontent.com/owner/repo/main/image.png",
		"https://github-production-user-asset-6210df.s3.amazonaws.com/2096087/534386828-image.png",
	}
	for _, rawURL := range allowed {
		if !isAllowedRedirectURL(rawURL) {
			t.Errorf("expected redirect URL to be allowed: %s", rawURL)
		}
	}

	rejected := []string{
		"http://github.com/user-attachments/assets/07fe6254",
		"https://example.com/image.png",
		"https://evil@github.com/image.png",
		"https://github.com:8443/image.png",
		"https://github-production-user-asset-6210df.s3.amazonaws.com.evil.com/image.png",
	}
	for _, rawURL := range rejected {
		if isAllowedRedirectURL(rawURL) {
			t.Errorf("expected redirect URL to be rejected: %s", rawURL)
		}
	}
}

func TestHTTPClientRedirectPolicy(t *testing.T) {
	client := newHTTPClient()

	allowed, _ := http.NewRequest("GET", "https://github-production-user-asset-6210df.s3.amazonaws.com/2096087/image.png", nil)
	if err := client.CheckRedirect(allowed, nil); err != nil {
		t.Fatalf("expected allowed redirect, got %v", err)
	}

	disallowed, _ := http.NewRequest("GET", "https://example.com/image.png", nil)
	if err := client.CheckRedirect(disallowed, nil); err == nil {
		t.Fatal("expected redirect to a third-party host to be rejected")
	}

	loop, _ := http.NewRequest("GET", "https://github.com/image.png", nil)
	if err := client.CheckRedirect(loop, make([]*http.Request, 5)); err == nil || !strings.Contains(err.Error(), "too many") {
		t.Fatalf("expected redirect limit error, got %v", err)
	}
}

func TestDownloadImageRejectsRedirect(t *testing.T) {
	requests := 0
	client := &http.Client{
		Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
			requests++
			return &http.Response{
				StatusCode: http.StatusFound,
				Status:     "302 Found",
				Header:     http.Header{"Location": []string{"https://example.com/image.png"}},
				Body:       io.NopCloser(strings.NewReader("")),
			}, nil
		}),
		CheckRedirect: func(_ *http.Request, _ []*http.Request) error {
			return http.ErrUseLastResponse
		},
	}

	_, err := downloadImage(client, "https://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86", t.TempDir())
	if err == nil || requests != 1 {
		t.Fatalf("expected one refused redirect, requests=%d err=%v", requests, err)
	}
}

func TestDownloadImageRejectsUnsupportedContentType(t *testing.T) {
	client := &http.Client{Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
		return &http.Response{
			StatusCode: http.StatusOK,
			Status:     "200 OK",
			Header:     http.Header{"Content-Type": []string{"image/svg+xml"}},
			Body:       io.NopCloser(strings.NewReader("<svg></svg>")),
		}, nil
	})}

	_, err := downloadImage(client, "https://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86", t.TempDir())
	if err == nil || !strings.Contains(err.Error(), "content type") {
		t.Fatalf("expected content type error, got %v", err)
	}
}

func TestDownloadImageCapsResponseSize(t *testing.T) {
	client := &http.Client{Transport: roundTripFunc(func(_ *http.Request) (*http.Response, error) {
		return &http.Response{
			StatusCode: http.StatusOK,
			Status:     "200 OK",
			Header:     http.Header{"Content-Type": []string{"image/png"}},
			Body:       io.NopCloser(bytes.NewReader(make([]byte, maxImageSize+1))),
		}, nil
	})}

	_, err := downloadImage(client, "https://github.com/user-attachments/assets/07fe6254-dcc2-44b1-a6eb-3fe3c8a42a86", t.TempDir())
	if err == nil || !strings.Contains(err.Error(), "exceeds") {
		t.Fatalf("expected size limit error, got %v", err)
	}
}

func TestWriteChecksumMatchesData(t *testing.T) {
	path := filepath.Join(t.TempDir(), "reviews-data.json")
	data := []byte(`[{"author":"reviewer"}]`)
	if err := os.WriteFile(path, data, 0644); err != nil {
		t.Fatal(err)
	}

	if err := writeChecksum(path, data); err != nil {
		t.Fatalf("writeChecksum: %v", err)
	}

	checksum, err := os.ReadFile(path + ".sha256")
	if err != nil {
		t.Fatal(err)
	}
	sum := sha256.Sum256(data)
	want := fmt.Sprintf("%x", sum)
	if strings.TrimSpace(string(checksum)) != want {
		t.Fatalf("checksum = %q, want %q", strings.TrimSpace(string(checksum)), want)
	}
}
