// Night 1: he takes your sleep.
import { approach, clamp, lerp } from './gfx.js';
import { AT } from './art.js';
import { sfx, pluck, setRain, setDrone } from './audio.js';

const NIGHT_SECONDS = 45, YES_HOLD = 1.6;
const TUNE = [220, 261.6, 329.6, 440, 392, 329.6, 261.6, 246.9, 220, 329.6, 293.7, 246.9];
const PATIENCE = ["dad.", "it's only for tonight.", "mum said to ask you.", "i'll be really quiet.", "please.", "i can wait.", "", "i'm good at waiting."];

export class Night1 {
  constructor() {
    this.phase = 'title';
    this.t = 0; this.pt = 0; // total time, time in phase
    this.left = NIGHT_SECONDS;
    this.dad = { x: 404, v: 0, dir: -1, walk: 0, pose: 'stand', nod: 0, stun: 0, hidden: null, eyes: 'open' };
    this.kid = { x: AT.door, walk: 0, speed: 0, blink: 0, rub: true, inBed: false, out: false };
    this.open = 0; this.noise = 0; this.lids = 0; this.close = 0; this.fade = 1; this.hug = 0;
    this.list = [{ t: 'text Martin' }, { t: 'play guitar' }, { t: 'sit down' }, { t: 'sleep' }];
    this.toys = [{ kind: 'lego', x: 362, live: true }, { kind: 'duck', x: 206, vx: 0, live: true }, { kind: 'lego', x: 182, live: true }];
    this.speech = null; this.queue = []; this.activity = null;
    this.notes = 0; this.lastNote = -9; this.strum = 0;
    this.typed = 0; this.phoneStep = 0; this.sat = 0; this.lay = 0;
    this.hold = 0; this.stall = 0; this.idle = 0; this.patience = 0; this.said = {};
    this.clock = null; this.shake = 0; this.done = false;
  }

  go(phase) { this.phase = phase; this.pt = 0; }
  say(who, text, extra = 1.5) { if (text) this.speech = { who, text, shown: 0, life: text.length / 20 + extra }; }
  once(key, text) { if (this.said[key]) return false; this.said[key] = true; this.say('kid', text); this.idle = 0; return true; }
  start() { this.go('play'); this.say('dad', "he's asleep.", 1.2); }
  get asking() { return this.phase === 'ask'; }
  get free() { return this.phase === 'play' || this.phase === 'follow' || this.phase === 'ask'; }

  near() {
    const x = this.dad.x, spots = [['phone', AT.phone, 11], ['guitar', AT.guitar, 11], ['chair', AT.chair, 12], ['bed', AT.bed, 22]];
    if (this.asking || this.phase === 'follow') spots.push(['curtain', AT.curtain, 9], ['lamp', AT.lamp, 11]);
    return spots.find(([, sx, r]) => Math.abs(x - sx) < r)?.[0];
  }

  // What the two buttons currently do. main is the big one.
  buttons() {
    const a = this.activity, n = this.near(), late = this.asking || this.phase === 'follow';
    if (!this.free || this.dad.stun > 0) return {};
    const verb = a === 'phone' ? (this.phoneStep === 1 ? 'Type' : null) : a === 'guitar' ? 'Strum' : a === 'chair' || a === 'bed' ? 'Get up' : a ? 'Come out'
      : { phone: 'Text Martin', guitar: 'Play', chair: late ? 'Pretend to sleep' : 'Sit', bed: late ? 'Pretend to sleep' : 'Lie down', curtain: 'Hide', lamp: 'Hide' }[n];
    if (this.asking) return { main: 'Yes', side: verb };
    return late ? { side: verb } : { main: verb };
  }

