// Night 6570: he takes your place. By now you want him to.
import { Buf, addLight, approach, clamp, lerp } from './gfx.js';
import * as art from './art.js';
import { Night } from './night.js';
import { dadFront, kidCoat, mix } from './people.js';
import { sfx, setDrone, setPad, setRain } from './audio.js';
const { H, FLOOR } = art, W = 360, BED = 116, DOOR = 234, GREY = 0xb8b4b0;

const STORY = ['once there was a man.', 'he had a bed, a jar and four friends.', 'he had a face. someone knew it.', 'then he had a boy.', 'the end.'];
// You are out of your own excuses. These are his.
const STALLS = [
  { label: 'One more story', len: 4.8, run: (n) => n.tell([['dad', 'one more story?'], 0.2, ['kid', 'no more stories.']]) },
  { label: 'I need water', len: 4.8, run: (n) => n.tell([['dad', 'i need water.'], 0.2, ['kid', 'you had water.']]) },
  { label: "There's a monster", len: 9, run: (n) => n.tell([['dad', 'something is under the bed.'], 0.2, ['kid', "there's nothing there. i checked."], 0.6, ['kid', "it's only your things."]]) },
  { label: 'No', len: 6.6, run: (n) => n.tell([['dad', "no. i'm not tired."], 0.4, ['kid', "that's the tired talking."]]) },
];

export class Night6 extends Night {
  constructor() {
    super(6570);
    this.scene = scene; this.page = -1; this.where = 'chair'; this.small = 0; this.dark = 0; this.open = 1; this.warm = 0.8; this.feet = 0; this.skipped = 0;
    this.list = [{ t: 'read to him' }, { t: 'your turn' }];
  }
  start() { this.go('play'); setPad(0.06, 2); setRain(0.05, 1); this.say('kid', 'read me the one with the man.', 1.4); }
  buttons() {
    if (this.phase === 'play' && this.page < STORY.length - 1) return this.speech && this.speech.shown < this.speech.text.length ? { main: undefined } : { main: this.page < 0 ? 'Read' : 'Turn page', side: this.page >= 0 && this.page < 3 && !this.skipped ? 'Skip a page' : undefined };
    if (this.phase === 'answer' && this.pt > 2.2) return { main: 'Everything', side: 'Nothing' };
    if (this.phase === 'offer' && this.pt > 0.3) return { main: 'Lie down' };
    return super.buttons();
  }
  act() {
    const b = this.buttons().main;
    if (b === 'Read' || b === 'Turn page') return this.turn();
    if (b === 'Everything') return this.answer_('that\'s a nice story.', 'everything.');
    if (b === 'Lie down') return this.lie_();
  }
  side() {
    const b = this.buttons().side;
    if (b === 'Skip a page') { this.skipped = 1; sfx.page(); this.say('kid', 'you skipped one.'); return; }
    if (b === 'Nothing') return this.answer_("that's a true story.", 'nothing.');
    super.side();
  }
  turn() {
    this.page++; sfx.page(); this.flip = 1; this.say('dad', STORY[this.page], 2);
    if (this.page === STORY.length - 1) { this.list[0].done = true; this.tell([2.4, ['kid', "that's not the end."], () => { this.say('kid', 'what did the boy give him?', 6); this.go('answer'); }]); }
  }
  answer_(reply, mine) {
    this.go('talk'); this.tell([['dad', mine], 0.6, ['kid', reply], 0.9, ['kid', 'you look tired, dad.'], ['kid', 'you can have my bed. just for a minute.'], () => this.go('offer')]);
  }
  // You finally get a bed.
  lie_() {
    this.go('swap'); this.black = true; sfx.cloth(); setPad(0.17, 1.6);
    this.after(0.8, () => { this.where = 'bed'; this.kid.mode = 'coat'; this.black = false; });
    this.tell([2, ['dad', 'oh.'], 0.6, ['dad', "it's warm."], 3, () => sfx.creak(), 1.2, ['kid', 'dad?'], () => this.question({
      text: 'is it my turn now?', stalls: STALLS, slow: 1.9, patience: ['you had yours.', "it's late.", 'i can do it. i watched you.'], midway: ['kid', 'good boy.'], almost: "your feet are cold again.",
      // The only yes that feels good.
      drain: (h) => { this.small = h; this.dark = h; this.warm = 0.8 * (1 - h * 0.75); setPad(0.13 + 0.12 * h, 0.15); setDrone(0.16 * h, 0.2); }, yes: () => this.tuck(),
    })]);
  }
  swap(dt) { if (this.where === 'bed') this.lids = approach(this.lids, this.pt > 5 && this.pt < 8.6 ? 0.8 : 0, dt * 0.6); }
  ask(dt, input) { this.lids = approach(this.lids, this.hold * 0.45, dt); super.ask(dt, input); }
  stall() { this.lids = approach(this.lids, 0, 0.02); super.stall(); }
  tuck() {
    this.go('given'); this.small = 1; this.dark = 1; this.list[1].mine = true;
    this.tell([0.4, () => { sfx.lightswitch(); this.dark = 1.3; setPad(0.08, 1); }, 1, ['kid', 'sleep well, dad.'], 0.4, ['kid', "i'll leave the door open a bit."], 0.8, () => { this.shutting = true; }, 1.5, () => { sfx.shut(); setPad(0, 0.3); setDrone(0, 1); }, 1.8, () => this.go('out')]);
  }
  given(dt) { this.lids = approach(this.lids, 0.3, dt * 0.2); if (this.shutting) this.open = approach(this.open, 0, dt * 0.75); }

