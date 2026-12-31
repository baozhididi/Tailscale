#!/bin/bash
# Tailscale kernel (tailscaled) manager.
# Usage: kernel-ctl.sh {start|stop|restart|status}
set -u

APPNAME="tailscale.server"
APPDEST="${TRIM_APPDEST:-/vol1/@appcenter/${APPNAME}}"
VAR_DIR="${TRIM_PKGVAR:-/vol1/@appdata/${APPNAME}}"
LOG_FILE="${VAR_DIR}/tailscale.log"
PID_FILE="${VAR_DIR}/tailscale.pid"
SOCKET_FILE="${VAR_DIR}/tailscaled.sock"
STATE_FILE="${VAR_DIR}/tailscaled.state"
CORE_DIR="${VAR_DIR}/core/bin"
TUN_NAME="${TSOWN_TUN:-tailscale0}"
ORIG_VAR="${TSOWN_ORIG_VAR:-/vol1/@appdata/tailscale.server}"
ORIG_PID="${ORIG_VAR}/tailscale.pid"
BACKUP_RESOLV="/etc/resolv.conf.tailscale.bak"

mkdir -p "${VAR_DIR}" 2>/dev/null || true

log_msg() {
    echo "$(date '+%Y-%m-%d %H:%M:%S') - $1" >> "${LOG_FILE}"
}

pid_of_file() {
    local f="$1" p
    [ -r "${f}" ] || return 1
    p=$(head -n 1 "${f}" 2>/dev/null | tr -d '[:space:]')
    case "${p}" in ''|*[!0-9]*) return 1 ;; esac
    kill -0 "${p}" 2>/dev/null || return 1
    echo "${p}"
}

resolve_bin_dir() {
    if [ -x "${CORE_DIR}/tailscaled" ] && [ -x "${CORE_DIR}/tailscale" ]; then
        echo "${CORE_DIR}"
    else
        echo "${APPDEST}/bin"
    fi
}

# 原版应用的 tailscaled 是否仍在运行（它可能正在管理 /etc/resolv.conf，此时不要动 DNS 配置）
orig_tailscaled_running() {
    local p
    p=$(pid_of_file "${ORIG_PID}") || return 1
    [ -n "${p}" ] || return 1
    [ "${p}" = "$(pid_of_file "${PID_FILE}" 2>/dev/null)" ] && return 1
    tr '\0' ' ' < "/proc/${p}/cmdline" 2>/dev/null | grep -q 'tailscaled'
}

# 仅修复本应用/旧版本可能留下的损坏 /etc/resolv.conf，不主动接管系统 DNS。
resolv_conf_usable() {
    local ns
    ns=$(grep -E '^[[:space:]]*nameserver[[:space:]]+' /etc/resolv.conf 2>/dev/null | awk '{print $2}')
    [ -n "${ns}" ] || return 1
    echo "${ns}" | grep -qv '^100\.100\.100\.100$'
}

tailscaled_running() {
    pid_of_file "${PID_FILE}" >/dev/null 2>&1
}

restore_via_systemd_resolved() {
    local target
    if [ -s /run/systemd/resolve/stub-resolv.conf ]; then
        target="/run/systemd/resolve/stub-resolv.conf"
    elif [ -s /run/systemd/resolve/resolv.conf ]; then
        target="/run/systemd/resolve/resolv.conf"
    else
        return 1
    fi
    rm -f /etc/resolv.conf
    if ln -s "${target}" /etc/resolv.conf && [ -s /etc/resolv.conf ]; then
        log_msg "Repointed /etc/resolv.conf to ${target}"
        return 0
    fi
    log_msg "WARNING: failed to link /etc/resolv.conf to ${target}"
    rm -f /etc/resolv.conf
    return 1
}

restore_via_resolvconf() {
    [ -s /run/resolvconf/resolv.conf ] || return 1
    rm -f /etc/resolv.conf
    if ln -s /run/resolvconf/resolv.conf /etc/resolv.conf && [ -s /etc/resolv.conf ]; then
        log_msg "Repointed /etc/resolv.conf to resolvconf"
        return 0
    fi
    log_msg "WARNING: failed to link /etc/resolv.conf to resolvconf"
    rm -f /etc/resolv.conf
    return 1
}

