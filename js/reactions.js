// 원소 사이의 반응: 용암, 산, 불, 폭발물, 수소, 식물.
import {
  EMPTY, SAND, WATER, STONE, WOOD, FIRE, OXYGEN, STEAM, ICE, LAVA, SMOKE, TNT,
  WIRE, SPRK, BATT, OIL, COAL, GUNP, ACID, PLNT, GLAS, METL, ASH, HYDR,
  SNOW, LN2, NITR, CO2, NA, CEMT, SEED, RUST, MOLT, IS_HOT_LIQUID,
  KAL, MAGN, LEAD, ALUM, GOLD, DIAM, HG, HELI, METH, CL2, SO2, ETOH, LWAX, WAX, RUBR, BRCK, PAPR, MOSS,
  SULF, PHOS, SOIL, MUD, DICE, IS_DEVICE, MOLT_SOLID, WET_PAPER,
  SALT, SODA, SUGR, LIME, IODN, LITH, YEST, SYRP, PERX, BLCH, LOX, NITG, AMMO, PROP, NEON, IODV,
  SPNG, GRPH, TUNG, SILV, FUNG, FREEZE_PT,
  CAC2, CUSO, FLOR, ZINC, FEPW, AMNT, FWRK, CESM, VNGR, GASO, BROM, CUSL, MPLS, LGAL,
  ACET, CO, H2S, ARGN, RADN, GSVP, BRVP, OBSD, PLAS, COTN, GALL, TITN, EMBR, ALGA, IVY, LMST,
  TEMP_MAX, QUENCH_STONE_TEMP, TNT_TRIGGER_PRESSURE, BATT_EXPLODE_TEMP, AMBIENT_TEMP,
  H2_IGNITE_TEMP, H2_BURN_PRESSURE, ASH_GROW_BOOST, NEUTRAL_SALT,
  IS_GAS, KNO3, KMNO, ACTC, GLYC, ACTN, O3, N2O, XE, STYR, CORK, BAMB, MUSH, NCEL, ACVP,
} from './elements.js';
import { flowLiquid, forEachBottomUp } from './movement.js';

const DIRS4 = [[0, -1], [0, 1], [-1, 0], [1, 0]]; // 위, 아래, 왼쪽, 오른쪽

/** (x,y)의 4방향 이웃 번호를 차례로 fn(j)에 넘긴다. fn이 true를 돌려주면 멈춘다. */
export function eachNeighbor4(world, x, y, fn) {
  const { w, h } = world;
  for (const [dx, dy] of DIRS4) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
    if (fn(ny * w + nx)) return true;
  }
  return false;
}

/** 불붙이는 것: 불꽃·용암·쇳물·전기 불꽃 */
const isIgniter = (v) => v === FIRE || v === LAVA || v === MOLT || v === SPRK || v === EMBR;

/** 불꽃에 공기가 닿는가(빈칸·연기·산소). 공기 없는 불은 옆 가연물에 옮겨붙지 못해 겉면부터 탄다. */
const feedsFire = (v) => v === EMPTY || v === SMOKE || v === OXYGEN || v === O3 || v === N2O;
/** 공기 없이도 타는 것: 마그네슘(물·이산화탄소의 산소를 빼앗음), 면화약(분자 안에 산소를 지님). */
const SELF_BURNING = (v) => v === MAGN || v === NCEL;
const KNO3_FIRE = 0.08;          // 불 속 질산칼륨(2KNO₃ → 2KNO₂ + O₂)·과망간산칼륨: 내놓은 산소가 불길을 키운다

const hasNeighbor = (world, x, y, pred) =>
  eachNeighbor4(world, x, y, (j) => pred(world.g[j]));

/** 젖은 칸(물 옆): 화약이 불붙지 않는다. */
const AQUEOUS = new Set([WATER, ACID, PERX, BLCH, SYRP, MUD, VNGR, CUSL]);
export const isWet = (world, x, y) => hasNeighbor(world, x, y, (v) => AQUEOUS.has(v));
/** fireFueled 2: 수소·메탄·프로판·에탄올처럼 연기와 재 없이 타는 불. */
export const CLEAN_FIRE = 2;
export const CLEAN_FUELS = new Set([HYDR, METH, PROP, ETOH, AMMO, ACTN, NCEL]);

/** 위치 목록을 모은다(반응 중 새로 생긴 칸은 이번 틱에 다시 처리하지 않게). */
function collect(world, v) {
  const out = [];
  const g = world.g;
  for (let i = 0; i < g.length; i++) if (g[i] === v) out.push(i);
  return out;
}

function shuffle(a) {
  for (let k = a.length - 1; k > 0; k--) {
    const j = Math.floor(Math.random() * (k + 1));
    const t = a[k]; a[k] = a[j]; a[j] = t;
  }
  return a;
}

// ── 용암·쇳물(뜨거운 액체) ─────────────────────────────────────────────
const MOLT_QUENCH_PRESSURE = 8; // 쇳물에 물이 닿으면 순식간에 끓어 작은 수증기 폭발

