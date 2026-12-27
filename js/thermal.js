// 열: 전도 + 복사(에너지 보존) + 환경 회귀, 상변화, 압력 확산, 염분 대류·확산.
import {
  EMPTY, SAND, WATER, STONE, WOOD, FIRE, STEAM, ICE, LAVA, WIRE, OIL, COAL, PLNT,
  GLAS, SALT, METL, OXYGEN, SNOW, LN2, NITR, MOLT, NA, SEED, COND, CAP, IGNITE, isAir,
  LN2_BOIL, IRON_MELT, IRON_FREEZE, COPPER_FREEZE, CO2, KAL, PHOS, PAPR, WAX, LWAX, RUBR, ETOH,
  SULF, MAGN, MOSS, MUD, SOIL, BRCK, DIAM, DICE, GOLD, LEAD, ALUM, HEAT, COOL, HEATER_TEMP, COOLER_TEMP,
  HG, SMOKE, AMALGAM, SUGR, LITH, SPNG, TUNG, SILV, LOX, RUST, ACID, ZINC, TITN, FEPW,
  NICK, TIN, PLAT, BISM, QRTZ, CERA, BISM_CRYSTAL, ACTC, GLYC, ACTN, CORK, BAMB, MUSH, STYR,
  AMBIENT_TEMP, HEAT_RATE, AMBIENT_LOSS, TEMP_MIN, TEMP_MAX, ICE_COLD,
  RADIANT_T0, RADIANT_RATE, RADIANT_MAX_GAIN, RADIANT_RADIUS,
  LAVA_SOLIDIFY_PROB, STONE_MELT_TEMP, STONE_MELT_PROB, COPPER_MELT_TEMP,
  PRESSURE_DIFFUSION, PRESSURE_DECAY, SALT_CONVECT, SALT_DIFFUSE,
} from './elements.js';

import { CLEAN_FUELS, CLEAN_FIRE } from './reactions.js';

const RADIATE_EVERY = 2;
const scratch = new Map();
/** 크기별로 다시 쓰는 임시 배열(매 틱 새로 만들지 않게). */
function buf(name, n, Type = Float32Array) {
  let a = scratch.get(name);
  if (!a || a.length < n) { a = new Type(n); scratch.set(name, a); }
  return a;
}

// ── 열전도 + 복사 ────────────────────────────────────────────────────
export function activeBox(world) {
  const { w, h, temp } = world;
  let y0 = h, y1 = -1, x0 = w, x1 = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0; x < w; x++) {
      const d = temp[row + x] - AMBIENT_TEMP;
      if (d > 0.5 || d < -0.5) {
        if (y < y0) y0 = y;
        y1 = y;
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
      }
    }
  }
  if (y1 < 0) return null;
  const m = RADIANT_RADIUS + 1;
  return { y0: Math.max(0, y0 - m), y1: Math.min(h, y1 + m + 1), x0: Math.max(0, x0 - m), x1: Math.min(w, x1 + m + 1) };
}

export function conduct(world, box, Tn) {
  const { w, g, temp } = world;
  const { y0, y1, x0, x1 } = box;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = y * w + x;
      const T = temp[i], K = COND[g[i]];
      let f = 0;
      if (y > y0) f += (temp[i - w] - T) * Math.min(K, COND[g[i - w]]);
      if (y < y1 - 1) f += (temp[i + w] - T) * Math.min(K, COND[g[i + w]]);
      if (x > x0) f += (temp[i - 1] - T) * Math.min(K, COND[g[i - 1]]);
      if (x < x1 - 1) f += (temp[i + 1] - T) * Math.min(K, COND[g[i + 1]]);
      Tn[i] = T + (f * HEAT_RATE) / CAP[g[i]];
    }
  }
}

const isEmitterMat = (v) => !isAir(v);

/** 공기(빈칸·기체)에 닿은 겉면인가. 복사는 겉면에서만 나가고 겉면에만 닿는다
 *  (흙·돌 속은 전도로만 데워진다: 땅속 대피소가 섬광과 불길을 견딘다). */
function isSurface(world, x, y) {
  const { w, h, g } = world;
  const i = y * w + x;
  return (x > 0 && isAir(g[i - 1])) || (x < w - 1 && isAir(g[i + 1]))
    || (y > 0 && isAir(g[i - w])) || (y < h - 1 && isAir(g[i + w]));
}

