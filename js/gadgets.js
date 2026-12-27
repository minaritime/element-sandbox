// 12/27 넷째: 움직임이 있는 원소와 장치. 불꽃놀이 가루와 불티, 선풍기, 자석과 철가루, 해조류, 덩굴.
import {
  EMPTY, WATER, ASH, FIRE, LAVA, MOLT, SPRK, OXYGEN, GUNP, TNT,
  IS_GAS, IS_GRAV, IS_LIQUID, IGNITE, isAir,
  FWRK, EMBR, FAN, MAGT, FEPW, ALGA, IVY, FEPW_HELD, FEPW_LIFTED, NICK,
} from './elements.js';
import { eachNeighbor4 } from './reactions.js';
import { touches, countAround } from './compounds.js';

// ── 불티(불꽃놀이 불똥) ── life = 색(12비트 위) | 방향(8~11비트) | 나이(0~7비트)
// 금속 염의 불꽃 반응: 스트론튬 빨강, 바륨 초록, 구리 파랑, 나트륨 노랑, 칼륨 보라, 마그네슘 흰빛
export const EMBER_COLORS = [[255, 70, 60], [90, 255, 110], [70, 160, 255], [255, 220, 70], [205, 110, 255], [255, 255, 255]];
const EMBER_AGE = 70;
const EMBER_FAST_AGE = 20;        // 이 나이까지는 빠르게 솟는다
const EMBER_FAST = 3, EMBER_SLOW = 1.5;
const EMBER_TEMP = 600;
const EMBER_GRAVITY = 0.03;      // 나이가 들수록 아래로 처진다
const EMBER_IGNITE = 0.1;
const DIRS16 = 16;
const BURST_EMBERS = 4;
const BURST_RADIUS = 4;
const FWRK_IGNITE = 250;

const encodeEmber = (color, dir, age) => (color << 12) | (dir << 8) | age;
export const emberColor = (life) => EMBER_COLORS[(life >> 12) % EMBER_COLORS.length];
const randomDir = () => (Math.random() * DIRS16) | 0;
/** 위쪽 반원(화면은 y가 아래로 커서 각도 π~2π가 위)으로 솟는 방향. 그릇에서 터진 가루는 위로 뿜어 오른다. */
const upwardDir = () => (DIRS16 / 2 + Math.random() * (DIRS16 / 2 + 1)) % DIRS16 | 0;
const isIgniterLike = (v) => v === FIRE || v === EMBR || v === SPRK || v === LAVA || v === MOLT;
const passable = (v) => v === EMPTY || IS_GAS[v] === 1;
// 불티는 불꽃놀이 가루 무더기를 헤치고 나간다(가루와 자리를 바꾸며 불을 옮긴다)
const emberPassable = (v) => passable(v) || v === FWRK || v === EMBR;
const EMBER_BOUNCE_AGE = 2;      // 막히면 튕겨 나가며 이만큼 늙는다

/** 반올림을 확률로: 1.3 → 70%는 1, 30%는 2. */
const stochRound = (d) => {
  const f = Math.floor(d);
  return f + (Math.random() < d - f ? 1 : 0);
};

/** (x,y)에서 (nx,ny)까지 지나는 칸이 모두 비었는가(여러 칸 뛸 때 얇은 벽을 뚫지 않게). */
function pathClear(world, x, y, nx, ny) {
  const n = Math.max(Math.abs(nx - x), Math.abs(ny - y));
  for (let s = 1; s <= n; s++) {
    const px = x + Math.round(((nx - x) * s) / n), py = y + Math.round(((ny - y) * s) / n);
    if (!emberPassable(world.g[py * world.w + px])) return false;
  }
  return true;
}

/** 불티: 정해진 방향으로 날며 점점 처지다 사라지고, 닿은 가연물에 불을 붙인다. */
function ember(world, i, x, y) {
  const { w, h, g, life } = world;
  let L = life[i];
  if (L === 0) L = encodeEmber((Math.random() * EMBER_COLORS.length) | 0, randomDir(), 1); // 붓으로 칠한 불티
  const age = L & 255;
  if (age >= EMBER_AGE) { world.set(i, EMPTY, 0); return; }
  eachNeighbor4(world, x, y, (j) => {
    const v = g[j];
    if ((IGNITE[v] > 0 || v === GUNP || v === TNT) && v !== FWRK && Math.random() < EMBER_IGNITE) world.set(j, FIRE, 60);
    return false;
  });
  const a = (((L >> 8) & 15) / DIRS16) * Math.PI * 2;
  const speed = age < EMBER_FAST_AGE ? EMBER_FAST : EMBER_SLOW; // 처음엔 빠르게 퍼지고 점점 느려진다
  const nx = x + stochRound(Math.cos(a) * speed);
  const ny = y + stochRound(Math.sin(a) * speed + age * EMBER_GRAVITY);
  const next = (L & ~255) | (age + 1);
  if (nx === x && ny === y) { life[i] = next; return; }
  const blocked = nx < 0 || nx >= w || ny < 0 || ny >= h || !pathClear(world, x, y, nx, ny);
  if (blocked) { // 다른 쪽으로 튕긴다
    life[i] = encodeEmber(L >> 12, randomDir(), Math.min(EMBER_AGE, age + EMBER_BOUNCE_AGE));
    return;
  }
  const j = ny * w + nx;
  if (g[j] === EMPTY) world.mv(i, j); else world.sw(i, j);
  life[j] = next;
}

