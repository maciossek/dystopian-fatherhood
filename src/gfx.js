// Small software renderer: everything is drawn into float RGB buffers, lit per pixel, then posted to a canvas.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
export const bayer = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];
export const clamp = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, to, step) => (v < to ? Math.min(to, v + step) : Math.max(to, v - step));

export const inPoly = (pts, x, y) => {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i], [xj, yj] = pts[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
};

// Classic 5x7 font, one byte per column, lowest bit on top. Printable ASCII from space to z.
const FONT =
  '0000000000 00005f0000 0007000700 147f147f14 242a7f2a12 2313086462 3649562050 0008070300 001c224100 0041221c00 2a1c7f1c2a 08083e0808 0080703000 0808080808 0000606000 2010080402 ' +
  '3e5149453e 00427f4000 7249494946 2141494d33 1814127f10 2745454539 3c4a494931 4121110907 3649494936 464949291e 0000140000 0040340000 0008142241 1414141414 0041221408 0201590906 3e415d594e ' +
  '7c1211127c 7f49494936 3e41414122 7f4141413e 7f49494941 7f09090901 3e41415173 7f0808087f 00417f4100 2040413f01 7f08142241 7f40404040 7f021c027f 7f0408107f 3e4141413e 7f09090906 3e4151215e 7f09192946 2649494932 03017f0103 3f4040403f 1f2040201f 3f4038403f 6314081463 0304780403 6159494d43 ' +
  '007f414141 0204081020 004141417f 0402010204 4040404040 0003070800 ' +
  '2054547840 7f28444438 3844444428 384444287f 3854545418 00087e0902 18a4a49c78 7f08040478 00447d4000 2040403d00 7f10284400 00417f4000 7c04780478 7c08040478 3844444438 fc18242418 18242418fc 7c08040408 4854545424 04043f4424 3c4040207c 1c2040201c 3c4030403c 4428102844 4c9090907c 4464544c44';
const GLYPHS = FONT.split(' ').map((g) => {
  const cols = g.match(/../g).map((h) => parseInt(h, 16));
  while (cols.length > 1 && !cols[0]) cols.shift();
  while (cols.length > 1 && !cols[cols.length - 1]) cols.pop();
  return cols;
});
GLYPHS[0] = [0, 0, 0];
const glyph = (ch) => GLYPHS[ch.charCodeAt(0) - 32] || GLYPHS[31];
export const textWidth = (s, k = 1) => [...s].reduce((w, ch) => w + (glyph(ch).length + 1) * k, 0) - k;

export function wrap(s, width) {
  const lines = [];
  let line = '';
  for (const word of s.split(' ')) {
    const next = line ? `${line} ${word}` : word;
    if (line && textWidth(next) > width) { lines.push(line); line = word; } else line = next;
  }
  return [...lines, line];
}

export class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Float32Array(w * h * 3); this.a = new Uint8Array(w * h); }
  clear() { this.a.fill(0); return this; }
  copy(src) { this.d.set(src.d); return this; }
  px(x, y, c) {
    x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return this;
    const i = y * this.w + x, o = i * 3;
    this.d[o] = (c >> 16) & 255; this.d[o + 1] = (c >> 8) & 255; this.d[o + 2] = c & 255; this.a[i] = 1;
    return this;
  }
  rect(x, y, w, h, c) {
    x = Math.round(x); y = Math.round(y);
    const x1 = Math.min(this.w, x + w), y1 = Math.min(this.h, y + h), r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255;
    for (let j = Math.max(0, y); j < y1; j++) for (let i = Math.max(0, x); i < x1; i++) {
      const n = j * this.w + i, o = n * 3;
      this.d[o] = r; this.d[o + 1] = g; this.d[o + 2] = b; this.a[n] = 1;
    }
    return this;
  }
  frame(x, y, w, h, c) { return this.rect(x, y, w, 1, c).rect(x, y + h - 1, w, 1, c).rect(x, y, 1, h, c).rect(x + w - 1, y, 1, h, c); }
  line(x0, y0, x1, y1, c, t = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)))), o = Math.floor(t / 2);
    for (let i = 0; i <= n; i++) this.rect(Math.round(x0 + ((x1 - x0) * i) / n) - o, Math.round(y0 + ((y1 - y0) * i) / n) - o, t, t, c);
    return this;
  }
  ell(cx, cy, rx, ry, c) {
    for (let y = -Math.ceil(ry); y <= ry; y++) for (let x = -Math.ceil(rx); x <= rx; x++)
      if ((x * x) / (rx * rx) + (y * y) / (ry * ry) <= 1) this.px(cx + x, cy + y, c);
    return this;
  }
  poly(pts, c) {
    let y0 = 1e9, y1 = -1e9;
    for (const [, y] of pts) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= y1; y++) {
      const cuts = [], Y = y + 0.5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [xi, yi] = pts[i], [xj, yj] = pts[j]; if (yi > Y !== yj > Y) cuts.push(((xj - xi) * (Y - yi)) / (yj - yi) + xi); }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) { const a = Math.ceil(cuts[i] - 0.5), b = Math.ceil(cuts[i + 1] - 0.5); if (b > a) this.rect(a, y, b - a, 1, c); }
    }
    return this;
  }
  text(s, x, y, c, k = 1) {
    x = Math.round(x); y = Math.round(y);
    for (const ch of s) {
      const g = glyph(ch);
      for (let i = 0; i < g.length; i++) for (let j = 0; j < 8; j++) if ((g[i] >> j) & 1) this.rect(x + i * k, y + j * k, k, k, c);
      x += (g.length + 1) * k;
    }
    return this;
  }
  textC(s, cx, y, c, k = 1) { return this.text(s, cx - textWidth(s, k) / 2, y, c, k); }
  // shade is a number or [r, g, b] multiplier.
  blit(s, x, y, { flip = false, shade = 1 } = {}) {
    x = Math.round(x); y = Math.round(y);
    const [r, g, b] = Array.isArray(shade) ? shade : [shade, shade, shade];
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const n = j * s.w + i;
      if (!s.a[n]) continue;
      const X = x + (flip ? s.w - 1 - i : i), Y = y + j;
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const o = (Y * this.w + X) * 3;
      this.d[o] = s.d[n * 3] * r; this.d[o + 1] = s.d[n * 3 + 1] * g; this.d[o + 2] = s.d[n * 3 + 2] * b;
    }
    return this;
  }
  // Scale existing pixels, used for shadows.
  darken(pts, k, minY = 0) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.max(minY, Math.floor(y0)); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, x1); x++)
      if (inPoly(pts, x + 0.5, y + 0.5)) { const o = (y * this.w + x) * 3; this.d[o] *= k; this.d[o + 1] *= k; this.d[o + 2] *= k; }
    return this;
  }
}

// Stepped, dithered light falloff. Only touches the light's own bounding box.
export function addLight(map, w, h, { x, y, r, col, i = 1, steps = 6, sy = 1, poly }) {
  const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(w, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r / sy)), y1 = Math.min(h, Math.ceil(y + r / sy));
  for (let py = y0; py < y1; py++) for (let px = x0; px < x1; px++) {
    if (poly && !inPoly(poly, px + 0.5, py + 0.5)) continue;
    const dx = px - x, dy = (py - y) * sy, q = dx * dx + dy * dy;
    if (q >= r * r) continue;
    const v = (Math.floor((1 - Math.sqrt(q) / r) * steps + bayer(px, py)) / steps) * i, o = (py * w + px) * 3;
    map[o] += v * col[0]; map[o + 1] += v * col[1]; map[o + 2] += v * col[2];
  }
}
