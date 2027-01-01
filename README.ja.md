<p align="center">
  <img src="assets/icon.png" width="128" alt="Tailscale">
</p>

<h1 align="center">Tailscale</h1>

<p align="center">fnOS ネイティブアプリ Tailscale · 公式コア + 独自開発の管理 UI、Docker 不要</p>

<p align="center">
  <img src="https://img.shields.io/badge/fnOS-App-0ea5e9?style=flat-square" alt="fnOS">
  <img src="https://img.shields.io/badge/platform-x86__64%20%7C%20ARM64-22c55e?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/version-1.106.6--8-34d399?style=flat-square" alt="version">
  <img src="https://img.shields.io/badge/runtime-native%20process-8b5cf6?style=flat-square" alt="runtime">
</p>

<p align="center">
  <a href="README.md">简体中文</a> · <a href="README.en.md">English</a> · <a href="README.zh-TW.md">繁體中文</a> · <b>日本語</b>
</p>

## これは何ですか

**Tailscale 公式コア**（`tailscale` + `tailscaled`）を fnOS ネイティブアプリとしてパッケージし、完全独自開発の管理 UI を組み合わせたアプリです。

- **公式コア**：Tailscale 公式安定版 `1.106.6` を同梱。UI から更新確認とワンクリック更新が可能
- **独自 UI**：ダッシュボード、デバイス、トポロジー、設定、ログを新規実装
- **ネイティブ実行**：NAS 上で直接動作し Docker 不要。fnOS ゲートウェイ `/app/tailscale-server` からアクセス
- **単一アプリ**：既存の Tailscale アプリを置き換えるためのアプリです。パッケージ名は `tailscale.server`、公式標準の TUN インターフェース `tailscale0` を使用します。インストール前に元の Tailscale アプリを停止またはアンインストールしてください
- **高解像度アイコン**：アプリセンターと UI のアイコンはすべて 1024×1024 PNG で、高解像度モバイル画面でも鮮明に表示

## スクリーンショット

| ダッシュボード | デバイス |
| --- | --- |
| ![Dashboard](assets/screenshot-dashboard.png) | ![Devices](assets/screenshot-devices.png) |

| トポロジー | 設定 |
| --- | --- |
| ![Topology](assets/screenshot-topology.png) | ![Settings](assets/screenshot-settings.png) |

| ダークテーマ | モバイル |
| --- | --- |
| ![Dark](assets/screenshot-dashboard-dark.png) | ![Mobile](assets/screenshot-mobile-home.png) |

## 機能

**ダッシュボード**

- ステータスカード：Tailscale IP、状態、右側中央の電源ボタン、稼働時間、ログインアカウント
- アップロード / ダウンロードのリアルタイム速度とグラフ
- 出口ノード：`システム既定` / `出口ノードを使用` / `出口ノードとして共有`
- Tailscale SSH / MagicDNS のクイックトグル
- LAN IP、現在のノード、サービス状態、コアバージョンの 4 枚のカード

**デバイス**

- 22 種類の OS / デバイスタイプを自動判別しアイコンを表示、クリックで変更可能
- 名前・IP・OS による検索
- 個別 / 一括の速度テスト

**トポロジー**

- 現在のウィンドウサイズとオンラインデバイス数に応じて動的に配置し、重なりを自動回避
- 直接 / リレー接続の表示、ノードクリックで速度テスト
- モバイルではアイコンを等比縮小し名前を非表示、タップで詳細を表示

**設定**

- アカウントとデバイス：ホスト名、Auth Key、Tailscale 公式 / セルフホスト Headscale、ログイン、ログアウト
- LAN とルート：サブネットルートの共有、リモートルートの受信
- インターネットと出口：出口ノードの使用、出口ノードの共有
- セキュリティと DNS：Tailscale SSH、Shields Up、MagicDNS
- Taildrop の保存先、ピアリレー、コアの更新
- デスクトップ / モバイル対応の「確認して保存」フローティングボタン

**ログとテーマ**

- ログの表示、絞り込み、更新、削除
- 自動 / ライト / ダークテーマ

## アーキテクチャ

```
ブラウザ / fnOS App
      │  /app/tailscale-server/*
      ▼
fnOS ゲートウェイ (trim_http_cgi)
      │  unix socket (app.sock)
      ▼
app/server.py（Python 標準ライブラリ）
  ├─ 独自 UI（glass.html / glass.css / glass.js / devices.js）
  ├─ JSON API（状態 / 設定 / トラフィック / デバイス / ログ / コア更新）
  └─ tailscale CLI とコア状態
        │  unix socket (tailscaled.sock)
        ▼
app/bin/tailscaled（Tailscale 公式安定版コア）── TUN tailscale0
```

## インストール

[Releases](https://github.com/baozhididi/Tailscale/releases) からアーキテクチャに合ったパッケージ（`tailscale.server_1.106.6-8_x86.fpk` または `tailscale.server_1.106.6-8_arm.fpk`）をダウンロードし、fnOS アプリセンターの手動インストールから導入します。

> パッケージ名は `tailscale.server`、公式標準の TUN インターフェース `tailscale0` を使用します。インストール前に元の Tailscale アプリを停止またはアンインストールしてください。

1. インストール後にアプリを開く（初期状態は未ログイン）
2. 「ログイン」または電源ボタンをクリックし、ブラウザでログインするか Auth Key を入力して「確認して保存」
3. 接続後、MagicDNS、出口ノード、サブネットルート、Tailscale SSH、Taildrop、ピアリレーを利用可能

## データの保存先

| 項目 | パス |
| --- | --- |
| データディレクトリ | `/vol1/@appdata/tailscale.server/` |
| プログラムディレクトリ | `/vol1/@appcenter/tailscale.server/` |
| 更新後のコアバイナリ | `/vol1/@appdata/tailscale.server/core/bin/` |
| デスクトップ入口 | `/app/tailscale-server` |
| TUN インターフェース | `tailscale0`（`TSOWN_TUN` で変更可能） |

## コアの更新

設定 → コアバージョン → 更新を確認 → vX.Y.Z に更新。`pkgs.tailscale.com/stable` からダウンロードし、SHA256 を検証してコアを置き換え、自動で再起動します。カードには GitHub Release の日付と公式チェンジログの要約も表示されます。

```bash
sudo /vol1/@appcenter/tailscale.server/update-core.sh --check
sudo /vol1/@appcenter/tailscale.server/update-core.sh
sudo /vol1/@appcenter/tailscale.server/update-core.sh 1.106.6
```

## ビルド

リポジトリには上流コアのバイナリは含まれていません。fnpack と開発者証明書が必要です。

```bash
bash fetch-deps.sh
cp -a x86 /tmp/tailscale-build-x86   # ARM64 は arm を使用
./preflight.sh /tmp/tailscale-build-x86
cd /tmp/tailscale-build-x86 && fnpack build
# 出力: tailscale.server_1.106.6-8_x86.fpk / tailscale.server_1.106.6-8_arm.fpk
```

`x86_64` と `ARM64` の両方を提供しています（`platform = x86 / arm`）。`fetch-deps.sh` は両方の公式コアをダウンロードします。

## 補足

- Tailscale のコア、クライアント、商標は [Tailscale Inc.](https://tailscale.com/) に帰属します。本プロジェクトは第三者の fnOS パッケージであり、Tailscale Inc. とは関係ありません
- 公式コア配布元：[pkgs.tailscale.com/stable](https://pkgs.tailscale.com/stable/)
- リポジトリ：[github.com/baozhididi/Tailscale](https://github.com/baozhididi/Tailscale)