/** 뜨거운 고체·액체가 공기 틈 너머 주변을 데운다. 준 열만큼 복사원에서 뺀다.
 *  scale틱 몫을 한 번에 계산한다(RADIATE_EVERY틱마다 한 번). */
export function radiate(world, box, Tn, scale = 1) {
  const { w, g, temp } = world;
  let ey0 = box.y1, ey1 = -1, ex0 = box.x1, ex1 = -1;
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      const i = y * w + x;
      if (temp[i] > RADIANT_T0 && isEmitterMat(g[i]) && isSurface(world, x, y)) {
        if (y < ey0) ey0 = y;
        ey1 = y;
        if (x < ex0) ex0 = x;
        if (x > ex1) ex1 = x;
      }
    }
  }
  if (ey1 < 0) return;
  const R = RADIANT_RADIUS;
  const y0 = Math.max(box.y0, ey0 - R), y1 = Math.min(box.y1, ey1 + R + 1);
  const x0 = Math.max(box.x0, ex0 - R), x1 = Math.min(box.x1, ex1 + R + 1);
  const bw = x1 - x0, bh = y1 - y0, n = bw * bh;
  const exc = buf('exc', n), et = buf('et', n);
  const hs = buf('hs', n), hm = buf('hm', n), ws = buf('ws', n), em = buf('em', n);
  const rowHas = buf('rowHas', bh, Uint8Array);
  let excTot = 0;
  for (let y = 0; y < bh; y++) {
    rowHas[y] = 0;
    for (let x = 0; x < bw; x++) {
      const i = (y + y0) * w + x + x0, k = y * bw + x;
      const on = temp[i] > RADIANT_T0 && isEmitterMat(g[i]) && isSurface(world, x + x0, y + y0);
      exc[k] = on ? temp[i] - RADIANT_T0 : 0;
      et[k] = on ? temp[i] : 0;
      if (on) { excTot += exc[k]; rowHas[y] = 1; }
    }
  }
  // 거리 가중 흐림(가로 → 세로)과 반경 안 최고 온도(가로 → 세로)
  stairBlurRows(exc, hs, bw, bh, rowHas);
  stairBlurCols(hs, ws, bw, bh);
  maxRows(et, hm, bw, bh, rowHas);
  maxCols(hm, em, bw, bh);
  let given = 0;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const i = (y + y0) * w + x + x0, k = y * bw + x;
      const v = g[i];
      // 공기·기체는 복사를 거의 흡수하지 않고, 공기에 안 닿은 속은 복사를 못 받는다
      if (isAir(v) || ws[k] === 0 || !isSurface(world, x + x0, y + y0)) { ws[k] = 0; continue; }
      const C = CAP[v];
      let gain = Math.min(ws[k] * RADIANT_RATE * scale / C, RADIANT_MAX_GAIN * scale);
      gain = Math.min(gain, Math.max(em[k] - temp[i], 0));
      ws[k] = gain;
      given += gain * C;
    }
  }
  const share = given > 0 && excTot > 0 ? given / excTot : 0;
  for (let y = 0; y < bh; y++) {
    for (let x = 0; x < bw; x++) {
      const i = (y + y0) * w + x + x0, k = y * bw + x;
      if (share > 0 && exc[k] > 0) Tn[i] -= exc[k] * share / CAP[g[i]];
      Tn[i] += ws[k];
    }
  }
}

// ── 복사 계산 도우미 ──
// 거리 가중치 1/(1+d) (d=0..10)를 반경 0·1·3·10 상자 4개의 계단으로 근사한다.
// 1차원 가중치 합(5.04)은 원래와 같게 맞췄다. 상자 합은 누적합으로 한 칸에 몇 번씩만 더한다.
const STAIR_R = [1, 3, RADIANT_RADIUS];
const STAIR_H = [0.21, 0.156, 0.134]; // 반경 0(자기 자신)은 1 - 합 = 0.5

function stairBlurRows(src, dst, bw, bh, rowHas) {
  const P = buf('prefH', bw + 1, Float64Array);
  for (let y = 0; y < bh; y++) {
    const row = y * bw;
    if (!rowHas[y]) { dst.fill(0, row, row + bw); continue; }
    P[0] = 0;
    for (let x = 0; x < bw; x++) P[x + 1] = P[x] + src[row + x];
    for (let x = 0; x < bw; x++) {
      let s = src[row + x] * 0.5;
      for (let j = 0; j < 3; j++) {
        const r = STAIR_R[j];
        s += STAIR_H[j] * (P[Math.min(bw, x + r + 1)] - P[Math.max(0, x - r)]);
      }
      dst[row + x] = s;
    }
  }
}

