// 12/27 다섯째 원소의 화학: 질산칼륨·염화칼슘·과망간산칼륨(결정·용액)·활성탄·아세톤(증기)·꿀·
// 오존·이산화질소·플루오린·아산화질소·플루오린화 크세논·스티로폼·백금·면화약, 전기 불꽃이 만드는 오존.
// 불 속의 산화제(질산칼륨·오존·아산화질소)와 새 연료는 reactions.js, 금속·석영·세라믹 녹기는 thermal.js,
// 크세논 방전은 compounds.js neon, 물고기·대나무·버섯·레이저·펌프는 life.js.
import {
  EMPTY, WATER, STEAM, ICE, SNOW, FIRE, SMOKE, OXYGEN, HYDR, ACID, ASH, COAL, SULF, GUNP, SALT, CL2, SO2,
  H2S, IODV, BRVP, RADN, GSVP, AMMO, SYRP, PERX, RUBR, GLAS, SAND, SPRK, EMBR, LAVA, MOLT, METL, WIRE, ALUM,
  NA, KAL, LITH, CESM, MAGN, ZINC, FEPW, GOLD, PLAT, NICK, METH, PROP, ACET, CO,
  IGNITE, TEMP_MAX, IS_CONDUCTOR,
  KNO3, CACL, KMNO, ACTC, GLYC, ACTN, HONY, O3, NO2, F2, N2O, XE, STYR, QRTZ, NCEL, KMNS, ACVP, XEFL, MPLS,
} from './elements.js';
import { eachNeighbor4, CLEAN_FIRE } from './reactions.js';
import { touches, emitBeside, isLiving } from './compounds.js';

const chance = (p) => Math.random() < p;
const isAirCell = (v) => v === EMPTY || v === OXYGEN;

// 질산칼륨: 숯·황과 맞닿으면 흑색화약(75:15:10), 400°C 넘으면 산소를 내며 분해(2KNO₃ → 2KNO₂ + O₂)
const BLACK_POWDER = 0.02;
const MIX_R = 2;                  // 이만큼 안에 숯과 황이 함께 있으면 섞인 것으로 본다
const KNO3_DECOMP = 400;
// 염화칼슘: 녹을 때 열을 내고(용해열 −81 kJ/mol) 얼음·눈을 녹인다(제설제), 습기를 빨아들인다
const CACL_BRINE = 255;
const CACL_DISSOLVE = 0.05, CACL_HEAT = 30;
const CACL_THAW = 0.2;
const CACL_SOAK = 3;              // 수증기를 이만큼 빨아들이면 스스로 녹아 소금물이 된다(조해)
// 과망간산칼륨: 아주 진한 보라색이라 조금만 녹아도 넓게 물든다(life = 농도)
const KMN_DISSOLVE = 0.05;        // 물에 닿은 결정이 둘레 물을 물들이는 확률(가라앉으며 보랏빛 꼬리를 남긴다)
const KMN_STRONG = 8;
const KMN_MASS = 8;               // 결정 한 칸이 이만큼 물들이면 다 녹는다
const KMN_SPREAD = 0.05;
const KMN_STIR = 0.2;
const KMN_DECOMP = 240;           // 2KMnO₄ → K₂MnO₄ + MnO₂ + O₂
const KMN_GLYC_RATE = 0.5;        // 글리세린에 닿아 있는 동안 쌓이는 반응 진행(life)
const KMN_GLYC_FIRE = 200;        // 진행이 이만큼(몇 초) 쌓이면 저절로 불붙는다
// 활성탄: 구멍이 많아 냄새·독한 기체를 빨아들인다
const ACTC_CAP = 12;
const ACTC_ADSORB = 0.3;
const isAdsorbed = (v) => v === CL2 || v === BRVP || v === H2S || v === IODV || v === SO2 || v === NO2
  || v === RADN || v === ACVP || v === GSVP || v === AMMO;
