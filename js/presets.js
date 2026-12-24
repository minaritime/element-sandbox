// 프리셋: 화면을 지우고 여러 반응을 한눈에 볼 수 있는 장면을 만든다(400×300 격자 기준).
import {
  EMPTY, SAND, WATER, STONE, WOOD, FIRE, ICE, LAVA, TNT, WIRE, BATT, OIL, GUNP, ACID,
  PLNT, GLAS, METL, ASH, LN2, CO2, NA, SEED, THRM, URAN, AMBIENT_TEMP, ELEMENT_BY_ID,
} from './elements.js';
import { wakeAll } from './chunks.js';

const SALTY = 220;  // 진한 소금물의 염분(life, 최대 255)

/** 사각형 [x0,x1) × [y0,y1)을 한 원소로 채운다. opts.life·opts.temp로 기본값을 바꾼다. */
function rect(world, x0, y0, x1, y1, v, opts = {}) {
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
function cup(world, x0, y0, x1, y1, v, t = 3) {
  rect(world, x0, y0, x0 + t, y1, v);
  rect(world, x1 - t, y0, x1, y1, v);
  rect(world, x0, y1 - t, x1, y1, v);
}

function line(world, x0, y0, x1, y1, v, t = 2) {
  if (y0 === y1) rect(world, Math.min(x0, x1), y0, Math.max(x0, x1) + 1, y0 + t, v);
  else rect(world, x0, Math.min(y0, y1), x0 + t, Math.max(y0, y1) + 1, v);
}

const floor = (world, top = 285) => rect(world, 0, top, world.w, world.h, STONE);

function volcano(world) {
  floor(world, 275);
  // 왼쪽 산비탈이 오른쪽 바다로 내려간다
  for (let x = 0; x < 230; x++) {
    const top = Math.round(140 + (x / 230) * 135);
    rect(world, x, top, x + 1, 275, STONE);
  }
  rect(world, 230, 225, 400, 275, WATER);
  rect(world, 10, 60, 110, 140, LAVA);
}

function sodiumWater(world) {
  floor(world);
  cup(world, 110, 170, 290, 285, GLAS);
  rect(world, 113, 200, 287, 282, WATER);
  rect(world, 185, 70, 215, 90, NA);
}

function circuit(world) {
  floor(world);
  rect(world, 30, 120, 52, 180, BATT);
  // 위 회로: 구리선 → 금속 저항(달궈진다) → 소금물 그릇(전기분해 거품)
  line(world, 52, 140, 180, 140, WIRE);
  rect(world, 180, 134, 215, 148, METL);
  line(world, 215, 140, 305, 140, WIRE);
  line(world, 305, 140, 305, 232, WIRE);
  cup(world, 270, 215, 345, 285, GLAS);
  rect(world, 273, 225, 342, 282, WATER, { life: SALTY });
  // 아래 회로: 구리선 끝의 TNT 뇌관
  line(world, 52, 170, 140, 170, WIRE);
  rect(world, 140, 160, 165, 185, TNT);
}

function saltNoFreeze(world) {
  floor(world);
  // 얼음 그릇 두 개: 왼쪽 맹물은 얼고, 오른쪽 소금물은 어는점이 내려가 안 언다
  cup(world, 50, 170, 180, 285, ICE, 8);
  rect(world, 58, 185, 172, 277, WATER);
  cup(world, 220, 170, 350, 285, ICE, 8);
  rect(world, 228, 185, 342, 277, WATER, { life: 255 });
}

function acidLab(world) {
  floor(world);
  cup(world, 10, 200, 390, 285, GLAS);
  rect(world, 40, 245, 90, 282, METL);        // 금속 → 수소
  rect(world, 130, 245, 180, 282, STONE);     // 석회암 → 이산화탄소
  rect(world, 220, 245, 270, 282, WOOD);      // 나무 → 부식
  rect(world, 305, 255, 355, 282, ASH);       // 재(염기) → 중화되어 소금물
  rect(world, 30, 90, 370, 115, ACID, { sparse: 0.3 });
}

function forestFire(world) {
  floor(world, 270);
  rect(world, 0, 255, 400, 270, SAND);
  for (let x = 20; x < 390; x += 26) {
    rect(world, x, 222, x + 3, 255, WOOD);
    rect(world, x - 11, 200, x + 15, 222, PLNT, { life: 160 }); // 수관이 이어져 불이 번진다
  }
  rect(world, 10, 192, 32, 200, FIRE);
  // 오른쪽 숲 위에 이산화탄소 소화 구름: 공기보다 무거워 내려와 불을 덮는다
  rect(world, 260, 40, 395, 150, CO2, { sparse: 0.15 });
}

function thermite(world) {
  floor(world);
  rect(world, 120, 180, 135, 285, STONE);
  rect(world, 265, 180, 280, 285, STONE);
  rect(world, 120, 174, 280, 180, METL);       // 테르밋이 녹여 뚫을 얇은 철판
  rect(world, 142, 124, 148, 174, STONE);      // 도가니 벽: 쇳물이 철판 위에 고인다
  rect(world, 252, 124, 258, 174, STONE);
  rect(world, 148, 144, 252, 174, THRM);
  cup(world, 135, 240, 265, 285, GLAS);
  rect(world, 138, 255, 262, 282, WATER);      // 떨어진 쇳물이 물에 닿아 수증기 폭발
  rect(world, 195, 100, 205, 108, LAVA);       // 점화용 용암 한 방울
}

function garden(world) {
  floor(world, 280);
  rect(world, 0, 250, 400, 280, SAND);
  rect(world, 30, 244, 90, 250, ASH);          // 재(칼륨 비료) 쪽이 더 잘 자란다
  for (let x = 12; x < 390; x += 9) rect(world, x, 230, x + 1, 231, SEED);
  rect(world, 120, 215, 140, 248, WATER);
  rect(world, 270, 215, 290, 248, WATER);
}

function chainExplosion(world) {
  floor(world, 270);
  rect(world, 15, 266, 390, 270, GUNP);        // 도화선
  for (const x of [110, 210, 310]) rect(world, x, 240, x + 24, 266, TNT);
  rect(world, 10, 258, 16, 266, FIRE);
}

function oilFire(world) {
  floor(world);
  // 왼쪽: 물을 부으면 기름 밑으로 가라앉아 불이 잘 안 꺼진다. 오른쪽: 이산화탄소로 덮는다
  cup(world, 20, 200, 190, 285, GLAS);
  rect(world, 23, 240, 187, 282, OIL);
  rect(world, 23, 232, 187, 240, FIRE);
  rect(world, 70, 80, 140, 120, WATER);
  cup(world, 210, 200, 380, 285, GLAS);
  rect(world, 213, 240, 377, 282, OIL);
  rect(world, 213, 232, 377, 240, FIRE);
  rect(world, 230, 60, 360, 150, CO2, { sparse: 0.2 });
}

function liquidNitrogen(world) {
  floor(world);
  // 장작불 위에 부으면 격렬하게 끓어 질소가 되고, 물 위에 부으면 떠서 물을 얼린다
  rect(world, 40, 250, 150, 285, WOOD);
  rect(world, 40, 240, 150, 250, FIRE);
  rect(world, 70, 226, 120, 240, LN2);          // 불 위에 바로 붓는다
  cup(world, 220, 220, 370, 285, GLAS);
  rect(world, 223, 235, 367, 282, WATER);
  rect(world, 250, 190, 340, 215, LN2);
}

function nuclearShelter(world) {
  floor(world);
  rect(world, 0, 215, 400, 285, SAND);
  // 바깥: 철탑 위의 임계량을 넘는 우라늄 덩어리(중성자를 쏘면 공중에서 터진다), 나무 집, 숲
  rect(world, 30, 140, 56, 166, URAN);
  rect(world, 36, 166, 39, 215, METL);
  rect(world, 47, 166, 50, 215, METL);
  for (let y = 172; y < 215; y += 10) rect(world, 39, y, 47, y + 2, METL);
  rect(world, 95, 183, 135, 186, WOOD);
  rect(world, 95, 186, 98, 215, WOOD);
  rect(world, 132, 186, 135, 215, WOOD);
  rect(world, 98, 193, 132, 199, GLAS);
  for (let x = 160; x < 260; x += 22) {
    rect(world, x, 192, x + 3, 215, WOOD);
    rect(world, x - 9, 174, x + 12, 192, PLNT, { life: 160 });
  }
  // 땅속 대피소: 콘크리트(돌) 벽 안에 강철판, 두꺼운 흙이 위를 덮어 섬광과 열을 막는다
  rect(world, 280, 238, 392, 285, STONE);
  rect(world, 286, 244, 386, 279, METL);
  clearRect(world, 288, 246, 384, 277);        // 안은 빈 공기
  rect(world, 300, 270, 325, 277, SAND);       // 화분 흙과 물, 작은 식물
  rect(world, 305, 268, 320, 270, WATER);
  rect(world, 311, 256, 314, 268, PLNT, { life: 200 });
  cup(world, 350, 262, 370, 277, GLAS, 2);     // 물 한 컵
  rect(world, 352, 266, 368, 275, WATER);
}

function clearRect(world, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) world.set(y * world.w + x, EMPTY, 0, AMBIENT_TEMP);
}

export const PRESETS = [
  { name: '화산과 바다', build: volcano },
  { name: '나트륨과 물', build: sodiumWater },
  { name: '전기 회로', build: circuit },
  { name: '소금물은 안 언다', build: saltNoFreeze },
  { name: '산의 반응', build: acidLab },
  { name: '산불과 소화', build: forestFire },
  { name: '테르밋', build: thermite },
  { name: '정원', build: garden },
  { name: '폭발 연쇄', build: chainExplosion },
  { name: '기름 화재', build: oilFire },
  { name: '액체질소', build: liquidNitrogen },
  { name: '핵대피소', build: nuclearShelter },
];

/** 화면을 지우고 프리셋 장면을 만든다. */
export function applyPreset(world, index) {
  const p = PRESETS[index];
  if (!p) return false;
  world.clear();
  p.build(world);
  wakeAll(world);
  return true;
}