function stairBlurCols(src, dst, bw, bh) {
  const P = buf('prefV', (bh + 1) * bw, Float64Array);
  P.fill(0, 0, bw);
  for (let y = 0; y < bh; y++) {
    const a = y * bw, b = a + bw;
    for (let x = 0; x < bw; x++) P[b + x] = P[a + x] + src[a + x];
  }
  for (let y = 0; y < bh; y++) {
    const row = y * bw;
    for (let x = 0; x < bw; x++) dst[row + x] = src[row + x] * 0.5;
    for (let j = 0; j < 3; j++) {
      const r = STAIR_R[j], hgt = STAIR_H[j];
      const hi = Math.min(bh, y + r + 1) * bw, lo = Math.max(0, y - r) * bw;
      for (let x = 0; x < bw; x++) dst[row + x] += hgt * (P[hi + x] - P[lo + x]);
    }
  }
}

// 반경 R(=10) 안 최댓값: 앞뒤로 R칸씩 0을 덧댄 뒤 구간을 1→2→4→8→16칸으로 두 배씩 넓히고,
// 21칸 구간 = 16칸 구간 두 개(겹침)의 최댓값. 값은 모두 0 이상이라 0 덧대기가 안전하다.
const R_MAX = RADIANT_RADIUS;

function maxRows(src, dst, bw, bh, rowHas) {
  const L = bw + 2 * R_MAX;
  const a = buf('mxA', L), b = buf('mxB', L);
  for (let y = 0; y < bh; y++) {
    const row = y * bw;
    if (!rowHas[y]) { dst.fill(0, row, row + bw); continue; }
    a.fill(0, 0, L);
    for (let x = 0; x < bw; x++) a[x + R_MAX] = src[row + x];
    let cur = a, nxt = b;
    for (let k = 1; k <= 8; k *= 2) {
      for (let t = 0; t < L; t++) {
        const u = t + k < L ? cur[t + k] : 0;
        nxt[t] = cur[t] > u ? cur[t] : u;
      }
      const tmp = cur; cur = nxt; nxt = tmp;
    }
    for (let x = 0; x < bw; x++) {
      const p = cur[x], q = cur[x + 5];
      dst[row + x] = p > q ? p : q;
    }
  }
}

function maxCols(src, dst, bw, bh) {
  const H = bh + 2 * R_MAX, n = H * bw;
  const a = buf('myA', n), b = buf('myB', n);
  a.fill(0, 0, n);
  a.set(src.subarray(0, bh * bw), R_MAX * bw);
  let cur = a, nxt = b;
  for (let k = 1; k <= 8; k *= 2) {
    const off = k * bw;
    for (let t = 0; t < n; t++) {
      const u = t + off < n ? cur[t + off] : 0;
      nxt[t] = cur[t] > u ? cur[t] : u;
    }
    const tmp = cur; cur = nxt; nxt = tmp;
  }
  const off5 = 5 * bw;
  for (let k = 0, e = bh * bw; k < e; k++) {
    const p = cur[k], q = cur[k + off5];
    dst[k] = p > q ? p : q;
  }
}

export function diffuseTemp(world) {
  const box = activeBox(world);
  // 상자 밖은 실온(±0.5)이므로 최고·최저 온도는 상자 안에서만 구하면 된다
  world.tmax = AMBIENT_TEMP + 0.5;
  world.tmin = AMBIENT_TEMP - 0.5;
  if (!box) return;
  const { w, g, temp } = world;
  const Tn = buf('Tn', temp.length);
  conduct(world, box, Tn);
  // 복사는 넓은 영역을 흐리는 무거운 계산이라 두 틱에 한 번, 두 틱 몫을 준다(열 총량은 같음)
  if (world.heatTick++ % RADIATE_EVERY === 0) radiate(world, box, Tn, RADIATE_EVERY);
  for (let y = box.y0; y < box.y1; y++) {
    for (let x = box.x0; x < box.x1; x++) {
      const i = y * w + x;
      let t = Tn[i];
      // 용암은 스스로 식지 않는다(물·얼음·찬 물체 같은 외부 냉각원으로만)
      if (g[i] !== LAVA) t += (AMBIENT_TEMP - t) * (AMBIENT_LOSS / CAP[g[i]]);
      t = t < TEMP_MIN ? TEMP_MIN : t > TEMP_MAX ? TEMP_MAX : t;
      temp[i] = t;
      if (t > world.tmax) world.tmax = t;
      if (t < world.tmin) world.tmin = t;
    }
  }
}

