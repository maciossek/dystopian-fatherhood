// Night 1: he takes your sleep.
// You get the bed first. Everything after that is about losing it.
import { approach, clamp, lerp } from './gfx.js';
import { AT } from './art.js';
import { sfx, pluck, setRain, setDrone, setPad } from './audio.js';

export const NIGHT_SECONDS = 25;
const TUNE = [220, 261.6, 329.6, 440, 392, 329.6, 261.6, 246.9, 220, 329.6, 293.7, 246.9];
const PATIENCE = ["it's only for tonight.", 'my feet are cold.', 'please.', 'i can wait.'];
// Each way of not answering buys a few seconds of sleep, and works once.
const STALLS = [
  { label: 'Keep eyes shut', sleep: 3, reply: "i know you're awake." },
  { label: 'Snore', sleep: 3.2, snore: true, reply: "that's not how you snore." },
  { label: 'Hide', sleep: 3.4, lump: true, reply: 'dad. i can see a hill.' },
  { label: 'No', no: true },
];
const BED_PHASES = ['lie', 'arrive', 'ask', 'stall', 'given'];

export class Night1 {
  constructor() {
    this.phase = 'title';
    this.t = 0; this.pt = 0; // total time, time in phase
    this.left = NIGHT_SECONDS;
    this.dad = { x: 404, v: 0, dir: -1, walk: 0, pose: 'stand', nod: 0, stun: 0, eyes: 'open' };
    // mode: none, side (standing by the bed), bed, room
    this.kid = { x: 84, foot: 158, mode: 'none', dir: -1, walk: 0, speed: 0, blink: false };
    this.open = 0; this.noise = 0; this.lids = 0; this.fade = 0; this.black = false;
    this.warm = 0.55; this.dawn = 0; this.hug = 0; this.peel = 0; this.lump = false; this.zoom = false;
    this.list = [{ t: 'text Martin' }, { t: 'play guitar' }, { t: 'sit down' }, { t: 'sleep' }];
    this.toys = [{ kind: 'lego', x: 362, live: true }, { kind: 'duck', x: 206, vx: 0 }, { kind: 'lego', x: 182, live: true }];
    this.speech = null; this.timers = []; this.activity = null; this.auto = null;
    this.notes = 0; this.lastNote = -9; this.strum = 0; this.typed = 0; this.phoneStep = 0; this.sat = 0;
    this.hold = 0; this.idle = 0; this.patience = 0; this.stalls = 0; this.slept = 0; this.said = {};
    this.clock = null; this.shake = 0;
  }

  go(phase) { this.phase = phase; this.pt = 0; }
  after(s, fn) { this.timers.push({ at: this.t + s, fn }); }
  say(who, text, extra = 1.4) { this.speech = { who, text, shown: 0, life: text.length / 20 + extra }; }
  once(key, who, text) { if (this.said[key]) return false; this.said[key] = true; this.say(who, text); return true; }
  start() { this.go('play'); this.say('dad', "he's asleep.", 0.8); }

  get asking() { return this.phase === 'ask'; }
  get free() { return (this.phase === 'play' || this.phase === 'awake') && this.dad.stun <= 0; }
  get inBed() { return BED_PHASES.includes(this.phase); }
  get showList() { return !this.inBed || this.list[3].mine; }

  near() {
    const x = this.dad.x, spots = [['phone', AT.phone, 12], ['guitar', AT.guitar, 12], ['chair', AT.chair, 13], ['bed', AT.bed, 42]];
    if (this.phase === 'awake') spots.push(['door', AT.door, 16]);
    return spots.find(([, sx, r]) => Math.abs(x - sx) < r)?.[0];
  }

  buttons() {
    if (this.asking) return { main: 'Yes', side: STALLS[this.stalls]?.label };
    if (!this.free) return {};
    const a = this.activity;
    if (a === 'phone') return { main: this.phoneStep === 1 ? 'Type' : undefined };
    if (a) return { main: a === 'guitar' ? 'Strum' : 'Get up' };
    return { main: { phone: this.phase === 'awake' ? 'Check phone' : 'Text Martin', guitar: 'Play', chair: 'Sit', bed: 'Lie down', door: 'Go in' }[this.near()] };
  }

