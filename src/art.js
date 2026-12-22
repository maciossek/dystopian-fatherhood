import { Buf, addLight } from './gfx.js';

export const WORLD = 480, H = 180, FLOOR = 146;
export const AT = { bed: 100, curtain: 252, chair: 282, phone: 316, guitar: 344, lamp: 376, door: 434 };

// ---------- the flat ----------
export function flat() {
  const c = new Buf(WORLD, H);
  // bedroom
  c.rect(0, 0, 166, FLOOR, 0x7c7068); for (let x = 0; x < 160; x += 12) c.rect(x, 0, 2, FLOOR, 0x70645e);
  c.rect(50, 58, 24, 18, 0x4a3c34).rect(52, 60, 20, 14, 0xb0a48c).ell(58, 68, 2.4, 3, 0x6c5448).ell(66, 67, 2.4, 3, 0x6c5448).ell(62, 70, 1.8, 2, 0x8c6c5c);
  // living room
  c.rect(166, 0, WORLD - 166, FLOOR, 0x7c8484); for (let x = 170; x < WORLD; x += 10) c.rect(x, 0, 1, FLOOR, 0x6a7272);
  c.rect(0, FLOOR - 6, WORLD, 6, 0x4c4844).rect(0, FLOOR, WORLD, H - FLOOR, 0x786860);
  for (let y = FLOOR; y < H; y += 7) c.rect(0, y, WORLD, 1, 0x403834);
  for (let y = FLOOR, r = 0; y < H; y += 7, r++) for (let x = (r * 41) % 58; x < WORLD; x += 58) c.rect(x, y, 1, 7, 0x4c423c);
  // wall between the rooms
  c.rect(158, 0, 14, 60, 0x34302e).rect(158, 57, 14, 3, 0x5c5048).rect(156, 60, 3, 86, 0x4c4440).rect(171, 60, 3, 86, 0x5c5450);
  // bed frame, night table
  c.rect(10, 94, 5, 54, 0x7c6450).rect(116, 116, 5, 32, 0x7c6450).rect(12, 134, 106, 8, 0x6c5644).rect(15, 124, 102, 11, 0xa8a8a8);
  c.rect(128, 124, 20, 3, 0x6c5644).rect(130, 127, 16, 19, 0x54443a).rect(136, 134, 4, 1, 0x8c7860);
  // window, radiator
  c.rect(188, 30, 54, 62, 0x3c3a40).rect(192, 104, 44, 34, 0x9c9c98); for (let x = 194; x < 236; x += 6) c.rect(x, 105, 2, 32, 0x6c6c6c);
  c.rect(182, 26, 80, 2, 0x5c5048);
  // table, clock housing, coat rack
  c.rect(306, 122, 22, 3, 0x7c6450).rect(309, 125, 2, 21, 0x54443a).rect(323, 125, 2, 21, 0x54443a);
  c.rect(292, 52, 36, 18, 0x181214);
  c.rect(396, 70, 14, 2, 0x504840).poly([[399, 72], [407, 72], [412, 116], [394, 116]], 0x4c5664).line(403, 74, 403, 115, 0x343c48).rect(400, 66, 6, 3, 0x343c48);
  // kid's drawing on the door side
  c.rect(456, 82, 16, 20, 0xb8b09c).line(460, 98, 460, 90, 0x4c6c8c).ell(460, 88, 1.6, 1.6, 0x4c6c8c).line(467, 98, 467, 94, 0xa84c44).ell(467, 92, 1.4, 1.4, 0xa84c44);
  // door frame
  c.rect(416, 62, 36, 84, 0x54483e);
  return c;
}

export function staticLight() {
  const m = new Float32Array(WORLD * H * 3);
  for (let i = 0; i < m.length; i += 3) { m[i] = 0.055; m[i + 1] = 0.065; m[i + 2] = 0.1; }
  addLight(m, WORLD, H, { x: 215, y: 84, r: 125, i: 0.42, col: [0.4, 0.58, 0.95], steps: 7, poly: [[188, 92], [242, 92], [300, 180], [196, 180]] });
  addLight(m, WORLD, H, { x: 215, y: 60, r: 62, i: 0.16, col: [0.4, 0.58, 0.95], steps: 4 });
  addLight(m, WORLD, H, { x: 138, y: 108, r: 84, i: 0.26, col: [1, 0.62, 0.34], steps: 6 });
  addLight(m, WORLD, H, { x: 310, y: 62, r: 74, i: 0.4, col: [1, 0.3, 0.24], steps: 6 });
  addLight(m, WORLD, H, { x: 434, y: 104, r: 52, i: 0.16, col: [0.7, 0.75, 0.95], steps: 4 });
  return m;
}

