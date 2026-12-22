// Night 1204: he takes your friends. They never look away from the stool. Only from you.
import { Buf, addLight, clamp, lerp } from './gfx.js';
import * as art from './art.js';
import { Night } from './night.js';
import { dadFront, kidCoat, mix } from './people.js';
import { sfx, setDrone, setPad, setRain } from './audio.js';
const { H, FLOOR } = art, W = 360, MID = 180;
const GREYING = 0x74706c;

const STALLS = [
  { label: 'Hide behind beer', len: 4.2, run: (n) => { n.hide = true; n.tell([1.6, ['kid', 'i can see your ears.'], () => { n.hide = false; }]); } },
  { label: "Say it's late", len: 4.8, run: (n) => n.tell([['dad', "it's very late."], 0.2, ['kid', "it's late for you too."]]) },
  { label: 'Buy him juice', len: 5, run: (n) => { sfx.clink(); n.juice = true; n.tell([['dad', 'one juice. to go.'], 0.2, ['kid', 'thank you. can i sit?']]); } },
  { label: 'No', len: 15.6, run: (n) => n.tell([['dad', 'no. go home to mum.'], ['kid', 'okay.'], () => { n.leaving = true; }, 2.2, () => { sfx.bell(); n.kid.mode = 'none'; n.leaving = false; }, 1.2, () => { n.kid.mode = 'window'; }, ['friend', 'is that your kid?'], ['friend', 'in the rain?'], 0.8, ['friend', 'let him in, man.'], () => { sfx.bell(); n.kid.mode = 'room'; n.kid.x = 212; n.kid.speed = 0; n.wet = true; }]) },
];

export class Night3 extends Night {
  constructor() {
    super(1204, 22);
    this.scene = bar; this.step_ = 0; this.laugh = 0; this.cheers = 0; this.beer = 1; this.out = 0; this.warm = 1; this.busy = 0; this.flips = 0; this.mat = 0;
    this.list = [{ t: 'one beer' }, { t: 'tell a joke' }, { t: 'friends' }];
    this.bounds = [40, 330];
  }
  start() { this.go('play'); setPad(0.14, 2); setRain(0.04, 1); this.say('friend', 'look who made it!', 1); this.cheers = 1; }

  get walking() { return this.phase === 'street'; }
  buttons() {
    if (this.phase === 'play') return this.busy > 0 ? { side: 'Flip mat' } : { main: ['Cheers', 'Drink', 'Tell a joke', 'Go on', 'Finish it', 'Cheers', 'Drink'][this.step_ % 7], side: 'Flip mat' };
    return super.buttons();
  }
  act() {
    if (this.phase !== 'play') return super.act();
    if (this.busy > 0) return;
    const s = this.step_++ % 7, joke = this.step_ < 8;
    if (s === 0 || s === 5) { sfx.clink(); this.cheers = 1.6; this.busy = 1; if (s === 5) this.say('friend', 'to bedtime!', 0.8); }
    if (s === 1 || s === 6) { sfx.gulp(); this.beer = Math.max(0.15, this.beer - 0.35); this.sip = 1; this.busy = 1; this.list[0].done = true; }
    if (s === 2) { this.busy = 2.6; this.tell([['dad', joke ? 'my son asks what i do for fun.' : 'so my son asks me again.']]); }
    if (s === 3) { this.busy = 1.6; this.tell([['friend', 'and?']]); }
    if (s === 4) { this.busy = 3.4; this.tell([['dad', joke ? 'i said: your bedtime.' : 'i said: this.'], () => { sfx.laugh(); this.laugh = 2.6; this.list[1].done = true; }]); }
  }
  side() { if (this.phase !== 'play') return super.side(); if (this.mat > 0) return; this.mat = 1; sfx.key(); this.flips++; if (this.flips === 5) this.say('friend', 'legend.', 1); if (this.flips === 12) this.say('friend', 'are you okay?', 1); }

