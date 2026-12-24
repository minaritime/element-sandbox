import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { step } from '../js/step.js';
import * as E from '../js/elements.js';

const W = 40, H = 30;
const mk = () => new World(W, H);
const at = (w, x, y) => w.g[y * w.w + x];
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

test('모래가 바닥까지 떨어지고 수가 보존된다', () => {
  const w = mk();
  fill(w, 18, 0, 21, 3, E.SAND);
  run(w, 60);
  assert.equal(count(w, E.SAND), 16);
  assert.equal(at(w, 19, H - 1), E.SAND);
});

test('물이 퍼져 평평해진다', () => {
  const w = mk();
  fill(w, 0, 0, 3, H - 1, E.WATER);
  run(w, 300);
  assert.equal(count(w, E.WATER), 4 * H);
  for (let x = 0; x < W; x++) assert.notEqual(at(w, x, H - 1), E.EMPTY);
});

test('기름은 물 위에 뜬다', () => {
  const w = mk();
  fill(w, 10, 20, 20, 24, E.OIL);
  fill(w, 10, 25, 20, 29, E.WATER);
  fill(w, 9, 10, 9, 29, E.STONE); fill(w, 21, 10, 21, 29, E.STONE);
  // 위아래를 뒤집어 넣는다
  fill(w, 10, 20, 20, 24, E.WATER); fill(w, 10, 25, 20, 29, E.OIL);
  run(w, 200);
  assert.equal(at(w, 15, 29), E.WATER);
  assert.equal(at(w, 15, 20), E.OIL);
});

test('용암 + 물 → 돌 + 수증기', () => {
  const w = mk();
  fill(w, 10, 28, 20, 29, E.WATER);
  fill(w, 10, 26, 20, 27, E.LAVA);
  run(w, 20);
  assert.ok(count(w, E.STONE) > 0);
  assert.ok(count(w, E.STEAM) > 0 || count(w, E.WATER) < 22);
});

test('소금은 물에 녹아 바닥이 짜진다', () => {
  const w = mk();
  fill(w, 0, 20, W - 1, H - 1, E.WATER);
  fill(w, 18, 15, 21, 16, E.SALT);
  run(w, 600);
  assert.equal(count(w, E.SALT), 0);
  let top = 0, bottom = 0;
  for (let x = 0; x < W; x++) { top += w.life[20 * W + x]; bottom += w.life[(H - 1) * W + x]; }
  assert.ok(bottom > top, `bottom ${bottom} top ${top}`);
});

test('배터리 → 구리선으로 전기가 흐르고 금속이 데워진다', () => {
  const w = mk();
  put(w, 5, 10, E.BATT);
  fill(w, 6, 10, 20, 10, E.WIRE);
  put(w, 21, 10, E.METL);
  let sawSpark = false;
  let hottest = 0;
  for (let k = 0; k < 120; k++) {
    step(w);
    if (at(w, 15, 10) === E.SPRK) sawSpark = true;
    hottest = Math.max(hottest, w.temp[10 * W + 21]);
  }
  assert.ok(sawSpark);
  assert.ok(hottest > 60, `금속 ${hottest}`);
});

test('담수는 전기가 안 통하고 소금물은 통한다', () => {
  for (const [salt, expect] of [[0, false], [200, true]]) {
    const w = mk();
    fill(w, 0, 25, W - 1, H - 1, E.WATER, salt);
    put(w, 5, 24, E.BATT); fill(w, 5, 23, 5, 23, E.STONE);
    fill(w, 6, 24, 6, 24, E.WIRE);
    let reached = false;
    for (let k = 0; k < 120; k++) { step(w); if (w.sparkOrigin.some((v, i) => v === E.WATER && (i % W) > 20)) reached = true; }
    assert.equal(reached, expect, `salt=${salt}`);
  }
});

test('불이 나무를 태운다', () => {
  const w = mk();
  fill(w, 10, 20, 20, 29, E.WOOD);
  put(w, 15, 19, E.FIRE);
  run(w, 200);
  assert.ok(count(w, E.WOOD) < 110);
});

test('TNT가 불에 터진다', () => {
  const w = mk();
  fill(w, 15, 25, 18, 29, E.TNT);
  put(w, 16, 24, E.FIRE);
  run(w, 5);
  assert.ok(count(w, E.TNT) < 20);
});

// ── 웹판에서 더한 상호작용 ──
test('산 + 금속 → 수소 발생', () => {
  const w = mk();
  fill(w, 0, 25, W - 1, H - 1, E.METL);
  fill(w, 10, 20, 30, 24, E.ACID);
  let made = 0;
  for (let k = 0; k < 200; k++) { step(w); made = Math.max(made, count(w, E.HYDR)); }
  assert.ok(made > 0);
});

test('수소는 다른 기체 위로 올라간다', () => {
  const w = mk();
  fill(w, 10, 0, 20, 9, E.OXYGEN);
  fill(w, 10, 20, 20, 22, E.HYDR);
  run(w, 80);
  let top = 0;
  for (let x = 0; x < W; x++) if (at(w, x, 0) === E.HYDR) top++;
  assert.ok(top > 0);
});

