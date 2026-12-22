// Night 212: he takes your money. It's only two euros.
import { Buf, addLight, approach, clamp } from './gfx.js';
import * as art from './art.js';
import { Night } from './night.js';
import { mix } from './people.js';
import { sfx, setDrone, setPad, setRain, setSea } from './audio.js';
const { H, FLOOR } = art, W = 380, JAR = 231;

const FINDS = [
  { id: 'fridge', x: 60, label: 'Open fridge', text: 'one. under the peas.' },
  { id: 'washer', x: 104, label: 'Reach in', text: 'a sock. and one coin.' },
  { id: 'coat', x: 146, label: 'Check pockets', text: 'a coin. and a tooth.' },
  { id: 'duck', x: 180, label: 'Shake duck', text: 'it swallowed one.' },
  { id: 'pig', x: 290, label: 'Open his pig', text: "i'll pay it back." },
  { id: 'bin', x: 326, label: 'Dig', text: 'nobody saw that.' },
];
const STALLS = [
  { label: 'Empty pockets', len: 5.2, run: (n) => { n.moth = 1; sfx.cloth(); n.dad.pose = 'ow'; n.tell([['dad', 'look. nothing.'], 0.2, () => { n.dad.pose = 'stand'; }, ['kid', "there's a whole jar, dad."]]); } },
  { label: 'Make a sandwich', len: 5.4, run: (n) => { n.sandwich = true; sfx.cloth(); n.tell([['dad', 'i made you one.'], 0.2, ['kid', 'it has your bite in it.']]); } },
  { label: 'Say tomorrow', len: 4.6, run: (n) => n.tell([['dad', 'tomorrow.'], 0.1, ['kid', 'you said that yesterday.']]) },
  { label: 'No', len: 11.8, run: (n) => { n.tell([['dad', 'no. we have food here.'], ['kid', 'okay.'], 2.6, ['kid', "it's fine."], ['kid', 'i can watch them eat.']]); } },
];

export class Night2 extends Night {
  constructor() {
    super(212);
    this.scene = scene; this.bounds = [46, 340]; this.dad.x = 204; this.dad.dir = 1;
    this.found = {}; this.cents = 300; this.fly = []; this.jar = 1; this.sea = 0; this.dreaming = 0; this.pay = 0; this.day = 1; this.warm = 0.5; this.strip = 0; this.moth = 0;
    this.list = [{ t: 'find coins 0/6' }, { t: 'a weekend away' }];
  }
  start() { this.go('play'); this.say('dad', 'a few more coins.', 1); }

