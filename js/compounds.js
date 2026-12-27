// 12/26 셋째 원소의 반응: 베이킹소다·설탕·설탕물·효모·과산화수소·생석회·아이오딘·암모니아·
// 표백제·액체산소·네온·스펀지·흑연·텅스텐·곰팡이. (리튬은 chemistry.js, 프로판·니트로글리세린은 reactions.js)
import {
  EMPTY, WATER, STONE, WOOD, FIRE, OXYGEN, STEAM, ACID, SALT, ASH, CO2, CL2, COAL, RUST, ALUM,
  PAPR, PLNT, MOSS, SEED, MUD, SOIL, DIAM, SPRK, LAVA, MOLT, ETOH, SMOKE, IGNITE,
  HYDR, METH, PROP, METL, MAGN, NITR, NA, KAL, LITH, PHOS, SAND, GLAS, HELI, IODINE_STAIN,
  SODA, SUGR, LIME, IODN, YEST, SYRP, PERX, BLCH, LOX, AMMO, NEON, IODV, SPNG, GRPH, TUNG, SILV, FUNG, ALGA, IVY, ARGN, ACET, CO, H2S, GSVP, CESM, XE, FISH, BAMB, MUSH, PLAT, KMNO, KMNS,
  IS_LIQUID, NEUTRAL_SALT, TEMP_MAX, ELEMENT_BY_ID, WET_PAPER, isAir,
} from './elements.js';
import { eachNeighbor4, CLEAN_FIRE } from './reactions.js';

const SALT_LIFE = ELEMENT_BY_ID.get(SALT).initialLife;
const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);

// 베이킹소다(NaHCO₃)
const SODA_ACID = 0.3;
const SODA_DECOMP = 80;          // 80°C부터 분해되어 이산화탄소를 낸다(분말 소화기)
const SODA_SPENT = 1;
const SODA_GLASS = 800;            // life 1 = 다 분해된 탄산나트륨
// 설탕
const SUGAR_DISSOLVE = 0.05;
const SUGAR_ACID = 0.1;          // 진한 산이 설탕의 물을 빼앗아 숯만 남긴다
const SUGAR_CHAR = 186;          // 녹는점: 넘으면 캐러멜이 되다 숯이 된다
// 효모
const YEAST_DIE = 60;
const YEAST_FERMENT = 0.02;
const YEAST_ALCOHOL_LIMIT = 4;   // 둘레 8칸 중 이만큼이 에탄올이면 더 발효하지 못한다(약 15% 알코올)
// 과산화수소
const PEROX_CATALYST = 0.3;      // 녹(산화철)·효모(카탈레이스)·은이 닿으면 빠르게 분해
const PEROX_SELF = 0.00003;      // 그냥 두면 아주 천천히(몇 달) 분해된다
const PEROX_BLEACH = 0.5;        // NaOCl + H₂O₂ → NaCl + H₂O + O₂: 표백제와 만나면 산소가 거세게 나온다
const PEROX_HEAT = 40;           // 분해열: 데워질수록 더 빨리 분해된다
// 생석회(CaO)
const LIME_WATER = 0.2;
const LIME_HEAT = 150;           // CaO + H₂O → Ca(OH)₂, 물을 끓일 만큼 뜨거워진다
const LIME_MAX_T = 400;
export const SLAKED = 1;         // life 1 = 소석회(Ca(OH)₂)
const SLAKED_CO2 = 0.05;         // 소석회 + CO₂ → 석회석(돌) + 물: 회반죽이 굳는 반응
// 아이오딘
const IODINE_SUBLIME = 50;
const IODINE_DEPOSIT = 45;
// 암모니아·표백제
const AMMONIA_ACID = 0.3;
const AMMONIA_DISSOLVE = 0.03;   // 물에 아주 잘 녹는다
const AMMONIA_IGNITE = 651;
const BLEACH_ACID = 0.3;         // NaOCl + 2HCl → Cl₂ + NaCl + H₂O
const BLEACH_KILL = 0.05;
const BLEACH_RUST = 0.003;
// 네온·스펀지·흑연·텅스텐·곰팡이
export const NEON_GLOW = 40;
const SPONGE_CAP = 12;
const SPONGE_SOAK = 0.3;
const SPONGE_WICK = 0.3;          // 머금은 물이 덜 젖은 옆 스펀지로 번진다(모세관)
const SPONGE_SQUEEZE = 4;        // 이 압력이면 머금은 물을 짜낸다
const GRAPHITE_BURN = 700;
const DIAMOND_P = 40, DIAMOND_T = 1500; // 높은 압력과 열에서 흑연이 다이아몬드가 된다
const TUNG_OXIDIZE = 800;        // 공기 속에서 달군 텅스텐은 타 버린다(전구 속은 질소·네온)
const FUNGUS_GROW = 0.01;
const FUNGUS_ROT = 0.004;        // 먹을 것이 다 떨어진 곰팡이는 흙(부엽토)이 된다
const FUNGUS_ROT_FED = 0.0003;   // 먹을 것이 닿아 있으면 오래 산다
const FUNGUS_DIE = 50;
const FUNGUS_WATER_RADIUS = 4;