// 아세톤: 56°C에 끓고 상온에서도 빨리 날아간다, 스티로폼(폴리스타이렌)을 녹인다
const ACTN_BOIL = 56, ACTN_EVAP = 0.004;
const ACTN_STYRO = 0.2;
const ACTN_MIX = 0.1;
const STYRO_GOO = 0.15;           // 녹은 스티로폼 가운데 끈적한 덩어리로 남는 몫(나머지는 공기였다)
const STYRO_SHRINK = 100;         // 이 온도를 넘으면 거품이 꺼지며 오그라든다
// 꿀
const HONEY_DILUTE = 0.01;
const HONEY_CARAMEL = 160;
// 오존: 상온에서도 천천히(가열하면 빨리) 산소로 돌아가고, 고무를 삭게 하고 생물을 죽인다
const O3_DECAY = 0.0004, O3_HOT = 100, O3_HOT_DECAY = 0.05;
const O3_ATTACK = 0.03;
const SPARK_OZONE = 0.08;         // 전기 불꽃이 산소를 오존으로(3O₂ → 2O₃)
// 이산화질소: 물에 녹아 질산(3NO₂ + H₂O → 2HNO₃ + NO)
const NO2_DISSOLVE = 0.05;
// 아산화질소: 575°C 넘으면 질소와 산소로 갈라진다
const N2O_DECOMP = 575;
// 플루오린: 가장 센 산화제. 유리를 삭이고 물에서 산소를 빼앗고 가연물·금속 가루를 저절로 태운다.
// 니켈·구리·쇠·알루미늄 덩어리는 겉에 플루오린화물 막이 생겨 버틴다(플루오린을 담는 통은 니켈)
const F2_REACT = 0.4;
const F2_FLAME = 1500;
const F2_HOT_METAL = 300;         // 이보다 뜨거운 쇠·구리·알루미늄·금·백금은 막이 못 버티고 탄다
const F2_NICKEL = 600;            // 니켈은 이만큼 뜨거워야 탄다
const F2_XENON = 0.05;            // Xe + F₂ → XeF₂ (빛이나 열을 받으면)
const F2_SALT = 0.05;             // 2NaCl + F₂ → 2NaF + Cl₂
const XEFL_WATER = 0.05;          // 2XeF₂ + 2H₂O → 2Xe + O₂ + 4HF
// 백금: 수소와 공기를 불씨 없이 태우고(되베라이너 램프) 그 열로 달아오른다
const PT_H2 = 0.3, PT_HEAT = 200, PT_MAX = 1100;
const PT_LIGHT = 500;             // 백금이 이만큼 달면 수소가 불꽃을 내며 탄다
const PT_FLAME_LIFE = 14;
// 면화약: 170°C에 불붙고 산소가 없어도 순식간에 탄다
const NCEL_IGNITE = 170;

const isWaterLike = (v) => v === WATER || v === ICE || v === SNOW || v === STEAM;
const isGlassy = (v) => v === GLAS || v === QRTZ || v === SAND;
const isMetalPowder = (v) => v === NA || v === KAL || v === LITH || v === CESM || v === MAGN || v === ZINC || v === FEPW;
const isFuelGas = (v) => v === METH || v === PROP || v === ACET || v === CO || v === H2S || v === AMMO || v === GSVP || v === ACVP;
const isFluorineFuel = (v) => IGNITE[v] > 0 || isLiving(v) || v === COAL || v === ACTC || v === SULF || v === HONY || isFuelGas(v);
/** 플루오린이 태우는 금속 덩어리: 막이 버티는 온도. 없으면 막 없이 탄다. */
const passivates = (v) => (v === NICK ? F2_NICKEL : v === METL || v === WIRE || v === ALUM || v === GOLD || v === PLAT ? F2_HOT_METAL : 0);

function burnInFluorine(world, j) {
  world.set(j, FIRE, 30, Math.max(world.temp[j], F2_FLAME));
}