  get walking() { return this.phase === 'play'; }
  near() {
    const x = this.dad.x, s = FINDS.find((f) => !this.found[f.id] && Math.abs(f.x - x) < 13);
    return s || (Math.abs(x - JAR) < 24 ? { id: 'jar', label: 'Count it' } : undefined);
  }
  buttons() { return this.phase === 'shell' && this.pt > 0.5 ? { main: 'Listen to it' } : super.buttons(); }
  act() { if (this.phase === 'shell' && this.pt > 0.5) return this.hear(); super.act(); }
  use(id) {
    if (!id) return;
    if (id === 'jar') { this.toJar(); return; }
    const s = FINDS.find((f) => f.id === id); this.found[id] = this.t; this.say('dad', s.text, 0.9); this.dad.stun = 0.45;
    ({ fridge: sfx.creak, washer: sfx.cloth, coat: sfx.cloth, duck: sfx.squeak, pig: sfx.squeak, bin: sfx.cloth })[id]();
    this.after(0.35, () => { this.fly.push({ x: s.x, y: 112, k: 0 }); });
    this.list[0].t = `find coins ${Object.keys(this.found).length}/6`;
    this.list[0].done = Object.keys(this.found).length === 6;
    if (this.list[0].done) this.after(1.6, () => this.phase === 'play' && this.toJar());
  }
  tick(dt) {
    for (const c of this.fly) { c.k += dt * 1.5; if (c.k >= 1) { this.cents += 2; sfx.coin(); this.jar = 1.25; } }
    this.fly = this.fly.filter((c) => c.k < 1);
    this.jar = approach(this.jar, 1, dt); this.moth = Math.max(0, this.moth - dt * 0.2);
    this.dreaming = approach(this.dreaming, ['dream', 'arrive', 'ask', 'stall', 'thanks', 'listen'].includes(this.phase) ? 1 : 0, dt * 0.8);
  }
  play(dt) { if (this.countdown(dt)) this.toJar(); }
  toJar() { this.auto = 206; this.go('tojar'); }
  tojar() {
    if (Math.abs(this.dad.x - this.auto) > 4 || this.fly.length) return;
    this.auto = null; this.dad.v = 0; this.dad.dir = 1; this.go('dream');
    setPad(0.17, 1.4); setSea(0.35, 1.5); setRain(0.05, 2);
    this.tell([0.3, ['dad', `${this.cents} euro.`], ['dad', 'a weekend by the sea.'], ['dad', 'just me.'], 2.4, () => { this.go('arrive'); this.kid.mode = 'room'; this.kid.x = 120; }]);
  }
  dream(dt) { this.warm = approach(this.warm, 1, dt * 0.4); this.sea = approach(this.sea, 1, dt * 0.35); }
  arrive(dt) {
    const k = this.kid, g = 176 - k.x; k.speed = g > 1 ? 1 : 0; k.walk = g > 1 ? k.walk + dt * 9 : 0; k.x = Math.min(176, k.x + dt * 24);
    if (Math.floor(k.walk / Math.PI) !== this.foot) { this.foot = Math.floor(k.walk / Math.PI); if (g > 1) sfx.smallStep(0.12); }
    if (g > 1 || this.met) return;
    this.met = true; this.dad.dir = -1;
    this.tell([0.4, ['kid', 'dad?'], ...(this.found.pig ? [['kid', 'my pig is lighter.']] : []), () => this.question({
      text: "it's two euros for lunch.", stalls: STALLS, slow: 0.6, patience: ['everyone else has it.', 'the lady writes it down.', 'please.'],
      drain: (h) => { this.pay = h; this.warm = 1 - h * 0.2; }, yes: () => this.paid(),
    })]);
  }
  paid() {
    this.go('thanks'); this.pay = 0; this.cents -= 2; this.given = true; sfx.coin(); this.warm = 1;
    this.tell([0.4, ['kid', 'thank you.'], 0.6, ['kid', 'yesterday was fish.'], ['kid', 'i threw it away.'], 1, () => this.question({
      text: 'and tomorrow?', slow: 2.3, patience: ["it's only two euros.", 'every day has a lunch.', "i'm still growing."], almost: 'you were counting.',
      drain: (h) => this.years(h), yes: () => this.broke(),
    })]);
  }
  // Two euros a day, for as long as it takes. Half way in, there is nothing left to take but the room.
  years(h) {
    const was = this.day;
    this.day = Math.round(1 + 3419 * h * h); this.strip = h; this.warm = clamp(1 - h * 1.1); this.sea = clamp(1 - h * 2);
    if (this.day !== was && this.t - (this.lastFlip || 0) > 0.07) { this.lastFlip = this.t; sfx.key(); }
    setPad(0.17 * clamp(1 - h * 1.6), 0.12, h); setSea(0.35 * clamp(1 - h * 2), 0.15); setDrone(0.2 * h, 0.15);
  }
  get money() { const h = this.strip, m = this.cents; return h < 0.5 ? Math.round(m * (1 - h * 2)) : -Math.round(((h - 0.5) * 2) ** 2 * 6528); }
  broke() {
    this.strip = 1; this.day = 3420; this.go('given'); setPad(0, 0.3); setSea(0, 0.3); this.warm = 0;
    this.tell([0.8, ['dad', 'yes.'], 1, ['kid', 'thank you for the trip.'], () => { this.mine(1); }, ['kid', 'we went to the sea. with school.'], ['kid', 'it was boring.'], 0.5, () => { this.shell_ = true; sfx.click(); setDrone(0.04, 1); }, ['kid', 'i brought you a shell.'], () => this.go('shell')]);
  }
  hear() {
    this.go('listen'); this.dad.pose = 'phone'; setSea(0.4, 0.8);
    this.after(5.5, () => { setSea(0, 0.6); this.go('out'); });
  }