test('수소가 불에 닿으면 타서 수증기가 된다(재·연기 없음)', () => {
  const w = mk();
  fill(w, 5, 10, 30, 20, E.HYDR);
  put(w, 4, 15, E.FIRE);
  run(w, 60);
  assert.ok(count(w, E.HYDR) < 50, `남은 수소 ${count(w, E.HYDR)}`);
  assert.equal(count(w, E.ASH), 0);
});

test('젖은 화약은 불에 안 터진다', () => {
  const w = mk();
  fill(w, 0, 26, W - 1, H - 1, E.WATER);
  fill(w, 15, 22, 16, 25, E.STONE); fill(w, 19, 22, 20, 25, E.STONE);
  put(w, 17, 25, E.GUNP); put(w, 18, 25, E.WATER, 0);
  put(w, 17, 24, E.FIRE);
  const before = count(w, E.GUNP);
  step(w);
  assert.equal(count(w, E.GUNP), before);
});

test('마른 화약은 불에 터진다', () => {
  const w = mk();
  fill(w, 10, 28, 20, 29, E.STONE);
  put(w, 15, 27, E.GUNP);
  put(w, 15, 26, E.FIRE);
  step(w);
  assert.equal(count(w, E.GUNP), 0);
});

test('유리는 산에 녹지 않는다', () => {
  const w = mk();
  fill(w, 5, 20, 35, 29, E.GLAS);
  fill(w, 6, 10, 34, 19, E.ACID);
  run(w, 200);
  assert.equal(count(w, E.GLAS), 31 * 10);
});

test('산 + 재 → 중화되어 소금물', () => {
  const w = mk();
  fill(w, 5, 26, 35, 29, E.ASH);
  fill(w, 5, 22, 35, 25, E.ACID);
  run(w, 150);
  assert.ok(count(w, E.ACID) < 124);
  let salty = 0;
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.WATER && w.life[i] > 0) salty++;
  assert.ok(salty > 0);
});

test('전기 뇌관: 전기 불꽃이 TNT를 터뜨린다', () => {
  const w = mk();
  put(w, 5, 10, E.BATT);
  fill(w, 6, 10, 12, 10, E.WIRE);
  fill(w, 13, 9, 15, 11, E.TNT);
  run(w, 30);
  assert.ok(count(w, E.TNT) < 9);
});

test('큰 격자 한 틱이 충분히 빠르다', () => {
  const w = new World(E.GRID_W, E.GRID_H);
  for (let i = 0; i < w.g.length / 2; i++) if (Math.random() < 0.6) { w.g[i] = i % 3 ? E.SAND : E.WATER; }
  for (let i = w.g.length - E.GRID_W * 20; i < w.g.length; i++) { w.g[i] = E.LAVA; w.temp[i] = 1200; }
  run(w, 30); // 처음 쏟아지는 구간은 빼고 잰다
  const t0 = performance.now();
  run(w, 20);
  const ms = (performance.now() - t0) / 20;
  assert.ok(ms < 25, `한 틱 ${ms.toFixed(1)}ms`);
});

test('가라앉은 장면은 잠들고, 받침을 지우면 다시 떨어진다', () => {
  const w = new World(160, 96);
  for (let i = 160 * 80; i < w.g.length; i++) w.g[i] = E.WATER;
  for (let x = 60; x < 100; x++) for (let y = 70; y < 80; y++) w.g[y * 160 + x] = E.STONE;
  for (let x = 70; x < 90; x++) for (let y = 60; y < 70; y++) w.g[y * 160 + x] = E.SAND;
  run(w, 150);
  const awake = w.awake.reduce((a, b) => a + b, 0);
  assert.ok(awake < w.awake.length / 3, `깨어 있는 덩어리 ${awake}/${w.awake.length}`);
  // 받침 돌을 지우면 모래가 물속으로 떨어진다
  for (let x = 60; x < 100; x++) for (let y = 70; y < 80; y++) w.g[y * 160 + x] = E.EMPTY;
  w.paint(80, 75, E.EMPTY, 1);
  run(w, 80);
  let low = 0;
  for (let x = 0; x < 160; x++) for (let y = 85; y < 96; y++) if (w.g[y * 160 + x] === E.SAND) low++;
  assert.ok(low > 50, `바닥 쪽 모래 ${low}`);
});

test('복사열: 뜨거운 금속이 공기 틈 너머 가까운 돌은 데우고 먼 돌은 거의 못 데운다', () => {
  const w = mk();
  fill(w, 5, 10, 8, 20, E.METL, 0, 1400);
  fill(w, 13, 10, 13, 20, E.STONE);   // 4칸 틈
  fill(w, 30, 10, 30, 20, E.STONE);   // 21칸 떨어짐
  for (let k = 0; k < 40; k++) { step(w); fill(w, 5, 10, 8, 20, E.METL, 0, 1400); }
  const near = w.temp[15 * W + 13], far = w.temp[15 * W + 30];
  assert.ok(near > 150, `가까운 돌 ${near}`);
  assert.ok(far < 30, `먼 돌 ${far}`);
});
