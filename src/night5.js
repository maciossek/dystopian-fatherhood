// Night 4980: she goes to check on him. He doesn't even have to ask.
import { Buf, addLight, approach, clamp, lerp } from './gfx.js';
import * as art from './art.js';
import { Night } from './night.js';
import { dadFront, mix, wifeFront, wifeSide } from './people.js';
import { sfx, setDrone, setPad, setRain } from './audio.js';
const { H, FLOOR } = art, W = 360, SOFA = 148, HER = 164, HIM = 132, DOOR = 286, PIC = 216, GREY = 0xb8b4b0;

const TALK = [
  [['dad', 'you look nice.'], ['wife', 'he picked it.']],
  [['dad', 'we could go away. us two.'], ['wife', 'he gets carsick.']],
  [['dad', 'remember the sea?'], ['wife', "he didn't like it."]],
  [['dad', 'i miss you.'], ['wife', 'hm? sorry. i was listening.']],
];
const HELD = ['i missed this.', 'just us.', "it's so quiet.", 'what did we use to talk about?'];
const STALLS = [
  { label: 'It was the rain', len: 7.6, run: (n) => n.tell([['dad', 'that was the rain.'], ['wife', 'maybe.'], 0.8, () => { sfx.cough(); n.leak = 1; }, 0.9, ['wife', "rain doesn't cough."]]) },
  { label: 'It was me', len: 6, run: (n) => n.tell([['dad', 'that was me.'], () => sfx.ow(), 0.5, ['wife', 'then drink something.'], () => { sfx.cough(); n.leak = 1; }]) },
  { label: "I'll go", len: 5.4, run: (n) => n.tell([['dad', "i'll go."], 0.4, ['wife', 'he only wants me.']]) },
  { label: 'Stay', len: 13, run: (n) => { n.near_ = 1; n.tell([['dad', 'stay. please.'], ['wife', 'okay.'], 3, ['wife', "he's so quiet now."], 0.8, ['wife', 'too quiet.'], () => { n.near_ = 0; }]); } },
];

export class Night5 extends Night {
  constructor() {
    super(4980);
    this.scene = scene; this.bounds = [40, 330]; this.dad.eyes = 'gone'; this.dad.pose = 'none'; this.dad.x = HIM;
    this.close = 0; this.held = 0; this.said_ = 0; this.talk = 0; this.gone = 0; this.leak = 0; this.warm = 0.35; this.open = 0; this.near_ = 0; this.up = false; this.pop = 0;
    this.list = [{ t: 'talk' }, { t: 'hold hands' }, { t: 'her' }];
    this.spots = [{ id: 'sofa', x: SOFA, r: 26, label: 'Sit' }, { id: 'pic', x: PIC, r: 16, label: 'Look' }, { id: 'door', x: DOOR, r: 20, label: 'Listen' }];
  }
  start() { this.go('play'); setPad(0.05, 2); setRain(0.08, 1); this.say('wife', "he's asleep. come here.", 1.2); }
  get walking() { return this.phase === 'alone'; }
  buttons() {
    if (this.phase === 'play') return { main: 'Hold her hand', hold: true, side: this.talk < TALK.length && !this.chat ? 'Say something' : undefined };
    return super.buttons();
  }
  side() {
    if (this.phase !== 'play') return super.side();
    if (this.chat || this.talk >= TALK.length) return;
    this.chat = true; this.list[0].done = true; this.tell(TALK[this.talk++], () => { this.chat = false; });
  }
  tick(dt) {
    this.leak = Math.max(0, this.leak - dt * 0.35);
    if (this.phase === 'play' || this.phase === 'cough') this.warm = 0.35 + this.close * 0.65;
  }
  play(dt, input) {
    this.close = approach(this.close, input.yes ? 1 : 0, dt * (input.yes ? 0.55 : 0.8)); setPad(0.05 + 0.15 * this.close, 0.4);
    if (this.close > 0.9) {
      this.held += dt; this.list[1].done = true;
      if (!this.chat && !this.speech && this.said_ < HELD.length && this.held > this.said_ * 3.6 + 0.3) this.say('wife', HELD[this.said_++]);
    }
    if (this.countdown(dt) && !this.chat) {
      this.go('cough'); this.speech = null; setPad(0.1, 0.4);
      this.tell([0.8, () => { sfx.cough(0.8); this.leak = 1; }, 1.3, ['wife', 'was that him?'], 0.6, () => { sfx.cough(); this.leak = 1; }, 1, () => this.question({
        who: 'wife', text: "you don't mind, do you?", stalls: STALLS, slow: 1.5, patience: ["it's just for a minute.", 'he needs me.', 'you can come too. later.', "i'll be right back."], almost: 'you were being nice.', midway: ['wife', 'mummy is coming.'],
        drain: (h) => { this.gone = h; this.warm = 1 - h; this.close = clamp(1 - h * 8); this.open = clamp((h - 0.72) * 4); setPad(0.18 * (1 - h), 0.12, h); setDrone(0.2 * h, 0.15); }, yes: () => this.left_(),
      })]);
    }
  }
  cough(dt) { this.close = approach(this.close, 0.5, dt); }
  stall() { this.close = approach(this.close, this.near_ ? 1 : 0.6, 0.02); super.stall(); }
  left_() {
    this.go('given'); this.gone = 1; this.open = 1; this.warm = 0; setPad(0, 0.3);
    this.tell([0.3, ['dad', 'i don\'t mind.'], () => { this.shutting = true; sfx.shut(); }, 0.8, () => this.mine(2), ['wife', 'there. mummy is here.'], 1.2, () => {
      this.go('alone'); this.up = true; this.dad.pose = 'stand'; this.dad.x = HIM; setDrone(0.04, 1); this.say('tv', '...and now, the sea.', 1.4);
    }]);
  }
  given(dt) { if (this.shutting) this.open = approach(this.open, 0, dt * 3); }
  alone() {}
  use(id) {
    if (this.busyUntil > this.t) return;
    if (id === 'door') {
      this.dad.stun = 0.4; this.ear = (this.ear || 0) + 1; this.busyUntil = this.t + 5.5;
      if (this.ear === 1) this.tell([0.3, ['wife', 'is someone there?'], 0.4, ['kid', 'no.']]);
      else if (this.ear === 2) this.tell([0.3, ['kid', 'tell the one with the man.'], ['wife', 'what man?']]);
      else this.say('dad', "they're laughing.");
    }
    if (id === 'pic') { this.look_ = (this.look_ || 0) + 1; this.say('dad', this.look_ === 1 ? "it's the two of them." : 'i took the picture.'); }
    if (id === 'sofa') {
      this.dad.pose = 'none'; this.up = false; this.go('sit'); this.lids = 0;
      this.tell([1, ['dad', "she'll be right back."], 2.6, () => this.go('out')]);
    }
  }
  sit(dt) { this.lids = approach(this.lids, 0.7, dt * 0.2); }