  act() {
    if (!this.free) return;
    if (this.activity === 'phone') return this.type();
    if (this.activity === 'guitar') return this.note();
    if (this.activity) return this.stop();
    const n = this.near(), d = this.dad;
    if (!n) return;
    if (this.phase === 'awake') return this.actAwake(n);
    if (n === 'bed') return this.lieDown();
    this.activity = n; d.v = 0; d.dir = -1; d.x = AT[n] + (n === 'guitar' ? 4 : 0);
    if (n === 'phone') { d.pose = 'phone'; if (this.list[0].done) { this.say('phone', 'no signal.', 0.8); this.after(1.2, () => this.stop()); } else { this.phoneStep = 0; this.wait = 0.3; } }
    if (n === 'guitar') { d.pose = 'guitar'; this.note(); }
    if (n === 'chair') { d.pose = 'sit'; sfx.cloth(); this.sat = 0; }
  }
  actAwake(n) {
    const d = this.dad;
    if (n === 'bed') this.say('dad', "there's no room.");
    if (n === 'door') this.say('dad', 'his bed is too small.');
    if (n === 'guitar') { pluck(TUNE[0], 0.2); this.after(0.5, () => this.say('wife', 'shh.')); }
    if (n === 'phone') { sfx.buzz(); this.say('phone', 'Martin: you missed a good one'); }
    if (n === 'chair') { d.x = AT.chair; d.v = 0; d.dir = -1; d.pose = 'sit'; sfx.cloth(); this.go('morning'); }
  }
  // The second button: whatever excuse is left.
  side() { if (this.asking && STALLS[this.stalls]) this.startStall(); }

  stop() {
    if (!this.activity) return;
    if (this.activity === 'guitar') this.dad.x = AT.guitar;
    this.dad.pose = 'stand'; this.activity = null;
  }

  note() {
    const gap = this.t - this.lastNote; this.lastNote = this.t;
    pluck(TUNE[this.notes % TUNE.length], 0.35); this.strum = 1; this.notes++;
    this.noise += gap < 0.35 ? 0.24 : 0.1;
    if (this.notes >= 6) this.list[1].done = true;
  }

  type() {
    if (this.phoneStep !== 1) return;
    this.typed = Math.min(10, this.typed + 2); sfx.key();
    if (this.typed === 10) { this.phoneStep = 2; this.wait = 0.6; }
  }
  phone(dt) {
    if (this.activity !== 'phone' || this.list[0].done) return;
    this.wait -= dt;
    if (this.wait > 0) return;
    if (this.phoneStep === 0) { sfx.buzz(); this.say('phone', 'Martin: pub? everyone is here', 1.2); this.phoneStep = 1; this.typed = 0; }
    else if (this.phoneStep === 2) { this.typed--; sfx.key(); this.wait = 0.05; if (this.typed <= 0) { this.phoneStep = 3; this.wait = 0.3; } }
    else if (this.phoneStep === 3) { this.say('phone', 'You: next time!', 0.8); this.phoneStep = 4; this.wait = 1.4; }
    else if (this.phoneStep === 4) { sfx.buzz(); this.say('phone', 'Martin: ok', 1); this.list[0].done = true; this.stop(); }
  }
  get draft() { return this.activity !== 'phone' || (this.phoneStep !== 1 && this.phoneStep !== 2) ? null : 'on my way!'.slice(0, this.typed); }

