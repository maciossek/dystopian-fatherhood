// Everyone who isn't the dad or the boy in profile (those live in art.js).
import { Buf, clamp, lerp } from './gfx.js';
import { FLOOR, BROWN } from './art.js';

export const GREEN = 0x7cc8a0; // his eyes, for now
const SKIN = 0xd0a48c, SKIN2 = 0x8c685c, KID = 0xe4c0a8, KID2 = 0xb08c80, KIDHAIR = 0x4c382e, SHE = 0xd8b098, GINGER = 0xa06c3c;
export const mix = (a, b, t) => { const f = (s) => Math.round(lerp((a >> s) & 255, (b >> s) & 255, clamp(t))) << s; return f(16) | f(8) | f(0); };

const front = new Buf(56, 70);
function eyesFront(b, x, y, eyes, look) {
  if (eyes === 'gone') b.rect(x - 1, y - 1, 3, 3, 0x4c3430).rect(x + 4, y - 1, 3, 3, 0x4c3430).rect(x, y, 1, 1, 0x100a0c).rect(x + 5, y, 1, 1, 0x100a0c);
  else if (eyes === 'closed') b.rect(x - 1, y + 1, 3, 1, 0x6c4c48).rect(x + 3 + 1, y + 1, 3, 1, 0x6c4c48);
  else b.rect(x + look, y, 2, 2, 0x18141a).rect(x + 4 + look, y, 2, 2, 0x18141a);
}

// Sitting, facing us. y is the seat.
export function dadFront(c, x, y, { hair = BROWN, eyes = 'open', mouth = 'flat', arm = 0, glass = false, lean = 0, nod = 0, laugh = 0, t = 0, look = 0, coat = 0x5c6c60, out = false, shade = 1 } = {}) {
  const b = front.clear(), X = 28, Y = 52, o = Math.round(laugh * Math.abs(Math.sin(t * 13)) * 2), dk = mix(coat, 0, 0.35), H = X - 6 + Math.round(lean), T = Y - 43 - o + Math.round(nod * 4);
  b.rect(X - 9, Y - 4, 8, 6, 0x4c4852).rect(X + 1, Y - 4, 8, 6, 0x5c5862).rect(X - 9, Y + 2, 6, 11, 0x3c3842).rect(X + 3, Y + 2, 6, 11, 0x4c4852).rect(X - 10, Y + 12, 8, 3, 0x5c523e).rect(X + 2, Y + 12, 8, 3, 0x6c6048);
  b.poly([[X - 8, Y - 28 - o], [X + 8, Y - 28 - o], [X + 12, Y - 24 - o], [X + 11, Y], [X - 11, Y], [X - 12, Y - 24 - o]], coat).rect(X - 1, Y - 26 - o, 2, 26, dk);
  if (out) b.line(X - 11, Y - 22, X - 19, Y - 14, coat, 4).rect(X - 23, Y - 15, 4, 4, SKIN).line(X + 11, Y - 22, X + 19, Y - 14, coat, 4).rect(X + 20, Y - 15, 4, 4, SKIN);
  else {
    const hx = Math.round(lerp(X + 5, X + 16, arm)), hy = Math.round(lerp(Y - 7, Y - 27, arm));
    b.line(X - 11, Y - 22 - o, X - 12, Y - 10, dk, 4).line(X - 12, Y - 9, X - 6, Y - 6, dk, 3).rect(X - 6, Y - 8, 4, 4, SKIN);
    b.line(X + 11, Y - 22 - o, X + 13, Y - 11, dk, 4).line(X + 13, Y - 11, hx, hy, coat, 3).rect(hx - 2, hy - 1, 4, 4, SKIN);
    if (glass) b.rect(hx - 3, hy - 9, 6, 9, 0xc88430).rect(hx - 3, hy - 11, 6, 3, 0xe0d0a8);
  }
  b.rect(H + 3, T + 12, 6, 5, SKIN2).rect(H + 1, T, 10, 14, SKIN).rect(H, T + 3, 12, 8, SKIN).rect(H + 1, T + 10, 10, 4, 0x9c8070).rect(H - 1, T + 6, 1, 3, SKIN).rect(H + 12, T + 6, 1, 3, SKIN);
  b.rect(H + 1, T - 1, 10, 3, hair).rect(H, T + 1, 2, 5, hair).rect(H + 10, T + 1, 2, 5, hair).rect(H + 5, T + 8, 2, 2, 0xb0887c);
  eyesFront(b, H + 3, T + 6, eyes, Math.round(look));
  b.rect(H + 4, T + 12, 4, mouth === 'open' ? 2 : 1, 0x5c3434); if (mouth !== 'flat') b.px(H + 3, T + 11, 0x5c3434).px(H + 8, T + 11, 0x5c3434);
  c.blit(b, x - X, y - Y, { shade });
}

