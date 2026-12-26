// 프리셋을 짓는 도구: 사각형, 그릇, 선, 바닥(400×300 격자 기준).
import { STONE, ELEMENT_BY_ID } from './elements.js';

export const SALTY = 220;  // 진한 소금물의 염분(life, 최대 255)

/** 사각형 [x0,x1) × [y0,y1)을 한 원소로 채운다. opts.life·opts.temp로 기본값을 바꾼다. */
export function rect(world, x0, y0, x1, y1, v, opts = {}) {
  const e = ELEMENT_BY_ID.get(v);
  const life = opts.life ?? e.initialLife;
  const temp = opts.temp ?? e.defaultTemp;
  const xa = Math.max(0, x0), xb = Math.min(world.w, x1);
  const ya = Math.max(0, y0), yb = Math.min(world.h, y1);
  for (let y = ya; y < yb; y++) {
    for (let x = xa; x < xb; x++) {
      if (opts.sparse && Math.random() < opts.sparse) continue;
      world.set(y * world.w + x, v, life, temp);
    }
  }
}

/** 위가 열린 그릇(바닥과 양 벽, 두께 t). 안쪽은 x0+t..x1-t, 바닥 위까지. */
export function cup(world, x0, y0, x1, y1, v, t = 3) {
  rect(world, x0, y0, x0 + t, y1, v);
  rect(world, x1 - t, y0, x1, y1, v);
  rect(world, x0, y1 - t, x1, y1, v);
}

export function line(world, x0, y0, x1, y1, v, t = 2) {
  if (y0 === y1) rect(world, Math.min(x0, x1), y0, Math.max(x0, x1) + 1, y0 + t, v);
  else rect(world, x0, Math.min(y0, y1), x0 + t, Math.max(y0, y1) + 1, v);
}

export const floor = (world, top = 285) => rect(world, 0, top, world.w, world.h, STONE);
