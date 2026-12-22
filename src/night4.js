// Night 3377: he takes your looks. Everyone says so.
import { Buf, addLight, approach, clamp, lerp } from './gfx.js';
import { H } from './art.js';
import { Night } from './night.js';
import { GREEN, mix } from './people.js';
import { sfx, setDrone, setPad, setRain } from './audio.js';
const W = 360, DX = 162, KX = 213;

const STALLS = [
  { label: 'Fog the mirror', len: 6.4, run: (n) => { sfx.breath(); n.fogTo = 1; n.after(2.2, () => { n.smiley = true; sfx.squeak(); }); n.after(2.8, () => n.say('kid', 'i drew us.')); n.after(5.4, () => { n.fogTo = 0; n.smiley = false; }); } },
  { label: 'Pull a face', len: 5, run: (n) => { n.silly = 1; n.after(1.1, () => { n.kidSilly = 1; }); n.after(1.6, () => n.say('kid', 'we do the same face.')); n.after(4.4, () => { n.silly = 0; n.kidSilly = 0; }); } },
  { label: 'Light off', len: 5.6, run: (n) => { sfx.lightswitch(); n.power = 0; n.after(2, () => n.say('kid', 'i can still see you.')); n.after(5, () => { sfx.lightswitch(); n.power = 1; }); } },
  { label: 'No', len: 9, run: (n) => n.tell([['dad', 'no. you look like mum.'], 0.8, ['kid', 'mum says i look like you.'], 1, ['kid', 'from before.']]) },
];

export class Night4 extends Night {
  constructor() {
    super(3377, 20);
    this.scene = scene; this.stub = 1; this.mess = 1; this.smile = 0; this.step_ = 0; this.glow = 0; this.age = 0; this.rise = 0; this.power = 1; this.fog = 0; this.fogTo = 0; this.look = 0; this.flexed = 0; this.good = 0; this.feel = 0;
    this.list = [{ t: 'shave' }, { t: 'comb hair' }, { t: 'look nice' }];
  }
  start() { this.go('play'); this.say('dad', 'i used to look like someone.', 1); }
  get asking() { return this.phase === 'ask'; }
  buttons() {
    if (this.phase === 'play') return { main: this.stub > 0.01 ? 'Shave' : this.mess > 0.01 ? 'Comb' : this.smile ? undefined : 'Smile', side: 'Flex' };
    if (this.phase === 'blind' && this.pt > 0.6 && !this.speech) return { main: 'Feel around' };
    return super.buttons();
  }
  act() {
    if (this.phase === 'blind' && this.pt > 0.6 && !this.speech) return this.grope();
    if (this.phase !== 'play') return;
    if (this.stub > 0.01) { this.stub = Math.max(0, this.stub - 0.2); this.stroke = 0.3; sfx.shave(); if (this.stub < 0.01) { this.stub = 0; this.list[0].done = true; } }
    else if (this.mess > 0.01) { this.mess = Math.max(0, this.mess - 0.25); this.stroke = 0.3; sfx.comb(); if (this.mess < 0.01) { this.mess = 0; this.list[1].done = true; } }
    else if (!this.smile) this.beam();
  }
  side() {
    if (this.phase !== 'play') return super.side();
    if (this.flex > 0) return;
    this.flex = 1; this.flexed++; sfx.cloth(); if (this.flexed === 2) { sfx.ow(); this.say('dad', 'ow.', 0.7); }
  }
  tick(dt) {
    this.fog = approach(this.fog, this.fogTo, dt * 1.4); this.flex = Math.max(0, (this.flex || 0) - dt * 1.4); this.stroke = Math.max(0, (this.stroke || 0) - dt);
    if (this.smile && this.age < 0.05) this.good += dt;
  }
  play(dt) { this.glow = (1 - this.stub) * 0.3 + (1 - this.mess) * 0.3; if (this.countdown(dt)) this.beam(); }
  // The good bit.
  beam() {
    this.go('proud'); this.smile = 1; this.list[2].t = 'look nice'; setPad(0.18, 1.2); setRain(0.05, 2);
    this.tell([1, ['dad', this.stub > 0 ? 'good enough.' : 'oh. there you are.'], 1.2, ['dad', 'still got it.'], 1.4, () => { this.go('arrive'); sfx.creak(); }]);
  }
  proud(dt) { this.glow = approach(this.glow, 1, dt * 0.5); }
  arrive(dt) {
    this.rise = approach(this.rise, 1, dt * 0.4);
    if (this.rise < 1 || this.met) return;
    this.met = true; this.look = 1; setPad(0.1, 1);
    this.tell([0.3, ['kid', 'what are you doing?'], ['dad', 'nothing.'], () => this.question({
      text: 'do i look like you?', stalls: STALLS, slow: 1.5, patience: ['a little bit?', 'look closer.', "you're not looking.", 'please.'], midway: ['kid', 'a bit more.'], almost: 'it was working.',
      drain: (h) => { this.age = h; setPad(0.18 * (1 - h), 0.12, h); setDrone(0.22 * h, 0.15); }, yes: () => this.taken(),
    })]);
  }
  ask(dt, input) { this.look = 1; super.ask(dt, input); }
  taken() {
    this.go('given'); this.age = 1; setPad(0, 0.3);
    this.tell([0.8, ['dad', 'yes.'], 1.2, ['kid', 'everyone says i have your eyes.'], () => { this.mine(2); this.going = true; }, 3, ['dad', 'turn the light on.'], 1, ['kid', 'it is on.'], () => { setDrone(0.05, 1); this.go('blind'); }]);
  }
  given(dt) { if (this.going) { this.blur = approach(this.blur, 13, dt * 2.4); this.lids = approach(this.lids, 0.45, dt * 0.12); } }
  blind(dt) { this.lids = approach(this.lids, 0.5, dt * 0.1); }
  grope() {
    const i = this.feel++; this.pt = 0; sfx.cloth();
    if (i === 0) this.say('dad', 'a towel.'); else if (i === 1) this.say('dad', 'the wall.');
    else { this.go('led'); this.tell([['dad', 'a small hand.'], 0.6, ['kid', 'this way, dad.'], () => this.go('out')]); }
  }