export const isLiving = (v) => v === PLNT || v === MOSS || v === SEED || v === YEST || v === FUNG || v === ALGA || v === IVY
  || v === FISH || v === BAMB || v === MUSH;
const isCatalyst = (v) => v === RUST || v === YEST || v === SILV || v === PLAT || v === KMNO || v === KMNS;
const isFuel = (v) => IGNITE[v] > 0 || v === COAL || v === HYDR || v === METH || v === PROP || v === GRPH
  || v === ACET || v === CO || v === H2S || v === GSVP;
const isSolidSurface = (v) => !isAir(v) && !IS_LIQUID[v];

export function touches(world, i, pred) {
  return eachNeighbor4(world, i % world.w, (i / world.w) | 0, (k) => pred(world.g[k]));
}

/** i 옆 빈칸(또는 불꽃 자리)에 v를 놓는다. 놓았으면 true. */
export function emitBeside(world, i, v, t, overFire = false) {
  return eachNeighbor4(world, i % world.w, (i / world.w) | 0, (k) => {
    const u = world.g[k];
    if (u !== EMPTY && !(overFire && u === FIRE)) return false;
    world.set(k, v, v === SMOKE ? 120 : v === STEAM ? 200 : 0, t);
    return true;
  });
}

/** 베이킹소다: 산과 거품(이산화탄소), 80°C 넘으면 분해되어 이산화탄소로 불을 덮는다. */
function soda(world, i, x, y) {
  const { g, life, temp } = world;
  const fizz = eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== ACID || Math.random() >= SODA_ACID) return false;
    world.set(j, WATER, NEUTRAL_SALT, temp[j]);
    world.set(i, CO2, 0, temp[i]);
    emitBeside(world, j, CO2, temp[j]); // 기체 부피가 커서 거품이 부풀어 오른다
    return true;
  });
  if (fizz) return;
  // 탄산나트륨은 모래가 녹는 온도를 낮춰 800°C에서도 유리가 된다(소다석회 유리)
  if (temp[i] >= SODA_GLASS && eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== SAND || Math.random() >= 0.05) return false;
    world.set(j, GLAS, 0, temp[j]);
    world.set(i, GLAS, 0, temp[i]);
    return true;
  })) return;
  if (life[i] === SODA_SPENT) return;
  const p = clamp01((temp[i] - SODA_DECOMP) / 200) * 0.2;
  if (Math.random() < p && emitBeside(world, i, CO2, Math.min(temp[i], 200), true)) life[i] = SODA_SPENT;
}

/** 설탕: 물에 녹아 설탕물, 산에 닿으면 숯과 수증기, 186°C 넘으면 타서 숯이 된다. */
function sugar(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= SUGAR_CHAR && Math.random() < 0.02) {
    world.set(i, COAL, 0, temp[i]);
    emitBeside(world, i, STEAM, temp[i]);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === WATER && Math.random() < SUGAR_DISSOLVE) { world.set(i, SYRP, 0, temp[i]); return true; }
    if (g[j] === ACID && Math.random() < SUGAR_ACID) {   // C₁₂H₂₂O₁₁ → 12C + 11H₂O
      world.set(i, COAL, 0, Math.min(TEMP_MAX, temp[i] + 100));
      world.set(j, STEAM, 200, 120);
      return true;
    }
    return false;
  });
}

