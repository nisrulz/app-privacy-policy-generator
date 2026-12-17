package main

import "testing"

func TestValidateThirdPartyService(t *testing.T) {
	valid := ThirdPartyService{
		Name: "Example",
		Logo: "/images/third_party_logos/example.png",
		Link: map[string]string{
			"privacy": "https://example.com/privacy",
			"terms":   "https://example.com/terms",
		},
	}
	if err := validateThirdPartyService(valid); err != nil {
		t.Fatalf("valid service rejected: %v", err)
	}

	cases := []struct {
		name    string
		service ThirdPartyService
	}{
		{
			name:    "missing name",
			service: ThirdPartyService{Logo: valid.Logo},
		},
		{
			name:    "logo outside allowed directory",
			service: ThirdPartyService{Name: "Example", Logo: "/images/other/logo.png"},
		},
		{
			name:    "logo path traversal",
			service: ThirdPartyService{Name: "Example", Logo: "/images/third_party_logos/../secret.png"},
		},
		{
			name:    "non-https link",
			service: ThirdPartyService{Name: "Example", Logo: valid.Logo, Link: map[string]string{"privacy": "http://example.com/privacy"}},
		},
		{
			name:    "javascript link",
			service: ThirdPartyService{Name: "Example", Logo: valid.Logo, Link: map[string]string{"terms": "javascript:alert(1)"}},
		},
		{
			name:    "unknown link type",
			service: ThirdPartyService{Name: "Example", Logo: valid.Logo, Link: map[string]string{"support": "https://example.com"}},
		},
	}
	for _, testCase := range cases {
		t.Run(testCase.name, func(t *testing.T) {
			if err := validateThirdPartyService(testCase.service); err == nil {
				t.Fatal("invalid service should fail validation")
			}
		})
	}
}
