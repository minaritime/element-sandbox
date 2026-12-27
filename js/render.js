// 격자를 ImageData로 그린다. 일반 보기: 바탕색 + 그레인 + 소금물 색 + 배터리 잔량 + 백열.
import {
  COLOR_R, COLOR_G, COLOR_B, EMPTY, WATER, BATT, MOLT, BATTERY_CHARGE, HG, AMALGAM, PAPR, WET_PAPER,
  NEON, SPNG, HELI, FREEZE_PT, IODINE_STAIN, ARGN, RADN, XE, CUSO, COTN, MAGT, EMBR,
  VIEW_PRESSURE, VIEW_TEMP, VIEW_LIFE, KMNS, NO2, BISM, BISM_CRYSTAL, BAMB, MUSH,
} from './elements.js';
import { FLASH_TICKS } from './nuclear.js';
import { NEON_GLOW } from './compounds.js';
import { emberColor } from './gadgets.js';

const BRINE = [170, 200, 210];
const MOLT_TINT = [null, null, [255, 214, 90], [190, 194, 206], [214, 218, 228], [236, 240, 248], [255, 246, 228], [222, 104, 56],
  [255, 236, 214], [200, 206, 218], [255, 222, 176], [212, 216, 224], [255, 240, 224], [216, 206, 216]];
const HELIUM_LIGHT = [255, 150, 210]; // 헬륨 방전은 분홍빛
const ARGON_LIGHT = [186, 110, 255]; // 아르곤 방전은 보랏빛
const XENON_LIGHT = [120, 160, 255]; // 크세논 방전은 푸른빛
const RADON_SPARK = [190, 255, 200];  // 라돈이 붕괴하며 반짝인다
const RADON_TWINKLE = 0.02;
const ANHYDROUS_WHITE = [236, 236, 230]; // 물을 잃은 황산구리는 하얗다
const DEMAG = [118, 104, 108];
const FROST = [225, 238, 250];
const STARCH_BLUE = [40, 36, 92];
const NEON_LIGHT = [255, 72, 36]; // 네온사인의 주황빛 빨강
const AMALGAM_TINT = [222, 206, 150]; // 금이 녹은 수은은 금빛이 돈다
const GLOW = [255, 230, 170];
const GLOW_T0 = 400, GLOW_T1 = 1400;

// 12/27 다섯째: 칸마다 색이 달라지는 원소
const PERMANGANATE = [150, 40, 160];     // 진한 과망간산칼륨 용액, 묽으면 분홍빛
const PERMANGANATE_FULL = 8;
const N2O4_PALE = [226, 214, 190];       // 차가우면 무색에 가까운 사산화이질소로 짝짓는다
const NO2_BROWN = [140, 56, 20];
const BISMUTH_HUES = [[230, 190, 60], [210, 80, 170], [70, 110, 220], [60, 190, 170], [190, 160, 230]];
const MUSH_CAP = [178, 52, 40], MUSH_SPOT = [246, 240, 230], MUSH_STEM = [232, 222, 196];
const BAMBOO_NODE = 0.7, BAMBOO_NODE_EVERY = 8;
const BEAM = [255, 40, 30];
const SPECIAL = new Uint8Array(256);
for (const v of [KMNS, NO2, BISM, BAMB, MUSH]) SPECIAL[v] = 1;
const mix = (out, a, b, k) => { out[0] = a[0] + (b[0] - a[0]) * k; out[1] = a[1] + (b[1] - a[1]) * k; out[2] = a[2] + (b[2] - a[2]) * k; };
const tint = [0, 0, 0];
const BASE = [0, 0, 0];

