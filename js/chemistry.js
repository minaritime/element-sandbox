// 새 원소의 화학 반응: 나트륨, 시멘트, 씨앗, 녹, 테르밋.
import {
  EMPTY, WATER, STONE, FIRE, LAVA, SPRK, METL, WIRE, HYDR, PLNT,
  NA, KAL, CEMT, SEED, RUST, THRM, MOLT, IS_GAS, IS_LIQUID, TEMP_MAX, ICE, SNOW, ETOH, MUD, LITH, CESM,
  NAOH_SALT, THERMITE_IGNITE, THERMITE_BURN_TEMP,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';

const NA_WATER_PROB = 0.3;      // 나트륨이 물에 닿을 때마다 반응할 확률
const NA_HEAT = 120;            // 반응열(나트륨 발화점 125°C를 금방 넘는다)
const NA_USED_PROB = 0.2;       // 반응한 나트륨이 수산화나트륨 용액이 될 확률
const ALKALI_ETOH_PROB = 0.01;  // 에탄올 속 나트륨·칼륨이 녹으며 수소를 내는 확률
const CEMENT_SET_PROB = 0.02;   // 시멘트가 물과 굳는 속도
const SEED_SPROUT_PROB = 0.01;
const SEED_MIN_TEMP = 5;
const RUST_PROB = 0.0004;       // 금속이 물에 닿아 녹스는 속도
const RUST_SALT_BOOST = 6;      // 소금물에서는 더 빨리 녹슨다
const RUST_SALTY = 40;
const THERMITE_FIRE_PROB = 0.03; // 그냥 불꽃으로는 잘 안 붙는다(마그네슘 띠 같은 고온이 필요)
const THERMITE_SPREAD_PROB = 0.12; // 타는 면이 번지는 속도(한 무더기가 몇 초에 걸쳐 탄다)
const NA_POP_PROB = 0.04;       // 반응 중 수소가 터지며 튀는 확률

const ACTIVE = new Uint8Array(256);
for (const v of [NA, KAL, LITH, CESM, CEMT, SEED, METL, THRM, MOLT]) ACTIVE[v] = 1;

// 알칼리 금속과 물: [반응 확률, 반응열, 튀며 터질 확률]. 칼륨이 나트륨보다 훨씬 격렬하다.
const NA_SPEC = [NA_WATER_PROB, NA_HEAT, NA_POP_PROB];
const KAL_SPEC = [0.55, 200, 0.10];
const LITH_SPEC = [0.06, 30, 0];  // 리튬은 물 위에서 조용히 거품만 내며 녹는다
const CESM_SPEC = [0.9, 320, 0.35]; // 세슘은 물에 닿자마자 터진다(얼음과도)

const ALKALI_SPECS = new Map([[NA, NA_SPEC], [KAL, KAL_SPEC], [LITH, LITH_SPEC], [CESM, CESM_SPEC]]);

const MELT_ON_CONTACT_T = 1650; // 이보다 뜨거운 쇳물은 닿은 금속을 녹여 뚫는다
const MELT_ON_CONTACT_RATE = 0.5;
const MELT_HEAT_COST = 150;      // 녹이는 데 쓴 열(융해열)

/** 나트륨·칼륨 + 물 → 수산화물 + 수소 + 열. 2Na + 2H₂O → 2NaOH + H₂ */
function alkali(world, i, x, y, [prob, heat, pop]) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    // 에탄올과는 조용히 수소 거품만 낸다(2Na + 2C₂H₅OH → 2C₂H₅ONa + H₂)
    if (v === ETOH) {
      if (Math.random() < ALKALI_ETOH_PROB) { world.set(i, HYDR, 0, temp[i]); return true; }
      return false;
    }
    // 얼음·눈과도 반응한다(물보다 느리게)
    const p = v === WATER ? prob : v === ICE || v === SNOW ? prob * 0.3 : 0;
    if (Math.random() >= p) return false;
    world.set(j, HYDR, 0, 300 + Math.random() * 400);
    temp[i] = Math.min(TEMP_MAX, temp[i] + heat);
    if (Math.random() < pop) { world.explode(y, x, 2); return true; }
    if (Math.random() < NA_USED_PROB) world.set(i, WATER, NAOH_SALT, temp[i]);
    return true;
  });
}