  update(dt, input) {
    this.t += dt; this.pt += dt;
    this.fade = approach(this.fade, this.black || this.phase === 'out' || this.phase === 'card' ? 1 : 0, dt * (this.phase === 'out' ? 0.7 : 2.2));
    this.strum = Math.max(0, this.strum - dt * 4); this.shake = Math.max(0, this.shake - dt * 3); this.noise = Math.max(0, this.noise - dt * 0.07);
    this.kid.blink = this.t % 3.7 < 0.13;
    if (this.speech) {
      const s = this.speech, before = Math.floor(s.shown); s.shown += dt * 22; s.life -= dt;
      if (Math.floor(s.shown) !== before && before % 3 === 0 && before < s.text.length) sfx.voice(s.who);
      if (s.life < 0) this.speech = null;
    }
    if (this.phase === 'title') return;
    const due = this.timers.filter((x) => x.at <= this.t);
    this.timers = this.timers.filter((x) => x.at > this.t);
    for (const x of due) x.fn();

    this.move(dt, input);
    for (const o of this.toys) this.toy(o, dt);
    this[this.phase]?.(dt, input);
    if (this.inBed && this.phase !== 'given' && this.lids > 0.9) this.slept += dt;
  }

  move(dt, input) {
    const d = this.dad;
    if (d.stun > 0) { d.stun -= dt; d.v = 0; if (d.stun <= 0) d.pose = 'stand'; return; }
    let want = this.free ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    if (this.free && !want && input.goTo != null) { const g = input.goTo - d.x; if (Math.abs(g) < 3) input.goTo = null; else want = Math.sign(g); }
    if (this.auto != null) { const g = this.auto - d.x; want = Math.abs(g) < 3 ? 0 : Math.sign(g) * 1.25; }
    if (want && this.activity) this.stop();
    if (this.activity || d.pose === 'sit' || d.pose === 'bed') return;
    // Sleep-deprived: slow to start, slow to stop, slightly off course.
    d.v = approach(d.v, want * (66 + Math.sin(this.t * 1.7) * 9), dt * (want ? 210 : 150));
    d.x = clamp(d.x + d.v * dt, 126, 462);
    if (Math.abs(d.v) > 2) d.dir = Math.sign(d.v);
    const before = Math.floor(d.walk / Math.PI);
    d.walk += Math.abs(d.v) * dt * 0.17;
    if (Math.abs(d.v) < 4) d.walk = 0; else if (Math.floor(d.walk / Math.PI) !== before) sfx.step();
  }

  toy(o, dt) {
    const d = this.dad;
    if (o.kind === 'duck') { o.x = clamp(o.x + o.vx * dt, 180, 300); o.vx = approach(o.vx, 0, dt * 60); }
    if (!this.free || this.activity || Math.abs(d.v) < 8 || Math.abs(d.x + d.dir * 4 - o.x) > 4) return;
    if (o.kind === 'duck') {
      if (Math.abs(o.vx) < 5) { sfx.squeak(); o.vx = d.dir * 70; this.noise += 0.45; if (this.phase === 'awake') this.after(0.6, () => this.say('wife', 'shh.')); }
    } else if (o.live) { o.live = false; d.stun = 0.8; d.pose = 'ow'; this.shake = 1; sfx.ow(); this.say('dad', '...!!', 0.5); this.noise += 0.35; }
  }

  // ---------- the evening ----------
  play(dt) {
    const chair = this.activity === 'chair', before = Math.ceil(this.left);
    this.left = Math.max(0, this.left - dt * (chair && this.lids > 0.5 ? 3 : 1)); // nodding off costs you
    if (Math.ceil(this.left) !== before) sfx.tick(this.left < 6);
    this.phone(dt);
    if (chair) { this.sat += dt; if (this.sat > 1.6) this.list[2].done = true; }
    // Heavier and heavier eyes near the end: bed should sound good by now.
    const droop = this.left < 9 ? 0.16 + 0.2 * Math.max(0, Math.sin(this.t * 1.9)) : 0;
    this.lids = approach(this.lids, chair ? 0.75 : droop, dt * 0.6);
    if (this.noise >= 1) {
      this.noise = 0.9; this.left = Math.max(0, this.left - 4); this.stop(); this.dad.stun = 2.4;
      this.say('kid', 'dad? what was that?', 0.4); this.after(1.5, () => this.say('dad', 'nothing. sleep.', 0.8)); this.after(1.6, () => { this.noise = 0; });
    } else if (this.left <= 0 && this.dad.stun <= 0) { this.stop(); this.say('dad', 'bed.', 0.8); this.auto = 128; this.go('tobed'); }
  }
  tobed(dt) {
    this.lids = approach(this.lids, 0.3, dt * 0.6);
    if (Math.abs(this.dad.x - this.auto) < 4) { this.auto = null; this.lieDown(); }
  }

