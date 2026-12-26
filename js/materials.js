// 12/26에 더한 원소의 반응: 염소·이산화황, 흙·진흙, 이끼, 마그네슘, 에탄올, 장치(복제기·블랙홀).
import {
  EMPTY, WATER, ICE, STONE, WOOD, ACID, SALT, HYDR, FIRE, SOIL, MUD, MOSS, MAGN, ETOH, NA, KAL,
  CL2, SO2, BRCK, CLNE, VOID, SPRK, NEUT, IS_DEVICE, ELEMENT_BY_ID, TEMP_MAX,
  STEAM, PHOS, METL, SEED, ASH, SMOKE, OXYGEN, GOLD, ALUM, HG, RUST, MOLT, CO2,
  IS_GRAV, IS_LIQUID, IS_GAS, AMALGAM, PAPR, WET_PAPER, FUNG, YEST, LITH, WIRE,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';

const GAS_TO_ACID = 0.01;      // 염소·이산화황이 물에 녹아 산이 되는 확률(산성비)
const ALKALI_SALT = 0.3;       // 나트륨·칼륨이 염소와 만나 소금이 되는 확률(2Na + Cl₂ → 2NaCl)
const ALKALI_SALT_HEAT = 400;
const SOIL_TO_MUD = 0.02;      // 흙이 물을 머금어 진흙이 되는 확률
const MOSS_GROW = 0.012;
const MOSS_WATER_RADIUS = 3;
const MAGN_WATER_TEMP = 400;   // 달궈진 마그네슘은 물을 분해해 수소를 낸다
const MAGN_H2_TEMP = 900;
const MAGN_FIRE_TEMP = 2600;
const ETOH_MIX = 0.05;
const SALT_KILLS_MOSS = 0.02; // 소금은 이끼를 말려 죽인다         // 에탄올과 물이 서로 섞이는 확률
const CLONE_PROB = 0.25;
const SALT_LIFE = ELEMENT_BY_ID.get(SALT).initialLife; // 소금 life = 물에 녹을 양

const ACTIVE = new Uint8Array(256);
for (const v of [CL2, SO2, SOIL, MOSS, MAGN, ETOH, CLNE, VOID, HG, OXYGEN, ALUM, CO2, PAPR]) ACTIVE[v] = 1;
const PAPER_SOAK = 0.2;
const PAPER_DRY_TEMP = 100;

const TOXIC_KILL = 0.03;
const IRON_CL2_TEMP = 250;     // 쇠가 염소 속에서 불붙는 온도
const IRON_O2_TEMP = 600;
const COPPER_CL2_TEMP = 300;      // 쇠가 순수한 산소 속에서 불붙는 온도
const THERMITE_START = 900;
const AMALGAM_PROB = 0.004;
const HG_ALUM_PROB = 0.003;
const CO2_CHECK = 0.01;        // 이산화탄소 한 칸이 이번 틱에 물에 녹는지 볼 확률(× 물에 닿음)
const PULL_RADIUS = 14;        // 블랙홀이 끌어당기는 거리
const PULL_SAMPLES = 6;        // 블랙홀 한 칸이 한 틱에 끌어당겨 보는 칸 수
const MOVABLE = new Uint8Array(256);
for (let v = 0; v < 256; v++) MOVABLE[v] = IS_GRAV[v] | IS_LIQUID[v] | IS_GAS[v];
MOVABLE[FIRE] = 1;

const canClone = (v) => v !== EMPTY && !IS_DEVICE[v] && v !== SPRK && v !== NEUT;

/** 염소·이산화황: 물에 녹아 산이 되고, 염소는 나트륨·칼륨과 소금이 된다. */
function acidGas(world, i, x, y) {
  const { g, temp } = world;
  const isChlorine = g[i] === CL2;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === WATER && Math.random() < GAS_TO_ACID) {
      world.set(j, ACID, 0, temp[j]);
      world.set(i, EMPTY, 0, temp[i]);
      return true;
    }
    if ((v === MOSS || v === SEED || v === FUNG || v === YEST) && Math.random() < TOXIC_KILL) { // 이끼·씨앗·곰팡이·효모도 죽인다
      world.set(j, ASH, 0, temp[j]);
      return false;
    }
    if (isChlorine && v === PHOS && Math.random() < 0.2) {   // 인은 염소 속에서 저절로 불붙는다
      world.set(j, FIRE, 50, Math.max(temp[j], 800));
      return true;
    }
    if (isChlorine && v === METL && temp[j] >= IRON_CL2_TEMP && Math.random() < 0.1) { // 달군 쇠는 염소 속에서 탄다
      world.set(j, FIRE, 40, Math.max(temp[j], 1000));
      world.set(i, SMOKE, 80, temp[i]); // 염화철 갈색 연기
      return true;
    }
    if (isChlorine && v === WIRE && temp[j] >= COPPER_CL2_TEMP && Math.random() < 0.1) { // 달군 구리도 염소 속에서 탄다
      world.set(j, FIRE, 30, Math.max(temp[j], 900));
      world.set(i, SMOKE, 80, temp[i]); // 염화구리 연기
      return true;
    }
    if (isChlorine && (v === NA || v === KAL || v === LITH) && Math.random() < ALKALI_SALT) {
      world.set(j, SALT, SALT_LIFE, Math.min(TEMP_MAX, temp[j] + ALKALI_SALT_HEAT));
      world.set(i, FIRE, 20, Math.min(TEMP_MAX, temp[i] + ALKALI_SALT_HEAT)); // 노란 불꽃을 내며 탄다
      return true;
    }
    return false;
  });
}

