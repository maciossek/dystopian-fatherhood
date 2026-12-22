import { Buf, addLight, clamp, lerp, textWidth, wrap } from './gfx.js';
import * as art from './art.js';
import { Night1 } from './night1.js';
import { unlock, suspend, setRain } from './audio.js';

const { WORLD, H, FLOOR, AT } = art;
const $ = (id) => document.getElementById(id);
const canvas = $('game'), ctx = canvas.getContext('2d', { alpha: false });
const FLAT = art.flat(), LIGHT = art.staticLight(), DOOR = art.doorLight();
const f = new Buf(WORLD, H), light = new Float32Array(LIGHT.length);
const GRAIN = Float32Array.from({ length: 8192 }, () => (Math.random() - 0.5) * 5);
const INK = 0x968f86, CRAYON = 0xb83a38;

let vw = 320, view, image, vignette, cam = 120, night = new Night1();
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
function lightAt(x, y) { const o = (clamp(Math.round(y), 0, H - 1) * WORLD + clamp(Math.round(x), 0, WORLD - 1)) * 3; return [light[o], light[o + 1], light[o + 2]]; }

function render() {
  const n = night, { dad: d, kid: k, t } = n;
  f.copy(FLAT);
  // back to front, unlit
  if (d.pose !== 'guitar') art.guitar(f, AT.guitar, FLOOR);
  art.chair(f, false);
  art.doorLeaf(f, n.open);
  art.bed(f, { front: k.inBed ? 'kid' : d.pose === 'bed' ? 'dad' : 'empty', hug: n.hug, t });
  for (const o of n.toys) {
    if (o.kind === 'duck') f.ell(o.x, 158, 5, 3.4, 0xe0b438).ell(o.x + 4, 153, 3, 3, 0xe0b438).rect(o.x + 7, 153, 2, 2, 0xd07030).px(o.x + 5, 152, 0x181010);
    else if (o.live) f.rect(o.x - 3, 150, 7, 4, 0xc84038).rect(o.x - 2, 148, 2, 2, 0xe06858).rect(o.x + 1, 148, 2, 2, 0xe06858);
  }
  if (d.pose !== 'bed') art.dad(f, d.x, { dir: d.dir, walk: d.walk, speed: clamp(Math.abs(d.v) / 50), pose: d.pose, nod: d.pose === 'guitar' ? n.strum : d.nod, t, eyes: d.pose === 'sit' && n.phase !== 'alone' ? 'closed' : 'open' });
  art.chair(f, true); art.lamp(f); art.curtain(f);
  if (d.hidden === 'curtain') f.rect(d.x - 7, 143, 7, 3, 0x746850).rect(d.x + 2, 143, 7, 3, 0x746850).rect(d.x - 8, 96, 2, 48, 0x7c6068).rect(d.x + 8, 96, 2, 48, 0x503c44);
  if (d.hidden === 'lamp') art.lamp(f);

  // light
  const x0 = Math.round(cam), x1 = Math.min(WORLD, x0 + vw), spill = n.open;
  for (let i = 0; i < light.length; i++) light[i] = LIGHT[i] + DOOR[i] * spill;
  const wash = d.pose === 'phone' ? { r: 48, i: 0.75, col: [0.55, 0.85, 1.1] } : { r: 46, i: 0.4, col: [0.72, 0.74, 0.85] };
  addLight(light, WORLD, H, { x: d.x + (d.pose === 'phone' ? -12 : 0), y: 112, steps: 5, ...wash });
  if (k.out) addLight(light, WORLD, H, { x: k.x, y: 122, r: 34, i: 0.34, col: [1, 0.86, 0.72], steps: 4 });
  for (let y = 0; y < H; y++) for (let x = x0, o = (y * WORLD + x0) * 3; x < x1; x++, o += 3) { f.d[o] *= light[o]; f.d[o + 1] *= light[o + 1]; f.d[o + 2] *= light[o + 2]; }

  // things that glow, and him
  art.windowView(f, t);
  art.door(f, n.open, n.phase === 'play' ? n.noise : 0);
  const ticking = n.clock ?? `0:${String(Math.ceil(n.phase === 'play' || n.phase === 'title' ? n.left : n.wokeWith ?? 0)).padStart(2, '0')}`;
  const hot = n.phase === 'play' && n.left < 10 && n.left % 1 > 0.5 ? 0xff5040 : 0xc02c24;
  f.textC(ticking, 310, 55, hot).rect(296, 65, Math.round(28 * clamp(n.left / 45)), 1, 0x701814);
  if (d.pose === 'phone') f.rect(d.x + (d.dir < 0 ? -17 : 15), 105, 2, 7, 0xe0f4ff); else f.rect(312, 120, 8, 2, 0x34505c);
  if (n.open > 0.6 && !k.inBed) {
    const inDoor = !k.out, L = lightAt(k.x, 124), shade = inDoor ? [0.3, 0.24, 0.22] : L.map((v) => Math.min(1.05, v + 0.12));
    const s = clamp((k.x - 300) / 60) * n.open;
    if (s > 0) f.darken([[k.x - 5, 147], [k.x + 5, 147], [k.x - 57, 169], [k.x - 86, 175], [k.x - 108, 174], [k.x - 109, 169], [k.x - 90, 163]], 1 - 0.8 * s, FLOOR);
    art.kid(f, k.x, { walk: k.walk, speed: k.speed, blink: k.blink, shade, rub: k.rub });
  }
  post(x0);
}

