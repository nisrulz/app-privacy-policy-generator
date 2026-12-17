---
name: add-localization
description: >
  Add or update a language translation in the privacy policy generator.
  Trigger when user says: "add {language} translation", "add locale",
  "translate to {language}", "add localization for {language}", or when
  a user wants to contribute a new language.
---

# Add Localization

## Quick Steps

### 1. Create locale JSON from English

```sh
cp src/locales/en.json src/locales/{code}.json
```

Use a locale file name that matches `^[a-z]{2}(?:-[A-Za-z]{2})?$` (e.g., `es`, `fr`, `de`, `ja`, `pt`, `pt-BR`). Invalid names fail the build.

### 2. Translate all string values

Edit the new JSON file. **Only translate values, never keys.**

✅ Correct:
```json
"wizard.step1.tagline": "Genera un documento personalizado..."
```

❌ Wrong — don't change keys:
```json
"wizard.step1.tagline_es": "Genera un documento personalizado..."
```

### 3. Preserve `{{ variable }}` placeholders and plain text

Keep placeholders like `{{ appName }}`, `{{ platformDesc }}`, `{{ deviceType }}` unchanged in the translated text. Use plain text only. The app renders all translated values with escaped Vue text interpolation.

### 4. Build

```sh
make build
```

The Go build tool detects every JSON file in `src/locales/` and generates the HTML and JavaScript for each locale.

Open `public/index.html` — the language switcher dropdown now includes the new language.

## Validation Checklist

- [ ] JSON file is valid (no trailing commas, no duplicate keys)
- [ ] All `{{ variable }}` placeholders preserved
- [ ] UI labels, placeholders, help text translated
- [ ] Legal templates translated (requires native-speaking legal review)
- [ ] FAQ and disclaimer content translated
- [ ] Platform vocabulary translated (device types, OS, browser strings)
- [ ] Language appears in the dropdown
- [ ] `make build` succeeds
- [ ] `make check` passes (Go vet, build, golden, and Playwright checks)

## Important Notes

- **Legal text needs professional review**: Have a native-speaking lawyer review legal template translations.
- **Translate third-party service names in `thirdpartyservices.yml`** with `name_{code}` fields when needed. Do not add service names to locale JSON files.
- **Meta tags** (`meta.*` keys) are updated dynamically via JS after page load.
