(function(){
'use strict';
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
function esc(s){ return String(s == null ? '' : s).replace(/[&<>']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;',"'":'&#39;'}[c])); }

/* ---------- icons ---------- */
const I = {
  gauge: '<path d="M12 14l4-4"/><path d="M3.5 17a9 9 0 1 1 17 0"/><circle cx="12" cy="14" r="1.4"/>',
  devices: '<rect x="2" y="4" width="14" height="10" rx="2"/><rect x="16" y="9" width="6" height="11" rx="2"/><path d="M6 18h6"/>',
  topo: '<circle cx="12" cy="12" r="2.4"/><circle cx="4" cy="6" r="1.6"/><circle cx="20" cy="6" r="1.6"/><circle cx="5" cy="19" r="1.6"/><circle cx="19" cy="19" r="1.6"/><path d="M10 10.5 5.3 7M14 10.5 18.7 7M10 13.8 6 17.6M14 13.8 18 17.6"/>',
  settings: '<path d="M4 6h10M18 6h2M4 12h2M10 12h10M4 18h8M16 18h4"/><circle cx="16" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="14" cy="18" r="2"/>',
  logs: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
  copy: '<rect x="9" y="9" width="11" height="11" rx="2"/><path d="M5 15V6a2 2 0 0 1 2-2h9"/>',
  check: '<path d="M4 12.5 9.5 18 20 6.5"/>',
  pencil: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  down: '<path d="M12 4v14"/><path d="m6 12 6 6 6-6"/>',
  up: '<path d="M12 20V6"/><path d="m6 12 6-6 6 6"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 9-9M17 6l3 3M14 9l2 2"/>',
  power: '<path d="M12 3v9"/><path d="M6.5 6.5a8 8 0 1 0 11 0"/>',
  refresh: '<path d="M20 11a8 8 0 0 0-14.5-4M4 4v4h4M4 13a8 8 0 0 0 14.5 4M20 20v-4h-4"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  moon: '<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5z"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
  server: '<rect x="3" y="4" width="18" height="7" rx="2"/><rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 7.5h.01M7 16.5h.01"/>',
  link: '<path d="M10 13a5 5 0 0 0 7 0l2-2a5 5 0 0 0-7-7l-1 1"/><path d="M14 11a5 5 0 0 0-7 0l-2 2a5 5 0 0 0 7 7l1-1"/>',
  zap: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  x: '<path d="M6 6l12 12M18 6 6 18"/>',
  ext: '<path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/>',
  github: '<path fill="currentColor" stroke="none" d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.11.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.7-3.88-1.54-3.88-1.54-.52-1.33-1.28-1.68-1.28-1.68-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.28 1.19-3.09-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.83 1.19 3.09 0 4.41-2.69 5.38-5.25 5.66.41.36.78 1.06.78 2.14 0 1.55-.01 2.8-.01 3.18 0 .31.21.68.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z"/>',
  wifi: '<path d="M2.5 9a15 15 0 0 1 19 0M5.5 12.5a10 10 0 0 1 13 0M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19" r="1"/>',
  laptop: '<rect x="4" y="4" width="16" height="11" rx="2"/><path d="M2 19h20"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="3"/><path d="M11 18h2"/>',
  linux: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m8 9 2.5 2.5L8 14M13 15h4"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  arrow: '<path d="m9 6 6 6-6 6"/>',
  sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  eyeoff: '<path d="M3 3l18 18M10.6 5.2A10.7 10.7 0 0 1 12 5c6 0 10 7 10 7a17 17 0 0 1-3.2 4M6.2 6.7A16 16 0 0 0 2 12s4 7 10 7c1.6 0 3.1-.4 4.4-1"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5M21 12H9"/>',
  login: '<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4"/><path d="M10 17l5-5-5-5M15 12H3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="m14 6 4 4"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  orbit: '<circle cx="12" cy="12" r="3"/><ellipse cx="12" cy="12" rx="10" ry="4.5" transform="rotate(-25 12 12)"/><circle cx="19" cy="6" r="1.4"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h6a4 4 0 0 0 0-8h-4a4 4 0 0 1 0-8h6"/>',
  activity: '<path d="M3 12h4l3-8 4 16 3-8h4"/>',
  share: '<path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7"/><path d="M12 15V3M8 7l4-4 4 4"/>',
  auto: '<circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17" /><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/>'
};
function ic(name, cls){ return '<svg class="ic ' + (cls || '') + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (I[name] || '') + '</svg>'; }
function logo(){ let d = ''; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) d += '<circle cx="' + (6 + c * 6) + '" cy="' + (6 + r * 6) + '" r="2.1" fill="currentColor"/>'; return '<svg viewBox="0 0 24 24" aria-hidden="true">' + d + '</svg>'; }
const PICK_KEY = 'ts.device.logos';
function pickedLogos(){ try { return JSON.parse(localStorage.getItem(PICK_KEY) || '{}') || {}; } catch (e) { return {}; } }
function deviceKind(d){
  const picked = pickedLogos();
  if (picked[d.id]) return picked[d.id];
  const o = String(d.os || '').toLowerCase();
  const n = String((d.name || '') + ' ' + (d.dns || '')).toLowerCase();
  if (/^(macos|ios|tvos|ipados|darwin)/.test(o)) return 'apple';
  if (/^windows/.test(o)) return 'windows';
  if (/^android/.test(o)) return 'android';
  const R = [[/fnos|feiniu|fnnas|\btrim\b/, 'fnos'], [/diskstation|synology|\bds\d{3}|\brs\d{3}/, 'synology'], [/ubuntu/, 'ubuntu'], [/debian/, 'debian'], [/fedora/, 'fedora'], [/centos|rocky|alma|rhel/, 'centos'], [/arch|manjaro/, 'arch'], [/nixos/, 'nixos'], [/opensuse|suse/, 'opensuse'], [/alpine/, 'alpine'], [/raspberry|raspi|\brpi/, 'raspberry'], [/proxmox|\bpve/, 'proxmox'], [/openwrt|istoreos|immortal|router/, 'openwrt'], [/truenas|freenas/, 'truenas'], [/unraid|\btower\b/, 'unraid'], [/homeassistant|\bhass/, 'homeassistant'], [/docker|container/, 'docker']];
  for (const [r, k] of R) if (r.test(n)) return k;
  if (/freebsd/.test(o)) return 'freebsd';
  const rel = d.osRel || {};
  const rid = String(rel.id || '').toLowerCase();
  if (rid && window.TS_DEVICE_IMAGES && window.TS_DEVICE_IMAGES[rid]) return rid;
  if (/fnos|feiniu|fnnas|trim/.test(rid + ' ' + String(rel.name || '').toLowerCase() + ' ' + String(rel.pretty || '').toLowerCase())) return 'fnos';
  return 'linux';
}
function deviceLogo(d, cls){
  const imgs = window.TS_DEVICE_IMAGES || {};
  const k = deviceKind(d);
  const img = imgs[k] || imgs.linux;
  if (!img) return ic('devices');
  return '<svg class="dlogo ' + (cls || '') + '" viewBox="' + img[0] + '" aria-hidden="true">' + img[1] + '</svg>';
}
function phBrand(){ return '<span class="ph-brand" aria-hidden="true">' + deviceLogo({id: '__fnos__', os: 'fnos', name: 'fnOS'}) + '</span>'; }

/* ---------- state ---------- */
const S = {
  page: 'home', status: null, config: null, core: null, traffic: null, logs: [],
  q: '', lq: '', ping: {}, form: null,
  hist: {rx: new Array(36).fill(0), tx: new Array(36).fill(0)},
  peak: {rx: 0, tx: 0},
  homeSig: '', devSig: '', topoSig: '', navSig: '',
  lastTaskId: '', lastTaskState: '', coreBusy: false, corePolling: false, offline: false, authUrl: ''
};

/* ---------- api ---------- */
const API = (() => {
  const p = location.pathname, c = p.indexOf('.cgi'), m = p.match(/^\/app\/[^/]+/);
  return c >= 0 ? p.slice(0, c + 4) + '/api' : m ? m[0] + '/api' : '/api';
})();
async function api(path, opts){
  opts = opts || {};
  const init = {method: opts.method || 'GET', headers: {'Accept': 'application/json'}, cache: 'no-store'};
  if (opts.body !== undefined) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(opts.body); }
  let res, data = null;
  try { res = await fetch(API + path, init); } catch (e) { return {ok: false, error: '无法连接本地服务'}; }
  try { data = await res.json(); } catch (e) { data = null; }
  if (!res.ok || !data || data.ok === false) {
    return Object.assign({ok: false, error: (data && data.error) || ('请求失败 (' + res.status + ')')}, data || {});
  }
  return data;
}
async function fetchStatus(){
  try {
    const res = await fetch(API + '/status', {cache: 'no-store'});
    if (!res.ok) return null;
    const j = await res.json();
    return (j && j.BackendState !== undefined) ? j : null;
  } catch (e) { return null; }
}
async function loadConfig(){
  const r = await api('/config');
  if (r && r.ok && r.data) { S.config = r.data; return true; }
  return false;
}

