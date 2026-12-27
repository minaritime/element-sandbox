// 움직임: 속도(중력·부력·항력), 가루 낙하, 액체 흐름, 기체 상승.
// 파이썬판의 Numba 함수(_grav_fall_njit, _flow_liquids_njit, _gas_rise_njit)와 같은 규칙.
import {
  EMPTY, SAND, WATER, STONE, OXYGEN, STEAM, ICE, LAVA, SMOKE, OIL, GUNP, ACID,
  SALT, ASH, HYDR, NITR, CO2, SNOW, LN2, MOLT, DENS, ETOH, HG, MUD, LWAX, GAS_LIST, FREEZE_PT,
  GAS_DENS, HEAVY_GAS_DENS, IS_GAS, IS_LIQUID, IS_GRAV, isAir, AMBIENT_TEMP,
  GRAVITY, AIR_DRAG, WATER_DRAG, DENSE_FLUID_DRAG, MAX_VELOCITY,
  LIQUID_FALL_SPEED, LIQUID_FLOW_RANGE, SALT_DISSOLVE, FEPW, FEPW_HELD, IS_FLOATER, GLYC, HONY,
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
      // 액체는 속도 없이 매 틱 정해진 칸만큼 흐르므로 vy를 쓰지 않는다(빨리 잠들게 0으로).
      // 기체는 vy에 솟는 중이라는 표시를 지니므로 그대로 둔다(기체 단계가 관리)
      if (IS_GRAV[v] === 0) { if (!IS_GAS[v]) vy[i] = 0; continue; }
      // 뜨는 조각 덩어리는 아래 칸의 속도를 물려받아 한 덩어리로 떠오른다(아래 행부터 훑으므로 이미 갱신됨)
      if (IS_FLOATER[v] && b === v) { vy[i] = vy[i + w]; continue; }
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
  if (v === FEPW && world.life[i0] >= FEPW_HELD) { vy[i0] = 0; return; } // 자석에 붙었거나 끌려가는 철가루
  if (g[i0] !== v) return;
  const floats = v === ICE || IS_FLOATER[v] === 1;
  const floorFall = !floats;     // 얼음·스티로폼·코르크만 부력으로 떠오를 수 있음
  const densitySwap = floats;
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
    if (dir === -1 && IS_FLOATER[v] && isAir(t)) { vy[i] = 0; break; } // 떠오른 조각은 수면에서 멈춘다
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
    if (dir !== 1 || IS_FLOATER[v]) { vy[i] *= 0.4; break; } // 뜨는 조각은 미끄러지지 않고 모양을 지킨다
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
  const range = FLOW_RANGE[v];
  const dv = DENS[v];
  // 빠른 길: 아래·대각 아래로 못 가고 양옆도 막혔으면(꽉 찬 물 안쪽) 할 일이 없다
  const left = x0 > 0 ? g[i0 - 1] : STONE, right = x0 < w - 1 ? g[i0 + 1] : STONE;
  if (!isOpen(left) && !isOpen(right)) {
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
    for (let dist = 1; dist <= range; dist++) {
      const nx = x + di * dist;
      if (nx < 0 || nx >= w || !isOpen(g[y * w + nx])) break;
      far = nx;
      if (y + 1 < h && liqSink(g[(y + 1) * w + nx], dv)) { drop = nx; break; }
    }
    if (drop !== -1) { target = drop; break; }
    if (far !== x && stacked) { target = far; break; }
  }
  if (target === x) return;
  const k = y * w + target;
  if (g[k] === EMPTY) world.mv(i, k); else world.sw(i, k); // 바닥에 깔린 무거운 기체도 밀어내고 퍼진다
}

/** 액체가 옆으로 흘러들 수 있는 칸: 빈칸이나 기체 */
const isOpen = (v) => v === EMPTY || IS_GAS[v] === 1;

const FLOWS = new Uint8Array(256);
// 산은 부식 반응과 함께 reactions에서 흐른다
for (let v = 0; v < 256; v++) FLOWS[v] = IS_LIQUID[v] && v !== ACID ? 1 : 0;
// 끈적한 액체는 가끔만 흐른다(틱마다 흐를 확률)
const FLOW_PROB = new Float32Array(256).fill(1);
FLOW_PROB[MUD] = 0.35;
FLOW_PROB[GLYC] = 0.3;   // 글리세린: 물의 약 1400배 점도
FLOW_PROB[HONY] = 0.05;  // 꿀: 물의 수천 배 점도
// 한 번 흐를 때 옆으로 갈 수 있는 거리(끈적할수록 짧다)
const FLOW_RANGE = new Uint8Array(256).fill(LIQUID_FLOW_RANGE);
FLOW_RANGE[GLYC] = 4;
FLOW_RANGE[HONY] = 1;

