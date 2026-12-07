# Deployment

```sh
make deploy VERSION="<version>"
make release VERSION="<version>"   # tag the latest commit and publish a GitHub release
```

CI runs via GitHub Actions (`.github/workflows/`). Production deploys on push to `master`. Preview deploys on PRs from the same repo. Only maintainers can deploy.

## Release flow

`make release` needs the GitHub CLI (`gh`) and a clean working tree. It does this:

1. Switches to the default branch, fetches, and pulls.
2. Reads release notes from `changelogs/<version>.md`.
3. If that file is missing, offers to generate it with the OpenCode CLI (`opencode run --auto`), then commits and pushes it.
4. Tags the latest commit.
5. Publishes the GitHub release with `--notes-file`.

Omit `VERSION` to be prompted. The changelog file must be committed before release. The script refuses a file that does not start with `# What's Changed`.

Changelog files follow `repo-rules/changelog-template.md`.