/* ---------- derived ---------- */
const backend = () => (S.status && S.status.BackendState) || 'Stopped';
const selfInfo = () => (S.status && S.status.Self) || {};
const ips = () => (selfInfo().TailscaleIPs || []);
function ip4(){ const a = ips(); return a.find(x => x.indexOf(':') < 0) || a[0] || ''; }
function peers(){ return Object.values((S.status && S.status.Peer) || {}).filter(Boolean); }
function onlineCount(){ return peers().filter(p => p.Online).length; }
function stateInfo(){
  const b = backend();
  if (b === 'Running') return {k: 'running', label: '运行中', sub: '此设备已加入你的 Tailscale 网络'};
  if (b === 'NeedsLogin') return {k: 'needslogin', label: '等待登录', sub: '打开登录页面完成授权'};
  if (b === 'NeedsMachineAuth') return {k: 'needslogin', label: '等待批准', sub: '请到管理后台批准这台设备'};
  if (b === 'Stopped' || b === 'NoState') {
    const msg = (S.status && (S.status.SimpleStatus || S.status.Error)) || '';
    if (msg && /not found|not running|failed to connect/i.test(msg)) return {k: 'dead', label: '服务未运行', sub: '内核尚未启动'};
    return {k: 'stopped', label: '未连接', sub: 'Tailscale 当前已断开'};
  }
  if (b === 'Starting') return {k: 'pending', label: '正在启动', sub: '请稍候'};
  if (b === 'Stopping') return {k: 'pending', label: '正在停止', sub: '请稍候'};
  return {k: 'pending', label: b, sub: '正在同步状态'};
}
function deviceList(){
  const out = [];
  const sf = selfInfo();
  if (sf && (sf.HostName || ips().length)) {
    out.push({id: 'self', name: sf.HostName || '本机', dns: sf.DNSName || '', ip: ip4(), ips: ips(), os: sf.OS || 'linux', osRel: (S.status && S.status.SelfOSRelease) || {}, online: backend() === 'Running', self: true, relay: sf.Relay, cur: sf.CurAddr});
  }
  peers().forEach(p => {
    const arr = p.TailscaleIPs || [];
    const ip = arr.find(x => x.indexOf(':') < 0) || arr[0] || '';
    out.push({id: p.ID || p.PublicKey || ip, name: p.HostName || String(p.DNSName || '').split('.')[0] || '设备', dns: p.DNSName || '', ip, ips: arr, os: p.OS || '', online: !!p.Online, self: false, relay: p.Relay, cur: p.CurAddr, lastSeen: p.LastSeen, exit: p.ExitNodeOption});
  });
  return out;
}
function fmtBytes(n){
  n = Number(n) || 0;
  if (n < 1024) return (n < 10 ? (Math.round(n * 10) / 10) : Math.round(n)) + ' B';
  const u = ['KB', 'MB', 'GB', 'TB'];
  let i = -1;
  do { n /= 1024; i++; } while (n >= 1024 && i < u.length - 1);
  return n.toFixed(n >= 100 ? 0 : n >= 10 ? 1 : 2) + ' ' + u[i];
}
function fmtSpeed(n){ return fmtBytes(n) + '/s'; }
function shortVer(v){ return String(v || '').split('-')[0]; }
function fmtUptime(sec){
  sec = Math.max(0, parseInt(sec || 0, 10));
  const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60;
  if (d > 0) return d + '天 ' + h + '小时';
  if (h > 0) return h + ':' + String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  return m + ':' + String(s).padStart(2, '0');
}
function fmtDate(iso){
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function daysLeft(iso){
  if (!iso) return null;
  const d = new Date(iso);
  if (isNaN(d.getTime())) return null;
  return Math.ceil((d.getTime() - Date.now()) / 86400000);
}

/* ---------- toast / modal / copy ---------- */
let toastTimer = 0;
function toast(msg, bad){
  const el = $('#toast'); if (!el) return;
  el.textContent = msg; el.classList.toggle('bad', !!bad); el.classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('on'), 3000);
}
function confirmDlg(opt){
  return new Promise(resolve => {
    const m = $('#modal'), c = $('#modalCard');
    c.innerHTML = '<h3>' + esc(opt.title) + '</h3><p>' + esc(opt.text || '') + '</p><div class="acts"><button class="btn ghost" data-m="0">' + esc(opt.cancel || '取消') + '</button><button class="btn ' + (opt.danger ? 'danger' : 'primary') + '" data-m="1">' + esc(opt.ok || '确定') + '</button></div>';
    m.hidden = false;
    const done = v => { m.hidden = true; c.innerHTML = ''; m.onclick = null; resolve(v); };
    m.onclick = e => { if (e.target === m) done(false); };
    $$('[data-m]', c).forEach(b => b.onclick = () => done(b.dataset.m === '1'));
  });
}
async function copyText(t, okMsg){
  if (!t) return;
  try {
    if (navigator.clipboard && window.isSecureContext) await navigator.clipboard.writeText(t);
    else {
      const ta = document.createElement('textarea');
      ta.value = t; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    toast(okMsg || '已复制');
  } catch (e) { toast('复制失败，请手动选择文本', true); }
}

/* ---------- theme (auto / light / dark) ---------- */
const THEME_MODES = [
  {v: 'auto', label: '自动', icon: 'auto'},
  {v: 'light', label: '日间', icon: 'sun'},
  {v: 'dark', label: '夜间', icon: 'moon'}
];
let themeMQ = null;
function themeMode(){ try { const m = localStorage.getItem('ts.ui.theme'); return (m === 'light' || m === 'dark') ? m : 'auto'; } catch (e) { return 'auto'; } }
function resolveTheme(mode){
  if (mode === 'light' || mode === 'dark') return mode;
  try { return matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; } catch (e) { return 'light'; }
}
function applyTheme(mode){
  mode = (mode === 'light' || mode === 'dark') ? mode : 'auto';
  document.documentElement.dataset.themeMode = mode;
  document.documentElement.dataset.theme = resolveTheme(mode);
  try { localStorage.setItem('ts.ui.theme', mode); } catch (e) {}
  renderThemeBtn();
  renderThemePop();
}
function renderThemeBtn(){
  const b = $('#themeBtn'); if (!b) return;
  const m = themeMode();
  const cur = THEME_MODES.find(x => x.v === m) || THEME_MODES[0];
  b.innerHTML = ic(cur.icon);
  b.title = '主题：' + cur.label;
  b.setAttribute('aria-label', '主题：' + cur.label);
}
function renderThemePop(){
  const p = $('#themePop'); if (!p) return;
  const m = themeMode();
  p.innerHTML = THEME_MODES.map(x => '<button type="button" role="menuitemradio" aria-checked="' + (x.v === m ? 'true' : 'false') + '" class="' + (x.v === m ? 'on' : '') + '" data-theme-mode="' + x.v + '">' + ic(x.icon) + '<span>' + x.label + '</span>' + (x.v === m ? ic('check') : '') + '</button>').join('');
}
function openThemePop(open){
  const p = $('#themePop'), b = $('#themeBtn'); if (!p || !b) return;
  const show = open === undefined ? p.hidden : !!open;
  p.hidden = !show;
  b.setAttribute('aria-expanded', show ? 'true' : 'false');
  if (show) {
    const r = b.getBoundingClientRect();
    const vw = window.innerWidth, vh = window.innerHeight;
    const pw = p.offsetWidth || 150, ph = p.offsetHeight || 128;
    let left, top;
    if (vw <= 900) {
      left = Math.max(10, Math.min(vw - pw - 10, r.right - pw));
      top = Math.min(vh - ph - 10, Math.max(10, r.bottom + 8));
    } else {
      left = Math.min(vw - pw - 10, r.right + 12);
      top = Math.min(vh - ph - 10, Math.max(10, r.top + r.height / 2 - ph / 2));
    }
    p.style.left = Math.round(left) + 'px';
    p.style.top = Math.round(top) + 'px';
  }
}
function initTheme(){
  applyTheme(themeMode());
  const b = $('#themeBtn');
  if (b) b.onclick = e => { e.stopPropagation(); openThemePop(); };
  document.addEventListener('click', e => {
    const item = e.target.closest('[data-theme-mode]');
    if (item) { applyTheme(item.dataset.themeMode); openThemePop(false); return; }
    if (!e.target.closest('#themePop') && !e.target.closest('#themeBtn')) openThemePop(false);
  });
  try {
    themeMQ = matchMedia('(prefers-color-scheme: dark)');
    const onChange = () => { if (themeMode() === 'auto') { document.documentElement.dataset.theme = resolveTheme('auto'); renderThemeBtn(); } };
    if (themeMQ.addEventListener) themeMQ.addEventListener('change', onChange); else if (themeMQ.addListener) themeMQ.addListener(onChange);
  } catch (e) {}
}

/* ---------- nav ---------- */
const NAV = [
  {id: 'home', label: '仪表盘', icon: 'gauge'},
  {id: 'devices', label: '设备', icon: 'devices'},
  {id: 'topo', label: '拓扑', icon: 'topo'},
  {id: 'settings', label: '设置', icon: 'settings'},
  {id: 'logs', label: '日志', icon: 'logs'}
];
function renderNav(force){
  const el = $('#sideNav'); if (!el) return;
  if (!force && S.page === S.navSig) return;
  S.navSig = S.page;
  el.innerHTML = NAV.map(n => '<button type="button" data-nav="' + n.id + '" class="' + (S.page === n.id ? 'on' : '') + '" aria-label="' + n.label + '" aria-current="' + (S.page === n.id ? 'page' : 'false') + '">' + ic(n.icon) + '<span class="side-tip">' + n.label + '</span></button>').join('');
}

/* ---------- polling ---------- */
let polling = false;
function handleTask(t){
  if (!t || !t.id) return;
  const prevId = S.lastTaskId, prevState = S.lastTaskState;
  if (prevId === t.id && prevState === t.state) return;
  S.lastTaskId = t.id; S.lastTaskState = t.state;
  if (t.state === 'done' && prevId === t.id && prevState === 'running') {
    toast('配置已生效');
    loadConfig().then(() => { if (S.page === 'settings') { initForm(); renderSettings(); } else refreshUI(true); });
  } else if (t.state === 'error' && prevId === t.id && prevState === 'running') {
    toast(t.error || '应用配置失败', true);
  }
}
async function pollStatus(force){
  if (polling && !force) return;
  polling = true;
  try {
    const st = await fetchStatus();
    if (st) { S.status = st; S.authUrl = st.AuthURL || ''; S.offline = false; handleTask(st.Task); }
    else { S.offline = true; }
    refreshUI();
  } finally { polling = false; }
}
async function pollTraffic(){
  const r = await api('/traffic');
  if (r && r.ok && r.data) {
    S.traffic = r.data;
    const rx = Number(r.data.rx_rate) || 0, tx = Number(r.data.tx_rate) || 0;
    S.hist.rx.push(rx); S.hist.rx.shift();
    S.hist.tx.push(tx); S.hist.tx.shift();
    S.peak.rx = Math.max(S.peak.rx, rx); S.peak.tx = Math.max(S.peak.tx, tx);
    if (S.page === 'home') updateHomeLive();
  }
}
function homeSig(){
  const task = S.status && S.status.Task;
  const c = S.config || {};
  return [backend(), S.authUrl || '', (task && task.state) || '', onlineCount(), peers().length,
    c.accept_routes ? 1 : 0, c.advertise_exit ? 1 : 0, c.shields_up ? 1 : 0, c.accept_dns ? 1 : 0,
    (selfInfo().HostName || ''), (S.status && S.status.UserLoginName) || '', ip4()].join('|');
}
function devSig(){
  return backend() + '|' + deviceList().map(d => d.name + d.ip + (d.online ? '1' : '0')).join('|');
}
function refreshUI(force){
  renderNav();
  if (S.page === 'home') {
    const sig = homeSig();
    if (force || sig !== S.homeSig) { S.homeSig = sig; renderHome(); }
    else updateHomeLive();
  } else if (S.page === 'devices') {
    const sig = devSig();
    if (force || sig !== S.devSig) { S.devSig = sig; renderDevices(); }
  } else if (S.page === 'topo') {
    const sig = devSig();
    if (force || sig !== S.topoSig) { S.topoSig = sig; renderTopo(); }
  }
}

/* ---------- shared bits ---------- */
function pingHtml(ip){
  const p = S.ping[ip];
  if (!p) return '';
  if (p.busy) return '<span class="ping-res busy">测速中…</span>';
  if (p.ok) return '<span class="ping-res' + (p.mid ? ' mid' : '') + '">' + esc(p.latency || '通') + '</span>';
  return '<span class="ping-res bad">超时</span>';
}
function devCardHtml(d){
  const ip = d.ip || '';
  const busy = S.ping[ip] && S.ping[ip].busy;
  return '<div class="dev ' + (d.online ? 'online' : 'offline') + (d.self ? ' self' : '') + '">' +
    '<div class="av logo" data-logopick="' + esc(d.id) + '" title="点击更换设备图片">' + deviceLogo(d) + '</div>' +
    '<div class="info"><b>' + esc(d.name) + (d.self ? ' <span style="font-weight:500;font-size:11px;color:var(--ink3)">· 本机</span>' : '') + '</b>' +
    '<div class="ip"><span>' + esc(ip || '—') + '</span><span class="st">' + (d.online ? '在线' : '离线') + '</span></div></div>' +
    '<div class="dside">' +
    (ip && !d.self ? (pingHtml(ip) ? '<span data-pingbox="' + esc(ip) + '">' + pingHtml(ip) + '</span>' : '<span data-pingbox="' + esc(ip) + '" hidden></span>') + '<button type="button" class="pingbtn" data-pingbtn="' + esc(ip) + '"' + (busy ? ' disabled' : '') + '>' + ic('zap') + '测速</button>' : '') +
    '</div></div>';
}
function emptyDevicesHtml(){
  return '<div class="empty" style="grid-column:1/-1"><div class="big">' + ic('devices') + '</div>还没有其他设备<br>在手机或电脑上安装 Tailscale 并登录同一账号，就会出现在这里。<div style="margin-top:12px"><a class="btn sm" href="https://tailscale.com/download" target="_blank" rel="noopener">' + ic('ext') + '下载客户端</a></div></div>';
}

/* ---------- home (dashboard) ---------- */
function sparkPaths(arr, w, h){
  const n = arr.length, max = Math.max.apply(null, [1].concat(arr));
  const pts = arr.map((v, i) => [i * w / (n - 1), h - (v / max) * (h - 8) - 2]);
  let d = '';
  pts.forEach((p, i) => {
    if (i === 0) { d += 'M' + p[0].toFixed(1) + ',' + p[1].toFixed(1); return; }
    const prev = pts[i - 1], cx = (prev[0] + p[0]) / 2;
    d += ' C' + cx.toFixed(1) + ',' + prev[1].toFixed(1) + ' ' + cx.toFixed(1) + ',' + p[1].toFixed(1) + ' ' + p[0].toFixed(1) + ',' + p[1].toFixed(1);
  });
  const area = d + ' L' + w + ',' + h + ' L0,' + h + ' Z';
  return {line: d, area: area};
}
function sparkSvg(id, arr, col){
  const w = 220, h = 54, p = sparkPaths(arr, w, h);
  return '<svg class="spark" id="' + id + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" style="--spark-col:' + col + '"><path class="area" d="' + p.area + '"/><path class="line" d="' + p.line + '"/></svg>';
}
function updateSpark(){
  const set = (id, arr) => { const el = $('#' + id); if (!el) return; const p = sparkPaths(arr, 220, 54); const a = el.querySelector('.area'), l = el.querySelector('.line'); if (a) a.setAttribute('d', p.area); if (l) l.setAttribute('d', p.line); };
  set('sparkUp', S.hist.tx); set('sparkDown', S.hist.rx);
}
function statusCardHtml(){
  const si = stateInfo();
  const sf = selfInfo();
  const st = S.status || {};
  const cfg = S.config || {};
  const ip = ip4();
  const host = sf.HostName || cfg.hostname || '本机';
  const login = st.UserLoginName || '';
  const relay = st.RelayRegion || '';
  const pillCls = si.k === 'running' ? 'ok' : (si.k === 'needslogin' || si.k === 'pending') ? 'warn' : (si.k === 'dead' ? 'err' : 'off');
  const busy = si.k === 'pending';
  let powerCls = si.k, powerAct = 'up', powerTitle = '启动连接';
  if (si.k === 'running') { powerAct = 'down'; powerTitle = '断开连接'; }
  else if (si.k === 'needslogin') { powerAct = S.authUrl ? 'openauth' : 'up'; powerTitle = S.authUrl ? '打开登录页面' : '获取登录链接'; }
  let tags = '';
  if (ip) tags += '<span class="tag blue">' + ic('server') + esc(host) + '</span>';
  const meta = '<div class="status-meta">' +
    '<div class="m"><div class="k">运行时长</div><div class="v" id="hUptime">' + (si.k === 'running' ? esc(fmtUptime(st.Uptime)) : '—') + '</div></div>' +
    '<div class="m"><div class="k">账号</div><div class="v" title="' + esc(login) + '">' + esc(login || '未登录') + '</div></div>' +
  '</div>';
  let acts = '';
  let authBox = '';
  if (si.k === 'needslogin' && S.authUrl) {
    authBox = '<div class="auth-box"><div style="font-size:12px;font-weight:700;color:var(--warn);margin-bottom:6px">登录链接已生成，请在浏览器中打开完成授权</div><div class="u">' + esc(S.authUrl) + '</div><div class="acts"><button type="button" class="btn primary sm" data-act="openauth">' + ic('ext') + '打开登录页面</button><button type="button" class="btn ghost sm" data-act="copyauth">' + ic('copy') + '复制链接</button></div></div>';
  }
  if (si.k === 'needslogin') {
    acts = (S.authUrl ? '' : '<button type="button" class="btn primary sm" data-act="up">' + ic('globe') + '获取登录链接</button>') +
      '<button type="button" class="btn ghost sm" data-act="gotokey">' + ic('key') + '使用 Auth Key</button>';
  } else if (si.k === 'running') {
    acts = '<button type="button" class="btn ghost sm" data-act="copyip">' + ic('copy') + '复制 IP</button>' +
      '<button type="button" class="btn ghost sm" data-act="gosettings">' + ic('settings') + '连接配置</button>';
  }
  return '<section class="card status-card">' +
    '<div class="status-top">' + ic('activity') + '状态 <span class="pill-state ' + pillCls + '">' + esc(si.label) + '</span></div>' +
    '<div class="status-main"><div class="status-id">' +
      (ip ? '<div class="status-ip" id="hIp">' + esc(ip) + '</div>' : '<div class="status-ip empty" id="hIp">' + esc(host) + '</div>') +
      '<div class="status-tags">' + tags + '</div>' +
    '</div></div>' +
    authBox + meta +
    (acts ? '<div class="status-actions">' + acts + '</div>' : '') +
    '<button type="button" class="power-btn ' + powerCls + (busy ? ' busy' : '') + '" data-act="' + powerAct + '" title="' + powerTitle + '" aria-label="' + powerTitle + '">' + (busy ? '<span class="spinner"></span>' : '') + ic('power') + '</button>' +
  '</section>';
}
function metricCardHtml(kind){
  const t = S.traffic || {rx_rate: 0, tx_rate: 0, rx_total: 0, tx_total: 0};
  const isUp = kind === 'up';
  const rate = isUp ? t.tx_rate : t.rx_rate;
  const total = isUp ? t.tx_total : t.rx_total;
  const peak = isUp ? S.peak.tx : S.peak.rx;
  const col = isUp ? 'var(--ts-blue)' : 'var(--ts-cyan)';
  return '<section class="card metric">' +
    '<div class="metric-h">' + ic(isUp ? 'up' : 'down') + (isUp ? '上传' : '下载') + '<span class="peak">峰值 <span id="' + (isUp ? 'peakUp' : 'peakDown') + '">' + fmtSpeed(peak) + '</span></span></div>' +
    '<div class="metric-v"><span id="' + (isUp ? 'txRate' : 'rxRate') + '">' + fmtSpeed(rate) + '</span></div>' +
    '<div class="metric-t">累计 <span id="' + (isUp ? 'txTotal' : 'rxTotal') + '">' + fmtBytes(total) + '</span></div>' +
    sparkSvg(isUp ? 'sparkUp' : 'sparkDown', isUp ? S.hist.tx : S.hist.rx, col) +
  '</section>';
}
function segbarHtml(){
  const f = S.config || {};
  const mode = f.advertise_exit ? 'exit' : (f.exit_node_ip ? 'use' : 'default');
  return '<section class="card segbar"><div class="lbl">' + ic('route') + '上网出口</div>' +
    '<div class="seg" data-seg="exitMode">' +
      '<button type="button" data-v="default" class="' + (mode === 'default' ? 'on' : '') + '">' + ic('globe') + '默认系统配置</button>' +
      '<button type="button" data-v="use" class="' + (mode === 'use' ? 'on' : '') + '">' + ic('arrow') + '使用节点出口</button>' +
      '<button type="button" data-v="exit" class="' + (mode === 'exit' ? 'on' : '') + '">' + ic('share') + '作为节点出口</button>' +
    '</div></section>';
}
function toggleCardHtml(key, icon, title, desc){
  const on = !!(S.config && S.config[key]);
  return '<section class="card toggle-card"><div class="icon-chip">' + ic(icon) + '</div><div class="tx"><b>' + title + '</b><small>' + desc + '</small></div>' +
    '<button type="button" class="sw" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-quicksw="' + key + '" aria-label="' + title + '"></button></section>';
}
function lanCardHtml(){
  const c = S.config || {};
  const lan = (c.lan_ips && c.lan_ips[0]) || null;
  const ip = lan ? lan.ip : (c.hostname || '—');
  return '<section class="card info-card">' +
    '<div class="card-h">' + ic('wifi') + '内网 IP<span class="right"><button type="button" class="copy-btn" data-act="copylan" aria-label="复制内网 IP" title="复制内网 IP">' + ic('copy') + '</button></span></div>' +
    '<div class="info-big mono">' + esc(ip) + '</div>' +
    '<div class="info-row"><div class="icon-chip" style="width:30px;height:30px;border-radius:9px">' + ic('wifi') + '</div><div class="tx"><b>局域网访问</b><small>' + (lan ? esc(lan.iface + ' · ' + lan.network) : '未检测到默认网卡') + '</small></div></div>' +
  '</section>';
}
function nodeCardHtml(){
  const sf = selfInfo();
  const st = S.status || {};
  const c = S.config || {};
  const sfx = st.MagicDNSSuffix || '';
  const exp = sf.KeyExpiry && !/0001-01-01/.test(sf.KeyExpiry) ? sf.KeyExpiry : '';
  const dl = daysLeft(exp);
  return '<section class="card info-card">' +
    '<div class="card-h">' + ic('server') + '当前节点<span class="right"><button type="button" class="copy-btn" data-act="gosettings" aria-label="打开设置" title="连接配置">' + ic('pencil') + '</button></span></div>' +
    '<div class="info-big">' + esc(sf.HostName || c.hostname || '—') + '</div>' +
    '<div class="info-sub">' + (sfx ? 'MagicDNS · ' + esc(sfx) : 'Tailscale 节点') + '</div>' +
    '<div class="info-row"><div class="tx"><b>' + (dl === null ? '密钥到期' : (dl > 0 ? '剩余 ' + dl + ' 天' : '密钥已过期')) + '</b><small>' + (exp ? '到期日 ' + esc(fmtDate(exp)) : '登录后显示密钥有效期') + '</small></div></div>' +
  '</section>';
}
function svcCardHtml(){
  const si = stateInfo();
  const st = S.status || {};
  const ok = si.k === 'running';
  const mon = !!st.MonitorActive;
  return '<section class="card info-card">' +
    '<div class="card-h">' + ic('activity') + '服务状态<span class="right"><button type="button" class="copy-btn" data-act="refreshstatus" aria-label="刷新状态" title="刷新状态">' + ic('refresh') + '</button></span></div>' +
    '<div class="svc-row" style="margin-top:2px"><span class="dot' + (ok ? '' : ' bad') + '"></span><span class="nm">Tailscale 内核</span><span class="val">' + esc(si.label) + '</span></div>' +
    '<div class="svc-row"><span class="dot' + (mon ? '' : ' bad') + '"></span><span class="nm">管理服务</span><span class="val">' + (mon ? '正常' : '未运行') + '</span></div>' +
    '<div class="svc-row"><span class="dot' + (onlineCount() ? '' : ' bad') + '"></span><span class="nm">在线设备</span><span class="val">' + onlineCount() + ' / ' + peers().length + '</span></div>' +
  '</section>';
}
function coreCardHtml(){
  const d = S.core || {};
  const cur = d.current || (S.status && shortVer(S.status.Version)) || '—';
  const latest = d.latest || '';
  let state = '', cls = '';
  if (d.updating) state = '正在更新内核…';
  else if (d.update_state === 'error') { state = d.error || '更新失败'; cls = 'err'; }
  else if (d.just_updated) { state = '已更新到最新版本'; cls = 'ok'; }
  else if (d.has_update) { state = '发现新版本 v' + latest; cls = 'ok'; }
  else if (latest) { state = '已是最新版本'; cls = 'ok'; }
  else if (S.coreErr) { state = S.coreErr; cls = 'err'; }
  else state = '官方稳定通道';
  const btn = d.updating ? '<button type="button" class="btn sm" disabled>' + ic('refresh', 'spin') + '更新中…</button>'
    : d.has_update ? '<button type="button" class="btn primary sm" data-act="coreupdate">' + ic('up') + '更新到 v' + esc(latest) + '</button>'
    : '<button type="button" class="btn ghost sm" data-act="corecheck">' + ic('refresh') + '检查更新</button>';
  return '<section class="card info-card">' +
    '<div class="card-h">' + ic('refresh') + '内核版本<span class="right"><span class="sub">' + (latest ? '最新 v' + esc(latest) : 'Tailscale') + '</span></span></div>' +
    '<div class="info-big mono">v' + esc(cur) + '</div>' +
    '<div class="core-state ' + cls + '" style="margin-top:4px">' + esc(state) + '</div>' +
    (d.updating ? '<div class="progress ind" style="margin-top:8px"><i></i></div>' : '') +
    '<div style="margin-top:auto;padding-top:10px">' + btn + '</div>' +
  '</section>';
}
function renderHome(){
  $('#page-home').innerHTML =
    '<div class="page-head"><div class="ph-title">' + phBrand() + '<div class="ph-text"><h1>仪表盘</h1></div></div></div>' +
    '<div class="dash">' +
      '<div class="dash-top">' + statusCardHtml() + metricCardHtml('up') + metricCardHtml('down') + '</div>' +
      segbarHtml() +
      toggleCardHtml('ssh', 'key', 'Tailscale SSH', '从其他设备直接 SSH 到这台 NAS') +
      toggleCardHtml('accept_dns', 'globe', 'MagicDNS', '用设备名代替 IP 访问') +
      lanCardHtml() + nodeCardHtml() + svcCardHtml() + coreCardHtml() +
    '</div>';
}
function updateHomeLive(){
  const t = S.traffic || {};
  const set = (id, v) => { const el = $('#' + id); if (el) el.textContent = v; };
  set('rxRate', fmtSpeed(t.rx_rate)); set('txRate', fmtSpeed(t.tx_rate));
  set('rxTotal', fmtBytes(t.rx_total)); set('txTotal', fmtBytes(t.tx_total));
  set('peakUp', fmtSpeed(S.peak.tx)); set('peakDown', fmtSpeed(S.peak.rx));
  const st = S.status || {};
  const si = stateInfo();
  set('hUptime', si.k === 'running' ? fmtUptime(st.Uptime) : '—');
  updateSpark();
}

/* ---------- ping ---------- */
async function ping(ip){
  if (!ip) return;
  const cur = S.ping[ip];
  if (cur && cur.busy) return;
  S.ping[ip] = {busy: true};
  syncPing(ip);
  const r = await api('/ping', {method: 'POST', body: {ip: ip}});
  if (r && r.ok && r.data) {
    const d = r.data;
    let mid = false;
    if (d.success && /s$/.test(d.latency || '')) { const v = parseFloat(d.latency); if (v > 0.5) mid = true; }
    S.ping[ip] = d.success ? {ok: true, latency: d.latency || '通', mid: mid} : {ok: false};
  } else {
    S.ping[ip] = {ok: false};
    if (r && r.ok === false) toast(r.error || '测速失败', true);
  }
  syncPing(ip);
}
function syncPing(ip){
  const p = S.ping[ip];
  if (!p) return;
  const html = pingHtml(ip);
  $$('[data-pingbox]').forEach(el => { if (el.dataset.pingbox === ip) el.innerHTML = html; });
  $$('[data-pingbtn]').forEach(el => { if (el.dataset.pingbtn === ip && el.tagName === 'BUTTON') el.disabled = !!p.busy; });
  const tn = $$('.tnode').find(el => el.dataset.pingbtn === ip);
  if (tn) {
    const lat = tn.querySelector('.lat');
    if (lat) { lat.textContent = p.busy ? '…' : (p.ok ? p.latency : '超时'); lat.style.color = p.busy ? 'var(--ink3)' : (p.ok ? (p.mid ? 'var(--warn)' : 'var(--ok)') : 'var(--err)'); }
  }
  const td = $('#topoDetail');
  if (td && !td.hidden && td.dataset.ip === ip) showTopoDetail(ip);
}
function showTopoDetail(ip){
  const box = $('#topoDetail'); if (!box) return;
  const d = deviceList().find(x => x.ip === ip);
  if (!d) { box.hidden = true; return; }
  const st = S.ping[ip];
  const lat = st ? (st.busy ? '测速中…' : (st.ok ? st.latency : '测速超时')) : '';
  box.dataset.ip = ip;
  const via = d.self ? '本机' : (d.cur ? '直连' : '中继');
  box.innerHTML = '<span class="td-av">' + deviceLogo(d) + '</span><span class="td-tx"><b>' + esc(d.name) + '</b><small>' + esc(d.ip) + ' · ' + via + '</small></span>' + (lat ? '<span class="td-lat">' + esc(lat) + '</span>' : '') + '<button type="button" class="td-close" aria-label="关闭">' + ic('x') + '</button>';
  box.hidden = false;
}
async function pingAll(){
  const list = deviceList().filter(d => !d.self && d.ip && d.online);
  if (!list.length) { toast('没有在线设备可测速'); return; }
  toast('正在为 ' + list.length + ' 台设备测速…');
  let i = 0;
  const worker = async () => { while (i < list.length) { const d = list[i++]; await ping(d.ip); } };
  await Promise.all(Array.from({length: Math.min(4, list.length)}, worker));
}

/* ---------- device image picker ---------- */
function openLogoPicker(id){
  const d = deviceList().find(x => x.id === id); if (!d) return;
  const imgs = window.TS_DEVICE_IMAGES || {};
  const cur = deviceKind(d);
  const m = $('#modal'), c = $('#modalCard');
  c.innerHTML = '<h3>更换设备图片</h3><p>' + esc(d.name) + ' · 自动识别为 ' + esc(cur) + '，也可以手动指定：</p>' +
    '<div class="logo-pick">' + Object.keys(imgs).map(k => '<button type="button" class="lp' + (k === cur ? ' on' : '') + '" data-logo="' + k + '" title="' + k + '"><svg viewBox="' + imgs[k][0] + '" aria-hidden="true">' + imgs[k][1] + '</svg><span>' + k + '</span></button>').join('') + '</div>' +
    '<div class="acts" style="margin-top:14px"><button type="button" class="btn ghost" data-logo="">恢复自动识别</button><button type="button" class="btn primary" data-logo-close="1">完成</button></div>';
  m.hidden = false;
  const close = () => { m.hidden = true; c.innerHTML = ''; m.onclick = null; };
  m.onclick = e => { if (e.target === m) close(); };
  $$('[data-logo]', c).forEach(b => b.onclick = () => {
    const picked = pickedLogos();
    if (b.dataset.logo) picked[id] = b.dataset.logo; else delete picked[id];
    try { localStorage.setItem(PICK_KEY, JSON.stringify(picked)); } catch (e) {}
    close(); refreshUI(true); toast('设备图片已更新');
  });
  $$('[data-logo-close]', c).forEach(b => b.onclick = close);
}

/* ---------- devices ---------- */
function sortedDevices(){
  return deviceList().sort((a, b) => { if (a.self !== b.self) return a.self ? -1 : 1; if (a.online !== b.online) return a.online ? -1 : 1; return a.name.localeCompare(b.name); });
}
function renderDevGrid(){
  const grid = $('#devGrid'); if (!grid) return;
  const q = S.q.trim().toLowerCase();
  const filt = sortedDevices().filter(d => !q || d.name.toLowerCase().indexOf(q) >= 0 || (d.ip || '').toLowerCase().indexOf(q) >= 0 || (d.os || '').toLowerCase().indexOf(q) >= 0);
  grid.innerHTML = filt.length ? filt.map(devCardHtml).join('') : '<div class="empty" style="grid-column:1/-1"><div class="big">' + ic('search') + '</div>没有找到匹配的设备</div>';
}
function renderDevices(){
  const all = sortedDevices();
  $('#page-devices').innerHTML = '<div class="page-head"><div class="ph-title">' + phBrand() + '<div class="ph-text"><h1>设备</h1><div class="sub">共 ' + all.length + ' 台设备 · ' + all.filter(d => d.online).length + ' 台在线</div></div></div>' +
    '<div class="head-search-wrap"><div class="inp head-search">' + ic('search') + '<input id="q" placeholder="搜索名称、IP 或系统" value="' + esc(S.q) + '" aria-label="搜索设备"></div></div>' +
    '<div class="head-acts">' +
      '<button type="button" class="icon-btn" data-act="pingall" title="全部测速" aria-label="全部测速">' + ic('zap') + '</button>' +
    '</div></div>' +
    '<div class="dev-grid" id="devGrid"></div>';
  renderDevGrid();
}

/* ---------- topology ---------- */
function renderTopo(){
  const all = deviceList().filter(d => !d.self);
  const online = all.filter(d => d.online).slice(0, 24);
  const center = selfInfo().HostName || '本机';
  const nodes = online.map(d => {
    const st = S.ping[d.ip];
    const lat = st ? (st.busy ? '…' : (st.ok ? st.latency : '超时')) : '';
    const col = st ? (st.ok ? (st.mid ? 'var(--warn)' : 'var(--ok)') : 'var(--err)') : 'var(--ink3)';
    return '<div class="tnode" data-pingbtn="' + esc(d.ip) + '" data-direct="' + (d.cur ? '1' : '0') + '" style="left:50%;top:50%;visibility:hidden" title="' + esc(d.name + ' · ' + d.ip + (d.cur ? ' · 直连' : ' · 中继')) + '">' +
      '<span class="av logo">' + deviceLogo(d) + '</span><span class="nm">' + esc(d.name) + '</span>' + (lat ? '<span class="lat" style="color:' + col + '">' + esc(lat) + '</span>' : '') + '</div>';
  }).join('');
  const legend = '<div class="topo-legend"><span><i style="background:var(--ok)"></i>直连</span><span><i style="background:var(--warn)"></i>经中继</span><span>点击节点测速 · 越靠近中心表示延迟越低</span></div>';
  const stage = online.length ? '<svg class="topo-lines" aria-hidden="true"></svg>' + nodes :
    '<div class="empty topo-empty-msg">暂无在线的其他设备<br>登录其他设备后，这里会显示它们与本机的连接关系</div>';
  $('#page-topo').innerHTML = '<div class="page-head"><div class="ph-title">' + phBrand() + '<div class="ph-text"><h1>拓扑</h1><div class="sub">' + online.length + ' 台在线设备 · ' + all.length + ' 台已加入网络</div></div></div><div class="head-acts"><button type="button" class="icon-btn" data-act="pingall" title="全部测速" aria-label="全部测速">' + ic('zap') + '</button></div></div>' +
    '<div class="card"><div class="topo-stage"><div class="topo-center"><div class="topo-core">' + deviceLogo({id: '__fnos__', os: 'fnos', name: 'fnOS'}) + '</div><div class="nm" title="' + esc(center + (ip4() ? ' · ' + ip4() : '')) + '">' + esc(center) + '</div></div>' + stage + '</div>' + legend + '<div class="topo-detail" id="topoDetail" hidden></div></div>';
  topoLayout();
}

function topoLayout(){
  const stage = $('#page-topo .topo-stage'); if (!stage) return;
  const nodeEls = Array.from(stage.querySelectorAll('.tnode'));
  const W = stage.clientWidth || 320;
  const narrow = W < 620;
  const N = nodeEls.length;
  stage.classList.toggle('compact', narrow);
  if (!N) {
    stage.classList.add('topo-empty');
    stage.style.height = narrow ? '260px' : '320px';
    return;
  }
  stage.classList.remove('topo-empty');
  const perExtra = Math.max(0, N - (narrow ? 5 : 10));
  const H = Math.round(Math.min(narrow ? 700 : 640, Math.max(narrow ? 320 : 480, (narrow ? 300 : 500) + perExtra * (narrow ? 24 : 20))));
  stage.style.height = H + 'px';
  const cx = W / 2, cy = H / 2;
  const cEl = stage.querySelector('.topo-center');
  const cNm = stage.querySelector('.topo-center .nm');
  const cCoreW = cEl ? cEl.offsetWidth : 76;
  const cCoreH = cEl ? cEl.offsetHeight : 76;
  const nmVisible = !!(cNm && getComputedStyle(cNm).display !== 'none');
  const cW = Math.max(cCoreW, nmVisible ? cNm.offsetWidth : 0);
  const cExtraBottom = nmVisible ? cNm.offsetHeight + 8 : 0;
  const items = nodeEls.map(el => ({
    el,
    w: el.offsetWidth || 110,
    h: el.offsetHeight || 36,
    direct: el.dataset.direct === '1'
  }));
  const maxHW = Math.max.apply(null, items.map(it => it.w / 2));
  const maxHH = Math.max.apply(null, items.map(it => it.h / 2));
  const availRx = Math.max(30, cx - maxHW - 8);
  const availRy = Math.max(36, cy - maxHH - 8);

  let rings;
  if (narrow) {
    if (N <= 4) rings = [N];
    else if (N <= 8) { const a = Math.ceil(N * 0.45); rings = [a, N - a]; }
    else { const a = Math.max(3, Math.round(N * 0.25)); const b = Math.max(3, Math.round(N * 0.36)); rings = [a, b, N - a - b]; }
  } else {
    if (N <= 6) rings = [N];
    else if (N <= 12) rings = [6, N - 6];
    else { const a = 5; const b = Math.round((N - a) * 0.45); rings = [a, b, N - a - b]; }
  }
  rings = rings.filter(n => n > 0);
  const fracs = rings.length === 1 ? [0.72] : rings.length === 2 ? [0.55, 0.94] : [0.40, 0.70, 0.97];

  const pts = [];
  let idx = 0;
  rings.forEach((cnt, ri) => {
    const rx = Math.max(24, availRx * fracs[ri]);
    const ry = Math.max(30, availRy * fracs[ri]);
    const off = -Math.PI / 2 + (ri === 0 ? 0 : (ri === 1 ? Math.PI / cnt : Math.PI / (cnt * 2)));
    for (let j = 0; j < cnt && idx < items.length; j++, idx++) {
      const ang = off + (j / cnt) * Math.PI * 2;
      const it = items[idx];
      pts.push(Object.assign({}, it, { x: cx + Math.cos(ang) * rx, y: cy + Math.sin(ang) * ry }));
    }
  });

  const padX = 10, padY = 8;
  const cBox = { x1: cx - cW / 2 - 10, y1: cy - cCoreH / 2 - 10, x2: cx + cW / 2 + 10, y2: cy + cCoreH / 2 + cExtraBottom + 10 };
  for (let iter = 0; iter < 320; iter++) {
    let moved = false;
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const a = pts[i], b = pts[j];
        const dx = b.x - a.x, dy = b.y - a.y;
        const ox = (a.w + b.w) / 2 + padX - Math.abs(dx);
        const oy = (a.h + b.h) / 2 + padY - Math.abs(dy);
        if (ox > 0 && oy > 0) {
          moved = true;
          if (ox < oy) {
            const sh = (dx >= 0 ? 1 : -1) * (ox / 2 + 0.5);
            a.x -= sh; b.x += sh;
          } else {
            const sh = (dy >= 0 ? 1 : -1) * (oy / 2 + 0.5);
            a.y -= sh; b.y += sh;
          }
        }
      }
      const p = pts[i];
      const left = p.x - p.w / 2, right = p.x + p.w / 2, top = p.y - p.h / 2, bottom = p.y + p.h / 2;
      if (right > cBox.x1 && left < cBox.x2 && bottom > cBox.y1 && top < cBox.y2) {
        const dx = p.x - cx, dy = p.y - cy;
        const len = Math.hypot(dx, dy) || 1;
        const push = Math.min(cBox.x2 - left, right - cBox.x1, cBox.y2 - top, bottom - cBox.y1) + 1;
        p.x += (dx / len) * push;
        p.y += (dy / len) * push;
        moved = true;
      }
    }
    for (const p of pts) {
      const nx = Math.min(W - p.w / 2 - 6, Math.max(p.w / 2 + 6, p.x));
      const ny = Math.min(H - p.h / 2 - 6, Math.max(p.h / 2 + 6, p.y));
      if (nx !== p.x || ny !== p.y) { p.x = nx; p.y = ny; moved = true; }
    }
    if (!moved) break;
  }

  const svg = stage.querySelector('.topo-lines');
  if (svg) {
    svg.setAttribute('viewBox', '0 0 ' + W + ' ' + H);
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.innerHTML = pts.map(p => {
      const col = p.direct ? 'rgba(10,157,110,.55)' : 'rgba(194,124,0,.55)';
      return '<line x1="' + cx.toFixed(1) + '" y1="' + cy.toFixed(1) + '" x2="' + p.x.toFixed(1) + '" y2="' + p.y.toFixed(1) + '" stroke="' + col + '"' + (p.direct ? '' : ' stroke-dasharray="5 6"') + '/>';
    }).join('');
  }
  pts.forEach(p => {
    p.el.style.left = p.x.toFixed(1) + 'px';
    p.el.style.top = p.y.toFixed(1) + 'px';
    p.el.style.visibility = 'visible';
  });
}