  // The contextual verb, used by whichever button carries it.
  act() {
    const n = this.near(), d = this.dad;
    if (!this.free || d.stun > 0) return;
    if (this.activity === 'phone') { this.type(); return; }
    if (this.activity === 'guitar') { this.note(); return; }
    if (this.activity) { this.stop(); return; }
    if (!n) return;
    this.activity = n; d.v = 0; this.idle = 0;
    d.x = n === 'bed' ? d.x : AT[n] + (n === 'guitar' ? 4 : 0);
    if (n === 'phone') { d.pose = 'phone'; d.dir = -1; if (this.asking || this.phase === 'follow') this.once('phone', "who's Martin?"); else if (!this.list[0].done) { this.phoneStep = 0; this.wait = 0.5; } else { this.say('phone', 'no signal.', 1); } }
    if (n === 'guitar') { d.pose = 'guitar'; d.dir = -1; this.note(); }
    if (n === 'chair') { d.pose = 'sit'; d.dir = -1; sfx.cloth(); this.sat = 0; }
    if (n === 'bed') { d.pose = 'bed'; sfx.cloth(); this.lay = 0; }
    if (n === 'curtain' || n === 'lamp') { d.hidden = n; d.dir = 1; if (n === 'curtain') sfx.cloth(); }
  }

  stop() {
    if (!this.activity) return;
    const d = this.dad;
    if (this.activity === 'bed') d.x = 122;
    if (this.activity === 'guitar') d.x = AT.guitar;
    if (this.activity === 'curtain') d.x = AT.curtain + 20;
    d.pose = 'stand'; d.hidden = null; d.eyes = 'open'; this.activity = null;
  }

  note() {
    const gap = this.t - this.lastNote; this.lastNote = this.t;
    pluck(TUNE[this.notes % TUNE.length], 0.35); this.strum = 1; this.notes++;
    if (this.phase === 'play') { this.noise += gap < 0.4 ? 0.3 : 0.1; if (this.notes >= 8) this.list[1].done = true; } else this.once('guitar', 'can i learn that?');
  }

  type() {
    if (this.phoneStep !== 1) return;
    this.typed = Math.min(10, this.typed + 1); sfx.key();
    if (this.typed === 10) { this.phoneStep = 2; this.wait = 0.9; }
  }

  phone(dt) {
    if (this.phase !== 'play' || this.list[0].done) return;
    this.wait -= dt;
    if (this.phoneStep === 0 && this.wait < 0) { sfx.buzz(); this.say('phone', 'Martin: pub? everyone is here', 1.4); this.phoneStep = 1; this.typed = 0; }
    if (this.phoneStep === 2 && this.wait < 0) { this.typed--; sfx.key(); this.wait = 0.07; if (this.typed <= 0) { this.phoneStep = 3; this.wait = 0.5; } }
    if (this.phoneStep === 3 && this.wait < 0) { this.say('phone', 'You: next time!', 1); this.phoneStep = 4; this.wait = 2.2; }
    if (this.phoneStep === 4 && this.wait < 0) { sfx.buzz(); this.say('phone', 'Martin: ok', 1.2); this.list[0].done = true; this.stop(); }
  }
  get draft() { return this.activity !== 'phone' || (this.phoneStep !== 1 && this.phoneStep !== 2) ? null : 'on my way!'.slice(0, this.typed); }

  update(dt, input) {
    this.t += dt; this.pt += dt;
    const d = this.dad, k = this.kid;
    this.fade = this.phase === 'out' || this.phase === 'card' ? approach(this.fade, 1, dt * 0.6) : approach(this.fade, 0, dt * 0.9);
    this.strum = Math.max(0, this.strum - dt * 4); this.shake = Math.max(0, this.shake - dt * 3); this.noise = Math.max(0, this.noise - dt * 0.07);
    k.blink = (this.t % 3.7) < 0.13;
    if (this.speech) {
      const s = this.speech, before = Math.floor(s.shown); s.shown += dt * 22; s.life -= dt;
      if (Math.floor(s.shown) !== before && before % 3 === 0 && before < s.text.length) sfx.voice(s.who);
      if (s.life < 0) this.speech = null;
    }
    if (this.phase === 'title') return;

    this.move(dt, input);
    for (const o of this.toys) this.toy(o, dt);
    if (this[this.phase]) this[this.phase](dt, input);
    this.lids = approach(this.lids, this.lidTarget(), dt * (this.phase === 'play' ? 0.4 : 1.4));
  }

  lidTarget() {
    if (this.phase === 'play' && this.activity === 'chair') return 0.75;
    if (this.phase === 'play' && this.activity === 'bed') return 1;
    if (this.activity === 'chair' || this.activity === 'bed') return 0.45;
    return this.phase === 'ask' ? this.close * 0.3 : 0;
  }

