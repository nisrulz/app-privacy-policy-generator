<div align="center">
  <img src="img/hero.jpg" alt="App Privacy Policy Generator">
</div>

<div align="center"><strong>
  <em>A free, open-source web app to generate privacy policies and terms & conditions for your Android, iOS, KaiOS, and Web apps.</em>
</strong><br>
<a href="https://app-privacy-policy-generator.nisrulz.com/">Web App</a> /
<a href="https://app-privacy-policy-generator.nisrulz.com/reviews.html" target="_blank" rel="noopener noreferrer">Reviews</a> /
<a href="https://ko-fi.com/A443EQ6" target="_blank" rel="noopener noreferrer">Buy me a Coffee</a>
</div>

<br>

<div align="center">
  <a href="https://mailchi.mp/kotlinweekly/kotlin-weekly-469#:~:text=app%2Dprivacy%2Dpolicy%2Dgenerator"><img src="https://img.shields.io/badge/Kotlin_Weekly-%23469-9d2beb?logo=kotlin&amp;logoColor=white" alt="Kotlin Weekly Newsletter Issue #469"></a><a href="https://github.com/nisrulz/app-privacy-policy-generator">
  <img src="https://img.shields.io/github/stars/nisrulz/app-privacy-policy-generator.svg?style=social&amp;label=Star" alt="GitHub stars">
</a> <a href="https://github.com/nisrulz/app-privacy-policy-generator/fork">
  <img src="https://img.shields.io/github/forks/nisrulz/app-privacy-policy-generator.svg?style=social&amp;label=Fork" alt="GitHub forks">
</a>

[![Deploy to Production](https://github.com/nisrulz/app-privacy-policy-generator/actions/workflows/firebase-hosting-merge.yml/badge.svg)](https://github.com/nisrulz/app-privacy-policy-generator/actions/workflows/firebase-hosting-merge.yml) [![Deploy to Firebase Hosting on PR](https://github.com/nisrulz/app-privacy-policy-generator/actions/workflows/firebase-hosting-pull-request.yml/badge.svg)](https://github.com/nisrulz/app-privacy-policy-generator/actions/workflows/firebase-hosting-pull-request.yml)

<img src="img/lighthouse.png" alt="Lighthouse Scores" width="480">

</div>

## What it does

Fill out the wizard, select the data your app collects, and generate a privacy policy or Terms & Conditions. Choose Simple, No Tracking, or GDPR. The text adapts to mobile, web, or combined platforms. You can also set the age of consent, AI disclosure, location tracking, and PII fields. Export the result as a preview, HTML, or Markdown file, then copy or download it. The app also works offline as a PWA.

## Screenshots

### Desktop

| Start | Step 2 | Last step | Reviews |
| ----- | ------ | --------- | ------- |
| <img src="img/screenshots/desktop/start.png" alt="Start page on desktop" width="200"> | <img src="img/screenshots/desktop/step-2.png" alt="Step 2 on desktop" width="200"> | <img src="img/screenshots/desktop/step-9.png" alt="Last step on desktop" width="200"> | <img src="img/screenshots/desktop/reviews.png" alt="Reviews page on desktop" width="200"> |

### Tablet landscape

| Start | Step 2 | Last step | Reviews |
| ----- | ------ | --------- | ------- |
| <img src="img/screenshots/tablet-landscape/start.png" alt="Start page on tablet landscape" width="180"> | <img src="img/screenshots/tablet-landscape/step-2.png" alt="Step 2 on tablet landscape" width="180"> | <img src="img/screenshots/tablet-landscape/step-9.png" alt="Last step on tablet landscape" width="180"> | <img src="img/screenshots/tablet-landscape/reviews.png" alt="Reviews page on tablet landscape" width="180"> |

### Mobile screen (gated)

| Start | Step 2 | Last step | Reviews |
| ----- | ------ | --------- | ------- |
| <img src="img/screenshots/mobile-screen/start.png" alt="Start page on mobile screen (gated)" width="110"> | <img src="img/screenshots/mobile-screen/step-2.png" alt="Step 2 on mobile screen (gated)" width="110"> | <img src="img/screenshots/mobile-screen/step-9.png" alt="Last step on mobile screen (gated)" width="110"> | <img src="img/screenshots/mobile-screen/reviews.png" alt="Reviews page on mobile screen (gated)" width="110"> |

## Quick Start

```sh
make format
make check
make serve
```

Requires [Go](https://go.dev/dl/) 1.27 or later.

## Docs

| Doc | What's in it |
| ----- | ------------- |
| [Development](docs/development.md) | Tech stack, build, serve locally, deploy |
| [Security](docs/security.md) | Input validation, exports, reviews sanitizer, YAML validation, CSP and hosting headers, caching |
| [Localization](docs/localization.md) | Add a new language translation |
| [Changelog](changelogs/) | Release notes for each version |
| [AGENTS.md](AGENTS.md) | AI agent conventions and project layout |

## Contributing

This project accepts **bug fixes only**. This policy helps keep maintenance sustainable and prevents burnout.

For feature proposals, open an issue first.

```sh
make format
make check        # Go checks and E2E tests (installs Node dependencies on demand)
make serve        # dev server on :8000
```

## Support

- [Report bugs](https://github.com/nisrulz/app-privacy-policy-generator/issues/new/choose)
- [Discussions](https://github.com/nisrulz/app-privacy-policy-generator/discussions)
- [Leave a review](https://github.com/nisrulz/app-privacy-policy-generator/issues/65)

## Sponsor

Servers and maintenance are not free. If this tool helped you out, consider [sponsoring on GitHub](https://github.com/sponsors/nisrulz), [buying me a coffee](https://ko-fi.com/nisrulz), sharing it, or [leaving a review](https://github.com/nisrulz/app-privacy-policy-generator/issues/65).

[![sponsoring monthly](img/sponsor_banner.png)](https://github.com/sponsors/nisrulz)

## Author

[Nishant Srivastava](https://github.com/nisrulz) and [contributors](https://github.com/nisrulz/app-privacy-policy-generator/graphs/contributors).

## License

[AGPLv3](LICENSE)
