// 전기: 배터리 → 도체(구리선·금속·소금물)로 한 방향 스파크, 금속 저항열, 배터리 방전.
import {
  EMPTY, WATER, WIRE, SPRK, BATT, METL, OIL, FIRE, HYDR, LEAD, CL2, ETOH, PAPR, TUNG, NEON, HELI, ARGN, XE, IS_CONDUCTOR,
  SALT_CONDUCT_MIN, SALT_CONDUCT_FULL, SALT_JOULE_HEAT, RESIST_HEAT_MAX, TEMP_MAX,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';
import { NEON_GLOW } from './compounds.js';

const SPARK_LIFE = 4;
const CONDUCTOR_COOLDOWN = 8;
const WATER_COOLDOWN = 26; // 물은 덩어리라 짧으면 웅덩이 전체가 스파크로 뒤덮인다
const OIL_SPARK_IGNITE = 0.05;
const TUNG_HEAT = 700;      // 텅스텐은 저항이 커서 전류가 지나가면 하얗게 달아오른다(필라멘트)
const TUNG_GLOW_MAX = 2700;

/** 그 칸이 지금 전기를 받을 수 있는 도체인가. 담수는 절연체, 소금물은 농도에 비례. */
function conducts(world, j) {
  const v = world.g[j];
  if (IS_CONDUCTOR[v]) return world.life[j] === 0;
  if (v !== WATER) return false;
  const sal = world.life[j];
  if (sal < SALT_CONDUCT_MIN || world.sparkWcool[j] > 0) return false;
  if (sal >= SALT_CONDUCT_FULL) return true;
  return Math.random() < (sal - SALT_CONDUCT_MIN) / (SALT_CONDUCT_FULL - SALT_CONDUCT_MIN);
}

/** 그 칸을 스파크로. 소금물이면 염분을 보관했다가 돌려준다. */
function energize(world, j) {
  const v = world.g[j];
  world.sparkOrigin[j] = v;
  if (v === WATER) world.sparkSalt[j] = world.life[j];
  world.g[j] = SPRK;
  world.life[j] = SPARK_LIFE;
}

const ELECTROLYSIS_PROB = 0.015;

function coolDown(world) {
  const { g, life, sparkWcool } = world;
  for (let i = 0; i < g.length; i++) {
    const v = g[i];
    if (IS_CONDUCTOR[v] && life[i] > 0) life[i]--;
    if (sparkWcool[i] > 0) sparkWcool[i]--;
  }
}

function sparkOne(world, i) {
  const { w, g, life, temp } = world;
  let propagated = false;
  eachNeighbor4(world, i % w, (i / w) | 0, (j) => {
    const nv = g[j];
    // 금속은 저항열로 달궈지되 평형 온도까지만(외부 열원이 더 뜨겁게 하는 건 허용)
    if ((nv === METL || nv === LEAD) && temp[j] < RESIST_HEAT_MAX) temp[j] = Math.min(RESIST_HEAT_MAX, temp[j] + 45);
    // 전기 불꽃이 기름 증기에 불을 붙인다
    if ((nv === OIL || nv === ETOH || nv === PAPR) && Math.random() < OIL_SPARK_IGNITE) world.set(j, FIRE, 80);
    if (nv === NEON || nv === HELI || nv === ARGN || nv === XE) life[j] = NEON_GLOW; // 전기가 닿은 네온·헬륨·아르곤은 빛난다(방전관)
    if (!propagated && conducts(world, j)) { energize(world, j); propagated = true; }
    return false;
  });
  if (life[i] > 0) life[i]--;
  if (life[i] !== 0) return;
  const origin = world.sparkOrigin[i];
  world.sparkOrigin[i] = 0;
  if (origin === WATER) {
    g[i] = WATER;
    life[i] = world.sparkSalt[i];
    world.sparkSalt[i] = 0;
    world.sparkWcool[i] = WATER_COOLDOWN;
    temp[i] = Math.min(TEMP_MAX, temp[i] + SALT_JOULE_HEAT); // 소금물 줄열
    // 전기분해: 전류가 지나간 소금물에서 가끔 수소와 염소 거품이 생긴다(2NaCl + 2H₂O → H₂ + Cl₂ + 2NaOH)
    if (Math.random() < ELECTROLYSIS_PROB) world.set(i, Math.random() < 0.6 ? HYDR : CL2, 0, temp[i]);
  } else {
    g[i] = IS_CONDUCTOR[origin] ? origin : EMPTY; // 빈칸에 칠한 전기는 사라진다
    life[i] = g[i] === EMPTY ? 0 : CONDUCTOR_COOLDOWN;
    if (origin === TUNG && temp[i] < TUNG_GLOW_MAX) temp[i] = Math.min(TUNG_GLOW_MAX, temp[i] + TUNG_HEAT);
  }
}

/** 회로에 연결된 배터리 덩어리 전체가 함께 닳는다(8방향 연결). */
function drainBatteries(world) {
  const { w, h, g, life } = world;
  const isEnergized = (j) => g[j] === SPRK || (IS_CONDUCTOR[g[j]] === 1 && life[j] > 0);
  const seen = new Uint8Array(g.length);
  const queue = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== BATT) continue;
    const x = i % w, y = (i / w) | 0;
    let live = false;
    for (let dy = -1; dy <= 1 && !live; dy++) {
      for (let dx = -1; dx <= 1 && !live; dx++) {
        const nx = x + dx, ny = y + dy;
        if ((dx || dy) && nx >= 0 && nx < w && ny >= 0 && ny < h && isEnergized(ny * w + nx)) live = true;
      }
    }
    if (live) { seen[i] = 1; queue.push(i); }
  }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % w, y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy;
        if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
        const j = ny * w + nx;
        if (!seen[j] && g[j] === BATT) { seen[j] = 1; queue.push(j); }
      }
    }
  }
  for (const i of queue) if (life[i] > 0) life[i]--;
}

export function electricityPhase(world) {
  const { w, g, life } = world;
  const c = world.counts;
  if (c[BATT] === 0 && c[SPRK] === 0) return; // 배터리도 불꽃도 없으면 식힐 것만 남지만 쉬는 틱은 짧다
  coolDown(world);
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== BATT || life[i] === 0) continue; // 방전된 배터리는 전기를 못 냄
    eachNeighbor4(world, i % w, (i / w) | 0, (j) => {
      if (!conducts(world, j)) return false;
      energize(world, j);
      return true;
    });
  }
  const sparks = [];
  for (let i = 0; i < g.length; i++) if (g[i] === SPRK) sparks.push(i);
  for (const i of sparks) if (g[i] === SPRK) sparkOne(world, i);
  if (c[BATT] > 0) drainBatteries(world);
}
