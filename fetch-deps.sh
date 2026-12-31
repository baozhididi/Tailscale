#!/bin/bash
# Fetch official Tailscale stable binaries for the x86 and arm build baselines.
# Usage: bash fetch-deps.sh [version]   (default: 1.106.6)
set -euo pipefail
cd "$(dirname "$0")"
VER="${1:-1.106.6}"
fetch_arch() {
  local pkg="$1" dest="$2"
  local url="https://pkgs.tailscale.com/stable/tailscale_${VER}_${pkg}.tgz"
  local tmp
  tmp="$(mktemp -d)"
  echo "Downloading ${url} ..."
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL --connect-timeout 20 "$url" -o "$tmp/tailscale.tgz"
  else
    wget -q "$url" -O "$tmp/tailscale.tgz"
  fi
  tar -xzf "$tmp/tailscale.tgz" -C "$tmp"
  mkdir -p "${dest}/app/bin"
  cp -f "$tmp/tailscale_${VER}_${pkg}/tailscale" "${dest}/app/bin/tailscale"
  cp -f "$tmp/tailscale_${VER}_${pkg}/tailscaled" "${dest}/app/bin/tailscaled"
  chmod 755 "${dest}/app/bin/tailscale" "${dest}/app/bin/tailscaled"
  rm -rf "$tmp"
  echo "Installed Tailscale core ${VER} (${pkg}) into ${dest}/app/bin/"
}
fetch_arch amd64 x86
fetch_arch arm64 arm