restore_via_networkmanager() {
    [ -s /run/NetworkManager/resolv.conf ] || return 1
    rm -f /etc/resolv.conf
    if cp -a /run/NetworkManager/resolv.conf /etc/resolv.conf && [ -s /etc/resolv.conf ]; then
        log_msg "Restored /etc/resolv.conf from NetworkManager runtime file"
        return 0
    fi
    log_msg "WARNING: failed to copy NetworkManager runtime file"
    rm -f /etc/resolv.conf
    return 1
}

restore_from_backup() {
    [ -s "${BACKUP_RESOLV}" ] || return 1
    rm -f /etc/resolv.conf
    if cp -a "${BACKUP_RESOLV}" /etc/resolv.conf && [ -s /etc/resolv.conf ]; then
        log_msg "Restored /etc/resolv.conf from tailscale backup"
        rm -f "${BACKUP_RESOLV}"
        return 0
    fi
    log_msg "WARNING: failed to restore /etc/resolv.conf from tailscale backup"
    rm -f /etc/resolv.conf
    return 1
}

repair_resolv_conf() {
    local arch

    if orig_tailscaled_running; then
        return 0
    fi

    if [ -L /etc/resolv.conf ]; then
        if [ -s /etc/resolv.conf ]; then
            return 0
        fi
        log_msg "Detected dangling /etc/resolv.conf symlink, repairing"
    elif [ -s /etc/resolv.conf ]; then
        if tailscaled_running; then
            return 0
        fi
        if resolv_conf_usable; then
            return 0
        fi
        log_msg "Detected unusable /etc/resolv.conf, repairing"
    else
        log_msg "Detected missing or empty /etc/resolv.conf, repairing"
    fi

    arch="$(uname -m 2>/dev/null || echo unknown)"

    if restore_via_systemd_resolved; then
        return 0
    fi

    case "${arch}" in
        aarch64|arm64)
            if restore_via_networkmanager; then return 0; fi
            if restore_via_resolvconf; then return 0; fi
            ;;
        *)
            if restore_via_resolvconf; then return 0; fi
            if restore_via_networkmanager; then return 0; fi
            ;;
    esac

    if restore_from_backup; then
        return 0
    fi

    log_msg "WARNING: cannot repair /etc/resolv.conf: no usable DNS source"
}

status_kernel() {
    pid_of_file "${PID_FILE}" >/dev/null 2>&1
}