/** 불꽃놀이 가루: 불이 닿으면 칸마다 불티 여러 개로 터져 사방으로 퍼진다. */
function firework(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (temp[i] < FWRK_IGNITE && !touches(world, i, isIgniterLike)) return;
  const color = ((x >> 2) * 7 + (y >> 2) * 13) % EMBER_COLORS.length; // 가루 무더기 자리마다 다른 색
  world.set(i, EMBR, encodeEmber(color, upwardDir(), 0), EMBER_TEMP);
  let made = 0;
  for (let k = 0; k < BURST_EMBERS * 3 && made < BURST_EMBERS; k++) {
    const dx = Math.round((Math.random() * 2 - 1) * BURST_RADIUS);
    const dy = Math.round((Math.random() * 2 - 1) * BURST_RADIUS);
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h || (dx === 0 && dy === 0)) continue;
    const j = ny * w + nx;
    if (g[j] !== EMPTY) continue;
    const dir = Math.round((Math.atan2(dy, dx) / (Math.PI * 2)) * DIRS16 + DIRS16) % DIRS16; // 바깥쪽으로
    world.set(j, EMBR, encodeEmber(color, dir, 0), EMBER_TEMP);
    made++;
  }
  world.pushPressure(y, x, 3, 6);
}

// ── 선풍기: 위로 바람을 보내 기체·가루·액체·불을 들어 올린다 ──
const FAN_RANGE = 30;
const FAN_PUSH = 0.8;
const FAN_LIFT = 3;              // 한 번에 들어 올리는 칸 수(중력이 한 칸 끌어내려도 떠오른다)
const blowable = (v) => IS_GAS[v] === 1 || IS_GRAV[v] === 1 || IS_LIQUID[v] === 1 || v === FIRE || v === EMBR;

function fan(world, i, x, y) {
  const { w, g, vy, stamp } = world;
  let top = 0;
  for (let k = 1; k <= FAN_RANGE && y - k > 0; k++) {
    const v = g[i - k * w];
    if (v !== EMPTY && !blowable(v)) break; // 막힌 곳까지만 분다
    top = k;
  }
  for (let k = top; k >= 1; k--) {      // 먼 칸부터 밀어 한 기둥이 함께 오른다
    const j = i - k * w;
    const v = g[j];
    if (v === EMPTY || stamp[j] === world.tick) continue;
    if (Math.random() >= FAN_PUSH * (1 - k / (FAN_RANGE + 1))) continue;
    const nx = x + ((Math.random() * 3) | 0) - 1; // 바람이 흩어지며 옆으로도 날린다
    if (nx < 0 || nx >= w) continue;
    let t = -1;
    for (let d = 1; d <= FAN_LIFT && y - k - d >= 0; d++) {
      const c = (y - k - d) * w + nx;
      if (g[c] !== EMPTY && !(IS_GAS[g[c]] === 1 && g[c] !== v)) break;
      t = c;
    }
    if (t < 0) continue;
    if (g[t] === EMPTY) world.mv(j, t); else world.sw(j, t);
    vy[t] = 0;
  }
}

// ── 자석과 철가루 ── 철가루 life: FEPW_HELD 붙음, FEPW_LIFTED 자력이 중력보다 센 거리 안(둘 다 가루 낙하 단계가 건너뜀)
const MAGNET_RANGE = 24;
const MAGNET_LIFT = 14;          // 이 거리 안에서는 자력이 중력보다 세다
const MAGNET_CHAIN = 6;          // 붙은 철가루끼리 이어 붙을 수 있는 자석과의 거리(철가루도 자화된다)
const MAGNET_SAMPLE = 96;
const CURIE = 310;               // 네오디뮴 자석은 이 온도를 넘으면 자성을 잃는다
const DEMAGNETIZED = 1;

const NICKEL_CURIE = 358;        // 니켈의 퀴리 온도: 이보다 차가운 니켈은 자석에 붙어 자화된다
let poleMark = new Uint8Array(0);  // 자석에 닿아 자화된 니켈 칸(자석처럼 철가루를 끈다)

