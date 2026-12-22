// The flat at night: bedroom, living room, his door. Night 1, and the last one.
import * as art from './art.js';
import { kidMe } from './people.js';
import { clamp, addLight } from './gfx.js';
const { WORLD, H, FLOOR, AT } = art;

export const flatScene = {
  W: WORLD, base: art.flat, light: art.staticLight,
  maps: () => [art.doorLight(), art.bedLight()],
  mix: (n) => [n.open * (1 - n.dawn * 0.6), n.warm],
  ambient: (n) => [0.13 * n.dawn, 0.16 * n.dawn, 0.2 * n.dawn],
  draw(f, n) {
    const { dad: d, kid: k, t } = n;
    if (d.pose !== 'guitar') art.guitar(f, AT.guitar, FLOOR);
    art.chair(f, false);
    art.doorLeaf(f, n.open);
    art.bed(f, { front: k.mode === 'bed' ? 'kid' : d.pose === 'bed' ? 'dad' : 'empty', hug: n.hug, t, peel: n.peel, lump: n.lump, awake: d.eyes === 'open' });
    for (const o of n.toys) {
      if (o.kind === 'duck') f.ell(o.x, 158, 5, 3.4, 0xe0b438).ell(o.x + 4, 153, 3, 3, 0xe0b438).rect(o.x + 7, 153, 2, 2, 0xd07030).px(o.x + 5, 152, 0x181010);
      else if (o.live) f.rect(o.x - 3, 150, 7, 4, 0xc84038).rect(o.x - 2, 148, 2, 2, 0xe06858).rect(o.x + 1, 148, 2, 2, 0xe06858);
    }
    const pose = { dir: d.dir, walk: d.walk, speed: clamp(Math.abs(d.v) / 50), pose: d.pose, nod: d.pose === 'guitar' ? n.strum : d.nod, t };
    if (n.isKid) kidMe(f, d.x, { ...pose, blink: k.blink });
    else if (d.pose !== 'bed') art.dad(f, d.x, { ...pose, eyes: d.pose === 'sit' && n.phase === 'play' ? 'closed' : 'open' });
    art.chair(f, true); art.lamp(f); art.curtain(f);
  },
  dyn(light, { dad: d }) {
    if (d.pose === 'bed') return;
    const wash = d.pose === 'phone' ? { r: 48, i: 0.75, col: [0.55, 0.85, 1.1] } : { r: 46, i: 0.4, col: [0.72, 0.74, 0.85] };
    addLight(light, WORLD, H, { x: d.x + (d.pose === 'phone' ? -12 : 0), y: 112, steps: 5, ...wash });
  },
  glow(f, n, lightAt) {
    const { dad: d, kid: k, t } = n;
    art.windowView(f, t);
    art.door(f, n.open, n.phase === 'play' ? n.noise : 0);
    const ticking = n.clock ?? `0:${String(Math.ceil(n.left)).padStart(2, '0')}`;
    f.textC(ticking, 310, 55, n.phase === 'play' && n.left < 6 && n.left % 1 > 0.5 ? 0xff5040 : 0xc02c24).rect(296, 65, Math.round(28 * clamp(n.left / n.total)), 1, 0x701814);
    if (d.pose === 'phone') { const y = n.isKid ? 115 : 105; f.rect(d.x + (n.isKid ? -13 : d.dir < 0 ? -17 : 15), y, 2, 7, 0xe0f4ff); } else f.rect(312, 120, 8, 2, 0x34505c);
    if (k.mode === 'side' || k.mode === 'room') {
      const side = k.mode === 'side', shade = lightAt(k.x, side ? 134 : 122).map((v) => Math.min(1, v * 0.8 + 0.16));
      if (side) { f.darken([[k.x - 6, k.foot], [k.x + 6, k.foot], [k.x - 14, k.foot + 8], [k.x - 44, k.foot + 9]], 0.45, FLOOR); art.kidSide(f, k.x, k.foot, { ...k, shade }); } else art.kid(f, k.x, { ...k, y: FLOOR, shade });
    }
  },
};