// Warmth of the bed, faded in and out with how close you are to losing it.
export function bedLight() {
  const m = new Float32Array(WORLD * H * 3);
  addLight(m, WORLD, H, { x: 48, y: 114, r: 74, i: 0.85, col: [1, 0.72, 0.48], steps: 8, sy: 1.5 });
  return m;
}

export function doorLight() {
  const m = new Float32Array(WORLD * H * 3), col = [1, 0.72, 0.42];
  addLight(m, WORLD, H, { x: 434, y: 146, r: 250, i: 0.95, col, steps: 9, poly: [[420, 146], [448, 146], [402, 180], [190, 180]] });
  addLight(m, WORLD, H, { x: 434, y: 108, r: 170, i: 0.34, col, steps: 6, sy: 1.4 });
  addLight(m, WORLD, H, { x: 172, y: 146, r: 150, i: 0.6, col, steps: 7, poly: [[172, 140], [172, 152], [20, 180], [20, 146]] });
  addLight(m, WORLD, H, { x: 172, y: 120, r: 110, i: 0.13, col: [0.9, 0.75, 0.6], steps: 5 });
  return m;
}

// ---------- things that move or sit in front ----------
export function windowView(c, t) {
  c.rect(191, 33, 48, 56, 0x111828);
  for (let i = 0; i < 6; i++) { const top = 54 + ((i * 29) % 17); c.rect(191 + i * 8, top, 8, 89 - top, 0x090c16); }
  c.rect(219, 79, 9, 5, 0xc07828).px(222, 81, 0x5c3414).px(225, 81, 0x5c3414);
  for (let i = 0; i < 26; i++) { const x = 191 + ((i * 37) % 48), y = 33 + ((i * 31 + t * 95) % 53); c.rect(x, y, 1, 3, 0x28344e); }
  c.rect(214, 30, 2, 62, 0x0c0c12).rect(188, 60, 54, 1, 0x0c0c12);
}

export function curtain(c) {
  c.rect(242, 27, 19, 117, 0x685058); for (let x = 243; x < 261; x += 4) c.rect(x, 27, 1, 117, 0x503c44);
}

export function lamp(c) {
  c.rect(AT.lamp - 1, 92, 2, 52, 0x6c6058).rect(AT.lamp - 7, 143, 14, 3, 0x6c6058).poly([[AT.lamp - 6, 78], [AT.lamp + 6, 78], [AT.lamp + 11, 94], [AT.lamp - 11, 94]], 0x94846c);
}

export function guitar(c, x, y) {
  c.line(x - 4, y - 48, x - 1, y - 20, 0x4c4038, 3).rect(x - 7, y - 53, 5, 6, 0x3c302a).ell(x, y - 17, 7, 6, 0x9c6c3c).ell(x + 1, y - 7, 9, 7, 0x9c6c3c).ell(x, y - 15, 2.4, 2.4, 0x281c14).line(x - 3, y - 47, x + 1, y - 6, 0xc8c0b0);
}

export function chair(c, front) {
  const x = AT.chair;
  if (!front) c.poly([[x - 6, 98], [x + 15, 98], [x + 19, 146], [x - 9, 146]], 0x5c4c4c).rect(x - 17, 128, 32, 9, 0x745f5c);
  else c.rect(x - 18, 134, 36, 9, 0x5c4c4c).rect(x - 16, 143, 3, 3, 0x342c2c).rect(x + 13, 143, 3, 3, 0x342c2c).rect(x + 2, 120, 15, 5, 0x745f5c);
}

export function door(c, open, leak) {
  // lit from inside: drawn after lighting
  const x = 420, y = 66, w = Math.round(28 * open);
  if (open < 1) {
    if (leak > 0.02) { const k = Math.min(1, leak), v = (Math.round(60 + 150 * k) << 16) | (Math.round(36 + 104 * k) << 8) | Math.round(18 + 50 * k); c.rect(x, 145, 28, 1, v); if (k > 0.4) c.rect(x, y, 1, 80, v); }
  }
  if (w) c.rect(x, y, w, 80, 0xd49a58).rect(x, y, w, 12, 0xb07c44);
}
export function doorLeaf(c, open) {
  const x = 420, w = Math.round(28 * (1 - open));
  if (open < 1) { c.rect(448 - w, 66, w, 80, 0x6c5c4c); if (w > 16) c.frame(448 - w + 4, 72, w - 8, 28, 0x584a3e).frame(448 - w + 4, 106, w - 8, 32, 0x584a3e).rect(448 - w + 2, 105, 2, 3, 0xa89468); }
  if (open > 0.05) c.poly([[448, 66], [448 + 20 * open, 66 - 6 * open], [448 + 20 * open, 146 + 7 * open], [448, 146]], 0x4c4036);
  return x;
}