let topoResizeTimer = 0;
window.addEventListener('resize', () => {
  if (S.page !== 'topo') return;
  clearTimeout(topoResizeTimer);
  topoResizeTimer = setTimeout(topoLayout, 100);
});

/* ---------- settings ---------- */
function swRow(key, icon, title, desc){
  const on = S.form && S.form[key];
  return '<div class="row"><div class="ico">' + ic(icon) + '</div><div class="tx"><b>' + title + '</b><small>' + desc + '</small></div><div class="end"><button type="button" class="sw" role="switch" aria-checked="' + (on ? 'true' : 'false') + '" data-sw="' + key + '" aria-label="' + title + '"></button></div></div>';
}
function initForm(){
  const c = S.config || {};
  const peerIps = deviceList().filter(d => !d.self).map(d => d.ip);
  const ex = c.exit_node_ip || '';
  const custom = !!ex && peerIps.indexOf(ex) < 0;
  S.form = {
    hostname: c.hostname || '', auth_key: c.auth_key || '',
    loginMode: c.login_server ? 'custom' : 'official', login_server: c.login_server || '',
    routes: c.routes || '', accept_routes: c.accept_routes !== false,
    advertise_exit: !!c.advertise_exit,
    exit_sel: custom ? '__custom' : ex, exit_custom: custom ? ex : '',
    accept_dns: !!c.accept_dns, ssh: !!c.ssh, shields_up: !!c.shields_up,
    relay_enabled: !!c.relay_enabled, relay_server_port: c.relay_server_port || '', relay_endpoints: c.relay_endpoints || '',
    taildrop_path: c.taildrop_path || '', lan: c.lan || []
  };
}
function renderSettings(){
  const f = S.form; if (!f) return;
  const peersAll = deviceList().filter(d => !d.self);
  const lan = f.lan || [];
  const customLogin = f.loginMode === 'custom';
  const exitOpts = '<option value="">默认系统配置</option>' + peersAll.map(d => '<option value="' + esc(d.ip) + '"' + (f.exit_sel === d.ip ? ' selected' : '') + '>' + esc(d.name) + ' · ' + esc(d.ip) + (d.online ? '' : ' (离线)') + '</option>').join('') + '<option value="__custom"' + (f.exit_sel === '__custom' ? ' selected' : '') + '>手动填写 IP…</option>';
  $('#page-settings').innerHTML =
    '<div class="page-head"><div class="ph-title">' + phBrand() + '<div class="ph-text"><h1>设置</h1><div class="sub">所有修改在点击右下角保存按钮后生效</div></div></div><div class="head-acts"><button type="button" class="icon-btn" data-act="refreshstatus" title="刷新状态" aria-label="刷新状态">' + ic('refresh') + '</button></div></div>' +
    '<div class="set-grid">' +
      '<section class="card set-card"><div class="set-title">' + ic('server') + '账户与设备</div>' +
        '<div class="field"><span class="lb">设备名称</span><div class="inp">' + ic('edit') + '<input data-f="hostname" value="' + esc(f.hostname) + '" placeholder="在 Tailscale 后台显示的名称" spellcheck="false"></div></div>' +
        '<div class="field"><span class="lb">Auth Key（可选）</span><div class="inp">' + ic('key') + '<input id="f-key" data-f="auth_key" type="password" value="' + esc(f.auth_key) + '" placeholder="tskey-auth-…" autocomplete="off" spellcheck="false"><button type="button" class="copy-btn" data-act="eyekey" aria-label="显示或隐藏">' + ic('eye') + '</button></div><div class="hint">使用 Auth Key 可以免浏览器直接登录；留空则使用浏览器登录。密钥只保存在本机。</div></div>' +
        '<div class="field"><span class="lb">控制服务器</span><div class="seg soft" data-seg="loginMode"><button type="button" data-v="official" class="' + (customLogin ? '' : 'on') + '">' + ic('globe') + 'Tailscale 官方</button><button type="button" data-v="custom" class="' + (customLogin ? 'on' : '') + '">' + ic('server') + '自建 Headscale</button></div>' +
          '<div class="inp' + (customLogin ? '' : ' hidden') + '" id="loginServerWrap" style="margin-top:8px">' + ic('globe') + '<input data-f="login_server" value="' + esc(f.login_server) + '" placeholder="https://headscale.example.com" spellcheck="false"></div></div>' +
        '<div style="margin-top:6px">' +
          '<div class="row"><div class="ico">' + ic('login') + '</div><div class="tx"><b>登录账号</b><small>保存配置并登录 Tailscale；未填写 Auth Key 时使用浏览器登录</small></div><div class="end"><button type="button" class="btn primary sm" data-act="loginaccount">登录账号</button></div></div>' +
          '<div class="row"><div class="ico">' + ic('logout') + '</div><div class="tx"><b>退出登录</b><small>断开并清除本机保存的节点身份</small></div><div class="end"><button type="button" class="btn ghost sm" data-act="logout">退出登录</button></div></div>' +
        '</div>' +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('wifi') + '局域网与路由</div>' +
        '<div class="field"><span class="lb">共享本地网段（子网路由）</span><div class="inp">' + ic('link') + '<input data-f="routes" value="' + esc(f.routes) + '" placeholder="例如 10.0.0.0/24，多个用逗号分隔" spellcheck="false"></div>' +
          (lan.length ? '<div class="chips">' + lan.map(n => '<button type="button" class="chip" data-act="addroute" data-v="' + esc(n) + '">' + ic('plus') + ' ' + esc(n) + '</button>').join('') + '</div>' : '<div class="hint">未检测到局域网网段</div>') +
          '<div class="hint">让其他设备访问这台 NAS 所在的局域网；需要在 Tailscale 后台批准路由。</div>' +
        '</div>' +
        swRow('accept_routes', 'route', '访问远端网段', '使用其他设备共享出来的局域网') +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('globe') + '互联网与出口</div>' +
        '<div class="field"><span class="lb">上网出口（Exit Node）</span><div class="inp">' + ic('globe') + '<select data-f="exit_sel">' + exitOpts + '</select></div>' +
          '<div class="inp' + (f.exit_sel === '__custom' ? '' : ' hidden') + '" id="exitCustomWrap" style="margin-top:8px">' + ic('edit') + '<input data-f="exit_custom" value="' + esc(f.exit_custom || '') + '" placeholder="填写出口节点 IP，例如 100.x.y.z" spellcheck="false"></div>' +
          '<div class="hint">选择一台出口节点后，这台 NAS 的公网流量会经它转发。</div>' +
        '</div>' +
        swRow('advertise_exit', 'share', '作为节点出口', '把这台 NAS 作为出口节点共享给其他设备') +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('shield') + '安全与 DNS</div>' +
        swRow('ssh', 'key', 'Tailscale SSH', '从其他设备直接 SSH 到这台 NAS') +
        swRow('shields_up', 'shield', 'Shields Up', '挡住所有主动连进来的请求，SSH 也会被挡住') +
        swRow('accept_dns', 'globe', 'MagicDNS', '用设备名代替 IP 访问；若打不开网页可关闭此项') +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('key') + 'Taildrop 文件接收</div>' +
        '<div class="field"><span class="lb">接收目录</span><div class="inp">' + ic('server') + '<input data-f="taildrop_path" value="' + esc(f.taildrop_path) + '" placeholder="例如 /vol1/1000/Downloads" spellcheck="false"></div>' +
          '<div class="hint">每 5 秒自动转移一次。目录需要已经存在，并在应用设置里授权。</div>' +
          '<div class="core-acts"><button type="button" class="btn primary sm" data-act="taildrop">' + ic('check') + '保存目录并接收</button><button type="button" class="btn ghost sm" data-act="taildropreceive">' + ic('down') + '立即接收</button></div>' +
        '</div>' +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('orbit') + '对等中继（Peer Relay）</div>' +
        swRow('relay_enabled', 'orbit', '启用对等中继', '直连不通时，让你的设备经这台 NAS 中转，优先于官方中继') +
        '<div class="form-grid">' +
          '<div class="field"><span class="lb">UDP 端口</span><div class="inp">' + ic('server') + '<input data-f="relay_server_port" inputmode="numeric" maxlength="5" value="' + esc(f.relay_server_port) + '" placeholder="40000"></div></div>' +
          '<div class="field"><span class="lb">公网地址（可选）</span><div class="inp">' + ic('globe') + '<input data-f="relay_endpoints" value="' + esc(f.relay_endpoints) + '" placeholder="公网 IP:端口" spellcheck="false"></div></div>' +
        '</div>' +
        '<div class="hint">还要在管理后台的访问规则里授权，设备才会使用它。</div>' +
        '<div class="core-acts"><button type="button" class="btn ghost sm" data-act="relayrule">' + ic('copy') + '复制授权规则</button><a class="btn ghost sm" href="https://login.tailscale.com/admin/acls/file" target="_blank" rel="noopener">' + ic('ext') + '打开访问规则</a></div>' +
      '</section>' +
      '<section class="card set-card"><div class="set-title">' + ic('refresh') + '内核版本<span class="sub">官方稳定通道</span></div><div id="coreBox"></div></section>' +
    '</div>';
  renderCore();
}