/** 흙 + 물 → 진흙(물은 흙에 스며든다). */
function soil(world, i, x, y) {
  const { g } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WATER || world.life[j] >= 40 || Math.random() >= SOIL_TO_MUD) return false;
    world.set(i, MUD, 0, world.temp[i]);
    if (Math.random() < 0.5) world.set(j, EMPTY, 0, world.temp[j]);
    return true;
  });
}

const mossBase = (v) => v === STONE || v === BRCK || v === WOOD || v === SOIL;

function waterNear(world, x, y, r) {
  const { w, h, g } = world;
  for (let dy = -r; dy <= r; dy++) {
    for (let dx = -r; dx <= r; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx >= 0 && nx < w && ny >= 0 && ny < h && g[ny * w + nx] === WATER) return true;
    }
  }
  return false;
}

/** 이끼: 물기가 있으면 돌·벽돌·나무·흙 겉면을 따라 번진다. */
function moss(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (Math.random() < SALT_KILLS_MOSS && eachNeighbor4(world, x, y, (j) => g[j] === SALT)) { world.set(i, ASH, 0, temp[i]); return; }
  if (temp[i] < 5 || temp[i] > 40 || Math.random() >= MOSS_GROW) return;
  if (!waterNear(world, x, y, MOSS_WATER_RADIUS)) return;
  const k = (Math.random() * 4) | 0;
  const [dx, dy] = [[1, 0], [-1, 0], [0, 1], [0, -1]][k];
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
  const j = ny * w + nx;
  if (g[j] !== EMPTY) return;
  // 붙을 겉면이 있어야 자란다
  if (eachNeighbor4(world, nx, ny, (q) => mossBase(g[q]))) world.set(j, MOSS, 0, temp[i]);
}

/** 달궈지거나 불붙은 마그네슘 + 물·얼음 → 수소(Mg + 2H₂O → Mg(OH)₂ + H₂): 마그네슘 불은 물로 못 끈다. */
function magnesium(world, i, x, y) {
  const { g, temp } = world;
  // 마그네슘을 태우는 불꽃은 3000°C 가까이 유지된다
  const hot = eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== FIRE) return false;
    if (temp[j] < MAGN_FIRE_TEMP) temp[j] = MAGN_FIRE_TEMP;
    return true;
  }) || temp[i] >= MAGN_WATER_TEMP;
  if (!hot) return;
  eachNeighbor4(world, x, y, (j) => {
    if ((g[j] !== WATER && g[j] !== ICE && g[j] !== STEAM) || Math.random() >= 0.3) return false;
    world.set(j, HYDR, 0, Math.max(temp[i], MAGN_H2_TEMP)); // 뜨거운 수소는 곧바로 불붙는다
    return true;
  });
}

/** 에탄올은 물과 서로 섞인다. */
function ethanol(world, i, x, y) {
  eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== WATER || Math.random() >= ETOH_MIX) return false;
    world.sw(i, j);
    return true;
  });
}

/** 복제기: 처음 닿은 원소를 기억해(life에 원소 번호) 둘레 빈칸에 계속 만들어 낸다. */
function cloner(world, i, x, y) {
  const { g, life } = world;
  if (life[i] === 0) {
    eachNeighbor4(world, x, y, (j) => {
      if (!canClone(g[j])) return false;
      life[i] = g[j];
      return true;
    });
    if (life[i] === 0) return;
  }
  const e = ELEMENT_BY_ID.get(life[i]);
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] === EMPTY && Math.random() < CLONE_PROB) world.set(j, e.eid, e.initialLife, e.defaultTemp);
    return false;
  });
}

