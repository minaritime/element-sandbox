// 움직임: 속도(중력·부력·항력), 가루 낙하, 액체 흐름, 기체 상승.
// 파이썬판의 Numba 함수(_grav_fall_njit, _flow_liquids_njit, _gas_rise_njit)와 같은 규칙.
import {
  EMPTY, SAND, WATER, STONE, OXYGEN, STEAM, ICE, LAVA, SMOKE, OIL, GUNP, ACID,
  SALT, ASH, HYDR, NITR, CO2, SNOW, LN2, MOLT, DENS, ETOH, HG, MUD, LWAX, GAS_LIST, FREEZE_PT,
  GAS_DENS, HEAVY_GAS_DENS, IS_GAS, IS_LIQUID, IS_GRAV, isAir, AMBIENT_TEMP,
  GRAVITY, AIR_DRAG, WATER_DRAG, DENSE_FLUID_DRAG, MAX_VELOCITY,
  LIQUID_FALL_SPEED, LIQUID_FLOW_RANGE, SALT_DISSOLVE,
} from './elements.js';
import { awakeSpans } from './chunks.js';

const MAXV = Math.floor(MAX_VELOCITY);

const spans = new Int32Array(64);

/** 아래쪽 행부터, 깨어 있는 덩어리에서 mask[원소]가 켜진 칸만 fn에 넘긴다.
 *  행마다 좌우 방향을 무작위로 바꿔 한쪽 쏠림을 없앤다. */
export function forEachBottomUp(world, mask, fn) {
  const { w, h, g, stamp } = world;
  const tick = world.tick;
  for (let y = Math.min(h - 1, world.rowMax); y >= world.rowMin; y--) {
    const n = awakeSpans(world, y, spans);
    if (n === 0) continue;
    const row = y * w;
    if (Math.random() < 0.5) {
      for (let s = 0; s < n; s++) {
        for (let x = spans[s * 2], xe = spans[s * 2 + 1]; x < xe; x++) {
          const i = row + x;
          if (mask[g[i]] !== 0 && stamp[i] !== tick) fn(i, x, y);
        }
      }
    } else {
      for (let s = n - 1; s >= 0; s--) {
        for (let x = spans[s * 2 + 1] - 1, xs = spans[s * 2]; x >= xs; x--) {
          const i = row + x;
          if (mask[g[i]] !== 0 && stamp[i] !== tick) fn(i, x, y);
        }
      }
    }
  }
}

// ── 속도 ──────────────────────────────────────────────────────────────
// 기체 매질의 밀도(물 = 100 기준). 파이썬판의 공기 0.5(물 5) 비율을 그대로 키웠다.
function mediumDensity(b) {
  if (b === EMPTY) return 10;
  if (IS_GAS[b]) return GAS_DENS[b] * 10;
  return DENS[b];
}

/** 가동 입자의 vy에 중력·부력·항력을 적용하고, 공중 낙하 기둥을 표시한다. */
export function updateVelocities(world) {
  const { w, h, g, vy, fallingCol } = world;
  const n = w * h;
  // 아래 행부터: 공중 낙하 기둥(아래가 기체인 가루 + 그 위로 이어진 가루)을 표시하며 vy 갱신.
  // 빈 행은 건너뛴다(빈칸의 vy는 옮길 때 이미 0, 낙하 표시는 막힌 칸에서만 읽음).
  // 잠든 덩어리는 정착해 있으므로(속도가 남은 칸은 잠들지 않음) 건너뛴다.
  for (let y = world.rowMax; y >= world.rowMin; y--) {
    const row = y * w;
    const ns = awakeSpans(world, y, spans);
    for (let s = 0; s < ns; s++) for (let x = spans[s * 2], xe = spans[s * 2 + 1]; x < xe; x++) {
      const i = row + x;
      const v = g[i];
      if (v === EMPTY) { fallingCol[i] = 0; continue; }
      const b = i + w < n ? g[i + w] : STONE; // 바닥 경계는 고체
      const falling = IS_GRAV[v] === 1 && i + w < n && (isAir(b) || fallingCol[i + w] === 1);
      fallingCol[i] = falling ? 1 : 0;
      // 액체는 속도 없이 매 틱 정해진 칸만큼 흐르므로 vy를 쓰지 않는다(빨리 잠들게 0으로)
      if (IS_GRAV[v] === 0) { vy[i] = 0; continue; }
      const myD = DENS[v];
      let med;
      if (falling) med = 10;
      else if (!(isAir(b) || IS_LIQUID[b])) med = myD; // 고체 위에 얹혀 쉼 → 부력 없음
      else if (b === v && IS_LIQUID[v]) med = myD;      // 같은 액체 기둥
      else med = mediumDensity(b);
      const accel = GRAVITY * (myD - med) / Math.max(myD, 10);
      let drag = AIR_DRAG;
      if (b === WATER || v === WATER) drag = WATER_DRAG;
      if (b === LAVA || b === ACID || v === LAVA || v === ACID) drag = DENSE_FLUID_DRAG;
      if (IS_LIQUID[v]) drag = Math.min(drag, 0.85);
      let nv = (vy[i] + accel) * drag;
      if (nv > MAX_VELOCITY) nv = MAX_VELOCITY;
      else if (nv < -MAX_VELOCITY) nv = -MAX_VELOCITY;
      vy[i] = nv;
    }
  }
}

