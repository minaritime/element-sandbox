// 12/26에 더한 원소 20종(네온·텅스텐·아이오딘·효모·과산화수소 등)을 보여 주는 프리셋 장면(400×300 격자 기준).
import {
  EMPTY, WATER, STONE, GLAS, CL2, BRCK, METL,
  BATT, WIRE, HEAT, COOL, HELI, RUST,
  SUGR, ACID, YEST, SYRP, PERX, AMMO, PROP, NEON, IODN, TUNG, SILV,
} from './elements.js';
import { rect, cup, line, floor } from './preset-kit.js';

/** 닫힌 상자(벽 두께 t). 안쪽은 x0+t..x1-t, y0+t..y1-t. */
function box(world, x0, y0, x1, y1, v = GLAS, t = 3) {
  cup(world, x0, y0, x1, y1, v, t);
  rect(world, x0, y0, x1, y0 + t, v);
}

/** 네온사인: 배터리의 전기가 관 양 끝의 전극으로 들어가 네온은 주황, 헬륨은 분홍으로 빛난다. */
export function neonSign(world) {
  floor(world);
  rect(world, 20, 50, 44, 260, BATT);
  [70, 125, 180, 235].forEach((y, row) => {
    line(world, 44, y + 12, 352, y + 12, WIRE);     // 관 밑을 지나는 전선
    [80, 175, 270].forEach((x0, col) => {
      const x1 = x0 + 74;
      box(world, x0, y - 5, x1, y + 6);
      rect(world, x0 + 3, y - 2, x1 - 3, y + 3, (row + col) % 2 ? HELI : NEON);
      for (const [rx, ex0, ex1] of [[x0 - 6, x0 - 6, x0 + 3], [x1 + 4, x1 - 3, x1 + 6]]) {
        line(world, rx, y, rx, y + 12, WIRE);       // 전극으로 오르는 선
        line(world, ex0, y, ex1, y, WIRE);
      }
    });
  });
}

/** 텅스텐 전구: 네온을 채운 유리 전구 속 필라멘트는 하얗게 빛나고, 공기 속 필라멘트는 타서 연기가 된다. */
export function tungstenBulb(world) {
  floor(world);
  for (const [x0, sealed] of [[20, true], [215, false]]) {
    rect(world, x0, 150, x0 + 20, 230, BATT);
    if (sealed) {
      box(world, x0 + 60, 140, x0 + 170, 220);
      rect(world, x0 + 63, 143, x0 + 167, 217, NEON);
    }
    line(world, x0 + 20, 180, x0 + 90, 180, WIRE);
    line(world, x0 + 90, 180, x0 + 140, 180, TUNG);
    rect(world, x0 + 90, 220, x0 + 94, 285, STONE);   // 받침
    rect(world, x0 + 136, 220, x0 + 140, 285, STONE);
  }
}

/** 아이오딘 승화: 선반 위 히터의 아이오딘이 녹지 않고 보라색 증기가 되어 차가운 바닥으로 쏟아져 다시 결정으로 맺힌다. */
export function iodineSublimation(world) {
  floor(world);
  box(world, 40, 60, 360, 285);
  rect(world, 43, 276, 357, 282, COOL);
  rect(world, 70, 150, 170, 156, HEAT);
  rect(world, 110, 156, 120, 276, STONE);           // 선반 기둥
  rect(world, 85, 132, 155, 150, IODN);
}

/** 효모 발효: 설탕물 속 효모가 불어나며 이산화탄소 거품과 에탄올을 만든다. 효모가 없거나 설탕이 없으면 조용하다. */
export function yeastFerment(world) {
  floor(world);
  const jars = [[30, SYRP, true], [150, SYRP, false], [270, WATER, true]];
  for (const [x0, liquid, withYeast] of jars) {
    cup(world, x0, 150, x0 + 100, 285, GLAS);
    rect(world, x0 + 3, 190, x0 + 97, 282, liquid);
    if (withYeast) rect(world, x0 + 20, 170, x0 + 80, 178, YEST, { sparse: 0.7 });
  }
}

/** 과산화수소와 촉매: 그냥 둔 것은 조용하고, 녹·효모·은이 닿은 것은 산소를 뿜으며 뜨거워진다(코끼리 치약). */
export function peroxideCatalysts(world) {
  floor(world);
  [[20, null], [115, RUST], [210, YEST], [305, SILV]].forEach(([x0, cat]) => {
    cup(world, x0, 180, x0 + 80, 285, GLAS);
    rect(world, x0 + 3, 210, x0 + 77, 282, PERX);
    if (cat === SILV) rect(world, x0 + 25, 270, x0 + 55, 282, SILV);
    else if (cat) rect(world, x0 + 20, 195, x0 + 60, 202, cat, { sparse: 0.6 });
  });
}



/** 설탕과 진한 산: 산에 뿌린 설탕은 물을 빼앗겨 검은 숯이 되며 수증기가 오르고, 물에 뿌린 설탕은 녹아 설탕물이 된다. */
export function sugarAcid(world) {
  floor(world);
  for (const [x0, liquid] of [[50, ACID], [240, WATER]]) {
    cup(world, x0, 180, x0 + 110, 285, GLAS);
    rect(world, x0 + 3, 215, x0 + 107, 282, liquid);
    rect(world, x0 + 25, 20, x0 + 85, 150, SUGR, { sparse: 0.85 });
  }
}

/** 기체가 만나는 관: 세운 관 아래의 가벼운 암모니아는 오르고 위의 무거운 염소는 내려와, 만나는 곳에 흰 가루(염화암모늄)가 생겨 쌓인다. */
export function gasMeeting(world) {
  floor(world);
  box(world, 180, 30, 220, 285);
  rect(world, 183, 33, 217, 90, CL2);
  rect(world, 183, 225, 217, 282, AMMO);
}

/** 프로판 누출: 위층 통에서 새어 나온 무거운 프로판이 계단으로 흘러내려 지하실 보일러 불씨에 닿으면 불길이 거꾸로 번진다. */
export function propaneLeak(world) {
  floor(world);
  rect(world, 0, 0, 4, 285, STONE);
  rect(world, 396, 0, 400, 285, STONE);
  rect(world, 4, 150, 290, 158, STONE);             // 위층 바닥, 오른쪽 끝이 계단 구멍
  for (let k = 0; k < 8; k++) rect(world, 380 - k * 10, 158 + k * 16, 396, 162 + k * 16, STONE);
  rect(world, 190, 90, 270, 150, METL);
  rect(world, 194, 94, 266, 150, PROP);             // 옆구리가 터진 가스통
  rect(world, 266, 110, 270, 150, EMPTY);
  rect(world, 230, 245, 290, 285, BRCK);            // 보일러: 계단 쪽으로 난 공기구멍 안에 불씨(히터)
  rect(world, 236, 279, 284, 285, HEAT);
  rect(world, 236, 255, 290, 279, EMPTY);
}