// ---------- people ----------
const dadBuf = new Buf(56, 64);
export const BROWN = 0x5c5048;
const SKIN = 0xd0a48c, SKIN2 = 0x8c685c, ROBE = 0x788292, ROBE2 = 0x4c5462;

function dadHead(c, x, y, eyes = 'open', HAIR = BROWN) {
  c.rect(x + 2, y, 7, 1, SKIN).rect(x + 1, y + 1, 9, 2, SKIN).rect(x, y + 3, 11, 7, SKIN).rect(x + 1, y + 10, 9, 3, 0x9c8070).rect(x + 3, y + 13, 6, 2, SKIN2);
  c.rect(x + 7, y + 2, 4, 6, HAIR).rect(x + 9, y + 1, 2, 1, HAIR).rect(x + 7, y + 6, 2, 3, SKIN2);
  c.rect(x - 2, y + 7, 2, 2, SKIN).px(x - 1, y + 6, SKIN).rect(x + 1, y + 11, 3, 1, 0x5c3434);
  if (eyes === 'gone') c.rect(x + 1, y + 5, 3, 3, 0x3c2828).rect(x + 2, y + 6, 1, 1, 0x100a0c); else if (eyes === 'open') c.rect(x + 2, y + 5, 2, 2, 0x18141a).rect(x + 2, y + 7, 2, 1, 0xa87c78); else c.rect(x + 1, y + 6, 3, 1, 0x6c4c48);
}

// Origin is the middle of the feet. The sprite faces left; dir 1 flips it.
export function dad(c, x, { dir = -1, walk = 0, speed = 0, pose = 'stand', nod = 0, y = FLOOR, t = 0, eyes = 'open', hair = BROWN, shade = 1 } = {}) {
  const b = dadBuf.clear(), X = 28, F = 62, n = Math.round(nod * 5), breathe = Math.sin(t * 2) > 0.6 ? 1 : 0;
  if (pose === 'sit') {
    b.line(X + 3, F - 14, X - 9, F - 14, 0x5c5862, 5).line(X - 10, F - 13, X - 10, F - 4, 0x4c4852, 4).rect(X - 15, F - 3, 8, 3, 0x6c6048);
    b.poly([[X - 2, F - 37], [X + 7, F - 38], [X + 11, F - 14], [X - 4, F - 12]], ROBE).poly([[X + 7, F - 38], [X + 11, F - 14], [X + 6, F - 13]], ROBE2);
    b.line(X, F - 33, X - 4, F - 20, ROBE, 4).rect(X - 7, F - 20, 4, 3, SKIN);
    dadHead(b, X - 5, F - 52 + n + breathe, eyes, hair);
  } else {
    const s = Math.sin(walk) * speed, k = Math.cos(walk) * speed, bob = Math.round(Math.abs(Math.cos(walk)) * speed * 1.4), T = F - bob;
    const leg = (o, lift, col, shoe) => { b.line(X, T - 16, X + o * 7, F - 4 - lift, col, 4).rect(X + o * 7 - 5, F - 3 - lift, 8, 3, shoe); };
    leg(-s, Math.max(0, k) * 4, 0x4c4852, 0x5c523e); leg(s, Math.max(0, -k) * 4, 0x5c5862, 0x746850);
    const lean = speed * 2;
    b.poly([[X - 6 - lean, T - 43], [X + 3 - lean, T - 45], [X + 9, T - 39], [X + 9, T - 13], [X - 7, T - 13], [X - 8, T - 30]], ROBE).poly([[X + 3 - lean, T - 45], [X + 9, T - 39], [X + 9, T - 13], [X + 4, T - 13]], ROBE2).rect(X - 7, T - 26, 16, 2, ROBE2);
    if (pose === 'phone') { b.line(X - 3, T - 38, X - 6, T - 30, ROBE, 4).line(X - 6, T - 30, X - 13, T - 33, ROBE, 3).rect(X - 16, T - 36, 3, 4, SKIN).rect(X - 17, T - 41, 2, 7, 0xffffff); }
    else if (pose === 'guitar') {
      const st = Math.sin(t * 40) * 2 * nod;
      b.line(X - 20, T - 38, X - 4, T - 25, 0x5c4c40, 2).rect(X - 24, T - 41, 5, 4, 0x3c302a).ell(X - 2, T - 24, 5, 5, 0x9c6c3c).ell(X + 5, T - 21, 7, 6, 0x9c6c3c).ell(X - 1, T - 24, 1.8, 1.8, 0x281c14);
      b.line(X + 5, T - 38, X + 7, T - 30, ROBE, 4).line(X + 7, T - 30, X + 2, T - 22 + st, ROBE, 3).rect(X - 1, T - 23 + st, 3, 3, SKIN).rect(X - 14, T - 35, 3, 3, SKIN);
    } else if (pose === 'ow') { b.line(X - 3, T - 38, X - 12, T - 46, ROBE, 3).rect(X - 15, T - 50, 3, 4, SKIN).line(X + 5, T - 38, X + 13, T - 45, ROBE2, 3).rect(X + 12, T - 49, 3, 4, SKIN); }
    else { b.line(X, T - 39, X + s * 5, T - 21, ROBE2, 4).rect(X + s * 5 - 2, T - 20, 4, 4, SKIN); }
    dadHead(b, X - 11 - lean + Math.round(-nod), T - 58 + (pose === 'guitar' ? 0 : n) + breathe, eyes, hair);
  }
  c.blit(b, x - 28, y - 62, { flip: dir > 0, shade });
}