// ── 가루(모래·재·소금·화약·얼음) ─────────────────────────────────────
/** 중력 원소 v가 매질 t로 들어갈 수 있는가. 기체는 모두 통과, 물은 모래·화약·소금만. */
function gravCanSwap(v, t) {
  if (IS_GAS[t]) return true;
  // 액체에는 자기보다 가벼운 것 속으로만 가라앉는다(재·눈·씨앗·나트륨은 물에 뜸,
  // 모래는 기름에도 가라앉음). 얼음은 아래 밀도 교환으로 따로 뜨고 가라앉는다.
  if (IS_LIQUID[t]) return v !== ICE && DENS[v] > DENS[t];
  return false;
}

const SALT_ORDER = [[-1, 0], [1, 0], [0, 1], [0, -1]];

/** 소금: 얼음 녹이기 → 정착했으면 물에 녹아들기. 처리가 끝났으면 true(이동 안 함). */
function saltReact(world, i, x, y) {
  const { w, h, g, life, temp } = world;
  for (let k = 0; k < 4; k++) {
    const nx = x + (k === 2 ? -1 : k === 3 ? 1 : 0);
    const ny = y + (k === 0 ? -1 : k === 1 ? 1 : 0);
    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
    const j = ny * w + nx;
    if ((g[j] === ICE || g[j] === SNOW) && Math.random() < 0.25) {
      g[j] = WATER; life[j] = 0;
      if (temp[j] < 1) temp[j] = 1;
      if (Math.random() < 0.5) { g[i] = EMPTY; life[i] = 0; return true; }
    }
  }
  const below = y + 1 < h ? g[i + w] : STONE;
  if (below === WATER || below === EMPTY) return false; // 아직 가라앉는 중
  let pay = life[i];
  let dissolved = false;
  // 옆 → 아래 → 위 순으로 녹여 진한 소금물이 위로 뜨지 않게
  for (const [dx, dy] of SALT_ORDER) {
    const nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
    const j = ny * w + nx;
    if (g[j] !== WATER) continue;
    const cap = 255 - life[j];
    if (cap <= 0) continue;
    const give = Math.min(SALT_DISSOLVE, pay, cap);
    life[j] += give;
    pay -= give;
    dissolved = true;
    break;
  }
  if (pay <= 0) { g[i] = EMPTY; life[i] = 0; return true; }
  life[i] = pay;
  return dissolved;
}