/** 뜨거운 액체가 물에 닿아 굳는다: 용암 → 돌, 쇳물 → 철·구리(life로 구분). */
const DICE_BURST_PRESSURE = 6;
const HOT_LIQUID_IGNITE = 400;
const OBSIDIAN_QUENCH = 0.3;
function quenchHot(world, j) {
  const { g, life, temp } = world;
  // 물에 갑자기 식은 용암은 결정을 못 만들고 일부가 검은 화산 유리(흑요석)가 된다
  if (g[j] === LAVA) { g[j] = Math.random() < OBSIDIAN_QUENCH ? OBSD : STONE; life[j] = 0; temp[j] = QUENCH_STONE_TEMP; return; }
  g[j] = MOLT_SOLID[life[j]] ?? METL; life[j] = 0; temp[j] = QUENCH_STONE_TEMP; // 녹은 금속은 제 금속으로 굳는다
  if (world.pressure[j] < MOLT_QUENCH_PRESSURE) world.pressure[j] = MOLT_QUENCH_PRESSURE;
  world.hasPressure = true;
}

/** 뜨거운 액체에 닿은 물 → 수증기 + 굳은 돌·금속, 옆 가연물 점화, 얼음·눈 융해. */
export function lavaPhase(world) {
  const { w, g, life, temp } = world;
  const n = g.length;
  const nb = [0, 0, 0, 0];
  const neighbors = (i) => {
    const x = i % w;
    let k = 0;
    if (i >= w) nb[k++] = i - w;
    if (i + w < n) nb[k++] = i + w;
    if (x > 0) nb[k++] = i - 1;
    if (x < w - 1) nb[k++] = i + 1;
    return k;
  };
  // 용암 바로 옆 칸만 본다(큰 용암 호수 안쪽은 건너뜀)
  const c = world.counts;
  if (c[WATER] > 0) for (let i = 0; i < n; i++) {
    if (g[i] !== WATER) continue;
    const k = neighbors(i);
    for (let q = 0; q < k; q++) {
      const j = nb[q];
      if (IS_HOT_LIQUID[g[j]] === 0 || Math.random() >= 0.3) continue;
      quenchHot(world, j);
      g[i] = STEAM; life[i] = 250; temp[i] = 105;
      break;
    }
  }
  // 용암 옆에서 반응할 것(나무·식물·석탄·기름·얼음)이 없으면 용암 칸을 훑지 않는다
  if (c[WOOD] + c[PLNT] + c[COAL] + c[OIL] + c[ICE] + c[SNOW] + c[SEED] + c[NA] + c[SOIL] + c[MUD] + c[DICE] > 0) for (let i = 0; i < n; i++) {
    if (IS_HOT_LIQUID[g[i]] === 0) continue;
    const k = neighbors(i);
    for (let q = 0; q < k; q++) {
      const j = nb[q];
      const nv = g[j];
      if (temp[i] < HOT_LIQUID_IGNITE && nv !== ICE && nv !== SNOW) continue; // 녹은 주석·비스무트(약 250°C)는 나무를 태우지 못한다
      if (nv === WOOD && Math.random() < 0.08) world.set(j, FIRE, 100);
      else if (nv === PLNT && Math.random() < 0.10) world.set(j, FIRE, 100);
      else if (nv === COAL && Math.random() < 0.06) world.set(j, FIRE, 180);
      else if (nv === OIL && Math.random() < 0.12) world.set(j, FIRE, 80);
      else if (nv === SEED && Math.random() < 0.10) world.set(j, FIRE, 60);
      else if (nv === NA && Math.random() < 0.15) world.set(j, FIRE, 120);
      else if (nv === ICE || nv === SNOW) world.set(j, WATER, 0);
      else if (nv === SOIL && Math.random() < 0.05) world.set(j, BRCK, 0, temp[i]);  // 흙이 구워져 벽돌
      else if (nv === MUD && Math.random() < 0.08) {                                 // 진흙: 물이 끓어 나가며 벽돌
        world.set(j, BRCK, 0, temp[i]);
        spawnBeside(world, j, STEAM);
      } else if (nv === DICE) {                                                     // 드라이아이스가 한꺼번에 기체로
        world.set(j, CO2, 0, 200);
        spawnBeside(world, j, CO2);
        if (world.pressure[j] < DICE_BURST_PRESSURE) world.pressure[j] = DICE_BURST_PRESSURE;
        world.hasPressure = true;
      }
    }
  }
}

// ── 화약 ──────────────────────────────────────────────────────────────
/** 불·용암·전기에 닿은 마른 화약이 터진다(젖은 화약은 안 터짐). */
export function gunpowderTouchPhase(world) {
  const { w, g } = world;
  const hits = collect(world, GUNP).filter((i) => {
    const x = i % w, y = (i / w) | 0;
    return hasNeighbor(world, x, y, isIgniter) && !isWet(world, x, y);
  });
  for (const i of hits) if (g[i] === GUNP) world.explode((i / w) | 0, i % w, 3);
}

/** 압력·열·불꽃으로 화약 점화(파이썬판 Phase 6). */
export function gunpowderIgnitePhase(world) {
  const { w, g, temp, pressure } = world;
  const hits = collect(world, GUNP).filter((i) => {
    const x = i % w, y = (i / w) | 0;
    if (isWet(world, x, y)) return false;
    return pressure[i] > 10 || temp[i] >= 200 || hasNeighbor(world, x, y, isIgniter);
  });
  for (const i of hits) if (g[i] === GUNP) world.explode((i / w) | 0, i % w, 3);
}

