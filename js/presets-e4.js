// 12/27 넷째로 더한 원소(불꽃놀이 가루·밀가루·자석·황산구리·브로민·아세틸렌·탄화칼슘·해조류·덩굴)의
// 프리셋 장면(400×300 격자 기준).
import {
  EMPTY, WATER, STONE, GLAS, BRCK, METL, HEAT, ICE, SAND, FIRE, WOOD, CLNE, OXYGEN, ALUM,
  FWRK, FLOR, FAN, MAGT, FEPW, CUSO, CUSL, BROM, ACET, CAC2, ALGA, IVY,
} from './elements.js';
import { rect, cup, floor } from './preset-kit.js';

/** 닫힌 상자(벽 두께 t). 안쪽은 x0+t..x1-t, y0+t..y1-t. */
function box(world, x0, y0, x1, y1, v = GLAS, t = 3) {
  cup(world, x0, y0, x1, y1, v, t);
  rect(world, x0, y0, x1, y0 + t, v);
}

/** 꺼지지 않는 불씨(불을 기억한 복제기 버너). (x, y)는 버너 밑동 가운데. */
function pilot(world, x, y) {
  rect(world, x - 1, y - 2, x + 2, y, CLNE, { life: FIRE });
}

/** 불꽃놀이: 바닥을 따라 놓인 나무 심지가 차례로 타들어 가며 받침대 위 그릇의 가루를 하나씩 터뜨린다. */
export function fireworksShow(world) {
  floor(world);
  rect(world, 8, 281, 392, 285, WOOD);                // 바닥 심지
  for (const x of [45, 105, 165, 225, 285, 345]) {
    const top = 245;
    rect(world, x - 3, top, x + 3, 281, STONE);        // 받침대
    cup(world, x - 11, top - 12, x + 11, top, STONE, 2);
    rect(world, x - 9, top - 10, x + 9, top - 2, FWRK);
    rect(world, x + 11, top - 14, x + 14, 281, WOOD);  // 받침대 옆을 타고 오르는 심지
    rect(world, x, top - 14, x + 11, top - 11, WOOD);  // 그릇 위로 걸친 심지 끝
  }
  rect(world, 4, 276, 12, 281, FIRE);
}

/** 분진 폭발: 선풍기가 밀가루를 날려 올리고, 가루 구름이 불씨에 닿는 순간 방 안이 한꺼번에 터진다. 천장에서 가루가 계속 떨어져 구름이 다시 차면 또 터진다. 왼쪽 방은 선풍기가 없어 가루가 쌓이기만 한다. */
export function dustExplosion(world) {
  floor(world);
  for (const [x0, withFan] of [[20, false], [210, true]]) {
    const x1 = x0 + 170;
    rect(world, x0, 150, x1, 156, BRCK);               // 천장
    rect(world, x0, 150, x0 + 6, 285, BRCK);
    rect(world, x1 - 6, 150, x1, 285, BRCK);
    if (withFan) rect(world, x0 + 50, 279, x1 - 50, 285, FAN);
    rect(world, x0 + 40, 270, x1 - 40, 279, FLOR);
    const mid = (x0 + x1) >> 1;
    rect(world, mid - 1, 156, mid + 1, 258, BRCK);       // 천장에 매단 불씨
    pilot(world, mid, 260);
    rect(world, mid + 30, 156, mid + 31, 157, CLNE, { life: FLOR }); // 천장에서 밀가루가 계속 떨어지는 깔때기
  }
}

/** 자석과 퀴리 온도: 두 자석이 철가루를 끌어 올리는데, 히터에 붙은 오른쪽 자석은 달궈지면 자성을 잃고 철가루를 떨어뜨린다. */
export function magnetCurie(world) {
  floor(world);
  rect(world, 40, 40, 360, 46, STONE);
  for (const [x, heated] of [[110, false], [290, true]]) {
    rect(world, x - 2, 46, x + 2, 236, STONE);         // 매단 막대
    rect(world, x - 22, 236, x + 22, 240, heated ? HEAT : STONE);
    rect(world, x - 22, 240, x + 22, 242, heated ? METL : STONE); // 히터 열을 천천히 전하는 쇠판
    rect(world, x - 22, 242, x + 22, 244, MAGT);
    if (heated) for (const sx of [x - 25, x + 22]) rect(world, sx, 236, sx + 3, 244, HEAT);
    rect(world, x - 50, 256, x + 50, 285, FEPW);
  }
}