// ── 상변화 ────────────────────────────────────────────────────────────
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

const DICE_PUSH_REACH = 60;
/** i 위로 드라이아이스·이산화탄소 칸들을 지나 처음 나오는 빈칸(없으면 -1): 새 기체가 기체층을 밀어 올린다. */
function emptyAbove(world, i) {
  const { w, g } = world;
  for (let k = 1, j = i - w; k <= DICE_PUSH_REACH && j >= 0; k++, j -= w) {
    if (g[j] === EMPTY) return j;
    if (g[j] !== CO2 && g[j] !== DICE) return -1;
  }
  return -1;
}

function touches(world, i, pred) {
  const { w, h, g } = world;
  const x = i % w, y = (i / w) | 0;
  return (y > 0 && pred(g[i - w])) || (y < h - 1 && pred(g[i + w]))
    || (x > 0 && pred(g[i - 1])) || (x < w - 1 && pred(g[i + 1]));
}

const isCrustSeed = (v) => v === STONE || v === GLAS || isAir(v);
const isWetter = (v) => v === WATER || v === ICE;
const isOxic = (v) => v === EMPTY || v === OXYGEN;

function onBorder(world, i) {
  const { w, h } = world;
  const x = i % w, y = (i / w) | 0;
  return x === 0 || y === 0 || x === w - 1 || y === h - 1;
}

const HAS_TRANSITION = new Uint8Array(256);
for (const v of [WATER, STEAM, ICE, LAVA, STONE, SALT, SAND, GLAS, METL, WIRE, WOOD, PLNT, OIL, COAL,
  SNOW, LN2, MOLT, NA, SEED, KAL, PHOS, PAPR, WAX, LWAX, RUBR, ETOH, SULF, MAGN, MOSS,
  MUD, SOIL, DIAM, DICE, GOLD, LEAD, ALUM, CO2, NITR, HG,
  SUGR, LITH, SPNG, TUNG, SILV, LOX, OXYGEN, RUST, ACID, ZINC, TITN, FEPW,
  NICK, TIN, PLAT, BISM, QRTZ, CERA, ACTC, GLYC, ACTN, CORK, BAMB, MUSH, STYR]) HAS_TRANSITION[v] = 1;

const HG_BOIL = 357;        // 수은 끓는점: 아말감을 달구면 수은만 날아가고 금이 남는다
const CHAR_TEMP = 400;      // 공기 없이 달군 나무는 숯이 된다
const RUBBER_PYRO = 300;    // 공기 없이 달군 고무는 기름으로 분해된다(열분해)
const ETOH_BOIL = 78;

// 녹은 금속의 종류(life 번호) → [굳으면 될 원소, 어는점]
const MOLT_KINDS = [[METL, IRON_FREEZE], [WIRE, COPPER_FREEZE], [GOLD, 1050], [LEAD, 320], [ALUM, 650],
  [SILV, 950], [TUNG, 3400], [RUST, 1500], [TITN, 1650], [ZINC, 415],
  [NICK, 1440], [TIN, 228], [PLAT, 1750], [BISM, 266]];
