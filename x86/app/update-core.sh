#!/bin/bash
# Update the bundled Tailscale core (tailscale + tailscaled) from the official stable channel.
# Usage: update-core.sh [version] [--check] [--no-restart]
HERE="$(cd "$(dirname "$0")" && pwd)"
exec /usr/bin/python3 "${HERE}/update_core.py" "$@"