parse_udp_port() {
    UDP_PORT=""
    UDP_PORT_INVALID=""
    local raw
    if [ "${wizard_udp_port+set}" = "set" ]; then
        raw="${wizard_udp_port}"
    elif [ -r "${VAR_DIR}/udp_port" ]; then
        raw="$(cat "${VAR_DIR}/udp_port" 2>/dev/null | tr -d '[:space:]')"
    else
        raw=""
    fi
    case "${raw}" in
        '') ;;
        *[!0-9]*) UDP_PORT_INVALID="${raw}" ;;
        *)
            if [ ${#raw} -le 5 ]; then
                local n=$((10#${raw}))
                if [ "${n}" -eq 0 ]; then
                    :
                elif [ "${n}" -ge 1024 ] && [ "${n}" -le 65535 ]; then
                    UDP_PORT="${n}"
                else
                    UDP_PORT_INVALID="${raw}"
                fi
            else
                UDP_PORT_INVALID="${raw}"
            fi
            ;;
    esac
}

wait_for_socket() {
    local i=0
    while [ ! -S "${SOCKET_FILE}" ] && [ "${i}" -lt 15 ]; do
        sleep 1
        i=$((i + 1))
    done
    [ -S "${SOCKET_FILE}" ]
}

start_kernel() {
    repair_resolv_conf

    if status_kernel; then
        log_msg "Tailscale kernel is already running"
        return 0
    fi

    local bin_dir
    bin_dir=$(resolve_bin_dir)
    if [ ! -x "${bin_dir}/tailscaled" ]; then
        log_msg "ERROR: tailscaled binary not found in ${bin_dir}"
        return 1
    fi

    parse_udp_port
    log_msg "Starting Tailscale kernel (${bin_dir}/tailscaled) ..."
    if [ -n "${UDP_PORT}" ]; then
        log_msg "Using configured UDP port: ${UDP_PORT}"
    else
        log_msg "Using automatic UDP port"
    fi
    if [ -n "${UDP_PORT_INVALID}" ]; then
        log_msg "WARNING: invalid UDP port '${UDP_PORT_INVALID}' from app settings, using automatic port"
    fi

    if ! ip link show "${TUN_NAME}" >/dev/null 2>&1; then
        log_msg "Creating ${TUN_NAME} device..."
        ip tuntap add dev "${TUN_NAME}" mode tun >> "${LOG_FILE}" 2>&1 || true
        ip link set dev "${TUN_NAME}" up >> "${LOG_FILE}" 2>&1 || true
    fi

    rm -f "${SOCKET_FILE}"
    local base_args=("${bin_dir}/tailscaled" "--socket=${SOCKET_FILE}" "--state=${STATE_FILE}" "--tun=${TUN_NAME}")
    if [ -n "${UDP_PORT}" ]; then
        nohup "${base_args[@]}" "--port=${UDP_PORT}" >> "${LOG_FILE}" 2>&1 &
    else
        nohup "${base_args[@]}" >> "${LOG_FILE}" 2>&1 &
    fi
    echo -n "$!" > "${PID_FILE}"
    log_msg "Tailscale daemon started with PID: $!"

    if ! wait_for_socket && [ -n "${UDP_PORT}" ]; then
        log_msg "ERROR: tailscaled not ready with port ${UDP_PORT}, retrying with automatic port"
        local oldpid
        oldpid=$(head -n 1 "${PID_FILE}" 2>/dev/null | tr -d '[:space:]')
        if [ -n "${oldpid}" ] && kill -0 "${oldpid}" 2>/dev/null; then
            kill -KILL "${oldpid}" 2>/dev/null || true
        fi
        rm -f "${PID_FILE}" "${SOCKET_FILE}"
        nohup "${base_args[@]}" >> "${LOG_FILE}" 2>&1 &
        echo -n "$!" > "${PID_FILE}"
        log_msg "Tailscale daemon restarted with PID: $! (automatic UDP port)"
    fi

    if [ ! -S "${SOCKET_FILE}" ]; then
        log_msg "ERROR: tailscaled socket not ready after 15s"
        return 1
    fi
    return 0
}

stop_kernel() {
    repair_resolv_conf
    local p
    if p=$(pid_of_file "${PID_FILE}"); then
        log_msg "Stopping Tailscale kernel (pid ${p})..."
        kill -TERM "${p}" 2>/dev/null || true
        local i=0
        while kill -0 "${p}" 2>/dev/null && [ "${i}" -lt 10 ]; do
            sleep 1
            i=$((i + 1))
        done
        if kill -0 "${p}" 2>/dev/null; then
            log_msg "Sending KILL signal..."
            kill -KILL "${p}" 2>/dev/null || true
            sleep 1
        fi
    fi
    rm -f "${PID_FILE}" "${SOCKET_FILE}"
    repair_resolv_conf
    return 0
}

case "${1:-}" in
    start)
        start_kernel
        exit $?
        ;;
    stop)
        stop_kernel
        exit 0
        ;;
    restart)
        stop_kernel
        sleep 1
        start_kernel
        exit $?
        ;;
    status)
        if status_kernel; then
            echo "Tailscale kernel is running"
            exit 0
        fi
        echo "Tailscale kernel is not running"
        exit 3
        ;;
    *)
        echo "Usage: $0 {start|stop|restart|status}" >&2
        exit 1
        ;;
esac