function gravFallOne(world, i0, x0, y0) {
  const { w, h, g, vy, fallingCol } = world;
  const v = g[i0];
  if (v === SALT && saltReact(world, i0, x0, y0)) return;
  if (g[i0] !== v) return;
  const floorFall = v !== ICE;   // 얼음만 부력으로 떠오를 수 있음
  const densitySwap = v === ICE;
  const myD = DENS[v];
  const speed = vy[i0];
  let dir = speed > 0 ? 1 : speed < 0 ? -1 : 0;
  if (floorFall && dir <= 0) dir = 1;
  if (dir === 0) return;
  const a = Math.abs(speed);
  let n;
  if (a >= 1) n = Math.min(Math.floor(a), MAXV);
  else if (a <= 0) n = 0;
  else n = Math.random() < a ? 1 : 0;
  if (floorFall && n < 1) n = 1;
  if (n === 0) return;

  let x = x0, y = y0, i = i0;
  let steps = n;
  while (steps > 0) {
    const ny = y + dir;
    if (ny < 0 || ny >= h) { vy[i] = 0; break; }
    const j = ny * w + x;
    const t = g[j];
    if (t === EMPTY) {
      let far = ny, k = 1;
      while (k < steps) {
        const ny2 = y + dir * (k + 1);
        if (ny2 < 0 || ny2 >= h || g[ny2 * w + x] !== EMPTY) break;
        far = ny2; k++;
      }
      const f = far * w + x;
      world.mv(i, f);
      y = far; i = f; steps -= k;
      continue;
    }
    if (gravCanSwap(v, t)) {
      world.sw(i, j);
      y = ny; i = j;
      if (IS_LIQUID[t]) vy[i] *= 0.55;
      steps--;
      continue;
    }
    if (densitySwap && IS_LIQUID[t]) {
      const td = DENS[t];
      if ((dir === 1 && myD > td) || (dir === -1 && myD < td)) {
        world.sw(i, j); y = ny; i = j; steps--; continue;
      }
    }
    if (dir !== 1) { vy[i] *= 0.4; break; }
    const d = Math.random() < 0.5 ? 1 : -1;
    let moved = false;
    for (let s = 0; s < 2 && !moved; s++) {
      const nx = x + (s === 0 ? d : -d);
      if (nx < 0 || nx >= w) continue;
      const k = ny * w + nx;
      const t2 = g[k];
      if (t2 === EMPTY) world.mv(i, k);
      else if (gravCanSwap(v, t2)) { world.sw(i, k); if (IS_LIQUID[t2]) vy[k] *= 0.55; }
      else if (densitySwap && IS_LIQUID[t2] && myD > DENS[t2]) world.sw(i, k);
      else continue;
      x = nx; y = ny; i = k; moved = true;
    }
    if (!moved) {
      if (!fallingCol[ny * w + x]) vy[i] *= 0.4; // 정착물에 부딪힐 때만 감속
      break;
    }
    steps--;
  }
}

export function gravPhase(world) {
  world.tick++;
  forEachBottomUp(world, IS_GRAV, (i, x, y) => gravFallOne(world, i, x, y));
}

// ── 액체 ──────────────────────────────────────────────────────────────
/** 액체(밀도 dv)가 c 매질로 내려갈 수 있는가. 빈칸·기체, 더 가벼운 액체. */
const liqSink = (c, dv) => isAir(c) || (IS_LIQUID[c] === 1 && DENS[c] < dv);

/** 고전적 액체 흐름: ① 아래로 여러 칸 ② 대각 아래 ③ 수평 분산. */
export function flowLiquid(world, i0, x0, y0) {
  const { w, h, g } = world;
  const v = g[i0];
  const dv = DENS[v];
  // 빠른 길: 아래·대각 아래로 못 가고 양옆도 막혔으면(꽉 찬 물 안쪽) 할 일이 없다
  const left = x0 > 0 ? g[i0 - 1] : STONE, right = x0 < w - 1 ? g[i0 + 1] : STONE;
  if (left !== EMPTY && right !== EMPTY) {
    if (y0 + 1 >= h) return;
    const j = i0 + w;
    if (!liqSink(g[j], dv) && (x0 === 0 || !liqSink(g[j - 1], dv))
      && (x0 === w - 1 || !liqSink(g[j + 1], dv))) return;
  }
  let x = x0, y = y0, i = i0;
  for (let s = 0; s < LIQUID_FALL_SPEED; s++) {
    if (y + 1 >= h) break;
    const j = i + w;
    const b = g[j];
    if (b === EMPTY) world.mv(i, j);
    else if (liqSink(b, dv)) world.sw(i, j);
    else break;
    y++; i = j;
  }
  if (!(y + 1 < h && liqSink(g[i + w], dv))) {
    const d = Math.random() < 0.5 ? 1 : -1;
    for (let s = 0; s < 2; s++) {
      const nx = x + (s === 0 ? d : -d);
      if (nx < 0 || nx >= w || y + 1 >= h) continue;
      const k = (y + 1) * w + nx;
      const b = g[k];
      if (b === EMPTY) world.mv(i, k);
      else if (liqSink(b, dv)) world.sw(i, k);
      else continue;
      y++; x = nx; i = k;
      break;
    }
  }
  if (y + 1 < h && liqSink(g[i + w], dv)) return;
  // 물기둥의 일부일 때만 옆으로 퍼진다(외톨이 한 칸 막은 정착 → 끝없는 출렁임 방지)
  const stacked = (y + 1 < h && g[i + w] === v) || (y - 1 >= 0 && g[i - w] === v);
  let target = x;
  const first = Math.random() < 0.5 ? 1 : -1;
  for (let s = 0; s < 2; s++) {
    const di = s === 0 ? first : -first;
    let far = x, drop = -1;
    for (let dist = 1; dist <= LIQUID_FLOW_RANGE; dist++) {
      const nx = x + di * dist;
      if (nx < 0 || nx >= w || g[y * w + nx] !== EMPTY) break;
      far = nx;
      if (y + 1 < h && liqSink(g[(y + 1) * w + nx], dv)) { drop = nx; break; }
    }
    if (drop !== -1) { target = drop; break; }
    if (far !== x && stacked) { target = far; break; }
  }
  if (target !== x) world.mv(i, y * w + target);
}