// 12/27 다섯째 금속의 녹는점과 녹은 금속 life 번호
const MELT_OF = new Map([[NICK, [1455, 10]], [TIN, [232, 11]], [PLAT, [1768, 12]], [BISM, [271, 13]]]);
const QUARTZ_MELT = 1713;        // 석영(이산화규소)이 녹아 굳으면 석영 유리(녹는점이 보통 유리보다 높다)
export const FUSED_QUARTZ = 1;   // 유리 life 1 = 석영 유리
const FUSED_QUARTZ_FLOW = 2000;  // 석영 유리는 뚜렷한 녹는점 없이 무르다가 약 2000°C 넘어야 흐른다
const CERAMIC_MELT = 2072;       // 알루미나 세라믹
const MOLT_GOLD = 2, MOLT_LEAD = 3, MOLT_ALUM = 4, MOLT_SILV = 5, MOLT_TUNG = 6, MOLT_RUST = 7, MOLT_TITN = 8, MOLT_ZINC = 9;
const RUST_MELT = 1565;          // 산화철 녹는점
const ACID_BOIL = 110;           // 묽은 염산은 약 110°C에서 통째로 끓어 날아간다(공비 혼합물)
const GOLD_MELT = 1064, LEAD_MELT = 327, ALUM_MELT = 660, SILV_MELT = 962, TUNG_MELT = 3422;
const TITN_MELT = 1668, ZINC_MELT = 420;
const LOX_BOIL = -183;          // 액체산소 끓는점(액체질소보다 13°C 높아 액체질소로 식히면 공기 속 산소가 맺힌다)
const WAX_MELT = 60, WAX_FREEZE = 55;
const DICE_SUBLIME = -78.5;       // 드라이아이스 승화점
const DICE_SUBLIME_RANGE = 10;    // 승화점보다 이만큼 데워지면 반드시 승화
const DICE_SHRINK = 0.2;          // 한 번 승화할 때 덩어리가 한 칸 줄어드는 확률(기체 부피 약 5배)
const DICE_GAS_TEMP = -60;
const MUD_DRY = 100, CLAY_FIRE = 1000; // 진흙이 마르는 온도, 흙이 벽돌로 구워지는 온도
const DIAMOND_BURN = 900;
// 불이 붙을 때 불꽃의 수명과 온도(없으면 100, 그대로)
const FIRE_OF = new Map([[PAPR, [40, null]], [MAGN, [70, 3000]], [ETOH, [50, null]], [RUBR, [160, null]]]);

const MOLT_IRON = 0;   // 녹은 금속의 life: 0 = 철(금속), 1 = 구리(전선)
const MOLT_COPPER = 1;
const MOLT_FREEZE_PROB = 0.3;

