// 원소 사이의 반응: 용암, 산, 불, 폭발물, 수소, 식물.
import {
  EMPTY, SAND, WATER, STONE, WOOD, FIRE, OXYGEN, STEAM, ICE, LAVA, SMOKE, TNT,
  WIRE, SPRK, BATT, OIL, COAL, GUNP, ACID, PLNT, GLAS, METL, ASH, HYDR,
  TEMP_MAX, QUENCH_STONE_TEMP, TNT_TRIGGER_PRESSURE, BATT_EXPLODE_TEMP, AMBIENT_TEMP,
  H2_IGNITE_TEMP, H2_BURN_PRESSURE, ASH_GROW_BOOST, NEUTRAL_SALT,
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

const hasNeighbor = (world, x, y, pred) =>
  eachNeighbor4(world, x, y, (j) => pred(world.g[j]));

/** 젖은 칸(물 옆): 화약이 불붙지 않는다. */
export const isWet = (world, x, y) => hasNeighbor(world, x, y, (v) => v === WATER);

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

// ── 용암 ──────────────────────────────────────────────────────────────
/** 용암에 닿은 물 → 수증기 + 차갑게 굳은 돌, 용암 옆 가연물 점화, 얼음 융해. */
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
      if (g[j] !== LAVA || Math.random() >= 0.3) continue;
      g[j] = STONE; life[j] = 0; temp[j] = QUENCH_STONE_TEMP;
      g[i] = STEAM; life[i] = 250; temp[i] = 105;
      break;
    }
  }
  // 용암 옆에서 반응할 것(나무·식물·석탄·기름·얼음)이 없으면 용암 칸을 훑지 않는다
  if (c[WOOD] + c[PLNT] + c[COAL] + c[OIL] + c[ICE] > 0) for (let i = 0; i < n; i++) {
    if (g[i] !== LAVA) continue;
    const k = neighbors(i);
    for (let q = 0; q < k; q++) {
      const j = nb[q];
      const nv = g[j];
      if (nv === WOOD && Math.random() < 0.08) world.set(j, FIRE, 100);
      else if (nv === PLNT && Math.random() < 0.10) world.set(j, FIRE, 100);
      else if (nv === COAL && Math.random() < 0.06) world.set(j, FIRE, 180);
      else if (nv === OIL && Math.random() < 0.12) world.set(j, FIRE, 80);
      else if (nv === ICE) world.set(j, WATER, 0);
    }
  }
}

// ── 화약 ──────────────────────────────────────────────────────────────
/** 불·용암·전기에 닿은 마른 화약이 터진다(젖은 화약은 안 터짐). */
export function gunpowderTouchPhase(world) {
  const { w, g } = world;
  const trig = (v) => v === FIRE || v === LAVA || v === SPRK;
  const hits = collect(world, GUNP).filter((i) => {
    const x = i % w, y = (i / w) | 0;
    return hasNeighbor(world, x, y, trig) && !isWet(world, x, y);
  });
  for (const i of hits) if (g[i] === GUNP) world.explode((i / w) | 0, i % w, 3);
}

/** 압력·열·불꽃으로 화약 점화(파이썬판 Phase 6). */
export function gunpowderIgnitePhase(world) {
  const { w, g, temp, pressure } = world;
  const trig = (v) => v === FIRE || v === LAVA || v === SPRK;
  const hits = collect(world, GUNP).filter((i) => {
    const x = i % w, y = (i / w) | 0;
    if (isWet(world, x, y)) return false;
    return pressure[i] > 10 || temp[i] >= 200 || hasNeighbor(world, x, y, trig);
  });
  for (const i of hits) if (g[i] === GUNP) world.explode((i / w) | 0, i % w, 3);
}

// ── 산 ────────────────────────────────────────────────────────────────
// 산에 녹지 않는 것: 액체·기체·불·모래(이산화규소)·유리·전기
const ACID_IMMUNE = new Set([EMPTY, ACID, OXYGEN, STEAM, SMOKE, HYDR, FIRE, WATER, OIL, LAVA, SAND, SPRK, GLAS]);