/** 블랙홀: 닿는 것을 모두 없애고, 둘레의 가루·액체·기체를 끌어당긴다(장치는 빼고). */
function blackHole(world, i, x, y) {
  const { w, h, g } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== EMPTY && !IS_DEVICE[g[j]]) world.set(j, EMPTY, 0, world.temp[j]);
    return false;
  });
  for (let k = 0; k < PULL_SAMPLES; k++) {
    const dx = ((Math.random() * (2 * PULL_RADIUS + 1)) | 0) - PULL_RADIUS;
    const dy = ((Math.random() * (2 * PULL_RADIUS + 1)) | 0) - PULL_RADIUS;
    const sx = x + dx, sy = y + dy;
    if ((dx === 0 && dy === 0) || sx < 0 || sx >= w || sy < 0 || sy >= h) continue;
    const j = sy * w + sx;
    if (!MOVABLE[g[j]]) continue;
    const tx = sx - Math.sign(dx), ty = sy - Math.sign(dy);
    const t = ty * w + tx;
    if (g[t] === EMPTY) world.mv(j, t);
  }
}

/** 수은: 금을 녹여 아말감이 되고(달구면 수은만 날아가 금이 남음), 공기 속 알루미늄을 삭여 흰 가루로 만든다. */
function mercury(world, i, x, y) {
  const { g, life, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === GOLD && Math.random() < AMALGAM_PROB) {
      world.set(j, HG, AMALGAM, temp[j]);
      life[i] = AMALGAM;
      return true;
    }
    if (v === ALUM && Math.random() < HG_ALUM_PROB && (touchesAir(world, j) || touchesAir(world, i))) {
      world.set(j, ASH, 0, temp[j]); // 산화알루미늄 가루가 피어오른다
      return true;
    }
    return false;
  });
}

/** 산소: 달군 쇠는 순수한 산소 속에서 불꽃을 튀기며 탄다(강철솜). */
function oxygen(world, i, x, y) {
  const { g, temp } = world;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== METL || temp[j] < IRON_O2_TEMP || Math.random() >= 0.15) return false;
    world.set(j, FIRE, 30, Math.max(temp[j], 1800));
    world.set(i, Math.random() < 0.5 ? RUST : EMPTY, 0, 900); // 산화철이 남는다
    return true;
  });
}

/** 알루미늄 + 녹(산화철)을 900°C 넘게 달구면 테르밋 반응: 쇳물과 산화알루미늄. */
function aluminium(world, i, x, y) {
  const { g, temp } = world;
  if (temp[i] < THERMITE_START) return;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== RUST || Math.random() >= 0.3) return false;
    world.set(j, MOLT, 0, 2500);
    world.set(i, ASH, 0, 2500);
    return true;
  });
}

/** 종이: 물이 닿으면 젖고, 젖은 종이를 따라 물기가 번진다. 100°C 넘게 달구면 마른다. */
function paper(world, i, x, y) {
  const { g, life, temp } = world;
  if (life[i] === WET_PAPER) {
    if (temp[i] >= PAPER_DRY_TEMP) life[i] = 0;
    return;
  }
  if (Math.random() >= PAPER_SOAK) return;
  if (eachNeighbor4(world, x, y, (j) => g[j] === WATER || (g[j] === PAPR && life[j] === WET_PAPER))) life[i] = WET_PAPER;
}

/** 이산화탄소는 물에 조금씩 녹아 사라진다(탄산수). */
function carbonDioxide(world, i, x, y) {
  if (Math.random() >= CO2_CHECK) return;
  eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== WATER) return false;
    world.set(i, EMPTY, 0, world.temp[i]);
    return true;
  });
}

function touchesAir(world, j) {
  return eachNeighbor4(world, j % world.w, (j / world.w) | 0, (k) => world.g[k] === EMPTY || world.g[k] === OXYGEN);
}

const HANDLERS = new Map([
  [CL2, acidGas], [SO2, acidGas], [SOIL, soil], [MOSS, moss], [MAGN, magnesium],
  [ETOH, ethanol], [CLNE, cloner], [VOID, blackHole],
  [HG, mercury], [OXYGEN, oxygen], [ALUM, aluminium], [CO2, carbonDioxide], [PAPR, paper],
]);

export function materialsPhase(world) {
  const c = world.counts;
  let any = 0;
  for (const v of HANDLERS.keys()) any += c[v];
  if (any === 0) return;
  world.tick++; // 에탄올이 물과 자리를 바꿀 때 같은 틱에 두 번 움직이지 않게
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