const FLOWS = new Uint8Array(256);
// 산은 부식 반응과 함께 reactions에서 흐른다
for (let v = 0; v < 256; v++) FLOWS[v] = IS_LIQUID[v] && v !== ACID ? 1 : 0;
const MUD_FLOW = 0.35; // 진흙은 끈적해서 가끔만 흐른다

/** 물·기름·용암 흐름(산은 부식 반응과 함께 reactions에서 처리). */
export function liquidPhase(world) {
  world.tick++;
  forEachBottomUp(world, FLOWS, (i, x, y) => {
    if (world.g[i] === MUD && Math.random() > MUD_FLOW) return;
    if (world.temp[i] < FREEZE_PT[world.g[i]]) return; // 어는점 아래에서는 굳어 흐르지 않는다
    flowLiquid(world, i, x, y);
  });
}

// ── 기체 ──────────────────────────────────────────────────────────────
const AMBIENT_K = AMBIENT_TEMP + 273;
/** 얼지 않은 액체인가(기포는 얼어붙은 액체를 뚫지 못한다). */
const isFluidLiquid = (world, j) => IS_LIQUID[world.g[j]] === 1 && world.temp[j] >= FREEZE_PT[world.g[j]];
const SMOKE_WASH = 0.3;
function touchesWater(world, x, y) {
  const { w, h, g } = world;
  const i = y * w + x;
  return (y > 0 && g[i - w] === WATER) || (y < h - 1 && g[i + w] === WATER)
    || (x > 0 && g[i - 1] === WATER) || (x < w - 1 && g[i + 1] === WATER);
}
const CO2_FADE = 0.0006;  // 이산화탄소가 공기에 섞여 사라질 확률(바닥에 오래 고인다)
const NITR_FADE = 0.008;  // 데워진 질소는 공기(78%가 질소)에 섞여 사라진다
const NITR_RISE = 0.5;
const NITR_COLD = -60;     // 이보다 차가운 질소는 가라앉는다
const COLD_NITR_DENS = 1.4;
const LIGHT_GAS_DENS = 0.2;
const GAS_SWAP_GAP = 0.1;  // 밀도 차이가 이보다 클 때만 자리를 바꾼다(비슷한 기체끼리 떨림 방지)    // 질소는 공기와 밀도가 비슷해 천천히 떠돈다