// ── 산 ────────────────────────────────────────────────────────────────
// 산에 녹지 않는 것: 액체·기체·불·모래(이산화규소)·유리·전기·소금
const ACID_IMMUNE = new Set([EMPTY, ACID, SALT, OXYGEN, STEAM, SMOKE, HYDR, FIRE, WATER, OIL, LAVA, SAND, SPRK, GLAS,
  NITR, CO2, MOLT, LN2, GOLD, DIAM, HG, HELI, METH, CL2, SO2, ETOH, LWAX, WAX, RUBR, BRCK,
  // 12/26 셋째: 베이킹소다·설탕·암모니아·표백제는 compounds.js 에서 산과 따로 반응한다
  SODA, SUGR, AMMO, BLCH, SYRP, PERX, LOX, NITG, PROP, NEON, IODV, IODN, SILV, TUNG, GRPH,
  // 탄소·황·인·폭약은 염산·묽은 황산에 녹지 않고, 구리는 수소를 내지 않으며 납은 겉에 막이 생겨 멈춘다
  COAL, SULF, PHOS, TNT, GUNP, WIRE, LEAD,
  // 12/27 넷째: 탄화칼슘은 compounds2.js 에서 아세틸렌을 낸다. 플라스틱·흑요석·티타늄은 산에 강하다
  CAC2, CUSO, AMNT, FWRK, EMBR, VNGR, GASO, BROM, CUSL, MPLS, ACET, CO, H2S, ARGN, RADN, GSVP, BRVP,
  OBSD, PLAS, TITN]);
// 염기: 산을 중화해 소금물과 열을 낸다(재 = 탄산칼륨, 시멘트 = 수산화칼슘, 생석회 = 산화칼슘)
const isBase = (v) => v === ASH || v === CEMT || v === LIME;

function acidOne(world, i, x, y) {
  const { g, life, temp } = world;
  let consumed = false;
  eachNeighbor4(world, x, y, (j) => {
    const nv = g[j];
    if (ACID_IMMUNE.has(nv) || IS_DEVICE[nv]) return false;
    if (isBase(nv)) {
      // 중화: 염기가 산을 중화해 소금물이 되고 열이 난다
      if (Math.random() >= 0.3) return false;
      world.set(j, WATER, NEUTRAL_SALT, Math.min(TEMP_MAX, temp[j] + 15));
      world.set(i, WATER, NEUTRAL_SALT, Math.min(TEMP_MAX, temp[i] + 15));
      consumed = true;
      return true;
    }
    if (nv === NA || nv === KAL || nv === LITH || nv === CESM) {
      // 나트륨·칼륨·리튬·세슘 + 산: 물보다 더 격렬하게 수소와 열을 낸다
      if (Math.random() >= 0.5) return false;
      temp[i] = Math.min(TEMP_MAX, temp[i] + 80);
      world.set(j, HYDR, 0, Math.max(temp[i], 400));
      world.set(i, WATER, NEUTRAL_SALT, temp[i]);
      consumed = true;
      return true;
    }
    const isMetal = nv === WIRE || nv === BATT || nv === METL || nv === LEAD || nv === ALUM || nv === MAGN
      || nv === ZINC || nv === FEPW || nv === GALL || nv === LGAL;
    let rate = 0.08;
    if (nv === WOOD || nv === PLNT || nv === COAL || nv === SEED || nv === RUST || nv === PAPR || nv === MOSS
      || nv === YEST || nv === FUNG || nv === FLOR || nv === COTN || nv === ALGA || nv === IVY) rate = 0.20;
    else if (nv === MAGN) rate = 0.15;              // 마그네슘은 산에 격렬하게 녹는다
    else if (nv === ZINC || nv === FEPW) rate = 0.08; // 아연·철가루는 겉넓이가 넓어 덩어리보다 빨리 녹는다
    else if (isMetal) rate = 0.02;
    else if (nv === ICE || nv === SNOW) rate = 0.15;
    if (Math.random() >= rate) return false;
    g[j] = EMPTY; life[j] = 0;
    if (isMetal) {
      // 산 + 금속: 발열 + 수소 기체 발생
      temp[i] = Math.min(TEMP_MAX, temp[i] + 40);
      if (Math.random() < 0.5) world.set(j, HYDR, 0, Math.max(temp[i], 90));
    } else if (nv === STONE || nv === LMST) {
      // 석회암(탄산칼슘) + 산 → 이산화탄소 거품
      if (Math.random() < 0.5) world.set(j, CO2, 0, temp[i]);
    } else if (Math.random() < 0.25) {
      world.set(j, SMOKE, 60, 80);
    }
    if (Math.random() < 0.3) {
      g[i] = EMPTY; life[i] = 0;
      consumed = true;
      return true;
    }
    return false;
  });
  if (!consumed && g[i] === ACID && temp[i] >= FREEZE_PT[ACID]) flowLiquid(world, i, x, y);
}

const ACID_MASK = new Uint8Array(256);
ACID_MASK[ACID] = 1;

/** 산은 잠든 덩어리에서도 부식한다(느린 반응이 한 틱 조용하면 영영 멈추던 것). 흐름은 깨어 있을 때만. */
export function acidPhase(world) {
  world.tick++;
  forEachBottomUp(world, ACID_MASK, (i, x, y) => acidOne(world, i, x, y));
  const { w, g, stamp, awake, cw } = world;
  for (let y = world.rowMax; y >= world.rowMin; y--) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (g[i] !== ACID || stamp[i] === world.tick || awake[(y >> 4) * cw + (x >> 4)]) continue;
      acidOne(world, i, x, y);
    }
  }
}

