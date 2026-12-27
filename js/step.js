// 한 틱의 순서. 파이썬판 World.step()의 단계 순서를 그대로 따른다.
import { updateVelocities, liquidPhase, gravPhase, gasPhase } from './movement.js';
import {
  lavaPhase, gunpowderTouchPhase, gunpowderIgnitePhase, acidPhase, hydrogenPhase,
  firePhase, explosivesPhase, plantPhase,
} from './reactions.js';
import { electricityPhase } from './electricity.js';
import { chemistryPhase } from './chemistry.js';
import { materialsPhase } from './materials.js';
import { compoundsPhase } from './compounds.js';
import { compounds2Phase } from './compounds2.js';
import { gadgetsPhase } from './gadgets.js';
import { compounds3Phase } from './compounds3.js';
import { lifePhase } from './life.js';
import { nuclearPhase } from './nuclear.js';
import { diffuseTemp, phaseTransitions, diffusePressure, diffuseSalinity } from './thermal.js';
import { snapshot, updateAwake } from './chunks.js';
import { LAVA, MOLT, GUNP, ACID, TNT, BATT, NITG } from './elements.js';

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

const always = () => true;
// [이름, 단계, 실행 조건(틱 시작 때 원소 수로 판단)]
const PHASES = [
  ['velocity', updateVelocities, always],                 // 0: 중력·부력·항력
  ['lava', lavaPhase, (c) => c[LAVA] + c[MOLT] > 0],       // 1: 용암·쇳물 반응
  ['liquid', liquidPhase, always],                         //    물·기름·용암 흐름
  ['gunpowderTouch', gunpowderTouchPhase, (c) => c[GUNP] > 0],
  ['powder', gravPhase, always],                           //    가루 낙하(소금 용해 포함)
  ['acid', acidPhase, (c) => c[ACID] > 0],                 //    산 부식 + 흐름
  ['gas', gasPhase, always],                               // 2: 기체 상승
  ['hydrogen', hydrogenPhase, always],                     //    수소 연소(웹판 추가)
  ['fire', firePhase, always],                             // 3: 불
  ['explosives', explosivesPhase, (c) => c[TNT] + c[BATT] + c[NITG] > 0], // 4: TNT·배터리·니트로글리세린 폭발
  ['electricity', electricityPhase, always],               // 5: 전기
  ['gunpowderIgnite', gunpowderIgnitePhase, (c) => c[GUNP] > 0], // 6: 화약 점화
  ['plant', plantPhase, always],                           // 7: 식물
  ['chemistry', chemistryPhase, always],                   //    나트륨·시멘트·씨앗·녹·테르밋(웹판 추가)
  ['materials', materialsPhase, always],                   //    염소·흙·이끼·에탄올·장치(12/26)
  ['compounds', compoundsPhase, always],                   //    베이킹소다·설탕·효모·생석회·네온 등(12/26 셋째)
  ['compounds2', compounds2Phase, always],                 //    탄화칼슘·황산구리·식초·브로민·갈륨 등(12/27 넷째)
  ['gadgets', gadgetsPhase, always],                       //    불꽃놀이·선풍기·자석·해조류·덩굴(12/27 넷째)
  ['compounds3', compounds3Phase, always],                 //    질산칼륨·과망간산칼륨·플루오린·오존·면화약 등(12/27 다섯째)
  ['life', lifePhase, always],                             //    물고기·대나무·버섯·레이저·펌프(12/27 다섯째)
  ['nuclear', nuclearPhase, always],                       //    중성자·핵분열(웹판 추가)
  ['heat', diffuseTemp, always],                           // 8: 열·상변화·압력·염분
  ['transitions', phaseTransitions, always],
  ['pressure', diffusePressure, always],
  ['salinity', diffuseSalinity, always],
  ['awake', updateAwake, always],                          // 9: 다음 틱에 깨울 덩어리
];

/** @param {import('./world.js').World} world  world.prof 가 객체면 단계별 시간(ms)을 더해 둔다. */
export function step(world) {
  countElements(world);
  snapshot(world);
  const c = world.counts;
  if (world.rowMax < 0) {               // 빈 화면: 남은 열·압력만 식힌다
    diffuseTemp(world);
    diffusePressure(world);
    world.awake.fill(0);
    return;
  }
  const prof = world.prof;
  for (const [name, run, when] of PHASES) {
    if (!when(c)) continue;
    if (!prof) { run(world); continue; }
    const t = performance.now();
    run(world);
    prof[name] = (prof[name] || 0) + performance.now() - t;
  }
}
