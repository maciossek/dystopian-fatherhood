import { Buf, clamp, lerp, textWidth, wrap } from './gfx.js';
import { H } from './art.js';
import { Night1 } from './night1.js';
import { Night2 } from './night2.js';
import { Night3 } from './night3.js';
import { Night4 } from './night4.js';
import { Night5 } from './night5.js';
import { Night6 } from './night6.js';
import { Night7 } from './night7.js';
import { unlock, suspend, setRain, setDrone, setPad, setSea } from './audio.js';

const NIGHTS = [Night1, Night2, Night3, Night4, Night5, Night6, Night7];
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d', { alpha: false });
const GRAIN = Float32Array.from({ length: 8192 }, () => (Math.random() - 0.5) * 5);
const INK = 0x968f86, CRAYON = 0xb83a38;
const VOICE = { kid: 0xe8d8c0, wife: 0xc8b0a4, dad: 0xa8b4c4, phone: 0x90c4d4, friend: 0xd0a878, tv: 0x7c94b8 };

let vw = 320, view, image, vignette, cam = 120, at = 0, night = new Night1();
const input = { left: false, right: false, yes: false, goTo: null };

// ---------- layout ----------
function resize() {
  const dpr = window.devicePixelRatio || 1, w = window.innerWidth * dpr, h = window.innerHeight * dpr, tall = h > w * 0.95;
  document.body.classList.toggle('tall', tall);
  const k = tall ? Math.max(1, Math.floor(Math.min((h * 0.62) / H, w / 140))) : Math.max(1, Math.floor(Math.min(h / H, w / 240)));
  vw = Math.min(360, Math.floor(w / k));
  canvas.width = vw; canvas.height = H;
  canvas.style.width = `${(vw * k) / dpr}px`; canvas.style.height = `${(H * k) / dpr}px`;
  view = new Buf(vw, H); image = ctx.createImageData(vw, H);
  vignette = new Float32Array(vw * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < vw; x++) vignette[y * vw + x] = Math.max(0.2, 1 - 0.6 * Math.hypot((x - vw / 2) / (vw * 0.58), (y - 95) / 115) ** 3);
}
window.addEventListener('resize', resize);

// ---------- drawing ----------
// A scene paints itself unlit, gets multiplied by its light, then adds whatever glows.
function ready(S) {
  if (!S.f) Object.assign(S, { BASE: S.base(), LIGHT: S.light(), MAPS: S.maps?.() || [], f: new Buf(S.W, H) }, { l: new Float32Array(S.W * H * 3) });
  return S;
}

function render() {
  const n = night, S = ready(n.scene), { f, l: light, W } = S;
  f.copy(S.BASE);
  S.draw(f, n);
  const x0 = Math.round(cam), x1 = Math.min(W, x0 + vw), k = S.mix?.(n) || [], amb = S.ambient?.(n) || [0, 0, 0];
  // only the part of the room on screen
  const rows = (fn) => { for (let y = 0; y < H; y++) fn((y * W + x0) * 3, (y * W + x1) * 3); };
  rows((a, b) => { for (let i = a; i < b; i++) light[i] = S.LIGHT[i] + amb[i % 3]; });
  S.MAPS.forEach((m, j) => { const w = k[j]; if (w > 0.004) rows((a, b) => { for (let i = a; i < b; i++) light[i] += m[i] * w; }); });
  S.dyn?.(light, n);
  for (let y = 0; y < H; y++) for (let x = x0, o = (y * W + x0) * 3; x < x1; x++, o += 3) { f.d[o] *= light[o]; f.d[o + 1] *= light[o + 1]; f.d[o + 2] *= light[o + 2]; }
  S.glow?.(f, n, (x, y) => { const o = (clamp(Math.round(y), 0, H - 1) * W + clamp(Math.round(x), 0, W - 1)) * 3; return [light[o], light[o + 1], light[o + 2]]; });
  post(f, x0);
}

// Close-up on the bed. A portrait view is already that tight.
const zoom = () => (night.zoom && vw >= 240 ? 2 : 1);
const top = () => (zoom() === 2 ? 74 : 0);

