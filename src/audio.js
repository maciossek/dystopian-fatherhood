// All sound is synthesised. Every call is a no-op until unlock() runs from a tap or key press.
let ac, master, rain, drone, pad, padOsc = [];

export function unlock() {
  if (ac) { if (ac.state !== 'running') ac.resume(); return; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  ac = new AC();
  master = ac.createGain(); master.gain.value = 0.7; master.connect(ac.destination);

  const n = ac.sampleRate * 3, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
  let b = 0;
  for (let i = 0; i < n; i++) { b = b * 0.96 + (Math.random() * 2 - 1) * 0.12; d[i] = b + (Math.random() < 0.0006 ? Math.random() * 0.5 : 0); }
  const src = ac.createBufferSource(); src.buffer = buf; src.loop = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1500;
  rain = ac.createGain(); rain.gain.value = 0.16; src.connect(lp).connect(rain).connect(master); src.start();

  drone = ac.createGain(); drone.gain.value = 0; drone.connect(master);
  for (const f of [55, 58.6, 110.4]) { const o = ac.createOscillator(); o.frequency.value = f; const g = ac.createGain(); g.gain.value = f > 100 ? 0.25 : 0.5; o.connect(g).connect(drone); o.start(); }
}
// The sound of being comfortable. bend pulls it out of tune as you give it up.
export function setPad(v, time = 0.6, bend = 0) {
  if (!ac) return;
  if (!pad) {
    pad = ac.createGain(); pad.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; pad.connect(lp).connect(master);
    padOsc = [110, 164.8, 220.6, 277.2, 329.6].map((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.value = 0.34 - i * 0.05; o.connect(g).connect(pad); o.start(); return o; });
  }
  pad.gain.setTargetAtTime(v, ac.currentTime, time);
  padOsc.forEach((o, i) => o.detune.setTargetAtTime(-bend * (60 + i * 55), ac.currentTime, 0.1));
}
// The sea, far away. Made on first use, like the pad.
let sea;
export function setSea(v, time = 1) {
  if (!ac) return;
  if (!sea) {
    const n = ac.sampleRate * 7, buf = ac.createBuffer(1, n, ac.sampleRate), d = buf.getChannelData(0);
    let b = 0; for (let i = 0; i < n; i++) { b = b * 0.9 + (Math.random() * 2 - 1) * 0.2; d[i] = b * Math.sin((Math.PI * i) / n) ** 3; }
    const src = ac.createBufferSource(), lp = ac.createBiquadFilter(); src.buffer = buf; src.loop = true; lp.type = 'lowpass'; lp.frequency.value = 1100;
    sea = ac.createGain(); sea.gain.value = 0; src.connect(lp).connect(sea).connect(master); src.start();
  }
  sea.gain.setTargetAtTime(v, ac.currentTime, time);
}
export const suspend = (off) => ac && (off ? ac.suspend() : ac.resume());
export const setRain = (v, time = 1) => ac && rain.gain.setTargetAtTime(v, ac.currentTime, time);
export const setDrone = (v, time = 0.6) => ac && drone.gain.setTargetAtTime(v, ac.currentTime, time);

function tone(freq, { type = 'sine', vol = 0.1, len = 0.1, to = freq, at = 0, attack = 0.005 } = {}) {
  if (!ac) return;
  const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.02);
}
function noise({ vol = 0.1, len = 0.1, freq = 400, q = 1, at = 0 } = {}) {
  if (!ac) return;
  const n = Math.floor(ac.sampleRate * len), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q; g.gain.value = vol;
  s.connect(f).connect(g).connect(master); s.start(ac.currentTime + at);
}

// Karplus-Strong string
export function pluck(freq, vol = 0.35) {
  if (!ac) return;
  const len = 1.8, n = Math.floor(ac.sampleRate * len), p = Math.round(ac.sampleRate / freq), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = i < p ? Math.random() * 2 - 1 : 0.4975 * (d[i - p] + d[i - p + 1 > 0 ? i - p + 1 : 0]);
  const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = 1800; g.gain.setValueAtTime(vol, ac.currentTime); g.gain.linearRampToValueAtTime(0, ac.currentTime + len);
  s.connect(f).connect(g).connect(master); s.start();
}