  focus() { return this.rise > 0.3 ? 186 : DX + 4; }
  speaker(who) { return who === 'kid' ? [KX, 134, true] : [DX, 30]; }
  clockShown() { return this.phase === 'play'; }
  result() { return { lines: [`You looked good for ${Math.max(1, Math.round(this.good))} seconds.`, 'He has your eyes.', 'He looks great.'], button: 'Sit with her a while' }; }
}

// Your face, close up. age takes the hair, then the skin, then the eyes.
function face(b, x, y, n) {
  const { age: a, stub, mess } = n, hair = mix(0x5c4840, 0xb8b4b0, a * 2), skin = mix(mix(0xc8a090, 0xe0b498, n.glow), 0x8c8480, a * 1.3), dk = mix(skin, 0x201418, 0.35), droop = Math.round(clamp(a * 1.6) * 3), s = n.silly ? 1 : 0, smile = n.smile && a < 0.3 && !s;
  // shoulders, bare
  const flex = Math.sin((n.flex || 0) * Math.PI) * 6;
  b.poly([[x - 15, y + 30], [x + 15, y + 30], [x + 38, y + 40 - flex + droop], [x + 42, y + 62], [x - 42, y + 62], [x - 38, y + 40 - flex + droop]], dk).rect(x - 8, y + 18, 17, 16, dk).poly([[x - 6, y + 34], [x + 6, y + 34], [x, y + 46]], skin);
  if (flex > 1) b.ell(x - 34, y + 44 - flex, 7, 6, skin).ell(x + 34, y + 44 - flex, 7, 6, skin);
  b.rect(x - 20, y - 2, 4, 9, skin).rect(x + 17, y - 2, 4, 9, dk);
  b.poly([[x - 14, y - 20], [x + 14, y - 20], [x + 18, y - 10], [x + 18, y + 8], [x + 12, y + 22], [x + 5, y + 27], [x - 5, y + 27], [x - 12, y + 22], [x - 17, y + 8], [x - 17, y - 10]], skin).poly([[x + 11, y - 16], [x + 18, y - 10], [x + 18, y + 8], [x + 12, y + 22], [x + 5, y + 27], [x + 12, y + 6]], mix(skin, dk, 0.6));
  // hair: gets thinner as it goes
  const top = y - 26 + Math.round(a * 4), keep = 1 - clamp(a * 1.7 - 0.3);
  if (keep > 0) b.poly([[x - 18 * keep, y - 12], [x - 17 * keep, top + 4], [x - 9 * keep, top], [x + 10 * keep, top], [x + 17 * keep, top + 4], [x + 18 * keep, y - 12], [x + 8 * keep, y - 17], [x - 9 * keep, y - 16]], hair).line(x - 10 * keep, top + 2, x + 9 * keep, top + 4, mix(hair, 0xffffff, 0.15));
  b.rect(x - 18, y - 12, 3, 9, hair).rect(x + 16, y - 12, 3, 9, hair);
  if (mess > 0.01) for (let i = 0; i < Math.round(mess * 9); i++) { const hx = x - 15 + ((i * 13) % 31); b.line(hx, top + 5, hx + ((i % 3) - 1) * 4, top - 3 - (i % 4), hair, 2); }
  // brows, eyes
  const e = clamp(a * 2.6 - 1.6), ey = y - 1, L = n.look * 2, brow = s ? -4 : 0;
  b.rect(x - 11, ey - 6 + brow, 7, 2, hair).rect(x + 5, ey - 6 - (s ? 0 : brow), 7, 2, hair);
  for (const cx of [x - 7, x + 8]) {
    b.ell(cx, ey, 4, 2.6, mix(0xe8e0d8, 0x1c1012, e)); if (e > 0) b.ell(cx, ey, 4 * e, 3.4 * e, 0x140c0e);
    if (e < 0.7) { const px = cx + (s ? (cx < x ? 2 : -2) : L); b.ell(px, ey, 2.2, 2.4, mix(GREEN, 0x2c2024, e * 1.4)).rect(px, ey, 1, 1, 0x081008); if (e < 0.3) b.px(px - 1, ey - 1, 0xf0fff4); }
    b.rect(cx - 4, ey - 3, 9, 1, dk); const bag = clamp(0.5 - n.glow * 0.5 + a); if (bag > 0.2) b.rect(cx - 3, ey + 4, 7, 1, mix(skin, 0x503848, bag * 0.8)); if (a > 0.4) b.rect(cx - 2, ey + 6, 5, 1, dk);
    if (n.t % 4.3 < 0.12 && e < 0.7) b.ell(cx, ey, 4, 2.6, dk);
  }
  b.line(x + 1, y + 2, x + 2, y + 8, dk).rect(x - 2, y + 9, 5, 1, dk);
  // stubble, in patches, so each stroke shows
  if (stub > 0.01) for (let j = 0; j < 14; j++) for (let i = -13; i <= 13; i++) if ((i * 7 + j * 5) % 3 === 0 && (i + 13) / 27 < stub + 0.02 && Math.abs(i) < 14 - Math.max(0, j - 5) && !(j < 4 && Math.abs(i) < 6)) b.px(x + i, y + 10 + j, 0x6c5a54);
  // mouth
  if (s) b.ell(x + 1, y + 17, 6, 4, 0x3c1c20).rect(x - 1, y + 18, 5, 7, 0xc86870);
  else if (smile) b.rect(x - 6, y + 16, 14, 1, 0x6c3434).rect(x - 5, y + 17, 12, 2, 0xf0e8dc).rect(x - 4, y + 19, 10, 1, 0x6c3434).px(x - 7, y + 15, 0x6c3434).px(x + 8, y + 15, 0x6c3434);
  else b.rect(x - 5, y + 17, 11, 1, 0x5c3434).px(x - 6, y + 17 + (droop ? 1 : 0), 0x5c3434).px(x + 6, y + 17 + (droop ? 1 : 0), 0x5c3434);
  if (a > 0.25) { const c = mix(skin, dk, clamp((a - 0.25) * 2)); b.line(x - 9, y + 10, x - 11, y + 16, c).line(x + 10, y + 10, x + 12, y + 16, c).rect(x - 9, y - 12, 18, 1, c).rect(x - 7, y - 15, 14, 1, c); }
  // razor or comb
  if (n.stroke > 0) { const k = 1 - n.stroke / 0.3; if (n.mess === 1) { const X = lerp(x - 14, x + 14, 1 - stub) + k * 4; b.rect(X, y + 11 + k * 6, 6, 3, 0xd0d8d8).line(X + 3, y + 14 + k * 6, X + 10, y + 32, 0xb84848, 2); } else { const X = lerp(x - 14, x + 12, k); b.rect(X - 5, top + 2, 12, 2, 0x28343c); for (let i = 0; i < 12; i += 2) b.rect(X - 5 + i, top + 4, 1, 4, 0x28343c); } }
}