function speaker() {
  const n = night, w = n.speech.who;
  if (w === 'kid') return n.kid.inBed ? [40, 98] : [n.kid.x, 98];
  if (w === 'wife') return [52, 94];
  if (w === 'phone') return [n.dad.x - 14, 92];
  return [n.dad.x, n.dad.pose === 'sit' ? 86 : 78];
}

function post(x0) {
  const n = night, v = view.d, shake = n.shake > 0 ? Math.round(Math.sin(n.t * 70) * n.shake * 2) : 0;
  for (let y = 0; y < H; y++) for (let x = 0; x < vw; x++) {
    const s = (y * WORLD + clamp(x + x0 + shake, 0, WORLD - 1)) * 3, o = (y * vw + x) * 3, k = vignette[y * vw + x];
    v[o] = f.d[s] * k; v[o + 1] = f.d[s + 1] * k; v[o + 2] = f.d[s + 2] * k;
  }
  // eyelids
  if (n.lids > 0) for (let x = 0; x < vw; x++) {
    const c = 14 * (1 - ((x - vw / 2) / (vw / 2)) ** 2), top = Math.round(n.lids * (92 + 14) - c), bot = Math.round(H - (n.lids * (92 + 14) - c));
    if (top > 0) view.rect(x, 0, 1, top, 0x020203); if (bot < H) view.rect(x, bot, 1, H - bot, 0x020203);
  }
  hud(x0);
  const px = image.data, g0 = (Math.floor(n.t * 12) * 1237) & 8191, dim = 1 - n.fade * (n.phase === 'title' ? 0 : 1), base = n.phase === 'title' ? 0.62 : 1;
  for (let i = 0, o = 0; i < v.length; i += 3, o += 4) {
    const g = GRAIN[(i / 3 + g0) & 8191], m = dim * base;
    px[o] = Math.round((v[i] * m + g) / 5) * 5; px[o + 1] = Math.round((v[i + 1] * m + g) / 5) * 5; px[o + 2] = Math.round((v[i + 2] * m + g) / 5) * 5; px[o + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
}

function hud(x0) {
  const n = night;
  if (n.phase === 'title') return;
  if (n.phase !== 'out' && n.phase !== 'card') n.list.forEach((l, i) => {
    const y = 7 + i * 10, w = textWidth(l.t);
    view.text(l.t, 7, y, l.done ? 0x4a4744 : l.mine ? 0x4a4744 : INK);
    if (l.done) view.rect(6, y + 3, w + 2, 1, 0x6c6660);
    if (l.mine) view.line(5, y + 4, 8 + w, y + 2, CRAYON).text('mine', 12 + w, y, CRAYON);
  });
  // keep the time visible when the wall clock is off screen
  if (n.phase === 'play' && (292 < x0 || 328 > x0 + vw)) { const s = `0:${String(Math.ceil(n.left)).padStart(2, '0')}`; view.text(s, vw - 8 - textWidth(s), 7, n.left < 10 ? 0xff5040 : 0xc8382e); }
  if (n.draft != null) { const s = `${n.draft}${n.t % 0.6 < 0.3 ? '_' : ''}`, x = clamp(n.dad.x - x0 - 46, 4, vw - 76); view.rect(x, 72, 72, 13, 0x0c1216).frame(x, 72, 72, 13, 0x40606c).text(s, x + 5, 75, 0xb0dce8); }
  if (n.speech) {
    const s = n.speech, [wx, wy] = speaker(), lines = wrap(s.text, Math.min(vw - 16, 150)), w = Math.max(...lines.map((l) => textWidth(l)));
    const x = clamp(Math.round(wx - x0 - w / 2), 6, vw - w - 6), y = Math.max(50, wy - lines.length * 10);
    const c = { kid: 0xe8d8c0, wife: 0xc8b0a4, dad: 0xa8b4c4, phone: 0x90c4d4 }[s.who];
    let shown = Math.floor(s.shown);
    view.rect(x - 4, y - 3, w + 8, lines.length * 10 + 4, 0x050507);
    for (const [i, l] of lines.entries()) { view.text(l.slice(0, Math.max(0, shown)), x, y + i * 10, c); shown -= l.length + 1; }
  }
  if (n.asking && n.hold > 0) { const w = Math.round(40 * clamp(n.hold)); view.rect(vw / 2 - 20, 166, 40, 2, 0x201c1c).rect(vw / 2 - w / 2, 166, w, 2, 0xc8b8a0); }
}

// ---------- loop ----------
function camera(dt) {
  const n = night, late = n.phase === 'ask' || n.phase === 'given' || n.phase === 'follow';
  const focus = n.phase === 'waking' && n.pt > 0.4 ? AT.door : n.phase === 'leaving' || n.phase === 'tucked' ? n.kid.x - 30 : late ? lerp(n.dad.x, n.kid.x, 0.35) : n.phase === 'title' ? 330 : n.dad.x + n.dad.dir * 12;
  const to = clamp(focus - vw / 2, 0, WORLD - vw);
  cam += (to - cam) * Math.min(1, dt * 3);
}
let last = 0, acc = 0, shownMain, shownSide;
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
  const b = night.buttons();
  if (b.main !== shownMain) { shownMain = b.main; $('main').textContent = b.main || ''; $('main').classList.toggle('off', !b.main); $('main').classList.toggle('yes', b.main === 'Yes'); if (b.main !== 'Yes') input.yes = false; }
  if (b.side !== shownSide) { shownSide = b.side; $('side').textContent = b.side || ''; $('side').classList.toggle('off', !b.side); }
}

// ---------- input ----------
const press = () => { unlock(); input.goTo = null; if (night.asking) { input.yes = true; } else if (night.phase === 'play') night.act(); };
const pressSide = () => { unlock(); input.goTo = null; if (night.phase !== 'play') night.act(); };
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
  if (night.phase === 'title') return;
  const r = canvas.getBoundingClientRect(); unlock(); input.goTo = ((e.clientX - r.left) / r.width) * vw + cam;
});
const KEYS = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right' };
window.addEventListener('keydown', (e) => {
  if (KEYS[e.code]) { walk(KEYS[e.code], true); e.preventDefault(); }
  if (e.target.closest?.('.panel')) return; // Enter and Space belong to the focused panel button
  if ((e.code === 'Space' || e.code === 'Enter') && !e.repeat) { press(); e.preventDefault(); }
  if ((e.code === 'KeyE' || e.code === 'ArrowDown' || e.code === 'KeyS') && !e.repeat) { if (night.phase === 'play') press(); else pressSide(); e.preventDefault(); }
});
window.addEventListener('keyup', (e) => { if (KEYS[e.code]) input[KEYS[e.code]] = false; if (e.code === 'Space' || e.code === 'Enter') input.yes = false; });
const letGo = () => { input.left = input.right = input.yes = false; };
window.addEventListener('blur', letGo);
document.addEventListener('visibilitychange', () => { letGo(); suspend(document.hidden); });
document.addEventListener('contextmenu', (e) => e.preventDefault());
document.addEventListener('gesturestart', (e) => e.preventDefault());

// ---------- panels ----------
function begin() { unlock(); setRain(0.16, 0.5); $('title').hidden = true; $('end').hidden = true; document.body.classList.add('playing'); document.activeElement?.blur(); night.start(); }
function finish() {
  night.go('card');
  const s = Math.round(night.stall), done = night.list.filter((l) => l.done).length;
  $('waited').textContent = `You made him wait ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}. He didn't mind.`;
  $('done').textContent = `You did ${['nothing', 'one thing', 'two things', 'three things'][done]} for yourself.`;
  document.body.classList.remove('playing'); $('end').hidden = false; $('again').focus();
}
$('start').addEventListener('click', begin);
$('again').addEventListener('click', () => { night = new Night1(); begin(); });

resize(); cam = clamp(330 - vw / 2, 0, WORLD - vw); night.fade = 0;
if (location.search.includes('debug')) window.game = { get night() { return night; }, input, step, render };
requestAnimationFrame(frame);