// ── 수소·메탄(가연성 기체) ────────────────────────────────────────────
const H2_O2_BLAST_PROB = 0.3;
const WATER_SPLIT_FIRE_TEMP = 2400;
const MG_CO2_SOOT = 0.1;
const GREASE_POP = 10;
const SMOTHER_CO = 0.4;
const SPLASH = [[0, -2], [-2, -1], [2, -1], [-1, -3], [1, -3], [-3, 0], [3, 0]];
const SULF_TO_SO2 = 0.6;
const SO2_BURN_TEMP = 600; // 막 나온 이산화황: 잠깐 떠올랐다가 식으면 가라앉는다 // 타는 황 칸이 불꽃 대신 바로 이산화황이 되는 몫 // 이보다 뜨거운 불은 물을 수소와 산소로 가른다
const METH_IGNITE_TEMP = 580;
const PROP_IGNITE_TEMP = 470;  // 프로판 자연발화점
// 가연성 기체의 자연발화점. 공기와 섞인 채 불붙으면 폭발하는 기체(AIR_BLAST)와 산소와 섞이면 폭발하는 기체
const GAS_IGNITE = new Map([[HYDR, H2_IGNITE_TEMP], [METH, METH_IGNITE_TEMP], [PROP, PROP_IGNITE_TEMP],
  [ACET, 305], [CO, 609], [H2S, 232], [GSVP, 280], [ACVP, 465]]);
const FUEL_GAS_LIST = [...GAS_IGNITE.keys()];
const AIR_BLAST = new Set([METH, PROP, ACET, GSVP, ACVP]);
const OXY_ACETYLENE = 3100;      // 산소-아세틸렌 불꽃: 쇠를 녹여 자른다
const AIR_ACETYLENE = 2400;
const TORCH_SURFACE = 2800;      // 산소-아세틸렌 불꽃이 닿은 금속 겉면(열이 금방 퍼져도 녹는점을 넘게)

const TORCH_FLAME = 3000;         // 이만큼 뜨거운 불꽃(산소-아세틸렌)이 닿은 금속은 겉이 녹는다
const isTorchMetal = (v) => v === METL || v === WIRE || v === ALUM || v === TITN || v === GOLD || v === SILV || v === LEAD;

/** 타는 기체 한 칸이 남기는 것. */
const TORCH_JET = 8;              // 산소-아세틸렌 불꽃이 위로 곧게 뻗는 길이

/** 산소와 함께 탄 아세틸렌의 불꽃 줄기: 위·옆으로 TORCH_JET 칸 안(빈칸·기체·불꽃만 지나)에 금속이 있으면 그 겉을 녹인다. */
function torchJet(world, i) {
  const { g, w, temp } = world;
  const x = i % w;
  for (const [dx, dy] of TORCH_DIRS) {
    let nx = x, j = i;
    for (let d = 1; d <= TORCH_JET; d++) {
      nx += dx; j += dy * w + dx;
      if (nx < 0 || nx >= w || j < 0) break;
      const v = g[j];
      if (isTorchMetal(v)) {
        // 산소 절단: 달군 철은 산소 줄기 속에서 타며 쇳물로 흘러내린다(철에만 된다)
        if (v === METL && Math.random() < TORCH_CUT) world.set(j, MOLT, 0, TORCH_SLAG);
        else temp[j] = Math.max(temp[j], TORCH_SURFACE);
        break;
      }
      if (v !== EMPTY && v !== FIRE && IS_GAS[v] !== 1) break;
    }
  }
}
const TORCH_DIRS = [[0, -1], [-1, 0], [1, 0]];
const TORCH_CUT = 0.3;
const TORCH_SLAG = 2000;
const TORCH_MIX = 2;              // 이만큼 가까이 산소가 있으면 섞여 타는 것으로 본다(토치 안에서 미리 섞임)

function oxygenNear(world, x, y) {
  const { g, w, h } = world;
  for (let dy = -TORCH_MIX; dy <= TORCH_MIX; dy++) {
    const ny = y + dy;
    if (ny < 0 || ny >= h) continue;
    for (let dx = -TORCH_MIX; dx <= TORCH_MIX; dx++) {
      const nx = x + dx;
      if (nx >= 0 && nx < w && g[ny * w + nx] === OXYGEN) return true;
    }
  }
  return false;
}

function burnGas(world, i, v, x, y) {
  const r = Math.random();
  const put = (u, life, t) => world.set(i, u, life, t);
  if (v === HYDR) {
    // 2H₂ + O₂ → 2H₂O: 연기·재 없이 불꽃과 뜨거운 수증기만
    if (r < 0.6) put(FIRE, 6, 1100); else put(STEAM, 200, 700);
  } else if (v === CO) {          // 2CO + O₂ → 2CO₂: 파란 불꽃
    if (r < 0.5) put(FIRE, 8, 1200); else put(CO2, 0, 900);
  } else if (v === H2S) {         // 2H₂S + 3O₂ → 2SO₂ + 2H₂O
    if (r < 0.4) put(FIRE, 8, 900); else if (r < 0.8) put(SO2, 0, 600); else put(STEAM, 200, 600);
  } else if (v === ACET) {        // 2C₂H₂ + 5O₂ → 4CO₂ + 2H₂O, 공기 속에서는 그을음을 낸다
    const oxy = oxygenNear(world, x, y);
    const t = oxy ? OXY_ACETYLENE : AIR_ACETYLENE;
    if (oxy) {                    // 산소와 섞인 불꽃은 그을음 없이 곧게 탄다(기체 생성물은 불꽃 속에 포함)
      put(FIRE, 12, t);
      torchJet(world, i);
    } else if (r < 0.5) put(FIRE, 12, t); else if (r < 0.7) put(CO2, 0, t);
    else if (r < 0.85) put(SMOKE, 100, 600); else put(STEAM, 200, t);
  } else if (r < 0.5) put(FIRE, 10, v === GSVP ? 1500 : 1900); // CH₄ + 2O₂ → CO₂ + 2H₂O (프로판·휘발유도 같은 꼴)
  else if (r < 0.75) put(CO2, 0, 900);
  else if (v === GSVP && r < 0.85) put(SMOKE, 100, 600);
  else put(STEAM, 200, 900);
  world.fireFueled[i] = CLEAN_FIRE;
}