  focus(vw) { return this.where === 'bed' ? 180 : vw < 200 ? 170 : 180; }
  speaker(who) {
    if (who === 'dad') return this.where === 'bed' ? [134, 98] : [192, 72];
    return this.where === 'bed' ? [DOOR, 56] : [134, 158, true];
  }
  result() { return null; }
}

// Him on the wall above you, a lot taller than he is.
const SHADOW = [[-46, 150], [-21, 80], [-8, 75], [-19, 66], [-20, 46], [-12, 37], [12, 37], [20, 46], [19, 66], [8, 75], [21, 80], [46, 150]].map(([x, y]) => [BED + 40 + x, y]);

const scene = {
  W,
  base() {
    const c = new Buf(W, H);
    c.rect(0, 0, W, FLOOR, 0x747c8c); for (let y = 12; y < FLOOR; y += 18) for (let x = (y % 4) * 6; x < W; x += 26) c.rect(x, y, 2, 2, 0x949cac);
    c.rect(0, FLOOR - 5, W, 5, 0x505460).rect(0, FLOOR, W, 34, 0x6c6058); for (let y = FLOOR; y < H; y += 7) c.rect(0, y, W, 1, 0x403834);
    c.rect(DOOR - 18, 54, 36, 92, 0x3c342e).rect(DOOR - 26, 104, 5, 8, 0x9c9080).rect(DOOR - 24, 106, 1, 3, 0x302820);
    // everything he was given
    c.rect(278, 108, 60, 3, 0x7c6450).rect(284, 92, 13, 16, 0x8c9c9c).rect(286, 98, 9, 9, 0xc89038).ell(308, 104, 5, 4, 0xd8b8a0).rect(322, 96, 7, 12, 0xc88430).rect(322, 94, 7, 3, 0xe0d0a8);
    return c.line(300, 128, 306, 144, 0x4c4038, 3).ell(307, 138, 8, 7, 0x9c6c3c);
  },
  light() {
    const m = new Float32Array(W * H * 3);
    for (let i = 0; i < m.length; i += 3) { m[i] = 0.05; m[i + 1] = 0.055; m[i + 2] = 0.09; }
    addLight(m, W, H, { x: 96, y: 134, r: 44, i: 0.3, col: [0.4, 0.5, 1], steps: 4 });
    return m;
  },
  maps() {
    const bed = new Float32Array(W * H * 3), door = new Float32Array(W * H * 3), col = [1, 0.72, 0.44];
    addLight(bed, W, H, { x: 142, y: 104, r: 84, i: 0.8, col: [1, 0.8, 0.6], steps: 7 });
    addLight(door, W, H, { x: DOOR, y: 104, r: 190, i: 0.5, col, steps: 8, sy: 1.5 });
    addLight(door, W, H, { x: DOOR, y: 146, r: 260, i: 0.5, col, steps: 8, poly: [[DOOR - 14, 146], [DOOR + 14, 146], [DOOR - 30, 180], [30, 180], [60, 156]] });
    return [bed, door];
  },
  mix: (n) => [n.dark > 1 ? 0.05 : n.warm, n.open],
  draw(f, n) {
    const { t } = n, s = n.small, bed = n.where === 'bed';
    // height chart. he never grew.
    f.rect(208, 30, 1, 110, 0xc8c0a8); for (let i = 0; i < 5; i++) f.rect(203, 106 + (i & 1), 5, 1, 0xd8b070); f.text('me', 192, 96, 0xd8b070);
    const dy = Math.round(lerp(48, 110, s)); f.rect(209, 48, 5, 1, 0x7c4038).rect(209, 62, 5, 1, 0x7c4038).rect(209, 80, 5, 1, 0x7c4038).rect(209, dy, 7, 1, 0xd05048); if (s > 0.05) f.line(212, 48, 212, dy, 0xb05848);
    // bed
    f.rect(BED - 3, 92, 5, 56, 0x9c8468).rect(BED + 77, 108, 5, 40, 0x9c8468).rect(BED, 126, 78, 12, 0x8c7458).ell(BED, 91, 4, 4, 0xb89c78).ell(BED + 80, 107, 4, 4, 0xb89c78).rect(BED + 2, 112, 24, 9, 0xc8c8c4).rect(BED + 2, 119, 76, 8, 0xb0b0b0);
    const hx = BED + 17;
    if (!bed) {
      f.ell(hx, 110, 6, 5, 0xe4c0a8).rect(hx - 7, 104, 12, 3, 0x4c382e).rect(hx - 8, 105, 4, 8, 0x4c382e).rect(hx + 1, 109, 2, n.kid.blink ? 1 : 2, 0x2c2428).rect(hx + 1, 113, 3, 1, 0x9c6460);
      f.poly([[BED + 22, 116], [BED + 30, 111], [BED + 50, 113], [BED + 62, 117], [BED + 77, 118], [BED + 77, 130], [BED + 22, 130]], 0x586c94);
      dadFront(f, 198, 132, { t, hair: GREY, eyes: 'gone', look: -1, coat: 0x788292, nod: 0.6 });
      const k = Math.sin((n.flip || 0) * Math.PI); f.rect(189, 118, 9, 7, 0xe8e0cc).rect(199, 118, 9, 7, 0xe8e0cc).rect(198, 118, 1, 8, 0x8c4038).rect(191, 120, 5, 1, 0x8c8478).rect(201, 120, 5, 1, 0x8c8478); n.flip = Math.max(0, (n.flip || 0) - 0.05); if (k > 0) f.poly([[198, 118], [198 + 9 * Math.cos((1 - n.flip) * 3), 118 - 6 * k], [198 + 9 * Math.cos((1 - n.flip) * 3), 125 - 6 * k], [198, 125]], 0xf8f4e4);
    } else {
      const rx = lerp(9, 6, s), ry = lerp(7, 5, s), y = 109 + Math.round(s), skin = mix(0xc8a090, 0xd8b4a4, s), end = lerp(BED + 80, BED + 48, s);
      f.ell(hx, y, rx, ry, skin).rect(hx - rx - 2, y - ry + 1, 6, ry * 1.4, GREY).rect(hx - rx + 1, y - ry - 1, rx + 1, 3, GREY).rect(hx + 1, y - 1, 3, 2, 0x4c3430).rect(hx + 2, y - 1, 1, 1, 0x100a0c).rect(hx + 2, y + 3, 4, 1, 0x5c3438);
      const br = Math.round(Math.sin(t * 1.1)); f.poly([[BED + 22, 116], [lerp(BED + 44, BED + 32, s), lerp(105, 112, s) - br], [lerp(BED + 60, BED + 40, s), lerp(101, 113, s) - br], [end - 8, lerp(110, 117, s)], [BED + 78, 118], [BED + 78, 130], [BED + 22, 130]], 0x586c94).rect(BED + 22, 116, 4, 14, 0xb8bcc0);
      for (let x = BED + 32; x < BED + 76; x += 11) f.line(x, 118, x, 129, 0x40506c);
      f.rect(BED + 24, 112, 3, 6, 0xa08c78).rect(BED + 24, 108, 1, 4, 0xa08c78).rect(BED + 26, 108, 1, 4, 0xa08c78); // the rabbit
      const out = Math.round(lerp(17, -3, clamp(s * 1.5))); if (out > 0) { const w = Math.round(Math.sin(t * 3) * (s ? 0 : 1)); f.rect(BED + 82, 119, out, 4, 0xa89088).rect(BED + 81 + out, 112 + w, 4, 9, 0xc8a090).rect(BED + 82, 125, Math.max(0, out - 3), 3, 0x8c746c).rect(BED + 78 + out, 119 - w, 4, 8, 0xa88478); }
    }
  },
  glow(f, n) {
    if (n.dark <= 1) f.text('dad', 190, Math.round(lerp(48, 110, n.small)) - (n.small > 0.6 ? -4 : 9), 0x9c3c34);
    const o = n.open, w = Math.round(28 * o), x = DOOR - 14, coat = n.kid.mode === 'coat';
    if (coat && n.where === 'bed') { const s = n.small, L = lerp(196, 96, s); f.darken([[DOOR - 6, 146], [DOOR + 6, 146], [L + 46, 172], [L + 4, 178], [L - 14, 172], [L - 4, 164], [L + 30, 160]], 0.3, FLOOR); if (s > 0.3) f.darken(SHADOW, lerp(1, 0.5, (s - 0.3) / 0.7)); }
    if (w > 0) f.rect(x, 58, w, 88, 0xc88c4c).rect(x, 58, w, 14, 0xa06c38);
    if (o < 1 && w < 28) f.rect(x + w, 58, 28 - w, 88, 0x14100e);
    if (coat && o > 0.35) { const sh = 0.17; kidCoat(f, DOOR, 146, { shade: sh, blink: n.kid.blink }); if (!n.kid.blink) f.px(DOOR - 3, 117, 0xc0e8d0).px(DOOR + 3, 117, 0xc0e8d0); f.line(DOOR - 9, 122, DOOR - 21, 111, 0x0d0d11, 3); }
  },
};
