// 12/27 넷째 원소의 화학: 탄화칼슘·황산구리(결정·용액)·밀가루·아연·철가루·질산암모늄·세슘·식초·휘발유·
// 브로민(액체·증기)·일산화탄소·황화수소·라돈·석회암·흑요석·플라스틱·솜·갈륨·티타늄.
// 가연성 기체(아세틸렌·일산화탄소·황화수소·휘발유 증기)가 타는 것은 reactions.js hydrogenPhase,
// 녹은 아연·티타늄·철가루는 thermal.js, 세슘과 물은 chemistry.js 알칼리 처리.
import {
  EMPTY, WATER, STEAM, FIRE, SMOKE, OXYGEN, ICE, SNOW, ACID, GLAS, ASH, CEMT, LIME, SODA, BLCH, RUST, METL, WIRE,
  MAGN, SULF, HYDR, NITR, CO2, SO2, CL2, HELI, COAL, GRPH, LAVA, MOLT, SPRK, OIL, ALUM, PHOS, NA, KAL, LITH, URAN,
  SALT, SYRP, ELEMENT_BY_ID, TEMP_MAX, NEUTRAL_SALT,
  CAC2, CUSO, FLOR, ZINC, FEPW, AMNT, CESM, VNGR, GASO, BROM, CUSL, MPLS, LGAL,
  CO, H2S, RADN, GSVP, BRVP, ACET, LMST, OBSD, PLAS, COTN, GALL, TITN, EMBR,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';
import { touches, emitBeside, countAround, isLiving, soakUp, SLAKED } from './compounds.js';

const SALT_LIFE = ELEMENT_BY_ID.get(SALT).initialLife;
const SALINITY_MAX = 255;
const is = (v) => (u) => u === v;
const isIgniterLike = (v) => v === FIRE || v === EMBR || v === SPRK || v === LAVA || v === MOLT;
const isAirCell = (v) => v === EMPTY || v === OXYGEN;

// 탄화칼슘: CaC₂ + 2H₂O → C₂H₂ + Ca(OH)₂ (카바이드 등)
const CARBIDE_WATER = 0.15;
const CARBIDE_PORE = 24;         // 소석회는 구멍이 많아 이만큼 쌓인 층 위의 물도 스며 내려와 반응한다
const isWaterLike = (v) => v === WATER || v === VNGR || v === ACID || v === ICE || v === SNOW || v === CUSL || v === SYRP;
// 황산구리
const CUSO_DRY = 150;            // 파란 결정(오수화물)이 물을 잃고 하얀 무수물이 되는 온도
const CUSO_ANHYDROUS = 1;
const CUSO_DISSOLVE = 0.03;
const CUSL_MIX = 0.25;
const CU_DEPOSIT = 0.002;         // 쇠·아연이 용액 속 구리를 밀어내 겉에 구리가 입혀지는 속도
// 밀가루
const DUST_AIR = 5;              // 둘레 8칸 중 이만큼이 공기면 흩날리는 가루(분진)
const DUST_BLAST = 3;
// 아연·철가루
const ZINC_SULFUR_T = 400;
const IRON_POWDER_RUST = 0.0008; // 덩어리 쇠보다 겉넓이가 넓어 빨리 녹슨다
// 질산암모늄
const AN_DISSOLVE = 0.1;
const AN_COOL = 12;              // 녹으며 열을 빼앗는다(흡열 용해, 냉찜질 팩)
const AN_SALT = 60;
const AN_DECOMP = 210;           // NH₄NO₃ → N₂O + 2H₂O
const AN_SHOCK = 30;             // 뇌관(다른 폭약)의 압력으로만 터진다
const AN_SHOCK_FUEL = 15;        // 기름·휘발유를 머금으면 더 예민하다(ANFO)
const AN_MASS = 6, AN_MASS_T = 300, AN_MASS_PROB = 0.004; // 큰 더미가 불 속에서 오래 달궈지면 터진다
const AN_RADIUS = 7;
// 세슘: 공기에 닿으면 저절로 불붙는다(석유나 아르곤 속에 보관)
const CS_AIR = 0.002, CS_O2 = 0.1;
// 식초(아세트산 5%)
const VINEGAR_SODA = 0.4;
const VINEGAR_SLOW = 0.02;
const VINEGAR_SALT = 20;
// 휘발유: 상온에서도 증발하고, 무거운 증기가 바닥을 따라 흐른다
const GASO_EVAP = 0.002, GASO_BOIL = 90;
// 브로민: 59°C에 끓고 상온에서도 붉은 증기가 피어오른다
const BROM_BOIL = 59, BROM_EVAP = 0.01, BROM_CONDENSE = 0.004, BROM_CONDENSE_T = 50;
const BROM_ALUM = 0.004;          // 알루미늄 조각이 브로민 속에서 불꽃을 튀기며 삭는 빠르기
// 라돈: α붕괴(알파 입자 = 헬륨 원자핵). 실제 반감기 3.8일을 줄였다
const RADON_DECAY = 0.0008;
const URAN_RADON = 0.00004;      // 우라늄 붕괴 사슬에서 라돈이 조금씩 새어 나온다
// 석회암·흑요석·플라스틱·갈륨·티타늄
const CALCINE = 825;             // CaCO₃ → CaO + CO₂ (석회 가마)
const OBSD_MELT = 1000;
const PLAS_MELT = 130, PLAS_FREEZE = 120, PLAS_PYRO = 400;
const COTTON_CAP = 6;
const GA_MELT = 29.8, GA_FREEZE = 29, GA_FREEZE_PROB = 0.005; // 갈륨은 잘 과냉각된다
const GA_EAT_AL = 0.01;          // 액체 갈륨이 알루미늄 결정 사이로 스며 녹여 버린다
const TI_BURN = 1200;            // 달군 티타늄은 순산소 속에서 눈부시게 탄다
const BOUDOUARD = 900;           // C + CO₂ → 2CO
const H2S_FORM = 300;            // H₂ + S → H₂S

function carbide(world, i, x, y) {
  const { g, life, temp, w } = world;
  const react = (j) => {
    world.set(j, ACET, 0, Math.min(TEMP_MAX, temp[j] + 40));
    world.set(i, LIME, SLAKED, Math.min(TEMP_MAX, temp[i] + 60));
  };
  if (Math.random() >= CARBIDE_WATER) return;
  const touching = eachNeighbor4(world, x, y, (j) => {
    if (!isWaterLike(g[j])) return false;
    react(j);
    return true;
  });
  if (touching) return;
  for (let j = i - w, d = 0; j >= 0 && d < CARBIDE_PORE; j -= w, d++) {
    if (g[j] === LIME && life[j] === SLAKED) continue;
    if (isWaterLike(g[j])) react(j);
    return;
  }
}

/** 황산구리 결정: 데우면 하얀 무수물, 물이 닿으면 다시 파래지며 열, 물에 녹아 파란 용액. */
function copperSulfate(world, i, x, y) {
  const { g, life, temp } = world;
  if (life[i] !== CUSO_ANHYDROUS && temp[i] >= CUSO_DRY) {
    if (Math.random() < 0.05) { life[i] = CUSO_ANHYDROUS; emitBeside(world, i, STEAM, temp[i]); }
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v !== WATER && v !== STEAM) return false;
    if (life[i] === CUSO_ANHYDROUS) {
      if (temp[i] >= CUSO_DRY) return false;
      life[i] = 0;
      temp[i] = Math.min(TEMP_MAX, temp[i] + 30);
      if (v === STEAM || Math.random() < 0.3) world.set(j, EMPTY, 0, temp[j]);
      return true;
    }
    if (v !== WATER || Math.random() >= CUSO_DISSOLVE) return false;
    world.set(i, CUSL, 0, temp[i]);
    world.set(j, CUSL, 0, temp[j]);
    return true;
  });
}