function post(f, x0) {
  const n = night, v = view.d, W = f.w, shake = n.shake > 0 ? Math.round(Math.sin(n.t * 70) * n.shake * 2) : 0;
  const Z = zoom(), y0 = top(), soft = n.zoom ? 0.55 : 0, B = Math.max(1, Math.round(n.blur)), half = B >> 1;
  for (let y = 0; y < H; y++) for (let x = 0; x < vw; x++) {
    const bx = B > 1 ? Math.min(vw - 1, x - (x % B) + half) : x, by = B > 1 ? Math.min(H - 1, y - (y % B) + half) : y;
    const s = ((y0 + ((by / Z) | 0)) * W + clamp(((bx / Z) | 0) + x0 + shake, 0, W - 1)) * 3, o = (y * vw + x) * 3, k = lerp(vignette[y * vw + x], 1, soft);
    v[o] = f.d[s] * k; v[o + 1] = f.d[s + 1] * k; v[o + 2] = f.d[s + 2] * k;
  }
  // eyelids
  if (n.lids > 0) for (let x = 0; x < vw; x++) {
    const c = 14 * (1 - ((x - vw / 2) / (vw / 2)) ** 2), up = Math.round(n.lids * (92 + 14) - c), bot = Math.round(H - (n.lids * (92 + 14) - c));
    if (up > 0) view.rect(x, 0, 1, up, 0x020203); if (bot < H) view.rect(x, bot, 1, H - bot, 0x020203);
  }
  const intro = n.phase === 'intro', title = n.phase === 'title';
  if (intro) { view.rect(0, 0, vw, H, 0); if (n.pt > 0.4) view.textC(`night ${n.no}`, vw / 2, 86, INK); } else hud(x0);
  const px = image.data, g0 = (Math.floor(n.t * 12) * 1237) & 8191, m = title ? 0.62 : intro ? 1 : 1 - n.fade;
  for (let i = 0, o = 0; i < v.length; i += 3, o += 4) {
    const g = GRAIN[(i / 3 + g0) & 8191];
    px[o] = Math.round((v[i] * m + g) / 5) * 5; px[o + 1] = Math.round((v[i + 1] * m + g) / 5) * 5; px[o + 2] = Math.round((v[i + 2] * m + g) / 5) * 5; px[o + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

function hud(x0) {
  const n = night;
  if (n.phase === 'title' || n.phase === 'out' || n.phase === 'card') return;
  if (n.showList) n.list.forEach((l, i) => {
    const y = 7 + i * 10, w = textWidth(l.t);
    view.text(l.t, 7, y, l.done || l.mine ? 0x4a4744 : l.crayon ? CRAYON : INK);
    if (l.done) view.rect(6, y + 3, w + 2, 1, 0x6c6660);
    if (l.mine) view.line(5, y + 4, 8 + w, y + 2, CRAYON).text('mine', 12 + w, y, CRAYON);
  });
  if (n.clockShown?.(x0, vw)) { const s = `0:${String(Math.ceil(n.left)).padStart(2, '0')}`; view.text(s, vw - 8 - textWidth(s), 7, n.left < 6 ? 0xff5040 : 0xc8382e); }
  if (n.draft != null) { const s = `${n.draft}${n.t % 0.6 < 0.3 ? '_' : ''}`, x = clamp(n.dad.x - x0 - 46, 4, vw - 76); view.rect(x, 54, 72, 13, 0x0c1216).frame(x, 54, 72, 13, 0x40606c).text(s, x + 5, 57, 0xb0dce8); }
  if (n.speech) {
    const s = n.speech, Z = zoom(), [ax, ay, below] = n.speaker(s.who), wx = (ax - x0) * Z, wy = (ay - top()) * Z, lines = wrap(s.text, Math.min(vw - 16, 150)), w = Math.max(...lines.map((l) => textWidth(l)));
    const x = clamp(Math.round(wx - w / 2), 6, vw - w - 6), y = below ? Math.round(wy) : Math.max(n.showList ? 10 + n.list.length * 10 : 10, Math.round(wy) - lines.length * 10);
    let shown = Math.floor(s.shown);
    view.rect(x - 4, y - 3, w + 8, lines.length * 10 + 4, 0x050507).rect(clamp(wx, x, x + w), below ? y - 7 : y + lines.length * 10 + 1, 2, 4, 0x050507);
    for (const [i, l] of lines.entries()) { view.text(l.slice(0, Math.max(0, shown)), x, y + i * 10, VOICE[s.who]); shown -= l.length + 1; }
  }
  const score = n.score?.();
  if (score) view.textC(score, vw / 2, 164, 0x5c6470);
}

// ---------- loop ----------
let cut = true;
function camera(dt) {
  const n = night;
  if (n.zoom) { cam = 0; cut = true; return; } // the way back is hidden in black, so jump
  const to = clamp(n.focus(vw) - vw / 2, 0, n.scene.W - vw);
  if (cut || n.cut) { cam = to; cut = n.cut = false; } else cam += (to - cam) * Math.min(1, dt * 4);
}
let last = 0, acc = 0, shownMain, shownSide, shownWalk;
function step(dt) {
  night.update(dt, input); camera(dt);
  if (night.fadeDone()) finish();
}
function frame(now) {
  requestAnimationFrame(frame);
  acc += Math.min(0.1, (now - last) / 1000 || 0); last = now;
  let ran = false;
  while (acc >= 1 / 60) { step(1 / 60); acc -= 1 / 60; ran = true; }
  if (ran) { render(); labels(); }
}
function labels() {
  const b = night.buttons(), canWalk = night.walking;
  if (b.main !== shownMain) { shownMain = b.main; $('main').textContent = b.main || ''; $('main').classList.toggle('off', !b.main); $('main').classList.toggle('yes', !!b.hold); input.yes = false; }
  if (b.side !== shownSide) { shownSide = b.side; $('side').textContent = b.side || ''; $('side').classList.toggle('off', !b.side); }
  if (canWalk !== shownWalk) { shownWalk = canWalk; document.body.classList.toggle('still', !canWalk); }
  const keys = canWalk ? 'Arrows to walk. Space to act.' : [b.main && `${b.hold ? 'Hold space' : 'Space'}: ${b.main.toLowerCase()}.`, b.side && `Down: ${b.side.toLowerCase()}.`].filter(Boolean).join(' ');
  $('keys').hidden = !keys;
  if ($('keys').textContent !== keys) $('keys').textContent = keys;
}

// ---------- input ----------
const press = () => { unlock(); input.goTo = null; if (night.buttons().hold) { input.yes = true; navigator.vibrate?.(20); } else night.act(); };
const pressSide = () => { unlock(); input.goTo = null; night.side(); };
function hold(el, down, up) {
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture(e.pointerId); el.classList.add('down'); down(); });
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(ev, () => { el.classList.remove('down'); up?.(); });
}
const walk = (side, on) => { input[side] = on; if (on) { input.goTo = null; unlock(); } };
hold($('left'), () => walk('left', true), () => walk('left', false));
hold($('right'), () => walk('right', true), () => walk('right', false));
hold($('main'), press, () => { input.yes = false; });
hold($('side'), pressSide);
canvas.addEventListener('pointerdown', (e) => {
  if (!night.walking) return;
  const r = canvas.getBoundingClientRect(); unlock(); input.goTo = ((e.clientX - r.left) / r.width) * vw + cam;
});
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => {
  if (KEYS[e.code]) { walk(KEYS[e.code], true); e.preventDefault(); }
  if (e.target.closest?.('.panel')) return; // Enter and Space belong to the focused panel button
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { press(); e.preventDefault(); }
  if ((e.code === 'KeyE' || e.code === 'ArrowDown' || e.code === 'KeyS') && !e.repeat) { if (night.walking) press(); else pressSide(); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; if (e.code === 'Space' || e.code === 'Enter') input.yes = false; });
const letGo = () => { input.left = input.right = input.yes = false; };
window.addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); suspend(document.hidden); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- panels ----------
const KEY = 'me-time';
const saved = () => { try { return clamp(+localStorage.getItem(KEY) || 0, 0, NIGHTS.length - 1); } catch { return 0; } };
const save = (i) => { try { localStorage.setItem(KEY, i); } catch { /* private window */ } };