  focus(vw) {
    if (this.phase === 'sit') return SOFA;
    if (this.up) return this.dad.x + this.dad.dir * 10;
    if (this.phase === 'given') return vw < 220 ? 250 : 205;
    const g = this.phase === 'cough' ? 0.35 * this.leak : this.gone;
    return lerp(vw < 220 ? SOFA : 165, vw < 220 ? 232 : 205, clamp(g * 1.2));
  }
  speaker(who) {
    if (who === 'tv') return [SOFA, 150];
    if (who === 'kid') return [DOOR, 60];
    if (who === 'wife') return this.gone >= 1 ? [DOOR, 60] : this.gone > 0.06 ? [herX(this.gone), 86] : [HER - this.close * 6, 78];
    return this.up ? [this.dad.x, 80] : [HIM, 78];
  }
  clockShown() { return this.phase === 'play'; }
  result() {
    const s = Math.round(this.held);
    return { lines: [`You held her hand for ${s} second${s === 1 ? '' : 's'}.`, 'She said one minute.', 'He feels safe.'], button: 'Put him to bed' };
  }
}
const herX = (g) => lerp(HER + 8, DOOR, clamp((g - 0.06) / 0.86));

const scene = {
  W,
  base() {
    const c = new Buf(W, H);
    c.rect(0, 0, W, FLOOR, 0x7c7480); for (let x = 0; x < W; x += 14) c.rect(x, 0, 6, FLOOR, 0x746c78);
    c.rect(0, FLOOR - 6, W, 6, 0x4c4844).rect(0, FLOOR, W, 34, 0x786860); for (let y = FLOOR; y < H; y += 7) c.rect(0, y, W, 1, 0x403834);
    c.poly([[80, 152], [220, 152], [240, 176], [60, 176]], 0x6c4c50);
    // the picture: two people, nicely framed
    c.rect(PIC - 15, 58, 30, 36, 0x8c7050).rect(PIC - 12, 61, 24, 30, 0xb8c0b8).rect(PIC - 12, 78, 24, 13, 0x7c9c70);
    c.rect(PIC - 6, 69, 6, 6, 0xd8b098).rect(PIC - 7, 67, 8, 3, 0xa06c3c).rect(PIC - 7, 69, 2, 8, 0xa06c3c).rect(PIC - 6, 76, 7, 15, 0x9c7484).rect(PIC + 2, 77, 5, 5, 0xe4c0a8).rect(PIC + 2, 75, 5, 3, 0x4c382e).rect(PIC + 2, 82, 5, 9, 0x8c9cb4);
    return c.rect(DOOR - 18, 62, 36, 84, 0x54483e).rect(52, 62, 2, 84, 0x6c6058).rect(46, 143, 14, 3, 0x6c6058).poly([[46, 50], [60, 50], [66, 66], [40, 66]], 0x94846c);
  },
  light() {
    const m = new Float32Array(W * H * 3);
    for (let i = 0; i < m.length; i += 3) { m[i] = 0.05; m[i + 1] = 0.055; m[i + 2] = 0.09; }
    addLight(m, W, H, { x: PIC, y: 74, r: 46, i: 0.18, col: [0.8, 0.8, 1], steps: 4 });
    return m;
  },
  maps() {
    const tv = new Float32Array(W * H * 3), warm = new Float32Array(W * H * 3), door = new Float32Array(W * H * 3);
    addLight(tv, W, H, { x: SOFA, y: 176, r: 128, i: 0.75, col: [0.4, 0.62, 1], steps: 7 });
    addLight(warm, W, H, { x: SOFA, y: 104, r: 88, i: 0.8, col: [1, 0.68, 0.42], steps: 8, sy: 1.2 });
    addLight(door, W, H, { x: DOOR, y: 146, r: 220, i: 0.9, col: [1, 0.72, 0.42], steps: 9, poly: [[DOOR - 14, 146], [DOOR + 14, 146], [DOOR - 40, 180], [60, 180]] });
    addLight(door, W, H, { x: DOOR, y: 108, r: 120, i: 0.4, col: [1, 0.72, 0.42], steps: 6 });
    return [tv, warm, door];
  },
  mix: (n) => [0.72 + 0.18 * Math.sin(n.t * 9) * Math.sin(n.t * 2.3) + (n.t % 2.7 < 0.12 ? 0.25 : 0), n.warm * 0.85, n.open],
  draw(f, n) {
    const { t, dad: d } = n;
    // sofa
    f.poly([[96, 96], [200, 96], [204, 146], [92, 146]], 0x5c6058).rect(86, 112, 14, 34, 0x6c7068).rect(196, 112, 14, 34, 0x6c7068).rect(99, 126, 98, 14, 0x747870).rect(148, 126, 1, 14, 0x545850);
    f.rect(DOOR + 14 - Math.round(28 * (1 - n.open)), 66, Math.round(28 * (1 - n.open)), 80, 0x6c5c4c);
    if (n.open < 0.4) f.rect(DOOR - 12, 105, 2, 3, 0xa89468).rect(DOOR - 8, 76, 16, 18, 0xb8b09c).line(DOOR - 3, 91, DOOR - 3, 84, 0x9c7484).ell(DOOR - 3, 82, 1.6, 1.6, 0x9c7484).line(DOOR + 3, 91, DOOR + 3, 87, 0x4c6c8c).ell(DOOR + 3, 85, 1.4, 1.4, 0x4c6c8c);
    if (n.gone <= 0.06) wifeFront(f, HER - n.close * 5, 127, { t, lean: -n.close * 4, look: n.leak > 0.1 || n.phase === 'cough' || n.phase === 'ask' ? 1 : n.close > 0.5 ? -1 : 0, eyes: n.close > 0.95 && n.phase === 'play' ? 'closed' : 'open', smile: n.close > 0.6 && n.phase === 'play', reach: n.close });
    if (!n.up) dadFront(f, HIM, 127, { t, hair: GREY, eyes: 'gone', look: n.gone > 0.06 ? 1 : 0, lean: n.close * 2, mouth: n.close > 0.7 && n.phase === 'play' ? 'smile' : 'flat', coat: 0x788292, nod: n.gone >= 1 ? 0.8 : 0 });
    else art.dad(f, d.x, { dir: d.dir, walk: d.walk, speed: clamp(Math.abs(d.v) / 50), nod: 0.8, t, eyes: 'gone', hair: GREY });
  },
  dyn(light, n) { if (n.up) addLight(light, W, H, { x: n.dad.x, y: 112, r: 44, i: 0.3, col: [0.72, 0.74, 0.85], steps: 5 }); },
  glow(f, n, lightAt) {
    const o = n.open, x = DOOR - 14;
    if (o > 0) { const w = Math.round(28 * o); f.rect(x, 66, w, 80, 0xd49a58).rect(x, 66, w, 12, 0xb07c44); } else { const l = Math.max(n.leak, n.up || n.phase === 'given' ? 0.5 : 0); if (l > 0.03) f.rect(x, 145, 28, 1, mix(0x100c0c, 0xd49a58, l)); }
    if (n.gone > 0.06 && n.gone < 1 || (n.gone >= 1 && o > 0.3)) { const X = herX(n.gone); wifeSide(f, X, { dir: 1, walk: X * 0.17, speed: n.gone < 0.92 ? 1 : 0, shade: X > DOOR - 14 ? [0.28, 0.22, 0.2] : lightAt(X, 112).map((v) => Math.min(1, v + 0.14)) }); }
    if (n.gone > 0.78 && o > 0.3) art.kid(f, DOOR + 6, { blink: n.kid.blink, shade: [0.24, 0.2, 0.2], y: FLOOR - 1 });
  },
};