/** 황산구리 용액: 쇠·아연을 넣으면 겉에 구리가 입혀지고 용액이 옅어진다. 졸이면 파란 결정. */
function copperSolution(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= 100 && Math.random() < 0.05) {
    world.set(i, CUSO, 0, temp[i]);
    emitBeside(world, i, STEAM, temp[i]);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v === METL || v === FEPW || v === ZINC) && Math.random() < CU_DEPOSIT * (v === METL ? 1 : 3)) {
      world.set(j, WIRE, 0, temp[j]);              // Fe + CuSO₄ → FeSO₄ + Cu
      world.set(i, WATER, NEUTRAL_SALT, temp[i]);
      return true;
    }
    if (v === WATER && Math.random() < CUSL_MIX) { world.sw(i, j); return true; } // 퍼져 섞인다
    return false;
  });
}

function countAir8(world, x, y) {
  const { w, h, g } = world;
  let n = 0;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((dx || dy) && nx >= 0 && nx < w && ny >= 0 && ny < h && isAirCell(g[ny * w + nx])) n++;
    }
  }
  return n;
}

/** 밀가루: 쌓인 것은 천천히 타지만, 공기 속에 흩날린 가루는 불꽃에 한꺼번에 터진다(분진 폭발). */
function flour(world, i, x, y) {
  if (!touches(world, i, isIgniterLike)) return;
  if (countAir8(world, x, y) >= DUST_AIR) world.explode(y, x, DUST_BLAST);
}

