import * as THREE from 'three';

/**
 * Pure procedural Canvas PBR textures — no network, no image assets.
 *
 * Every surface set is { map, bumpMap, roughnessMap, tile }. Height is packed in the red channel
 * and roughness in the green channel of ONE canvas (three.js samples bumpMap.r and roughnessMap.g),
 * so bumpMap and roughnessMap share a single GPU upload.
 *
 * Geometry UVs are authored in metres (see details.js), so `repeat` is simply 1 / tile-size-in-metres.
 */

const ANISOTROPY = 8; // three.js clamps this to the device maximum

// --- Deterministic tileable noise -------------------------------------------------------------
const NOISE_N = 256;

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function buildNoise() {
  const rnd = mulberry32(1780);
  const out = new Float32Array(NOISE_N * NOISE_N);
  let amp = 0.5;
  let total = 0;
  for (let cells = 4; cells <= 64; cells *= 2) {
    const lat = Float32Array.from({ length: cells * cells }, rnd);
    for (let y = 0; y < NOISE_N; y++) {
      const gy = (y / NOISE_N) * cells;
      const iy = Math.floor(gy);
      const fy = gy - iy;
      const sy = fy * fy * (3 - 2 * fy);
      const r0 = iy * cells;
      const r1 = ((iy + 1) % cells) * cells;
      for (let x = 0; x < NOISE_N; x++) {
        const gx = (x / NOISE_N) * cells;
        const ix = Math.floor(gx);
        const fx = gx - ix;
        const sx = fx * fx * (3 - 2 * fx);
        const ix1 = (ix + 1) % cells;
        const top = lat[r0 + ix] * (1 - sx) + lat[r0 + ix1] * sx;
        const bot = lat[r1 + ix] * (1 - sx) + lat[r1 + ix1] * sx;
        out[y * NOISE_N + x] += (top * (1 - sy) + bot * sy) * amp;
      }
    }
    total += amp;
    amp *= 0.55;
  }
  for (let i = 0; i < out.length; i++) out[i] /= total;
  return out;
}

const hash2 = (a, b) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const fract = (v) => v - Math.floor(v);
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (a, b, v) => {
  const t = clamp01((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { srgb = false, repeat = null } = {}) {
  const t = new THREE.CanvasTexture(canvas);
  t.anisotropy = ANISOTROPY;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(repeat[0], repeat[1]);
  }
  return t;
}

/** Runs shade(u, v, out) per pixel; out = [r, g, b (0-255), height 0-1, roughness 0-1]. v points up. */
function makeSet(size, tileW, tileH, shade) {
  const albedo = makeCanvas(size, size);
  const packed = makeCanvas(size, size);
  const actx = albedo.getContext('2d');
  const pctx = packed.getContext('2d');
  const a = actx.createImageData(size, size);
  const p = pctx.createImageData(size, size);
  const out = [0, 0, 0, 0, 0];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      shade((x + 0.5) / size, 1 - (y + 0.5) / size, out);
      const i = (y * size + x) * 4;
      a.data[i] = out[0];
      a.data[i + 1] = out[1];
      a.data[i + 2] = out[2];
      a.data[i + 3] = 255;
      p.data[i] = clamp01(out[3]) * 255;
      p.data[i + 1] = clamp01(out[4]) * 255;
      p.data[i + 3] = 255;
    }
  }
  actx.putImageData(a, 0, 0);
  pctx.putImageData(p, 0, 0);
  const repeat = [1 / tileW, 1 / tileH];
  const map = toTexture(albedo, { srgb: true, repeat });
  const surface = toTexture(packed, { repeat });
  return { map, bumpMap: surface, roughnessMap: surface, tile: [tileW, tileH] };
}

