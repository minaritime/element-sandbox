// 프리셋: 화면을 지우고 여러 반응을 한눈에 볼 수 있는 장면을 만든다(400×300 격자 기준).
import {
  EMPTY, SAND, WATER, STONE, WOOD, FIRE, ICE, LAVA, TNT, WIRE, BATT, OIL, GUNP, ACID,
  PLNT, GLAS, METL, ASH, LN2, CO2, NA, SEED, THRM, URAN, AMBIENT_TEMP, ELEMENT_BY_ID,
  SNOW, SALT, HYDR, OXYGEN, CEMT, MOLT, NEUT, COAL,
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

/** 사방이 막힌 상자(두께 t). */
function box(world, x0, y0, x1, y1, v, t = 3) {
  cup(world, x0, y0, x1, y1, v, t);
  rect(world, x0, y0, x1, y0 + t, v);
}

function clearRect(world, x0, y0, x1, y1) {
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) world.set(y * world.w + x, EMPTY, 0, AMBIENT_TEMP);
}

// ── 열과 상태 변화 ──
function snowAndSalt(world) {
  floor(world);
  rect(world, 0, 240, 400, 285, SNOW, { temp: -30 }); // 꽁꽁 언 눈은 상온에서 천천히 녹는다
  rect(world, 150, 90, 250, 100, SALT, { sparse: 0.6 }); // 가운데에만 소금을 뿌린다
  rect(world, 0, 0, 400, 30, SNOW, { sparse: 0.97 });    // 눈이 조금 더 내린다
}

function glassMaking(world) {
  floor(world);
  // 용암 속에 섞인 모래알이 900°C를 넘어 유리가 된다(용암이 식으면 유리알이 박혀 남는다)
  cup(world, 40, 180, 360, 285, STONE, 6);
  rect(world, 46, 195, 354, 279, LAVA);
  rect(world, 46, 195, 354, 279, SAND, { sparse: 0.85 });
  rect(world, 46, 210, 354, 279, LAVA, { sparse: 0.5 });
}

function metalCasting(world) {
  floor(world);
  // 돌 거푸집: 빈 홈에 쇳물을 부으면 그 모양대로 철이 굳는다
  rect(world, 150, 220, 360, 285, STONE);
  clearRect(world, 170, 220, 210, 272);
  clearRect(world, 230, 220, 246, 276);
  clearRect(world, 268, 220, 340, 232);         // T자 홈
  clearRect(world, 296, 232, 312, 266);
  rect(world, 175, 150, 335, 175, MOLT);
  // 왼쪽 거푸집: 톱니 모양
  rect(world, 20, 240, 130, 285, STONE);
  clearRect(world, 30, 240, 120, 262);
  for (let x = 32; x < 120; x += 16) clearRect(world, x, 262, x + 8, 274);
  rect(world, 45, 170, 105, 195, MOLT);
}

// ── 불과 폭발 ──
function wetGunpowder(world) {
  floor(world);
  // 위 선반: 도화선 가운데가 깊은 물웅덩이에 잠겨 불이 멈춘다 / 아래 바닥: 끝까지 타서 TNT가 터진다
  rect(world, 0, 150, 400, 190, STONE);
  clearRect(world, 150, 150, 250, 180);
  rect(world, 15, 146, 150, 150, GUNP);
  rect(world, 150, 176, 250, 180, GUNP);
  rect(world, 150, 151, 250, 176, WATER);
  rect(world, 250, 146, 345, 150, GUNP);
  rect(world, 345, 124, 372, 150, TNT);
  rect(world, 15, 281, 345, 285, GUNP);
  rect(world, 345, 258, 372, 285, TNT);
  rect(world, 8, 140, 15, 150, FIRE);
  rect(world, 8, 275, 15, 285, FIRE);
}

function hydrogenBlast(world) {
  floor(world);
  // 왼쪽 유리 상자: 수소만 → 불꽃으로 탄다 / 오른쪽: 수소 + 산소 → 터진다
  box(world, 30, 130, 185, 285, GLAS);
  box(world, 215, 130, 370, 285, GLAS);
  rect(world, 33, 133, 182, 282, HYDR);
  for (let y = 133; y < 282; y++) {
    for (let x = 218; x < 367; x++) world.set(y * world.w + x, (x + y) % 3 === 0 ? OXYGEN : HYDR, 0, AMBIENT_TEMP);
  }
  // 가운데 불씨: 수소가 위로 갈라지기 전에 바로 불이 붙는다
  for (const x of [105, 290]) rect(world, x, 205, x + 4, 209, FIRE, { life: 8 });
}

// ── 화학 반응 ──
function cementSetting(world) {
  floor(world);
  cup(world, 150, 215, 385, 285, STONE, 5);
  rect(world, 155, 235, 380, 280, WATER);
  rect(world, 205, 70, 300, 105, CEMT, { sparse: 0.25 }); // 물에 가라앉아 돌(콘크리트)로 굳는다
  rect(world, 30, 240, 110, 285, CEMT);         // 마른 시멘트는 가루 그대로
}

function rusting(world) {
  floor(world);
  // 왼쪽 맹물, 오른쪽 소금물: 소금물 쪽 금속이 훨씬 빨리 녹슨다
  cup(world, 30, 170, 190, 285, GLAS);
  rect(world, 33, 180, 187, 282, WATER);
  cup(world, 210, 170, 370, 285, GLAS);
  rect(world, 213, 180, 367, 282, WATER, { life: SALTY });
  for (const x0 of [55, 235]) {
    rect(world, x0, 215, x0 + 12, 282, METL);
    rect(world, x0 + 40, 240, x0 + 52, 282, METL);
    rect(world, x0 + 80, 200, x0 + 92, 282, METL);
  }
}