/** 한 칸의 상변화. 용암 응고는 모아 두었다가 한꺼번에(크러스트가 한 틱에 한 겹씩). */
function transitionOne(world, i, canIgnite, crust) {
  const { g, life, temp } = world;
  const t = temp[i];
  switch (g[i]) {
    case WATER:
      if (t >= 100) {
        if (Math.random() < clamp01((t - 100) / 200)) { g[i] = STEAM; life[i] = 200; temp[i] = 100; }
      } else if (t < 0) {
        const freezePt = -(life[i] / 255) * 21; // 소금물은 어는점이 내려감
        const p = clamp01((freezePt - t) / 10);
        if (Math.random() < p * p) { g[i] = ICE; life[i] = 0; temp[i] = Math.max(t, -1); }
      }
      return;
    case STEAM:
      if (t < 80) {
        const p = clamp01((80 - t) / 50);
        if (Math.random() < p * p) { g[i] = WATER; life[i] = 0; temp[i] = Math.min(t, 79); }
      }
      return;
    case ICE:
      if (t > 0) {
        const p = clamp01(t / 10);
        if (Math.random() < p * p) { g[i] = WATER; life[i] = 0; temp[i] = Math.min(t, 1); }
      }
      return;
    case LAVA:
      if (t <= 700 && (onBorder(world, i) || touches(world, i, isCrustSeed))
        && Math.random() < LAVA_SOLIDIFY_PROB) crust.push(i);
      return;
    case STONE:
      if (t >= STONE_MELT_TEMP && Math.random() < STONE_MELT_PROB) { g[i] = LAVA; life[i] = 0; }
      return;
    case SALT:
      if (t >= 801) { g[i] = EMPTY; life[i] = 0; } // 녹아 사라짐
      return;
    case SAND:
      if (t >= 1500) { g[i] = LAVA; life[i] = 0; } else if (t >= 900) { g[i] = GLAS; life[i] = 0; }
      return;
    case GLAS:
      if (t >= (life[i] === FUSED_QUARTZ ? FUSED_QUARTZ_FLOW : 1500)) { g[i] = LAVA; life[i] = 0; }
      return;
    case QRTZ: if (t >= QUARTZ_MELT && Math.random() < 0.05) { g[i] = GLAS; life[i] = FUSED_QUARTZ; } return;
    case CERA: if (t >= CERAMIC_MELT && Math.random() < 0.05) { g[i] = LAVA; life[i] = 0; } return;
    case NICK: case TIN: case PLAT: case BISM: {
      const [melt, kind] = MELT_OF.get(g[i]);
      if (t >= melt) { g[i] = MOLT; life[i] = kind; }
      return;
    }
    case METL: // 철은 1538°C에서 녹아 쇳물이 된다
      if (t >= IRON_MELT) { g[i] = MOLT; life[i] = MOLT_IRON; }
      return;
    case WIRE: // 구리는 1085°C
      if (t >= COPPER_MELT_TEMP) { g[i] = MOLT; life[i] = MOLT_COPPER; }
      return;
    case MOLT: {
      const [solid, freeze] = MOLT_KINDS[life[i]] ?? MOLT_KINDS[MOLT_IRON];
      if (t < freeze && Math.random() < MOLT_FREEZE_PROB) { g[i] = solid; life[i] = solid === BISM ? BISM_CRYSTAL : 0; }
      return;
    }
    case SNOW:
      if (t > 0) {
        const p = clamp01(t / 5);
        if (Math.random() < p * p) { g[i] = WATER; life[i] = 0; temp[i] = Math.min(t, 1); }
      }
      return;
    case LN2: { // 끓는점 -196°C: 조금만 데워져도 질소 기체로 끓어오른다
      const p = clamp01((t - LN2_BOIL) / 80); // 증발열만큼 열을 받아야 끓는다
      if (Math.random() < p) { g[i] = NITR; life[i] = 0; temp[i] = -150; }
      else temp[i] = LN2_BOIL; // 끓는 동안 온도가 끓는점에 묶인다
      return;
    }
    case GOLD: if (t >= GOLD_MELT) { g[i] = MOLT; life[i] = MOLT_GOLD; } return;
    case LEAD: if (t >= LEAD_MELT) { g[i] = MOLT; life[i] = MOLT_LEAD; } return;
    case ALUM: if (t >= ALUM_MELT) { g[i] = MOLT; life[i] = MOLT_ALUM; } return;
    case SILV: if (t >= SILV_MELT) { g[i] = MOLT; life[i] = MOLT_SILV; } return;
    case TUNG: if (t >= TUNG_MELT) { g[i] = MOLT; life[i] = MOLT_TUNG; } return;
    case RUST: if (t >= RUST_MELT) { g[i] = MOLT; life[i] = MOLT_RUST; } return;
    case TITN: if (t >= TITN_MELT) { g[i] = MOLT; life[i] = MOLT_TITN; } return;
    case ZINC: if (t >= ZINC_MELT) { g[i] = MOLT; life[i] = MOLT_ZINC; } return;
    case FEPW: if (t >= IRON_MELT) { g[i] = MOLT; life[i] = MOLT_IRON; } return;
    case ACID:
      if (t >= ACID_BOIL && Math.random() < 0.05) { if (Math.random() < 0.8) { g[i] = STEAM; life[i] = 200; } else { g[i] = SMOKE; life[i] = 60; } }
      return;
    case LOX: { // 끓는점 -183°C: 액체질소처럼 끓는 동안 온도가 묶인다
      const p = clamp01((t - LOX_BOIL) / 80);
      if (Math.random() < p) { g[i] = OXYGEN; life[i] = 0; temp[i] = -150; } else temp[i] = LOX_BOIL;
      return;
    }
    case OXYGEN: // -183°C보다 차가우면 액체산소로 맺힌다
      if (t < LOX_BOIL - 1 && Math.random() < 0.2) { g[i] = LOX; life[i] = 0; }
      return;
    case DICE: { // 드라이아이스는 녹지 않고 바로 이산화탄소 기체가 된다
      const p = clamp01((t - DICE_SUBLIME) / DICE_SUBLIME_RANGE);
      temp[i] = DICE_SUBLIME;
      if (Math.random() >= p) return;
      // 고체가 기체가 되며 부피가 크게 늘어난다: 빈 옆 칸으로 이산화탄소를 뿜고 덩어리는 천천히 준다
      const j = emptyAbove(world, i);
      if (j < 0) return; // 위로 기체가 빠져나갈 길이 있어야 승화한다
      world.set(j, CO2, 0, DICE_GAS_TEMP);
      if (Math.random() < DICE_SHRINK) { g[i] = CO2; life[i] = 0; temp[i] = DICE_GAS_TEMP; }
      return;
    }
    case MUD: if (t >= MUD_DRY && Math.random() < 0.05) { g[i] = SOIL; life[i] = 0; } return;
    case SOIL: if (t >= CLAY_FIRE && Math.random() < 0.05) { g[i] = BRCK; life[i] = 0; } return;
    case DIAM: // 다이아몬드도 탄소라 아주 뜨거우면 공기 속에서 타서 이산화탄소가 된다
      if (t >= DIAMOND_BURN && Math.random() < 0.02 && touches(world, i, isOxic)) { g[i] = CO2; life[i] = 0; }
      return;
    case CO2: // 승화의 반대: -78.5°C보다 차가우면 드라이아이스로 맺힌다
      if (t < DICE_SUBLIME - 2 && Math.random() < 0.2) { g[i] = DICE; life[i] = 0; }
      return;
    case NITR: // -196°C보다 차가우면 액체질소로 맺힌다
      if (t < LN2_BOIL - 1 && Math.random() < 0.2) { g[i] = LN2; life[i] = 0; }
      return;
    case HG:
      if (t >= HG_BOIL && Math.random() < 0.05) {
        if (life[i] === AMALGAM) { g[i] = GOLD; life[i] = 0; } else { g[i] = SMOKE; life[i] = 120; }
      }
      return;
    case WOOD:
      if (t >= CHAR_TEMP && Math.random() < 0.01 && !touches(world, i, isOxic)) { g[i] = COAL; life[i] = 0; return; }
      break;
    case RUBR:
      if (t >= RUBBER_PYRO && Math.random() < 0.02 && !touches(world, i, isOxic)) { g[i] = OIL; life[i] = 0; return; }
      break;
    case ETOH: // 78°C에서 끓어 날아간다
      if (t >= ETOH_BOIL && Math.random() < 0.05) { g[i] = EMPTY; life[i] = 0; return; }
      break;
    case WAX: if (t >= WAX_MELT && Math.random() < 0.3) { g[i] = LWAX; life[i] = 0; return; } break;
    case LWAX: if (t < WAX_FREEZE && Math.random() < 0.1) { g[i] = WAX; life[i] = 0; return; } break;
    default:
  }
  igniteIfHot(world, i, t, canIgnite);
}

