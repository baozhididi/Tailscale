<p align="center">
  <img src="assets/icon.png" width="128" alt="Tailscale">
</p>

<h1 align="center">Tailscale</h1>

<p align="center">飞牛 fnOS 原生应用 Tailscale · 官方内核 + 自研管理界面，装完即用，不依赖 Docker</p>

<p align="center">
  <img src="https://img.shields.io/badge/fnOS-App-0ea5e9?style=flat-square" alt="fnOS">
  <img src="https://img.shields.io/badge/platform-x86__64%20%7C%20ARM64-22c55e?style=flat-square" alt="platform">
  <img src="https://img.shields.io/badge/version-1.106.6--8-34d399?style=flat-square" alt="version">
  <img src="https://img.shields.io/badge/runtime-native%20process-8b5cf6?style=flat-square" alt="runtime">
</p>

<p align="center">
  <b>简体中文</b> · <a href="README.en.md">English</a> · <a href="README.zh-TW.md">繁體中文</a> · <a href="README.ja.md">日本語</a>
</p>

## 这是什么

本项目把 **Tailscale 官方内核**（`tailscale` + `tailscaled`）打包成飞牛 fnOS 原生应用，并配套一套完全自研的管理界面：

- **官方内核**：内置 Tailscale 官方稳定版 `1.106.6`，可在界面内检查并一键更新官方稳定版
- **自研界面**：全新仪表盘、设备、拓扑、设置与日志页面，不沿用第三方套件页面
- **原生进程**：直接运行在 NAS 上，无需 Docker，通过 fnOS 统一网关 `/app/tailscale-server` 访问
- **单一应用**：本应用用于替代系统现有的 Tailscale 应用；包名为 `tailscale.server`，使用官方标准 TUN 接口 `tailscale0`，安装前请先停用或卸载原版应用
- **高清图标**：应用中心与界面图标均为 1024×1024 高清 PNG，手机端高分屏显示清晰

## 界面预览

| 仪表盘 | 设备 |
| --- | --- |
| ![仪表盘](assets/screenshot-dashboard.png) | ![设备](assets/screenshot-devices.png) |

| 拓扑 | 设置 |
| --- | --- |
| ![拓扑](assets/screenshot-topology.png) | ![设置](assets/screenshot-settings.png) |

| 夜间模式 | 手机端 |
| --- | --- |
| ![夜间模式](assets/screenshot-dashboard-dark.png) | ![手机端](assets/screenshot-mobile-home.png) |

## 功能特性

**仪表盘**

- 状态卡片：Tailscale IP、运行状态、右侧居中电源按钮、运行时长、登录账号
- 上行 / 下行实时速率、累计流量与速率曲线
- 上网出口：`默认系统配置` / `使用节点出口` / `作为节点出口`
- Tailscale SSH、MagicDNS 快捷开关
- 内网 IP、当前节点、服务状态、内核版本四张信息卡片

**设备**

- 自动识别 22 种系统 / 设备类型并显示对应设备图片，可点击手动更换
- 按名称、IP、系统搜索筛选
- 单台测速与全部测速

**拓扑**

- 按当前窗口尺寸与在线设备数量动态排布，自动避让不重叠
- 直连 / 经中继连线，点击节点测速
- 手机端图标等比缩小、隐藏设备名称，轻点节点查看详情（名称、IP、连接方式、延迟）
- 无在线设备时显示清晰的空状态提示

**设置**

- 账户与设备：设备名称、Auth Key、Tailscale 官方 / 自建 Headscale、登录账号、退出登录
- 局域网与路由：共享本地网段（子网路由）、访问远端网段
- 互联网与出口：使用出口节点、作为节点出口
- 安全与 DNS：Tailscale SSH、Shields Up、MagicDNS
- Taildrop 文件接收目录与立即接收
- 对等中继（Peer Relay）：UDP 端口、公网地址、一键复制授权规则
- 内核版本：检查更新、一键更新到官方稳定版、查看 GitHub 更新摘要
- 悬浮「确认并保存」按钮，支持桌面与手机端

**日志与主题**

- 查看、筛选、刷新、清空运行日志
- 自动 / 日间 / 夜间三种主题

**移动端适配**

- 顶部显示飞牛图标与页面标题，右上角主题按钮
- 底部悬浮导航栏，页面底部完整滚动留白
- 拓扑图标等比缩放，卡片与按钮自适应窗口大小

## 架构

```
浏览器 / fnOS App
      │  /app/tailscale-server/*
      ▼
fnOS 网关 (trim_http_cgi)
      │  unix socket (app.sock)
      ▼
app/server.py（Python 标准库）
  ├─ 自研界面（glass.html / glass.css / glass.js / devices.js）
  ├─ JSON API（状态 / 配置 / 流量 / 设备 / 日志 / 内核更新）
  └─ 调用 tailscale CLI 与读取内核状态
        │  unix socket (tailscaled.sock)
        ▼
app/bin/tailscaled（Tailscale 官方稳定版内核）── TUN tailscale0
```

## 目录结构

```
.
├── x86/                    # x86_64 源码（manifest + cmd + wizard + config + app + 图标）
├── arm/                    # ARM64 源码（与 x86 同步，platform = arm）
├── assets/                 # README 图片
├── fetch-deps.sh           # 下载对应版本的官方内核二进制（x86 / arm）
├── preflight.sh            # 构建前自检脚本
├── CHANGELOG.md
├── README.md               # 简体中文
├── README.en.md            # English
├── README.zh-TW.md         # 繁體中文
└── README.ja.md            # 日本語
```

单个架构目录（`x86/` 或 `arm/`）：