function open(i) {
  at = i; night = new NIGHTS[i](); cut = true;
  setPad(0, 0.5); setDrone(0, 0.5); setSea(0, 0.5);
  $('end').hidden = true;
  if (night.titled) {
    document.body.classList.remove('playing'); $('title').hidden = false;
    const s = i === 0 ? saved() : 0;
    $('resume').hidden = !s; $('resume').textContent = s ? `Back to night ${new NIGHTS[s]().no}` : '';
  } else begin();
}
function begin() {
  unlock(); setRain(0.16, 0.5); if (at) save(at);
  $('title').hidden = true; $('end').hidden = true; document.body.classList.add('playing'); document.activeElement?.blur();
  if (night.titled) night.start(); else night.go('intro');
}
function finish() {
  night.go('card');
  const r = night.result?.();
  if (!r) return open(at + 1); // straight on, no card
  $('night').textContent = r.title || `Night ${night.no}`;
  $('lines').replaceChildren(...r.lines.map((t) => Object.assign(document.createElement('p'), { textContent: t })));
  $('again').textContent = r.button;
  if (at === NIGHTS.length - 1) save(0); else save(at + 1);
  document.body.classList.remove('playing'); $('end').hidden = false; $('again').focus();
}
$('start').addEventListener('click', begin);
$('resume').addEventListener('click', () => { unlock(); open(saved()); if (night.titled) begin(); });
$('again').addEventListener('click', () => open((at + 1) % NIGHTS.length));

resize();
const wanted = clamp((+new URLSearchParams(location.search).get('night') || 1) - 1, 0, NIGHTS.length - 1); // ?night=3 jumps ahead
open(wanted);
if (location.search.includes('debug')) window.game = { get night() { return night; }, input, step, render, open };
requestAnimationFrame(frame);
