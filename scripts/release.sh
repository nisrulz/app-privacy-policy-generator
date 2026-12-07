#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.." || exit 1

if ! command -v gh >/dev/null 2>&1; then
  echo "✗ GitHub CLI (gh) is required."
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "✗ Commit or stash local changes first."
  exit 1
fi

default_branch="$(git symbolic-ref --short refs/remotes/origin/HEAD 2>/dev/null | sed 's|^origin/||')"
default_branch="${default_branch:-master}"

echo "→ Fetching $default_branch..."
git fetch origin --tags --prune

current_branch="$(git branch --show-current)"
if [ "$current_branch" != "$default_branch" ]; then
  echo "→ Switching to $default_branch..."
  git checkout "$default_branch"
fi

echo "→ Pulling $default_branch..."
git pull --ff-only origin "$default_branch"

last_tag="$(git describe --tags --abbrev=0 2>/dev/null || true)"

latest_changelog=""
if [ -d changelogs ]; then
  latest_changelog="$(find changelogs -maxdepth 1 -name '*.md' -exec basename {} .md \; | sort -V | tail -1)"
fi

version="${1:-}"
if [ -z "$version" ] && [ -n "$latest_changelog" ] && [ "$latest_changelog" != "$last_tag" ] &&
  [ "$(printf '%s\n%s\n' "$last_tag" "$latest_changelog" | sort -V | tail -1)" = "$latest_changelog" ]; then
  version="$latest_changelog"
  echo "→ Found changelog for $version."
fi

if [ -z "$version" ]; then
  if [ -n "$last_tag" ]; then
    read -r -p "❓  Release version (last tag $last_tag)?   " version
  else
    read -r -p "❓  Release version?   " version
  fi
fi

if [ -z "$version" ]; then
  echo "✗ Version is required."
  exit 1
fi

if git rev-parse -q --verify "refs/tags/$version" >/dev/null; then
  echo "✗ Tag $version already exists."
  exit 1
fi

if [ -n "$(git ls-remote --tags origin "refs/tags/$version")" ]; then
  echo "✗ Tag $version already exists on origin."
  exit 1
fi

changelog="changelogs/$version.md"
generated="false"

if [ ! -s "$changelog" ]; then
  if [ -e "$changelog" ]; then
    echo "✗ $changelog is empty."
    exit 1
  fi

  echo "→ No changelog at $changelog."

  answer=""
  if [ -t 0 ]; then
    read -r -p "❓  Generate it with OpenCode? [y/N]   " answer
  fi

  case "$answer" in
    y|Y|yes|YES) ;;
    *)
      echo "✗ Add $changelog, commit it, and run make release again."
      exit 1
      ;;
  esac

  if ! command -v opencode >/dev/null 2>&1; then
    echo "✗ OpenCode CLI (opencode) is required to generate the changelog."
    exit 1
  fi

  if [ -n "$last_tag" ]; then
    range="$last_tag..HEAD"
    range_desc="commits after tag $last_tag"
  else
    range="HEAD"
    range_desc="all commits"
  fi

  repo_url="$(git remote get-url origin | sed -E 's#^git@([^:]+):#https://\1/#; s#\.git$##')"
  if [ -n "$last_tag" ]; then
    compare_url="$repo_url/compare/$last_tag...$version"
  else
    compare_url="$repo_url/releases/tag/$version"
  fi

  template_file="repo-rules/changelog-template.md"
  if [ ! -s "$template_file" ]; then
    echo "✗ $template_file is missing or empty."
    exit 1
  fi

  mkdir -p changelogs
  echo "→ Generating $changelog with OpenCode..."
  opencode run --auto --archived --file "$template_file" --title "Changelog $version" "
Write the release notes for version $version to $changelog.

Use only the $range_desc. Run:
  git log --no-merges --pretty=format:'- %s (%h)' $range

Follow the attached template in $template_file exactly.
- Omit a section when it has no entries.
- Keep the section order.
- Read every commit body in the range, not just subjects. Squashed PRs carry the full change list in the body.
- Write short, user-facing bullets.
- Merge related commits into one bullet.
- Do not include commit hashes or PR numbers.
- Replace the Full Changelog line with: $compare_url
- Do not invent changes. Do not edit any other file.
"
  generated="true"
fi

if [ ! -s "$changelog" ]; then
  echo "✗ $changelog is missing or empty."
  exit 1
fi

if [ "$(head -n 1 "$changelog")" != "# What's Changed" ]; then
  echo "✗ $changelog must start with \"# What's Changed\"."
  exit 1
fi

if [ "$generated" = "true" ]; then
  echo "→ Committing $changelog..."
  git add "$changelog"
  git commit -m "chore(release): add changelog for $version"
  git push origin "$default_branch"
fi

echo "→ Tagging latest commit as $version..."
git tag -a "$version" -m "$version"
git push origin "$version"

echo "→ Creating GitHub release..."
gh release create "$version" --title "$version" --notes-file "$changelog"

echo "✓ Released $version"