/* ---------- core update ---------- */
function renderCore(){
  const box = $('#coreBox'); if (!box) return;
  const d = S.core || {};
  const cur = d.current || '—', latest = d.latest || '';
  let state = '', cls = '';
  if (d.updating) state = '正在下载并安装内核，完成后会自动重启 Tailscale…';
  else if (d.update_state === 'error') { state = d.error || '更新失败'; cls = 'err'; }
  else if (d.just_updated) { state = '内核已更新到 v' + cur + '，Tailscale 已重启'; cls = 'ok'; }
  else if (d.has_update) { state = '发现新版本 v' + latest; cls = 'ok'; }
  else if (latest) { state = '已是最新版本'; cls = 'ok'; }
  else if (S.coreErr || d.error) { state = S.coreErr || d.error; cls = 'err'; }
  else state = '点击“检查更新”从官方稳定通道获取最新版本';
  const repoUrl = d.repo_url || 'https://github.com/tailscale/tailscale';
  const releaseUrl = d.release_url || (repoUrl + '/releases');
  const notes = Array.isArray(d.release_notes) ? d.release_notes.filter(Boolean) : [];
  const tag = d.release_tag || (latest ? 'v' + latest : '');
  const date = d.release_date || '';
  const btn = d.updating ? '<button type="button" class="btn sm" disabled>' + ic('refresh', 'spin') + '更新中…</button>'
    : d.has_update ? '<button type="button" class="btn primary sm" data-act="coreupdate">' + ic('up') + '更新到 v' + esc(latest) + '</button><button type="button" class="btn ghost sm" data-act="corecheck">' + ic('refresh') + '重新检查</button>'
    : '<button type="button" class="btn sm" data-act="corecheck">' + ic('refresh') + '检查更新</button>';
  const ghBtn = '<a class="btn ghost sm core-gh" href="' + esc(repoUrl) + '" target="_blank" rel="noopener">' + ic('github') + 'GitHub 仓库</a>';
  let notesHtml = '';
  if (notes.length || (tag && latest)) {
    const items = notes.length
      ? notes.slice(0, 3).map(n => '<li>' + esc(n) + '</li>').join('')
      : '<li class="muted">该版本暂无摘要，点击“更多”前往 GitHub 查看完整发布记录。</li>';
    notesHtml = '<div class="core-notes">' +
      '<div class="core-notes-h">' + ic('github') + '<b>' + esc(tag || '最新版本') + ' 更新摘要</b>' +
        (date ? '<span class="core-date">' + esc(date) + '</span>' : '') +
        '<a class="core-more" href="' + esc(releaseUrl) + '" target="_blank" rel="noopener" title="在 GitHub 查看完整发布记录">更多' + ic('ext') + '</a>' +
      '</div>' +
      '<ul>' + items + '</ul>' +
    '</div>';
  }
  box.innerHTML = '<div class="core-ver"><b>v' + esc(cur) + '</b><span>' + (latest ? '最新稳定版 v' + esc(latest) : '官方稳定通道') + '</span></div>' +
    '<div class="core-state ' + cls + '">' + esc(state) + '</div>' +
    (d.updating ? '<div class="progress ind"><i></i></div>' : '') +
    notesHtml +
    '<div class="core-acts">' + btn + ghBtn + '</div>' +
    '<div class="hint">内核文件保存在 <b>/vol1/@appdata/tailscale.server/core/bin</b>，更新后自动重启内核；也可以命令行执行 <b>update-core.sh</b>。</div>';
}
async function loadCore(force){
  const r = await api('/core' + (force ? '?refresh=1' : ''));
  if (r && r.ok && r.data) { S.core = r.data; S.coreErr = ''; }
  else { S.coreErr = (r && r.error) || '检查更新失败'; }
  renderCore();
  if (S.core && S.core.updating && !S.corePolling) pollCore();
}
async function checkCore(force){
  if (S.coreBusy) return;
  S.coreBusy = true;
  const box = $('#coreBox');
  if (box) { const b = box.querySelector('[data-act="corecheck"]'); if (b) { b.disabled = true; b.innerHTML = ic('refresh', 'spin') + '检查中…'; } }
  await loadCore(force);
  S.coreBusy = false;
  if (S.core && S.core.updating) return;
  if (S.core && S.core.has_update) toast('发现新版本 v' + S.core.latest);
  else if (S.core && S.core.latest) toast('内核已是最新版本');
  else if (S.coreErr) toast(S.coreErr, true);
}
async function doCoreUpdate(){
  const ok = await confirmDlg({title: '更新内核', text: '将从 pkgs.tailscale.com 下载官方稳定版，校验 SHA-256 后替换内核并自动重启 Tailscale。更新期间连接会短暂中断。', ok: '开始更新'});
  if (!ok) return;
  const r = await api('/core/update', {method: 'POST', body: {}});
  if (!r || r.ok === false) { toast((r && r.error) || '更新失败', true); return; }
  if (r.data && r.data.status === 'latest') { toast('内核已是最新版本'); loadCore(false); return; }
  toast('已开始更新内核…');
  S.core = S.core || {}; S.core.updating = true; S.core.update_state = 'running';
  renderCore(); pollCore();
}
async function pollCore(){
  if (S.corePolling) return;
  S.corePolling = true;
  try {
    for (let i = 0; i < 200; i++) {
      await new Promise(res => setTimeout(res, 1500));
      const r = await api('/core');
      if (r && r.ok && r.data) {
        S.core = r.data; renderCore();
        if (!S.core.updating) {
          if (S.core.update_state === 'done') { toast('内核已更新到 v' + S.core.current); pollStatus(true); }
          else if (S.core.update_state === 'error') toast(S.core.error || '更新失败', true);
          break;
        }
      }
    }
  } finally { S.corePolling = false; }
}

