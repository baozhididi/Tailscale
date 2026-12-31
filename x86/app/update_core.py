#!/usr/bin/env python3
"""Fetch and install official stable Tailscale core binaries (tailscale + tailscaled).

Used by the app's settings page (via server.py) and by update-core.sh.
Only uses the Python standard library.
"""
import hashlib
import html
import json
import os
import platform
import re
import shutil
import subprocess
import sys
import tarfile
import urllib.request

STABLE_URL = "https://pkgs.tailscale.com/stable/"
REPO = "tailscale/tailscale"
REPO_URL = "https://github.com/tailscale/tailscale"
CHANGELOG_URL = "https://tailscale.com/changelog"
GITHUB_API = "https://api.github.com/repos/" + REPO
UA = "tailscale-updater/1.0"


def arch_name():
    m = platform.machine().lower()
    if m in ("x86_64", "amd64"):
        return "amd64"
    if m in ("aarch64", "arm64"):
        return "arm64"
    if m.startswith("arm"):
        return "arm"
    if m in ("i386", "i686"):
        return "386"
    return m


def parse_version(v):
    m = re.match(r"^v?(\d+)\.(\d+)\.(\d+)", str(v or "").strip())
    if not m:
        return None
    return tuple(int(x) for x in m.groups())


def _get(url, timeout=20):
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return urllib.request.urlopen(req, timeout=timeout)


def fetch_latest_version(arch=None, timeout=20):
    arch = arch or arch_name()
    with _get(STABLE_URL, timeout=timeout) as r:
        html = r.read().decode("utf-8", "replace")
    pat = re.compile(r"tailscale_(\d+\.\d+\.\d+)_" + re.escape(arch) + r"\.tgz")
    vers = sorted(set(pat.findall(html)), key=lambda v: parse_version(v))
    if not vers:
        raise RuntimeError("no tailscale package found on stable page for %s" % arch)
    return vers[-1]


def current_version(bin_dir):
    exe = os.path.join(bin_dir, "tailscale")
    if os.access(exe, os.X_OK):
        try:
            out = subprocess.run([exe, "version"], capture_output=True, text=True, timeout=10).stdout
            lines = out.strip().splitlines()
            v = lines[0].strip().split()[0] if lines else ""
            if parse_version(v):
                return ".".join(str(x) for x in parse_version(v))
        except Exception:
            pass
    return ""


def _get_json(url, timeout=12):
    req = urllib.request.Request(url, headers={
        "User-Agent": UA,
        "Accept": "application/vnd.github+json",
    })
    with urllib.request.urlopen(req, timeout=timeout) as r:
        return json.loads(r.read().decode("utf-8", "replace"))


def _strip_html(s):
    s = re.sub(r"<[^>]+>", " ", s)
    s = html.unescape(s)
    return re.sub(r"\s+", " ", s).strip()


def fetch_changelog_notes(version, limit=5, timeout=15):
    """Extract bullet highlights for a Tailscale version from the official changelog."""
    if not version:
        return []
    with _get(CHANGELOG_URL, timeout=timeout) as r:
        page = r.read().decode("utf-8", "replace")
    m = re.search(r"Tailscale v" + re.escape(str(version)) + r"\b", page)
    if not m:
        return []
    seg = page[m.start():m.start() + 20000]
    m2 = re.search(r"<h3[^>]*class=\"changelog-title[^\"]*\"[^>]*>\s*Tailscale v", seg[10:])
    if m2:
        seg = seg[:m2.start() + 10]
    notes = []
    plat = ""
    for tok in re.finditer(r"<h5[^>]*>(.*?)</h5>|<li[^>]*>(.*?)</li>", seg, re.S):
        if tok.group(1) is not None:
            plat = _strip_html(tok.group(1))
        else:
            txt = _strip_html(tok.group(2))
            if txt:
                notes.append((plat + "：" if plat else "") + txt)
                if len(notes) >= limit:
                    break
    return notes


def fetch_release_info(version="", timeout=12):
    """Fetch release metadata from GitHub + a short highlight list from the changelog."""
    info = {
        "repo_url": REPO_URL,
        "changelog_url": CHANGELOG_URL,
        "release_url": REPO_URL + "/releases",
        "release_tag": "",
        "release_date": "",
        "release_notes": [],
    }
    tag = ("v" + str(version)) if version else ""
    data = None
    if tag:
        try:
            data = _get_json(GITHUB_API + "/releases/tags/" + tag, timeout=timeout)
        except Exception:
            data = None
    if not isinstance(data, dict):
        try:
            rels = _get_json(GITHUB_API + "/releases?per_page=1", timeout=timeout)
            data = rels[0] if isinstance(rels, list) and rels else None
        except Exception:
            data = None
    if isinstance(data, dict):
        info["release_tag"] = data.get("tag_name") or tag
        info["release_url"] = data.get("html_url") or info["release_url"]
        info["release_date"] = (data.get("published_at") or "")[:10]
    ver = (info["release_tag"] or tag).lstrip("v")
    try:
        info["release_notes"] = fetch_changelog_notes(ver, timeout=timeout)
    except Exception:
        info["release_notes"] = []
    return info


def fetch_sha256(url, timeout=20):
    with _get(url, timeout=timeout) as r:
        text = r.read().decode("utf-8", "replace")
    m = re.search(r"\b([0-9a-fA-F]{64})\b", text)
    return m.group(1).lower() if m else ""


