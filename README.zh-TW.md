<p align="center">
  <img src="assets/icon.png" width="128" alt="Tailscale">
</p>

<h1 align="center">Tailscale</h1>

<p align="center">飛牛 fnOS 原生應用 Tailscale · 官方內核 + 自研管理介面，安裝即用，不依賴 Docker</p>

<p align="center">
  <img src="https://img.shields.io/badge/fnOS-App-0ea5e9?style=flat-square" alt="fnOS">
  <img src="https://img.shields.io/badge/platform-x86__64%20%7C%20ARM64-22c55e?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/version-1.106.6--8-34d399?style=flat-square" alt="version">
  <img src="https://img.shields.io/badge/runtime-native%20process-8b5cf6?style=flat-square" alt="runtime">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md">English</a> · <b>繁體中文</b> · <a href="README.ja.md">日本語</a>
</p>

## 這是什麼

本專案把 **Tailscale 官方內核**（`tailscale` + `tailscaled`）打包成飛牛 fnOS 原生應用，並搭配一套完全自研的管理介面：

- **官方內核**：內建 Tailscale 官方穩定版 `1.106.6`，可在介面內檢查並一鍵更新官方穩定版
- **自研介面**：全新儀表盤、裝置、拓撲、設定與日誌頁面
- **原生程序**：直接執行在 NAS 上，不使用 Docker，透過 fnOS 統一閘道 `/app/tailscale-server` 存取
- **單一應用**：用於替代系統現有的 Tailscale 應用；套件名稱為 `tailscale.server`，使用官方標準 TUN 介面 `tailscale0`，安裝前請先停用或卸載原版應用
- **高解析度圖示**：應用中心與介面圖示皆為 1024×1024 高解析度 PNG，手機高分螢幕顯示清晰

## 介面預覽

| 儀表盤 | 裝置 |
| --- | --- |
| ![儀表盤](assets/screenshot-dashboard.png) | ![裝置](assets/screenshot-devices.png) |

| 拓撲 | 設定 |
| --- | --- |
| ![拓撲](assets/screenshot-topology.png) | ![設定](assets/screenshot-settings.png) |

| 夜間模式 | 手機端 |
| --- | --- |
| ![夜間模式](assets/screenshot-dashboard-dark.png) | ![手機端](assets/screenshot-mobile-home.png) |

## 功能特性

**儀表盤**

- 狀態卡片：Tailscale IP、執行狀態、右側置中電源按鈕、執行時間、登入帳號
- 上行 / 下行即時速率、累計流量與速率曲線
- 上網出口：`預設系統設定` / `使用節點出口` / `作為節點出口`
- Tailscale SSH、MagicDNS 快速開關
- 內網 IP、目前節點、服務狀態、內核版本四張資訊卡片

**裝置**

- 自動識別 22 種系統 / 裝置類型並顯示對應圖片，可點擊手動更換
- 依名稱、IP、系統搜尋篩選
- 單台測速與全部測速

**拓撲**

- 依目前視窗尺寸與線上裝置數量動態排列，自動避讓不重疊
- 直連 / 經中繼連線，點擊節點測速
- 手機端圖示等比縮小、隱藏裝置名稱，輕點節點查看詳情

**設定**

- 帳戶與裝置：裝置名稱、Auth Key、Tailscale 官方 / 自建 Headscale、登入帳號、登出
- 區域網路與路由：共享本地網段、存取遠端網段
- 網際網路與出口：使用出口節點、作為節點出口
- 安全與 DNS：Tailscale SSH、Shields Up、MagicDNS
- Taildrop 接收目錄、對等中繼（Peer Relay）、內核更新
- 桌面與手機端的懸浮「確認並儲存」按鈕

**日誌與主題**

- 檢視、篩選、重新整理、清除日誌
- 自動 / 日間 / 夜間三種主題

## 架構