export function wifeFront(c, x, y, { eyes = 'open', lean = 0, look = 0, smile = false, reach = 0, t = 0, shade = 1 } = {}) {
  const b = front.clear(), X = 28, Y = 52, H = X - 6 + Math.round(lean), T = Y - 40 + (Math.sin(t * 1.4) > 0.5 ? 1 : 0), mauve = 0x9c7484, dk = 0x6c5060;
  b.rect(H - 1, T, 14, 20, GINGER).rect(X - 8, Y - 4, 7, 6, 0x5c6880).rect(X + 1, Y - 4, 7, 6, 0x6c7890).rect(X - 8, Y + 2, 5, 11, 0x4c5870).rect(X + 3, Y + 2, 5, 11, 0x5c6880).rect(X - 9, Y + 12, 7, 3, 0xb8a090).rect(X + 2, Y + 12, 7, 3, 0xc8b0a0);
  b.poly([[X - 7, Y - 25], [X + 7, Y - 25], [X + 10, Y - 21], [X + 9, Y], [X - 9, Y], [X - 10, Y - 21]], mauve).rect(X - 2, Y - 24, 4, 24, 0xb8a8a0);
  b.line(X + 9, Y - 20, X + 11, Y - 9, dk, 4).line(X + 10, Y - 8, X + 4, Y - 5, dk, 3).rect(X + 2, Y - 7, 3, 3, SHE);
  const hx = Math.round(lerp(X - 4, X - 17, reach)); b.line(X - 9, Y - 20, X - 11, Y - 9, dk, 4).line(X - 11, Y - 8, hx, Y - 5, dk, 3).rect(hx - 2, Y - 7, 4, 4, SHE);
  b.rect(H + 4, T + 12, 4, 5, 0xa88474).rect(H + 1, T + 1, 10, 12, SHE).rect(H + 2, T + 13, 8, 1, SHE);
  b.rect(H, T - 1, 12, 4, GINGER).rect(H - 1, T + 2, 3, 14, GINGER).rect(H + 10, T + 2, 3, 14, GINGER).rect(H + 5 + look, T + 8, 2, 2, 0xc09484);
  eyesFront(b, H + 3, T + 6, eyes, Math.round(look));
  b.rect(H + 4 + look, T + 11, 4, 1, 0xa05c58); if (smile) b.px(H + 3 + look, T + 10, 0xa05c58).px(H + 8 + look, T + 10, 0xa05c58);
  c.blit(b, x - X, y - Y, { shade });
}

// Up and walking, in profile. Faces left; dir 1 flips her.
export function wifeSide(c, x, { dir = 1, walk = 0, speed = 0, y = FLOOR, shade = 1 } = {}) {
  const b = front.clear(), X = 28, F = 68, s = Math.sin(walk) * speed, bob = Math.round(Math.abs(Math.cos(walk)) * speed), T = F - bob;
  b.line(X, T - 18, X - s * 6, F - 4, 0x4c5870, 4).rect(X - s * 6 - 4, F - 3, 7, 3, 0xa89080).line(X, T - 18, X + s * 6, F - 4, 0x6c7890, 4).rect(X + s * 6 - 4, F - 3, 7, 3, 0xc8b0a0);
  b.poly([[X - 5, T - 40], [X + 4, T - 41], [X + 7, T - 36], [X + 8, T - 14], [X - 6, T - 14], [X - 7, T - 30]], 0x9c7484).line(X, T - 36, X - s * 6 - 1, T - 19, 0x6c5060, 4).rect(X - s * 6 - 3, T - 19, 4, 3, SHE);
  b.rect(X - 3, T - 44, 5, 4, 0xa88474).rect(X - 6, T - 55, 10, 12, SHE).rect(X - 7, T - 49, 1, 2, SHE).rect(X - 5, T - 57, 11, 4, GINGER).rect(X, T - 54, 7, 18, GINGER).rect(X - 4, T - 50, 2, 2, 0x18141a).rect(X - 5, T - 46, 3, 1, 0xa05c58);
  c.blit(b, x - X, y - F, { flip: dir > 0, shade });
}