def install_version(version, var_dir, arch=None, log=None):
    """Download, verify and install tailscale + tailscaled into var_dir/core/bin."""
    arch = arch or arch_name()
    pv = parse_version(version)
    if not pv:
        raise RuntimeError("invalid version: %r" % version)
    version = ".".join(str(x) for x in pv)
    log = log or (lambda s: None)
    base = "https://pkgs.tailscale.com/stable/tailscale_%s_%s.tgz" % (version, arch)
    core_dir = os.path.join(var_dir, "core", "bin")
    tmp_dir = os.path.join(var_dir, "tmp")
    os.makedirs(core_dir, exist_ok=True)
    os.makedirs(tmp_dir, exist_ok=True)

    expected = fetch_sha256(base + ".sha256")
    if not expected:
        raise RuntimeError("failed to fetch sha256 for %s" % base)

    tgz = os.path.join(tmp_dir, "tailscale_%s_%s.tgz" % (version, arch))
    h = hashlib.sha256()
    log("Downloading %s" % base)
    with _get(base, timeout=60) as r, open(tgz, "wb") as f:
        while True:
            chunk = r.read(256 * 1024)
            if not chunk:
                break
            f.write(chunk)
            h.update(chunk)
    actual = h.hexdigest()
    if actual.lower() != expected.lower():
        try:
            os.unlink(tgz)
        except OSError:
            pass
        raise RuntimeError("sha256 mismatch: got %s, want %s" % (actual, expected))

    names = {"tailscale": None, "tailscaled": None}
    with tarfile.open(tgz, "r:gz") as tf:
        for m in tf.getmembers():
            if not m.isfile():
                continue
            parts = [p for p in m.name.split("/") if p]
            if not parts:
                continue
            bn = parts[-1]
            if bn in names and (len(parts) == 2 or names[bn] is None or names[bn].name.count("/") > 1):
                names[bn] = m
        for bn in ("tailscale", "tailscaled"):
            if not names[bn]:
                raise RuntimeError("missing %s in archive" % bn)
            tmp_out = os.path.join(tmp_dir, bn + ".new")
            src = tf.extractfile(names[bn])
            with open(tmp_out, "wb") as dst:
                shutil.copyfileobj(src, dst, 1024 * 1024)
            os.chmod(tmp_out, 0o755)
            cur = os.path.join(core_dir, bn)
            if os.path.exists(cur):
                try:
                    shutil.copy2(cur, os.path.join(core_dir, bn + ".prev"))
                except OSError:
                    pass
            os.replace(tmp_out, cur)
    try:
        os.unlink(tgz)
    except OSError:
        pass
    log("Installed Tailscale core %s (%s) to %s" % (version, arch, core_dir))
    return version


def restart_kernel(app_dest, var_dir, timeout=90):
    script = os.path.join(app_dest, "kernel-ctl.sh")
    if not os.access(script, os.X_OK):
        return False, "kernel-ctl.sh not found: %s" % script
    env = os.environ.copy()
    env.update({"TRIM_APPDEST": app_dest, "TRIM_PKGVAR": var_dir})
    env.setdefault("TSOWN_ORIG_VAR", "/vol1/@appdata/tailscale.server")
    try:
        p = subprocess.run([script, "restart"], env=env, capture_output=True, text=True, timeout=timeout)
        if p.returncode == 0:
            return True, ""
        return False, (p.stderr or p.stdout or ("exit status %d" % p.returncode)).strip()
    except Exception as e:
        return False, str(e)


def main(argv):
    import argparse
    ap = argparse.ArgumentParser(description="Update the Tailscale core (official stable).")
    ap.add_argument("version", nargs="?", help="target version, e.g. 1.106.6 (default: latest stable)")
    ap.add_argument("--no-restart", action="store_true", help="do not restart tailscaled")
    ap.add_argument("--check", action="store_true", help="only print current and latest versions")
    ap.add_argument("--var-dir", default=os.environ.get("TRIM_PKGVAR") or os.environ.get("TSOWN_VAR") or "/vol1/@appdata/tailscale.server")
    ap.add_argument("--app-dest", default=os.environ.get("TRIM_APPDEST") or os.environ.get("TSOWN_APPDEST") or "/vol1/@appcenter/tailscale.server")
    a = ap.parse_args(argv)
    var_dir, app_dest = a.var_dir, a.app_dest
    core_dir = os.path.join(var_dir, "core", "bin")
    bindir = core_dir if os.path.exists(os.path.join(core_dir, "tailscale")) else os.path.join(app_dest, "bin")
    cur = current_version(bindir)
    try:
        latest = fetch_latest_version()
    except Exception as e:
        print("check failed: %s" % e, file=sys.stderr)
        if a.check:
            return 1
        latest = ""
    if a.check:
        print("current: %s" % (cur or "unknown"))
        print("latest:  %s" % (latest or "unknown"))
        return 0
    target = ".".join(str(x) for x in parse_version(a.version)) if a.version else latest
    if not target:
        print("cannot determine target version", file=sys.stderr)
        return 1
    if cur and parse_version(cur) == parse_version(target) and os.path.exists(os.path.join(core_dir, "tailscaled")):
        print("already at %s" % target)
        if not a.no_restart:
            restart_kernel(app_dest, var_dir)
        return 0
    log = lambda s: print(s, flush=True)
    try:
        install_version(target, var_dir, log=log)
    except Exception as e:
        print("update failed: %s" % e, file=sys.stderr)
        return 1
    if not a.no_restart:
        ok, err = restart_kernel(app_dest, var_dir)
        if not ok:
            print("core installed, but restarting tailscaled failed: %s" % err, file=sys.stderr)
            return 2
        log("Tailscale kernel restarted")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
