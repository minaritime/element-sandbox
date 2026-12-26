// 핵분열: 중성자가 우라늄에 닿으면 분열한다. 이어진 우라늄이 임계량보다 적으면 뜨거워지기만 하고
// (중성자가 대부분 빠져나감), 임계량 이상이면 연쇄 반응으로 핵폭발한다.
import {
  EMPTY, WATER, ICE, SNOW, LN2, STONE, METL, WIRE, BATT, GLAS, FIRE, SMOKE, STEAM, URAN, NEUT,
  BRCK, DIAM, GOLD, LEAD, ALUM, IS_DEVICE, GRPH, LITH, HELI, HYDR, HG,
  IS_GAS, IGNITE, TEMP_MAX, EXPLOSION_PRESSURE,
  CRITICAL_MASS, NUKE_RADIUS_BASE, NUKE_RADIUS_PER_ROOT, NUKE_RADIUS_MAX,
} from './elements.js';
import { wakeRect } from './chunks.js';

const NEUT_STEPS = 3;          // 중성자가 한 틱에 날아가는 칸 수
const SUBCRIT_HEAT = 250;      // 임계 미만 분열 한 번의 열
const SUBCRIT_EMIT = 0.6;      // 분열에서 새 중성자가 튀어나올 확률
const CLUSTER_CAP = 4000;      // 덩어리 세기 상한(계산량 제한)
const CORE = 0.45;             // 반지름의 이 비율 안쪽은 모두 증발(불덩이)
const FLASH_MULT = 2.4;        // 열 섬광이 닿는 거리(폭발 반지름의 배수)
const FLASH_HEAT = 1200;       // 폭발 반지름 바로 바깥이 받는 섬광열
export const FLASH_TICKS = 45; // 화면이 하얗게 번쩍이는 틱 수
const CLOUD_LIFE = 900;        // 버섯구름 연기 수명

const DIRS8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
const STRONG = new Uint8Array(256);
for (const v of [STONE, METL, WIRE, BATT, URAN, BRCK, DIAM, GOLD, LEAD, ALUM]) STRONG[v] = 1;
const isStrong = (v) => STRONG[v] === 1 || IS_DEVICE[v] === 1;
const isWaterLike = (v) => v === WATER || v === ICE || v === SNOW || v === LN2;
// 섬광을 가리는 것: 빈칸·기체·불이 아닌 모든 것
const blocksLight = (v) => v !== EMPTY && v !== FIRE && IS_GAS[v] === 0;

let seen = null;
let queue = null;

/** k에서 이어진(4방향) 우라늄 칸을 모두 찾는다. 위치 목록을 돌려준다. */
function findCluster(world, k) {
  const n = world.g.length;
  if (!seen || seen.length !== n) { seen = new Uint8Array(n); queue = new Int32Array(n); }
  const { w, h, g } = world;
  let head = 0, tail = 0;
  queue[tail++] = k; seen[k] = 1;
  while (head < tail && tail < CLUSTER_CAP) {
    const i = queue[head++];
    const x = i % w, y = (i / w) | 0;
    const nb = [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, y > 0 ? i - w : -1, y < h - 1 ? i + w : -1];
    for (const j of nb) {
      if (j < 0 || seen[j] || g[j] !== URAN) continue;
      seen[j] = 1;
      queue[tail++] = j;
    }
  }
  const cells = Array.from(queue.subarray(0, tail));
  for (const i of cells) seen[i] = 0;
  return cells;
}

/** 중성자 하나가 우라늄 k에 닿았다. */
function fission(world, k) {
  const cells = findCluster(world, k);
  if (cells.length >= CRITICAL_MASS) {
    let sx = 0, sy = 0;
    for (const i of cells) { sx += i % world.w; sy += (i / world.w) | 0; world.set(i, EMPTY, 0); }
    const r = Math.min(NUKE_RADIUS_MAX, NUKE_RADIUS_BASE + Math.sqrt(cells.length) * NUKE_RADIUS_PER_ROOT);
    nuclearBlast(world, Math.round(sy / cells.length), Math.round(sx / cells.length), r);
    return;
  }
  // 임계 미만: 분열열로 달궈지고, 가끔 새 중성자가 튀어나온다
  const { w, g, temp } = world;
  temp[k] = Math.min(TEMP_MAX, temp[k] + SUBCRIT_HEAT);
  if (Math.random() >= SUBCRIT_EMIT) return;
  const [dx, dy] = DIRS8[(Math.random() * 8) | 0];
  const x = k % w + dx, y = ((k / w) | 0) + dy;
  if (x < 0 || x >= w || y < 0 || y >= world.h) return;
  const j = y * w + x;
  if (g[j] === EMPTY) world.set(j, NEUT, 90, temp[j]);
}

/** (cx,cy)에서 (x,y)까지 섬광이 가려지지 않고 닿는가. 증발한 안쪽은 건너뛴다. */
function lineOfSight(world, cx, cy, x, y, rCore) {
  const dx = x - cx, dy = y - cy;
  const d = Math.sqrt(dx * dx + dy * dy);
  const { w, g } = world;
  for (let s = rCore; s < d - 1; s += 1.5) {
    const px = Math.round(cx + (dx * s) / d), py = Math.round(cy + (dy * s) / d);
    if (blocksLight(g[py * w + px])) return false;
  }
  return true;
}

