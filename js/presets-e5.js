// 12/27 다섯째로 더한 원소(과망간산칼륨·글리세린·플루오린·크세논·물고기·대나무·버섯·레이저·펌프·백금·
// 스티로폼·아세톤)의 프리셋 장면(400×300 격자 기준).
import {
  EMPTY, CLNE, WATER, STONE, GLAS, WOOD, METL, SAND, SOIL, MUD, ICE, SALT, HYDR, SILV, DIAM, PERX, ALGA,
  KMNO, GLYC, F2, XE, NICK, QRTZ, FISH, BAMB, MUSH, LASR, PUMP, PLAT, STYR, CORK, ACTN, HEAT, CERA,
} from './elements.js';
import { rect, cup, floor, box, source } from './preset-kit.js';

/** 과망간산칼륨 세 접시: 글리세린 위 결정은 몇 초 뒤 저절로 불붙고, 물에 떨어진 결정은 보랏빛으로 번지고,
 *  과산화수소에 떨어지는 결정은 산소 거품을 낸다. */
export function permanganateDishes(world) {
  floor(world);
  cup(world, 15, 240, 125, 285, GLAS);
  for (let k = 0; k < 22; k++) rect(world, 48 + k, 260 + k, 92 - k, 261 + k, KMNO); // 결정 더미
  rect(world, 18, 276, 122, 282, GLYC);                  // 더미 둘레에 부은 글리세린
  cup(world, 145, 110, 255, 285, GLAS);
  rect(world, 148, 130, 252, 282, WATER);
  for (const x of [160, 180, 200, 220, 240]) rect(world, x, 122, x + 4, 125, KMNO);
  cup(world, 275, 220, 385, 285, GLAS);
  rect(world, 278, 245, 382, 282, PERX);
  source(world, 330, 200, KMNO);                         // 결정을 조금씩 떨어뜨리는 깔때기
  rect(world, 320, 196, 342, 198, STONE);
}

/** 플루오린: 니켈 방(플루오린화물 막이 지켜 줌)에 플루오린이 흘러든다. 유리 그릇은 삭아 물이 새고, 물은 산이 되고,
 *  나무는 불씨 없이 타고, 소금에서는 염소가 나오고, 크세논은 흰 결정이 된다. 유리병 속 수소는 병이 뚫리는 순간 터진다. */
export function fluorineLab(world) {
  floor(world);
  box(world, 10, 60, 390, 285, NICK, 4);
  for (const x of [120, 200, 280]) {                     // 천장에 매단 플루오린 공급구
    rect(world, x - 1, 64, x + 1, 150, NICK);
    source(world, x, 152, F2);
  }
  cup(world, 30, 225, 90, 281, GLAS);                    // 물이 든 유리 그릇
  rect(world, 33, 240, 87, 278, WATER);
  rect(world, 115, 240, 150, 281, WOOD);
  rect(world, 170, 262, 215, 281, SALT);
  cup(world, 235, 245, 285, 281, NICK, 3);               // 니켈 컵 속 크세논(무거워 고인다)
  rect(world, 238, 258, 282, 278, XE);
  box(world, 305, 235, 345, 281, GLAS, 2);               // 수소가 든 유리병
  rect(world, 307, 237, 343, 279, HYDR);
  rect(world, 355, 250, 380, 281, QRTZ);
}

/** 물고기 수조: 해조류 사이를 물고기가 헤엄치며 해조류를 먹고 알을 낳는다. 펌프가 물을 위 물받이로 올려 폭포로 떨어뜨린다. */
export function fishTank(world) {
  floor(world);
  cup(world, 20, 110, 360, 285, GLAS);
  rect(world, 23, 268, 357, 282, SAND);
  rect(world, 23, 135, 357, 268, WATER);
  for (let x = 60; x < 330; x += 55) rect(world, x, 250 - ((x * 7) % 20), x + 2, 268, ALGA);
  for (let k = 0; k < 14; k++) {
    const x = 50 + ((k * 53) % 280), y = 150 + ((k * 37) % 90);
    rect(world, x, y, x + 1, y + 1, FISH, { life: k % 2 ? 256 : 0 });
  }
  rect(world, 250, 58, 392, 61, GLAS);                   // 위 물받이: 왼쪽 끝으로 넘쳐 수조에 떨어진다
  rect(world, 389, 40, 392, 61, GLAS);
  rect(world, 352, 50, 357, 250, PUMP);                   // 수조 오른쪽 벽에 붙여 세운 펌프 기둥(물받이 바닥을 뚫고 올라감)
}