```
x86/（或 arm/）
├── manifest                # fnOS 应用清单（platform = x86 / arm）
├── ICON.PNG / ICON_256.PNG # 应用图标（1024×1024 高清）
├── cmd/                    # 生命周期脚本（start / stop / restart / status）
├── wizard/                 # 安装与配置向导
├── config/                 # 权限与资源配置
└── app/
    ├── bin/                # 官方 tailscale / tailscaled 内核（不随仓库提供，见 fetch-deps.sh）
    ├── web/                # 自研界面（glass.html / glass.css / glass.js / devices.js）
    ├── server.py           # 管理后端与网关服务
    ├── kernel-ctl.sh       # 内核生命周期管理
    ├── update_core.py      # 官方稳定版内核检查、下载、校验与替换
    └── ui/                 # 桌面入口资源
```

## 安装

**手动安装**：从 [Releases](https://github.com/baozhididi/Tailscale/releases) 下载对应架构的安装包（`tailscale.server_1.106.6-8_x86.fpk` 或 `tailscale.server_1.106.6-8_arm.fpk`），在 fnOS 应用中心 → 手动安装。

> 包名为 `tailscale.server`，使用官方标准 TUN 接口 `tailscale0`。安装前请先停用或卸载原版 Tailscale 应用，避免两个内核同时占用 `tailscale0`。

1. 安装完成打开「Tailscale」应用（此时默认为未登录状态）
2. 点击「登录账号」或电源按钮：使用浏览器登录，或填写 Auth Key 后点击「确认并保存」
3. 登录成功后即可在设备上正常使用 MagicDNS、出口节点、子网路由、Tailscale SSH、Taildrop 与对等中继

## 配置

| 项 | 默认 | 说明 |
| --- | --- | --- |
| 设备名称 | 系统主机名 | 在 Tailscale 后台显示的名称 |
| Auth Key | 空 | 可选；填写后可免浏览器登录，留空使用浏览器登录 |
| 控制服务器 | Tailscale 官方 | 可切换为自建 Headscale |
| 上网出口 | 默认系统配置 | 可选择使用其他设备作为出口节点 |
| 共享本地网段 | 空 | 子网路由，多个用逗号分隔；需在 Tailscale 后台批准 |
| 访问远端网段 | 关闭 | 使用其他设备共享出来的局域网 |
| MagicDNS | 开启 | 用设备名代替 IP 访问 |
| Tailscale SSH | 关闭 | 从其他设备直接 SSH 到这台 NAS |
| Shields Up | 关闭 | 挡住所有主动连进来的请求 |
| Taildrop 接收目录 | 空 | 每 5 秒自动转移一次，目录需已存在并授权 |
| 对等中继 | 关闭 | 可设置 UDP 端口与公网地址，需在后台访问规则中授权 |

## 数据位置

| 内容 | 路径 |
| --- | --- |
| 数据目录（登录态、日志、配置等） | `/vol1/@appdata/tailscale.server/` |
| 程序目录 | `/vol1/@appcenter/tailscale.server/` |
| 内核二进制（更新后） | `/vol1/@appdata/tailscale.server/core/bin/` |
| 桌面访问入口 | `/app/tailscale-server` |
| TUN 接口 | `tailscale0`（官方标准，可用环境变量 `TSOWN_TUN` 覆盖） |

## 内核更新

**界面更新**：设置 → 内核版本 → 检查更新；有新版本时点击「更新到 vX.Y.Z」，应用会从官方稳定通道 `pkgs.tailscale.com/stable` 下载、校验 SHA256、替换内核并自动重启内核。内核版本卡片同时展示 GitHub Release 日期与官方更新日志摘要。

**命令行更新**：

```bash
sudo /vol1/@appcenter/tailscale.server/update-core.sh --check
sudo /vol1/@appcenter/tailscale.server/update-core.sh
sudo /vol1/@appcenter/tailscale.server/update-core.sh 1.106.6
sudo /vol1/@appcenter/tailscale.server/update-core.sh 1.106.6 --no-restart
```

## 开发与构建

仓库 `x86/`、`arm/` 为干净的打包源码基线，不包含上游内核二进制。需要本机已配置 fnpack 开发者证书：

```bash
# 1. 下载官方稳定版内核（默认 1.106.6）到 x86/app/bin/ 与 arm/app/bin/
bash fetch-deps.sh

# 2. 复制对应架构目录到临时工作目录（以 x86 为例，arm 同理）
cp -a x86 /tmp/tailscale-build-x86
cp -a arm /tmp/tailscale-build-arm

# 3. 运行构建前自检
./preflight.sh /tmp/tailscale-build-x86
./preflight.sh /tmp/tailscale-build-arm

# 4. 打包（由 fnpack 签名）
cd /tmp/tailscale-build-x86 && fnpack build
cd /tmp/tailscale-build-arm && fnpack build

# 产物命名：tailscale.server_1.106.6-8_x86.fpk / tailscale.server_1.106.6-8_arm.fpk
```

同时提供 `x86_64` 与 `ARM64` 两种架构（`manifest` 中 `platform = x86 / arm`）。

## 更新日志

见 [CHANGELOG.md](CHANGELOG.md)。

## 致谢与声明

- Tailscale 内核、客户端及商标归 [Tailscale Inc.](https://tailscale.com/) 所有；本项目为第三方 fnOS 原生打包与自研管理界面，与 Tailscale Inc. 无隶属关系
- 内核下载来源：[pkgs.tailscale.com/stable](https://pkgs.tailscale.com/stable/)
- 项目仓库：[github.com/baozhididi/Tailscale](https://github.com/baozhididi/Tailscale)