function boy(b, x, y, n) {
  const a = n.age, skin = 0xe4c0a8, dk = 0xb08c80, hair = mix(0x4c382e, 0x5c4840, a), e = clamp(a * 2.6 - 1.6), s = n.kidSilly, blink = n.t % 3.7 < 0.13;
  b.poly([[x - 8, y + 18], [x + 8, y + 18], [x + 20, y + 25], [x + 23, y + 60], [x - 23, y + 60], [x - 20, y + 25]], 0xb0bccc); for (let i = 0; i < 40; i += 6) b.rect(x - 20, y + 26 + i, 41, 2, 0x5c7ca4);
  b.rect(x - 4, y + 12, 9, 8, dk).rect(x - 15, y - 1, 3, 6, skin).rect(x + 13, y - 1, 3, 6, dk);
  b.poly([[x - 11, y - 14], [x + 11, y - 14], [x + 13, y - 6], [x + 13, y + 6], [x + 7, y + 15], [x - 7, y + 15], [x - 13, y + 6], [x - 13, y - 6]], skin);
  b.poly([[x - 9, y - 19], [x + 9, y - 19], [x + 14, y - 13], [x + 14, y - 4], [x + 10, y - 7 - a * 3], [x - 10, y - 7 - a * 3], [x - 14, y - 4], [x - 14, y - 13]], hair);
  if (a > 0.5) b.line(x - 8, y - 16, x + 8, y - 14, mix(hair, 0xffffff, 0.2));
  for (const cx of [x - 6, x + 6]) {
    if (blink) { b.rect(cx - 2, y + 1, 5, 1, dk); continue; }
    if (e > 0) b.ell(cx, y, 3.4, 2.6, mix(skin, 0xf0ece4, e)); b.ell(cx + (s ? (cx < x ? 1 : -1) : -e), y, 1.8 + e * 0.5, 2, mix(0x2c2428, GREEN, e)); if (e > 0.3) b.px(cx - e, y, 0x081008); b.px(cx - 1, y - 1, 0xf0fff4);
  }
  b.rect(x, y + 5, 2, 1, dk);
  if (s) b.ell(x, y + 10, 4, 3, 0x3c1c20).rect(x - 1, y + 10, 3, 5, 0xc86870); else { b.rect(x - 3, y + 10, 7, 1, 0x9c6460); if (a > 0.7) b.px(x - 4, y + 9, 0x9c6460).px(x + 4, y + 9, 0x9c6460); }
}

