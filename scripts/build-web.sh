#!/usr/bin/env sh
# Builds the home-screen web app for GitHub Pages at /<REPO>.
# Needs EXPO_PUBLIC_SUPABASE_URL and EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env or the environment.
set -e
REPO="${REPO:-RKPL}"
rm -rf dist-web
EXPO_BASE_URL="/$REPO" npx expo export --platform web --output-dir dist-web
python3 scripts/pwa.py dist-web "/$REPO"