/** 아연: 황과 섞어 불을 대면 흰 연기를 뿜으며 격렬히 탄다(Zn + S → ZnS). 반응열이 옆 아연을 달궈 번진다. */
const ZINC_SULFUR_HEAT = 700;
function zinc(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (temp[i] < ZINC_SULFUR_T && !touches(world, i, isIgniterLike)) return;
  const reacted = eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== SULF) return false;
    world.set(j, SMOKE, 120, 1200);
    return true;
  });
  if (!reacted) return;
  world.set(i, FIRE, 25, 1500);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h) temp[ny * w + nx] = Math.max(temp[ny * w + nx], ZINC_SULFUR_HEAT);
    }
  }
}

function ironPowder(world, i) {
  if (Math.random() < IRON_POWDER_RUST && touches(world, i, is(WATER))) world.set(i, RUST, 0, world.temp[i]);
}

/** 질산암모늄: 물에 녹으며 차가워지고, 210°C 넘으면 분해되며, 뇌관이나 큰 화재에서만 터진다. */
function ammoniumNitrate(world, i, x, y) {
  const { g, life, temp, pressure } = world;
  const fuel = touches(world, i, (v) => v === OIL || v === GASO);
  if (pressure[i] >= (fuel ? AN_SHOCK_FUEL : AN_SHOCK)) { world.explode(y, x, AN_RADIUS); return; }
  if (temp[i] >= AN_DECOMP) {
    if (temp[i] >= AN_MASS_T && countAround(world, x, y, AMNT) >= AN_MASS && Math.random() < AN_MASS_PROB) {
      world.explode(y, x, AN_RADIUS + 2);
      return;
    }
    if (Math.random() < 0.02) world.set(i, Math.random() < 0.5 ? STEAM : NITR, 200, temp[i]);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || Math.random() >= AN_DISSOLVE) return false;
    life[j] = Math.min(SALINITY_MAX, life[j] + AN_SALT);
    temp[j] = Math.max(-15, temp[j] - AN_COOL);
    world.set(i, EMPTY, 0, temp[i]);
    return true;
  });
}

function cesium(world, i) {
  const p = touches(world, i, is(OXYGEN)) ? CS_O2 : touches(world, i, is(EMPTY)) ? CS_AIR : 0;
  if (Math.random() < p) world.set(i, FIRE, 60, 900);
}

const isBaseLike = (v) => v === ASH || v === LIME || v === CEMT;