/** 폭발 반지름 안쪽 한 칸: 단단한 것만 바깥쪽에서 버틴다. */
function blastCell(world, i, k) {
  const { g, temp } = world;
  const v = g[i];
  const heat = 1500 * (1 - k) + 300;
  if (v === EMPTY) { temp[i] = Math.max(temp[i], heat); return; }
  const survive = isStrong(v) ? k * 1.3 : v === GLAS ? k * 0.2 : k * 0.6;
  if (Math.random() < survive) { temp[i] = Math.max(temp[i], heat * 0.6); return; }
  if (isWaterLike(v)) world.set(i, STEAM, 300, Math.max(150, heat * 0.3));
  else if (IGNITE[v] > 0) world.set(i, FIRE, 150, heat);
  else if (Math.random() < 0.5) world.set(i, SMOKE, CLOUD_LIFE / 2, heat);
  else world.set(i, EMPTY, 0, heat);
}

/** 핵폭발: 증발하는 불덩이, 단단한 것만 남는 폭풍, 가리지 않은 곳을 태우는 섬광, 압력파. */
export function nuclearBlast(world, cy, cx, r) {
  const { w, h, temp } = world;
  const R = Math.round(r * FLASH_MULT);
  const rCore = r * CORE;
  const x0 = Math.max(0, cx - R), x1 = Math.min(w, cx + R + 1);
  const y0 = Math.max(0, cy - R), y1 = Math.min(h, cy + R + 1);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const dx = x - cx, dy = y - cy;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > R) continue;
      const i = y * w + x;
      if (d < rCore) {
        const q = Math.random();
        if (q < 0.4) world.set(i, SMOKE, CLOUD_LIFE + ((Math.random() * 300) | 0), 2500);
        else if (q < 0.65) world.set(i, FIRE, 120, 3000);
        else world.set(i, EMPTY, 0, 2000);
      } else if (d < r) {
        blastCell(world, i, (d - rCore) / (r - rCore));
      } else if (world.g[i] !== EMPTY && lineOfSight(world, cx, cy, x, y, rCore)) {
        const f = 1 - (d - r) / (R - r);
        temp[i] = Math.min(TEMP_MAX, temp[i] + FLASH_HEAT * f);
      }
    }
  }
  world.pushPressure(cy, cx, Math.round(r * 2), EXPLOSION_PRESSURE * 1.5);
  world.flash = FLASH_TICKS;
  wakeRect(world, x0, y0, x1, y1);
}

/** 중성자 하나: 몇 칸 곧게 날아가다 우라늄에 닿으면 분열, 다른 물질에는 흡수된다. */
const GOLD_TO_HG = 0.3;
function neutronOne(world, i) {
  const { w, h, g, life } = world;
  if (life[i] <= 1) { world.set(i, EMPTY, 0); return; }
  life[i]--;
  const [dx, dy] = DIRS8[(Math.random() * 8) | 0];
  let x = i % w, y = (i / w) | 0;
  for (let s = 0; s < NEUT_STEPS; s++) {
    x += dx; y += dy;
    if (x < 0 || x >= w || y < 0 || y >= h) { world.set(i, EMPTY, 0); return; }
    const k = y * w + x;
    const t = g[k];
    if (t === URAN) { world.set(i, EMPTY, 0); fission(world, k); return; }
    if (t === EMPTY) world.mv(i, k);
    else if (IS_GAS[t] === 1 || t === NEUT) world.sw(i, k);
    else if (t === LEAD || t === GRPH) return; // 납·흑연은 중성자를 되튕긴다(반사체): 다음 틱에 다른 쪽으로 날아간다
    else if (t === LITH) { world.set(k, HELI, 0, world.temp[k]); world.set(i, HYDR, 0, world.temp[i]); return; } // ⁶Li + n → ⁴He + ³H(삼중수소)
    else if (t === GOLD) { if (Math.random() < GOLD_TO_HG) world.set(k, HG, 0, world.temp[k]); world.set(i, EMPTY, 0); return; } // ¹⁹⁷Au + n → ¹⁹⁸Au → β붕괴 → ¹⁹⁸Hg
    else { world.set(i, EMPTY, 0); return; } // 물·벽 등에 흡수
    i = k;
  }
}

export function nuclearPhase(world) {
  if (world.flash > 0) world.flash--;
  if (world.counts[NEUT] === 0) return;
  world.tick++;
  const { w, g, stamp } = world;
  const i0 = Math.max(0, world.rowMin) * w;
  const i1 = Math.min(g.length, (world.rowMax + 1) * w);
  const cells = [];
  for (let i = i0; i < i1; i++) if (g[i] === NEUT) cells.push(i);
  for (const i of cells) if (g[i] === NEUT && stamp[i] !== world.tick) neutronOne(world, i);
}