/** 구리 도금: 파란 황산구리 용액에 담근 쇠막대에 붉은 구리가 입혀진다. 오른쪽은 데우면 하얘지는 결정과, 물이 떨어지면 다시 파래지는 하얀 결정. */
export function copperPlating(world) {
  floor(world);
  cup(world, 20, 140, 200, 285, GLAS);
  rect(world, 23, 175, 197, 282, CUSL);
  for (const x of [55, 105, 155]) rect(world, x, 110, x + 8, 270, METL);
  rect(world, 225, 280, 300, 285, HEAT);
  rect(world, 230, 276, 295, 280, CUSO);
  rect(world, 315, 276, 380, 285, CUSO, { life: 1 });
  rect(world, 330, 200, 365, 215, WATER);
}

/** 브로민: 바닥이 히터인 병 속 브로민이 끓어 붉은 증기로 차오르고, 차가운 유리벽에 다시 맺혀 흘러내린다. 왼쪽은 브로민에 띄운 알루미늄 조각이 불꽃을 튀기며 탄다. */
export function bromineVapor(world) {
  floor(world);
  cup(world, 30, 170, 170, 285, GLAS);
  rect(world, 33, 245, 167, 282, BROM);
  for (const x of [60, 98, 136]) rect(world, x, 215, x + 5, 282, ALUM); // 액면 위로 솟은 알루미늄 띠
  box(world, 220, 100, 370, 285);
  rect(world, 223, 279, 367, 282, HEAT);
  rect(world, 223, 250, 367, 279, BROM);
}

/** 산소-아세틸렌 절단: 옆으로 뿜는 토치 불꽃이 세워 둔 쇠판에 닿는다. 아세틸렌만 타는 왼쪽 불꽃은 쇠판을 달구기만 하고, 산소를 섞은 오른쪽 불꽃은 쇠판을 녹여 뚫는다. */
export function acetyleneTorch(world) {
  floor(world);
  for (const [x, oxy] of [[100, false], [300, true]]) {
    rect(world, x + 5, 140, x + 8, 285, METL);          // 세워 둔 자를 쇠판
    rect(world, x - 4, 205, x + 1, 285, BRCK);          // 토치 받침
    for (let y = 175; y < 205; y++) rect(world, x, y, x + 1, y + 1, CLNE, { life: oxy && y % 2 ? OXYGEN : ACET });
    rect(world, x + 1, 175, x + 5, 205, FIRE);
  }
}

/** 카바이드 등: 병 속 탄화칼슘에 물이 떨어지면 아세틸렌이 솟아 병 곁 불씨에서 그을음을 내며 탄다. */
export function carbideLamp(world) {
  floor(world);
  cup(world, 150, 190, 250, 285, GLAS);
  rect(world, 153, 262, 247, 282, CAC2);
  rect(world, 120, 120, 280, 124, GLAS);              // 물방울 장치를 받친 선반(가운데 구멍)
  rect(world, 196, 120, 204, 124, EMPTY);
  rect(world, 199, 116, 201, 118, CLNE, { life: WATER });
  rect(world, 253, 180, 275, 285, STONE);
  pilot(world, 264, 180);
}

/** 해조류 수조: 모래 바닥의 해조류가 물속에서 위로 자라며 산소 거품을 피워 올린다. */
export function algaeTank(world) {
  floor(world);
  cup(world, 50, 110, 350, 285, GLAS);
  rect(world, 53, 125, 347, 282, WATER);
  rect(world, 53, 268, 347, 282, SAND);
  for (let x = 70; x < 340; x += 22) rect(world, x, 266, x + 2, 268, ALGA);
}

/** 덩굴 오르는 집: 벽돌집과 돌담 밑동의 덩굴이 벽을 타고 지붕까지 뻗는다. */
export function ivyHouse(world) {
  floor(world);
  rect(world, 130, 150, 138, 285, BRCK);
  rect(world, 262, 150, 270, 285, BRCK);
  rect(world, 120, 142, 280, 150, WOOD);               // 지붕
  rect(world, 30, 220, 60, 285, STONE);                // 돌담
  rect(world, 340, 200, 370, 285, STONE);
  for (const x of [129, 139, 261, 271, 29, 61, 339, 371]) rect(world, x, 284, x + 1, 285, IVY);
}