/** 식초: 베이킹소다·석회암과 거품, 녹을 벗겨 내고, 표백제와 섞이면 염소가 나온다. */
function vinegar(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= 100 && Math.random() < 0.05) { world.set(i, STEAM, 200, temp[i]); return; }
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    const r = Math.random();
    if (v === SODA && r < VINEGAR_SODA) { // NaHCO₃ + CH₃COOH → CH₃COONa + H₂O + CO₂
      world.set(j, CO2, 0, temp[j]);
      world.set(i, WATER, VINEGAR_SALT, temp[i]);
      emitBeside(world, j, CO2, temp[j]);
      return true;
    }
    if (v === WATER) {
      if (r < 0.05) world.sw(i, j); // 물과 섞인다
      return r < 0.05;
    }
    if (r >= VINEGAR_SLOW) return false;
    // 약한 산이라 천천히: 석회암은 거품, 녹은 벗겨지고, 염기는 중화, 표백제는 염소, 마그네슘·아연은 수소
    let product = -1;
    if (v === LMST) product = CO2;
    else if (v === RUST || isBaseLike(v)) product = WATER;
    else if (v === BLCH) product = CL2;
    else if (v === MAGN || v === ZINC) product = HYDR;
    if (product < 0) return false;
    world.set(j, product, product === WATER ? VINEGAR_SALT : 0, temp[j]);
    world.set(i, WATER, VINEGAR_SALT, temp[i]);
    return true;
  });
}

function gasoline(world, i, x, y) {
  const t = world.temp[i];
  const p = t >= GASO_BOIL ? 0.05 : GASO_EVAP * (1 + Math.max(0, t - 22) / 20);
  if (Math.random() >= p) return;
  const out = eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== EMPTY) return false;
    world.set(j, GSVP, 0, t);
    return true;
  });
  if (out && Math.random() < 0.5) world.set(i, EMPTY, 0, t);
}

/** 브로민(액체·증기) 공통: 알칼리 금속과 소금+불꽃, 알루미늄은 물 없이도 불타고, 생물을 죽인다. */
function bromineContact(world, i, x, y) {
  const { g, temp } = world;
  return eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v === NA || v === KAL || v === LITH || v === CESM) && Math.random() < 0.2) {
      world.set(j, SALT, SALT_LIFE, Math.min(TEMP_MAX, temp[j] + 300));
      world.set(i, FIRE, 20, 800);
      return true;
    }
    if (v === ALUM && Math.random() < BROM_ALUM) { // 2Al + 3Br₂ → 2AlBr₃
      world.set(j, FIRE, 60, 900);
      world.set(i, BRVP, 0, 400);
      return true;
    }
    if (v === PHOS && Math.random() < 0.2) { world.set(j, FIRE, 50, 800); return true; }
    if (isLiving(v) && Math.random() < 0.05) world.set(j, ASH, 0, temp[j]);
    return false;
  });
}

function bromine(world, i, x, y) {
  if (bromineContact(world, i, x, y)) return;
  const t = world.temp[i];
  const evap = t >= BROM_BOIL ? 0.1 : touches(world, i, is(EMPTY)) ? BROM_EVAP : 0;
  if (Math.random() < evap) world.set(i, BRVP, 0, t);
}

function bromineVapor(world, i, x, y) {
  if (bromineContact(world, i, x, y)) return;
  const t = world.temp[i];
  // 액면이나 차가운 유리벽에 닿으면 다시 맺힌다(환류)
  if (t < BROM_CONDENSE_T && Math.random() < BROM_CONDENSE && touches(world, i, (v) => v === BROM || v === GLAS)) world.set(i, BROM, 0, t);
  else if (t < 0 && Math.random() < 0.05) world.set(i, BROM, 0, t);
}

/** 이산화탄소: 벌겋게 달군 숯·흑연을 지나며 일산화탄소가 된다. */
function boudouard(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if ((g[j] !== COAL && g[j] !== GRPH) || temp[j] < BOUDOUARD || Math.random() >= 0.05) return false;
    world.set(i, CO, 0, temp[j]);
    return true;
  });
}

