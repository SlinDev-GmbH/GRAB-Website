#!/usr/bin/env bash

set -euo pipefail

# workspace packages get bumped alongside the root
packages=(
	website
	packages/level-format
	packages/level-loader
)

# disable dirty tree check
restore_git_checks() {
	pnpm config set git-checks true
}
trap restore_git_checks EXIT
pnpm config set git-checks false

# update versions with pnpm
pnpm version "$1" --no-git-tag-version
for pkg in "${packages[@]}"; do
	(cd "$pkg" && pnpm version "$1" --no-git-tag-version)
done

new_version=$(node -p "require('./package.json').version")

# add modified files and commit
git add \
	pnpm-lock.yaml \
	package.json \
	"${packages[@]/%//package.json}"

git commit -m "chore: bump version to ${new_version}"