/** 원소 v인 칸 i의 색을 tint에 넣는다(n은 그레인). 바탕색을 그대로 쓰면 false. */
function specialColor(world, i, v, n) {
  const { life, temp, w } = world;
  const x = i % w, y = (i / w) | 0;
  BASE[0] = COLOR_R[v] + n; BASE[1] = COLOR_G[v] + n; BASE[2] = COLOR_B[v] + n;
  if (v === KMNS) {
    BASE[0] = COLOR_R[WATER]; BASE[1] = COLOR_G[WATER]; BASE[2] = COLOR_B[WATER];
    mix(tint, BASE, PERMANGANATE, Math.min(1, 0.4 + 0.6 * life[i] / PERMANGANATE_FULL));
  } else if (v === NO2) {
    mix(tint, N2O4_PALE, NO2_BROWN, Math.min(1, Math.max(0, (temp[i] + 10) / 110)));
  } else if (v === BISM) {
    if (life[i] !== BISM_CRYSTAL) return false;
    const ring = Math.max(Math.abs((x & 7) - 3.5), Math.abs((y & 7) - 3.5)) | 0; // 계단 모양 결정
    const c = BISMUTH_HUES[(ring + (x >> 3) + (y >> 3) * 2) % BISMUTH_HUES.length];
    tint[0] = c[0] + n; tint[1] = c[1] + n; tint[2] = c[2] + n;
  } else if (v === BAMB) {
    const k = y % BAMBOO_NODE_EVERY === 0 ? BAMBOO_NODE : life[i] > 0 ? 1.15 : 1;
    tint[0] = BASE[0] * k; tint[1] = BASE[1] * k; tint[2] = BASE[2] * k;
  } else if (v === MUSH) {
    const L = life[i];
    if (L === 0) return false;
    const c = L === 1 ? ((x * 7 + y * 3) % 5 === 0 ? MUSH_SPOT : MUSH_CAP) : MUSH_STEM;
    tint[0] = c[0] + n; tint[1] = c[1] + n; tint[2] = c[2] + n;
  }
  return true;
}

/** 레이저 빛줄기를 위에 덧그린다. */
function drawBeams(world, px) {
  const b = world.laserBeams;
  if (!b) return;
  for (let k = 0; k + 2 < b.length; k += 3) {
    const row = b[k] * world.w;
    for (let x = b[k + 1]; x < b[k + 2]; x++) {
      const c = px[row + x];
      const r = c & 255, g = (c >>> 8) & 255, bl = (c >>> 16) & 255;
      px[row + x] = pack(r * 0.25 + BEAM[0] * 0.75, g * 0.25 + BEAM[1] * 0.75, bl * 0.25 + BEAM[2] * 0.75);
    }
  }
}