  tick(dt) {
    this.busy = Math.max(0, this.busy - dt); this.laugh = Math.max(0, this.laugh - dt); this.cheers = Math.max(0, this.cheers - dt); this.mat = Math.max(0, this.mat - dt * 2.2); this.sip = Math.max(0, (this.sip || 0) - dt);
    if (this.leaving) { this.kid.x += 34 * dt; this.kid.speed = 1; this.kid.walk += dt * 9; }
  }
  play(dt) {
    if (this.countdown(dt) && this.busy <= 0) {
      this.go('arrive'); this.busy = 0; sfx.bell(); this.kid.x = 212; setPad(0.08, 0.6);
      this.tell([0.9, () => { this.kid.mode = 'room'; }, 0.5, ['kid', 'dad?'], 0.3, ['kid', 'mum said you were here.'], () => this.question({
        text: 'can i come too?', stalls: STALLS, slow: 1.2, patience: ['i can be quiet.', 'i know a joke.', 'please.', "i'll sit where you sit."], midway: ['friend', 'hey, little man!'], almost: 'they waved at me.',
        drain: (h) => { this.out = h; setPad(0.14 * (1 - h), 0.12, h); setDrone(0.2 * h, 0.15); }, yes: () => this.swap(),
      })]);
    }
  }
  swap() {
    this.go('given'); this.out = 1; this.seated = true; this.kid.mode = 'none'; setPad(0.1, 0.8);
    this.tell([0.7, ['friend', 'what do you do for fun?'], 0.3, ['kid', 'dad.'], () => { sfx.laugh(1.3); this.laugh = 3.4; }, 2.6, ['kid', 'i told them you were tired.'], () => { this.mine(2); }, 1.4, () => { this.black = true; }, 0.8, () => this.outside()]);
  }
  outside() {
    this.scene = street; this.cut = true; this.black = false; this.dad.x = 222; this.dad.dir = -1; setPad(0.02, 0.5); setDrone(0.05, 1); setRain(0.3, 0.3); this.go('street');
    this.spots = [{ id: 'window', x: 180, r: 48, label: 'Knock' }, { id: 'pub', x: 282, r: 18, label: 'Go in' }, { id: 'bus', x: 70, r: 20, label: 'Go home' }];
    this.after(0.8, () => { sfx.laugh(0.35); this.laugh = 2.4; });
    this.after(9, () => { if (this.phase === 'street') { sfx.buzz(); this.say('phone', 'Martin: great kid!!'); } });
  }
  use(id) {
    if (id === 'window') {
      sfx.knock(); this.knocks = (this.knocks || 0) + 1; this.stare = 2.6; this.dad.stun = 0.5;
      if (this.knocks === 1) this.tell([1.1, ['friend', "who's that?"], ['kid', 'nobody.'], () => { sfx.laugh(0.35); this.laugh = 2.4; }]);
      else if (this.knocks === 2) this.after(0.8, () => { this.wave = 2.4; });
    }
    if (id === 'pub') { sfx.shut(); this.say('friend', 'sorry. four friends only.'); }
    if (id === 'bus') this.go('out');
  }
  street(dt) {
    this.stare = Math.max(0, (this.stare || 0) - dt); this.wave = Math.max(0, (this.wave || 0) - dt);
    if (this.t - (this.lastLaugh || this.t - 3) > 7) { this.lastLaugh = this.t; sfx.laugh(0.3); this.laugh = 2.2; } else this.lastLaugh ??= this.t;
  }

  focus() { return this.phase === 'street' || this.scene === street ? this.dad.x + this.dad.dir * 10 : this.kid.mode === 'window' ? 268 : this.kid.mode === 'room' ? 190 : MID; }
  speaker(who) {
    if (this.scene === street) return who === 'dad' || who === 'phone' ? [this.dad.x, 80] : who === 'kid' ? [180, 84] : this.near()?.id === 'pub' ? [282, 58] : [160, 78];
    if (who === 'kid') return this.seated ? [MID, 90] : [this.kid.x, 122];
    if (who === 'friend') return [240, 78];
    return [lerp(MID, -10, this.out), 80];
  }
  clockShown() { return this.phase === 'play'; }
  result() { return { lines: ['You have no new messages.', 'He has four friends.', 'He had a great time.'], button: 'Pull yourself together' }; }
}

