package main

import (
	"compress/gzip"
	"context"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/signal"
	"path/filepath"
	"strings"
	"syscall"
	"time"
)

const (
	appCSP     = "default-src 'self'; base-uri 'none'; script-src 'self' 'unsafe-eval'; script-src-attr 'none'; worker-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'self' https://app.flycricket.com; manifest-src 'self'"
	reviewsCSP = "default-src 'self'; base-uri 'none'; script-src 'self'; script-src-attr 'none'; worker-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; frame-src 'none'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; manifest-src 'self'"
)

var securityHeaders = map[string]string{
	"X-Content-Type-Options":            "nosniff",
	"X-Frame-Options":                   "DENY",
	"Referrer-Policy":                   "strict-origin-when-cross-origin",
	"Permissions-Policy":                "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
	"Strict-Transport-Security":         "max-age=31536000; includeSubDomains",
	"Cross-Origin-Opener-Policy":        "same-origin",
	"Cross-Origin-Resource-Policy":      "same-origin",
	"X-Permitted-Cross-Domain-Policies": "none",
}

var gzipSkipExtensions = map[string]bool{
	".avif":  true,
	".gif":   true,
	".gz":    true,
	".ico":   true,
	".jpeg":  true,
	".jpg":   true,
	".mp4":   true,
	".pdf":   true,
	".png":   true,
	".webp":  true,
	".woff":  true,
	".woff2": true,
	".zip":   true,
}

func shouldGzip(r *http.Request) bool {
	if !strings.Contains(r.Header.Get("Accept-Encoding"), "gzip") {
		return false
	}
	if r.Header.Get("Range") != "" {
		return false
	}
	return !gzipSkipExtensions[strings.ToLower(filepath.Ext(r.URL.Path))]
}

type gzipResponseWriter struct {
	io.Writer
	http.ResponseWriter
}

func (w gzipResponseWriter) Write(b []byte) (int, error) {
	return w.Writer.Write(b)
}

func gzipMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		w.Header().Add("Vary", "Accept-Encoding")
		if !shouldGzip(r) {
			next.ServeHTTP(w, r)
			return
		}

		gz, err := gzip.NewWriterLevel(w, gzip.BestSpeed)
		if err != nil {
			next.ServeHTTP(w, r)
			return
		}
		defer gz.Close()

		w.Header().Set("Content-Encoding", "gzip")
		w.Header().Del("Content-Length")

		next.ServeHTTP(gzipResponseWriter{Writer: gz, ResponseWriter: w}, r)
	})
}

func contentSecurityPolicyFor(path string) string {
	if path == "/reviews.html" {
		return reviewsCSP
	}
	return appCSP
}

func securityHeadersMiddleware(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		for name, value := range securityHeaders {
			w.Header().Set(name, value)
		}
		w.Header().Set("Content-Security-Policy", contentSecurityPolicyFor(r.URL.Path))
		next.ServeHTTP(w, r)
	})
}

func runServe(langs []string, clean bool, port string) {
	if err := runBuild(langs, clean); err != nil {
		os.Exit(1)
	}
	fmt.Printf(" 🌐  Serving public/ on http://127.0.0.1:%s\n", port)
	server := &http.Server{
		Addr:              "127.0.0.1:" + port,
		Handler:           securityHeadersMiddleware(gzipMiddleware(http.FileServer(http.Dir("public")))),
		ReadHeaderTimeout: 5 * time.Second,
		ReadTimeout:       15 * time.Second,
		WriteTimeout:      30 * time.Second,
		IdleTimeout:       60 * time.Second,
	}
	sigChan := make(chan os.Signal, 1)
	signal.Notify(sigChan, syscall.SIGINT, syscall.SIGTERM)
	go func() {
		<-sigChan
		fmt.Println("\n 🛑  Server stopped")
		server.Shutdown(context.Background())
	}()
	if err := server.ListenAndServe(); err != nil && err != http.ErrServerClosed {
		if isPortInUse(err) {
			fmt.Fprintln(os.Stderr, "")
			fmt.Fprintln(os.Stderr, " ------------------------------------------------")
			fmt.Fprintf(os.Stderr, " ❌  Port %s is already in use.\n\n", port)
			fmt.Fprintln(os.Stderr, " 👨🏻‍💻  Run with a different port: make serve PORT=\"8080\"")
			os.Exit(1)
		}
		fmt.Fprintf(os.Stderr, " ❌  %v\n", err)
		os.Exit(1)
	}
}

func isPortInUse(err error) bool {
	return strings.Contains(err.Error(), "address already in use")
}