/** 황화수소 + 이산화황 → 황 + 물(클라우스 반응): 노란 황 가루가 내려앉는다. */
function hydrogenSulfide(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== SO2 || Math.random() >= 0.05) return false;
    world.set(i, SULF, 0, temp[i]);
    world.set(j, WATER, 0, temp[j]);
    return true;
  });
}

function hotSulfur(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] < H2S_FORM) return;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== HYDR || Math.random() >= 0.05) return false;
    world.set(j, H2S, 0, temp[j]);
    return true;
  });
}

function radon(world, i) {
  if (Math.random() < RADON_DECAY) world.set(i, HELI, 0, world.temp[i] + 5);
}

function uraniumRadon(world, i) {
  if (Math.random() < URAN_RADON) emitBeside(world, i, RADN, world.temp[i]);
}

function limestone(world, i) {
  const t = world.temp[i];
  if (t < CALCINE || Math.random() >= 0.01) return;
  world.set(i, LIME, 0, t);
  emitBeside(world, i, CO2, t);
}

function obsidian(world, i) {
  if (world.temp[i] >= OBSD_MELT && Math.random() < 0.02) world.set(i, LAVA, 0, world.temp[i]);
}

function plastic(world, i) {
  if (world.temp[i] >= PLAS_MELT && Math.random() < 0.1) world.set(i, MPLS, 0, world.temp[i]);
}

/** 녹은 플라스틱: 식으면 굳고, 너무 달구면 검은 연기로 분해된다. */
function moltenPlastic(world, i) {
  const t = world.temp[i];
  if (t < PLAS_FREEZE) { if (Math.random() < 0.05) world.set(i, PLAS, 0, t); return; }
  if (t >= PLAS_PYRO && Math.random() < 0.01 && touches(world, i, isAirCell)) world.set(i, SMOKE, 120, t);
}

function gallium(world, i) {
  if (world.temp[i] >= GA_MELT && Math.random() < 0.2) world.set(i, LGAL, 0, world.temp[i]);
}

function liquidGallium(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] < GA_FREEZE) { if (Math.random() < GA_FREEZE_PROB) world.set(i, GALL, 0, temp[i]); return; }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== ALUM || Math.random() >= GA_EAT_AL) return false;
    world.set(j, LGAL, 0, temp[j]);
    return true;
  });
}

function titanium(world, i) {
  if (world.temp[i] >= TI_BURN && Math.random() < 0.05 && touches(world, i, is(OXYGEN))) world.set(i, FIRE, 60, 3000);
}

const HANDLERS = new Map([
  [CAC2, carbide], [CUSO, copperSulfate], [CUSL, copperSolution], [FLOR, flour], [ZINC, zinc],
  [FEPW, ironPowder], [AMNT, ammoniumNitrate], [CESM, cesium], [VNGR, vinegar], [GASO, gasoline],
  [BROM, bromine], [BRVP, bromineVapor], [CO2, boudouard], [H2S, hydrogenSulfide], [SULF, hotSulfur],
  [RADN, radon], [URAN, uraniumRadon], [LMST, limestone], [OBSD, obsidian], [PLAS, plastic],
  [MPLS, moltenPlastic], [COTN, (w, i, x, y) => soakUp(w, i, x, y, COTTON_CAP)], [GALL, gallium],
  [LGAL, liquidGallium], [TITN, titanium],
]);
const ACTIVE = new Uint8Array(256);
for (const v of HANDLERS.keys()) ACTIVE[v] = 1;

export function compounds2Phase(world) {
  const c = world.counts;
  let any = 0;
  for (const v of HANDLERS.keys()) any += c[v];
  if (any === 0) return;
  world.tick++; // 식초·황산구리 용액이 물과 자리를 바꿀 때 같은 틱에 두 번 움직이지 않게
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
