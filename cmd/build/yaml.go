package main

import (
	"encoding/json"
	"fmt"
	"image"
	_ "image/png"
	"net/url"
	"os"
	"path/filepath"
	"strings"

	"gopkg.in/yaml.v3"
)

type ThirdPartyService struct {
	Name     string            `yaml:"name" json:"name"`
	Enabled  bool              `yaml:"enabled" json:"enabled"`
	Logo     string            `yaml:"logo" json:"logo"`
	LogoTone string            `yaml:"-" json:"logoTone,omitempty"`
	Link     map[string]string `yaml:"link" json:"link,omitempty"`
}

func buildThirdPartyJS() error {
	if err := ensureDir("public/tmp"); err != nil {
		return fmt.Errorf("create tmp dir: %w", err)
	}

	services, err := loadThirdPartyServices()
	if err != nil {
		return err
	}

	jsonData, err := json.Marshal(services)
	if err != nil {
		return fmt.Errorf("marshal json: %w", err)
	}

	js := fmt.Sprintf("var thirdPartyServicesJsonArray = %s", jsonData)
	if err := os.WriteFile("public/tmp/thirdpartyservices.js", []byte(js), 0644); err != nil {
		return fmt.Errorf("write js: %w", err)
	}

	return nil
}

func loadThirdPartyServices() ([]ThirdPartyService, error) {
	data, err := os.ReadFile("src/includes/yaml/thirdpartyservices.yml")
	if err != nil {
		return nil, fmt.Errorf("read thirdpartyservices.yml: %w", err)
	}

	var services []ThirdPartyService
	if err := yaml.Unmarshal(data, &services); err != nil {
		return nil, fmt.Errorf("parse thirdpartyservices.yml: %w", err)
	}

	for _, service := range services {
		if err := validateThirdPartyService(service); err != nil {
			return nil, fmt.Errorf("invalid service %q: %w", service.Name, err)
		}
	}

	tones := make(map[string]string)
	for i := range services {
		tone, ok := tones[services[i].Logo]
		if !ok {
			tone = computeLogoTone(services[i].Logo)
			tones[services[i].Logo] = tone
		}
		services[i].LogoTone = tone
	}

	return services, nil
}

func validateThirdPartyService(service ThirdPartyService) error {
	if strings.TrimSpace(service.Name) == "" {
		return fmt.Errorf("name is required")
	}
	if !strings.HasPrefix(service.Logo, "/images/third_party_logos/") || strings.Contains(service.Logo, "..") {
		return fmt.Errorf("logo path is not allowed")
	}
	for key, rawURL := range service.Link {
		if key != "privacy" && key != "terms" {
			return fmt.Errorf("unknown link type %q", key)
		}
		parsed, err := url.Parse(rawURL)
		if err != nil || parsed.Scheme != "https" || parsed.Host == "" || parsed.User != nil {
			return fmt.Errorf("%s link must be an https URL", key)
		}
	}
	return nil
}

func computeLogoTone(logoPath string) string {
	file, err := os.Open(filepath.Join("public", strings.TrimPrefix(logoPath, "/")))
	if err != nil {
		return "color"
	}
	defer file.Close()

	img, _, err := image.Decode(file)
	if err != nil {
		return "color"
	}

	bounds := img.Bounds()
	var sum, weight float64
	for y := bounds.Min.Y; y < bounds.Max.Y; y++ {
		for x := bounds.Min.X; x < bounds.Max.X; x++ {
			r, g, b, a := img.At(x, y).RGBA()
			alpha := float64(a) / 65535
			if alpha < 0.1 {
				continue
			}
			scale := 255 / float64(a)
			luminance := 0.2126*float64(r)*scale + 0.7152*float64(g)*scale + 0.0722*float64(b)*scale
			sum += luminance * alpha
			weight += alpha
		}
	}

	if weight == 0 {
		return "color"
	}

	mean := sum / weight
	switch {
	case mean >= 216:
		return "light"
	case mean <= 90:
		return "dark"
	default:
		return "color"
	}
}