/** 불·용암·전기에 닿거나 자연발화점을 넘은 가연성 기체가 순식간에 탄다. */
export function hydrogenPhase(world) {
  const { w, g, temp } = world;
  let n = 0;
  for (const v of FUEL_GAS_LIST) n += world.counts[v];
  if (n === 0) return;
  // 소금물 속을 흐르는 전류(물에서 생긴 스파크)는 불꽃이 아니다: 전기분해 거품이 바로 타지 않게
  const trig = (j) => isIgniter(g[j]) && !(g[j] === SPRK && world.sparkOrigin[j] === WATER);
  // 먼저 모두 고른 뒤 한꺼번에 태워, 불꽃 앞면이 한 틱에 한 칸씩 번지게 한다
  // 불꽃·용암·전기, 또는 방금 탄 자리의 뜨거운 수증기(발화점 이상)에 닿으면 불붙는다
  // 탈 수 있는 것은 공기·산소(수소는 염소도)나 불꽃 앞면에 닿은 칸뿐: 산소 없는 상자 속 수소는 달궈져도 안 탄다
  const oxidizer = (v, u) => u === EMPTY || u === OXYGEN || isIgniter(u) || (v === HYDR && u === CL2);
  const burn = FUEL_GAS_LIST.flatMap((v) => collect(world, v)).filter((i) => {
    const x = i % w, y = (i / w) | 0, v = g[i];
    const ignT = GAS_IGNITE.get(v);
    if (!hasNeighbor(world, x, y, (u) => oxidizer(v, u))) return false;
    return temp[i] >= ignT || eachNeighbor4(world, x, y, (j) => trig(j) || temp[j] >= ignT);
  });
  for (const i of burn) {
    const v = g[i];
    if (!GAS_IGNITE.has(v)) continue;
    const x = i % w, y = (i / w) | 0;
    burnGas(world, i, v, x, y);
    // 산소와 섞인 가연성 기체, 염소와 섞인 수소, 공기와 섞인 메테인·프로판·아세틸렌·휘발유 증기는 불꽃이 아니라 폭발로 탄다
    const blastWith = (u) => u === OXYGEN || (v === HYDR ? u === CL2 : AIR_BLAST.has(v) && u === EMPTY);
    // H₂ + Cl₂ → 2HCl: 염화수소가 수증기에 녹아 염산 방울이 된다
    if (v === HYDR) eachNeighbor4(world, x, y, (j) => {
      if (g[j] === CL2 && Math.random() < 0.5) world.set(j, ACID, 0, Math.min(temp[i], 90));
      return false;
    });
    // 토치 끝(복제기 같은 장치) 바로 곁에서 막 나온 기체는 터지지 않고 불꽃으로 머문다
    if (Math.random() < H2_O2_BLAST_PROB && hasNeighbor(world, x, y, blastWith) && !hasNeighbor(world, x, y, (u) => IS_DEVICE[u] === 1)) {
      world.explode(y, x, 2);
      continue;
    }
    if (world.pressure[i] < H2_BURN_PRESSURE) world.pressure[i] = H2_BURN_PRESSURE;
    world.hasPressure = true;
  }
}

// ── 불 ────────────────────────────────────────────────────────────────
/** 마그네슘을 태우는 불이나 2400°C 넘는 불: 물·이산화탄소로 꺼지지 않는다. */
function isHotFire(world, i, x, y) {
  if (world.temp[i] >= WATER_SPLIT_FIRE_TEMP) return true;
  return world.counts[MAGN] > 0 && hasNeighbor(world, x, y, (v) => v === MAGN);
}