// Him, in your coat, facing us.
const small = new Buf(32, 42);
export function kidCoat(c, x, y, { blink = false, eye = 0x2c2428, hair = KIDHAIR, smile = false, coat = 0x5c6878, talk = 0, t = 0, shade = 1 } = {}) {
  const b = small.clear(), X = 16, dk = mix(coat, 0, 0.35), m = talk && Math.sin(t * 22) > 0;
  b.rect(X - 4, 36, 3, 4, KID2).rect(X + 1, 36, 3, 4, KID2).poly([[X - 5, 15], [X + 5, 15], [X + 10, 37], [X - 10, 37]], coat).poly([[X - 5, 15], [X - 2, 15], [X - 5, 37], [X - 10, 37]], dk).line(X, 16, X, 36, dk).line(X - 6, 18, X - 10, 31, dk, 4).line(X + 6, 18, X + 9, 31, coat, 4);
  b.rect(X - 2, 13, 4, 3, KID2).poly([[X - 5, 4], [X + 5, 4], [X + 6, 7], [X + 6, 12], [X + 3, 15], [X - 3, 15], [X - 6, 12], [X - 6, 7]], KID).rect(X - 6, 7, 1, 5, KID2);
  b.poly([[X - 4, 1], [X + 4, 1], [X + 7, 4], [X + 7, 8], [X - 7, 8], [X - 7, 4]], hair);
  if (blink) b.rect(X - 3, 11, 2, 1, KID2).rect(X + 2, 11, 2, 1, KID2); else b.rect(X - 3, 10, 2, 2, eye).rect(X + 2, 10, 2, 2, eye);
  b.rect(X - 1, 13, 3, m ? 2 : 1, 0x9c6460); if (smile) b.px(X - 2, 12, 0x9c6460).px(X + 2, 12, 0x9c6460);
  c.blit(b, x - X, y - 40, { shade });
}

// Him as you: profile, coat to the floor, your shoes. Faces left.
const me = new Buf(56, 56);
export function kidMe(c, x, { dir = -1, walk = 0, speed = 0, pose = 'stand', nod = 0, t = 0, y = FLOOR, blink = false } = {}) {
  const b = me.clear(), X = 28, F = 54, s = Math.sin(walk) * speed, bob = Math.round(Math.abs(Math.cos(walk)) * speed), T = F - bob, coat = 0x788292, dk = 0x4c5462;
  if (pose === 'sit') {
    b.line(X + 3, F - 20, X - 8, F - 20, coat, 5).line(X - 9, F - 19, X - 9, F - 14, 0x8c9cb4, 3).rect(X - 14, F - 14, 7, 3, 0x746850).poly([[X - 4, F - 38], [X + 4, F - 38], [X + 9, F - 18], [X - 5, F - 18]], coat).line(X + 1, F - 35, X - 3, F - 24, dk, 4);
    head(b, X - 5, F - 52);
  } else {
    b.rect(X - 6 + s * 5, F - 3, 8, 3, 0x746850).rect(X - 4 - s * 5, F - 3, 8, 3, 0x5c523e).poly([[X - 5, T - 27], [X + 4, T - 27], [X + 9, T - 3], [X - 8, T - 3]], coat).poly([[X + 1, T - 27], [X + 4, T - 27], [X + 9, T - 3], [X + 4, T - 3]], dk);
    if (pose === 'phone') b.line(X - 2, T - 24, X - 9, T - 25, dk, 4).rect(X - 13, T - 31, 2, 7, 0xffffff);
    else if (pose === 'guitar') { const st = Math.sin(t * 40) * 2 * nod; b.line(X - 23, T - 27, X - 4, T - 17, 0x5c4c40, 2).rect(X - 27, T - 30, 5, 4, 0x3c302a).ell(X - 1, T - 15, 6, 6, 0x9c6c3c).ell(X + 7, T - 12, 8, 7, 0x9c6c3c).ell(X, T - 15, 2, 2, 0x281c14).line(X + 2, T - 24, X + 3, T - 15 + st, dk, 4); }
    else b.line(X, T - 24, X + 1 + s * 4, T - 9, dk, 4);
    head(b, X - 5, T - 41);
  }
  function head(b, h, v) {
    b.rect(h + 2, v + 12, 5, 3, KID2).rect(h, v + 3, 10, 10, KID).rect(h - 1, v + 8, 1, 2, KID).rect(h, v + 1, 10, 4, KIDHAIR).rect(h + 1, v, 7, 1, KIDHAIR).rect(h + 6, v + 4, 6, 4, KIDHAIR).rect(h + 8, v + 8, 3, 3, KIDHAIR).rect(h - 1, v + 3, 3, 3, KIDHAIR);
    b.rect(h + 1, blink ? v + 8 : v + 7, 2, blink ? 1 : 2, blink ? KID2 : GREEN).rect(h, v + 11, 2, 1, 0x9c6460);
  }
  c.blit(b, x - X, y - F, { flip: dir > 0 });
}
