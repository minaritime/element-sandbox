import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { step } from '../js/step.js';
import * as E from '../js/elements.js';

const W = 40, H = 30;
const mk = () => new World(W, H);
const put = (w, x, y, v, life = null, temp = null) => {
  const e = E.ELEMENT_BY_ID.get(v);
  const i = y * w.w + x;
  w.g[i] = v;
  w.life[i] = life ?? e.initialLife;
  w.temp[i] = temp ?? e.defaultTemp;
};
const fill = (w, x0, y0, x1, y1, v, life, temp) => {
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) put(w, x, y, v, life, temp);
};
const run = (w, n) => { for (let k = 0; k < n; k++) step(w); };
const count = (w, v) => w.g.reduce((s, c) => s + (c === v ? 1 : 0), 0);
const meanY = (w, v) => {
  let s = 0, n = 0;
  w.g.forEach((c, i) => { if (c === v) { s += (i / w.w) | 0; n++; } });
  return n ? s / n : -1;
};
const at = (w, x, y) => w.g[y * w.w + x];
const floorStone = (w) => fill(w, 0, 27, W - 1, H - 1, E.STONE);

// [이름, 장면 짓기, 몇 틱, 맞는지(world) → true]
const CASES = [
  ['차가운 이산화탄소는 드라이아이스로 맺힌다', (w) => { fill(w, 10, 20, 30, 24, E.CO2, 0, -110); }, 5, (w) => count(w, E.DICE) > 0],
  ['-196°C보다 차가운 질소는 액체질소가 된다', (w) => { fill(w, 10, 20, 30, 24, E.NITR, 0, -215); }, 3, (w) => count(w, E.LN2) > 0],
  ['수은이 금을 녹여 아말감이 된다', (w) => { floorStone(w); fill(w, 5, 22, 34, 26, E.HG); fill(w, 15, 25, 25, 26, E.GOLD); }, 300,
    (w) => w.life.some((l, i) => w.g[i] === E.HG && l === E.AMALGAM)],
  ['아말감을 달구면 수은만 날아가고 금이 남는다', (w) => { fill(w, 10, 24, 20, 26, E.HG, E.AMALGAM, 450); }, 60, (w) => count(w, E.GOLD) > 0],
  ['공기 없이 달군 나무는 숯이 된다', (w) => { fill(w, 10, 10, 20, 20, E.HEAT); fill(w, 12, 12, 18, 18, E.WOOD, 0, 500); }, 300, (w) => count(w, E.COAL) > 0],
  ['공기 없이 달군 고무는 기름이 된다', (w) => { fill(w, 10, 10, 20, 20, E.HEAT); fill(w, 12, 12, 18, 18, E.RUBR, 0, 450); }, 300, (w) => count(w, E.OIL) > 0],
  ['에탄올은 78°C에서 끓어 날아간다', (w) => { fill(w, 5, 26, 35, 27, E.HEAT); fill(w, 5, 23, 35, 25, E.ETOH); }, 200, (w) => count(w, E.ETOH) < 60],
  ['식물은 이산화탄소를 산소로 바꾼다', (w) => { floorStone(w); fill(w, 5, 25, 35, 26, E.WATER); fill(w, 10, 15, 30, 24, E.PLNT, 200); fill(w, 10, 10, 30, 14, E.CO2); fill(w, 5, 10, 9, 24, E.CO2); fill(w, 31, 10, 35, 24, E.CO2); }, 60,
    (w) => count(w, E.OXYGEN) > 5],
  ['씨앗은 진흙 옆에서 싹튼다', (w) => { floorStone(w); fill(w, 5, 24, 35, 26, E.MUD); fill(w, 10, 23, 30, 23, E.SEED); }, 300, (w) => count(w, E.PLNT) > 0],
  ['용암에 닿은 흙은 벽돌이 된다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.SOIL); fill(w, 5, 18, 35, 21, E.LAVA); }, 60, (w) => count(w, E.BRCK) > 0],
  ['용암에 닿은 진흙은 수증기를 내며 벽돌이 된다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.MUD); fill(w, 5, 18, 35, 21, E.LAVA); }, 30,
    (w) => count(w, E.BRCK) > 0],
  ['용암에 떨어진 드라이아이스는 한꺼번에 기체가 된다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.LAVA); fill(w, 15, 18, 25, 21, E.DICE); }, 30,
    (w) => count(w, E.CO2) > 30],
  ['물에 식은 녹은 납은 납으로 굳는다', (w) => { floorStone(w); fill(w, 5, 20, 35, 26, E.WATER); fill(w, 15, 15, 25, 17, E.MOLT, 3, 400); }, 60,
    (w) => count(w, E.LEAD) > 0 && count(w, E.METL) === 0],
  ['인은 염소 속에서 저절로 불붙는다', (w) => { floorStone(w); fill(w, 10, 24, 30, 26, E.PHOS, 0, 20); fill(w, 10, 15, 30, 23, E.CL2); }, 60, (w) => count(w, E.PHOS) < 60],
  ['달군 쇠는 염소 속에서 탄다', (w) => { floorStone(w); fill(w, 10, 22, 30, 26, E.METL, 0, 400); fill(w, 10, 12, 30, 21, E.CL2); }, 30, (w) => count(w, E.METL) < 105],
  ['나트륨은 에탄올 속에서 수소를 낸다', (w) => { floorStone(w); fill(w, 5, 20, 35, 26, E.ETOH); fill(w, 15, 25, 25, 26, E.NA); }, 200, (w) => count(w, E.NA) < 22],
  ['나트륨은 얼음과도 반응한다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.ICE, 0, -5); fill(w, 15, 20, 25, 21, E.NA); }, 120, (w) => count(w, E.NA) < 22 || count(w, E.ICE) < 155],
  ['수소와 염소가 불붙으면 염산 방울이 생긴다', (w) => { fill(w, 8, 8, 32, 28, E.GLAS); for (let y = 10; y <= 26; y++) fill(w, 10, y, 30, y, y % 2 ? E.HYDR : E.CL2); put(w, 20, 18, E.FIRE, null, 900); }, 4,
    (w) => count(w, E.ACID) > 0],
  ['젖은 종이는 타지 않는다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.WATER); fill(w, 15, 21, 25, 26, E.PAPR); run(w, 40); put(w, 20, 20, E.FIRE, null, 900); }, 60,
    (w) => count(w, E.PAPR) > 40],
  ['염소는 이끼를 말려 죽인다', (w) => { floorStone(w); fill(w, 10, 24, 30, 26, E.MOSS); fill(w, 10, 15, 30, 23, E.CL2); }, 100, (w) => count(w, E.MOSS) < 50],
  ['블랙홀은 둘레의 모래를 끌어당겨 삼킨다', (w) => { floorStone(w); fill(w, 8, 24, 32, 26, E.SAND); put(w, 20, 26, E.VOID); }, 300, (w) => count(w, E.SAND) < 65],
  ['달군 쇠는 산소 속에서 불꽃을 튀기며 탄다', (w) => { fill(w, 8, 8, 32, 28, E.GLAS); fill(w, 10, 10, 30, 26, E.OXYGEN); fill(w, 10, 22, 30, 26, E.METL, 0, 800); }, 20, (w) => count(w, E.METL) < 105],
  ['달군 마그네슘은 수증기에서 수소를 낸다', (w) => { fill(w, 8, 8, 32, 28, E.GLAS); fill(w, 10, 10, 30, 26, E.STEAM, 200, 150); fill(w, 10, 10, 30, 11, E.MAGN, 0, 450); }, 3,
    (w) => count(w, E.HYDR) + count(w, E.FIRE) > 0],
  ['녹과 알루미늄을 달구면 테르밋 반응으로 쇳물이 생긴다', (w) => { floorStone(w); fill(w, 10, 24, 30, 26, E.ALUM, 0, 1000); fill(w, 10, 22, 30, 23, E.RUST, 0, 1000); }, 5,
    (w) => count(w, E.MOLT) > 0],
  ['전기 불꽃이 종이에 불을 붙인다', (w) => { put(w, 5, 10, E.BATT); fill(w, 6, 10, 20, 10, E.WIRE); fill(w, 6, 11, 20, 13, E.PAPR); }, 200, (w) => count(w, E.PAPR) < 45],
  ['물은 연기를 씻어 낸다', (w) => { floorStone(w); fill(w, 5, 22, 35, 26, E.SMOKE, 250); fill(w, 5, 14, 35, 21, E.WATER); }, 15, (w) => count(w, E.SMOKE) < 145],
  ['물속의 이산화탄소는 거품으로 떠오른다', (w) => { floorStone(w); fill(w, 5, 10, 35, 26, E.WATER); fill(w, 15, 24, 25, 26, E.CO2); }, 40, (w) => meanY(w, E.CO2) < 20],
  ['이산화탄소는 물에 녹아 줄어든다', (w) => { floorStone(w); fill(w, 0, 20, W - 1, 26, E.WATER); fill(w, 0, 16, W - 1, 19, E.CO2); }, 300, (w) => count(w, E.CO2) < 140],
  ['수은은 공기 속 알루미늄을 삭인다', (w) => { floorStone(w); fill(w, 8, 18, 32, 27, E.GLAS); fill(w, 10, 18, 30, 25, E.EMPTY); fill(w, 10, 22, 30, 25, E.HG); fill(w, 19, 12, 21, 25, E.ALUM); }, 900, (w) => count(w, E.ASH) > 0],
];

for (const [name, build, ticks, ok] of CASES) {
  test(name, () => {
    const w = mk();
    build(w);
    run(w, ticks);
    assert.ok(ok(w));
  });
}

test('납 상자 속 중성자는 흡수되지 않고 튕긴다(돌 상자에서는 흡수)', () => {
  for (const [wall, survives] of [[E.LEAD, true], [E.STONE, false]]) {
    const w = mk();
    fill(w, 18, 13, 22, 17, wall);
    put(w, 20, 15, E.NEUT);
    run(w, 10);
    assert.equal(count(w, E.NEUT) > 0, survives);
  }
});