// ── 전기 ──
function freshVsSalt(world) {
  floor(world);
  rect(world, 20, 60, 42, 250, BATT);
  // 위: 맹물은 전기가 안 통해 TNT가 그대로 / 아래: 소금물을 지나 TNT가 터진다
  for (const [top, salt] of [[40, 0], [165, SALTY]]) {
    line(world, 42, top + 30, 140, top + 30, WIRE);
    line(world, 140, top + 30, 140, top + 70, WIRE);
    cup(world, 120, top + 45, 230, top + 100, GLAS);
    rect(world, 123, top + 55, 227, top + 97, WATER, { life: salt });
    line(world, 210, top + 70, 210, top + 30, WIRE);
    line(world, 210, top + 30, 300, top + 30, WIRE);
    rect(world, 300, top + 18, 326, top + 44, TNT);
  }
}

function glowingMetal(world) {
  floor(world);
  rect(world, 20, 180, 45, 240, BATT);
  line(world, 45, 200, 90, 200, WIRE);
  rect(world, 90, 197, 330, 203, METL);        // 전기 저항으로 붉게 달아오르는 쇠막대
  rect(world, 150, 182, 175, 197, WOOD);        // 위에 얹은 나무와 석탄이 불붙는다
  rect(world, 230, 185, 250, 197, COAL);
  rect(world, 90, 203, 96, 285, STONE);
  rect(world, 324, 203, 330, 285, STONE);
}

function electrolysis(world) {
  floor(world);
  rect(world, 30, 100, 55, 200, BATT);
  line(world, 55, 120, 118, 120, WIRE);
  line(world, 118, 120, 118, 260, WIRE);
  cup(world, 100, 180, 320, 285, GLAS);
  rect(world, 103, 190, 317, 282, WATER, { life: 255 }); // 소금물에서 수소 거품이 오른다
  // 거꾸로 세운 유리병: 물속에서 생긴 수소 거품이 병 위쪽에 모인다
  rect(world, 140, 120, 260, 124, GLAS);
  rect(world, 140, 124, 143, 215, GLAS);
  rect(world, 257, 124, 260, 215, GLAS);
}

// ── 자연 ──
function glacierLava(world) {
  floor(world, 275);
  rect(world, 230, 150, 400, 275, ICE);         // 빙하
  rect(world, 300, 120, 400, 150, SNOW);
  for (let x = 0; x < 120; x++) rect(world, x, Math.round(170 + x * 0.6), x + 1, 275, STONE);
  rect(world, 5, 90, 90, 165, LAVA);
}

function rainyField(world) {
  floor(world, 280);
  rect(world, 0, 255, 400, 280, SAND);
  for (let x = 8; x < 395; x += 7) rect(world, x, 245, x + 1, 246, SEED);
  rect(world, 60, 250, 120, 255, ASH);
  rect(world, 0, 0, 400, 60, WATER, { sparse: 0.985 }); // 빗방울
}

// ── 핵 ──
function criticalMass(world) {
  floor(world);
  // 왼쪽 작은 우라늄(임계량 미만): 중성자를 맞아도 달궈지기만 한다
  rect(world, 60, 273, 70, 285, URAN);         // 120칸 < 임계량 150칸
  rect(world, 40, 250, 92, 272, NEUT, { sparse: 0.6 });
  // 가운데 물 벽이 중성자를 막는다. 오른쪽 큰 우라늄은 임계량 이상
  cup(world, 165, 110, 205, 285, GLAS);
  rect(world, 168, 115, 202, 282, WATER);
  rect(world, 280, 255, 310, 285, URAN);
}

const GROUPS = [
  ['열과 상태 변화', [
    ['소금물은 안 언다', saltNoFreeze], ['액체질소', liquidNitrogen], ['눈과 소금', snowAndSalt],
    ['유리 만들기', glassMaking], ['쇳물 주조', metalCasting],
  ]],
  ['불과 폭발', [
    ['산불과 소화', forestFire], ['기름 화재', oilFire], ['폭발 연쇄', chainExplosion],
    ['젖은 화약', wetGunpowder], ['수소 폭발', hydrogenBlast],
  ]],
  ['화학 반응', [
    ['산의 반응', acidLab], ['나트륨과 물', sodiumWater], ['테르밋', thermite],
    ['시멘트 굳히기', cementSetting], ['녹슬기', rusting],
  ]],
  ['전기', [
    ['전기 회로', circuit], ['맹물과 소금물', freshVsSalt], ['달아오르는 쇠막대', glowingMetal],
    ['전기분해', electrolysis],
  ]],
  ['자연', [
    ['화산과 바다', volcano], ['빙하와 용암', glacierLava], ['정원', garden], ['비 오는 들판', rainyField],
  ]],
  ['핵', [['핵대피소', nuclearShelter], ['임계량', criticalMass]]],
];

/** 프리셋 목록(번호 순서대로). group은 선택 상자의 묶음 제목. */
export const PRESETS = GROUPS.flatMap(([group, items]) =>
  items.map(([name, build]) => ({ group, name, build })));

/** 화면을 지우고 프리셋 장면을 만든다. */
export function applyPreset(world, index) {
  const p = PRESETS[index];
  if (!p) return false;
  world.clear();
  p.build(world);
  wakeAll(world);
  return true;
}

