// 덩어리(16x16칸) 단위로 잠재우기. 지난 틱에 아무것도 바뀌지 않은 덩어리는 움직임
// 처리(속도·낙하·흐름·기체)를 건너뛴다. 파이썬판의 활성 칸 추적과 같은 역할.
export const CHUNK = 16;
const SHIFT = 4;
// 액체는 옆으로 20칸까지 흐르므로 가로로 두 덩어리(32칸)까지 깨운다
const WAKE_X = 2;
const WAKE_Y = 1;
const VY_AWAKE = 0.1;
const BAND_MARGIN = 14; // 폭발 압력파 반경(12)보다 넉넉히 // 아직 속도가 남은 입자는 계속 깨워 둔다(공중에서 잠들지 않게)

export function initChunks(world) {
  world.cw = Math.ceil(world.w / CHUNK);
  world.ch = Math.ceil(world.h / CHUNK);
  world.awake = new Uint8Array(world.cw * world.ch).fill(1);
  world.dirty = new Uint8Array(world.cw * world.ch);
  world.prevG = new Uint8Array(world.w * world.h);
  world.prevLife = new Uint16Array(world.w * world.h);
}

/** 칸 영역을 이번 틱부터 깨운다(칠하기, 지우기). */
export function wakeRect(world, x0, y0, x1, y1) {
  const cx0 = Math.max(0, (x0 >> SHIFT) - 1), cx1 = Math.min(world.cw - 1, (x1 >> SHIFT) + 1);
  const cy0 = Math.max(0, (y0 >> SHIFT) - 1), cy1 = Math.min(world.ch - 1, (y1 >> SHIFT) + 1);
  for (let cy = cy0; cy <= cy1; cy++) {
    for (let cx = cx0; cx <= cx1; cx++) world.awake[cy * world.cw + cx] = 1;
  }
}

export function wakeAll(world) {
  world.awake.fill(1);
}

/** 틱 시작: 비교용으로 지금 상태를 떠 둔다. */
export function snapshot(world) {
  world.prevG.set(world.g);
  world.prevLife.set(world.life);
}

/** 틱 끝: 바뀐 칸이나 속도가 남은 칸이 있는 덩어리와 그 이웃을 다음 틱에 깨운다. */
export function updateAwake(world) {
  const { w, h, g, life, vy, prevG, prevLife, cw, ch, dirty, awake } = world;
  dirty.fill(0);
  // 틱 시작 때 비어 있던 행 밖으로는 낙하·폭발로 몇 칸만 바뀔 수 있다
  const y0 = Math.max(0, world.rowMin - BAND_MARGIN), y1 = Math.min(h, world.rowMax + BAND_MARGIN + 1);
  for (let y = y0; y < y1; y++) {
    const row = y * w;
    const crow = (y >> SHIFT) * cw;
    for (let x = 0; x < w; x++) {
      const i = row + x;
      if (g[i] !== prevG[i] || life[i] !== prevLife[i] || vy[i] > VY_AWAKE || vy[i] < -VY_AWAKE) {
        dirty[crow + (x >> SHIFT)] = 1;
        x = ((x >> SHIFT) + 1) * CHUNK - 1; // 이 덩어리는 이미 깨어남 → 다음 덩어리로
      }
    }
  }
  awake.fill(0);
  for (let cy = 0; cy < ch; cy++) {
    for (let cx = 0; cx < cw; cx++) {
      if (!dirty[cy * cw + cx]) continue;
      for (let dy = -WAKE_Y; dy <= WAKE_Y; dy++) {
        const ny = cy + dy;
        if (ny < 0 || ny >= ch) continue;
        for (let dx = -WAKE_X; dx <= WAKE_X; dx++) {
          const nx = cx + dx;
          if (nx >= 0 && nx < cw) awake[ny * cw + nx] = 1;
        }
      }
    }
  }
}

/** 행 y에서 깨어 있는 덩어리들의 x 구간을 out에 [시작, 끝) 쌍으로 담고 쌍 수를 돌려준다.
 *  이웃한 깨어 있는 덩어리는 한 구간으로 합친다. */
export function awakeSpans(world, y, out) {
  const { w, cw, awake } = world;
  const crow = (y >> SHIFT) * cw;
  let n = 0;
  let c = 0;
  while (c < cw) {
    if (!awake[crow + c]) { c++; continue; }
    const start = c;
    while (c < cw && awake[crow + c]) c++;
    out[n * 2] = start * CHUNK;
    out[n * 2 + 1] = Math.min(w, c * CHUNK);
    n++;
  }
  return n;
}
