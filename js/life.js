// 12/27 다섯째: 물고기·대나무·버섯과 장치 레이저·펌프.
import {
  EMPTY, WATER, SOIL, MUD, WOOD, ASH, FIRE, ACID, BLCH, CL2, SO2, H2S, BROM, ALGA, ICE, GLAS,
  IS_GAS, IS_LIQUID, FREEZE_PT, TEMP_MAX, PAPR, F2, O3, NO2, QRTZ, FISH, BAMB, MUSH, LASR, PUMP,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';

const chance = (p) => Math.random() < p;
const inside = (world, x, y) => x >= 0 && x < world.w && y >= 0 && y < world.h;

// ── 물고기 ── life: 방향(8번 비트, 1 = 오른쪽) | 물 밖에 있던 시간(0~7비트)
const FISH_SWIM = 0.3;
const FISH_TURN = 0.01;
const FISH_DRY_MAX = 240;        // 물 밖 시간(0~7비트)이 이만큼 쌓이면 죽는다
const FISH_DRY_STEP = 4;         // 물 밖에서 평균 이만큼의 틱마다 1씩 쌓인다(약 16초)
const FISH_HOT = 38;             // 이보다 뜨거운 물에서는 죽는다
const FISH_EAT = 0.05;
const FISH_BREED = 0.25;         // 해조류를 먹었을 때 알을 낳을 확률
const FISH_CROWD = 3;            // 둘레 반경 4 안에 이만큼 있으면 알을 안 낳는다
const FISH_FLOP = 0.05;
const RIGHT = 256;
const isToxic = (v) => v === ACID || v === BLCH || v === CL2 || v === SO2 || v === H2S || v === BROM
  || v === F2 || v === O3 || v === NO2;

function countNear(world, x, y, r, v) {
  const { w, g } = world;
  let n = 0;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (inside(world, x + dx, y + dy) && g[(y + dy) * w + x + dx] === v) n++;
  }
  return n;
}

function fishDie(world, i) { world.set(i, SOIL, 0, world.temp[i]); }  // 죽은 물고기는 썩어 거름(흙)이 된다

function fish(world, i, x, y) {
  const { w, g, life, temp } = world;
  if (temp[i] > FISH_HOT) { fishDie(world, i); return; }
  let water = 0, poison = false, algae = -1;
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if (v === WATER) water++;
    else if (isToxic(v)) poison = true;
    else if (v === ALGA) algae = j;
    return false;
  });
  if (poison && chance(0.05)) { fishDie(world, i); return; }
  if (water === 0) { outOfWater(world, i, x, y); return; }
  life[i] &= RIGHT;                                   // 물속에서는 숨을 돌린다
  if (algae >= 0 && chance(FISH_EAT)) eat(world, algae, x, y);
  if (!chance(FISH_SWIM)) return;
  if (chance(FISH_TURN)) life[i] ^= RIGHT;
  const dx = life[i] & RIGHT ? 1 : -1;
  const dy = chance(0.3) ? (chance(0.5) ? -1 : 1) : 0;
  const nx = x + dx, ny = y + dy;
  const j = ny * w + nx;
  if (inside(world, nx, ny) && g[j] === WATER) { world.sw(i, j); return; }
  if (inside(world, x, y + dy) && dy !== 0 && g[i + dy * w] === WATER) { world.sw(i, i + dy * w); return; }
  life[i] ^= RIGHT;                                   // 벽에 막히면 돌아선다
}

function eat(world, algae, x, y) {
  const { temp } = world;
  world.set(algae, WATER, 0, temp[algae]);
  if (!chance(FISH_BREED) || countNear(world, x, y, 4, FISH) >= FISH_CROWD) return;
  eachNeighbor4(world, x, y, (j) => {
    if (world.g[j] !== WATER) return false;
    world.set(j, FISH, chance(0.5) ? RIGHT : 0, temp[j]);
    return true;
  });
}