/** 불 하나의 이웃 반응. 꺼졌으면 true. */
function fireNeighbors(world, i, x, y, st) {
  const { g, life, temp } = world;
  return eachNeighbor4(world, x, y, (j) => {
    const nv = g[j];
    if (nv === EMPTY || nv === SMOKE) st.air = true;
    if (temp[i] >= TORCH_FLAME && isTorchMetal(nv)) temp[j] = Math.max(temp[j], TORCH_SURFACE);
    if (nv === WOOD || nv === PLNT) {
      st.fuel = true;
      if (Math.random() < 0.18 && st.air) world.set(j, FIRE, 110);
    } else if (nv === FWRK) {
      st.fuel = true; // 불꽃놀이 가루 곁에 머물러 터뜨린다(gadgets.js)
    } else if (nv === SEED) {
      st.fuel = true;
      if (Math.random() < 0.15) world.set(j, FIRE, 60);
    } else if (nv === NA) {
      st.fuel = true;
      if (Math.random() < 0.10) world.set(j, FIRE, 120, 880); // 나트륨은 노란 불꽃으로 탄다
    } else if (nv === CO2 || nv === NITR || nv === HELI || nv === NEON || nv === ARGN || nv === RADN || nv === XE) {
      // 불연성 기체가 산소를 밀어내 불을 덮는다(소화기). 마그네슘 불은 CO₂ 속에서도 탄다
      // (이산화황은 불을 끄지 못하고, 염소는 오히려 연소를 돕는다)
      if (!isHotFire(world, i, x, y)) {
        if (Math.random() < (nv === CO2 ? 0.25 : 0.12)) { world.set(i, SMOKE, 40); return true; }
      } else if (nv === CO2 && Math.random() < MG_CO2_SOOT && hasNeighbor(world, x, y, (u) => u === MAGN)) {
        world.set(j, COAL, 0, temp[i]); // 2Mg + CO₂ → 2MgO + C: 이산화탄소 속에서도 타며 검은 탄소를 남긴다
      }
    } else if (nv === LN2) {
      // 액체질소: 열을 빼앗고 질소로 덮어 끈다
      world.set(j, NITR, 0, -150);
      world.set(i, SMOKE, 40);
      return true;
    } else if (nv === ICE || nv === SNOW) {
      st.fuel = true;
      if (Math.random() < 0.6) {
        if (Math.random() < 0.3) world.set(j, STEAM, 180, 105);
        else world.set(j, WATER, 0, 30);
      }
    } else if (nv === O3 || nv === N2O) {
      // 오존·아산화질소: 불 속에서 갈라지며 산소를 내놓아 산소보다 세게 불을 돕는다(N₂O → N₂ + ½O₂)
      st.oxygen = true; st.fuel = true;
      if (Math.random() < 0.5) {
        if (nv === O3 || Math.random() < 0.5) world.set(j, FIRE, 40, Math.max(temp[j], 1300));
        else world.set(j, EMPTY, 0);
      }
    } else if (nv === KNO3 || nv === KMNO) {
      st.oxygen = true; st.fuel = true;
      if (Math.random() < KNO3_FIRE) { world.set(j, ASH, 0, Math.max(temp[j], 600)); spawnBeside(world, j, OXYGEN); }
    } else if (nv === OXYGEN) {
      st.oxygen = true; st.fuel = true;
      const r = Math.random();
      if (r < 0.45) world.set(j, FIRE, 40, Math.max(temp[j], 900));
      else if (r < 0.60) world.set(j, SMOKE, 70);
    } else if (nv === WATER) {
      // 마그네슘·테르밋처럼 아주 뜨거운 불은 물을 분해해 수소를 낸다(물로 못 끈다)
      if (isHotFire(world, i, x, y)) {
        if (Math.random() < 0.3) world.set(j, HYDR, 0, temp[i]);
        return false;
      }
      // 기름불에 물: 물이 순간 끓어 터지며 불붙은 기름을 사방으로 튀긴다
      if (hasNeighbor(world, x, y, (u) => u === OIL)) {
        world.set(j, STEAM, 220, 400);
        if (world.pressure[j] < GREASE_POP) world.pressure[j] = GREASE_POP;
        world.hasPressure = true;
        let n = 0;
        for (const [dx, dy] of SPLASH) {
          const k = (y + dy) * world.w + x + dx;
          if (y + dy >= 0 && y + dy < world.h && x + dx >= 0 && x + dx < world.w && g[k] === EMPTY && n++ < 3) world.set(k, FIRE, 60, 900);
        }
        return false;
      }
      if (Math.random() < 0.5) {
        world.set(i, SMOKE, 60);
        if (Math.random() < 0.4) world.set(j, STEAM, 220, 105);
        return true;
      }
    } else if (nv === TNT) {
      world.explode((j / world.w) | 0, j % world.w, 6);
      return true;
    } else if (nv === NITG) {
      world.explode((j / world.w) | 0, j % world.w, NITG_RADIUS);
      return true;
    } else if (nv === GUNP) {
      if (isWet(world, j % world.w, (j / world.w) | 0)) return false;
      world.explode((j / world.w) | 0, j % world.w, 3);
      return true;
    } else if (nv === COAL) {
      st.fuel = true;
      if (Math.random() < 0.10 && st.air) world.set(j, FIRE, 180);
    } else if (nv === OIL) {
      // 기름은 공기에 닿은 겉면(증기)만 탄다
      st.fuel = true;
      if (Math.random() < 0.25 && st.air) world.set(j, FIRE, 80);
    } else if (FUEL_INFO.has(nv)) {
      if ((nv === PAPR && life[j] === WET_PAPER) || ((nv === SPNG || nv === COTN) && life[j] > 0)) return false; // 젖은 종이·스펀지·솜은 안 탄다
      st.fuel = true;
      const [p, fl, ft, by] = FUEL_INFO.get(nv);
      // 마그네슘은 물·이산화탄소에서도 산소를 빼앗아 탄다
      if (Math.random() < p && (st.air || SELF_BURNING(nv))) {
        if (nv === SULF && Math.random() < SULF_TO_SO2) { world.set(j, SO2, 0, SO2_BURN_TEMP); return false; } // S + O₂ → SO₂
        world.set(j, FIRE, fl, ft ?? Math.max(temp[j], 800));
        if (CLEAN_FUELS.has(nv)) world.fireFueled[j] = CLEAN_FIRE;
        if (by) spawnBeside(world, j, by);
      }
    }
    return false;
  });
}

