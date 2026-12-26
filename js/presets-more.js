// 12/26에 더한 원소(기체·액체 밀도, 금속, 장치 등)를 보여 주는 프리셋 장면(400×300 격자 기준).
import {
  EMPTY, WATER, STONE, WOOD, FIRE, ICE, OIL, HYDR, GLAS, METL, ASH, SAND, PLNT, COAL,
  HELI, METH, CO2, CL2, HG, MAGN, WAX, DICE, NA, KAL, PHOS, SOIL, MOSS,
  HEAT, COOL, CLNE, VOID, LEAD, ALUM, GOLD, LWAX, PAPR,
} from './elements.js';
import { rect, cup, floor } from './preset-kit.js';

/** 닫힌 유리 상자(벽 두께 t). 안쪽은 x0+t..x1-t, y0+t..y1-t. */
function box(world, x0, y0, x1, y1, v = GLAS, t = 3) {
  cup(world, x0, y0, x1, y1, v, t);
  rect(world, x0, y0, x1, y0 + t, v);
}

/** 사각형 안을 여러 원소로 칸마다 고루 섞어 채운다. */
function mix(world, x0, y0, x1, y1, kinds) {
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      rect(world, x, y, x + 1, y + 1, kinds[(Math.random() * kinds.length) | 0]);
    }
  }
}

/** 기체의 무게: 섞어 넣은 헬륨·메테인·이산화탄소·염소가 무게대로 층을 이룬다. */
export function gasLayers(world) {
  floor(world);
  box(world, 150, 30, 250, 285);
  mix(world, 153, 33, 247, 282, [HELI, METH, CO2, CL2, EMPTY]);
}

/** 액체 밀도 탑: 거꾸로 부은 수은·물·기름이 자리를 바꾸고, 모래는 물에 가라앉아 수은 위에 뜬다. */
export function liquidTower(world) {
  floor(world);
  cup(world, 140, 40, 260, 285, GLAS);
  rect(world, 143, 222, 257, 282, OIL);
  rect(world, 143, 162, 257, 222, WATER);
  rect(world, 143, 132, 257, 162, HG);
  rect(world, 160, 100, 240, 110, SAND, { sparse: 0.5 });
  rect(world, 160, 90, 240, 98, ASH, { sparse: 0.5 });
}

/** 탄광 가스 폭발: 갱도 끝에 고인 메테인까지 나무 도화선이 타 들어간다. */
export function mineMethane(world) {
  rect(world, 0, 110, world.w, world.h, STONE);
  rect(world, 30, 110, 50, 200, EMPTY);           // 수직 갱
  rect(world, 30, 200, 370, 232, EMPTY);          // 갱도
  rect(world, 20, 232, 380, 242, COAL);           // 갱도 바닥의 탄층
  rect(world, 90, 150, 300, 158, COAL);
  rect(world, 200, 200, 370, 232, METH, { sparse: 0.5 }); // 공기와 섞인 메테인
  rect(world, 140, 229, 198, 232, WOOD);          // 도화선
  rect(world, 140, 226, 143, 229, FIRE);
  for (let x = 80; x < 360; x += 40) rect(world, x, 200, x + 3, 229, WOOD); // 버팀목
}

/** 마그네슘과 물: 불꽃이 종이 바닥을 태우면 물이 쏟아진다. 나무 불은 꺼지고, 마그네슘 불은 물을 갈라 수소가 터진다. */
export function magnesiumWater(world) {
  floor(world);
  for (const [y, fuel] of [[140, WOOD], [250, MAGN]]) {
    rect(world, 20, y, 380, y + 6, STONE);
    rect(world, 30, y - 4, 370, y, fuel);
    rect(world, 24, y - 8, 30, y, FIRE, { temp: 900 });
    // 띠 위에 종이 바닥 물통
    rect(world, 70, y - 60, 74, y - 30, STONE);
    rect(world, 166, y - 60, 170, y - 30, STONE);
    rect(world, 74, y - 32, 166, y - 30, PAPR);
    rect(world, 74, y - 56, 166, y - 32, WATER);
  }
}

/** 드라이아이스와 촛불: 수조 바닥의 드라이아이스에서 나온 이산화탄소가 차올라 낮은 초부터 차례로 끈다. */
export function candlesDryIce(world) {
  floor(world);
  cup(world, 90, 110, 310, 285, GLAS);
  rect(world, 93, 270, 307, 282, DICE);
  [15, 35, 55].forEach((height, k) => {
    const x = 125 + k * 60, top = 270 - height;
    rect(world, x, top, x + 12, 270, WAX);
    rect(world, x + 5, top - 3, x + 7, 270, WOOD); // 심지
    rect(world, x + 4, top - 7, x + 8, top - 3, FIRE, { temp: 900 });
  });
}