/** 설탕물: 물과 섞이고, 끓이면 물만 날아가 설탕이 남는다. */
function syrup(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= 100 && Math.random() < 0.05) {
    emitBeside(world, i, STEAM, temp[i]);
    world.set(i, SUGR, 0, temp[i]);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || Math.random() >= 0.05) return false;
    world.sw(i, j);
    return true;
  });
}

export function countAround(world, x, y, v) {
  const { w, h, g } = world;
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((dx || dy) && nx >= 0 && nx < w && ny >= 0 && ny < h && g[ny * w + nx] === v) n++;
    }
  }
  return n;
}

/** 효모: 설탕물을 발효해 에탄올과 이산화탄소를 만들고 불어난다. 60°C 넘으면 죽는다. */
function yeast(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] > YEAST_DIE) { if (Math.random() < 0.05) world.set(i, ASH, 0, temp[i]); return; }
  if (temp[i] < 5 || countAround(world, x, y, ETOH) >= YEAST_ALCOHOL_LIMIT) return;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== SYRP || Math.random() >= YEAST_FERMENT) return false;
    const r = Math.random();
    world.set(j, r < 0.1 ? YEST : r < 0.55 ? ETOH : CO2, 0, temp[j] + 2); // C₆H₁₂O₆ → 2C₂H₅OH + 2CO₂
    return true;
  });
}

/** 과산화수소: 천천히, 촉매가 닿거나 데워지면 빠르게 물과 산소로 분해된다(분해열로 더 빨라짐). */
function peroxide(world, i, x, y) {
  const { temp } = world;
  const bleached = eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== BLCH || Math.random() >= PEROX_BLEACH) return false;
    world.set(j, WATER, NEUTRAL_SALT, temp[j]);
    return true;
  });
  let p = PEROX_SELF + clamp01((temp[i] - 50) / 100) * 0.1;
  if (touches(world, i, isCatalyst)) p = PEROX_CATALYST;
  if (!bleached && Math.random() >= p) return;
  const t = Math.min(TEMP_MAX, temp[i] + PEROX_HEAT); // 2H₂O₂ → 2H₂O + O₂
  world.set(i, bleached || Math.random() < 0.35 ? OXYGEN : WATER, 0, t);
}

/** 생석회: 물을 먹으며 뜨거워져 소석회가 되고, 소석회는 이산화탄소를 먹고 돌(석회석)로 굳는다. */
function lime(world, i, x, y) {
  const { g, life, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (life[i] !== SLAKED && g[j] === WATER && Math.random() < LIME_WATER) {
      world.set(j, EMPTY, 0, temp[j]);
      temp[i] = Math.min(LIME_MAX_T, temp[i] + LIME_HEAT);
      life[i] = SLAKED;
      return true;
    }
    if (life[i] === SLAKED && g[j] === CO2 && Math.random() < SLAKED_CO2) {
      world.set(i, STONE, 0, temp[i]);   // Ca(OH)₂ + CO₂ → CaCO₃ + H₂O
      world.set(j, WATER, 0, temp[j]);
      return true;
    }
    return false;
  });
}

/** 아이오딘(고체·증기) 공통: 알칼리 금속과 불꽃을 내며 아이오딘화물(소금), 인과 저절로 불, 종이의 녹말을 검푸르게. */
function iodineContact(world, i, x, y) {
  const { g, life, temp } = world;
  return eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v === NA || v === KAL || v === LITH || v === CESM) && Math.random() < 0.2) {
      world.set(j, SALT, SALT_LIFE, Math.min(TEMP_MAX, temp[j] + 300));
      world.set(i, FIRE, 20, 700);
      return true;
    }
    if (v === PHOS && Math.random() < 0.2) { world.set(j, FIRE, 50, 800); return true; }
    if (v === PAPR && life[j] === 0 && Math.random() < 0.1) life[j] = IODINE_STAIN;
    return false;
  });
}

