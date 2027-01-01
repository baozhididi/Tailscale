<p align="center">
  <img src="assets/icon.png" width="128" alt="Tailscale">
</p>

<h1 align="center">Tailscale</h1>

<p align="center">Native fnOS application for Tailscale · Official core + custom-built management UI, no Docker required</p>

<p align="center">
  <img src="https://img.shields.io/badge/fnOS-App-0ea5e9?style=flat-square" alt="fnOS">
  <img src="https://img.shields.io/badge/platform-x86__64%20%7C%20ARM64-22c55e?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/version-1.106.6--8-34d399?style=flat-square" alt="version">
  <img src="https://img.shields.io/badge/runtime-native%20process-8b5cf6?style=flat-square" alt="runtime">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <b>English</b> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a>
</p>

## What is this

A native fnOS application packaging the **official Tailscale core** (`tailscale` + `tailscaled`) with a completely custom-built management UI:

- **Official core**: bundles Tailscale stable `1.106.6`; can check and install official stable updates from the UI
- **Custom UI**: brand-new dashboard, devices, topology, settings and logs pages
- **Native process**: runs directly on the NAS without Docker, served through the fnOS gateway at `/app/tailscale-server`
- **Single app**: intended to replace the existing Tailscale app; the package name is `tailscale.server` and uses the standard TUN interface `tailscale0`, so stop/uninstall the original app before installing this one
- **Hi-res icons**: app center and in-app icons are 1024×1024 PNGs, sharp on high-DPI mobile screens

## Screenshots

| Dashboard | Devices |
| --- | --- |
| ![Dashboard](assets/screenshot-dashboard.png) | ![Devices](assets/screenshot-devices.png) |

| Topology | Settings |
| --- | --- |
| ![Topology](assets/screenshot-topology.png) | ![Settings](assets/screenshot-settings.png) |

| Dark theme | Mobile |
| --- | --- |
| ![Dark](assets/screenshot-dashboard-dark.png) | ![Mobile](assets/screenshot-mobile-home.png) |

## Features

**Dashboard**

- Status card: Tailscale IP, state, right-centered power button, uptime and signed-in account
- Live upload/download rates, totals and sparkline charts
- Exit node selector: `System default` / `Use exit node` / `Advertise exit node`
- Quick toggles for Tailscale SSH and MagicDNS
- Four info cards: LAN IP, current node, service status and core version

**Devices**

- Automatic detection for 22 OS/device types with matching icons; click to change the image
- Search by name, IP or OS
- Per-device and ping-all speed tests

**Topology**

- Dynamic layout based on actual window size and online device count, with collision avoidance
- Direct / relayed links; click a node to ping
- On mobile icons are scaled down and names hidden; tap a node for details

**Settings**

- Account & device: hostname, Auth Key, Tailscale official / self-hosted Headscale, sign in, sign out
- LAN & routes: advertise subnet routes, accept routes
- Internet & exit: use exit node, advertise exit node
- Security & DNS: Tailscale SSH, Shields Up, MagicDNS
- Taildrop receive folder, Peer Relay, and core updates
- Floating "Confirm & Save" button on desktop and mobile

**Logs & themes**

- View, filter, refresh and clear logs
- Auto / light / dark themes

## Architecture

```
Browser / fnOS App
      │  /app/tailscale-server/*
      ▼
fnOS gateway (trim_http_cgi)
      │  unix socket (app.sock)
      ▼
app/server.py (Python standard library)
  ├─ custom UI (glass.html / glass.css / glass.js / devices.js)
  ├─ JSON API (status / config / traffic / devices / logs / core update)
  └─ tailscale CLI and core state
        │  unix socket (tailscaled.sock)
        ▼
app/bin/tailscaled (official Tailscale stable core) ── TUN tailscale0
```

## Repository layout

```
.
├── x86/                    # x86_64 source (manifest + cmd + wizard + config + app + icons)
├── arm/                    # ARM64 source (synchronized with x86, platform = arm)
├── assets/                 # README images
├── fetch-deps.sh           # download the official core binaries
├── preflight.sh            # pre-build check script
├── CHANGELOG.md
├── README.md               # Simplified Chinese
├── README.en.md            # English
├── README.zh-TW.md         # Traditional Chinese
└── README.ja.md            # Japanese
```

## Installation

Download the package for your architecture (`tailscale.server_1.106.6-8_x86.fpk` or `tailscale.server_1.106.6-8_arm.fpk`) from [Releases](https://github.com/baozhididi/Tailscale/releases) and install it manually in fnOS App Center.

> The package name is `tailscale.server` and uses the standard TUN interface `tailscale0`. Stop or uninstall the original Tailscale app before installing this package to avoid both kernels claiming `tailscale0`.

1. Open the app after installation (it starts signed out)
2. Click "Sign in" or the power button: sign in via browser, or fill in an Auth Key and click "Confirm & Save"
3. Once connected, MagicDNS, exit nodes, subnet routes, Tailscale SSH, Taildrop and Peer Relay are ready to use

## Data locations

| Item | Path |
| --- | --- |
| Data directory | `/vol1/@appdata/tailscale.server/` |
| Program directory | `/vol1/@appcenter/tailscale.server/` |
| Updated core binaries | `/vol1/@appdata/tailscale.server/core/bin/` |
| Desktop entry | `/app/tailscale-server` |
| TUN interface | `tailscale0` (override with `TSOWN_TUN`) |

## Core updates

Settings → Core version → Check for updates → Update to vX.Y.Z. Downloads from `pkgs.tailscale.com/stable`, verifies SHA256, replaces the core and restarts it automatically. The card also shows the GitHub release date and summary from the official changelog.

```bash
sudo /vol1/@appcenter/tailscale.server/update-core.sh --check
sudo /vol1/@appcenter/tailscale.server/update-core.sh
sudo /vol1/@appcenter/tailscale.server/update-core.sh 1.106.6
```

## Build

Requires fnpack and a developer certificate:

```bash
cp -a x86 /tmp/tailscale-build
./preflight.sh /tmp/tailscale-build
cd /tmp/tailscale-build && fnpack build
# output: tailscale.server_1.106.6-8_x86.fpk / tailscale.server_1.106.6-8_arm.fpk
```

Currently only `x86_64` is provided (`platform = x86`). `fetch-deps.sh` downloads the official `tailscale` / `tailscaled` binaries into `x86/app/bin/`.

## Notes

- Tailscale core, client and trademark belong to [Tailscale Inc.](https://tailscale.com/). This is a third-party fnOS packaging project and is not affiliated with Tailscale Inc.
- Official core source: [pkgs.tailscale.com/stable](https://pkgs.tailscale.com/stable/)
- Repository: [github.com/baozhididi/Tailscale](https://github.com/baozhididi/Tailscale)
