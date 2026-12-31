#!/bin/bash
set -u

DIR="${1:-}"
[ -n "$DIR" ] && [ -d "$DIR" ] || { echo "用法: $0 <构建目录>"; exit 2; }

FAIL=0
say() { printf '%s\n' "$*"; }
bad() { printf '  [不合规] %s\n' "$*"; FAIL=1; }

say "检查目录: $DIR"

if find "$DIR" \( -name '__pycache__' -o -name '*.pyc' \) | grep -q .; then
    bad "存在 __pycache__ 或 .pyc"
fi

for f in app.sock server.log tailscale.log tailscaled.state tailscaled.sock traffic_state.json ui_config.json taildrop_config.json apply_task.json monitor.pid monitor_heartbeat.txt server.pid tailscale.pid core_update.json tour_done ui_lang; do
    if find "$DIR" -name "$f" | grep -q .; then
        bad "存在运行数据文件: $f"
    fi
done

PATFILE="${TS_PATTERNS_FILE:-$(dirname "$0")/.private-patterns}"
if [ -r "$PATFILE" ]; then
    HITS=$(grep -rnI -E -f "$PATFILE" "$DIR" --exclude='*.fpk' --exclude='*.tgz' --exclude='tailscale' --exclude='tailscaled' --exclude='ICON*' 2>/dev/null | grep -v 'manifest' | grep -v 'github.com/baozhididi/Tailscale' | grep -v '例如 10\.0\.0\.0/24' | head -20)
    if [ -n "$HITS" ]; then
        say "  发现个人信息/环境痕迹:"
        say "$HITS"
        bad "源码里带个人信息或本机环境痕迹"
    fi
else
    say "  提示: 未找到可选检查词表，已跳过个人信息检查"
fi

LEAK=$(grep -rnI -E '([0-9]{1,3}\.){3}[0-9]{1,3}|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}' "$DIR" --exclude='*.fpk' --exclude='*.tgz' --exclude='tailscale' --exclude='tailscaled' --exclude='ICON*' --exclude='LICENSE' 2>/dev/null | grep -v -E '127\.0\.0\.1|0\.0\.0\.0|8\.8\.8\.8|1\.1\.1\.1|223\.5\.5\.5|100\.100\.100\.100|10\.0\.0\.0/24|github\.com/baozhididi/Tailscale' | grep -v -E '<(path|circle|rect|g|svg|defs|sodipodi|linearGradient|radialGradient)' | head -10)
if [ -n "$LEAK" ]; then
    say "  发现 IP / 邮箱 / token 类敏感串:"
    say "$LEAK"
    bad "源码里带 IP / 邮箱 / token 类敏感串"
fi

CMT_PY=$(grep -rn -E '^\s*#|^[^#]*\s#' "$DIR" --include='*.py' --include='*.sh' 2>/dev/null | grep -v -E '^\S+:[0-9]+:\s*#!' | head -10)
CMT_JS=$(grep -rn -E '//|/\*' "$DIR" --include='*.js' --include='*.html' 2>/dev/null | grep -v -E 'https?://|data:image|image/\*' | head -10)
CMT=$(printf '%s\n%s' "$CMT_PY" "$CMT_JS" | grep -v '^$' | head -20)
if [ -n "$CMT" ]; then
    say "  疑似注释，人工确认:"
    say "$CMT"
fi

if [ "$FAIL" = "0" ]; then
    say "结果: 通过"
else
    say "结果: 不通过，请修正后重试"
fi
exit "$FAIL"