const bar = {
  W,
  base() {
    const c = new Buf(W, H); let seed = 11; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    c.rect(0, 0, W, H, 0x5c4438).rect(20, 22, 262, 62, 0x3c2820); for (const y of [50, 82]) c.rect(20, y, 262, 3, 0x7c5438);
    for (const y of [50, 82]) for (let x = 26; x < 276; x += 8 + Math.floor(rnd() * 5)) { const h = 13 + Math.floor(rnd() * 8), col = [0x6c8c5c, 0xb87838, 0x8c5044, 0xa89868][Math.floor(rnd() * 4)]; c.rect(x, y - h + 5, 5, h - 5, col).rect(x + 1, y - h, 3, 6, col).rect(x, y - h + 6, 1, h - 7, 0xe8d0a0); }
    c.rect(0, 108, W, 6, 0xa87848).rect(0, 114, W, 40, 0x5c3828); for (let x = 8; x < W; x += 34) c.frame(x, 119, 26, 30, 0x482a20);
    return c.rect(0, 154, W, 26, 0x3c302c).rect(292, 24, 54, 72, 0x33241c);
  },
  light() {
    const m = new Float32Array(W * H * 3);
    for (let i = 0; i < m.length; i += 3) { m[i] = 0.05; m[i + 1] = 0.04; m[i + 2] = 0.06; }
    addLight(m, W, H, { x: MID, y: 40, r: 128, i: 0.62, col: [1, 0.5, 0.2], steps: 6, sy: 1.3 });
    addLight(m, W, H, { x: MID, y: 0, r: 260, i: 0.72, col: [1, 0.72, 0.42], steps: 7, poly: [[MID - 8, 0], [MID + 8, 0], [MID + 44, 180], [MID - 44, 180]] });
    addLight(m, W, H, { x: 318, y: 60, r: 60, i: 0.2, col: [0.4, 0.55, 0.9], steps: 5 });
    return m;
  },
  draw() {},
  glow(f, n) {
    const { t, kid: k } = n, warm = [0.98, 0.82, 0.66];
    // window, rain, sometimes him
    f.rect(296, 28, 46, 64, 0x10151f); for (let i = 0; i < 24; i++) f.rect(296 + ((i * 37) % 46), 28 + ((i * 31 + t * 95) % 60), 1, 4, 0x28344e);
    if (k.mode === 'window') f.poly([[311, 62], [327, 62], [329, 66], [329, 74], [325, 79], [313, 79], [309, 74], [309, 66]], 0x7c6c6c).poly([[312, 58], [326, 58], [330, 62], [330, 68], [308, 68], [308, 62]], 0x1c1820).rect(313, 71, 3, 3, 0x0c0a10).rect(322, 71, 3, 3, 0x0c0a10).rect(304, 80, 4, 6, 0x7c6c6c).rect(330, 80, 4, 6, 0x7c6c6c).poly([[310, 80], [328, 80], [332, 92], [306, 92]], 0x343c4c);
    f.rect(296, 54, 46, 2, 0x1c1410).frame(294, 26, 50, 68, 0x3c2a20);
    f.poly([[MID - 8, 12], [MID + 8, 12], [MID + 16, 20], [MID - 16, 20]], 0x140e0c).rect(MID - 1, 0, 2, 12, 0x140e0c).rect(MID - 13, 20, 26, 2, 0xffd890);
    const back = (x, y, s, side, i) => {
      const l = n.laugh > 0 ? Math.round(Math.abs(Math.sin(t * 12 + i)) * 2) : 0, up = n.cheers > 0 ? clamp(Math.sin((Math.min(1.6, n.cheers) / 1.6) * Math.PI) * 1.6) : 0; y -= l;
      f.rect(x - 1, 128, 3, 40, 0x0a0809).rect(x - 9, 166, 19, 3, 0x0a0809).rect(x - 11, 126, 23, 5, 0x120d0d);
      if (up > 0) { const hx = x + side * 22, hy = lerp(118, 84, up); f.line(x + side * 14, y + 24, hx, hy + 8, 0x0e0a0d, 4).rect(hx - 3, hy, 6, 9, 0xa86820).rect(hx - 3, hy - 2, 6, 3, 0xc8b890); }
      f.poly([[x - 9, y + 12], [x + 9, y + 12], [x + 17 * s, y + 20], [x + 15 * s, 130], [x - 15 * s, 130], [x - 17 * s, y + 20]], 0x100c10).ell(x, y + 4, 8, 10, 0x0e0a0d);
      for (let j = -5; j < 9; j++) f.px(x + side * Math.round(8 * Math.sqrt(1 - (j / 10) ** 2)), y + 4 + j, 0x8c5428);
      f.line(x + side * 9, y + 13, x + side * 16 * s, y + 20, 0x70401f).line(x + side * 16 * s, y + 21, x + side * 15 * s, y + 46, 0x4c2c18);
    };
    back(68, 82, 1.05, 1, 0); back(120, 78, 1, 1, 1); back(242, 80, 1.1, -1, 2); back(296, 84, 1, -1, 3);
    f.rect(MID - 1, 130, 3, 38, 0x0a0809).rect(MID - 9, 166, 19, 3, 0x0a0809).rect(MID - 11, 127, 23, 5, 0x1c1412);
    // you leave the light, he arrives in it
    const o = n.out, kx = lerp(212, MID, o);
    if (!n.seated) {
      const x = lerp(MID, -26, o * o), g = lerp(1, 0.16, clamp(o * 1.4)), sip = n.sip > 0 ? Math.sin(n.sip * Math.PI) : 0;
      dadFront(f, x, 128, { t, hair: GREYING, glass: true, arm: n.hide ? 1 : Math.max(sip * 0.9, clamp(n.cheers)), laugh: n.laugh > 0 ? 1 : 0, mouth: n.laugh > 0 ? 'open' : o > 0.05 || n.phase !== 'play' ? 'flat' : 'smile', look: n.phase === 'play' ? 0 : 1, shade: warm.map((v) => v * g) });
      if (n.hide) f.rect(x - 7, 84, 13, 17, 0xb87828).rect(x - 7, 81, 13, 4, 0xe0d0a8);
    }
    if (n.mat > 0) { const e = 1 - n.mat, w = Math.max(1, Math.abs(Math.cos(e * 9)) * 7); f.rect(MID + 24 - w / 2, 106 - Math.sin(e * Math.PI) * 34, w, 2, 0xd8d0b8); } else f.rect(MID + 20, 106, 8, 1, 0xa8a088);
    if (n.seated) { kidCoat(f, MID, 135, { blink: k.blink, smile: n.laugh > 0, t, talk: n.speech?.who === 'kid' ? 1 : 0, shade: warm }); f.rect(MID + 18, 95, 8, 12, 0xd8d8d0).rect(MID + 18, 95, 8, 2, 0x8c8478); }
    if (k.mode === 'room') {
      const v = lerp(0.42, 0.9, o), shade = (n.wet ? [0.7, 0.76, 0.95] : warm).map((c) => c * v);
      art.kid(f, kx + (k.x - 212), { ...k, y: lerp(172, 142, o), shade });
      if (n.juice) f.rect(kx + (k.x - 212) - 9, lerp(155, 125, o), 4, 6, mix(0, 0xe89838, v));
    }
  },
};