// 새 가연물: [옮겨붙을 확률, 불꽃 수명, 불꽃 온도(없으면 800), 타며 내는 것]
const FUEL_INFO = new Map([
  [PAPR, [0.45, 40, null, 0]],          // 종이: 순식간에 타고 재가 남는다
  [WAX, [0.03, 150, null, 0]],          // 양초: 천천히 오래 탄다
  [LWAX, [0.06, 120, null, 0]],
  [RUBR, [0.05, 160, null, SMOKE]],     // 고무: 검은 연기를 많이 낸다
  [ETOH, [0.40, 50, null, 0]],          // 에탄올: 연기 없이 탄다
  [SULF, [0.05, 80, null, SO2]],        // 황: 파란 불꽃으로 천천히 타며 이산화황
  [MAGN, [0.35, 70, 3000, 0]],          // 마그네슘: 3000°C 넘는 흰 불꽃
  [PHOS, [0.35, 50, null, SMOKE]],      // 인: 흰 연기(오산화인)
  [MOSS, [0.15, 80, null, 0]],
  [KAL, [0.15, 120, 900, 0]],
  [LITH, [0.12, 120, 900, 0]],         // 리튬: 붉은 불꽃
  [SUGR, [0.08, 90, null, 0]],          // 설탕: 녹으며 천천히 탄다
  [SPNG, [0.30, 50, null, SMOKE]],      // 스펀지(폴리우레탄): 빨리 타며 검은 연기
  [YEST, [0.10, 40, null, 0]],
  [FUNG, [0.15, 60, null, 0]],
  // 12/27 넷째
  [FLOR, [0.04, 60, null, SMOKE]],      // 쌓인 밀가루는 천천히 탄다(흩날리면 compounds2.js 분진 폭발)
  [FEPW, [0.10, 25, 1500, 0]],          // 철가루(강철솜): 불똥을 튀기며 탄다
  [CESM, [0.30, 80, 900, 0]],
  [GASO, [0.50, 40, null, SMOKE]],      // 휘발유: 순식간에 번진다
  [PLAS, [0.05, 160, null, SMOKE]],     // 플라스틱: 녹아 흐르며 검은 연기
  [MPLS, [0.08, 140, null, SMOKE]],
  [COTN, [0.60, 25, null, 0]],          // 솜: 눈 깜짝할 새 타 버린다
  [ALGA, [0.08, 60, null, 0]],
  [IVY, [0.15, 80, null, 0]],
  // 12/27 다섯째
  [GLYC, [0.05, 120, null, 0]],         // 글리세린: 끓는점이 높아 잘 안 붙지만 붙으면 오래 탄다
  [ACTN, [0.50, 40, null, 0]],          // 아세톤: 휘발유만큼 쉽게 붙는다
  [ACTC, [0.06, 200, null, 0]],         // 활성탄: 숯처럼 오래 벌겋게 탄다
  [CORK, [0.10, 100, null, SMOKE]],
  [STYR, [0.30, 60, null, SMOKE]],      // 스티로폼: 녹아내리며 검은 그을음
  [BAMB, [0.15, 100, null, 0]],
  [MUSH, [0.10, 60, null, 0]],
  [NCEL, [1.00, 5, 1500, 0]],           // 면화약: 번쩍 하고 연기·재 없이 사라진다
]);

/** j 옆 빈칸 하나에 v를 놓는다(타며 나오는 연기·기체). */
function spawnBeside(world, j, v) {
  eachNeighbor4(world, j % world.w, (j / world.w) | 0, (k) => {
    if (world.g[k] !== EMPTY) return false;
    world.set(k, v, v === SMOKE ? 120 : 0, Math.max(world.temp[k], 300));
    return true;
  });
}

export function firePhase(world) {
  const { w, g, life, temp, fireFueled } = world;
  if (world.counts[FIRE] === 0) return;
  for (const i of shuffle(collect(world, FIRE))) {
    if (g[i] !== FIRE) continue;
    const x = i % w, y = (i / w) | 0;
    const st = { air: hasNeighbor(world, x, y, feedsFire), oxygen: false, fuel: false };
    if (fireNeighbors(world, i, x, y, st)) continue;
    if (g[i] !== FIRE) continue;
    if (st.fuel && fireFueled[i] !== CLEAN_FIRE) fireFueled[i] = 1;
    if (st.oxygen && life[i] < 150 && Math.random() < 0.35) life[i] = Math.min(255, life[i] + 6);
    if (!st.fuel && y > 0 && g[i - w] === EMPTY && Math.random() < 0.45) {
      world.mv(i, i - w);
      continue;
    }
    if (y > 0 && g[i - w] === EMPTY && fireFueled[i] !== CLEAN_FIRE && Math.random() < 0.04) world.set(i - w, SMOKE, 100);
    let L = life[i];
    const smothered = !st.air && !st.oxygen;
    if (smothered) L = Math.max(0, L - 4); // 질식
    else if (L > 0) L -= 1;
    life[i] = L;
    if (L === 0) {
      const fueled = fireFueled[i];
      fireFueled[i] = 0;
      if (fueled === CLEAN_FIRE) { world.set(i, EMPTY, 0); continue; } // 깨끗한 불꽃은 그냥 사그라든다
      // 공기가 모자라 꺼지는 불(불완전 연소)은 일산화탄소를 남긴다: 2C + O₂ → 2CO
      if (fueled && smothered && Math.random() < SMOTHER_CO) { world.set(i, CO, 0, Math.max(temp[i], 200)); continue; }
      const r = Math.random();
      if (r < 0.30 && fueled) world.set(i, ASH, 0, Math.max(temp[i], 60));
      else if (r < 0.38 && fueled) world.set(i, CO2, 0, Math.max(temp[i], 200)); // C + O₂ → CO₂
      else if (r < 0.55) world.set(i, SMOKE, 80);
      else world.set(i, EMPTY, 0);
    }
  }
  for (let i = 0; i < g.length; i++) if (g[i] !== FIRE) fireFueled[i] = 0;
}

