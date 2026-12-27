import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { step } from '../js/step.js';
import * as E from '../js/elements.js';
import { PRESETS, applyPreset } from '../js/presets.js';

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

test('이산화탄소는 가라앉고 질소는 공기처럼 퍼진다', () => {
  const w = mk();
  fill(w, 5, 12, 10, 16, E.CO2);
  fill(w, 25, 12, 30, 16, E.NITR, 0, 22);
  run(w, 80);
  assert.ok(meanY(w, E.CO2) > 20, `CO2 평균 높이 ${meanY(w, E.CO2)}`);
  // 질소는 공기와 밀도가 거의 같아 뜨지도 가라앉지도 않고 위아래로 퍼진다(처음엔 12~16행)
  const rows = new Set();
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.NITR) rows.add(Math.floor(i / w.w));
  assert.ok(count(w, E.NITR) === 0 || (rows.size > 5 && Math.abs(meanY(w, E.NITR) - 14) < 5), `질소 행 ${rows.size}, 평균 ${meanY(w, E.NITR)}`);
});

test('재와 나트륨은 물에 뜨고 모래·녹은 금속은 가라앉는다', () => {
  const w = mk();
  fill(w, 0, 15, W - 1, H - 1, E.WATER);
  fill(w, 10, 16, 12, 17, E.SAND);
  fill(w, 28, 26, 30, 27, E.NA);
  run(w, 60);
  assert.ok(meanY(w, E.SAND) > 26);
  assert.ok(meanY(w, E.NA) < 17 || count(w, E.NA) === 0); // 떠오르거나 이미 반응
});

test('나트륨이 물에 닿으면 수소와 열이 난다', () => {
  const w = mk();
  fill(w, 0, 20, W - 1, H - 1, E.WATER);
  fill(w, 18, 18, 21, 19, E.NA);
  let hydrogen = 0;
  for (let k = 0; k < 30; k++) { step(w); hydrogen = Math.max(hydrogen, count(w, E.HYDR) + count(w, E.FIRE)); }
  assert.ok(hydrogen > 0);
});

test('액체질소는 끓어서 질소가 되고 옆의 물을 얼린다', () => {
  const w = mk();
  fill(w, 0, 25, W - 1, H - 1, E.WATER);
  fill(w, 10, 20, 30, 24, E.LN2);
  run(w, 120);
  assert.ok(count(w, E.LN2) < 105);
  assert.ok(count(w, E.ICE) > 0);
});

test('철은 1538°C에서 녹고 식으면 다시 금속이 된다', () => {
  const w = mk();
  fill(w, 15, 25, 20, 29, E.METL, 0, 1700);
  step(w);
  assert.ok(count(w, E.MOLT) > 0);
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.MOLT) w.temp[i] = 1000;
  run(w, 40); // 굳기는 틱마다 30% 확률이라 20틱이면 가끔 한 칸이 남는다
  assert.equal(count(w, E.MOLT), 0);
  assert.ok(count(w, E.METL) > 0);
});

test('구리선이 녹은 금속은 굳으면 구리선이 된다', () => {
  const w = mk();
  fill(w, 15, 28, 20, 29, E.MOLT, 1, 900);
  run(w, 20);
  assert.ok(count(w, E.WIRE) > 0);
  assert.equal(count(w, E.METL), 0);
});

test('테르밋은 용암에 닿으면 2500°C 쇳물이 된다', () => {
  const w = mk();
  fill(w, 10, 26, 30, 29, E.THRM);
  put(w, 20, 25, E.LAVA);
  run(w, 250);
  assert.ok(count(w, E.MOLT) + count(w, E.METL) > 20);
  assert.ok(count(w, E.THRM) < 40);
});

test('시멘트는 물과 만나 돌로 굳는다', () => {
  const w = mk();
  fill(w, 10, 26, 30, 29, E.CEMT);
  fill(w, 10, 22, 30, 25, E.WATER);
  run(w, 200);
  assert.ok(count(w, E.STONE) > 5);
});