/** 자연발화: 발화점을 넘으면 불꽃 없이도 탄다. 공기가 닿아야 하고, 젖은 것은 안 탐
 *  (나트륨·칼륨은 물과 반응한 열로 물 위에서도 불붙는다). */
function igniteIfHot(world, i, t, canIgnite) {
  const { g, life, temp } = world;
  const v = g[i];
  if (!canIgnite || IGNITE[v] === 0 || t < IGNITE[v] || !touches(world, i, isOxic)) return;
  if (v !== NA && v !== KAL && touches(world, i, isWetter)) return;
  const [fl, ft] = FIRE_OF.get(v) ?? [100, null];
  g[i] = FIRE; life[i] = fl;
  if (CLEAN_FUELS.has(v)) world.fireFueled[i] = CLEAN_FIRE;
  if (ft !== null) temp[i] = Math.max(t, ft);
}

export function phaseTransitions(world) {
  const { g, temp } = world;
  const n = g.length;
  const { tmax, tmin } = world; // diffuseTemp가 구해 둠
  const c = world.counts;
  if (tmax <= 80 && tmin >= 0.5 && c[ICE] === 0 && c[LAVA] === 0 && c[STEAM] === 0
    && c[SNOW] === 0 && c[LN2] + c[LOX] === 0 && c[MOLT] === 0 && c[PHOS] === 0 && c[WAX] + c[LWAX] === 0
    && c[DICE] === 0 && c[HEAT] + c[COOL] === 0) return;
  const crust = [];
  // 백린(30°C)·칼륨은 상온 가까이에서도 불붙는다
  const canIgnite = tmax >= 210 || c[PHOS] > 0 || c[KAL] > 0;
  // 빈 행에는 바뀔 것이 없다(틱 중에 새로 채워진 아래 행 몇 줄까지 넉넉히 본다)
  const i0 = Math.max(0, world.rowMin - 2) * world.w;
  const i1 = Math.min(n, (world.rowMax + 8) * world.w);
  for (let i = i0; i < i1; i++) if (HAS_TRANSITION[g[i]]) transitionOne(world, i, canIgnite, crust);
  for (const i of crust) { g[i] = STONE; world.life[i] = 0; }
  // 불은 연소열로 800°C 이상 유지, 얼음은 냉원으로 남아 옆 물을 천천히 얼린다
  for (let i = i0; i < i1; i++) {
    const v = g[i];
    if (v === FIRE) { if (temp[i] < 800) temp[i] = 800; }
    else if (v === ICE) { if (temp[i] > ICE_COLD) temp[i] = ICE_COLD; }
    else if (v === HEAT) temp[i] = HEATER_TEMP;   // 히터·냉각기는 늘 같은 온도를 낸다
    else if (v === COOL) temp[i] = COOLER_TEMP;
  }
  if (c[ICE] === 0) return;
  for (let i = i0; i < i1; i++) {
    if (g[i] === WATER && touches(world, i, (v) => v === ICE)) temp[i] = Math.max(temp[i] - 2, ICE_COLD);
  }
}