function potassiumNitrate(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= KNO3_DECOMP && chance(0.01)) { world.set(i, ASH, 0, temp[i]); emitBeside(world, i, OXYGEN, temp[i]); return; }
  if (!chance(BLACK_POWDER)) return;
  let coal = -1, sulfur = false;
  for (let dy = -MIX_R; dy <= MIX_R; dy++) for (let dx = -MIX_R; dx <= MIX_R; dx++) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= world.w || ny < 0 || ny >= world.h) continue;
    const v = g[ny * world.w + nx];
    if (v === COAL || v === ACTC) coal = ny * world.w + nx;
    else if (v === SULF) sulfur = true;
  }
  if (coal < 0 || !sulfur) return;
  world.set(i, GUNP, 0, temp[i]);
  world.set(coal, GUNP, 0, temp[coal]);
}

function calciumChloride(world, i, x, y) {
  const { g, life, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v === ICE || v === SNOW) && chance(CACL_THAW)) {
      world.set(j, WATER, CACL_BRINE, Math.max(temp[j], -5));
      return false;
    }
    if (v === STEAM && chance(0.3)) {
      world.set(j, EMPTY, 0);
      life[i]++;
      return false;
    }
    if (v === WATER && chance(CACL_DISSOLVE)) {
      world.set(i, WATER, CACL_BRINE, Math.min(TEMP_MAX, temp[i] + CACL_HEAT));
      temp[j] = Math.min(TEMP_MAX, temp[j] + CACL_HEAT / 2);
      return true;
    }
    return false;
  });
  if (g[i] === CACL && life[i] >= CACL_SOAK) world.set(i, WATER, CACL_BRINE, temp[i]);
}

function permanganate(world, i, x, y) {
  const { g, life, temp } = world;
  if (temp[i] >= KMN_DECOMP && chance(0.01)) { world.set(i, ASH, 0, temp[i]); emitBeside(world, i, OXYGEN, temp[i]); return; }
  let glycerin = false;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === GLYC) glycerin = true;
    else if (v === WATER && chance(KMN_DISSOLVE)) {
      world.set(j, KMNS, KMN_STRONG, temp[j]);
      if (++life[i] >= KMN_MASS) world.set(i, KMNS, KMN_STRONG, temp[i]);
      return true;
    }
    return false;
  });
  if (g[i] !== KMNO || !glycerin) return;
  // 14KMnO₄ + 4C₃H₅(OH)₃ → … 처음에는 조용하다가 반응열이 쌓이면 연기를 내며 저절로 불붙는다
  if (chance(KMN_GLYC_RATE)) life[i] = Math.min(255, life[i] + 1);
  if (life[i] > KMN_GLYC_FIRE / 2 && chance(0.02)) emitBeside(world, i, SMOKE, temp[i] + 100);
  if (life[i] < KMN_GLYC_FIRE) { temp[i] = Math.max(temp[i], 22 + life[i]); return; }
  world.set(i, FIRE, 80, 1200);
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === GLYC || g[j] === KMNO) world.set(j, FIRE, 80, 1200);
    return false;
  });
}

/** 과망간산칼륨 용액: 진한 칸이 맞닿은 물을 물들이며 농도를 나눠 주고, 물과 섞여 퍼진다. */
function permanganateSolution(world, i, x, y) {
  const { g, life, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === PERX && chance(0.1)) {         // 과산화수소를 산소로 분해하며 색이 빠진다
      world.set(j, OXYGEN, 0, temp[j] + 20);
      if (--life[i] <= 0) world.set(i, WATER, 0, temp[i]);
      return true;
    }
    if (v !== WATER) return false;
    if (life[i] > 1 && chance(KMN_SPREAD)) {
      const give = life[i] >> 1;
      world.set(j, KMNS, give, temp[j]);
      life[i] -= give;
      return true;
    }
    if (chance(KMN_STIR)) { world.sw(i, j); return true; }
    return false;
  });
}

