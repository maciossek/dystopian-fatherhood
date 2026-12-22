// What every night shares: timers, speech, walking, and the question.
import { approach, clamp } from './gfx.js';
import { sfx } from './audio.js';

export class Night {
  constructor(no, seconds = 25) {
    this.no = no; this.total = seconds; this.left = seconds;
    this.phase = 'title'; this.t = 0; this.pt = 0; // total time, time in phase
    this.dad = { x: 180, v: 0, dir: -1, walk: 0, pose: 'stand', nod: 0, stun: 0, eyes: 'open' };
    this.kid = { x: 0, foot: 158, mode: 'none', dir: -1, walk: 0, speed: 0, blink: false };
    this.bounds = [30, 330]; this.auto = null; this.spots = [];
    this.lids = 0; this.fade = 1; this.black = false; this.shake = 0; this.blur = 0; this.zoom = false;
    this.list = []; this.speech = null; this.timers = []; this.said = {};
    this.hold = 0; this.idle = 0; this.patience = 0; this.stalls = 0; this.pulled = 0; this.q = null;
  }

  go(phase) { this.phase = phase; this.pt = 0; }
  after(s, fn) { this.timers.push({ at: this.t + s, fn }); }
  say(who, text, extra = 1.4) { this.speech = { who, text, shown: 0, life: text.length / 20 + extra }; }
  once(key, who, text) { if (this.said[key]) return false; this.said[key] = true; this.say(who, text); return true; }
  // A run of lines: [who, text], a number is a pause, a function just runs. Returns how long it takes.
  tell(lines, done) {
    let at = 0;
    for (const l of lines) {
      if (typeof l === 'number') at += l;
      else if (typeof l === 'function') this.after(at, l);
      else { this.after(at, () => this.say(l[0], l[1])); at += l[1].length / 20 + 1.7; }
    }
    if (done) this.after(at, done);
    return at;
  }
  mine(i) { this.list[i].mine = true; sfx.click(); }

  get asking() { return this.phase === 'ask'; }
  get walking() { return false; } // phases where the walk buttons show
  get free() { return this.walking && this.dad.stun <= 0; }
  get showList() { return true; }
  near() { return this.spots.find((s) => Math.abs(this.dad.x - s.x) < (s.r || 13)); }
  buttons() {
    if (this.asking) return { main: 'Yes', hold: true, side: this.q.stalls?.[this.stalls]?.label };
    return this.free ? { main: this.near()?.label } : {};
  }
  act() { if (this.free) this.use(this.near()?.id); }
  use() {}
  side() { if (this.asking && this.q.stalls?.[this.stalls]) this.startStall(); }

  update(dt, input) {
    this.t += dt; this.pt += dt;
    this.fade = approach(this.fade, this.black || this.phase === 'out' || this.phase === 'card' ? 1 : 0, dt * (this.phase === 'out' ? 0.7 : 2.2));
    this.shake = Math.max(0, this.shake - dt * 3);
    this.kid.blink = this.t % 3.7 < 0.13;
    if (this.speech) {
      const s = this.speech, before = Math.floor(s.shown); s.shown += dt * 22; s.life -= dt;
      if (Math.floor(s.shown) !== before && before % 3 === 0 && before < s.text.length) sfx.voice(s.who);
      if (s.life < 0) this.speech = null;
    }
    if (this.phase === 'title') return;
    if (this.phase === 'intro') { this.fade = 1; if (this.pt > 2.2) this.start(); return; }
    const due = this.timers.filter((x) => x.at <= this.t);
    this.timers = this.timers.filter((x) => x.at > this.t);
    for (const x of due) x.fn();
    this.move(dt, input);
    this.tick?.(dt, input);
    if (typeof this[this.phase] === 'function') this[this.phase](dt, input);
  }

  move(dt, input) {
    const d = this.dad;
    if (d.stun > 0) { d.stun -= dt; d.v = 0; if (d.stun <= 0) d.pose = 'stand'; return; }
    let want = this.free ? (input.right ? 1 : 0) - (input.left ? 1 : 0) : 0;
    if (this.free && !want && input.goTo != null) { const g = input.goTo - d.x; if (Math.abs(g) < 3) input.goTo = null; else want = Math.sign(g); }
    if (this.auto != null) { const g = this.auto - d.x; want = Math.abs(g) < 3 ? 0 : Math.sign(g) * 1.25; }
    if (want && this.activity) this.stop();
    if (this.activity || d.pose === 'sit' || d.pose === 'bed' || d.pose === 'none') return;
    // Sleep-deprived: slow to start, slow to stop, slightly off course.
    d.v = approach(d.v, want * (66 + Math.sin(this.t * 1.7) * 9), dt * (want ? 210 : 150));
    d.x = clamp(d.x + d.v * dt, ...this.bounds);
    if (Math.abs(d.v) > 2) d.dir = Math.sign(d.v);
    const before = Math.floor(d.walk / Math.PI);
    d.walk += Math.abs(d.v) * dt * 0.17;
    if (Math.abs(d.v) < 4) d.walk = 0; else if (Math.floor(d.walk / Math.PI) !== before) sfx.step();
  }

  // The evening clock. True once it has run out.
  countdown(dt, k = 1) {
    const before = Math.ceil(this.left);
    this.left = Math.max(0, this.left - dt * k);
    if (Math.ceil(this.left) !== before) sfx.tick(this.left < 6);
    return this.left <= 0;
  }

  // ---------- the question ----------
  // q: { who, text, yes(), drain(h), stalls: [{ label, len, run(n) }], patience: [], slow }
  question(q) {
    this.q = { who: 'kid', patience: [], slow: 1, ...q };
    this.hold = 0; this.idle = 0; this.patience = 0; this.stalls = 0; this.pulled = 0;
    this.say(this.q.who, this.q.text, 2.2); this.go('ask');
  }
  ask(dt, input) {
    const q = this.q, was = this.hold;
    this.idle += dt;
    if (this.idle > 6.5 && !this.speech && this.patience < q.patience.length) { this.say(q.who, q.patience[this.patience++]); this.idle = 0; }
    // Holding "yes" takes the good thing away while you watch. Let go and it comes back.
    if (input.yes) { this.hold += dt / ((1.1 + 2.4 * was) * q.slow); this.idle = 0; this.pulled = Math.max(this.pulled, this.hold); } else {
      this.hold = approach(was, 0, dt * 0.9);
      if (was > 0 && this.pulled > 0.35) { if (q.almost) this.after(0.9, () => { if (this.asking && !this.hold) this.once('almost', q.who, q.almost); }); this.pulled = 0; }
    }
    const h = clamp(this.hold);
    if (q.midway && h > 0.42 && was <= 0.42 && input.yes) this.once(`mid${q.text}`, ...q.midway);
    q.drain?.(h);
    if (this.hold >= 1) { sfx.yes(); this.hold = 0; this.speech = null; q.yes(); }
  }
  startStall() {
    const s = this.q.stalls[this.stalls++];
    this.current = s; this.speech = null; this.hold = 0; this.q.drain?.(0); this.go('stall');
    this.stallEnd = Math.max(s.len || 0, s.run(this) || 0);
  }
  stall() { if (this.pt > this.stallEnd) { this.idle = 0; this.go('ask'); } }

  fadeDone() { return this.phase === 'out' && this.fade >= 1; }
}