/** 아이오딘: 데우면 녹지 않고 보라색 증기로 승화하고, 물 한 방울이 닿으면 알루미늄과 격렬히 반응한다. */
function iodine(world, i, x, y) {
  const { temp } = world;
  if (iodineContact(world, i, x, y)) return;
  if (Math.random() < clamp01((temp[i] - IODINE_SUBLIME) / 150) * 0.2) { world.set(i, IODV, 0, temp[i]); return; }
  if (Math.random() >= 0.05 || !touches(world, i, (v) => v === WATER)) return;
  eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== ALUM) return false;
    world.set(j, FIRE, 60, 900);         // 2Al + 3I₂ → 2AlI₃ (물이 촉매)
    world.set(i, IODV, 0, 400);
    return true;
  });
}

/** 아이오딘 증기: 식으면 차가운 겉면에 다시 결정으로 맺힌다. */
function iodineVapor(world, i, x, y) {
  if (iodineContact(world, i, x, y)) return;
  if (world.temp[i] < IODINE_DEPOSIT && Math.random() < 0.05 && touches(world, i, isSolidSurface)) {
    world.set(i, IODN, 0, world.temp[i]);
  }
}

/** 암모니아: 산과 만나 흰 염화암모늄 가루가 되고, 물에는 아주 잘 녹는다. */
function ammonia(world, i, x, y) {
  const { g, temp } = world;
  // 651°C 넘게 달궈지거나, 순수한 산소 속에서 불꽃을 만나면 탄다: 4NH₃ + 3O₂ → 2N₂ + 6H₂O
  const air = touches(world, i, (v) => v === EMPTY || v === OXYGEN);
  if ((temp[i] >= AMMONIA_IGNITE && air) || (touches(world, i, (v) => v === OXYGEN) && touches(world, i, (v) => v === FIRE))) {
    if (Math.random() < 0.5) { world.set(i, FIRE, 8, 1000); world.fireFueled[i] = CLEAN_FIRE; } else world.set(i, Math.random() < 0.4 ? NITR : STEAM, 200, 800);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === CL2 && Math.random() < AMMONIA_ACID) {   // 8NH₃ + 3Cl₂ → 6NH₄Cl + N₂: 흰 연기
      world.set(i, SALT, SALT_LIFE, temp[i]);
      if (Math.random() < 0.3) world.set(j, NITR, 0, temp[j]); else world.set(j, SALT, SALT_LIFE, temp[j]);
      return true;
    }
    if (g[j] === ACID && Math.random() < AMMONIA_ACID) {  // NH₃ + HCl → NH₄Cl
      world.set(i, SALT, SALT_LIFE, temp[i]);
      world.set(j, WATER, NEUTRAL_SALT, temp[j]);
      return true;
    }
    if (g[j] === WATER && Math.random() < AMMONIA_DISSOLVE) { world.set(i, EMPTY, 0, temp[i]); return true; }
    return false;
  });
}

/** 표백제: 산과 섞이면 염소 기체가 나오고, 생물(곰팡이·이끼·식물·효모)을 죽인다. */
function bleach(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= 100 && Math.random() < 0.02) { world.set(i, WATER, NEUTRAL_SALT, temp[i]); return; }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === ACID && Math.random() < BLEACH_ACID) {
      world.set(i, CL2, 0, temp[i]);
      world.set(j, WATER, NEUTRAL_SALT, temp[j]);
      return true;
    }
    if (isLiving(g[j]) && Math.random() < BLEACH_KILL) world.set(j, ASH, 0, temp[j]);
    if (g[j] === METL && Math.random() < BLEACH_RUST) world.set(j, RUST, 0, temp[j]); // 표백제는 쇠를 빨리 녹슬게 한다
    return false;
  });
}

const isFlame = (v) => v === FIRE || v === SPRK || v === LAVA || v === MOLT;
/** 액체산소: 가연물과 불꽃이 함께 닿으면(불꽃이 가연물을 태우는 중이어도) 폭발한다. */
function liquidOxygen(world, i, x, y) {
  const fuelNear = touches(world, i, isFuel);
  const blast = eachNeighbor4(world, x, y, (j) => isFlame(world.g[j]) && (fuelNear || touches(world, j, isFuel)));
  if (blast) world.explode(y, x, 4);
}