/* ---------- logs ---------- */
async function loadLogs(manual){
  const r = await api('/log');
  if (r && r.ok && r.data) { S.logs = r.data.lines || []; renderLogList(); if (manual) toast('日志已刷新'); }
  else if (manual) toast('加载日志失败', true);
}
function renderLogList(){
  const el = $('#logList'); if (!el) return;
  const q = S.lq.trim().toLowerCase();
  const lines = S.logs.filter(l => l && (!q || String(l).toLowerCase().indexOf(q) >= 0));
  el.innerHTML = lines.length ? lines.map(l => '<div class="ln' + (/error|fail|失败|错误/i.test(l) ? ' err' : '') + '">' + esc(l) + '</div>').join('') : '<div class="empty">' + (q ? '没有匹配的日志' : '暂无日志') + '</div>';
}
function renderLogs(){
  $('#page-logs').innerHTML = '<div class="page-head"><div class="ph-title">' + phBrand() + '<div class="ph-text"><h1>日志</h1><div class="sub">Tailscale 运行日志，显示最近 100 行</div></div></div>' +
    '<div class="head-search-wrap"><div class="inp head-search">' + ic('search') + '<input id="lq" placeholder="筛选日志" value="' + esc(S.lq) + '" aria-label="筛选日志"></div></div>' +
    '<div class="head-acts">' +
      '<button type="button" class="icon-btn" data-act="refreshlogs" title="刷新日志" aria-label="刷新日志">' + ic('refresh') + '</button>' +
      '<button type="button" class="icon-btn danger" data-act="clearlogs" title="清空日志" aria-label="清空日志">' + ic('trash') + '</button>' +
    '</div></div>' +
    '<div class="card log-card"><div class="loglist" id="logList"></div></div>';
  renderLogList(); loadLogs(false);
}
async function clearLogs(){
  const ok = await confirmDlg({title: '清空日志', text: '将清空本机保存的 Tailscale 日志文件，操作不可恢复。', ok: '清空', danger: true});
  if (!ok) return;
  const r = await api('/log/clear', {method: 'POST'});
  if (!r || r.ok === false) { toast((r && r.error) || '清空失败', true); return; }
  toast('日志已清空'); loadLogs(false);
}

