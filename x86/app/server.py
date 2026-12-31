#!/usr/bin/env python3
"""Tailscale-own backend.

Serves the rebuilt Tailscale fnOS UI (static single page) and implements the
JSON API the page expects.  Talks to the bundled tailscale/tailscaled binaries.
"""
import base64
import ipaddress
import json
import os
import random
import re
import signal
import socketserver
import string
import subprocess
import sys
import threading
import time
import traceback
import urllib.parse
from http.server import BaseHTTPRequestHandler
from urllib.parse import parse_qs, urlsplit

HERE = os.path.dirname(os.path.abspath(__file__))
if HERE not in sys.path:
    sys.path.insert(0, HERE)
import update_core  # noqa: E402

APP_NAME = "tailscale.server"
PREFIX = "/app/" + APP_NAME.replace(".", "-")
VAR = os.environ.get("TRIM_PKGVAR") or os.environ.get("TSOWN_VAR") or "/vol1/@appdata/" + APP_NAME
APPDEST = os.environ.get("TRIM_APPDEST") or os.environ.get("TSOWN_APPDEST") or "/vol1/@appcenter/" + APP_NAME
WEB_DIR = os.path.join(HERE, "web")
SOCK_OVERRIDE = os.environ.get("TSOWN_SOCKET", "")
BIN_OVERRIDE = os.environ.get("TSOWN_BIN", "")
LISTEN_ADDR = os.environ.get("TSOWN_LISTEN", "")
DISABLE_MONITOR = os.environ.get("TSOWN_DISABLE_MONITOR", "") == "1"
TUN_NAME = os.environ.get("TSOWN_TUN") or "tailscale0"

SOCK_PATH = os.path.join(APPDEST, "app.sock")
TAILSCALED_SOCK = SOCK_OVERRIDE or os.path.join(VAR, "tailscaled.sock")
UI_CONFIG = os.path.join(VAR, "ui_config.json")
TAILDROP_CONFIG = os.path.join(VAR, "taildrop_config.json")
APPLY_TASK = os.path.join(VAR, "apply_task.json")
TRAFFIC_STATE = os.path.join(VAR, "traffic_state.json")
TOUR_DONE = os.path.join(VAR, "tour_done")
UI_LANG = os.path.join(VAR, "ui_lang")
LOG_FILE = os.path.join(VAR, "tailscale.log")
SERVER_LOG = os.path.join(VAR, "server.log")
HEARTBEAT_FILE = os.path.join(VAR, "monitor_heartbeat.txt")
MONITOR_PID_FILE = os.path.join(VAR, "monitor.pid")
CORE_UPDATE_STATE = os.path.join(VAR, "core_update.json")

LANGS = ("zh-CN", "en-US", "ja-JP")
LANG_SET = set(LANGS)

LOCK = threading.Lock()
TASK_LOCK = threading.Lock()
TRAFFIC_LOCK = threading.Lock()
CORE_LOCK = threading.Lock()

# ---------------------------------------------------------------------------
# i18n
# ---------------------------------------------------------------------------


def _load_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


UI_TEXTS = {lang: _load_json(os.path.join(WEB_DIR, "locales", "ui-%s.json" % lang), {}) for lang in LANGS}
MSG_TEXTS = {lang: _load_json(os.path.join(WEB_DIR, "locales", "msg-%s.json" % lang), {}) for lang in LANGS}


def norm_lang(v):
    if not v:
        return None
    s = str(v).strip()
    low = s.lower().replace("_", "-")
    if low.startswith("zh"):
        return "zh-CN"
    if low.startswith("ja"):
        return "ja-JP"
    if low.startswith("en"):
        return "en-US"
    if s in LANG_SET:
        return s
    return None


def file_lang():
    try:
        with open(UI_LANG, "r", encoding="utf-8") as f:
            return norm_lang(f.read()) or "zh-CN"
    except Exception:
        return "zh-CN"


def req_lang(headers=None):
    if headers is not None:
        h = headers.get("X-Lang")
        l = norm_lang(h)
        if l:
            return l
    return file_lang()


def T(key, lang, *args):
    table = MSG_TEXTS.get(lang) or {}
    v = table.get(key, key)
    for i, a in enumerate(args):
        v = v.replace("{%d}" % i, str(a))
    return v


# ---------------------------------------------------------------------------
# small helpers
# ---------------------------------------------------------------------------


def now_str():
    return time.strftime("%Y-%m-%d %H:%M:%S")


def log_msg(text):
    try:
        with open(LOG_FILE, "a", encoding="utf-8") as f:
            f.write("%s - %s\n" % (now_str(), text))
    except Exception:
        pass


def server_log(text):
    try:
        with open(SERVER_LOG, "a", encoding="utf-8") as f:
            f.write("%s %s\n" % (now_str(), text))
    except Exception:
        pass