function activatedCarbon(world, i, x, y) {
  const { g, life } = world;
  if (life[i] >= ACTC_CAP) return;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === O3 && chance(ACTC_ADSORB)) { world.set(j, OXYGEN, 0); return false; } // 오존은 숯 겉에서 산소로 분해된다
    if (!isAdsorbed(v) || !chance(ACTC_ADSORB)) return false;
    world.set(j, EMPTY, 0);
    return ++life[i] >= ACTC_CAP;
  });
}

function acetone(world, i, x, y) {
  const { g, temp, w } = world;
  if (touches(world, i, (v) => v === WATER) && chance(ACTN_MIX)) { world.set(i, WATER, 0, temp[i]); return; } // 물과 섞여 녹아든다
  if (temp[i] >= ACTN_BOIL ? chance(0.05) : (y > 0 && isAirCell(g[i - w]) && chance(ACTN_EVAP))) {
    world.set(i, ACVP, 0, temp[i]);
    return;
  }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== STYR || !chance(ACTN_STYRO)) return false;
    world.set(j, chance(STYRO_GOO) ? MPLS : EMPTY, 0, temp[j]);
    return false;
  });
}

function styrofoam(world, i) {
  if (world.temp[i] >= STYRO_SHRINK && chance(0.05)) world.set(i, chance(STYRO_GOO) ? MPLS : EMPTY, 0, world.temp[i]);
}

function honey(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] >= HONEY_CARAMEL && chance(0.01)) { world.set(i, COAL, 0, temp[i]); emitBeside(world, i, STEAM, temp[i]); return; }
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || !chance(HONEY_DILUTE)) return false;
    world.set(j, SYRP, 0, temp[j]);
    world.set(i, SYRP, 0, temp[i]);
    return true;
  });
}

function ozone(world, i, x, y) {
  const { g, temp } = world;
  if (chance(temp[i] >= O3_HOT ? O3_HOT_DECAY : O3_DECAY)) { world.set(i, OXYGEN, 0, temp[i]); return; }
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((v !== RUBR && !isLiving(v)) || !chance(O3_ATTACK)) return false;
    world.set(j, ASH, 0, temp[j]);           // 고무는 갈라져 부스러지고 생물은 죽는다
    world.set(i, OXYGEN, 0, temp[i]);
    return true;
  });
}

function nitrogenDioxide(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || !chance(NO2_DISSOLVE)) return false;
    world.set(j, ACID, 0, temp[j]);
    world.set(i, EMPTY, 0);
    return true;
  });
}

function nitrousOxide(world, i) {
  if (world.temp[i] >= N2O_DECOMP && chance(0.05)) world.set(i, chance(0.33) ? OXYGEN : EMPTY, 0, world.temp[i]);
}

/** 플루오린 한 칸: 맞닿은 것 하나와 반응하고 대개 그 자리에서 없어진다. */
function fluorine(world, i, x, y) {
  const { g, temp } = world;
  if (!chance(F2_REACT)) return;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === HYDR) {                         // H₂ + F₂ → 2HF: 어둠 속에서도 폭발한다
      world.set(j, FIRE, 10, 2000);
      world.explode(y, x, 2);
      return true;
    }
    if (isWaterLike(v)) { world.set(j, ACID, 0, temp[j] + 30); world.set(i, OXYGEN, 0, temp[i]); return true; }
    if (isGlassy(v)) { world.set(j, EMPTY, 0); world.set(i, EMPTY, 0); return true; } // SiO₂ + 2F₂ → SiF₄↑ + O₂
    if (v === XE) { if (chance(F2_XENON)) { world.set(j, XEFL, 0, temp[j]); world.set(i, EMPTY, 0); } return true; }
    if (v === SALT) { if (chance(F2_SALT)) world.set(i, CL2, 0, temp[i]); return true; }
    if (isMetalPowder(v) || isFluorineFuel(v)) { burnInFluorine(world, j); world.set(i, EMPTY, 0); return true; }
    const film = passivates(v);
    if (film > 0) {
      if (temp[j] < film) return false;      // 플루오린화물 막이 지켜 준다
      burnInFluorine(world, j); world.set(i, EMPTY, 0); return true;
    }
    if (IS_CONDUCTOR[v]) { burnInFluorine(world, j); world.set(i, EMPTY, 0); return true; } // 납·은·주석·텅스텐 등
    return false;
  });
}