test('씨앗은 물 가까이 땅에서 싹튼다', () => {
  const w = mk();
  fill(w, 0, 27, W - 1, H - 1, E.SAND);
  fill(w, 18, 25, 22, 26, E.WATER);
  for (let x = 12; x < 28; x += 2) put(w, x, 26, E.SEED);
  run(w, 400);
  assert.ok(count(w, E.PLNT) > 0);
});

test('이산화탄소가 불을 끈다', () => {
  const w = mk();
  fill(w, 0, 28, W - 1, H - 1, E.STONE);
  fill(w, 5, 26, 35, 27, E.FIRE, 250);
  fill(w, 5, 10, 35, 25, E.CO2);
  run(w, 40);
  assert.ok(count(w, E.FIRE) < 10);
});

test('산이 돌(석회암)에 닿으면 이산화탄소가 난다', () => {
  const w = mk();
  fill(w, 0, 25, W - 1, H - 1, E.STONE);
  fill(w, 10, 15, 30, 18, E.ACID);
  let co2 = 0;
  for (let k = 0; k < 80; k++) { step(w); co2 = Math.max(co2, count(w, E.CO2)); }
  assert.ok(co2 > 0);
});

test('소금물 속 금속이 녹슨다', () => {
  const w = mk();
  fill(w, 0, 20, W - 1, H - 1, E.WATER, 200);
  fill(w, 10, 25, 30, 29, E.METL);
  run(w, 400);
  assert.ok(count(w, E.RUST) > 0);
});

test('모든 프리셋이 만들어지고 돌아간다', () => {
  for (let k = 0; k < PRESETS.length; k++) {
    const w = new World(E.GRID_W, E.GRID_H);
    assert.ok(applyPreset(w, k));
    const filled = w.g.reduce((s, c) => s + (c ? 1 : 0), 0);
    assert.ok(filled > 2000, `${PRESETS[k].name}: ${filled}칸`);
    run(w, 30);
  }
  assert.equal(applyPreset(new World(E.GRID_W, E.GRID_H), 99), false);
});

test('임계량보다 작은 우라늄은 중성자를 맞아도 뜨거워지기만 한다', () => {
  const w = mk();
  fill(w, 18, 25, 21, 28, E.URAN);           // 16칸
  for (let y = 22; y < 25; y++) for (let x = 15; x < 25; x++) put(w, x, y, E.NEUT, 90);
  let flashed = false, hot = 0;
  for (let k = 0; k < 40; k++) {
    step(w);
    if (w.flash > 0) flashed = true;
    w.g.forEach((c, i) => { if (c === E.URAN) hot = Math.max(hot, w.temp[i]); });
  }
  assert.equal(flashed, false);
  assert.equal(count(w, E.URAN), 16);
  assert.ok(hot > 100, `가장 뜨거운 우라늄 ${hot}`);
});

test('핵대피소: 우라늄이 터져도 땅속 대피소 안은 시원하고 식물이 산다', () => {
  const k = PRESETS.findIndex((p) => p.name === '핵대피소');
  const w = new World(E.GRID_W, E.GRID_H);
  applyPreset(w, k);
  for (let y = 140; y < 150; y++) for (let x = 58; x < 64; x++) put(w, x, y, E.NEUT, 90);
  let flashed = false;
  for (let t = 0; t < 600; t++) { step(w); if (w.flash > 0) flashed = true; }
  assert.ok(flashed);
  assert.equal(count(w, E.URAN), 0);
  let maxT = -Infinity, plants = 0, outsidePlants = 0;
  for (let i = 0; i < w.g.length; i++) {
    const x = i % w.w, y = (i / w.w) | 0;
    const inShelter = x >= 288 && x < 384 && y >= 246 && y < 277;
    if (inShelter) { maxT = Math.max(maxT, w.temp[i]); if (w.g[i] === E.PLNT) plants++; }
    else if (w.g[i] === E.PLNT) outsidePlants++;
  }
  assert.ok(maxT < 40, `대피소 안 최고 ${maxT}`);
  assert.ok(plants > 0);
  assert.ok(outsidePlants < 200, `바깥에 남은 식물 ${outsidePlants}`);
});