const kidBuf = new Buf(26, 41);
export function kid(c, x, { walk = 0, speed = 0, blink = false, shade = 1, y = FLOOR, rub = false, hair = 0x4c382e, eye = 0x2c2428, rabbit = true } = {}) {
  const b = kidBuf.clear(), skin = 0xe4c0a8, sh = 0xb08c80, p = 0x8c9cb4, q = 0xb0bccc;
  const l = Math.max(0, Math.sin(walk)) * speed * 3, r = Math.max(0, -Math.sin(walk)) * speed * 3, o = speed && Math.abs(Math.sin(walk)) > 0.7 ? 1 : 0;
  b.rect(9, 27, 3, 11 - l, p).rect(14, 27, 3, 11 - r, p).rect(8, 38 - l, 4, 2, skin).rect(14, 38 - r, 4, 2, skin);
  b.rect(8, 14 + o, 10, 14, q); for (let i = 15; i < 28; i += 3) b.rect(8, i + o, 10, 1, 0x5c7ca4);
  if (rub) b.line(7, 16 + o, 5, 19 + o, p, 2).line(5, 19 + o, 9, 11 + o, p, 2).rect(9, 9 + o, 2, 2, skin); else b.line(7, 16 + o, 6, 25 + o, p, 2).rect(5, 26 + o, 2, 2, skin);
  b.line(18, 16 + o, 19, 25 + o, q, 2).rect(19, 26 + o, 2, 2, skin);
  if (rabbit) b.rect(19, 28 + o, 3, 5, 0xa08c78).rect(19, 33 + o, 1, 3, 0xa08c78).rect(21, 33 + o, 1, 3, 0xa08c78).rect(18, 27 + o, 1, 2, 0xa08c78);
  b.rect(11, 12 + o, 4, 3, sh).poly([[8, 3 + o], [18, 3 + o], [19, 6 + o], [19, 11 + o], [16, 14 + o], [10, 14 + o], [7, 11 + o], [7, 6 + o]], skin).rect(7, 6 + o, 1, 5, sh);
  b.poly([[9, 1 + o], [17, 1 + o], [20, 4 + o], [20, 7 + o], [6, 7 + o], [6, 4 + o]], hair);
  if (blink) b.rect(10, 10 + o, 2, 1, sh).rect(15, 10 + o, 2, 1, sh); else b.rect(10, 9 + o, 2, 2, eye).rect(15, 9 + o, 2, 2, eye);
  if (rub) b.rect(9, 9 + o, 3, 2, skin);
  b.rect(12, 12 + o, 3, 1, 0x9c6460);
  c.blit(b, x - 13, y - 40, { shade });
}