/** 자석에서 이어진(8방향) 니켈 칸을 따라가며 자화된 니켈을 표시하고 목록에 더한다. */
function magnetizeNickel(world, list) {
  const { g, temp, w, h } = world;
  if (poleMark.length !== g.length) poleMark = new Uint8Array(g.length);
  poleMark.fill(0);
  if (world.counts[NICK] === 0) return;
  const queue = list.slice();
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q];
    const x = i % w, y = (i / w) | 0;
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const j = ny * w + nx;
      if (g[j] !== NICK || poleMark[j] || temp[j] >= NICKEL_CURIE) continue;
      poleMark[j] = 1;
      queue.push(j);
      list.push(j);
    }
  }
}

function magnetCells(world) {
  const { g, life, temp } = world;
  const list = [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== MAGT) continue;
    if (temp[i] >= CURIE) life[i] = DEMAGNETIZED;
    if (life[i] !== DEMAGNETIZED) list.push(i);
  }
  magnetizeNickel(world, list);
  if (list.length <= MAGNET_SAMPLE) return list;
  const step = list.length / MAGNET_SAMPLE;
  return Array.from({ length: MAGNET_SAMPLE }, (_, k) => list[(k * step) | 0]);
}

function nearestMagnet(world, x, y, magnets) {
  let best = -1, bestD = MAGNET_RANGE * MAGNET_RANGE + 1;
  for (const m of magnets) {
    const dx = (m % world.w) - x, dy = ((m / world.w) | 0) - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = m; }
  }
  return [best, Math.sqrt(bestD)];
}

function touches8(world, x, y, pred) {
  const { w, h } = world;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const nx = x + dx, ny = y + dy;
      if ((dx || dy) && nx >= 0 && nx < w && ny >= 0 && ny < h && pred(ny * w + nx)) return true;
    }
  }
  return false;
}

/** 철가루 하나: 자석이나 자석에 붙은 철가루에 닿으면 붙어 있고, 범위 안이면 자석 쪽으로 끌려간다. */
function pullFiling(world, i, magnets) {
  const { w, g, life, vy } = world;
  const x = i % w, y = (i / w) | 0;
  const [m, d] = nearestMagnet(world, x, y, magnets);
  if (m < 0) { life[i] = 0; return; }
  const stuck = touches8(world, x, y, (j) => g[j] === MAGT || poleMark[j] === 1 || (g[j] === FEPW && life[j] === FEPW_HELD && d <= MAGNET_CHAIN));
  if (stuck) { life[i] = FEPW_HELD; vy[i] = 0; return; }
  life[i] = d <= MAGNET_LIFT ? FEPW_LIFTED : 0; // 가까우면 떨어지지 않고 끌려간다
  if (Math.random() >= 1 - d / (MAGNET_RANGE + 1)) return;
  const sx = Math.sign((m % w) - x), sy = Math.sign(((m / w) | 0) - y);
  const side = Math.random() < 0.5 ? 1 : -1;
  // 곧장 못 가면 비스듬히 돌아간다(붙은 수염을 타고 오른다)
  for (const [dx, dy] of [[sx, sy], [sx, 0], [0, sy], [side, sy], [-side, sy]]) {
    if (dx === 0 && dy === 0) continue;
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= world.h) continue;
    const j = ny * w + nx;
    if (!passable(g[j])) continue;
    if (g[j] === EMPTY) world.mv(i, j); else world.sw(i, j);
    vy[j] = 0;
    return;
  }
  life[i] = 0; // 길이 막혔으면 떨어져 쌓인다
}

function magnetPass(world) {
  const { g, life } = world;
  const magnets = world.counts[MAGT] > 0 ? magnetCells(world) : [];
  for (let i = 0; i < g.length; i++) {
    if (g[i] !== FEPW) continue;
    if (magnets.length === 0) life[i] = 0;
    else if (world.stamp[i] !== world.tick) pullFiling(world, i, magnets);
  }
}

// ── 해조류: 물속에서 위로 가늘게 자라며 산소 거품을 낸다 ──
const ALGAE_GROW = 0.03;
const ALGAE_O2 = 0.0008;
const ALGAE_DIE = 45;
const ALGAE_STRAND = 2;          // 새 칸 둘레의 해조류가 이보다 많으면 자라지 않는다(가는 줄기)

/** j 위로 물·해조류·거품을 지나 처음 나오는 빈칸(수면 바로 위). 없으면 -1. */
function waterSurface(world, j) {
  const { g, w } = world;
  for (let k = j - w; k >= 0; k -= w) {
    const v = g[k];
    if (v === EMPTY) return k;
    if (v !== WATER && v !== ALGA && v !== OXYGEN) return -1;
  }
  return -1;
}

