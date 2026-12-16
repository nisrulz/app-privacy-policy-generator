package main

import (
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
)

func TestSecurityHeadersMiddleware(t *testing.T) {
	handler := securityHeadersMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	}))

	for _, path := range []string{"/", "/reviews.html"} {
		recorder := httptest.NewRecorder()
		handler.ServeHTTP(recorder, httptest.NewRequest("GET", path, nil))
		if got := recorder.Header().Get("X-Content-Type-Options"); got != "nosniff" {
			t.Fatalf("%s X-Content-Type-Options = %q, want nosniff", path, got)
		}
		if got := recorder.Header().Get("X-Frame-Options"); got != "DENY" {
			t.Fatalf("%s X-Frame-Options = %q, want DENY", path, got)
		}
		if got := recorder.Header().Get("Content-Security-Policy"); got == "" {
			t.Fatalf("%s is missing Content-Security-Policy", path)
		}
		if path == "/reviews.html" {
			if got := recorder.Header().Get("Content-Security-Policy"); strings.Contains(got, "unsafe-eval") {
				t.Fatalf("%s policy should not allow unsafe-eval: %q", path, got)
			}
		}
	}
}

func TestGzipMiddlewareSetsVary(t *testing.T) {
	handler := gzipMiddleware(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Write([]byte("ok"))
	}))

	request := httptest.NewRequest("GET", "/index.html", nil)
	recorder := httptest.NewRecorder()
	handler.ServeHTTP(recorder, request)

	if got := recorder.Header().Get("Vary"); got != "Accept-Encoding" {
		t.Fatalf("Vary = %q, want Accept-Encoding", got)
	}
}

func TestShouldGzip(t *testing.T) {
	cases := []struct {
		name    string
		path    string
		accept  string
		rangeHd string
		want    bool
	}{
		{name: "html", path: "/index.html", accept: "gzip", want: true},
		{name: "javascript", path: "/js/main.min.js", accept: "gzip", want: true},
		{name: "image", path: "/images/logo.webp", accept: "gzip", want: false},
		{name: "font", path: "/font.woff2", accept: "gzip", want: false},
		{name: "no gzip support", path: "/index.html", accept: "br", want: false},
		{name: "range request", path: "/index.html", accept: "gzip", rangeHd: "bytes=0-10", want: false},
	}

	for _, test := range cases {
		t.Run(test.name, func(t *testing.T) {
			request := httptest.NewRequest("GET", test.path, nil)
			request.Header.Set("Accept-Encoding", test.accept)
			if test.rangeHd != "" {
				request.Header.Set("Range", test.rangeHd)
			}
			if got := shouldGzip(request); got != test.want {
				t.Fatalf("shouldGzip() = %v, want %v", got, test.want)
			}
		})
	}
}