def read_json(path, default):
    try:
        with open(path, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return default


def write_json(path, obj, mode=0o644):
    d = os.path.dirname(path) or "."
    try:
        os.makedirs(d, exist_ok=True)
    except OSError:
        pass
    tmp = "%s.tmp.%d" % (path, os.getpid())
    data = json.dumps(obj, ensure_ascii=False, separators=(",", ":"))
    with open(tmp, "w", encoding="utf-8") as f:
        f.write(data)
    try:
        os.chmod(tmp, mode)
    except OSError:
        pass
    os.replace(tmp, path)


def read_pid(path):
    try:
        with open(path, "r", encoding="utf-8") as f:
            s = f.read().strip().split()
        p = int(s[0]) if s else 0
        return p if p > 0 else 0
    except Exception:
        return 0


def pid_alive(pid):
    if not pid or pid <= 0:
        return False
    try:
        os.kill(pid, 0)
        return True
    except OSError:
        return False


def bin_dir():
    if BIN_OVERRIDE:
        return BIN_OVERRIDE
    core = os.path.join(VAR, "core", "bin")
    if os.access(os.path.join(core, "tailscale"), os.X_OK) and os.access(os.path.join(core, "tailscaled"), os.X_OK):
        return core
    return os.path.join(APPDEST, "bin")


def run_cmd(cmd, timeout=15, env=None):
    try:
        p = subprocess.run(cmd, capture_output=True, text=True, timeout=timeout, env=env)
        return p.returncode, p.stdout or "", p.stderr or ""
    except subprocess.TimeoutExpired as e:
        out = e.stdout or ""
        err = e.stderr or ""
        if isinstance(out, bytes):
            out = out.decode("utf-8", "replace")
        if isinstance(err, bytes):
            err = err.decode("utf-8", "replace")
        return 124, out, err or "timeout"
    except FileNotFoundError as e:
        return 127, "", str(e)
    except Exception as e:
        return 1, "", str(e)


def cli(args, timeout=15, extra_env=None):
    if not os.path.exists(TAILSCALED_SOCK):
        return 1, "", "failed to connect to local tailscaled: %s not found" % TAILSCALED_SOCK
    exe = os.path.join(bin_dir(), "tailscale")
    env = os.environ.copy()
    if extra_env:
        env.update(extra_env)
    return run_cmd([exe, "--socket=" + TAILSCALED_SOCK] + list(args), timeout=timeout, env=env)


def combined(out, err):
    if out and err:
        return out + ("" if out.endswith("\n") else "\n") + err
    return out or err or ""

def task_set(obj):
    try:
        write_json(APPLY_TASK, obj, 0o600)
    except Exception as e:
        log_msg("task write failed: %s" % e)


def task_running_id():
    t = read_json(APPLY_TASK, None)
    if isinstance(t, dict) and t.get("state") == "running":
        return t.get("id")
    return None


def new_task_id():
    rnd = random.SystemRandom()
    alphabet = string.ascii_lowercase + string.digits
    return "".join(rnd.choice(alphabet) for _ in range(12))


# ---------------------------------------------------------------------------
# page rendering
# ---------------------------------------------------------------------------

_PAGE_CACHE = {}


def render_page(lang):
    if lang in _PAGE_CACHE:
        return _PAGE_CACHE[lang]
    tpl = open(os.path.join(WEB_DIR, "glass.html"), "r", encoding="utf-8").read()
    css = open(os.path.join(WEB_DIR, "glass.css"), "r", encoding="utf-8").read()
    devs = open(os.path.join(WEB_DIR, "devices.js"), "r", encoding="utf-8").read()
    js = open(os.path.join(WEB_DIR, "glass.js"), "r", encoding="utf-8").read()
    icon_path = os.path.join(APPDEST, "ui", "images", "icon_256.png")
    if not os.path.exists(icon_path):
        icon_path = os.path.join(HERE, "ui", "images", "icon_256.png")
    icon = "data:image/png;base64," + base64.b64encode(open(icon_path, "rb").read()).decode("ascii")
    d = UI_TEXTS.get(lang, {}) if lang != "zh-CN" else {}
    dict_js = "window.__LANG__=%s;window.__T__=%s;" % (
        json.dumps(lang), json.dumps(d, ensure_ascii=False, separators=(",", ":"), sort_keys=True))
    html = tpl.replace("{{LANG}}", lang)
    html = html.replace("/*{{DICT}}*/", dict_js)
    html = html.replace("/*{{CSS}}*/", css)
    html = html.replace("{{ICON}}", icon)
    html = html.replace("/*{{DEVICES}}*/", devs)
    html = html.replace("/*{{JS}}*/", js)
    html += chr(10)
    _PAGE_CACHE[lang] = html
    return html


# ---------------------------------------------------------------------------
# monitor
# ---------------------------------------------------------------------------

MONITOR_STATE = {"hb": 0.0, "started": time.time()}
STOP_EVENT = threading.Event()


def os_release_info():
    """Best-effort host OS identification from /etc/os-release."""
    info = {"id": "", "name": "", "version": "", "pretty": ""}
    try:
        with open("/etc/os-release", "r", encoding="utf-8", errors="replace") as f:
            kv = {}
            for line in f:
                line = line.strip()
                if not line or "=" not in line:
                    continue
                k, v = line.split("=", 1)
                kv[k.strip()] = v.strip().strip('"').strip("'")
            info["id"] = (kv.get("ID") or "").lower()
            info["name"] = kv.get("NAME") or ""
            info["version"] = kv.get("VERSION_ID") or ""
            info["pretty"] = kv.get("PRETTY_NAME") or kv.get("NAME") or ""
    except Exception:
        pass
    return info


def tailscaled_uptime():
    """Seconds since this app's tailscaled process started (0 if unknown)."""
    try:
        pid = read_pid(os.path.join(VAR, "tailscale.pid"))
        if not pid_alive(pid):
            return 0
        with open("/proc/%d/stat" % pid, "r") as f:
            parts = f.read().split()
        start_ticks = int(parts[21])
        with open("/proc/uptime", "r") as f:
            sys_uptime = float(f.read().split()[0])
        hz = os.sysconf(os.sysconf_names["SC_CLK_TCK"])
        return max(0, int(sys_uptime - start_ticks / float(hz)))
    except Exception:
        return 0


def monitor_active():
    return (time.time() - MONITOR_STATE["hb"]) < 10.0


def monitor_loop():
    last_td = 0.0
    last_takeover_try = 0.0
    try:
        with open(MONITOR_PID_FILE, "w", encoding="utf-8") as f:
            f.write(str(os.getpid()))
    except Exception:
        pass
    while not STOP_EVENT.is_set():
        MONITOR_STATE["hb"] = time.time()
        try:
            with open(HEARTBEAT_FILE, "w", encoding="utf-8") as f:
                f.write(str(int(time.time())))
        except Exception:
            pass

        if not DISABLE_MONITOR:
            # Taildrop receive poll (every 5s)
            now = time.time()
            if now - last_td >= 5.0:
                last_td = now
                td = read_json(TAILDROP_CONFIG, {}) or {}
                path = str(td.get("path") or "").strip()
                if path and os.path.isdir(path):
                    rc, out, err = cli(["file", "get", "--conflict=rename", path], timeout=20)
                    if rc != 0:
                        log_msg(T("Taildrop 文件转移失败: ", "zh-CN") + combined(out, err).strip())
                    elif out.strip():
                        log_msg(T("Taildrop 文件转移成功 -> ", "zh-CN") + path)

            # Watchdog: if our own kernel is not running, try to (re)start it.
            if (not os.path.exists(TAILSCALED_SOCK) and not pid_alive(read_pid(os.path.join(VAR, "tailscale.pid")))
                    and now - last_takeover_try >= 8.0):
                last_takeover_try = now
                ctl = os.path.join(APPDEST, "kernel-ctl.sh")
                if os.access(ctl, os.X_OK):
                    env = os.environ.copy()
                    env.update({"TRIM_APPDEST": APPDEST, "TRIM_PKGVAR": VAR})
                    rc, out, err = run_cmd([ctl, "start"], timeout=40, env=env)
                    if rc == 0:
                        log_msg("Kernel started by watchdog")
        STOP_EVENT.wait(2.0)


# ---------------------------------------------------------------------------
# API: status / config / traffic / log / ping
# ---------------------------------------------------------------------------


def api_status():
    rc, out, err = cli(["status", "--json"], timeout=6)
    data = None
    if rc == 0:
        try:
            data = json.loads(out)
            if not isinstance(data, dict):
                data = None
        except Exception:
            data = None
    if data is None:
        txt = combined(out, err)
        data = {
            "BackendState": "Stopped",
            "ConnectError": "",
            "Error": ("exit status %d" % rc) if rc else "invalid status output",
            "SimpleStatus": txt,
        }
    data["MonitorActive"] = monitor_active()
    data["TourDone"] = os.path.exists(TOUR_DONE)
    task = read_json(APPLY_TASK, None)
    if isinstance(task, dict):
        data["Task"] = task
    # Extra summary fields used by the Liquid Glass dashboard
    user = data.get("User")
    if isinstance(user, dict) and user:
        u = user
        if "LoginName" not in u:
            for v in user.values():
                if isinstance(v, dict) and (v.get("LoginName") or v.get("DisplayName")):
                    u = v
                    break
        data["UserLoginName"] = u.get("LoginName") or ""
        data["UserDisplayName"] = u.get("DisplayName") or ""
        data["UserAvatar"] = u.get("ProfilePicURL") or ""
    data["MagicDNSSuffix"] = data.get("MagicDNSSuffix") or (data.get("CurrentTailnet") or {}).get("MagicDNSSuffix") or ""
    data["Uptime"] = tailscaled_uptime()
    try:
        data["RelayRegion"] = (data.get("Self") or {}).get("Relay") or ""
    except Exception:
        pass
    data["CoreVersion"] = core_current()
    data["SelfOSRelease"] = os_release_info()
    return 200, data


DEFAULT_CFG = {
    "auth_key": "",
    "hostname": "",
    "routes": "",
    "advertise_exit": False,
    "exit_node_ip": "",
    "accept_routes": False,
    "shields_up": False,
    "login_server": "",
    "accept_dns": True,
    "ssh": False,
    "disabled": False,
    "relay_enabled": False,
}


def default_hostname():
    try:
        import socket
        return socket.gethostname() or "fnos"
    except Exception:
        return "fnos"


def lan_details():
    """Return [{iface, ip, prefix, cidr, network}] for the default-route interfaces."""
    out_list = []
    try:
        rc, out, err = run_cmd(["ip", "-4", "route", "show", "default"], timeout=3)
        devs = []
        for line in out.splitlines():
            m = re.search(r"\bdev\s+(\S+)", line)
            if m and m.group(1) not in devs:
                devs.append(m.group(1))
        for dev in devs:
            rc, out, err = run_cmd(["ip", "-4", "-o", "addr", "show", "dev", dev], timeout=3)
            for line in out.splitlines():
                m = re.search(r"\binet\s+(\d+\.\d+\.\d+\.\d+)/(\d+)", line)
                if not m:
                    continue
                try:
                    net = ipaddress.ip_interface("%s/%s" % (m.group(1), m.group(2)))
                    n = str(net.network)
                except Exception:
                    continue
                if n.startswith("127."):
                    continue
                out_list.append({"iface": dev, "ip": m.group(1), "prefix": int(m.group(2)),
                                 "cidr": "%s/%s" % (m.group(1), m.group(2)), "network": n})
    except Exception:
        pass
    return out_list


def lan_networks():
    nets = []
    for d in lan_details():
        if d["network"] not in nets:
            nets.append(d["network"])
    return nets


def parse_prefs():
    rc, out, err = cli(["debug", "prefs"], timeout=5)
    if rc == 0:
        try:
            d = json.loads(out)
            if isinstance(d, dict):
                return d
        except Exception:
            pass
    return {}


def api_config_get():
    cfg = dict(DEFAULT_CFG)
    cfg["hostname"] = default_hostname()
    stored = read_json(UI_CONFIG, None)
    if isinstance(stored, dict):
        cfg.update(stored)
    td = read_json(TAILDROP_CONFIG, {}) or {}
    cfg["taildrop_path"] = str(td.get("path") or "") if isinstance(td, dict) else ""
    prefs = parse_prefs()
    if cfg.get("relay_enabled"):
        if not cfg.get("relay_server_port"):
            rp = prefs.get("RelayServerPort")
            if isinstance(rp, int) and rp > 0:
                cfg["relay_server_port"] = str(rp)
            else:
                cfg["relay_server_port"] = ""
        if not cfg.get("relay_endpoints"):
            eps = prefs.get("RelayServerStaticEndpoints")
            if isinstance(eps, list) and eps:
                cfg["relay_endpoints"] = ",".join(str(x) for x in eps)
            else:
                cfg["relay_endpoints"] = ""
    else:
        cfg["relay_server_port"] = str(cfg.get("relay_server_port") or "") if cfg.get("relay_server_port") else ""
        cfg["relay_endpoints"] = str(cfg.get("relay_endpoints") or "") if cfg.get("relay_endpoints") else ""
    cfg["lan"] = lan_networks()
    # normalise types
    out = {
        "accept_dns": bool(cfg.get("accept_dns")),
        "accept_routes": bool(cfg.get("accept_routes", False)),
        "advertise_exit": bool(cfg.get("advertise_exit")),
        "auth_key": str(cfg.get("auth_key") or ""),
        "disabled": bool(cfg.get("disabled")),
        "exit_node_ip": str(cfg.get("exit_node_ip") or ""),
        "hostname": str(cfg.get("hostname") or default_hostname()),
        "lan": cfg["lan"],
        "lan_ips": lan_details(),
        "login_server": str(cfg.get("login_server") or ""),
        "relay_enabled": bool(cfg.get("relay_enabled")),
        "relay_endpoints": str(cfg.get("relay_endpoints") or ""),
        "relay_server_port": str(cfg.get("relay_server_port") or ""),
        "routes": str(cfg.get("routes") or ""),
        "shields_up": bool(cfg.get("shields_up")),
        "ssh": bool(cfg.get("ssh")),
        "taildrop_path": str(cfg.get("taildrop_path") or ""),
    }
    return 200, {"ok": True, "data": out}


def save_ui_config(body, include_relay_detail=True):
    cfg = {
        "auth_key": str(body.get("auth_key") or ""),
        "hostname": str(body.get("hostname") or "").strip() or default_hostname(),
        "routes": str(body.get("routes") or "").strip(),
        "advertise_exit": bool(body.get("advertise_exit")),
        "exit_node_ip": str(body.get("exit_node_ip") or "").strip(),
        "accept_routes": bool(body.get("accept_routes")),
        "shields_up": bool(body.get("shields_up")),
        "login_server": str(body.get("login_server") or "").strip(),
        "accept_dns": bool(body.get("accept_dns")),
        "ssh": bool(body.get("ssh")),
        "disabled": False,
        "relay_enabled": bool(body.get("relay_enabled")),
    }
    if include_relay_detail:
        rp = str(body.get("relay_server_port") or "").strip()
        re_ = str(body.get("relay_endpoints") or "").strip()
        if rp:
            cfg["relay_server_port"] = rp
        if re_:
            cfg["relay_endpoints"] = re_
    write_json(UI_CONFIG, cfg, 0o644)
    return cfg


def api_config_post(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    try:
        save_ui_config(body)
    except Exception as e:
        return 500, {"ok": False, "error": T("保存配置失败: ", lang) + str(e)}
    log_msg(T("配置已保存到: ", lang) + UI_CONFIG)
    return 200, {"ok": True, "data": {"status": "saved"}}


def valid_ip(s):
    try:
        ipaddress.ip_address(str(s).strip())
        return True
    except Exception:
        return False


def valid_cidr(s):
    try:
        ipaddress.ip_network(str(s).strip(), strict=False)
        return True
    except Exception:
        return False


def valid_hostport(s):
    s = str(s).strip()
    m = re.match(r"^\[([0-9a-fA-F:]+)\]:(\d{1,5})$", s)
    if m:
        try:
            ipaddress.IPv6Address(m.group(1))
        except Exception:
            return False
        return 1 <= int(m.group(2)) <= 65535
    if s.count(":") == 1:
        host, port = s.rsplit(":", 1)
        try:
            ipaddress.IPv4Address(host)
        except Exception:
            return False
        return port.isdigit() and 1 <= int(port) <= 65535
    return False


def relay_validate(enabled, port, endpoints, lang, prefix_key=None):
    """Return error string or ''."""
    if enabled:
        try:
            p = int(str(port).strip() or "0")
        except Exception:
            p = 0
        if p < 1024 or p > 65535:
            msg = T("中继端口必须在 1024-65535 之间", lang)
            return (T(prefix_key, lang) if prefix_key else "") + msg
        if endpoints:
            for item in [x.strip() for x in str(endpoints).split(",") if x.strip()]:
                if not valid_hostport(item):
                    msg = T("中继公网地址格式不对: ", lang) + item
                    return (T(prefix_key, lang) if prefix_key else "") + msg
    return ""


def enable_ip_forward():
    try:
        with open("/proc/sys/net/ipv4/ip_forward", "r") as f:
            cur = f.read().strip()
        if cur == "1":
            return None
        with open("/proc/sys/net/ipv4/ip_forward", "w") as f:
            f.write("1")
        return None
    except Exception as e:
        return "could not enable IP forwarding: %s" % e


def build_up_args(body):
    args = ["up"]
    args.append("--accept-routes=" + ("true" if body.get("accept_routes") else "false"))
    args.append("--accept-dns=" + ("true" if body.get("accept_dns") else "false"))
    args.append("--reset")
    login_server = str(body.get("login_server") or "").strip()
    if login_server:
        args.append("--login-server=" + login_server)
    args.append("--shields-up" if body.get("shields_up") else "--shields-up=false")
    if body.get("ssh"):
        args.append("--ssh")
    hostname = str(body.get("hostname") or "").strip() or default_hostname()
    args.append("--hostname=" + hostname)
    auth_key = str(body.get("auth_key") or "").strip()
    if auth_key:
        args.append("--authkey=" + auth_key)
    args.append("--advertise-exit-node" if body.get("advertise_exit") else "--advertise-exit-node=false")
    routes = str(body.get("routes") or "").strip()
    if routes:
        args.append("--advertise-routes=" + routes)
    exit_ip = str(body.get("exit_node_ip") or "").strip()
    if exit_ip:
        args.append("--exit-node=" + exit_ip)
    return args


def run_up_task(task_id, body, lang):
    try:
        log_msg(T("[后台任务] 开始执行配置应用...", lang))
        args = build_up_args(body)
        rc, out, err = cli(args, timeout=900)
        if rc != 0:
            msg = combined(out, err).strip() or ("exit status %d" % rc)
            task_set({"id": task_id, "state": "error", "error": msg, "time": int(time.time())})
            log_msg(T("[后台任务] 配置应用失败: ", lang) + msg)
            return
        log_msg(T("[后台任务] Up 执行成功，等待 3s...", lang))
        time.sleep(3)
        # sync accept-dns
        rc2, o2, e2 = cli(["set", "--accept-dns=" + ("true" if body.get("accept_dns") else "false")], timeout=15)
        warn = ""
        if rc2 == 0:
            log_msg(T("[后台任务] Set DNS 执行成功", lang))
        else:
            warn = combined(o2, e2).strip()
            log_msg(T("同步 accept-dns 失败: ", lang) + warn)
        if body.get("relay_enabled"):
            rp = str(body.get("relay_server_port") or "").strip() or "40000"
            rep = str(body.get("relay_endpoints") or "").strip()
            cli(["set", "--relay-server-port=" + rp, "--relay-server-static-endpoints=" + rep], timeout=15)
        done = {"id": task_id, "state": "done", "time": int(time.time())}
        if warn:
            done["warn"] = warn
        task_set(done)
    except Exception as e:
        task_set({"id": task_id, "state": "error", "error": str(e), "time": int(time.time())})
        log_msg(T("[后台任务] 配置应用失败: ", lang) + str(e))


def api_up(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    routes = str(body.get("routes") or "").strip()
    if routes:
        parts = [x for x in re.split(r"[,;\s]+", routes) if x]
        if not parts or not all(valid_cidr(x) for x in parts):
            return 500, {"ok": False, "error": T("invalid subnet routes format", lang)}
    exit_ip = str(body.get("exit_node_ip") or "").strip()
    if exit_ip and not valid_ip(exit_ip):
        return 500, {"ok": False, "error": T("invalid Exit Node IP", lang)}
    relay_enabled = bool(body.get("relay_enabled"))
    rport = str(body.get("relay_server_port") or "").strip()
    rep = str(body.get("relay_endpoints") or "").strip()
    if relay_enabled:
        if not rport:
            rport = "40000"
        try:
            p = int(rport)
        except Exception:
            p = 0
        if p < 1024 or p > 65535:
            return 400, {"ok": False, "error": T("中继端口必须在 1024-65535 之间", lang)}
        if rep:
            for item in [x.strip() for x in rep.split(",") if x.strip()]:
                if not valid_hostport(item):
                    return 400, {"ok": False, "error": T("中继公网地址格式不对: ", lang) + item}

    try:
        save_ui_config(body)
    except Exception as e:
        return 500, {"ok": False, "error": T("保存配置失败: ", lang) + str(e)}
    log_msg(T("配置已保存到: ", lang) + UI_CONFIG)

    if routes:
        ferr = enable_ip_forward()
        if ferr:
            return 500, {"ok": False, "error": T("failed to enable IP forwarding for subnets: ", lang) + ferr}

    with TASK_LOCK:
        tid = new_task_id()
        task_set({"id": tid, "state": "running", "time": int(time.time())})
    t = threading.Thread(target=run_up_task, args=(tid, dict(body), lang), daemon=True)
    t.start()
    return 200, {"ok": True, "data": {
        "message": T("配置已提交，后台正在应用...", lang), "status": "processing", "task": tid}}


def api_set_dns(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    val = "true" if body.get("accept_dns") else "false"
    rc, out, err = cli(["set", "--accept-dns=" + val], timeout=15)
    if rc != 0:
        msg = combined(out, err).strip() or ("exit status %d" % rc)
        log_msg(T("Set DNS 失败: ", lang) + msg)
        return 500, {"ok": False, "error": T("Set DNS 失败: ", lang) + msg}
    log_msg(T("DNS 设置已更新", lang))
    return 200, {"ok": True, "data": {"message": T("DNS 设置已更新", lang), "status": "ok"}}


def api_set_relay(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    enabled = bool(body.get("relay_enabled"))
    rport = str(body.get("relay_server_port") or "").strip()
    rep = str(body.get("relay_endpoints") or "").strip()
    if enabled and not rport:
        rport = "40000"
    err = relay_validate(enabled, rport, rep, lang, prefix_key="设置对等中继失败: ")
    if err:
        log_msg(err)
        return 500, {"ok": False, "error": err}
    args = ["set", "--relay-server-port=" + (rport if enabled else ""),
            "--relay-server-static-endpoints=" + (rep if enabled else "")]
    rc, out, e = cli(args, timeout=15)
    if rc != 0:
        msg = combined(out, e).strip() or ("exit status %d" % rc)
        err = T("设置对等中继失败: ", lang) + msg
        log_msg(err)
        return 500, {"ok": False, "error": err}
    return 200, {"ok": True, "data": {"status": "ok"}}


def api_set_taildrop(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    path = str(body.get("taildrop_path") or "").strip()
    if not path:
        try:
            os.unlink(TAILDROP_CONFIG)
        except OSError:
            pass
        log_msg(T("Taildrop 路径已清空，监控已关闭", lang))
        return 200, {"ok": True, "data": {"message": T("Taildrop 路径已清空，监控已关闭", lang), "status": "ok"}}
    if not os.path.isdir(path):
        msg = T("Taildrop 目录不存在: ", lang) + path
        log_msg(msg)
        return 500, {"ok": False, "error": msg}
    try:
        write_json(TAILDROP_CONFIG, {"path": path}, 0o644)
    except Exception as e:
        return 500, {"ok": False, "error": T("保存配置失败: ", lang) + str(e)}
    rc, out, err = cli(["file", "get", "--conflict=rename", path], timeout=30)
    if rc != 0:
        log_msg(T("Taildrop 文件转移失败: ", lang) + combined(out, err).strip())
    log_msg(T("Taildrop 路径已更新", lang))
    return 200, {"ok": True, "data": {"message": T("Taildrop 路径已更新", lang), "status": "ok"}}


def api_taildrop_receive(lang):
    td = read_json(TAILDROP_CONFIG, {}) or {}
    path = str(td.get("path") or "").strip() if isinstance(td, dict) else ""
    if not path:
        return 400, {"ok": False, "error": T("Taildrop receive path is not set", lang)}
    if not os.path.isdir(path):
        return 500, {"ok": False, "error": T("Taildrop 目录不存在: ", lang) + path}
    rc, out, err = cli(["file", "get", "--conflict=rename", path], timeout=30)
    if rc != 0:
        return 500, {"ok": False, "error": T("Taildrop 文件转移失败: ", lang) + combined(out, err).strip()}
    return 200, {"ok": True, "data": {
        "message": T("已触发文件接收，请检查目标目录: ", lang) + path, "status": "ok"}}


def api_down(lang):
    def worker():
        log_msg(T("[后台任务] 执行断开连接...", lang))
        cli(["set", "--accept-dns=false"], timeout=10)
        rc, out, err = cli(["down"], timeout=30)
        if rc != 0:
            log_msg(T("执行断开连接失败: ", lang) + combined(out, err).strip())
            return
        log_msg(T("[后台任务] 断开连接成功", lang))
        try:
            os.unlink(UI_CONFIG)
        except OSError:
            pass
    threading.Thread(target=worker, daemon=True).start()
    return 200, {"ok": True, "data": {"status": "processing"}}


def api_logout(lang):
    def worker():
        log_msg(T("[后台任务] 执行退出登录...", lang))
        cli(["set", "--accept-dns=false"], timeout=10)
        rc, out, err = cli(["logout"], timeout=30)
        if rc != 0:
            log_msg(T("执行退出登录失败: ", lang) + combined(out, err).strip())
            return
        log_msg(T("[后台任务] 退出登录成功", lang))
        try:
            os.unlink(UI_CONFIG)
        except OSError:
            pass
    threading.Thread(target=worker, daemon=True).start()
    return 200, {"ok": True, "data": {"status": "processing"}}


def api_ping(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid IP", lang)}
    ip = str(body.get("ip") or "").strip()
    if not valid_ip(ip):
        return 400, {"ok": False, "error": T("Invalid IP", lang)}
    rc, out, err = cli(["ping", "-c", "1", "--timeout=2s", ip], timeout=6)
    output = combined(out, err)
    latency = ""
    via = ""
    success = False
    m = re.search(r"pong from .*? via (.+?) in ([0-9]+(?:\.[0-9]+)?(?:ns|µs|us|ms|s))\b", output)
    if m:
        success = True
        latency = m.group(2)
        raw = m.group(1).strip()
        if raw.startswith("DERP(") and raw.endswith(")"):
            via = raw[5:-1]
        elif raw.startswith("peer-relay(") and raw.endswith(")"):
            via = "peer:" + raw[len("peer-relay("):-1]
        elif raw.startswith("peer(") and raw.endswith(")"):
            via = "peer:" + raw[5:-1]
        else:
            via = ""
    return 200, {"ok": True, "data": {"latency": latency, "output": output, "success": success, "via": via}}


def own_tun_name():
    """Return the TUN interface name used by this app's running tailscaled."""
    if os.environ.get("TSOWN_TUN"):
        return TUN_NAME
    p = read_pid(os.path.join(VAR, "tailscale.pid"))
    if p and pid_alive(p):
        try:
            with open("/proc/%d/cmdline" % p, "rb") as f:
                cmd = f.read().replace(b"\x00", b" ").decode("utf-8", "replace")
            m = re.search(r"--tun(?:=|\s+)([^\s]+)", cmd)
            if m:
                return m.group(1)
        except Exception:
            pass
    return TUN_NAME


def read_iface_bytes():
    rx = tx = 0
    name = own_tun_name()
    base = "/sys/class/net/%s/statistics" % name
    try:
        with open(base + "/rx_bytes") as f:
            rx = int(f.read().strip())
        with open(base + "/tx_bytes") as f:
            tx = int(f.read().strip())
        return rx, tx
    except Exception:
        pass
    try:
        with open("/proc/net/dev", "r") as f:
            for line in f:
                if line.strip().startswith(name + ":"):
                    parts = line.split(":", 1)[1].split()
                    return int(parts[0]), int(parts[8])
    except Exception:
        pass
    return 0, 0


def api_traffic():
    rx_total, tx_total = read_iface_bytes()
    now_ms = int(time.time() * 1000)
    with TRAFFIC_LOCK:
        st = read_json(TRAFFIC_STATE, None)
        rx_rate = 0.0
        tx_rate = 0.0
        if isinstance(st, dict):
            try:
                dt = (now_ms - int(st.get("time") or 0)) / 1000.0
                prx = int(st.get("rx") or 0)
                ptx = int(st.get("tx") or 0)
                if 0.2 <= dt <= 3600 and rx_total >= prx and tx_total >= ptx:
                    rx_rate = (rx_total - prx) / dt
                    tx_rate = (tx_total - ptx) / dt
            except Exception:
                pass
        try:
            write_json(TRAFFIC_STATE, {"rx": rx_total, "tx": tx_total, "time": now_ms}, 0o644)
        except Exception:
            pass
    return 200, {"ok": True, "data": {
        "rx_rate": rx_rate, "rx_total": rx_total, "tx_rate": tx_rate, "tx_total": tx_total}}


def api_log():
    lines = []
    try:
        with open(LOG_FILE, "r", encoding="utf-8", errors="replace") as f:
            lines = f.read().splitlines()
    except Exception:
        lines = []
    tail = lines[-99:]
    tail.reverse()
    return 200, {"ok": True, "data": {"lines": [""] + tail}}


def api_log_clear():
    try:
        with open(LOG_FILE, "w", encoding="utf-8") as f:
            f.write("")
    except Exception as e:
        return 500, {"ok": False, "error": str(e)}
    return 200, {"ok": True, "data": {"status": "cleared"}}


def api_tour(lang):
    try:
        with open(TOUR_DONE, "w", encoding="utf-8") as f:
            f.write("1")
    except Exception as e:
        return 500, {"ok": False, "error": T("保存配置失败: ", lang) + str(e)}
    return 200, {"ok": True, "data": {"status": "ok"}}


def api_lang(body, lang):
    if not isinstance(body, dict):
        return 400, {"ok": False, "error": T("Invalid request body", lang)}
    l = norm_lang(body.get("lang"))
    if not l or body.get("lang") not in LANGS:
        return 400, {"ok": False, "error": T("Invalid language", lang)}
    try:
        with open(UI_LANG, "w", encoding="utf-8") as f:
            f.write(l)
    except Exception as e:
        return 500, {"ok": False, "error": str(e)}
    return 200, {"ok": True, "data": {"lang": l, "status": "ok"}}


# ---------------------------------------------------------------------------
# API: core update
# ---------------------------------------------------------------------------

CORE_STATE = {"state": "idle", "task": "", "target": "", "error": "", "time": 0.0}
CORE_CACHE = {"version": "", "checked_at": 0.0, "error": "", "release": {}, "release_for": "", "release_at": 0.0}
CORE_JUST_UPDATED = {"flag": False}


def version_tuple(v):
    return update_core.parse_version(v) or (0, 0, 0)


def core_check_latest(force=False, timeout=10):
    now = time.time()
    with CORE_LOCK:
        age = now - CORE_CACHE["checked_at"]
        if not force:
            if CORE_CACHE["version"] and age < 600:
                return CORE_CACHE["version"], ""
            if CORE_CACHE["error"] and age < 15:
                return "", CORE_CACHE["error"]
    try:
        latest = update_core.fetch_latest_version(timeout=timeout)
        err = ""
    except Exception as e:
        latest = ""
        err = str(e)
    with CORE_LOCK:
        if latest:
            CORE_CACHE.update({"version": latest, "checked_at": time.time(), "error": ""})
        else:
            CORE_CACHE.update({"version": "", "checked_at": time.time(), "error": err})
    return latest, err


def core_current():
    cur = update_core.current_version(bin_dir())
    return cur or "unknown"


def core_snapshot(lang, force=False):
    latest, cerr = core_check_latest(force=force)
    cur = core_current()
    has_update = bool(latest) and version_tuple(latest) > version_tuple(cur)
    with CORE_LOCK:
        st = dict(CORE_STATE)
        just = CORE_JUST_UPDATED["flag"]
        if st["state"] == "done":
            if not just:
                pass
            CORE_JUST_UPDATED["flag"] = False
        if force and st["state"] == "error" and not has_update:
            CORE_STATE.update({"state": "idle", "error": ""})
            st = dict(CORE_STATE)
    updating = st["state"] == "running"
    state = st["state"]
    if state == "done" and not just:
        state = "idle"
    error = ""
    if st["state"] == "error":
        error = st.get("error") or T("更新失败", lang)
    elif not latest and cerr:
        error = T("检查更新失败", lang)
    rel = None
    if latest:
        now = time.time()
        with CORE_LOCK:
            if CORE_CACHE.get("release_for") == latest and CORE_CACHE.get("release"):
                if not force and (now - float(CORE_CACHE.get("release_at") or 0)) < 1800:
                    rel = dict(CORE_CACHE["release"])
        if rel is None:
            try:
                rel = update_core.fetch_release_info(latest, timeout=10)
            except Exception:
                rel = None
            if rel:
                with CORE_LOCK:
                    CORE_CACHE.update({"release": rel, "release_for": latest, "release_at": time.time()})
    if not rel:
        rel = {
            "repo_url": update_core.REPO_URL,
            "changelog_url": update_core.CHANGELOG_URL,
            "release_url": update_core.REPO_URL + "/releases",
            "release_tag": ("v" + latest) if latest else "",
            "release_date": "",
            "release_notes": [],
        }
    data = {
        "current": cur,
        "latest": latest,
        "has_update": has_update,
        "updating": updating,
        "update_state": state,
        "just_updated": bool(just and state == "done"),
        "error": error,
        "repo_url": rel.get("repo_url") or update_core.REPO_URL,
        "changelog_url": rel.get("changelog_url") or update_core.CHANGELOG_URL,
        "release_url": rel.get("release_url") or (update_core.REPO_URL + "/releases"),
        "release_tag": rel.get("release_tag") or (("v" + latest) if latest else ""),
        "release_date": rel.get("release_date") or "",
        "release_notes": rel.get("release_notes") or [],
    }
    return 200, {"ok": True, "data": data}


def core_update_worker(task_id, target):
    lang = "zh-CN"
    try:
        log_msg("开始更新内核: %s -> %s" % (core_current(), target))
        update_core.install_version(target, VAR, log=lambda s: log_msg(s))
        ok, err = update_core.restart_kernel(APPDEST, VAR)
        if not ok:
            raise RuntimeError(err or "restart tailscaled failed")
        with CORE_LOCK:
            CORE_STATE.update({"state": "done", "target": target, "error": "", "time": time.time()})
            CORE_JUST_UPDATED["flag"] = True
            CORE_CACHE.update({"version": target, "checked_at": time.time(), "error": ""})
        log_msg("内核已更新到 %s，Tailscale 已重启" % target)
    except Exception as e:
        with CORE_LOCK:
            CORE_STATE.update({"state": "error", "error": str(e), "time": time.time()})
        log_msg("更新内核失败: %s" % e)


def api_core_get(query, lang):
    force = query.get("refresh", [""])[0] in ("1", "true", "yes")
    return core_snapshot(lang, force=force)


def api_core_update(lang):
    with CORE_LOCK:
        if CORE_STATE["state"] == "running":
            return 200, {"ok": True, "data": {"task": CORE_STATE.get("task") or "", "status": "processing"}}
    latest, cerr = core_check_latest(force=True)
    if not latest:
        return 400, {"ok": False, "error": T("检查更新失败", lang)}
    cur = core_current()
    if version_tuple(latest) <= version_tuple(cur):
        with CORE_LOCK:
            CORE_STATE.update({"state": "idle", "error": ""})
        return 200, {"ok": True, "data": {"status": "latest", "current": cur, "latest": latest}}
    with TASK_LOCK:
        tid = new_task_id()
    with CORE_LOCK:
        CORE_STATE.update({"state": "running", "task": tid, "target": latest, "error": "", "time": time.time()})
        CORE_JUST_UPDATED["flag"] = False
    threading.Thread(target=core_update_worker, args=(tid, latest), daemon=True).start()
    return 200, {"ok": True, "data": {"task": tid, "status": "processing"}}


# ---------------------------------------------------------------------------
# HTTP handler
# ---------------------------------------------------------------------------

GET_ROUTES = {"/status", "/config", "/traffic", "/log", "/core"}
POST_ROUTES = {"/config", "/up", "/down", "/logout", "/set-dns", "/set-relay", "/set-taildrop",
               "/ping", "/taildrop/receive", "/log/clear", "/tour", "/lang", "/core/update"}


class BaseHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    server_version = "TailscaleOwn/1.0"

    def address_string(self):
        try:
            if isinstance(self.client_address, tuple) and self.client_address:
                return str(self.client_address[0])
        except Exception:
            pass
        return "unix"

    def log_message(self, fmt, *args):
        try:
            server_log(self.address_string() + " " + (fmt % args if args else fmt))
        except Exception:
            pass

    def _send(self, code, body, ctype, extra=None, head_only=False):
        try:
            self.send_response(code)
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
            if extra:
                for k, v in extra.items():
                    self.send_header(k, v)
            self.end_headers()
            if not head_only and body:
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError, OSError):
            pass

    def _send_json(self, code, obj, lang="zh-CN", head_only=False):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self._send(code, body, "application/json", {"Cache-Control": "no-cache"}, head_only)

    def _sub_path(self):
        raw = urlsplit(self.path).path
        if raw == PREFIX or raw == PREFIX + "/":
            return "/", {}
        if raw.startswith(PREFIX + "/"):
            raw = raw[len(PREFIX):]
        q = parse_qs(urlsplit(self.path).query)
        return raw or "/", q

    def _read_body(self):
        try:
            n = int(self.headers.get("Content-Length") or 0)
        except Exception:
            n = 0
        if n <= 0:
            return None, None
        if n > 2 * 1024 * 1024:
            return None, "too large"
        data = self.rfile.read(n)
        try:
            return json.loads(data.decode("utf-8")), None
        except Exception:
            return None, "invalid"

    def _dispatch(self, method, head_only=False):
        path, query = self._sub_path()
        lang = req_lang(self.headers)
        try:
            if method in ("GET", "HEAD"):
                if path in ("/", "/index.html", "/index.cgi"):
                    html = render_page(lang).encode("utf-8")
                    self._send(200, html, "text/html; charset=utf-8",
                               {"Cache-Control": "no-cache", "Content-Language": lang}, head_only)
                    return
                if path == "/favicon.ico":
                    self._send(204, b"", "image/x-icon", head_only=head_only)
                    return
                if path.startswith("/api/"):
                    sub = path[4:]
                    if sub not in GET_ROUTES:
                        if sub in POST_ROUTES:
                            self._send_json(405, {"ok": False, "error": T("Method not allowed", lang)}, lang, head_only)
                        else:
                            self._send_json(404, {"ok": False, "error": T("Endpoint not found: ", lang) + sub}, lang, head_only)
                        return
                    self._handle_get(sub, query, lang, head_only)
                    return
                self._send(404, b"not found\n", "text/plain; charset=utf-8", head_only=head_only)
                return

            if method == "POST":
                if not path.startswith("/api/"):
                    self._send(404, b"not found\n", "text/plain; charset=utf-8")
                    return
                sub = path[4:]
                if sub not in POST_ROUTES:
                    if sub in GET_ROUTES:
                        self._send_json(405, {"ok": False, "error": T("Method not allowed", lang)}, lang)
                    else:
                        self._send_json(404, {"ok": False, "error": T("Endpoint not found: ", lang) + sub}, lang)
                    return
                body, berr = self._read_body()
                if sub not in ("/down", "/logout", "/log/clear", "/taildrop/receive", "/tour", "/core/update"):
                    if berr or body is None:
                        self._send_json(400, {"ok": False, "error": T("Invalid request body", lang)}, lang)
                        return
                self._handle_post(sub, body, lang)
                return

            self._send_json(405, {"ok": False, "error": T("Method not allowed", lang)}, lang)
        except Exception as e:
            server_log("ERROR %s %s: %s\n%s" % (method, path, e, traceback.format_exc()))
            try:
                self._send_json(500, {"ok": False, "error": str(e)}, lang)
            except Exception:
                pass

    def _handle_get(self, sub, query, lang, head_only=False):
        if sub == "/status":
            code, obj = api_status()
        elif sub == "/config":
            code, obj = api_config_get()
        elif sub == "/traffic":
            code, obj = api_traffic()
        elif sub == "/log":
            code, obj = api_log()
        elif sub == "/core":
            code, obj = api_core_get(query, lang)
        else:
            code, obj = 404, {"ok": False, "error": T("Endpoint not found: ", lang) + sub}
        self._send_json(code, obj, lang, head_only)

    def _handle_post(self, sub, body, lang):
        if sub == "/config":
            code, obj = api_config_post(body, lang)
        elif sub == "/up":
            code, obj = api_up(body, lang)
        elif sub == "/down":
            code, obj = api_down(lang)
        elif sub == "/logout":
            code, obj = api_logout(lang)
        elif sub == "/set-dns":
            code, obj = api_set_dns(body, lang)
        elif sub == "/set-relay":
            code, obj = api_set_relay(body, lang)
        elif sub == "/set-taildrop":
            code, obj = api_set_taildrop(body, lang)
        elif sub == "/ping":
            code, obj = api_ping(body, lang)
        elif sub == "/taildrop/receive":
            code, obj = api_taildrop_receive(lang)
        elif sub == "/log/clear":
            code, obj = api_log_clear()
        elif sub == "/tour":
            code, obj = api_tour(lang)
        elif sub == "/lang":
            code, obj = api_lang(body, lang)
        elif sub == "/core/update":
            code, obj = api_core_update(lang)
        else:
            code, obj = 404, {"ok": False, "error": T("Endpoint not found: ", lang) + sub}
        self._send_json(code, obj, lang)

    def do_GET(self):
        self._dispatch("GET")

    def do_HEAD(self):
        self._dispatch("HEAD", head_only=True)

    def do_POST(self):
        self._dispatch("POST")

    def do_PUT(self):
        self._dispatch("PUT")

    def do_DELETE(self):
        self._dispatch("DELETE")

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header("Allow", "GET, HEAD, POST, OPTIONS")
        self.send_header("Content-Length", "0")
        self.end_headers()


class ThreadingHTTPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    daemon_threads = True
    allow_reuse_address = True


class ThreadingUnixServer(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True


def parse_listen(addr):
    if ":" in addr:
        host, port = addr.rsplit(":", 1)
        return host or "127.0.0.1", int(port)
    return "127.0.0.1", int(addr)


def main():
    try:
        os.makedirs(VAR, exist_ok=True)
    except OSError:
        pass
    threading.Thread(target=monitor_loop, daemon=True).start()

    servers = []
    if LISTEN_ADDR:
        host, port = parse_listen(LISTEN_ADDR)
        srv = ThreadingHTTPServer((host, port), BaseHandler)
        servers.append(srv)
        server_log("dev server listening on http://%s:%d (var=%s)" % (host, port, VAR))
    if not LISTEN_ADDR or os.environ.get("TSOWN_UNIX_SOCK"):
        try:
            if os.path.exists(SOCK_PATH):
                os.unlink(SOCK_PATH)
        except OSError:
            pass
        usrv = ThreadingUnixServer(SOCK_PATH, BaseHandler)
        try:
            os.chmod(SOCK_PATH, 0o660)
        except OSError:
            pass
        servers.append(usrv)
        server_log("unix server listening on %s" % SOCK_PATH)

    for srv in servers:
        threading.Thread(target=srv.serve_forever, kwargs={"poll_interval": 0.2}, daemon=True).start()

    def on_signal(signum, frame):
        STOP_EVENT.set()

    signal.signal(signal.SIGTERM, on_signal)
    signal.signal(signal.SIGINT, on_signal)
    while not STOP_EVENT.is_set():
        STOP_EVENT.wait(1)
    for srv in servers:
        try:
            srv.shutdown()
            srv.server_close()
        except Exception:
            pass
    try:
        os.unlink(SOCK_PATH)
    except OSError:
        pass
    try:
        os.unlink(MONITOR_PID_FILE)
    except OSError:
        pass


if __name__ == "__main__":
    main()
