# Deployment

```sh
make deploy VERSION="<version>"
make release VERSION="<version>"   # tag the latest commit and publish a GitHub release
```

CI runs via GitHub Actions (`.github/workflows/`). Production deploys on push to `master`. Preview deploys on PRs from the same repo. Only maintainers can deploy.

## Release flow

`make release` needs the GitHub CLI (`gh`) and a clean working tree. It does this:

1. Switches to the default branch, fetches, and pulls.
2. Picks the version from the newest changelog file that has no tag yet. Pass `VERSION` to override. It asks only when neither is available.
3. Reads release notes from `changelogs/<version>.md`.
4. If that file is missing, offers to generate it with the OpenCode CLI (`opencode run --auto`), then commits and pushes it.
5. Tags the latest commit.
6. Publishes the GitHub release with `--notes-file`.

Omit `VERSION` to be prompted. The changelog file must be committed before release. The script refuses a file that does not start with `# What's Changed`.

Changelog files follow `repo-rules/changelog-template.md`.

## Changelog rule

When asked for a changelog, always check commits from the last tag until HEAD:

```sh
git log --no-merges "$(git describe --tags --abbrev=0)..HEAD"
```

- Use every commit in that range. Never write notes from memory or from a subset of the range.
- Read the full commit body, not just the subject. Squashed PRs carry their complete change list in the body.
- Group the results with `repo-rules/changelog-template.md`.