/* ---------- actions ---------- */
function configToBody(c){
  c = c || {};
  return {
    hostname: c.hostname || '', auth_key: c.auth_key || '', login_server: c.login_server || '', routes: c.routes || '',
    accept_routes: c.accept_routes !== false, advertise_exit: !!c.advertise_exit, exit_node_ip: c.exit_node_ip || '',
    accept_dns: !!c.accept_dns, ssh: !!c.ssh, shields_up: !!c.shields_up, relay_enabled: !!c.relay_enabled,
    relay_server_port: c.relay_server_port || '', relay_endpoints: c.relay_endpoints || ''
  };
}
async function resetExitMode(){
  if (!S.config) await loadConfig();
  if (!S.config.advertise_exit && !S.config.exit_node_ip) { toast('当前已是默认系统配置'); return; }
  const b = configToBody(S.config); b.exit_node_ip = ''; b.advertise_exit = false;
  const r = await api('/up', {method: 'POST', body: b});
  if (!r || r.ok === false) { toast((r && r.error) || '操作失败', true); return; }
  toast('已恢复默认系统配置');
  await loadConfig(); refreshUI(true); pollStatus(true);
}
async function useExitNode(){
  await go('settings');
  setTimeout(() => { const s = $('[data-f="exit_sel"]'); if (s) { s.scrollIntoView({block: 'center', behavior: 'smooth'}); s.focus(); } }, 400);
}
async function doUp(){
  if (!S.config) await loadConfig();
  const r = await api('/up', {method: 'POST', body: configToBody(S.config)});
  if (!r || r.ok === false) { toast((r && r.error) || '启动失败', true); return; }
  toast((r.data && r.data.message) || '已提交，正在应用…');
  setTimeout(() => pollStatus(true), 700);
}
async function doDown(){
  const ok = await confirmDlg({title: '断开连接', text: '断开后本机将暂时离开 Tailscale 网络，登录状态会保留。', ok: '断开连接', danger: true});
  if (!ok) return;
  const r = await api('/down', {method: 'POST'});
  toast(r && r.ok !== false ? '正在断开连接…' : ((r && r.error) || '操作失败'), r && r.ok === false);
  setTimeout(() => pollStatus(true), 1500);
}
async function doLogout(){
  const ok = await confirmDlg({title: '退出登录', text: '将清除本机保存的登录状态，下次使用需要重新登录。', ok: '退出登录', danger: true});
  if (!ok) return;
  const r = await api('/logout', {method: 'POST'});
  toast(r && r.ok !== false ? '正在退出登录…' : ((r && r.error) || '操作失败'), r && r.ok === false);
  setTimeout(() => pollStatus(true), 1500);
}
async function saveConfig(){
  const f = S.form; if (!f) return false;
  if (f.relay_enabled) {
    const p = parseInt(f.relay_server_port || '40000', 10);
    if (!(p >= 1024 && p <= 65535)) { toast('中继端口必须在 1024-65535 之间', true); return false; }
  }
  const exitIp = f.exit_sel === '__custom' ? String(f.exit_custom || '').trim() : String(f.exit_sel || '').trim();
  const body = {
    hostname: String(f.hostname || '').trim(), auth_key: String(f.auth_key || '').trim(),
    login_server: f.loginMode === 'custom' ? String(f.login_server || '').trim() : '',
    routes: String(f.routes || '').trim(), accept_routes: !!f.accept_routes, advertise_exit: !!f.advertise_exit,
    exit_node_ip: exitIp, accept_dns: !!f.accept_dns, ssh: !!f.ssh, shields_up: !!f.shields_up,
    relay_enabled: !!f.relay_enabled, relay_server_port: f.relay_enabled ? String(f.relay_server_port || '40000').trim() : '',
    relay_endpoints: f.relay_enabled ? String(f.relay_endpoints || '').trim() : ''
  };
  const r = await api('/up', {method: 'POST', body: body});
  if (!r || r.ok === false) { toast((r && r.error) || '保存失败', true); return false; }
  toast((r.data && r.data.message) || '配置已提交，正在应用…');
  await loadConfig(); initForm(); renderSettings();
  pollStatus(true);
  return true;
}
async function loginAccount(){
  if (!S.form) { if (!(await loadConfig())) { toast('加载配置失败', true); return; } initForm(); }
  const ok = await saveConfig();
  if (!ok) return;
  await go('home');
  toast('正在登录 Tailscale 账号…');
  setTimeout(() => pollStatus(true), 1200);
}
async function saveTaildrop(){
  const f = S.form; if (!f) return;
  const path = String(f.taildrop_path || '').trim();
  if (!path) { toast('请填写接收目录', true); return; }
  const r = await api('/set-taildrop', {method: 'POST', body: {taildrop_path: path}});
  if (!r || r.ok === false) { toast((r && r.error) || '保存失败', true); return; }
  toast((r.data && r.data.message) || '接收目录已更新');
  await loadConfig(); initForm(); renderSettings();
}
async function receiveTaildrop(){
  const r = await api('/taildrop/receive', {method: 'POST'});
  toast(r && r.ok !== false ? ((r.data && r.data.message) || '已触发接收') : ((r && r.error) || '接收失败'), r && r.ok === false);
}
function relayRule(){
  const f = S.form || {};
  const ip = ip4() || '100.x.y.z';
  const port = String(f.relay_server_port || '40000');
  const rule = JSON.stringify({grants: [{src: ['*'], dst: [ip + ':' + port], ip: ['*']}]}, null, 2);
  copyText(rule, '授权规则已复制，粘贴到访问规则中');
}
function addRoute(v){
  if (!v || !S.form) return;
  const cur = String(S.form.routes || '').trim();
  const parts = cur ? cur.split(/[,\s;]+/).filter(Boolean) : [];
  if (parts.indexOf(v) < 0) parts.push(v);
  S.form.routes = parts.join(', ');
  const inp = $('[data-f="routes"]'); if (inp) inp.value = S.form.routes;
}
async function quickToggle(key){
  if (!S.config) await loadConfig();
  const body = configToBody(S.config);
  body[key] = !body[key];
  const r = await api('/up', {method: 'POST', body: body});
  if (!r || r.ok === false) { toast((r && r.error) || '操作失败', true); return; }
  toast('已提交，正在应用…');
  await loadConfig(); refreshUI(true); pollStatus(true);
}
async function handleAct(act, el){
  if (act === 'up') return doUp();
  if (act === 'down') return doDown();
  if (act === 'logout') return doLogout();
  if (act === 'openauth') { if (S.authUrl) window.open(S.authUrl, '_blank', 'noopener'); else doUp(); return; }
  if (act === 'copyauth') return copyText(S.authUrl, '登录链接已复制');
  if (act === 'copyip') return copyText(ip4(), 'IP 已复制');
  if (act === 'copylan') { const d = (S.config && S.config.lan_ips && S.config.lan_ips[0]); return copyText(d ? d.ip : '', '内网 IP 已复制'); }
  if (act === 'gotokey') { await go('settings'); setTimeout(() => { const k = $('#f-key'); if (k) { k.scrollIntoView({block: 'center', behavior: 'smooth'}); k.focus(); } }, 400); return; }
  if (act === 'gosettings') return go('settings');
  if (act === 'godevices') return go('devices');
  if (act === 'pingall') return pingAll();
  if (act === 'refreshstatus') { await pollStatus(true); toast('状态已刷新'); return; }
  if (act === 'refreshlogs') return loadLogs(true);
  if (act === 'clearlogs') return clearLogs();
  if (act === 'corecheck') return checkCore(true);
  if (act === 'coreupdate') return doCoreUpdate();
  if (act === 'saveconfig') return saveConfig();
  if (act === 'loginaccount') return loginAccount();
  if (act === 'eyekey') { const k = $('#f-key'); if (k) { const show = k.type === 'password'; k.type = show ? 'text' : 'password'; el.innerHTML = ic(show ? 'eyeoff' : 'eye'); } return; }
  if (act === 'taildrop') return saveTaildrop();
  if (act === 'taildropreceive') return receiveTaildrop();
  if (act === 'relayrule') return relayRule();
  if (act === 'addroute') return addRoute(el.dataset.v);
}

