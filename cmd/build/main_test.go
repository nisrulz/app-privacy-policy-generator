package main

import (
	"errors"
	"testing"
)

func TestRunStepReturnsError(t *testing.T) {
	want := errors.New("build failed")
	if err := runStep("failing step", func() error { return want }); !errors.Is(err, want) {
		t.Fatalf("runStep() = %v, want %v", err, want)
	}
}

func TestRunStepReturnsNilOnSuccess(t *testing.T) {
	if err := runStep("passing step", func() error { return nil }); err != nil {
		t.Fatalf("runStep() = %v, want nil", err)
	}
}