export function createTextures() {
  const noise = buildNoise();
  // Tileable for integer ku / kv
  const N = (u, v, ku = 1, kv = ku, off = 0) => {
    const x = Math.floor(fract(u * ku + off) * NOISE_N);
    const y = Math.floor(fract(v * kv + off * 0.7) * NOISE_N);
    return noise[y * NOISE_N + x];
  };

  // --- White Makrana marble: 2x2 slabs, inlaid border line + corner diamonds (3 m tile) ---
  const marble = makeSet(512, 3, 3, (u, v, o) => {
    const su = fract(u * 2);
    const sv = fract(v * 2);
    const id = hash2(Math.floor(u * 2), Math.floor(v * 2) + 3);
    const n = N(u, v, 1, 1, id * 0.4);
    const warp = N(u, v, 2, 2, 0.31);
    const vein = Math.pow(1 - Math.abs(Math.sin(Math.PI * (u * 2 + v * 3 + n * 5 + id))), 14);
    const vein2 = Math.pow(1 - Math.abs(Math.sin(Math.PI * (u * 3 - v * 2 + warp * 6))), 22);
    let base = 244 - (n - 0.5) * 16 - id * 6 - vein * 42 - vein2 * 26;
    let r = base;
    let g = base - 2;
    let b = base - 7;
    let h = 0.8;
    let rough = 0.3 + n * 0.14;
    const edge = Math.min(su, 1 - su, sv, 1 - sv);
    const cu = Math.min(su, 1 - su);
    const cv = Math.min(sv, 1 - sv);
    const line = smooth(0.012, 0.006, Math.abs(edge - 0.1)) * (cu + cv > 0.2 ? 1 : 0);
    if (line > 0) {
      r += (176 - r) * line * 0.7;
      g += (148 - g) * line * 0.7;
      b += (112 - b) * line * 0.7;
    }
    const d = cu + cv;
    if (d < 0.13) {
      const inner = d < 0.075;
      r = inner ? 150 : 92;
      g = inner ? 88 : 104;
      b = inner ? 62 : 98;
      rough = 0.34;
    }
    if (edge < 0.006) {
      r *= 0.74;
      g *= 0.72;
      b *= 0.68;
      h = 0.35;
      rough = 0.8;
    }
    o[0] = r; o[1] = g; o[2] = b; o[3] = h; o[4] = rough;
  });

  // --- Fine carved cream stone for shafts / mouldings that must not show block joints (1.5 m) ---
  const creamStone = makeSet(256, 1.5, 1.5, (u, v, o) => {
    const n = N(u, v, 1);
    const f = N(u, v, 4, 4, 0.2);
    const k = 1 + (n - 0.5) * 0.16 + (f - 0.5) * 0.1;
    o[0] = 240 * k; o[1] = 226 * k; o[2] = 200 * k;
    o[3] = 0.5 + (f - 0.5) * 0.35;
    o[4] = 0.6 + n * 0.2;
  });

  // --- Gujarat-Nagara sandstone: 4 ashlar courses + 1 carved lotus/diamond band (2 m tile) ---
  const sandstone = makeSet(512, 2, 2, (u, v, o) => {
    const n = N(u, v, 1);
    const f = N(u, v, 5, 5, 0.13);
    let tone = 1 + (n - 0.5) * 0.24 + (f - 0.5) * 0.14;
    let h;
    if (v < 0.8) {
      const row = Math.floor(v / 0.2);
      const fy = fract(v / 0.2) * 0.2;
      const bu = fract(u * 2 + (row % 2) * 0.5);
      const id = hash2(Math.floor(u * 2 + (row % 2) * 0.5) % 2, row);
      const e = Math.min(bu * 0.5, (1 - bu) * 0.5, fy, 0.2 - fy);
      tone *= 0.93 + id * 0.12;
      const bevel = smooth(0.0015, 0.011, e);
      tone *= 0.66 + 0.34 * bevel;
      h = 0.3 + bevel * 0.35 + (f - 0.5) * 0.18;
    } else {
      const q = (v - 0.9) / 0.1; // -1..1 across the band
      const aq = Math.abs(q);
      if (aq > 0.78) {
        const fillet = Math.sin(((aq - 0.78) / 0.22) * Math.PI);
        h = 0.45 + fillet * 0.5;
        tone *= 0.82 + fillet * 0.22;
      } else {
        const pu = fract(u * 8) - 0.5;
        const dia = Math.abs(pu) * 2 + aq / 0.78;
        const bud = Math.hypot(pu * 2, aq / 0.78);
        const ridge = smooth(0.98, 0.8, dia) - smooth(0.68, 0.55, dia) * 0.65 + smooth(0.34, 0.12, bud) * 0.65;
        h = 0.18 + ridge * 0.75;
        tone *= 0.66 + 0.4 * clamp01(ridge);
      }
    }
    o[0] = 233 * tone; o[1] = 210 * tone; o[2] = 170 * tone;
    o[3] = h;
    o[4] = 0.7 + n * 0.22;
  });

  // --- Weathered South Mumbai basalt: rough irregular courses (2.4 m tile) ---
  const basalt = makeSet(512, 2.4, 2.4, (u, v, o) => {
    const n = N(u, v, 1, 1, 0.4);
    const f = N(u, v, 6, 6, 0.77);
    const wu = u + (N(u, v, 2, 2, 0.1) - 0.5) * 0.03;
    const wv = v + (N(u, v, 2, 2, 0.6) - 0.5) * 0.03;
    const row = Math.floor(fract(wv) * 5);
    const cu = fract(wu) * 3 + (row % 2) * 0.5 + hash2(row, 9) * 0.2;
    const fu = fract(cu);
    const fy = fract(fract(wv) * 5);
    const id = hash2(Math.floor(cu) % 3, row + 20);
    const e = Math.min(Math.min(fu, 1 - fu) / 3, Math.min(fy, 1 - fy) / 5);
    const bevel = smooth(0.002, 0.018, e);
    const lichen = smooth(0.58, 0.72, n) * 0.35;
    const k = (0.72 + id * 0.35 + (f - 0.5) * 0.55) * (0.5 + 0.5 * bevel);
    o[0] = 112 * k + lichen * 34;
    o[1] = 105 * k + lichen * 36;
    o[2] = 98 * k + lichen * 18;
    o[3] = bevel * 0.55 + f * 0.45;
    o[4] = 0.78 + f * 0.2;
  });

  // --- Terracotta canopy tiles: half-round Mangalore profile (1.6 m tile) ---
  const roofTile = makeSet(256, 1.6, 1.6, (u, v, o) => {
    const col = Math.floor(u * 6);
    const row = Math.floor(v * 5);
    const pu = fract(u * 6) * 2 - 1;
    const pv = fract(v * 5);
    const round = Math.sqrt(Math.max(0, 1 - pu * pu));
    const lap = smooth(0, 0.12, pv);
    const id = hash2(col, row + 40);
    const n = N(u, v, 3, 3, 0.5);
    const slate = id > 0.86 ? 0.62 : 1;
    const k = (0.5 + 0.5 * round) * (0.62 + 0.38 * lap) * (0.82 + id * 0.26) * (0.85 + n * 0.3);
    o[0] = 196 * k * slate;
    o[1] = 102 * k * (slate < 1 ? 0.95 : 1);
    o[2] = 66 * k * (slate < 1 ? 1.3 : 1);
    o[3] = round * 0.65 + (1 - pv) * 0.35 * lap;
    o[4] = 0.72 + n * 0.22;
  });

  // --- Warm brushed temple brass with hammered dimples (0.8 m tile) ---
  const brass = makeSet(256, 0.8, 0.8, (u, v, o) => {
    const brush = N(u, v, 1, 12, 0.2);
    const n = N(u, v, 2, 2, 0.9);
    const du = fract(u * 8) - 0.5;
    const dv = fract(v * 8 + (Math.floor(u * 8) % 2) * 0.5) - 0.5;
    const dimple = smooth(0.42, 0.1, Math.hypot(du, dv));
    const k = 0.84 + (brush - 0.5) * 0.4 + (n - 0.5) * 0.22 + dimple * 0.06;
    o[0] = 246 * k; o[1] = 190 * k; o[2] = 88 * k;
    o[3] = 0.5 + (brush - 0.5) * 0.4 - dimple * 0.2;
    o[4] = 0.26 + brush * 0.22 + (1 - n) * 0.08;
  });

  // --- Outer apartment facades: 2 bays x 2 floors, near-white plaster tinted per building ---
  const mumbaiFacade = makeSet(256, 6.4, 6.6, (u, v, o) => {
    const fu = fract(u * 2);
    const fv = fract(v * 2);
    const n = N(u, v, 1);
    const streak = N(u, v, 6, 1, 0.3);
    let k = 238 * (0.95 + (n - 0.5) * 0.12) * (1 - smooth(0.55, 0.8, streak) * 0.12);
    let r = k; let g = k * 0.985; let b = k * 0.96;
    let h = 0.6;
    let rough = 0.88;
    const inX = Math.abs(fu - 0.5);
    if (fv < 0.045) { r *= 0.8; g *= 0.8; b *= 0.8; h = 0.8; } // floor band
    if (inX < 0.29 && fv > 0.26 && fv < 0.76) {
      const frame = inX > 0.262 || fv < 0.285 || fv > 0.735 || Math.abs(inX) < 0.012;
      if (frame) {
        r *= 0.9; g *= 0.87; b *= 0.82; h = 0.7;
      } else {
        const id = hash2(Math.floor(u * 2) + (fu > 0.5 ? 5 : 0), Math.floor(v * 2));
        const s = 0.8 + id * 0.5 + (fv - 0.5) * 0.4;
        r = 74 * s; g = 88 * s; b = 100 * s; h = 0.25; rough = 0.35;
      }
    } else if (inX < 0.33 && fv >= 0.76 && fv < 0.81) {
      r *= 1.03; g *= 1.02; h = 0.95; // chajja sunshade
    } else if (inX < 0.33 && fv >= 0.68 && fv < 0.76) {
      r *= 0.8; g *= 0.8; b *= 0.8;
    }
    o[0] = r; o[1] = g; o[2] = b; o[3] = h; o[4] = rough;
  });
  // ExtrudeGeometry side-wall V runs downward (1 - depth); flip so windows sit upright
  for (const t of [mumbaiFacade.map, mumbaiFacade.bumpMap]) t.repeat.y *= -1;

  return {
    marble,
    creamStone,
    sandstone,
    basalt,
    roofTile,
    brass,
    mumbaiFacade,
    toran: { map: toranTexture() },
    signboard: { map: signboardTexture() },
    inlay: { map: inlayTexture() },
    medallion: { map: medallionTexture() },
    environment: environmentTexture(),
  };
}