/* ---------- events ---------- */
function toggleSw(sw){
  const key = sw.dataset.sw; if (!S.form || !key) return;
  S.form[key] = !S.form[key];
  sw.setAttribute('aria-checked', S.form[key] ? 'true' : 'false');
}
function setSeg(btn){
  const seg = btn.closest('.seg'); if (!seg) return;
  const group = seg.dataset.seg, v = btn.dataset.v;
  $$('button', seg).forEach(b => b.classList.toggle('on', b === btn));
  if (group === 'loginMode' && S.form) {
    S.form.loginMode = v;
    const w = $('#loginServerWrap'); if (w) w.classList.toggle('hidden', v !== 'custom');
  }
  if (group === 'exitMode') {
    if (v === 'default') resetExitMode();
    else if (v === 'exit') quickToggle('advertise_exit');
    else if (v === 'use') useExitNode();
  }
}
document.addEventListener('click', e => {
  const nav = e.target.closest('[data-nav]'); if (nav) { go(nav.dataset.nav); return; }
  const sw = e.target.closest('[data-sw]'); if (sw) { toggleSw(sw); return; }
  const qsw = e.target.closest('[data-quicksw]'); if (qsw) { quickToggle(qsw.dataset.quicksw); return; }
  const seg = e.target.closest('[data-seg] button'); if (seg) { setSeg(seg); return; }
  const lp = e.target.closest('[data-logopick]'); if (lp) { openLogoPicker(lp.dataset.logopick); return; }
  const tdClose = e.target.closest('.td-close'); if (tdClose) { const td = $('#topoDetail'); if (td) td.hidden = true; return; }
  const tcenter = e.target.closest('.topo-center');
  if (tcenter && tcenter.closest('.topo-stage.compact')) { const sip = ip4(); if (sip) showTopoDetail(sip); return; }
  const tnode = e.target.closest('.tnode');
  if (tnode && tnode.closest('.topo-stage.compact')) { const ip = tnode.dataset.pingbtn; showTopoDetail(ip); ping(ip); return; }
  const pingBtn = e.target.closest('[data-pingbtn]'); if (pingBtn) { ping(pingBtn.dataset.pingbtn); return; }
  const act = e.target.closest('[data-act]'); if (act) { handleAct(act.dataset.act, act, e); return; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { S.q = t.value; renderDevGrid(); return; }
  if (t.id === 'lq') { S.lq = t.value; renderLogList(); return; }
  if (t.dataset && t.dataset.f && S.form) S.form[t.dataset.f] = t.value;
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset && t.dataset.f === 'exit_sel' && S.form) {
    S.form.exit_sel = t.value;
    const w = $('#exitCustomWrap'); if (w) w.classList.toggle('hidden', t.value !== '__custom');
    if (t.value !== '__custom') S.form.exit_custom = '';
    return;
  }
  if (t.dataset && t.dataset.f && S.form) S.form[t.dataset.f] = t.value;
});