/** 물 밖: 떨어지고, 퍼덕이고, 오래 지나면 죽는다. */
function outOfWater(world, i, x, y) {
  const { w, h, g, life } = world;
  if (chance(1 / FISH_DRY_STEP)) {
    const dry = (life[i] & 255) + 1;
    if (dry >= FISH_DRY_MAX) { fishDie(world, i); return; }
    life[i] = (life[i] & RIGHT) | dry;
  }
  const below = y + 1 < h ? g[i + w] : GLAS;
  if (below === EMPTY || IS_GAS[below] === 1) { world.mv(i, i + w); return; }
  if (below === WATER) { world.sw(i, i + w); return; }
  if (!chance(FISH_FLOP) || y === 0) return;          // 바닥에서 퍼덕여 옆으로 튄다
  const nx = x + (chance(0.5) ? 1 : -1);
  const k = (y - 1) * w + nx;
  if (inside(world, nx, y - 1) && g[k] === EMPTY) world.mv(i, k);
}

// ── 대나무 ── life = 더 자랄 마디 수(자라는 끝에만 남는다)
const BAMBOO_GROW = 0.08;
const BAMBOO_ROOT_SCAN = 240;
const BAMBOO_WATER_R = 4;
const BAMBOO_DIE = 70;

function wetNear(world, x, y, r) {
  const { w, g, life } = world;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (!inside(world, x + dx, y + dy)) continue;
    const v = g[(y + dy) * w + x + dx];
    if (v === WATER || v === MUD || (v === PAPR && life[(y + dy) * w + x + dx] === 1)) return true;
  }
  return false;
}

const BAMBOO_ROOT_R = 2;
/** 줄기를 따라 내려가, 밑동 둘레(반경 2)에 흙·진흙이 있고 그 둘레가 젖어 있는가(밑의 진흙이 흘러가도 뿌리는 남는다). */
function rooted(world, x, y) {
  const { w, h, g } = world;
  let yy = y;
  for (let k = 0; k < BAMBOO_ROOT_SCAN && yy + 1 < h && g[(yy + 1) * w + x] === BAMB; k++) yy++;
  let ground = false;
  for (let dy = 0; dy <= BAMBOO_ROOT_R && !ground; dy++) for (let dx = -BAMBOO_ROOT_R; dx <= BAMBOO_ROOT_R; dx++) {
    if (!inside(world, x + dx, yy + dy)) continue;
    const v = g[(yy + dy) * w + x + dx];
    if (v === SOIL || v === MUD) { ground = true; break; }
  }
  return ground && wetNear(world, x, yy + 1, BAMBOO_WATER_R);
}

function bamboo(world, i, x, y) {
  const { w, g, life, temp } = world;
  if (temp[i] > BAMBOO_DIE) { if (chance(0.05)) world.set(i, ASH, 0, temp[i]); return; }
  if (life[i] === 0 || y === 0 || temp[i] < 5 || !chance(BAMBOO_GROW)) return;
  const up = i - w;
  if (g[up] !== EMPTY || !rooted(world, x, y)) return;
  world.set(up, BAMB, life[i] - 1, temp[up]);
  life[i] = 0;
}

// ── 버섯 ── life: 0 균사(나무 속), CAP 갓, STEM.. 줄기(높이)
const MYCELIUM = 0, CAP = 1, STEM = 10, STEM_TOP = 12, STEM_DONE = 13;
const MUSH_SPREAD = 0.005;
const MUSH_FRUIT = 0.003;
const MUSH_GROW = 0.02;
const MUSH_SPACING = 7;
const MUSH_STARVE = 0.0003;
const MUSH_DIE = 50;
const CAP_CELLS = [[-2, -1], [-1, -1], [0, -1], [1, -1], [2, -1], [-1, -2], [0, -2], [1, -2]];

function fruitNear(world, x, y) {
  const { w, g, life } = world;
  const r = MUSH_SPACING;
  for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (!inside(world, x + dx, y + dy)) continue;
    const k = (y + dy) * w + x + dx;
    if (g[k] === MUSH && life[k] !== MYCELIUM) return true;
  }
  return false;
}

function mushroom(world, i, x, y) {
  const { w, g, life, temp } = world;
  if (temp[i] > MUSH_DIE) { if (chance(0.05)) world.set(i, ASH, 0, temp[i]); return; }
  if (temp[i] < 5) return;
  const L = life[i];
  if (L >= STEM && L < STEM_DONE) { growStem(world, i, x, y, L); return; }
  if (L !== MYCELIUM || !wetNear(world, x, y, BAMBOO_WATER_R)) return; // 마르면 쉰다
  let wood = false;
  eachNeighbor4(world, x, y, (j) => {
    if (g[j] !== WOOD) return false;
    wood = true;
    if (chance(MUSH_SPREAD)) world.set(j, MUSH, MYCELIUM, temp[j]); // 균사가 나무를 먹으며 퍼진다
    return false;
  });
  if (!wood && chance(MUSH_STARVE)) { world.set(i, SOIL, 0, temp[i]); return; }
  if (y > 0 && g[i - w] === EMPTY && chance(MUSH_FRUIT) && !fruitNear(world, x, y)) world.set(i - w, MUSH, STEM, temp[i]);
}