  move(dt, input) {
    const d = this.dad;
    if (d.stun > 0) { d.stun -= dt; d.v = 0; if (d.stun <= 0) d.pose = 'stand'; return; }
    let want = this.free ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    if (this.free && !want && input.goTo != null) { const g = input.goTo - d.x; if (Math.abs(g) < 3) input.goTo = null; else want = Math.sign(g); }
    if (this.asking && this.hold > 0) want = 0;
    if (this.auto != null) { const g = this.auto - d.x; want = Math.abs(g) < 2 ? 0 : Math.sign(g) * 0.6; }
    if (want && this.activity && this.pt > 0.15) this.stop();
    if (this.activity) return;
    // Sleep-deprived: slow to start, slow to stop, slightly off course.
    const top = want * (52 + Math.sin(this.t * 1.7) * 9);
    d.v = approach(d.v, top, dt * (want ? 150 : 110));
    d.x = clamp(d.x + d.v * dt, 118, 462);
    if (Math.abs(d.v) > 2) d.dir = Math.sign(d.v);
    const before = Math.floor(d.walk / Math.PI);
    d.walk += Math.abs(d.v) * dt * 0.17;
    if (Math.abs(d.v) < 4) d.walk = 0; else if (Math.floor(d.walk / Math.PI) !== before) sfx.step();
  }

  toy(o, dt) {
    const d = this.dad;
    if (o.kind === 'duck') { o.x = clamp(o.x + o.vx * dt, 180, 300); o.vx = approach(o.vx, 0, dt * 60); }
    if (!this.free || this.activity || d.stun > 0 || Math.abs(d.v) < 8 || Math.abs(d.x + d.dir * 4 - o.x) > 4) return;
    if (o.kind === 'duck') { if (Math.abs(o.vx) < 5) { sfx.squeak(); o.vx = d.dir * 70; if (this.phase === 'play') this.noise += 0.4; } } else if (o.live) {
      o.live = false; d.stun = 1; d.pose = 'ow'; this.shake = 1; sfx.ow(); this.say('dad', '...!!', 0.7); if (this.phase === 'play') this.noise += 0.3;
    }
  }

  play(dt) {
    const chair = this.activity === 'chair', before = Math.ceil(this.left);
    this.left -= dt * (chair && this.lids > 0.5 ? 4 : 1); // a blink costs you four seconds
    if (Math.ceil(this.left) !== before) sfx.tick(this.left < 10);
    this.phone(dt);
    if (chair) { this.sat += dt; if (this.sat > 2.2) this.list[2].done = true; }
    if (this.activity === 'bed') { this.lay += dt; if (this.lids >= 1 && this.lay > 3) return this.wake(true); }
    if (this.left <= 0 || this.noise >= 1) { this.left = Math.max(0, this.left); this.wake(false); }
  }

  wake(inBed) {
    this.wokeWith = Math.ceil(this.left); this.go('waking');
    sfx.creak(); setRain(0.05, 2); setDrone(0.05, 3);
    if (!inBed && this.activity !== 'chair') this.stop();
  }
  waking(dt) {
    if (this.pt > 0.5) this.open = approach(this.open, 1, dt * 0.75);
    if (this.pt > 2.3 && !this.said.dad) { this.said.dad = true; this.say('kid', 'dad?', 1.8); }
    if (this.pt > 4) { this.kid.out = true; this.kid.rub = false; this.go('follow'); }
  }

  // He walks at his own pace and always gets there.
  chase(dt) {
    const k = this.kid, d = this.dad, tx = d.x + (k.x > d.x ? 1 : -1) * (this.activity === 'bed' ? 24 : 19), g = tx - k.x;
    const want = Math.abs(g) > 2 ? Math.sign(g) * 30 : 0;
    this.walkKid(want, dt);
    return Math.abs(g) < 6;
  }
  walkKid(v, dt) {
    const k = this.kid, before = Math.floor(k.walk / Math.PI);
    k.speed = v ? 1 : 0; k.x += v * dt; k.walk = v ? k.walk + dt * 9 : 0;
    if (v && Math.floor(k.walk / Math.PI) !== before) sfx.smallStep();
  }
  follow(dt) {
    this.stall += dt;
    const here = this.chase(dt);
    if (here && !this.said.cant) { this.said.cant = true; this.say('kid', "i can't sleep.", 1.4); this.beat = 2.6; }
    if (this.said.cant) { this.beat -= dt; if (this.beat < 0) { this.go('ask'); this.idle = 0; this.say('kid', 'can i have your side of the bed?', 2.4); } }
  }

