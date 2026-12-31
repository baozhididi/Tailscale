#!/bin/bash
# Fetch official Tailscale stable binaries for the x86 build baseline.
# Usage: bash fetch-deps.sh [version]   (default: 1.106.6)
set -euo pipefail
cd "$(dirname "$0")"
VER="${1:-1.106.6}"
URL="https://pkgs.tailscale.com/stable/tailscale_${VER}_amd64.tgz"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT
echo "Downloading ${URL} ..."
if command -v curl >/dev/null 2>&1; then
  curl -fsSL --connect-timeout 20 "$URL" -o "$TMP/tailscale.tgz"
else
  wget -q "$URL" -O "$TMP/tailscale.tgz"
fi
tar -xzf "$TMP/tailscale.tgz" -C "$TMP"
mkdir -p x86/app/bin
cp -f "$TMP/tailscale_${VER}_amd64/tailscale" x86/app/bin/tailscale
cp -f "$TMP/tailscale_${VER}_amd64/tailscaled" x86/app/bin/tailscaled
chmod 755 x86/app/bin/tailscale x86/app/bin/tailscaled
echo "Installed Tailscale core ${VER} into x86/app/bin/"
