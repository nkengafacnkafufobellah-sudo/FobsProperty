#!/usr/bin/env bash
# ============================================================================
# EstatePulse — scaffold the native Android & iOS projects with Capacitor.
#
# Usage:
#   1. Deploy the web app (Vercel / Docker) and note its URL.
#   2. Run:   CAPACITOR_SERVER_URL=https://your-app.example.com bash scripts/cap-setup.sh
#
# This generates `android/` and `ios/` and syncs the app shell into them.
# It does NOT require the Android SDK or Xcode — those are only needed to
# compile the final APK / .ipa on a machine with the toolchains installed.
# ============================================================================
set -euo pipefail

if [ -z "${CAPACITOR_SERVER_URL:-}" ]; then
  echo "⚠️  CAPACITOR_SERVER_URL is not set."
  echo "   Set it to your deployed web app URL, e.g.:"
  echo "   CAPACITOR_SERVER_URL=https://estatepulse.vercel.app bash scripts/cap-setup.sh"
fi

echo "📱 Adding Android platform..."
npx cap add android

echo "🍎 Adding iOS platform..."
npx cap add ios

echo "🔄 Syncing assets into native projects..."
npx cap sync

echo ""
echo "✅ Native projects scaffolded:"
echo "   android/  → build APK:  cd android && ./gradlew assembleDebug"
echo "   ios/      → open Xcode: npx cap open ios"