/** 시멘트 + 물 → 굳어서 돌(콘크리트). 물은 반응에 쓰인다. */
function cement(world, i, x, y) {
  const { g } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || Math.random() >= CEMENT_SET_PROB) return false;
    world.set(i, STONE, 0, world.temp[i]);
    if (Math.random() < 0.5) world.set(j, EMPTY, 0, world.temp[j]);
    return true;
  });
}

/** 씨앗: 무언가 위에 놓여 있고 2칸 안에 물이 있으며 따뜻하면 싹튼다. */
function seed(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (temp[i] < SEED_MIN_TEMP || Math.random() >= SEED_SPROUT_PROB) return;
  if (y + 1 >= h) return;
  const below = g[i + w];
  if (below === EMPTY || IS_GAS[below] || (IS_LIQUID[below] && below !== MUD)) return; // 진흙은 무른 땅
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const v = g[ny * w + nx];
      if (v === WATER || v === MUD) { world.set(i, PLNT, 120, temp[i]); return; }
    }
  }
}

/** 철 + 물(+산소) → 녹. 소금물은 녹을 재촉한다. */
function rust(world, i, x, y) {
  const { g, life } = world;
  if (life[i] !== 0) return; // 전기가 흐르는 중
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER) return false;
    const p = RUST_PROB * (life[j] >= RUST_SALTY ? RUST_SALT_BOOST : 1);
    if (Math.random() < p) { world.set(i, RUST, 0, world.temp[i]); return true; }
    return false;
  });
}

/** 과열된 쇳물: 닿은 철판·구리선을 녹여 합친다(같은 금속 액체는 열을 빨리 넘긴다). */
function moltenMetal(world, i, x, y) {
  const { g, temp } = world;
  const t = temp[i];
  if (t <= MELT_ON_CONTACT_T) return;
  const p = Math.min(1, (t - MELT_ON_CONTACT_T) / 1000) * MELT_ON_CONTACT_RATE;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v !== METL && v !== WIRE) || Math.random() >= p) return false;
    // 녹은 칸은 쇳물의 열을 나눠 받아 다음 겹을 이어서 녹인다
    temp[i] -= MELT_HEAT_COST;
    world.set(j, MOLT, v === WIRE ? 1 : 0, temp[i]);
    return true;
  });
}

/** 테르밋: 산화철 + 알루미늄 → 쇳물 2500°C. 강한 열원으로만 불붙는다. */
function thermite(world, i, x, y) {
  const { w, g, temp } = world;
  let lit = temp[i] >= THERMITE_IGNITE;
  if (!lit) {
    lit = eachNeighbor4(world, x, y, (j) => {
      const v = g[j];
      if (v === LAVA || v === SPRK) return true;
      if (v === MOLT) return Math.random() < THERMITE_SPREAD_PROB;
      return v === FIRE && Math.random() < THERMITE_FIRE_PROB;
    });
  }
  if (!lit) return;
  world.set(i, MOLT, 0, THERMITE_BURN_TEMP);
  if (y > 0 && g[i - w] === EMPTY && Math.random() < 0.5) world.set(i - w, FIRE, 20, 1800); // 불꽃이 튄다
}

export function chemistryPhase(world) {
  const c = world.counts;
  if (c[NA] + c[KAL] + c[LITH] + c[CESM] + c[CEMT] + c[SEED] + c[THRM] + c[MOLT] === 0 && (c[METL] === 0 || c[WATER] === 0)) return;
  const { w, g } = world;
  const doRust = c[METL] > 0 && c[WATER] > 0;
  const i0 = Math.max(0, world.rowMin) * w;
  const i1 = Math.min(g.length, (world.rowMax + 1) * w);
  // 반응 결과가 같은 틱에 다시 반응하지 않도록 먼저 모은다
  const cells = [];
  for (let i = i0; i < i1; i++) {
    const v = g[i];
    if (ACTIVE[v] === 1 && (v !== METL || doRust)) cells.push(i);
  }
  for (const i of cells) {
    const v = g[i];
    const x = i % w, y = (i / w) | 0;
    if (v === NA || v === KAL || v === LITH || v === CESM) alkali(world, i, x, y, ALKALI_SPECS.get(v));
    else if (v === CEMT) cement(world, i, x, y);
    else if (v === SEED) seed(world, i, x, y);
    else if (v === THRM) thermite(world, i, x, y);
    else if (v === METL && doRust) rust(world, i, x, y);
    else if (v === MOLT) moltenMetal(world, i, x, y);
  }
}