/** 물·기름·용암 흐름(산은 부식 반응과 함께 reactions에서 처리). */
export function liquidPhase(world) {
  world.tick++;
  forEachBottomUp(world, FLOWS, (i, x, y) => {
    // 끈적한 액체는 가끔만 흐른다(공중에서는 그대로 떨어진다)
    const below = y + 1 < world.h ? world.g[i + world.w] : STONE;
    if (Math.random() > FLOW_PROB[world.g[i]] && !isAir(below)) return;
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
const NITR_COLD = -60;     // 이보다 차가운 질소는 가라앉는다
const COLD_NITR_DENS = 1.4;
const GAS_SWAP_GAP = 0.1;  // 밀도 차이가 이보다 클 때만 자리를 바꾼다(비슷한 기체끼리 떨림 방지)
// 기체는 밀도 차이만큼만 뜨거나 가라앉고, 나머지 틱에는 사방으로 퍼진다(확산).
// 공기와 밀도가 비슷한 질소·산소·네온은 거의 퍼지기만 해서 방 안을 채우고,
// 수소·헬륨처럼 아주 가벼운 기체도 천장에 판처럼 붙지 않고 위로 갈수록 짙은 구름이 된다.
const BUOY_K = 1;         // 뜨는 틱의 비율 = BUOY_K × (밀도 차)² (멈춘 기체는 × 덩어리 정도)
const SINK_K = 3;         // 무거운 기체는 바닥에 더 잘 고인다
// 솟거나 가라앉는 중인 기체는 vy에 이 값을 지녀(덩어리 둘레가 흩어져도 함께 움직임),
// 천장·바닥·멈춘 기체에 막히면 0이 된다. 덩어리를 깨우는 기준(0.1)보다 작다.
const GAS_MOVING = 0.05;
// 이만큼 잘 뜨거나 가라앉는 기체만 기세를 지닌다(수소·헬륨·메탄·이산화탄소·염소 등).
// 공기와 밀도가 비슷한 네온·암모니아·산소는 오르는 동안 공기와 섞여 흩어진다.
const MOMENTUM_MIN = 0.2;
const CONVECT_FROM = 40;  // 이보다 뜨거운 기체는 대류로 솟는다(수증기·연기 기둥)
const CONVECT_SPAN = 200; // 이만큼 더 뜨거우면 최대로
const CONVECT_K = 0.7;
const BUOY_MAX = 0.9;
const PARCEL = [0.1, 0.6, 1]; // 뒤를 받치는 같은 기체가 0·1·2칸일 때 덩어리 정도
const GAS_MIX = 0.3;      // 퍼질 때 옆의 다른 기체와 섞일 확률
const DIFF_DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];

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
  if (y > 0 && isFluidLiquid(world, i - w)) { world.sw(i, i - w); world.vy[i - w] = GAS_MOVING; return; }
  // 무거운 기체(이산화탄소·이산화황·염소)는 바닥에 고였다가 천천히 공기에 섞인다
  if (GAS_DENS[v] > HEAVY_GAS_DENS && d > 1 && Math.random() < CO2_FADE) { g[i] = EMPTY; return; }
  if (v === NITR) {
    // 막 끓어 나온 차가운 질소는 공기보다 무거워 바닥으로 깔린다
    if (temp[i] < NITR_COLD) { heavySink(world, i, x, y, COLD_NITR_DENS); return; }
    if (temp[i] > 0 && Math.random() < NITR_FADE) { g[i] = EMPTY; return; }
  }
  const lift = 1 - d;
  const convect = lift > 0 ? Math.min(1, Math.max(0, (temp[i] - CONVECT_FROM) / CONVECT_SPAN)) * CONVECT_K : 0;
  // 움직이는 중이 아니면, 뒤를 받치는 같은 기체(뜨면 아래, 가라앉으면 위)가 있는 덩어리만
  // 부력으로 떠나고, 옅게 흩어진 칸이나 천장·바닥에 한 줄로 붙은 칸은 거의 퍼지기만 한다
  const pull = lift * lift * (lift > 0 ? BUOY_K : SINK_K);
  const keeps = pull >= MOMENTUM_MIN;
  const moving = keeps && world.vy[i] !== 0;
  const same = moving ? 2 : sameBehind(world, i, y, v, lift > 0 ? 1 : -1);
  const directed = pull * PARCEL[same] + convect;
  if (Math.random() >= Math.min(BUOY_MAX, directed)) { gasDiffuse(world, i, x, y); return; }
  const to = d > 1 ? heavySink(world, i, x, y, d) : gasRise(world, i, x, y, d);
  if (to >= 0 && same > 0 && keeps) world.vy[to] = GAS_MOVING; // 덩어리가 떠나면 기세가 붙는다(막히면 각 함수가 지운다)
}

/** 위로(또는 비스듬히 위로) 옮긴다. 옮긴 칸 번호, 못 오르면 -1. */
function gasRise(world, i, x, y, d) {
  const { w, g, vy } = world;
  const dir = Math.random() < 0.5 ? 1 : -1;
  if (y === 0) { vy[i] = 0; gasSideways(world, i, x, 0, dir); return -1; }
  const up = i - w;
  const above = g[up];
  if (above === EMPTY) { world.mv(i, up); return up; }
  if (isFluidLiquid(world, up)) { world.sw(i, up); return up; } // 기포 부력: 기체가 액체를 뚫고 떠오름
  if (IS_GAS[above] && GAS_DENS[above] > d + GAS_SWAP_GAP) { world.sw(i, up); return up; } // 더 무거운 기체 위로
  for (let s = 0; s < 2; s++) { // 비스듬히 위로
    const nx = x + (s === 0 ? dir : -dir);
    if (nx < 0 || nx >= w) continue;
    const k = up - x + nx;
    if (g[k] === EMPTY) { world.mv(i, k); return k; }
  }
  // 앞에서 솟는 중인 같은 기체에 막혔으면 기세를 지닌 채 기다린다
  if (above === g[i] && vy[up] !== 0) return i;
  vy[i] = 0; // 막혔다: 멈춘 기체가 된다
  gasSideways(world, i, x, y, dir);
  return -1;
}

/** 움직이는 방향의 반대쪽(dy: 1이면 아래) 두 칸 가운데 같은 기체 수(한 칸 떨어져도 덩어리로 본다). */
function sameBehind(world, i, y, v, dy) {
  const { w, h, g } = world;
  let n = 0;
  for (let s = 1; s <= 2; s++) {
    const yy = y + dy * s;
    if (yy >= 0 && yy < h && g[i + dy * s * w] === v) n++;
  }
  return n;
}

/** 사방 한 칸으로 퍼진다: 빈칸이면 옮기고, 다른 기체면 가끔 자리를 바꿔 섞인다. */
function gasDiffuse(world, i, x, y) {
  const { w, h, g } = world;
  const [dx, dy] = DIFF_DIRS[(Math.random() * 4) | 0];
  const nx = x + dx, ny = y + dy;
  if (nx < 0 || nx >= w || ny < 0 || ny >= h) return;
  const k = ny * w + nx;
  const t = g[k];
  if (t === EMPTY) world.mv(i, k);
  else if (IS_GAS[t] && t !== g[i] && Math.random() < GAS_MIX) world.sw(i, k);
}

/** 무거운 기체(밀도 d)는 아래로 가라앉아 바닥에 고인다. */
function heavySink(world, i, x, y, d) {
  const { w, h, g, vy } = world;
  const dir = Math.random() < 0.5 ? 1 : -1;
  if (y + 1 < h) {
    const dn = i + w;
    const b = g[dn];
    if (b === EMPTY) { world.mv(i, dn); return dn; }
    if (IS_GAS[b] && GAS_DENS[b] < d - GAS_SWAP_GAP) { world.sw(i, dn); return dn; } // 더 가벼운 기체 아래로
    for (let s = 0; s < 2; s++) { // 비스듬히 아래로
      const nx = x + (s === 0 ? dir : -dir);
      if (nx < 0 || nx >= w) continue;
      const k = dn - x + nx;
      if (g[k] === EMPTY) { world.mv(i, k); return k; }
    }
    if (b === g[i] && vy[dn] !== 0) return i; // 앞에서 가라앉는 중인 같은 기체를 기다린다
  }
  // 막혔다: 멈춘 기체가 되어 바닥을 따라 액체처럼 낮은 곳으로 흘러간다
  vy[i] = 0;
  if (!heavyFlow(world, i, x, y, dir)) heavyFlow(world, i, x, y, -dir);
  return -1;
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

/**
 * 계산 순서를 틱마다 가로·세로로 번갈아 뒤집는다. 한 방향으로만 훑으면 빽빽한 기체가
 * 훑는 쪽(왼쪽·위)으로는 한 틱에 줄줄이 밀려가고 반대쪽으로는 못 가서 한쪽 벽에 쏠린다.
 * 한 틱에 두 번 옮겨지는 것은 stamp가 막는다.
 */
export function gasPhase(world) {
  world.tick++;
  const { w, g, stamp, tick } = world;
  const c = world.counts;
  if (GAS_LIST.every((v) => c[v] === 0)) return;
  const xRev = (tick & 1) === 1, yRev = (tick & 2) === 2;
  const y0 = yRev ? world.rowMax : world.rowMin, y1 = yRev ? world.rowMin - 1 : world.rowMax + 1, dy = yRev ? -1 : 1;
  for (let y = y0; y !== y1; y += dy) {
    const ns = awakeSpans(world, y, spans);
    for (let q = 0; q < ns; q++) {
      const s = xRev ? ns - 1 - q : q;
      const xs = spans[s * 2], xe = spans[s * 2 + 1];
      for (let k = xs; k < xe; k++) {
        const x = xRev ? xe - 1 - (k - xs) : k;
        const i = y * w + x;
        if (IS_GAS[g[i]] && stamp[i] !== tick) gasRiseOne(world, i, x, y);
      }
    }
  }
}