const inside = new Buf(100, 58);
const street = {
  W,
  base() {
    const c = new Buf(W, H);
    c.rect(0, 0, W, FLOOR, 0x6c5450); for (let y = 0, r = 0; y < FLOOR; y += 6, r++) { c.rect(0, y, W, 1, 0x54403c); for (let x = (r & 1) * 7; x < W; x += 14) c.rect(x, y, 1, 6, 0x54403c); }
    c.rect(0, FLOOR, W, 34, 0x5c6068); for (let x = 0; x < W; x += 38) c.line(x + 10, FLOOR, x - 8, H, 0x44484c); c.rect(0, 168, W, 2, 0x7c8084).rect(0, 170, W, 10, 0x3c4048);
    c.rect(126, 52, 108, 66, 0x342824).rect(264, 66, 36, 80, 0x3c2c24).frame(268, 70, 28, 34, 0x58423a).rect(290, 108, 2, 5, 0xa89468).rect(262, 46, 40, 14, 0x2c2420);
    c.rect(56, 52, 3, 94, 0x6c7478).rect(46, 52, 23, 15, 0x98a49c).text('BUS', 49, 56, 0x283430);
    return c;
  },
  light() {
    const m = new Float32Array(W * H * 3), w = [1, 0.62, 0.28];
    for (let i = 0; i < m.length; i += 3) { m[i] = 0.05; m[i + 1] = 0.06; m[i + 2] = 0.1; }
    addLight(m, W, H, { x: 180, y: 86, r: 110, i: 0.5, col: w, steps: 6 });
    addLight(m, W, H, { x: 180, y: 118, r: 150, i: 0.6, col: w, steps: 7, poly: [[126, 146], [234, 146], [280, 180], [80, 180]] });
    addLight(m, W, H, { x: 58, y: 56, r: 66, i: 0.4, col: [0.6, 0.75, 1], steps: 5 });
    addLight(m, W, H, { x: 282, y: 52, r: 44, i: 0.5, col: [1, 0.3, 0.2], steps: 5 });
    return m;
  },
  draw() {},
  dyn(light, { dad: d }) { addLight(light, W, H, { x: d.x, y: 116, r: 46, i: 0.3, col: [0.7, 0.75, 0.95], steps: 5 }); },
  glow(f, n, lightAt) {
    const { t } = n, d = n.dad, X = 130, look = n.stare > 0;
    inside.rect(0, 0, 100, 58, 0xa86428).rect(0, 0, 100, 18, 0x8c4c20).rect(0, 44, 100, 14, 0x5c3018); for (let x = 3; x < 98; x += 7) inside.rect(x, 10 + ((x * 5) % 4), 3, 8, 0x6c3818);
    inside.rect(46, 0, 8, 2, 0xffe8b0);
    for (const [i, x] of [12, 31, 69, 88].entries()) { const l = n.laugh > 0 ? Math.round(Math.abs(Math.sin(t * 12 + i)) * 2) : 0; inside.ell(x, 24 - l, 5, 6, 0x180e0c).poly([[x - 9, 36 - l], [x - 4, 30 - l], [x + 4, 30 - l], [x + 9, 36 - l], [x + 9, 58], [x - 9, 58]], 0x180e0c); if (look && !(n.wave > 0)) inside.rect(x - 3, 23, 1, 1, 0xd8b080).rect(x + 2, 23, 1, 1, 0xd8b080); }
    inside.poly([[43, 40], [57, 40], [61, 58], [39, 58]], 0x201418).ell(50, 34, 5, 5.5, 0x201418); if (look || n.wave > 0) inside.rect(48, 34, 1, 1, 0xf0d8a8).rect(52, 34, 1, 1, 0xf0d8a8);
    if (n.wave > 0) inside.line(58, 42, 64, 30 + Math.round(Math.sin(t * 9) * 2), 0x201418, 2);
    f.blit(inside, X, 56);
    art.dad(f, d.x, { dir: d.dir, walk: d.walk, speed: clamp(Math.abs(d.v) / 50), nod: 0.7, t, y: FLOOR + 6, hair: GREYING, shade: lightAt(d.x, 124) });
    f.text('PUB', 273, 50, Math.sin(t * 31) > 0.97 ? 0x4c1810 : 0xe04830);
    for (let i = 0; i < 70; i++) f.rect((i * 53) % W, (i * 47 + t * 190) % H, 1, 5, 0x2c3850);
  },
};