function gasRiseOne(world, i, x, y) {
  const { w, g, life, temp } = world;
  const v = g[i];
  if (v === SMOKE && life[i] > 0) {
    life[i]--;
    // 물에 닿은 연기는 씻겨 내려간다(빗물이 연기를 걷어 냄)
    if (life[i] === 0 || (Math.random() < SMOKE_WASH && touchesWater(world, x, y))) { g[i] = EMPTY; life[i] = 0; return; }
  }
  // 기체 밀도는 절대온도에 반비례한다: 뜨거운 이산화황·이산화탄소는 떠올랐다가 식으면 가라앉는다
  const d = GAS_DENS[v] * AMBIENT_K / (Math.max(temp[i], -200) + 273);
  // 기체는 무거워도 액체 속에서는 거품으로 떠오른다
  if (y > 0 && isFluidLiquid(world, i - w)) { world.sw(i, i - w); return; }
  if (GAS_DENS[v] > HEAVY_GAS_DENS && d > 1) {
    // 무거운 기체(이산화탄소·이산화황·염소)는 바닥에 고였다가 천천히 공기에 섞인다
    if (Math.random() < CO2_FADE) { g[i] = EMPTY; return; }
    heavySink(world, i, x, y, d);
    return;
  }
  if (v === NITR) {
    // 막 끓어 나온 차가운 질소는 공기보다 무거워 바닥으로 깔린다
    if (temp[i] < NITR_COLD) { heavySink(world, i, x, y, COLD_NITR_DENS); return; }
    if (temp[i] > 0 && Math.random() < NITR_FADE) { g[i] = EMPTY; return; }
    if (Math.random() > NITR_RISE) { gasSideways(world, i, x, y, Math.random() < 0.5 ? 1 : -1); return; }
  }
  const dir = Math.random() < 0.5 ? 1 : -1;
  if (y === 0) { gasSideways(world, i, x, 0, dir); return; }
  const up = i - w;
  const above = g[up];
  if (above === EMPTY) {
    world.mv(i, up);
    // 수소·헬륨은 아주 가벼워 한 틱에 두 칸까지 오른다
    if (d < LIGHT_GAS_DENS && y >= 2 && g[up - w] === EMPTY) world.mv(up, up - w);
  } else if (isFluidLiquid(world, up)) {
    world.sw(i, up); // 기포 부력: 기체가 액체를 뚫고 떠오름
  } else if (IS_GAS[above] && GAS_DENS[above] > d + GAS_SWAP_GAP) {
    world.sw(i, up); // 더 무거운 기체 위로 올라감
  } else if (!gasSideways(world, i, x, y - 1, dir)) {
    gasSideways(world, i, x, y, dir);
  }
}

/** 무거운 기체(밀도 d)는 아래로 가라앉아 바닥에 고인다. */
function heavySink(world, i, x, y, d) {
  const { w, h, g } = world;
  const dir = Math.random() < 0.5 ? 1 : -1;
  if (y + 1 < h) {
    const dn = i + w;
    const b = g[dn];
    if (b === EMPTY) { world.mv(i, dn); return; }
    if (IS_GAS[b] && GAS_DENS[b] < d - GAS_SWAP_GAP) { world.sw(i, dn); return; } // 더 가벼운 기체 아래로
    if (gasSideways(world, i, x, y + 1, dir)) return;
  }
  // 바닥을 따라 액체처럼 낮은 곳으로 흘러간다
  if (!heavyFlow(world, i, x, y, dir)) heavyFlow(world, i, x, y, -dir);
}

const HEAVY_FLOW_RANGE = 3;
/** 같은 행에서 dir 쪽으로 빈칸이 이어지는 만큼(최대 HEAVY_FLOW_RANGE) 옮긴다. */
function heavyFlow(world, i, x, y, dir) {
  const { w, g } = world;
  let k = i;
  for (let s = 1; s <= HEAVY_FLOW_RANGE; s++) {
    const nx = x + dir * s;
    if (nx < 0 || nx >= w || g[y * w + nx] !== EMPTY) break;
    k = y * w + nx;
  }
  if (k === i) return false;
  world.mv(i, k);
  return true;
}

/** 행 yy의 양옆 빈칸으로 옮긴다(먼저 dir 쪽). 옮겼으면 true. */
function gasSideways(world, i, x, yy, dir) {
  const { w, g } = world;
  for (let s = 0; s < 2; s++) {
    const nx = x + (s === 0 ? dir : -dir);
    if (nx < 0 || nx >= w) continue;
    const k = yy * w + nx;
    if (g[k] === EMPTY) { world.mv(i, k); return true; }
  }
  return false;
}

/** 위쪽 행부터(위로 올라간 기체를 같은 틱에 또 옮기지 않게). */
export function gasPhase(world) {
  world.tick++;
  const { w, g, stamp } = world;
  const c = world.counts;
  if (GAS_LIST.every((v) => c[v] === 0)) return;
  for (let y = world.rowMin; y <= world.rowMax; y++) {
    const ns = awakeSpans(world, y, spans);
    for (let s = 0; s < ns; s++) for (let x = spans[s * 2], xe = spans[s * 2 + 1]; x < xe; x++) {
      const i = y * w + x;
      if (IS_GAS[g[i]] && stamp[i] !== world.tick) gasRiseOne(world, i, x, y);
    }
  }
}