/** 네온·헬륨·아르곤: 전기가 닿으면 빛나고(네온 주황, 헬륨 분홍, 아르곤 보라), 그 빛이 이어진 같은 기체를 따라 번진다. */
function neon(world, i, x, y) {
  const { g, life } = world;
  if (life[i] === 0) return;
  const next = life[i] - 1;
  const v = g[i];
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === v && life[j] < next) life[j] = next;
    return false;
  });
  life[i] = next;
}

/** 스펀지·솜: 물을 빨아들이고(life = 머금은 칸 수, 최대 cap), 누르면 짜내고, 데우면 말린다. */
export function soakUp(world, i, x, y, cap) {
  const { g, life, temp, pressure } = world;
  const self = g[i];
  if (life[i] > 0 && pressure[i] >= SPONGE_SQUEEZE && emitBeside(world, i, WATER, temp[i])) { life[i]--; return; }
  if (life[i] > 0 && temp[i] >= 100 && Math.random() < 0.05 && emitBeside(world, i, STEAM, temp[i])) { life[i]--; return; }
  if (life[i] > 1 && Math.random() < SPONGE_WICK) {
    eachNeighbor4(world, x, y, (j) => {
      if (g[j] !== self || life[j] >= life[i] - 1) return false;
      life[j]++; life[i]--;
      return true;
    });
  }
  if (life[i] >= cap || Math.random() >= SPONGE_SOAK) return;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER) return false;
    world.set(j, EMPTY, 0, temp[j]);
    life[i]++;
    return true;
  });
}

/** 흑연: 공기 속에서 아주 뜨거우면 천천히 타고, 폭발처럼 높은 압력과 열을 받으면 다이아몬드가 된다. */
function graphite(world, i) {
  const { temp, pressure } = world;
  if (pressure[i] >= DIAMOND_P && temp[i] >= DIAMOND_T) { if (Math.random() < 0.3) world.set(i, DIAM, 0, temp[i]); return; }
  if (temp[i] >= GRAPHITE_BURN && Math.random() < 0.003 && touches(world, i, (v) => v === EMPTY || v === OXYGEN)) {
    world.set(i, CO2, 0, temp[i]);
  }
}

/** 텅스텐: 달군 채 공기(산소)에 닿으면 산화되어 흰 연기로 타 버린다. */
function tungsten(world, i) {
  const t = world.temp[i];
  if (t < TUNG_OXIDIZE) return;
  const p = t >= 2000 ? 0.3 : 0.03;
  if (Math.random() < p && touches(world, i, (v) => v === EMPTY || v === OXYGEN)) world.set(i, SMOKE, 120, t);
}

function moistNear(world, x, y) {
  const { w, h, g, life } = world;
  const r = FUNGUS_WATER_RADIUS;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const k = ny * w + nx;
      if (g[k] === WATER || g[k] === MUD || (g[k] === PAPR && life[k] === WET_PAPER)) return true;
    }
  }
  return false;
}

const isFungusFood = (v) => v === WOOD || v === PAPR || v === SUGR || v === SEED;

/** 곰팡이: 축축하면 나무·종이·설탕을 먹으며 번지고, 다 먹은 자리는 흙이 된다. */
function fungus(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (temp[i] > FUNGUS_DIE) { if (Math.random() < 0.05) world.set(i, ASH, 0, temp[i]); return; }
  if (temp[i] < 0 || Math.random() >= FUNGUS_GROW) return;
  if (!moistNear(world, x, y)) return; // 마르면 포자 상태로 쉰다
  const fed = touches(world, i, isFungusFood);
  if (Math.random() < (fed ? FUNGUS_ROT_FED : FUNGUS_ROT) / FUNGUS_GROW) { world.set(i, SOIL, 0, temp[i]); return; }
  const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][(Math.random() * 4) | 0];
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
  const j = ny * w + nx;
  if (isFungusFood(g[j])) world.set(j, FUNG, 0, temp[j]);
}

