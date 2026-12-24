// 한 틱의 순서. 파이썬판 World.step()의 단계 순서를 그대로 따른다.
import { updateVelocities, liquidPhase, gravPhase, gasPhase } from './movement.js';
import {
  lavaPhase, gunpowderTouchPhase, gunpowderIgnitePhase, acidPhase, hydrogenPhase,
  firePhase, explosivesPhase, plantPhase,
} from './reactions.js';
import { electricityPhase } from './electricity.js';
import { diffuseTemp, phaseTransitions, diffusePressure, diffuseSalinity } from './thermal.js';
import { LAVA, GUNP, ACID, TNT, BATT } from './elements.js';

/** 원소별 칸 수와, 무언가 들어 있는 행의 범위(빈 행은 모든 단계가 건너뜀). */
function countElements(world) {
  const c = world.counts;
  c.fill(0);
  const { g, w, h } = world;
  let rowMin = h, rowMax = -1;
  for (let y = 0; y < h; y++) {
    const row = y * w;
    let filled = false;
    for (let x = 0; x < w; x++) {
      const v = g[row + x];
      c[v]++;
      if (v !== 0) filled = true;
    }
    if (filled) {
      if (y < rowMin) rowMin = y;
      rowMax = y;
    }
  }
  world.rowMin = rowMin;
  world.rowMax = rowMax;
}

/** @param {import('./world.js').World} world */
export function step(world) {
  countElements(world);
  const c = world.counts;
  if (world.rowMax < 0) {               // 빈 화면: 남은 열·압력만 식힌다
    diffuseTemp(world);
    diffusePressure(world);
    return;
  }
  updateVelocities(world);                 // 0: 중력·부력·항력
  if (c[LAVA] > 0) lavaPhase(world);       // 1: 용암 반응
  liquidPhase(world);                      //    물·기름·용암 흐름
  if (c[GUNP] > 0) gunpowderTouchPhase(world);
  gravPhase(world);                        //    가루 낙하(소금 용해 포함)
  if (c[ACID] > 0) acidPhase(world);       //    산 부식 + 흐름
  gasPhase(world);                         // 2: 기체 상승
  hydrogenPhase(world);                    //    수소 연소(웹판 추가)
  firePhase(world);                        // 3: 불
  if (c[TNT] > 0 || c[BATT] > 0) explosivesPhase(world); // 4: TNT·배터리 폭발
  electricityPhase(world);                 // 5: 전기
  if (c[GUNP] > 0) gunpowderIgnitePhase(world); // 6: 화약 점화
  plantPhase(world);                       // 7: 식물
  diffuseTemp(world);                      // 8: 열·상변화·압력·염분
  phaseTransitions(world);
  diffusePressure(world);
  diffuseSalinity(world);
}