  // ---------- the bed: the best few seconds in the game ----------
  lieDown() {
    this.stop(); this.auto = null; this.speech = null; this.go('lie'); this.black = true; this.dad.v = 0;
    this.after(0.55, () => { this.dad.pose = 'bed'; this.dad.eyes = 'open'; this.zoom = true; this.lids = 0; this.black = false; sfx.cloth(); });
    this.after(1.6, () => { this.say('wife', 'mm. finally.', 1.3); });
    setPad(0.2, 1.6); setRain(0.09, 2);
  }
  lie(dt) {
    if (this.pt > 1) this.warm = approach(this.warm, 1, dt * 0.4);
    if (this.pt > 1.9) this.hug = approach(this.hug, 1, dt * 0.7);
    if (this.pt > 3.2) { this.dad.eyes = 'closed'; this.lids = approach(this.lids, 1, dt * 0.55); }
    if (this.pt > 7.6) {
      this.go('arrive'); sfx.creak(); setPad(0.12, 1);
      for (let i = 0; i < 6; i++) this.after(1.1 + i * 0.38, () => sfx.smallStep(0.05 + i * 0.03)); // closer
      this.after(4, () => this.say('kid', 'dad?', 1.2));
    }
  }
  arrive(dt) {
    this.open = approach(this.open, 1, dt * 0.8);
    this.kid.mode = 'side';
    if (this.pt > 4.9) { this.dad.eyes = 'open'; this.lids = approach(this.lids, 0, dt * 1.1); }
    if (this.pt > 6.2) this.once('cant', 'kid', "i can't sleep.");
    if (this.pt > 8.4) { this.say('kid', 'can i have your side?', 2.2); this.idle = 0; this.go('ask'); }
  }

  // ---------- the question ----------
  ask(dt, input) {
    this.idle += dt;
    this.dad.eyes = 'open'; this.lump = false;
    this.lids = approach(this.lids, 0, dt * 1.6);
    if (this.idle > 6.5 && !this.speech && this.patience < PATIENCE.length) { this.say('kid', PATIENCE[this.patience++]); this.idle = 0; }

    // Holding "yes" is getting out of bed: her arm, the blanket, the warmth and the music all go with it.
    // Let go and they come back.
    const was = this.hold;
    if (input.yes) { this.hold += dt / (1.1 + 2.4 * this.hold); this.idle = 0; this.pulled = Math.max(this.pulled || 0, this.hold); } else {
      this.hold = approach(this.hold, 0, dt * 0.9);
      if (was > 0 && this.pulled > 0.35) { this.after(0.9, () => { if (this.asking && !this.hold) this.once('almost', 'kid', 'you were going to say it.'); }); this.pulled = 0; }
    }
    const h = clamp(this.hold);
    if (h > 0.42 && was <= 0.42 && input.yes) this.once('stay', 'wife', 'mm. stay.');
    this.warm = 1 - h; this.hug = clamp(1 - h * 1.25); this.peel = clamp(h * 1.15);
    setPad(0.2 * (1 - h), 0.12, h); setDrone(0.22 * h, 0.15);
    if (this.hold >= 1) this.give();
  }