function acidOne(world, i, x, y) {
  const { g, life, temp } = world;
  let consumed = false;
  eachNeighbor4(world, x, y, (j) => {
    const nv = g[j];
    if (ACID_IMMUNE.has(nv)) return false;
    if (nv === ASH) {
      // 중화: 재(탄산칼륨, 염기)가 산을 중화해 소금물이 되고 열이 난다
      if (Math.random() >= 0.3) return false;
      world.set(j, WATER, NEUTRAL_SALT, Math.min(TEMP_MAX, temp[j] + 15));
      world.set(i, WATER, NEUTRAL_SALT, Math.min(TEMP_MAX, temp[i] + 15));
      consumed = true;
      return true;
    }
    const isMetal = nv === WIRE || nv === BATT || nv === METL;
    let rate = 0.08;
    if (nv === WOOD || nv === PLNT || nv === COAL) rate = 0.20;
    else if (isMetal) rate = 0.02;
    else if (nv === ICE) rate = 0.15;
    if (Math.random() >= rate) return false;
    g[j] = EMPTY; life[j] = 0;
    if (isMetal) {
      // 산 + 금속: 발열 + 수소 기체 발생
      temp[i] = Math.min(TEMP_MAX, temp[i] + 40);
      if (Math.random() < 0.5) world.set(j, HYDR, 0, Math.max(temp[i], 90));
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
  if (!consumed && g[i] === ACID) flowLiquid(world, i, x, y);
}

const ACID_MASK = new Uint8Array(256);
ACID_MASK[ACID] = 1;

export function acidPhase(world) {
  world.tick++;
  forEachBottomUp(world, ACID_MASK, (i, x, y) => acidOne(world, i, x, y));
}

// ── 수소 ──────────────────────────────────────────────────────────────
/** 불·용암·전기에 닿거나 자연발화점을 넘은 수소가 순식간에 타며 수증기를 남긴다. */
export function hydrogenPhase(world) {
  const { w, g, temp } = world;
  if (world.counts[HYDR] === 0) return;
  const trig = (v) => v === FIRE || v === LAVA || v === SPRK;
  // 먼저 모두 고른 뒤 한꺼번에 태워, 불꽃 앞면이 한 틱에 한 칸씩 번지게 한다
  // 불꽃·용암·전기, 또는 방금 탄 자리의 뜨거운 수증기(발화점 이상)에 닿으면 불붙는다
  const burn = collect(world, HYDR).filter((i) =>
    temp[i] >= H2_IGNITE_TEMP || eachNeighbor4(world, i % w, (i / w) | 0,
      (j) => trig(g[j]) || temp[j] >= H2_IGNITE_TEMP));
  for (const i of burn) {
    if (g[i] !== HYDR) continue;
    // 2H₂ + O₂ → 2H₂O: 연기·재 없이 불꽃과 뜨거운 수증기만
    if (Math.random() < 0.6) world.set(i, FIRE, 6, 1100);
    else world.set(i, STEAM, 200, 700);
    world.fireFueled[i] = 0;
    if (world.pressure[i] < H2_BURN_PRESSURE) world.pressure[i] = H2_BURN_PRESSURE;
    world.hasPressure = true;
  }
}

// ── 불 ────────────────────────────────────────────────────────────────
/** 불 하나의 이웃 반응. 꺼졌으면 true. */
function fireNeighbors(world, i, x, y, st) {
  const { g, life, temp } = world;
  return eachNeighbor4(world, x, y, (j) => {
    const nv = g[j];
    if (nv === EMPTY || nv === SMOKE) st.air = true;
    if (nv === WOOD || nv === PLNT) {
      st.fuel = true;
      if (Math.random() < 0.18) world.set(j, FIRE, 110);
    } else if (nv === ICE) {
      st.fuel = true;
      if (Math.random() < 0.6) {
        if (Math.random() < 0.3) world.set(j, STEAM, 180, 105);
        else world.set(j, WATER, 0, 30);
      }
    } else if (nv === OXYGEN) {
      st.oxygen = true; st.fuel = true;
      const r = Math.random();
      if (r < 0.45) world.set(j, FIRE, 40, Math.max(temp[j], 900));
      else if (r < 0.60) world.set(j, SMOKE, 70);
    } else if (nv === WATER) {
      if (Math.random() < 0.5) {
        world.set(i, SMOKE, 60);
        if (Math.random() < 0.4) world.set(j, STEAM, 220, 105);
        return true;
      }
    } else if (nv === TNT) {
      world.explode((j / world.w) | 0, j % world.w, 6);
      return true;
    } else if (nv === GUNP) {
      if (isWet(world, j % world.w, (j / world.w) | 0)) return false;
      world.explode((j / world.w) | 0, j % world.w, 3);
      return true;
    } else if (nv === COAL) {
      st.fuel = true;
      if (Math.random() < 0.10) world.set(j, FIRE, 180);
    } else if (nv === OIL) {
      st.fuel = true;
      if (Math.random() < 0.25) world.set(j, FIRE, 80);
    }
    return false;
  });
}

export function firePhase(world) {
  const { w, g, life, temp, fireFueled } = world;
  if (world.counts[FIRE] === 0) return;
  for (const i of shuffle(collect(world, FIRE))) {
    if (g[i] !== FIRE) continue;
    const x = i % w, y = (i / w) | 0;
    const st = { air: false, oxygen: false, fuel: false };
    if (fireNeighbors(world, i, x, y, st)) continue;
    if (g[i] !== FIRE) continue;
    if (st.fuel) fireFueled[i] = 1;
    if (st.oxygen && life[i] < 150 && Math.random() < 0.35) life[i] = Math.min(255, life[i] + 6);
    if (!st.fuel && y > 0 && g[i - w] === EMPTY && Math.random() < 0.45) {
      world.mv(i, i - w);
      continue;
    }
    if (y > 0 && g[i - w] === EMPTY && Math.random() < 0.04) world.set(i - w, SMOKE, 100);
    let L = life[i];
    if (!st.air && !st.oxygen) L = Math.max(0, L - 4); // 질식
    else if (L > 0) L -= 1;
    life[i] = L;
    if (L === 0) {
      const fueled = fireFueled[i];
      fireFueled[i] = 0;
      const r = Math.random();
      if (r < 0.30 && fueled) world.set(i, ASH, 0, Math.max(temp[i], 60));
      else if (r < 0.55) world.set(i, SMOKE, 80);
      else world.set(i, EMPTY, 0);
    }
  }
  for (let i = 0; i < g.length; i++) if (g[i] !== FIRE) fireFueled[i] = 0;
}

// ── TNT·배터리 폭발 ───────────────────────────────────────────────────
export function explosivesPhase(world) {
  const { w, g, temp, pressure } = world;
  const touch = (v) => v === FIRE || v === LAVA;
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
}

// ── 식물 ──────────────────────────────────────────────────────────────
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
      if (v === WATER) water = true;
      else if (v === ASH) ash = true;
    }
  }
  return { water, ash };
}

const GROW_UP = [[0, -1], [-1, 0], [1, 0], [0, 1]];
const GROW_SIDE = [[-1, 0], [1, 0], [0, -1], [0, 1]];

export function plantPhase(world) {
  const { w, h, g, life, temp } = world;
  if (world.counts[PLNT] === 0) return;
  for (const i of collect(world, PLNT)) {
    if (g[i] !== PLNT) continue;
    const x = i % w, y = (i / w) | 0;
    const roots = scanRoots(world, x, y);
    life[i] = roots.water ? Math.min(255, life[i] + 4) : Math.max(0, life[i] - 1);
    if (temp[i] < 5 || life[i] < 30) continue;
    // 재는 칼륨 비료: 근처에 있으면 더 잘 자란다
    if (Math.random() > (roots.ash ? ASH_GROW_BOOST : 0.005)) continue;
    const dirs = Math.random() < 0.7 ? GROW_UP : GROW_SIDE;
    for (const [dx, dy] of dirs) {
      const nx = x + dx, ny = y + dy;
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const j = ny * w + nx;
      if (g[j] !== EMPTY) continue;
      world.set(j, PLNT, 100, AMBIENT_TEMP);
      break;
    }
  }
}