function algae(world, i, x, y) {
  const { w, h, g, temp } = world;
  if (temp[i] > ALGAE_DIE) { if (Math.random() < 0.05) world.set(i, ASH, 0, temp[i]); return; }
  if (Math.random() < ALGAE_O2) {   // 광합성: 물에 녹은 이산화탄소로 산소 거품을 낸다(물의 양은 그대로)
    eachNeighbor4(world, x, y, (j) => {
      if (g[j] !== WATER) return false;
      const top = waterSurface(world, j);
      if (top < 0) return false;
      world.set(top, WATER, 0, temp[j]);
      world.set(j, OXYGEN, 0, temp[j]);
      return true;
    });
  }
  if (temp[i] < 2 || Math.random() >= ALGAE_GROW) return;
  const up = Math.random() < 0.7;
  const nx = up ? x : x + (Math.random() < 0.5 ? -1 : 1);
  const ny = up ? y - 1 : y;
  if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
  const j = ny * w + nx;
  if (g[j] !== WATER || countAround(world, nx, ny, ALGA) > ALGAE_STRAND) return;
  world.set(j, ALGA, 0, temp[j]);
}

// ── 덩굴: 벽(고체)을 타고 뻗는다. life = 남은 마디 수 ──
const IVY_GROW = 0.1;
const IVY_BRANCH = 0.15;
const IVY_DIE = 60;
const isWall = (v) => !isAir(v) && IS_LIQUID[v] === 0 && IS_GRAV[v] === 0 && v !== IVY && v !== FIRE && v !== EMBR;
const IVY_DIRS = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const IVY_UP_WEIGHT = 4;         // 뻗을 수 있으면 위로 오르기를 좋아한다
const IVY_REACH = 3;             // 벽에서 이만큼 떨어진 칸까지 잎이 덮는다(벽을 따라 띠처럼)

/** (nx, ny)가 기댈 벽 곁인가: 4방향 벽(옆으로 뻗을 땐 바닥만은 안 됨), 또는 같은 줄 IVY_REACH 칸 안의 벽. */
function hasSupport(world, nx, ny, sideways) {
  const { w, g } = world;
  const below = (ny + 1) * w + nx;
  if (eachNeighbor4(world, nx, ny, (k) => isWall(g[k]) && (!sideways || k !== below))) return true;
  for (let d = 2; d <= IVY_REACH; d++) {
    if (nx - d >= 0 && isWall(g[ny * w + nx - d])) return true;
    if (nx + d < w && isWall(g[ny * w + nx + d])) return true;
  }
  return false;
}

/** 잎에 둘러싸여 더 뻗을 데가 없는 끝은 이웃 덩굴 칸에 자라는 힘(life)을 넘긴다(위쪽을 먼저). */
function passTip(world, i, x, y) {
  const { w, h, g, life } = world;
  const start = Math.random() < 0.5 ? 0 : 1 + ((Math.random() * 3) | 0);
  for (let k = 0; k < 4; k++) {
    const [dx, dy] = IVY_DIRS[(start + k) % 4];
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
    const j = ny * w + nx;
    if (g[j] !== IVY || life[j] !== 0) continue;
    life[j] = life[i] - 1;
    life[i] = 0;
    return;
  }
}

function ivy(world, i, x, y) {
  const { w, h, g, life, temp } = world;
  if (temp[i] > IVY_DIE) { if (Math.random() < 0.05) world.set(i, ASH, 0, temp[i]); return; }
  if (life[i] === 0 || Math.random() >= IVY_GROW) return;
  const options = [];
  for (const [dx, dy] of IVY_DIRS) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h || g[ny * w + nx] !== EMPTY) continue;
    if (!hasSupport(world, nx, ny, dy === 0)) continue;
    for (let k = dy < 0 ? IVY_UP_WEIGHT : 1; k > 0; k--) options.push(ny * w + nx);
  }
  if (options.length === 0) { passTip(world, i, x, y); return; }
  const j = options[(Math.random() * options.length) | 0];
  world.set(j, IVY, life[i] - 1, temp[j]);
  if (Math.random() >= IVY_BRANCH) life[i] = 0; // 한 마디는 한 번만 뻗고, 가끔 가지를 친다
}

const HANDLERS = new Map([[EMBR, ember], [FWRK, firework], [FAN, fan], [ALGA, algae], [IVY, ivy]]);
const ACTIVE = new Uint8Array(256);
for (const v of HANDLERS.keys()) ACTIVE[v] = 1;

export function gadgetsPhase(world) {
  const c = world.counts;
  if (c[EMBR] + c[FWRK] + c[FAN] + c[ALGA] + c[IVY] + c[FEPW] === 0) return;
  world.tick++;
  const { w, g, stamp } = world;
  if (c[FEPW] > 0) magnetPass(world);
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