  startStall() {
    const s = STALLS[this.stalls++]; this.current = s; this.speech = null; this.hold = 0; this.warm = 1; this.hug = 1; this.peel = 0;
    setPad(0.2, 0.6); setDrone(0, 0.5); this.go('stall');
    if (s.no) {
      this.say('dad', 'no. back to bed.', 0.9);
      this.after(2, () => this.say('kid', 'okay.', 1));
      this.after(3.4, () => { this.leaving = true; });
      this.after(9.4, () => { sfx.smallStep(0.2); });
      this.after(10.3, () => this.say('kid', 'dad?', 1));
      this.after(12.4, () => this.say('kid', 'i had the dream where you are gone.', 1.6));
      return;
    }
    this.lump = !!s.lump; if (s.lump) sfx.cloth();
    if (s.snore) for (const a of [0.4, 1.9]) this.after(a, () => sfx.snore());
  }
  stall(dt) {
    const s = this.current, k = this.kid;
    if (s.no) {
      if (this.leaving) {
        k.dir = 1; k.x += 26 * dt; k.speed = 1; k.walk += dt * 9;
        if (k.x > 200) { this.leaving = false; k.mode = 'none'; k.speed = 0; }
      }
      const shut = this.pt > 4.4 && this.pt < 11.2;
      this.dad.eyes = shut ? 'closed' : 'open';
      this.lids = approach(this.lids, shut ? 1 : 0, dt * (shut ? 0.8 : 1.2));
      if (this.pt > 9.6) { k.mode = 'side'; k.x = 60; k.dir = -1; k.speed = 0; this.leaving = false; } // right next to you
      if (this.pt > 15) { this.idle = 0; this.go('ask'); }
      return;
    }
    const shut = this.pt < s.sleep + 0.9;
    this.dad.eyes = 'closed'; this.lids = approach(this.lids, shut ? 1 : 0, dt * 1.5);
    if (!shut && !this.replied) { this.replied = true; k.x -= 8; this.say('kid', s.reply, 1.6); this.lump = false; }
    if (this.pt > s.sleep + 1.9) { this.replied = false; this.idle = 0; this.go('ask'); }
  }

  // ---------- after ----------
  give() {
    sfx.yes(); this.hold = 0; this.speech = null; this.say('dad', 'yes.', 1); this.go('given');
    this.warm = 0; this.hug = 0; this.peel = 1; setPad(0, 0.4); setRain(0.05, 1);
    this.after(1.9, () => { this.black = true; setDrone(0.03, 1); });
    this.after(2.7, () => {
      const d = this.dad; d.pose = 'stand'; d.eyes = 'open'; d.x = 134; d.dir = -1; d.nod = 0.6;
      this.kid.mode = 'bed'; this.peel = 0; this.black = false; sfx.cloth();
    });
    this.after(4.2, () => this.say('kid', "it's still warm.", 1.6));
    this.after(7, () => this.say('wife', 'mm. there you are.', 1.8));
    this.after(9.8, () => { this.list[3].mine = true; sfx.click(); });
    this.after(11.8, () => { this.black = true; });
    this.after(12.5, () => { this.zoom = false; this.black = false; this.dad.nod = 0; this.clock = '3:12'; this.go('awake'); });
  }
  given(dt) {
    if (this.kid.mode !== 'bed') return;
    this.warm = approach(this.warm, 1, dt * 0.35); // the bed is warm again, without you
    if (this.pt > 6.4) this.hug = approach(this.hug, 1, dt * 0.7);
  }
  awake() {}

  morning(dt) {
    const p = clamp((this.pt - 1) / 4), mins = Math.round(lerp(192, 419, p * p * (3 - 2 * p))), k = this.kid;
    const label = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
    if (label !== this.clock && mins % 9 === 0) sfx.tick(false);
    this.clock = label; this.dawn = p; this.lids = approach(this.lids, p < 1 ? 0.35 : 0, dt * 0.5);
    if (p < 1) return;
    if (!this.rang) { this.rang = true; sfx.buzz(); k.mode = 'room'; k.x = 184; setDrone(0, 1); }
    const g = 258 - k.x;
    k.speed = g > 1 ? 1 : 0; k.walk = g > 1 ? k.walk + dt * 9 : 0; k.x = Math.min(258, k.x + dt * 34);
    if (g > 1) { this.arrived = this.pt; return; }
    if (this.pt > this.arrived + 0.5) this.once('morning', 'kid', 'good morning, dad.');
    if (this.pt > this.arrived + 3) this.once('tired', 'kid', 'you look tired.');
    if (this.pt > this.arrived + 5.4) this.go('out');
  }
  fadeDone() { return this.phase === 'out' && this.fade >= 1; }
}
