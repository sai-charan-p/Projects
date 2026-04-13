#!/bin/bash
# Tag a version and trigger prod deploy via GitHub Actions
set -e

VERSION=${1:-}
if [ -z "$VERSION" ]; then
  echo "Usage: ./tag-and-release.sh v1.2.3"
  exit 1
fi

echo "Tagging $VERSION..."
git tag "$VERSION"
git push origin "$VERSION"
echo "Tag pushed — GitHub Actions will build and deploy to prod automatically."
echo "Monitor at: https://github.com/YOUR_ORG/drivo/actions"