// ── 압력 ──────────────────────────────────────────────────────────────
export function diffusePressure(world) {
  if (!world.hasPressure) return;
  const { w, h } = world;
  const P = world.pressure, Pn = world.pressureNext;
  let any = false;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let s = 0, c = 0;
      if (y > 0) { s += P[i - w]; c++; }
      if (y < h - 1) { s += P[i + w]; c++; }
      if (x > 0) { s += P[i - 1]; c++; }
      if (x < w - 1) { s += P[i + 1]; c++; }
      let v = (P[i] * (1 - PRESSURE_DIFFUSION) + (s / c) * PRESSURE_DIFFUSION) * PRESSURE_DECAY;
      if (v < 0.1 && v > -0.1) v = 0; else any = true;
      Pn[i] = v;
    }
  }
  world.pressure = Pn;
  world.pressureNext = P;
  world.hasPressure = any;
}

// ── 염분 ──────────────────────────────────────────────────────────────
/** 짠물은 무거워 아래로 가라앉고(대류), 남은 농도차는 천천히 퍼진다(성층화). */
export function diffuseSalinity(world) {
  const { w, h, g, life } = world;
  if (world.counts[WATER] === 0) return;
  let r0 = h, r1 = -1;
  const lo = Math.max(0, world.rowMin - 2) * w, hi = Math.min(h, world.rowMax + 8) * w;
  for (let i = lo; i < hi; i++) {
    if (g[i] === WATER && life[i] > 0) {
      const y = (i / w) | 0;
      if (y < r0) r0 = y;
      r1 = y;
    }
  }
  if (r1 < 0) return;
  r0 = Math.max(0, r0 - 1);
  r1 = Math.min(h, r1 + 2);
  const n = (r1 - r0) * w;
  const sal = buf('sal', n, Int32Array), d = buf('salD', n, Int32Array);
  const base = r0 * w;
  for (let k = 0; k < n; k++) sal[k] = g[base + k] === WATER ? life[base + k] : 0;
  const isW = (k) => g[base + k] === WATER;
  // ① 대류: 위가 더 짤 때만 차이의 절반을 아래로(소수부는 확률로 올림)
  d.fill(0, 0, n);
  for (let k = 0; k + w < n; k++) {
    if (!isW(k) || !isW(k + w)) continue;
    const cf = (sal[k] - sal[k + w]) * SALT_CONVECT;
    if (cf <= 0) continue;
    let conv = Math.floor(cf);
    if (Math.random() < cf - conv) conv++;
    d[k] -= conv; d[k + w] += conv;
  }
  for (let k = 0; k < n; k++) sal[k] = Math.min(255, Math.max(0, sal[k] + d[k]));
  // ② 확산: 위아래·좌우 물끼리 농도차를 정수로 나눔(소금 총량 보존)
  d.fill(0, 0, n);
  for (let k = 0; k < n; k++) {
    if (!isW(k)) continue;
    if (k + w < n && isW(k + w)) {
      const f = Math.trunc((sal[k] - sal[k + w]) * SALT_DIFFUSE);
      d[k] -= f; d[k + w] += f;
    }
    if ((k % w) < w - 1 && isW(k + 1)) {
      const f = Math.trunc((sal[k] - sal[k + 1]) * SALT_DIFFUSE);
      d[k] -= f; d[k + 1] += f;
    }
  }
  for (let k = 0; k < n; k++) {
    if (isW(k)) life[base + k] = Math.min(255, Math.max(0, sal[k] + d[k]));
  }
}