/** 나트륨·칼륨과 염소: 닫힌 상자 바닥에 고인 염소 속으로 금속 가루가 떨어지며 불꽃을 내고 소금이 된다. */
export function alkaliChlorine(world) {
  floor(world);
  for (const [x0, metal] of [[40, NA], [220, KAL]]) {
    box(world, x0, 60, x0 + 140, 285);
    rect(world, x0 + 3, 200, x0 + 137, 282, CL2);
    rect(world, x0 + 30, 63, x0 + 110, 90, metal, { sparse: 0.6 }); // 위에서 금속 가루가 떨어진다
  }
}

/** 물속의 인: 히터 위 그릇의 물이 끓어 없어지면 드러난 인이 저절로 타오른다. */
export function phosphorusJar(world) {
  floor(world);
  for (const x0 of [60, 240]) {
    cup(world, x0, 225, x0 + 100, 270, GLAS);
    if (x0 === 60) rect(world, x0, 267, x0 + 100, 270, HEAT); // 왼쪽 그릇은 바닥이 히터
    rect(world, x0 + 3, 245, x0 + 97, 267, WATER);
    rect(world, x0 + 20, 260, x0 + 80, 267, PHOS);
  }
}

/** 염소 가스 누출: 언덕 위 탱크에서 새어 나온 무거운 염소가 땅을 타고 흘러내려 식물을 죽이고 연못을 산으로 바꾼다. */
export function chlorineLeak(world) {
  floor(world, 280);
  const ground = (x) => (x < 110 ? 150 : x < 200 ? 150 + Math.round((x - 110) * 1.0) : 240);
  for (let x = 0; x < world.w; x++) rect(world, x, ground(x), x + 1, 280, x < 110 ? STONE : SOIL);
  box(world, 10, 70, 100, 150, METL);
  rect(world, 13, 73, 97, 147, CL2);
  rect(world, 97, 105, 100, 147, EMPTY);            // 탱크 벽이 터졌다
  for (let x = 206; x < 300; x += 6) rect(world, x, 228, x + 2, 240, PLNT);
  rect(world, 305, 240, 360, 250, WATER);           // 땅에 파인 연못
  rect(world, 372, 215, 384, 240, STONE);           // 돌(석회암) 조각상
}

/** 수소와 헬륨: 둘 다 가벼워 관을 빠져나와 달군 히터로 떠오르지만, 수소는 불붙어 터지고 헬륨은 그냥 지나간다. */
export function hydrogenHelium(world) {
  floor(world);
  for (const [x0, gas] of [[90, HYDR], [270, HELI]]) {
    cup(world, x0, 150, x0 + 40, 285, GLAS);
    rect(world, x0 + 3, 152, x0 + 37, 282, gas);
    rect(world, x0 - 10, 100, x0 + 50, 106, HEAT);   // 관 위에 매단 500°C 히터
  }
}

/** 끝없는 폭포: 복제기가 물을 끝없이 만들고 연못 바닥의 블랙홀이 삼킨다. 옆에는 모래 분수. */
export function endlessFalls(world) {
  floor(world);
  rect(world, 0, 90, 120, 285, STONE);
  rect(world, 110, 66, 114, 90, STONE);            // 물이 왼쪽으로 새지 않게
  rect(world, 114, 70, 120, 90, CLNE, { life: WATER }); // 벼랑 끝에 세운 복제기
  cup(world, 120, 230, 280, 285, STONE, 4);
  rect(world, 276, 230, 280, 255, EMPTY);           // 오른쪽 벽이 낮아 넘친 물은 블랙홀로
  rect(world, 282, 281, 288, 285, VOID);
  for (const [x, y] of [[20, 85], [60, 85]]) rect(world, x, y, x + 3, y + 5, PLNT);
  rect(world, 2, 88, 100, 90, MOSS, { sparse: 0.7 });
  rect(world, 330, 40, 336, 44, CLNE, { life: SAND });
  cup(world, 290, 230, 380, 285, GLAS);
  rect(world, 333, 279, 337, 282, VOID);
}

/** 녹는점 비교: 500°C 히터 위에서 양초·얼음·납은 녹고 알루미늄·금·철은 버틴다. 오른쪽 냉각기는 물과 왁스를 굳힌다. */
export function meltingPoints(world) {
  floor(world);
  rect(world, 20, 262, 250, 270, HEAT);
  const bars = [WAX, ICE, LEAD, ALUM, GOLD, METL];
  bars.forEach((v, k) => rect(world, 30 + k * 37, 240, 52 + k * 37, 262, v));
  rect(world, 270, 262, 390, 270, COOL);
  cup(world, 275, 236, 330, 262, GLAS);
  rect(world, 278, 240, 327, 259, WATER);
  cup(world, 335, 236, 390, 262, GLAS);
  rect(world, 338, 240, 387, 259, LWAX);
}