function xenonFluoride(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || !chance(XEFL_WATER)) return false;
    world.set(j, ACID, 0, temp[j]);
    world.set(i, XE, 0, temp[i]);
    return true;
  });
}

function platinum(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== HYDR || !chance(PT_H2)) return false;
    if (!touches(world, j, isAirCell)) return false;
    if (temp[i] >= PT_LIGHT) {                // 벌겋게 달아오른 백금이 수소 줄기에 불을 붙인다
      world.set(j, FIRE, PT_FLAME_LIFE, 1100);
      world.fireFueled[j] = CLEAN_FIRE;
    } else world.set(j, STEAM, 200, Math.min(TEMP_MAX, temp[j] + 200)); // 2H₂ + O₂ → 2H₂O, 불꽃 없이
    temp[i] = Math.min(PT_MAX, temp[i] + PT_HEAT);
    return true;
  });
}

const isNcelIgniter = (v) => v === FIRE || v === SPRK || v === EMBR || v === LAVA || v === MOLT;
function guncotton(world, i) {
  if (world.temp[i] < NCEL_IGNITE && !touches(world, i, isNcelIgniter)) return;
  world.set(i, FIRE, 5, F2_FLAME);
  world.fireFueled[i] = CLEAN_FIRE;
}

/** 전기 불꽃 둘레의 산소가 오존이 된다(번개 뒤의 냄새, 오존 발생기). */
function sparkOzone(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === OXYGEN && chance(SPARK_OZONE)) world.set(j, O3, 0, temp[j]);
    return false;
  });
}

const HANDLERS = new Map([
  [KNO3, potassiumNitrate], [CACL, calciumChloride], [KMNO, permanganate], [KMNS, permanganateSolution],
  [ACTC, activatedCarbon], [ACTN, acetone], [STYR, styrofoam], [HONY, honey], [O3, ozone], [NO2, nitrogenDioxide],
  [N2O, nitrousOxide], [F2, fluorine], [XEFL, xenonFluoride], [PLAT, platinum], [NCEL, guncotton],
]);
const ACTIVE = new Uint8Array(256);
for (const v of HANDLERS.keys()) ACTIVE[v] = 1;
ACTIVE[SPRK] = 1;
const sparkMatters = (c) => c[SPRK] > 0 && c[OXYGEN] > 0;

export function compounds3Phase(world) {
  const c = world.counts;
  let any = 0;
  for (const v of HANDLERS.keys()) any += c[v];
  if (any === 0 && !sparkMatters(c)) return;
  world.tick++; // 용액이 물과 자리를 바꿀 때 같은 틱에 두 번 움직이지 않게
  const withSpark = sparkMatters(c);
  const { w, g, stamp } = world;
  const i0 = Math.max(0, world.rowMin) * w;
  const i1 = Math.min(g.length, (world.rowMax + 1) * w);
  const cells = [];
  for (let i = i0; i < i1; i++) if (ACTIVE[g[i]] === 1) cells.push(i);
  for (const i of cells) {
    const v = g[i];
    if (stamp[i] === world.tick) continue;
    if (v === SPRK) { if (withSpark) sparkOzone(world, i, i % w, (i / w) | 0); continue; }
    const fn = HANDLERS.get(v);
    if (fn) fn(world, i, i % w, (i / w) | 0);
  }
}