/** 대나무 숲과 버섯: 젖은 흙에서 대나무 순이 하루가 다르게 솟고, 물에 젖은 쓰러진 통나무에는 버섯이 돋는다. */
export function bambooGrove(world) {
  floor(world);
  rect(world, 0, 254, 400, 285, MUD);                    // 물을 머금은 땅
  rect(world, 0, 250, 250, 254, SOIL);
  rect(world, 150, 262, 250, 285, WATER);                // 개울
  for (const x of [20, 34, 52, 70, 88, 104, 120, 138]) rect(world, x, 248, x + 2, 250, BAMB);
  rect(world, 265, 250, 385, 254, WOOD);                 // 젖은 땅에 쓰러진 통나무
  for (const x of [280, 320, 360]) rect(world, x, 250, x + 3, 251, MUSH);
}

/** 레이저: 왼쪽 레이저 다섯 대가 유리 창 너머 과녁을 달군다. 두꺼운 쇠판은 달아올라 뒤의 나무에 불을 옮기고,
 *  빛이 얼음을 지나 뒤의 돌을 녹이고, 스티로폼은 오그라들고 세라믹은 달아올라도 버티고, 물을 지난 빛이 다이아몬드를 태운다. */
export function laserLab(world) {
  floor(world);
  rect(world, 10, 40, 40, 285, STONE);
  rect(world, 120, 40, 124, 285, GLAS);                  // 유리 창
  for (const y of [70, 115, 160, 205, 250]) {
    rect(world, 25, y - 3, 41, y + 3, LASR);
    rect(world, 41, y - 6, 120, y - 5, STONE);           // 칸막이
  }
  rect(world, 186, 50, 196, 90, METL);                   // 두꺼운 쇠판 뒤 나무
  rect(world, 197, 50, 225, 90, WOOD);
  box(world, 160, 98, 200, 134);                         // 얼음을 담은 유리 상자 뒤 돌
  rect(world, 163, 101, 197, 131, ICE);
  rect(world, 230, 95, 270, 135, STONE);
  rect(world, 180, 145, 205, 175, STYR);
  rect(world, 206, 145, 230, 175, CERA);
  box(world, 160, 190, 210, 222);                        // 물탱크 너머 다이아몬드
  rect(world, 163, 193, 207, 219, WATER);
  rect(world, 230, 190, 260, 222, DIAM);
  rect(world, 186, 235, 200, 266, METL);                 // 더 두꺼운 쇠판 뒤 나무
  rect(world, 201, 235, 230, 266, WOOD);
}

/** 백금 촉매: 세 노즐이 수소를 뿜는다. 백금 그물은 불씨 없이 수소를 태우며 달아올라 끝내 불꽃을 피워(되베라이너 램프)
 *  위에 매단 나무 막대에 불을 옮기고, 은 그물과 빈 노즐에서는 수소가 그냥 날아간다. */
export function platinumLamp(world) {
  floor(world);
  for (const [x, cat] of [[80, PLAT], [200, SILV], [320, null]]) {
    rect(world, x - 5, 222, x + 5, 285, STONE);
    rect(world, x - 3, 220, x + 3, 222, CLNE, { life: HYDR });
    rect(world, x - 2, 160, x + 2, 205, WOOD);            // 노즐 위에 매단 나무 막대
    if (!cat) continue;
    for (let k = -6; k <= 6; k += 2) rect(world, x + k, 210, x + k + 1, 217, cat); // 틈이 있는 그물
  }
}

/** 스티로폼과 아세톤: 물에 뜬 스티로폼 세 덩이. 아세톤이 떨어지는 덩이는 녹아 사라지고, 히터에 닿은 덩이는 오그라들고,
 *  가운데 덩이와 코르크는 그대로 뜬다. */
export function styrofoamAcetone(world) {
  floor(world);
  cup(world, 10, 160, 390, 285, GLAS);
  rect(world, 13, 200, 387, 282, WATER);
  rect(world, 40, 170, 110, 200, STYR);
  rect(world, 165, 170, 235, 200, STYR);
  rect(world, 250, 186, 275, 200, CORK);
  rect(world, 290, 170, 360, 200, STYR);
  rect(world, 288, 150, 362, 154, HEAT);                 // 위에서 누르는 뜨거운 판
  rect(world, 360, 154, 364, 200, STONE);
  rect(world, 286, 154, 290, 200, STONE);
  rect(world, 66, 110, 84, 122, STONE);                  // 아세톤 병: 아래 한 칸 구멍으로 한 방울씩
  rect(world, 75, 116, 76, 122, EMPTY);
  rect(world, 75, 115, 76, 116, CLNE, { life: ACTN });
}