```
瀏覽器 / fnOS App
      │  /app/tailscale-server/*
      ▼
fnOS 閘道 (trim_http_cgi)
      │  unix socket (app.sock)
      ▼
app/server.py（Python 標準庫）
  ├─ 自研介面（glass.html / glass.css / glass.js / devices.js）
  ├─ JSON API（狀態 / 設定 / 流量 / 裝置 / 日誌 / 內核更新）
  └─ 呼叫 tailscale CLI 與讀取內核狀態
        │  unix socket (tailscaled.sock)
        ▼
app/bin/tailscaled（Tailscale 官方穩定版內核）── TUN tailscale0
```

## 目錄結構

```
.
├── x86/                    # x86_64 原始碼（manifest + cmd + wizard + config + app + 圖示）
├── arm/                    # ARM64 原始碼（與 x86 同步，platform = arm）
├── assets/                 # README 圖片
├── fetch-deps.sh           # 下載官方內核二進位檔
├── preflight.sh            # 建置前自檢腳本
├── CHANGELOG.md
├── README.md               # 简体中文
├── README.en.md            # English
├── README.zh-TW.md         # 繁體中文
└── README.ja.md            # 日本語
```

## 安裝

從 [Releases](https://github.com/baozhididi/Tailscale/releases) 下載對應架構的安裝包（`tailscale.server_1.106.6-8_x86.fpk` 或 `tailscale.server_1.106.6-8_arm.fpk`），在 fnOS 應用中心 → 手動安裝。

> 套件名稱為 `tailscale.server`，使用官方標準 TUN 介面 `tailscale0`。安裝前請先停用或卸載原版 Tailscale，避免兩個內核同時佔用 `tailscale0`。

1. 安裝完成後開啟「Tailscale」應用（預設為未登入狀態）
2. 點擊「登入帳號」或電源按鈕：使用瀏覽器登入，或填寫 Auth Key 後點擊「確認並儲存」
3. 登入成功後即可使用 MagicDNS、出口節點、子網路路由、Tailscale SSH、Taildrop 與對等中繼

## 資料位置

| 內容 | 路徑 |
| --- | --- |
| 資料目錄 | `/vol1/@appdata/tailscale.server/` |
| 程式目錄 | `/vol1/@appcenter/tailscale.server/` |
| 更新後的內核 | `/vol1/@appdata/tailscale.server/core/bin/` |
| 桌面入口 | `/app/tailscale-server` |
| TUN 介面 | `tailscale0`（可用 `TSOWN_TUN` 覆寫） |

## 內核更新

設定 → 內核版本 → 檢查更新 → 更新到 vX.Y.Z。從 `pkgs.tailscale.com/stable` 下載、校驗 SHA256、替換內核並自動重啟；卡片同步顯示 GitHub Release 日期與官方更新日誌摘要。

```bash
sudo /vol1/@appcenter/tailscale.server/update-core.sh --check
sudo /vol1/@appcenter/tailscale.server/update-core.sh
sudo /vol1/@appcenter/tailscale.server/update-core.sh 1.106.6
```

## 建置

倉庫不包含上游內核二進位檔。需要 fnpack 與開發者憑證：

```bash
bash fetch-deps.sh
cp -a x86 /tmp/tailscale-build-x86   # ARM64 請改用 arm
./preflight.sh /tmp/tailscale-build-x86
cd /tmp/tailscale-build-x86 && fnpack build
# 產物：tailscale.server_1.106.6-8_x86.fpk / tailscale.server_1.106.6-8_arm.fpk
```

同時提供 `x86_64` 與 `ARM64` 兩種架構（`platform = x86 / arm`），`fetch-deps.sh` 會同時下載兩套官方內核。

## 備註

- Tailscale 內核、用戶端與商標歸 [Tailscale Inc.](https://tailscale.com/) 所有；本專案為第三方 fnOS 打包與自研介面，與 Tailscale Inc. 無隸屬關係
- 官方內核下載來源：[pkgs.tailscale.com/stable](https://pkgs.tailscale.com/stable/)
- 專案倉庫：[github.com/baozhididi/Tailscale](https://github.com/baozhididi/Tailscale)