function growStem(world, i, x, y, L) {
  const { w, g, life, temp } = world;
  if (!chance(MUSH_GROW)) return;
  if (L < STEM_TOP) {
    if (y > 0 && g[i - w] === EMPTY) world.set(i - w, MUSH, L + 1, temp[i]);
    life[i] = STEM_DONE;
    return;
  }
  for (const [dx, dy] of CAP_CELLS) {                 // 줄기 끝에 갓을 편다
    const nx = x + dx, ny = y + dy;
    if (inside(world, nx, ny) && g[ny * w + nx] === EMPTY) world.set(ny * w + nx, MUSH, CAP, temp[i]);
  }
  life[i] = STEM_DONE;
}

// ── 레이저 ── 오른쪽 끝 칸이 오른쪽으로 빛줄기를 쏜다. 유리·석영·얼음·물은 지나고, 처음 닿은 것을 달군다.
const LASER_HEAT = 150;
const isClear = (v) => v === EMPTY || IS_GAS[v] === 1 || v === FIRE || v === GLAS || v === QRTZ || v === ICE || v === WATER;

function laserPass(world) {
  const { w, g, temp } = world;
  const beams = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== LASR) continue;
    const x = i % w;
    if (x + 1 >= w || g[i + 1] === LASR) continue;
    let k = i + 1, nx = x + 1;
    while (nx < w && isClear(g[k])) { k++; nx++; }
    beams.push((i / w) | 0, x + 1, nx);
    if (nx < w && g[k] !== LASR) temp[k] = Math.min(TEMP_MAX, temp[k] + LASER_HEAT);
  }
  world.laserBeams = beams;
}

// ── 펌프 ── 아래에 닿은 액체를 펌프 기둥 꼭대기 위로 옮긴다.
const PUMP_RATE = 0.8;
const PUMP_SCAN = 300;
const PUMP_HEAD = 6;              // 나온 물에 이만큼 넘게 잠기면 더 밀어 올리지 못한다(물받이가 차면 멈춤)

const isPumpable = (world, k) => IS_LIQUID[world.g[k]] === 1 && world.temp[k] >= FREEZE_PT[world.g[k]];

function pump(world, i, x, y) {
  const { w, h, g } = world;
  if (y + 1 >= h || !chance(PUMP_RATE)) return;
  // 바로 아래, 없으면 비스듬히 아래에서 빨아들인다
  let src = i + w;
  if (!isPumpable(world, src)) {
    const d = chance(0.5) ? 1 : -1;
    if (x + d >= 0 && x + d < w && isPumpable(world, src + d)) src += d;
    else if (x - d >= 0 && x - d < w && isPumpable(world, src - d)) src -= d;
    else return;
  }
  let top = i;
  for (let k = 0; k < PUMP_SCAN && top - w >= 0 && g[top - w] === PUMP; k++) top -= w;
  let out = top - w;
  // 나온 물이 쌓여 있으면 그 물기둥 위로 밀어 올린다
  for (let k = 0; k < PUMP_HEAD && out >= 0 && IS_LIQUID[g[out]] === 1; k++) out -= w;
  if (out < 0) return;
  if (g[out] === EMPTY) world.mv(src, out);
  else if (IS_GAS[g[out]] === 1) world.sw(src, out);
}

const HANDLERS = new Map([[FISH, fish], [BAMB, bamboo], [MUSH, mushroom], [PUMP, pump]]);
const ACTIVE = new Uint8Array(256);
for (const v of HANDLERS.keys()) ACTIVE[v] = 1;

export function lifePhase(world) {
  const c = world.counts;
  if (c[LASR] > 0) laserPass(world);
  else if (world.laserBeams && world.laserBeams.length) world.laserBeams = [];
  if (c[FISH] + c[BAMB] + c[MUSH] + c[PUMP] === 0) return;
  world.tick++;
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