export function bed(c, { front = 'empty', hug = 0, t = 0, peel = 0, lump = false, awake = false } = {}) {
  const br = Math.round(Math.sin(t * 1.1) * 0.8), s = Math.round(peel * 46);
  // wife at the back, pillow end left
  c.rect(16, 111, 26, 9, 0xb0b0ac).ell(28, 107, 7, 6, 0xd8b098).ell(24, 104, 7, 5, 0xa06c3c).rect(17, 104, 8, 11, 0xa06c3c).rect(30, 107, 3, 1, 0x5c3c38).rect(31, 110, 2, 1, 0xa05c58);
  c.poly([[40, 116], [54, 107 - br], [84, 106 - br], [108, 114], [116, 122], [116, 126], [40, 126]], 0x687c94);
  c.rect(15, 118, 26, 7, 0xd4d4d0);
  if (front === 'empty') c.poly([[42, 121], [78, 119], [116, 121], [116, 133], [42, 133]], 0x586c84).line(42, 121, 78, 119, 0x7c90a8);
  if (front === 'dad') {
    // on his back, so his face shows
    c.ell(37, 118, 7, 5.4, SKIN).rect(29, 114, 5, 8, BROWN).rect(39, 112, 2, 2, SKIN).rect(42, 116, 2, 4, 0x9c8070);
    if (awake) c.rect(36, 115, 3, 2, 0xf0e8dc).rect(37, 115, 1, 2, 0x100c10); else c.rect(36, 116, 3, 1, 0x4c3430);
    if (s) c.rect(45, 124, 72, 10, 0xb8b8b4).poly([[44, 119], [54, 114], [78, 115], [84, 120], [84, 131], [44, 131]], ROBE).line(48, 122, 76, 122, ROBE2, 2).line(84, 124, 112, 126, 0x5c5862, 5);
    c.poly([[45 + s, 120], [56 + s, 112 + br], [Math.max(84, 66 + s), 113 + br], [112, 118], [116, 122], [116, 133], [45 + s, 133]], 0x586c84).line(45 + s, 121, 45 + s, 132, 0x8ca0b8, 2);
    if (lump) c.poly([[24, 124], [27, 110], [36, 105], [46, 110], [58, 113], [60, 133], [24, 133]], 0x586c84).line(28, 110, 36, 106, 0x7c90a8);
  }
  if (front === 'kid') {
    c.ell(38, 119, 6, 5, 0xe4c0a8).rect(32, 113, 11, 3, 0x4c382e).rect(31, 114, 4, 7, 0x4c382e).rect(39, 119, 3, 1, 0x4c3430).rect(40, 121, 2, 1, 0x9c6460);
    c.poly([[45, 121], [54, 116 + br], [70, 118 + br], [84, 122], [116, 122], [116, 133], [45, 133]], 0x586c84);
  }
  if (hug > 0 && !lump) c.line(66, 111, lerpInt(66, 50, hug), lerpInt(110, 122, hug), 0xb8a0a4, 4).rect(lerpInt(64, 47, hug), lerpInt(109, 121, hug), 4, 4, 0xd0a890);
  c.rect(133, 118, 6, 6, 0x5c5048);
}

// Him in profile, standing at the edge of the bed.
export function kidSide(c, x, foot, { dir = -1, walk = 0, speed = 0, blink = false, shade = 1 } = {}) {
  const b = kidBuf.clear(), skin = 0xe4c0a8, sh = 0xb08c80, hair = 0x4c382e, p = 0x8c9cb4, q = 0xb0bccc, s = Math.sin(walk) * speed * 3;
  b.line(13, 27, 13 + s, 37, p, 3).rect(10 + s, 38, 5, 2, skin).line(14, 27, 14 - s, 37, 0x74849c, 3).rect(11 - s, 38, 5, 2, sh);
  b.rect(10, 14, 8, 14, q); for (let i = 15; i < 28; i += 3) b.rect(10, i, 8, 1, 0x5c7ca4);
  b.line(14, 16, 15, 25, p, 2).rect(14, 26, 2, 2, skin).rect(14, 28, 3, 5, 0xa08c78).rect(14, 33, 1, 3, 0xa08c78).rect(16, 33, 1, 3, 0xa08c78);
  b.rect(11, 12, 5, 3, sh).rect(8, 4, 10, 9, skin).rect(7, 8, 1, 2, skin).rect(14, 8, 1, 2, 0xcca890);
  b.rect(8, 1, 10, 4, hair).rect(9, 0, 7, 1, hair).rect(14, 4, 6, 4, hair).rect(16, 8, 3, 3, hair).rect(7, 3, 3, 3, hair);
  b.rect(9, blink ? 8 : 7, 2, blink ? 1 : 2, blink ? sh : 0x2c2428).rect(8, 11, 2, 1, 0x9c6460);
  c.blit(b, x - 13, foot - 40, { flip: dir > 0, shade });
}

const lerpInt = (a, b, t) => Math.round(a + (b - a) * t);