  ask(dt, input) {
    const here = this.chase(dt);
    this.stall += dt; this.idle += dt;
    this.close = clamp(this.stall / 60); setRain(0.05 * (1 - this.close), 1);
    const a = this.activity;
    if (here && this.idle > 1.4 && !this.speech) {
      if (a === 'lamp') this.once('lamp', 'i can see you.') || (this.idle > 5 && this.once('lamp2', "dad, that's a lamp."));
      if (a === 'curtain') this.once('curtain', 'your feet are out.') || (this.idle > 5 && this.once('curtain2', 'i can wait here.'));
      if (a === 'chair') this.once('chair', "you're not asleep.") || (this.idle > 5 && this.once('chair2', 'you snore when you sleep.'));
      if (a === 'bed') this.once('bed', "that's the side i mean.");
    }
    if (this.idle > 8 && !this.speech && this.patience < PATIENCE.length) { this.say('kid', PATIENCE[this.patience++]); this.idle = 0; }

    // Saying it takes effort. Let go and you haven't said it.
    const holding = input.yes && Math.abs(this.kid.x - this.dad.x) < 34 && this.dad.stun <= 0;
    this.hold = holding ? this.hold + dt / YES_HOLD : approach(this.hold, 0, dt * 1.2);
    if (holding && this.activity) this.stop();
    if (holding) this.dad.dir = Math.sign(this.kid.x - this.dad.x) || 1;
    this.dad.nod = clamp(this.hold); setDrone(0.05 + 0.3 * clamp(this.hold), 0.15);
    if (this.hold >= 1) { sfx.yes(); this.say('dad', 'yes.', 1.6); this.go('given'); this.close = 0; }
  }

  given(dt) {
    this.dad.nod = approach(this.dad.nod, 0.6, dt); setDrone(0.04, 2);
    if (this.pt > 2.2 && !this.said.thanks) { this.said.thanks = true; this.say('kid', 'thank you, dad.', 1.4); }
    if (this.pt > 4.4) { this.dad.dir = -1; this.go('leaving'); }
  }
  leaving(dt) {
    const g = 116 - this.kid.x;
    this.walkKid(Math.abs(g) > 2 ? Math.sign(g) * 52 : 0, dt);
    if (Math.abs(g) <= 2) { this.kid.inBed = true; sfx.cloth(); this.go('tucked'); }
  }
  tucked(dt) {
    if (this.pt > 1.3) this.hug = approach(this.hug, 1, dt * 0.8);
    if (this.pt > 1.8 && !this.said.wife) { this.said.wife = true; this.say('wife', 'mm. there you are.', 1.8); }
    if (this.pt > 4.6 && !this.list[3].mine) { this.list[3].mine = true; sfx.click(); }
    if (this.pt > 6.4) { this.go('alone'); this.auto = AT.chair; }
  }
  alone(dt) {
    const d = this.dad;
    if (this.auto != null && Math.abs(d.x - AT.chair) < 2) { this.auto = null; d.x = AT.chair; d.pose = 'sit'; this.activity = 'chair'; d.nod = 0; d.dir = -1; sfx.cloth(); this.satAt = this.pt; }
    if (this.auto == null) {
      const p = clamp((this.pt - this.satAt - 1.2) / 5.5), mins = Math.round(lerp(192, 419, p * p * (3 - 2 * p)));
      const label = `${Math.floor(mins / 60)}:${String(mins % 60).padStart(2, '0')}`;
      if (label !== this.clock && p > 0 && p < 1 && mins % 9 === 0) sfx.tick(false);
      this.clock = label;
      if (p >= 1) { if (!this.rang) { this.rang = true; sfx.buzz(); setDrone(0, 1); } if (this.pt - this.satAt > 8.4) this.go('out'); }
    }
  }
  fadeDone() { return this.phase === 'out' && this.fade >= 1; }
}