export const sfx = {
  tick: (last) => { noise({ vol: last ? 0.35 : 0.14, len: 0.03, freq: last ? 1500 : 2200, q: 4 }); if (last) tone(70, { vol: 0.25, len: 0.16, to: 45 }); },
  step: () => noise({ vol: 0.16, len: 0.06, freq: 180, q: 1.5 }),
  smallStep: (vol = 0.1) => noise({ vol, len: 0.05, freq: 420, q: 1.5 }),
  squeak: () => { tone(900, { type: 'triangle', vol: 0.22, len: 0.12, to: 1700 }); tone(1500, { type: 'triangle', vol: 0.18, len: 0.16, to: 800, at: 0.13 }); },
  ow: () => { noise({ vol: 0.5, len: 0.05, freq: 2600, q: 3 }); tone(190, { type: 'sawtooth', vol: 0.07, len: 0.25, to: 120, at: 0.05 }); },
  buzz: () => { for (const a of [0, 0.22]) tone(150, { type: 'square', vol: 0.04, len: 0.16, at: a }); },
  key: () => noise({ vol: 0.12, len: 0.02, freq: 3000, q: 5 }),
  creak: () => { for (let i = 0; i < 9; i++) tone(150 + i * 11 + Math.random() * 30, { type: 'sawtooth', vol: 0.025, len: 0.07, at: i * 0.1 + Math.random() * 0.04 }); },
  click: () => noise({ vol: 0.3, len: 0.03, freq: 900, q: 3 }),
  cloth: () => noise({ vol: 0.2, len: 0.35, freq: 900, q: 0.6 }),
  snore: () => { noise({ vol: 0.7, len: 0.8, freq: 190, q: 3 }); for (let i = 0; i < 9; i++) tone(74 + i * 2, { type: 'sawtooth', vol: 0.07, len: 0.07, at: i * 0.075 }); noise({ vol: 0.12, len: 0.5, freq: 1400, q: 1, at: 0.85 }); },
  yes: () => { tone(98, { vol: 0.3, len: 2.4, to: 49 }); tone(147, { vol: 0.12, len: 1.8, to: 73 }); },
  coin: () => { tone(1980, { type: 'triangle', vol: 0.14, len: 0.09 }); tone(2640, { type: 'triangle', vol: 0.16, len: 0.4, at: 0.07 }); },
  clink: () => { for (const f of [2100, 2780, 3300]) tone(f + Math.random() * 90, { vol: 0.07, len: 0.35, at: Math.random() * 0.06 }); },
  gulp: () => { for (const a of [0, 0.22]) tone(150, { vol: 0.2, len: 0.12, to: 300, at: a }); },
  // four strangers laughing at something you can't hear
  laugh: (vol = 1) => { for (const [f, d] of [[150, 0], [120, 0.08], [190, 0.13], [135, 0.2]]) for (let i = 0; i < 6; i++) { const at = d + i * 0.17; tone(f * (1.2 - i * 0.04), { type: 'sawtooth', vol: 0.04 * vol, len: 0.1, to: f * 0.8, at, attack: 0.02 }); noise({ vol: 0.12 * vol, len: 0.1, freq: f * 6, q: 1.2, at }); } },
  bell: () => { tone(1500, { vol: 0.1, len: 0.5 }); tone(1210, { vol: 0.09, len: 0.8, at: 0.14 }); },
  knock: () => { for (const a of [0, 0.2]) { noise({ vol: 0.5, len: 0.06, freq: 260, q: 2, at: a }); tone(120, { vol: 0.2, len: 0.08, to: 80, at: a }); } },
  shave: () => noise({ vol: 0.2, len: 0.28, freq: 3400, q: 1.2 }),
  comb: () => { for (let i = 0; i < 7; i++) noise({ vol: 0.12, len: 0.03, freq: 2400 + i * 130, q: 4, at: i * 0.035 }); },
  breath: () => noise({ vol: 0.3, len: 0.7, freq: 700, q: 0.5 }),
  lightswitch: () => { noise({ vol: 0.6, len: 0.02, freq: 1800, q: 2 }); tone(90, { vol: 0.2, len: 0.06, to: 60 }); },
  cough: (vol = 1) => { for (const a of [0, 0.3]) { noise({ vol: 0.35 * vol, len: 0.13, freq: 900, q: 1, at: a }); tone(300, { type: 'sawtooth', vol: 0.03 * vol, len: 0.1, to: 210, at: a }); } },
  page: () => noise({ vol: 0.22, len: 0.3, freq: 2600, q: 0.6 }),
  shut: () => { noise({ vol: 0.5, len: 0.1, freq: 220, q: 1 }); tone(75, { vol: 0.3, len: 0.2, to: 45 }); },
  // soft murmur per syllable
  voice: (who) => { const f = { kid: 390, wife: 270, dad: 125, phone: 620, friend: 155, tv: 210 }[who] * (0.94 + Math.random() * 0.14); tone(f, { type: who === 'phone' ? 'square' : 'triangle', vol: who === 'phone' ? 0.015 : 0.075, len: 0.085, to: f * 0.93, attack: 0.015 }); },
};