// ── TNT·배터리 폭발 ───────────────────────────────────────────────────
const NITG_SHOCK = 6;       // TNT(25)보다 훨씬 예민하다
const NITG_DETONATE = 218;
const NITG_RADIUS = 7;
const isAbsorbent = (v) => v === SAND || v === SOIL || v === ASH || v === SPNG;
export function explosivesPhase(world) {
  const { w, g, temp, pressure } = world;
  const touch = (v) => v === FIRE || v === LAVA || v === MOLT;
  for (const i of collect(world, TNT)) {
    if (g[i] !== TNT) continue;
    const x = i % w, y = (i / w) | 0;
    // 압력, 자연발화점, 불·용암, 그리고 전기 뇌관(전기 불꽃)
    if (pressure[i] > TNT_TRIGGER_PRESSURE || temp[i] >= 240
      || hasNeighbor(world, x, y, (v) => touch(v) || v === SPRK)) {
      world.explode(y, x, 6);
    }
  }
  for (const i of collect(world, BATT)) {
    if (g[i] !== BATT) continue;
    const x = i % w, y = (i / w) | 0;
    if (temp[i] >= BATT_EXPLODE_TEMP || hasNeighbor(world, x, y, touch)) world.explode(y, x, 4);
  }
  // 니트로글리세린: 작은 충격(압력)에도, 218°C에서도, 불꽃에 닿아도 TNT보다 세게 터진다
  if (world.counts[NITG] === 0) return;
  for (const i of collect(world, NITG)) {
    if (g[i] !== NITG) continue;
    const x = i % w, y = (i / w) | 0;
    // 규조토(모래·흙·재)나 스펀지에 스며든 니트로글리세린은 다이너마이트처럼 둔해진다
    const shock = hasNeighbor(world, x, y, isAbsorbent) ? TNT_TRIGGER_PRESSURE : NITG_SHOCK;
    if (pressure[i] > shock || temp[i] >= NITG_DETONATE
      || hasNeighbor(world, x, y, (v) => touch(v) || v === SPRK)) world.explode(y, x, NITG_RADIUS);
  }
}

// ── 식물 ──────────────────────────────────────────────────────────────
const PLANT_O2_PROB = 0.0006;
const PLANT_CO2_PROB = 0.05;
const PLANT_SALT_LIMIT = 40; // 이보다 짠 물에서는 자라지 못한다
const TOXIC_KILL = 0.03;
/** 반경 2칸 안에 물(뿌리 수분)과 재(비료)가 있는지. */
function scanRoots(world, x, y) {
  const { w, h, g } = world;
  let water = false, ash = false;
  for (let dy = -2; dy <= 2; dy++) {
    for (let dx = -2; dx <= 2; dx++) {
      if (!dx && !dy) continue;
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const v = g[ny * w + nx];
      if (v === WATER || v === MUD) water = true; // 진흙 속 물도 빨아들인다
      else if (v === ASH || v === SOIL) ash = true; // 재(칼륨)와 흙은 거름
    }
  }
  return { water, ash };
}

const GROW_UP = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const GROW_SIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function plantPhase(world) {
  const { w, h, g, life, temp } = world;
  if (world.counts[PLNT] === 0) return;
  const hasCO2 = world.counts[CO2] > 0;
  for (const i of collect(world, PLNT)) {
    if (g[i] !== PLNT) continue;
    const x = i % w, y = (i / w) | 0;
    // 염소·이산화황은 식물을 말려 죽인다
    if (Math.random() < TOXIC_KILL && hasNeighbor(world, x, y, (v) => v === CL2 || v === SO2)) {
      world.set(i, ASH, 0, temp[i]);
      continue;
    }
    const roots = scanRoots(world, x, y);
    life[i] = roots.water ? Math.min(255, life[i] + 4) : Math.max(0, life[i] - 1);
    if (temp[i] < 5 || life[i] < 30) continue;
    // 광합성: 가끔 위로 산소를 내보내고, 닿은 이산화탄소는 들이마셔 산소로 바꾼다
    if (y > 0 && g[i - w] === EMPTY && Math.random() < PLANT_O2_PROB) world.set(i - w, OXYGEN, 0, AMBIENT_TEMP);
    if (hasCO2 && Math.random() < PLANT_CO2_PROB) eachNeighbor4(world, x, y, (j) => {
      if (g[j] !== CO2) return false;
      world.set(j, OXYGEN, 0, temp[j]);
      return true;
    });
    // 재는 칼륨 비료: 근처에 있으면 더 잘 자란다
    if (Math.random() > (roots.ash ? ASH_GROW_BOOST : 0.005)) continue;
    const dirs = Math.random() < 0.7 ? GROW_UP : GROW_SIDE;
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const j = ny * w + nx;
      // 빈칸이나 맹물 속으로 자란다(물 속 싹은 물을 빨아들이며 수면 위로 올라온다)
      if (g[j] !== EMPTY && !(g[j] === WATER && life[j] < PLANT_SALT_LIMIT)) continue;
      world.set(j, PLNT, 100, AMBIENT_TEMP);
      break;
    }
  }
}