/** Marigold + mango-leaf garland. U repeats (1 unit = one swag bay), V spans the drop once. */
function toranTexture() {
  const W = 512;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const rnd = mulberry32(108);
  // Fill colour under transparent texels so mipmaps don't bleed dark fringes
  ctx.fillStyle = 'rgba(232,134,24,0.004)';
  ctx.fillRect(0, 0, W, H);

  function flower(x, y, r, hue) {
    for (const wx of [x - W, x, x + W]) {
      ctx.fillStyle = `hsl(${hue - 8},96%,40%)`;
      ctx.beginPath();
      ctx.arc(wx, y, r, 0, Math.PI * 2);
      ctx.fill();
      for (let ring = 0; ring < 2; ring++) {
        ctx.fillStyle = `hsl(${hue + ring * 5},98%,${50 + ring * 8}%)`;
        const rr = r * (0.72 - ring * 0.36);
        for (let k = 0; k < 8; k++) {
          const a = (k / 8) * Math.PI * 2 + ring * 0.4;
          ctx.beginPath();
          ctx.arc(wx + Math.cos(a) * rr, y + Math.sin(a) * rr, r * 0.3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  function leaf(x, y, len, lean) {
    const g = ctx.createLinearGradient(x, y, x, y + len);
    g.addColorStop(0, '#2f7d32');
    g.addColorStop(1, '#5aa83c');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x - 17 + lean, y + len * 0.45, x + lean, y + len);
    ctx.quadraticCurveTo(x + 17 + lean, y + len * 0.45, x, y);
    ctx.fill();
    ctx.strokeStyle = '#a9d46a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lean, y + len * 0.92);
    ctx.stroke();
  }

  for (let i = 0; i < 16; i++) leaf(16 + i * 32, 20, 78 + (i % 2) * 16, (rnd() - 0.5) * 8);
  for (let s = 0; s < 8; s++) {
    const x = 32 + s * 64;
    const count = s % 2 === 0 ? 12 : 8;
    for (let k = 0; k < count; k++) flower(x, 26 + k * 17, 11, k % 4 === 3 ? 48 : 28 + (s % 2) * 14);
    leaf(x, 26 + count * 17 - 4, 24, 0);
  }
  for (let i = 0; i < 32; i++) flower(8 + i * 16, 14, 12, i % 2 ? 46 : 26);

  const t = toTexture(c, { srgb: true });
  t.wrapS = THREE.RepeatWrapping;
  return t;
}

function signboardTexture() {
  const W = 1024;
  const H = 256;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#fff6dd');
  bg.addColorStop(1, '#f0dcae');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  const gold = ctx.createLinearGradient(0, 0, W, H);
  gold.addColorStop(0, '#a86b12');
  gold.addColorStop(0.5, '#e3ab3a');
  gold.addColorStop(1, '#a86b12');
  ctx.strokeStyle = gold;
  ctx.lineWidth = 14;
  ctx.strokeRect(9, 9, W - 18, H - 18);
  ctx.lineWidth = 3;
  ctx.strokeRect(40, 40, W - 80, H - 80);
  ctx.fillStyle = '#b8771a';
  const diamond = (x, y, r) => {
    ctx.beginPath();
    ctx.moveTo(x, y - r);
    ctx.lineTo(x + r, y);
    ctx.lineTo(x, y + r);
    ctx.lineTo(x - r, y);
    ctx.fill();
  };
  for (let i = 0; i <= 32; i++) {
    const x = 28 + (i / 32) * (W - 56);
    diamond(x, 28, 7);
    diamond(x, H - 28, 7);
  }
  for (let i = 1; i < 7; i++) {
    const y = 28 + (i / 7) * (H - 56);
    diamond(28, y, 7);
    diamond(W - 28, y, 7);
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = 'श्री बाबुलनाथ मंदिर';
  const family = '"Noto Serif Devanagari","Kohinoor Devanagari","Devanagari Sangam MN","Nirmala UI","Mangal","Noto Sans Devanagari",serif';
  let size = 128;
  do {
    ctx.font = `700 ${size}px ${family}`;
    size -= 4;
  } while (ctx.measureText(text).width > W - 180 && size > 40);
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#d99a2b';
  ctx.lineWidth = 9;
  ctx.strokeText(text, W / 2, H / 2 + 8);
  ctx.fillStyle = '#7d1f12';
  ctx.fillText(text, W / 2, H / 2 + 8);
  return toTexture(c, { srgb: true });
}

/** Central axis carpet: V repeats along the axis, U spans the full width once. */
function inlayTexture() {
  const S = 512;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#efe7d8';
  ctx.fillRect(0, 0, S, S);
  const poly = (color, pts) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.fill();
  };
  const dia = (color, x, y, rx, ry = rx) => poly(color, [[x, y - ry], [x + rx, y], [x, y + ry], [x - rx, y]]);
  for (const sx of [0, 1]) {
    const X = (v) => (sx ? S - v : v);
    const bar = (color, a, b) => {
      ctx.fillStyle = color;
      ctx.fillRect(Math.min(X(a), X(b)), 0, b - a, S);
    };
    bar('#5b3a2c', 0, 16);
    bar('#c9973f', 16, 24);
    bar('#8e3b2a', 24, 74);
    bar('#c9973f', 74, 82);
    for (let i = 0; i < 8; i++) {
      dia('#f1dfb8', X(49), 32 + i * 64, 18, 26);
      dia('#2f5a4c', X(49), 32 + i * 64, 9, 13);
    }
  }
  dia('#b98a4b', 256, 256, 168, 250);
  dia('#f4ecdc', 256, 256, 156, 234);
  dia('#8e3b2a', 256, 256, 112, 168);
  dia('#f0d9a6', 256, 256, 98, 148);
  dia('#2f5a4c', 256, 256, 56, 84);
  dia('#e2b04a', 256, 256, 26, 40);
  for (const y of [0, S]) {
    dia('#2f5a4c', 256, y, 60, 60);
    dia('#f0d9a6', 256, y, 38, 38);
  }
  for (const x of [118, S - 118]) for (const y of [0, S]) dia('#8e3b2a', x, y, 28, 60);
  const t = toTexture(c, { srgb: true });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

function medallionTexture() {
  const S = 512;
  const c = makeCanvas(S, S);
  const ctx = c.getContext('2d');
  const disc = (r, color) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, r, 0, Math.PI * 2);
    ctx.fill();
  };
  const petals = (n, r0, r1, w, color, phase = 0) => {
    ctx.fillStyle = color;
    for (let i = 0; i < n; i++) {
      ctx.save();
      ctx.translate(S / 2, S / 2);
      ctx.rotate(((i + phase) / n) * Math.PI * 2);
      ctx.beginPath();
      ctx.moveTo(0, -r0);
      ctx.quadraticCurveTo(w, -(r0 + r1) / 2, 0, -r1);
      ctx.quadraticCurveTo(-w, -(r0 + r1) / 2, 0, -r0);
      ctx.fill();
      ctx.restore();
    }
  };
  disc(256, '#5b3a2c');
  disc(246, '#c9973f');
  disc(238, '#f1e8d8');
  petals(24, 190, 234, 26, '#2f5a4c');
  disc(186, '#8e3b2a');
  disc(178, '#f1e8d8');
  petals(16, 60, 174, 40, '#c9973f');
  petals(16, 66, 156, 24, '#8e3b2a');
  petals(8, 20, 110, 44, '#f0d9a6', 0.5);
  petals(8, 20, 98, 28, '#2f5a4c', 0.5);
  disc(26, '#e2b04a');
  disc(14, '#8e3b2a');
  return toTexture(c, { srgb: true });
}

/** Tiny equirectangular sky/ground gradient so brass, silver and polished stone have reflections. */
function environmentTexture() {
  const W = 256;
  const H = 128;
  const c = makeCanvas(W, H);
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, '#7fa9d6');
  g.addColorStop(0.42, '#f3e2c4');
  g.addColorStop(0.5, '#fff0d2');
  g.addColorStop(0.54, '#a98f6c');
  g.addColorStop(1, '#4b3b2c');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  for (const [x, y, r] of [[40, 38, 16], [120, 46, 10], [190, 34, 18], [232, 50, 9]]) {
    const s = ctx.createRadialGradient(x, y, 0, x, y, r);
    s.addColorStop(0, 'rgba(255,252,240,1)');
    s.addColorStop(1, 'rgba(255,244,214,0)');
    ctx.fillStyle = s;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = toTexture(c, { srgb: true });
  t.mapping = THREE.EquirectangularReflectionMapping;
  return t;
}