  focus() { return ['play', 'tojar'].includes(this.phase) ? this.dad.x + this.dad.dir * 12 : 203; }
  speaker(who) { return who === 'kid' ? [this.kid.x, 158, true] : [this.dad.x, 80]; }
  clockShown() { return this.phase === 'play'; }
  result() {
    const c = Object.keys(this.found).length;
    return { lines: [`You found ${c} coin${c === 1 ? '' : 's'}.`, 'He had 3,420 lunches.', 'He is always hungry.'], button: 'Go out for once' };
  }
}
const scene = {
  W,
  base() {
    const c = new Buf(W, H);
    c.rect(0, 0, W, FLOOR, 0x7c8478); for (let y = 0; y < 90; y += 10) c.rect(0, y, W, 1, 0x707868);
    for (let y = 90; y < FLOOR; y += 9) for (let x = (y % 2) * 6; x < W; x += 12) c.frame(x, y, 13, 10, 0x687068);
    c.rect(0, FLOOR - 5, W, 5, 0x4c4844).rect(0, FLOOR, W, H - FLOOR, 0x8c8880);
    for (let y = FLOOR, r = 0; y < H; y += 9, r++) for (let x = -(r * 7); x < W; x += 24) c.rect(x + (r & 1 ? 12 : 0), y, 12, 9, 0x5c5c5c);
    c.rect(246, 54, 28, 26, 0xb8b0a0).rect(246, 54, 28, 7, 0x983830).rect(274, 100, 34, 3, 0x6c5644); // calendar, shelf
    return c;
  },
  light() {
    const m = new Float32Array(W * H * 3);
    for (let i = 0; i < m.length; i += 3) { m[i] = 0.05; m[i + 1] = 0.06; m[i + 2] = 0.09; }
    addLight(m, W, H, { x: 30, y: 90, r: 120, i: 0.3, col: [0.4, 0.58, 0.95], steps: 6 });
    addLight(m, W, H, { x: 340, y: 80, r: 90, i: 0.14, col: [0.5, 0.6, 0.9], steps: 5 });
    return m;
  },
  maps() {
    const m = new Float32Array(W * H * 3), g = new Float32Array(W * H * 3);
    addLight(m, W, H, { x: JAR, y: 44, r: 190, i: 1, col: [1, 0.72, 0.42], steps: 9, poly: [[JAR - 8, 40], [JAR + 8, 40], [JAR + 92, 180], [JAR - 92, 180]] });
    addLight(m, W, H, { x: JAR, y: 84, r: 104, i: 0.3, col: [1, 0.66, 0.36], steps: 6 });
    addLight(g, W, H, { x: 60, y: 104, r: 74, i: 0.9, col: [0.75, 0.95, 1], steps: 7 });
    return [m, g];
  },
  mix: (n) => [n.warm * 0.88 + 0.12, n.found.fridge && n.t - n.found.fridge < 1.4 ? 1 : 0],
  draw(f, n) {
    const { dad: d, t } = n, s = n.strip, has = (k) => s < k, cold = n.found.fridge && n.t - n.found.fridge < 1.4;
    if (has(0.94)) {
      f.rect(44, 66, 33, 80, 0xb0b4b0).rect(44, 92, 33, 1, 0x6c706c).rect(72, 74, 2, 12, 0x6c706c).rect(72, 98, 2, 16, 0x6c706c).rect(49, 98, 13, 15, 0xc8c0a8).line(53, 110, 53, 104, 0x4c6c8c).ell(53, 102, 1.4, 1.4, 0x4c6c8c).line(58, 110, 58, 107, 0xa84c44).ell(58, 105, 1.2, 1.2, 0xa84c44);
      if (cold) f.rect(47, 69, 27, 21, 0xf0fcff).rect(50, 80, 8, 3, 0x6ca050).rect(62, 77, 5, 6, 0xc05048);
    }
    if (has(0.9)) f.rect(88, 108, 36, 4, 0x7c6450).rect(90, 112, 32, 34, 0xa8a8a4).ell(106, 130, 10, 10, 0x6c706c).ell(106, 130, 7, 7, 0x20262c).rect(93, 115, 10, 3, 0x6c706c).ell(106 + Math.round(Math.sin(t * 2) * 2), 133, 3, 2, 0x8c5c64);
    f.rect(138, 70, 16, 2, 0x504840); if (has(0.84)) f.poly([[141, 72], [150, 72], [155, 118], [136, 118]], 0x5c6878).line(146, 74, 146, 117, 0x3c4654);
    if (has(0.98)) f.ell(180, 158, 5, 3.4, 0xe0b438).ell(184, 153, 3, 3, 0xe0b438).rect(187, 153, 2, 2, 0xd07030).px(185, 152, 0x181010);
    f.rect(316, 122, 20, 24, 0x4c544c).rect(314, 119, 24, 3, 0x5c645c);
    f.ell(290, 94, 8, 6, 0xd08c94).rect(284, 98, 3, 3, 0xb0707c).rect(293, 98, 3, 3, 0xb0707c).ell(298, 94, 2, 2, 0xe0a0a8).px(294, 91, 0x201418).rect(286, 88, 3, 2, n.found.pig ? 0x201418 : 0xb0707c);
    if (has(0.72)) art.guitar(f, 268, FLOOR);
    f.textC(String(n.day), 260, 66, 0x383030);
    f.rect(212, 121, 42, 3, 0x8c7058).rect(215, 124, 3, 22, 0x5c4a3c).rect(248, 124, 3, 22, 0x5c4a3c);
    if (n.sandwich && !n.given) f.rect(214, 117, 9, 4, 0xc8a070).rect(214, 118, 9, 1, 0x6ca050);
    if (d.pose === 'ow') f.rect(d.x - 14, 132, 5, 6, 0xb8b0a8).rect(d.x + 9, 132, 5, 6, 0xb8b0a8);
    art.dad(f, d.x, { dir: d.dir, walk: d.walk, speed: clamp(Math.abs(d.v) / 50), pose: d.pose, t, nod: s * 0.5 });
    if (n.moth > 0) { const k = 1 - n.moth, x = d.x + 14 + Math.sin(t * 7) * 6 + k * 30, y = 128 - k * 90, w = Math.sin(t * 40) > 0 ? 2 : 1; f.rect(x - w, y, w, 2, 0xc8c0b0).rect(x + 1, y, w, 2, 0xc8c0b0); }
  },
  dyn(light, { dad: d }) { addLight(light, W, H, { x: d.x, y: 112, r: 46, i: 0.34, col: [0.72, 0.74, 0.85], steps: 5 }); },
  glow(f, n, lightAt) {
    const { kid: k, dad: d, t } = n;
    // lamp
    f.rect(JAR, 0, 1, 34, 0x100c0c).poly([[JAR - 5, 32], [JAR + 6, 32], [JAR + 12, 41], [JAR - 11, 41]], 0x1c1614).rect(JAR - 10, 41, 21, 1, mix(0x2c2018, 0xffd890, n.warm));
    // the jar
    if (!n.shell_) {
      const full = clamp(n.money / 312), h = Math.round(13 * full), lit = 0.3 + 0.7 * n.warm;
      f.rect(JAR - 7, 103, 15, 18, mix(0, 0x3c4648, lit)).frame(JAR - 7, 103, 15, 18, mix(0, 0x8c9c9c, lit)).rect(JAR - 6, 101, 13, 2, mix(0, 0x8c9c9c, lit));
      if (h > 0) { f.rect(JAR - 6, 120 - h, 13, h, mix(0, n.jar > 1.02 ? 0xf8d070 : 0xc89038, lit)); for (let i = 0; i < h; i += 2) f.rect(JAR - 6 + ((i * 5) % 9), 120 - i - 1, 3, 1, mix(0, 0xf0c868, lit)); }
      f.rect(JAR - 5, 110, 11, 6, mix(0, 0xc8c0a8, lit)).rect(JAR - 3, 112, 7, 1, mix(0, 0x483c38, lit));
      const s = `${n.money} euro`;
      if (n.phase !== 'intro') f.textC(s, JAR + 7, 132, n.money < 0 ? 0xd04030 : 0xa88850);
    } else if (n.phase !== 'listen' && n.phase !== 'out') f.ell(JAR, 118, 4, 3, 0xd8b8a0).line(JAR - 3, 119, JAR, 115, 0xa07c6c).line(JAR + 3, 119, JAR, 115, 0xa07c6c);
    if (d.pose === 'phone') f.rect(d.x - 17, 103, 5, 5, 0xd8b8a0);
    for (const c of n.fly) { const e = c.k * c.k * (3 - 2 * c.k), x = c.x + (JAR - c.x) * e, y = 112 - Math.sin(c.k * Math.PI) * 46 - 8 * e; f.ell(x, y, 2, Math.abs(Math.sin(c.k * 14)) * 2 + 0.4, 0xf8d070); }
    if (k.mode === 'room') {
      art.kid(f, k.x, { ...k, y: FLOOR + 2, shade: lightAt(k.x, 122).map((v) => Math.min(1, v * 0.8 + 0.16)) });
      // coins on their way to him
      if (n.pay > 0) { const e = n.pay; f.ell(JAR + (k.x + 6 - JAR) * e, 104 - Math.sin(e * Math.PI) * 26 + 20 * e, 2, 2, 0xf8d070); }
      if (n.asking && n.strip > 0 && n.strip < 0.55) for (let i = 0; i < 4; i++) { const e = (t * 1.6 + i / 4) % 1; f.ell(JAR + (k.x + 6 - JAR) * e, 104 - Math.sin(e * Math.PI) * 30 + 20 * e, 2, Math.abs(Math.sin(e * 12)) * 2 + 0.4, 0xf0c050); }
    }
    // the dream
    if (n.dreaming > 0.03) {
      const his = n.phase === 'listen', q = n.dreaming, X = 160, Y = 29, w = 62, h = 38, sea = his ? 1 : n.sea, ink = (c) => mix(0x08080c, c, Math.min(1, q * 1.2) * (his ? 0.7 : 0.35 + 0.65 * sea));
      f.ell(203, 82, 1.5, 1.5, ink(0xc0c8d0)).ell(200, 75, 2.5, 2, ink(0xc0c8d0));
      f.rect(X - 2, Y - 1, w + 4, h + 2, ink(0xc0c8d0)).rect(X - 1, Y - 2, w + 2, h + 4, ink(0xc0c8d0)).rect(X, Y, w, h, ink(0xe8a868)).rect(X, Y, w, 12, ink(0xc87c68));
      f.ell(X + 44, Y + 17, 5, 5, ink(0xffe0a0)).rect(X, Y + 18, w, 12, ink(0x4c7c90));
      const tide = Math.round(3 * Math.sin(t * 0.9) - 9 * (1 - sea)); // the tide goes out
      f.rect(X, Y + 27 + tide, w, 13 - tide, ink(0xc8a878)).rect(X, Y + 27 + tide, w, 1, ink(0xf0f0e8));
      for (let i = 0; i < 4; i++) f.rect(X + ((i * 19 + t * 3) % (w - 6)), Y + 20 + i, 5, 1, ink(0x88b0b8));
      f.line(X + 14, Y + 37, X + 22, Y + 30, ink(0x6c4c3c), 1).line(X + 12, Y + 27, X + 17, Y + 34, ink(0xa84c44), 2).line(X + 17, Y + 34, X + 23, Y + 34, ink(0xa84c44), 2);
      if (his) f.rect(X + 13, Y + 23, 5, 5, ink(0xe4c0a8)).rect(X + 12, Y + 22, 6, 2, ink(0x4c382e)).rect(X + 15, Y + 28, 4, 5, ink(0xb0bccc)).rect(X + 19, Y + 31, 5, 2, ink(0x8c9cb4));
      else if (n.dreaming > 0.9 && sea > 0.45) f.rect(X + 13, Y + 22, 5, 6, ink(0xd0a48c)).rect(X + 12, Y + 22, 6, 2, ink(0x5c5048)).rect(X + 14, Y + 28, 5, 5, ink(0x788292)).rect(X + 19, Y + 31, 8, 2, ink(0x5c5862));
    }
  },
};