/* ---------- navigation / init ---------- */
function render(){
  if (S.page === 'home') renderHome();
  else if (S.page === 'devices') renderDevices();
  else if (S.page === 'topo') renderTopo();
  else if (S.page === 'settings') renderSettings();
  else if (S.page === 'logs') renderLogs();
}
async function go(page){
  if (S.page === page) return;
  S.page = page;
  $$('.page').forEach(p => p.classList.toggle('on', p.dataset.page === page));
  const fab = $('#fabSave'), fabWrap = $('#fabSaveWrap');
  if (fabWrap) fabWrap.classList.toggle('hidden', page !== 'settings');
  if (fab) fab.innerHTML = ic('save') + '<span>确认并保存</span>';
  if (page === 'settings') {
    if (!S.config) await loadConfig();
    initForm(); renderSettings(); loadCore(false);
  } else {
    render();
  }
  renderNav(true);
  openThemePop(false);
  window.scrollTo({top: 0, behavior: 'smooth'});
}
function armNoFill(root){
  (root || document).querySelectorAll('input').forEach(el => {
    const type = (el.getAttribute('type') || 'text').toLowerCase();
    if (type === 'checkbox' || type === 'radio' || type === 'file' || type === 'hidden') return;
    el.setAttribute('autocomplete', type === 'password' ? 'new-password' : 'off');
    el.setAttribute('autocapitalize', 'off');
    el.setAttribute('autocorrect', 'off');
    el.setAttribute('spellcheck', 'false');
    el.setAttribute('data-lpignore', 'true');
    el.setAttribute('data-1p-ignore', 'true');
    el.setAttribute('data-form-type', 'other');
    if (!el.dataset.tsArmed) {
      el.dataset.tsArmed = '1';
      el.setAttribute('readonly', '');
    }
  });
}
function unlockNoFill(e){
  const t = e.target;
  if (t && t.tagName === 'INPUT' && t.hasAttribute('readonly')) t.removeAttribute('readonly');
}
document.addEventListener('pointerdown', unlockNoFill, true);
document.addEventListener('touchstart', unlockNoFill, {capture: true, passive: true});
document.addEventListener('focusin', unlockNoFill, true);

async function init(){
  const sl = $('.side-logo');
  if (sl) sl.innerHTML = deviceLogo({id: '__fnos__', os: 'fnos', name: 'fnOS'});
  armNoFill();
  new MutationObserver(() => armNoFill()).observe(document.body, {childList: true, subtree: true});
  initTheme();
  renderNav(true);
  await Promise.all([loadConfig(), pollStatus(true)]);
  loadCore(false);
  render();
  pollTraffic();
  setInterval(() => pollStatus(), 3000);
  setInterval(() => pollTraffic(), 2000);
  setInterval(() => { if (S.page === 'logs') loadLogs(false); }, 4000);
}
init();
})();