const RUST_H2_TEMP = 500;        // Fe₂O₃ + 3H₂ → 2Fe + 3H₂O
const SMELT_TEMP = 1000;         // 2Fe₂O₃ + 3C → 4Fe + 3CO₂ (용광로)
const MG_THERMITE = 900;         // Fe₂O₃ + 3Mg → 2Fe + 3MgO
const isCarbon = (v) => v === COAL || v === GRPH;

/** 녹(산화철): 달군 채 수소를 만나면 쇠로, 숯·흑연과 1000°C 넘으면 쇳물로(제련), 마그네슘과는 테르밋. */
function rust(world, i, x, y) {
  const { g, temp } = world;
  const t = temp[i];
  if (t < RUST_H2_TEMP) return;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    // 수소나 일산화탄소(용광로 속 실제 환원제)가 녹을 쇠로 되돌린다: Fe₂O₃ + 3CO → 2Fe + 3CO₂
    if ((v === HYDR || v === CO) && Math.random() < 0.1) { world.set(i, METL, 0, t); if (v === CO) world.set(j, CO2, 0, t); else world.set(j, STEAM, 200, t); return true; }
    if (t >= SMELT_TEMP && isCarbon(v) && Math.random() < 0.05) {
      world.set(i, MOLT, 0, Math.max(t, 1600));
      world.set(j, CO2, 0, t);
      return true;
    }
    if (t >= MG_THERMITE && v === MAGN && Math.random() < 0.3) {
      world.set(i, MOLT, 0, 2500);
      world.set(j, ASH, 0, 2500);
      return true;
    }
    return false;
  });
}

const STEAM_IRON_TEMP = 600;     // 3Fe + 4H₂O → Fe₃O₄ + 4H₂ (달군 쇠에 수증기)
const WATER_GAS_TEMP = 900;      // C + H₂O → CO + H₂ (달군 숯에 수증기, 수성 가스)
/** 수증기: 달군 쇠를 녹슬게 하며 수소를 내고, 벌겋게 달군 숯·흑연과는 수소를 만든다. */
function steam(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === METL && temp[j] >= STEAM_IRON_TEMP && Math.random() < 0.05) {
      world.set(j, RUST, 0, temp[j]);
      world.set(i, HYDR, 0, temp[i]);
      return true;
    }
    if (isCarbon(v) && temp[j] >= WATER_GAS_TEMP && Math.random() < 0.1) {
      world.set(i, HYDR, 0, temp[j]);
      if (Math.random() < 0.3) world.set(j, CO2, 0, temp[j]);
      return true;
    }
    return false;
  });
}

const HANDLERS = new Map([
  [SODA, soda], [SUGR, sugar], [SYRP, syrup], [YEST, yeast], [PERX, peroxide], [LIME, lime],
  [IODN, iodine], [IODV, iodineVapor], [AMMO, ammonia], [BLCH, bleach], [LOX, liquidOxygen],
  [NEON, neon], [HELI, neon], [ARGN, neon], [XE, neon], [SPNG, (w, i, x, y) => soakUp(w, i, x, y, SPONGE_CAP)], [GRPH, graphite], [TUNG, tungsten], [FUNG, fungus],
  [RUST, rust], [STEAM, steam],
]);
const ACTIVE = new Uint8Array(256);
for (const v of HANDLERS.keys()) ACTIVE[v] = 1;

export function compoundsPhase(world) {
  const c = world.counts;
  let any = 0;
  for (const v of HANDLERS.keys()) any += c[v];
  if (any === 0) return;
  world.tick++; // 설탕물이 물과 자리를 바꿀 때 같은 틱에 두 번 움직이지 않게
  const { w, g, stamp } = world;
  const i0 = Math.max(0, world.rowMin) * w;
  const i1 = Math.min(g.length, (world.rowMax + 1) * w);
  const cells = [];
  for (let i = i0; i < i1; i++) if (ACTIVE[g[i]] === 1) cells.push(i);
  for (const i of cells) {
    const fn = HANDLERS.get(g[i]);
    if (!fn || stamp[i] === world.tick) continue;
    fn(world, i, i % w, (i / w) | 0);
  }
}