const clampByte = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const pack = (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0;

function renderNormal(world, px) {
  const { g, life, temp, tex } = world;
  for (let i = 0; i < g.length; i++) {
    const v = g[i];
    const n = v === EMPTY ? 0 : tex[i];
    let r = COLOR_R[v] + n, gg = COLOR_G[v] + n, b = COLOR_B[v] + n;
    if (SPECIAL[v] === 1 && specialColor(world, i, v, n)) {
      r = tint[0]; gg = tint[1]; b = tint[2];
    } else if (v === WATER && life[i] > 0) {
      const bf = Math.pow(Math.min(1, life[i] / 255), 0.55) * 0.6;
      r = r * (1 - bf) + BRINE[0] * bf; gg = gg * (1 - bf) + BRINE[1] * bf; b = b * (1 - bf) + BRINE[2] * bf;
    } else if (v === MOLT && life[i] >= 2) {
      // 녹은 금·납·알루미늄은 제 빛깔(쇳물 주황 대신)
      const c = MOLT_TINT[life[i]] ?? MOLT_TINT[3];
      r = c[0] + n; gg = c[1] + n; b = c[2] + n;
    } else if (v === HG && life[i] === AMALGAM) {
      r = AMALGAM_TINT[0] + n; gg = AMALGAM_TINT[1] + n; b = AMALGAM_TINT[2] + n;
    } else if (v === PAPR && life[i] === WET_PAPER) {
      r *= 0.78; gg *= 0.8; b *= 0.84; // 젖은 종이는 어둡게
    } else if ((v === NEON || v === HELI || v === ARGN || v === XE) && life[i] > 0) {
      const k = Math.min(1, (life[i] / NEON_GLOW) * 1.5);
      const L = v === NEON ? NEON_LIGHT : v === HELI ? HELIUM_LIGHT : v === XE ? XENON_LIGHT : ARGON_LIGHT;
      r = r * (1 - k) + L[0] * k; gg = gg * (1 - k) + L[1] * k; b = b * (1 - k) + L[2] * k;
    } else if (v === PAPR && life[i] === IODINE_STAIN) {
      r = STARCH_BLUE[0] + n; gg = STARCH_BLUE[1] + n; b = STARCH_BLUE[2] + n;
    } else if (temp[i] < FREEZE_PT[v]) {
      r = r * 0.6 + FROST[0] * 0.4; gg = gg * 0.6 + FROST[1] * 0.4; b = b * 0.6 + FROST[2] * 0.4; // 얼어붙은 액체는 희끗하게
    } else if (v === EMBR) {
      const c = emberColor(life[i]);
      r = c[0]; gg = c[1]; b = c[2];
    } else if (v === RADN && Math.random() < RADON_TWINKLE) {
      r = RADON_SPARK[0]; gg = RADON_SPARK[1]; b = RADON_SPARK[2];
    } else if (v === CUSO && life[i] === 1) {
      r = ANHYDROUS_WHITE[0] + n; gg = ANHYDROUS_WHITE[1] + n; b = ANHYDROUS_WHITE[2] + n;
    } else if (v === MAGT && life[i] === 1) {
      r = DEMAG[0] + n; gg = DEMAG[1] + n; b = DEMAG[2] + n;
    } else if ((v === SPNG || v === COTN) && life[i] > 0) {
      const d = 1 - 0.4 * Math.min(1, life[i] / (v === SPNG ? 12 : 6)); // 물을 머금은 스펀지·솜은 짙어진다
      r *= d; gg *= d; b *= d;
    } else if (v === BATT) {
      const dim = 0.3 + 0.7 * Math.min(1, life[i] / BATTERY_CHARGE);
      r *= dim; gg *= dim; b *= dim;
    }
    const t = temp[i];
    // 백열은 물질만(데워진 빈 공기는 빛나지 않음: 흘러간 용암 자리가 유령처럼 빛나던 것)
    if (t > GLOW_T0 && v !== EMPTY) {
      const k = Math.min(1, (t - GLOW_T0) / (GLOW_T1 - GLOW_T0));
      const gf = k * k;
      r = r * (1 - gf) + GLOW[0] * gf; gg = gg * (1 - gf) + GLOW[1] * gf; b = b * (1 - gf) + GLOW[2] * gf;
    }
    px[i] = pack(clampByte(r), clampByte(gg), clampByte(b));
  }
}

function renderPressure(world, px) {
  const P = world.pressure;
  for (let i = 0; i < P.length; i++) {
    const pos = Math.min(1, Math.max(0, P[i] / 80));
    const neg = Math.min(1, Math.max(0, -P[i] / 80));
    px[i] = pack((pos * 255) | 0, 20, (neg * 255) | 0);
  }
}

function renderTemp(world, px) {
  const T = world.temp;
  for (let i = 0; i < T.length; i++) {
    const k = Math.min(1, Math.max(0, (T[i] + 50) / 1500));
    px[i] = pack((k * 255) | 0, clampByte((1 - Math.abs(k - 0.5) * 2) * 180), ((1 - k) * 200) | 0);
  }
}

function renderLife(world, px) {
  const L = world.life;
  for (let i = 0; i < L.length; i++) {
    const k = Math.min(1, L[i] / 255);
    const c = (k * 230) | 0;
    px[i] = pack(c, c, 0);
  }
}

/** @param {Uint32Array} px ImageData를 32비트로 본 배열 */
export function renderWorld(world, px, viewMode) {
  if (viewMode === VIEW_PRESSURE) renderPressure(world, px);
  else if (viewMode === VIEW_TEMP) renderTemp(world, px);
  else if (viewMode === VIEW_LIFE) renderLife(world, px);
  else { renderNormal(world, px); drawBeams(world, px); }
  if (world.flash > 0) applyFlash(px, world.flash / FLASH_TICKS);
}

/** 핵폭발 섬광: 화면 전체를 흰색 쪽으로 섞는다(a = 0~1). */
function applyFlash(px, a) {
  const k = a * a;
  for (let i = 0; i < px.length; i++) {
    const c = px[i];
    const r = c & 255, g = (c >>> 8) & 255, b = (c >>> 16) & 255;
    px[i] = pack(r + (255 - r) * k, g + (255 - g) * k, b + (240 - b) * k);
  }
}