const glass = new Buf(124, 100);
const scene = {
  W,
  base() {
    const c = new Buf(W, H);
    c.rect(0, 0, W, H, 0x8c9c90); for (let y = 0; y < H; y += 12) { c.rect(0, y, W, 1, 0x5c6c64); for (let x = ((y / 12) & 1) * 9; x < W; x += 18) c.rect(x, y, 1, 12, 0x5c6c64); }
    for (const [x, y, k] of [[104, 96, 50], [262, 30, 70], [272, 84, 40]]) for (let i = 0; i < k; i++) c.rect(x + Math.round(Math.sin(i / 7) * 1.4), y + i, 1, 1, 0x4c4434);
    return c.rect(116, 18, 132, 108, 0x4c5450).rect(120, 22, 124, 100, 0x586c64).rect(108, 132, 148, 9, 0xb8c0b8).rect(114, 141, 136, 39, 0x98a098).rect(178, 120, 4, 12, 0x788480).rect(174, 119, 12, 3, 0x98a4a0).rect(232, 122, 8, 10, 0x8c8478).line(237, 122, 240, 112, 0xb84848).line(234, 122, 232, 113, 0x4c7ca8);
  },
  light() { const m = new Float32Array(W * H * 3); for (let i = 0; i < m.length; i += 3) { m[i] = 0.022; m[i + 1] = 0.032; m[i + 2] = 0.036; } return m; },
  maps() {
    const cold = new Float32Array(W * H * 3), warm = new Float32Array(W * H * 3);
    addLight(cold, W, H, { x: 182, y: 16, r: 124, i: 0.74, col: [0.62, 0.95, 0.72], steps: 7 });
    addLight(cold, W, H, { x: 182, y: 72, r: 70, i: 0.4, col: [0.9, 0.95, 0.85], steps: 5 });
    addLight(warm, W, H, { x: DX, y: 66, r: 84, i: 0.62, col: [1, 0.72, 0.5], steps: 7 });
    return [cold, warm];
  },
  mix: (n) => { const hum = n.t % 5.1 < 0.07 ? 0.6 : 1; return [n.power * hum * (1 - n.age * 0.25), n.power * n.glow * (1 - n.age)]; },
  draw(f, n) {
    glass.rect(0, 0, 124, 100, 0x586c64).rect(0, 0, 124, 100, 0x50645c);
    face(glass, DX - 120, 50, n);
    if (n.rise > 0) boy(glass, KX - 120, 62 + Math.round((1 - n.rise) * 62), n);
    if (n.fog > 0.02) for (let y = 0; y < 100; y++) for (let x = 0; x < 124; x++) { const q = Math.hypot(x - 62, y - 50) / 78; if (q < n.fog * 1.2) { const o = (y * 124 + x) * 3, k = 0.86 * Math.min(1, (n.fog * 1.2 - q) * 4); for (const [i, v] of [130, 150, 144].entries()) glass.d[o + i] = lerp(glass.d[o + i], v, k); } }
    if (n.smiley) { const c = 0x34443e; for (let a = 0; a < 6.3; a += 0.05) glass.rect(80 + Math.cos(a) * 15, 48 + Math.sin(a) * 16, 2, 2, c); glass.rect(74, 42, 3, 3, c).rect(84, 42, 3, 3, c); for (let i = -7; i <= 7; i++) glass.rect(80 + i, 56 - Math.round((i * i) / 12), 2, 2, c); }
    f.blit(glass, 120, 22);
  },
  glow(f, n) {
    const on = n.power > 0; f.rect(152, 8, 60, 4, on ? 0xc8f0d0 : 0x141c18).rect(152, 12, 60, 1, on ? 0x4c6054 : 0x0c100e);
    if (!on && n.rise > 0.9) { const b = n.t % 3.7 < 0.13; if (!b) for (const x of [KX - 6, KX + 6]) f.rect(x - 1, 83, 2, 2, 0xb8d8c8); } // still there
    if (n.phase === 'given' && n.going && n.power) for (const x of [KX - 6, KX + 6]) if (!(n.t % 3.7 < 0.13)) f.rect(x - 1, 83, 2, 2, 0x98f0c0);
  },
};
