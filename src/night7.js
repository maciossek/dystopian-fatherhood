// Night 1. He's finally asleep. You have 25 seconds.
import { approach } from './gfx.js';
import { AT } from './art.js';
import { Night1 } from './night1.js';
import { sfx, setDrone, setPad } from './audio.js';

export class Night7 extends Night1 {
  constructor() {
    super(1);
    this.isKid = true; this.kid.hair = 0xb8b4b0; this.kid.eye = 0x140c0e; this.kid.rabbit = true;
    this.list = ['friends', 'guitar', 'sit down', 'her', 'sleep'].map((t) => ({ t, crayon: true }));
    this.toys = this.toys.filter((o) => o.kind === 'duck'); // he put his things away
  }
  start() { this.go('play'); this.say('dad', "he's asleep.", 0.8); }
  get walking() { return this.phase === 'play'; }
  get showList() { return true; }
  buttons() {
    if (this.phase === 'answer' && this.pt > 1.4) return { main: 'No' };
    if (this.phase === 'last' && this.pt > 1.2) return { main: 'Yes' };
    if (this.phase !== 'play') return {};
    const b = super.buttons(); if (this.activity === 'phone') b.main = this.phoneStep === 1 ? 'Type' : undefined; else if (!this.activity && this.near() === 'bed') b.main = 'Say goodnight';
    return b;
  }
  act() {
    if (this.phase === 'answer' && this.pt > 1.4) return this.no_();
    if (this.phase === 'last' && this.pt > 1.2) return this.yes_();
    super.act();
  }
  lieDown() { this.say('wife', 'mm. there you are.'); this.list[3].done = true; }
  note() { super.note(); this.noise = 0; if (this.notes >= 4) this.list[1].done = true; }
  phone(dt) {
    if (this.activity !== 'phone' || this.list[0].done) return;
    this.wait -= dt; if (this.wait > 0) return;
    if (this.phoneStep === 0) { sfx.buzz(); this.say('phone', 'Martin: pub? everyone is here', 1.2); this.phoneStep = 1; this.typed = 0; }
    else if (this.phoneStep === 2) { sfx.buzz(); this.say('phone', 'You: on my way!', 0.9); this.phoneStep = 3; this.wait = 1.6; } // he just sends it
    else if (this.phoneStep === 3) { sfx.buzz(); this.say('phone', 'Martin: legend', 1); this.list[0].done = true; this.stop(); }
  }
  toy(o, dt) { super.toy(o, dt); this.noise = 0; }
  play(dt) {
    this.countdown(dt); this.phone(dt);
    if (this.activity === 'chair') { this.sat += dt; if (this.sat > 1.2) this.list[2].done = true; }
    if (this.left > 0 || this.dad.stun > 0) return;
    this.stop(); this.go('arrive'); this.speech = null; sfx.creak(); this.dad.dir = 1; this.dad.v = 0;
    this.auto = 372;
    for (let i = 0; i < 4; i++) this.after(0.9 + i * 0.4, () => sfx.smallStep(0.12));
    this.tell([2.4, () => { this.kid.mode = 'room'; this.kid.x = AT.door; }, 0.8, ['kid', 'dad?'], 0.6, ['kid', "i can't sleep."], 0.4, () => { this.say('kid', 'can i have your side?', 30); this.go('answer'); }]);
  }
  arrive(dt) { this.open = approach(this.open, 1, dt * 0.7); this.dad.dir = 1; }
  answer() { this.auto = null; this.dad.dir = 1; }
  // One tap. That is all it ever took.
  no_() {
    this.go('given'); sfx.click();
    this.tell([['dad', 'no.'], ['dad', 'back to bed.'], 0.6, ['kid', 'okay.'], 0.5, () => { this.kid.mode = 'none'; this.shutting = true; }, 1.5, () => { sfx.shut(); setPad(0.12, 2); setDrone(0.05, 2); }, 1.6, ['wife', 'is he asleep?'], () => this.go('last')]);
  }
  given(dt) { if (this.shutting) this.open = approach(this.open, 0, dt * 0.8); }
  last() { this.dad.dir = -1; }
  yes_() { this.go('bye'); this.list[4].done = true; sfx.yes(); this.tell([['dad', 'yes.'], 0.4, ['dad', 'finally.'], 1.2, () => this.go('out')]); }
  bye() {}

  focus(vw) {
    if (this.phase === 'title') return 330;
    if (['arrive', 'answer', 'given'].includes(this.phase)) return Math.max((this.dad.x + AT.door) / 2, AT.door - vw / 2 + 34);
    return this.dad.x + this.dad.dir * 12;
  }
  speaker(who) {
    if (who === 'dad') return [this.dad.x, 98]; if (who === 'phone') return [this.dad.x - 12, 102];
    if (who === 'wife') return [Math.max(28, this.dad.x - 90), 97];
    return [this.kid.x, 93];
  }
  score() {}
  result() { return { title: 'Me Time', lines: ['You gave him 6,570 nights.', 'He gave you one minute of his.', 'He sleeps very well.'], button: 'Close his door' }; }
}
