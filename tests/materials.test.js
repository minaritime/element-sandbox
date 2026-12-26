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

test('양초는 60°C 넘으면 녹고 식으면 다시 굳는다', () => {
  const w = mk();
  fill(w, 10, 20, 20, 25, E.WAX, 0, 90);
  run(w, 60);
  assert.ok(count(w, E.LWAX) > 20, `녹은 왁스 ${count(w, E.LWAX)}`);
  w.temp.fill(20);
  run(w, 200);
  assert.ok(count(w, E.WAX) > 40, `굳은 양초 ${count(w, E.WAX)}`);
});

test('납은 327°C에서 녹고 식으면 다시 납이 된다', () => {
  const w = mk();
  fill(w, 10, 25, 20, 29, E.LEAD, 0, 450);
  run(w, 30);
  assert.ok(count(w, E.MOLT) > 10, `녹은 납 ${count(w, E.MOLT)}`);
  w.temp.fill(20);
  run(w, 200);
  assert.ok(count(w, E.LEAD) > 40 && count(w, E.METL) === 0, `납 ${count(w, E.LEAD)} 철 ${count(w, E.METL)}`);
});

test('드라이아이스는 승화해서 이산화탄소가 된다', () => {
  const w = mk();
  fill(w, 15, 20, 20, 25, E.DICE);
  run(w, 300);
  assert.ok(count(w, E.CO2) > 5, `CO2 ${count(w, E.CO2)}`);
  assert.ok(count(w, E.DICE) < 36);
});

test('나트륨과 염소가 만나면 소금이 된다', () => {
  const w = mk();
  fill(w, 10, 26, 30, 29, E.NA);
  fill(w, 10, 18, 30, 25, E.CL2);
  run(w, 120);
  assert.ok(count(w, E.SALT) > 5, `소금 ${count(w, E.SALT)}`);
});

test('흙에 물을 부으면 진흙이 되고 구우면 흙으로 마른다', () => {
  const w = mk();
  fill(w, 5, 24, 35, 29, E.SOIL);
  fill(w, 5, 18, 35, 23, E.WATER);
  run(w, 200);
  const mud = count(w, E.MUD);
  assert.ok(mud > 10, `진흙 ${mud}`);
  const v = mk();
  fill(v, 10, 25, 20, 29, E.MUD, 0, 150);
  run(v, 100);
  assert.ok(count(v, E.SOIL) > 10, `마른 흙 ${count(v, E.SOIL)}`);
});

test('인은 공기 중에서 저절로 타고 물속에서는 안 탄다', () => {
  const dry = mk();
  fill(dry, 15, 25, 20, 29, E.PHOS, 0, 40);
  run(dry, 120);
  assert.ok(count(dry, E.PHOS) < 30, `공기 중 인 ${count(dry, E.PHOS)}`);
  const wet = mk();
  fill(wet, 0, 10, W - 1, H - 1, E.WATER);
  fill(wet, 15, 25, 20, 29, E.PHOS, 0, 40);
  run(wet, 120);
  assert.equal(count(wet, E.PHOS), 30);
});

test('헬륨·수소는 공기 위로, 염소는 바닥으로 간다', () => {
  const w = mk();
  fill(w, 5, 12, 9, 16, E.HELI);
  fill(w, 15, 12, 19, 16, E.HYDR);
  fill(w, 25, 12, 29, 16, E.CL2);
  run(w, 60);
  assert.ok(meanY(w, E.HELI) < 8, `헬륨 ${meanY(w, E.HELI)}`);
  assert.ok(meanY(w, E.HYDR) < 8, `수소 ${meanY(w, E.HYDR)}`);
  assert.ok(meanY(w, E.CL2) > 22, `염소 ${meanY(w, E.CL2)}`);
});

test('금선으로도 전기가 흐른다', () => {
  const w = mk();
  put(w, 5, 10, E.BATT);
  fill(w, 6, 10, 20, 10, E.GOLD);
  let sawSpark = false;
  for (let k = 0; k < 120 && !sawSpark; k++) { step(w); sawSpark = at(w, 15, 10) === E.SPRK; }
  assert.ok(sawSpark);
});

test('복제기는 닿은 원소를 계속 만들고 블랙홀은 삼킨다', () => {
  const w = mk();
  put(w, 20, 5, E.CLNE);
  put(w, 20, 4, E.SAND);
  run(w, 80);
  assert.ok(count(w, E.SAND) > 10, `모래 ${count(w, E.SAND)}`);
  const v = mk();
  fill(v, 2, 25, 37, 25, E.VOID);
  fill(v, 17, 5, 23, 10, E.SAND);
  run(v, 120);
  assert.equal(count(v, E.SAND), 0);
  assert.equal(count(v, E.VOID), 36);
});

test('메테인은 불씨를 만나면 타서 이산화탄소와 수증기가 된다', () => {
  const w = mk();
  fill(w, 10, 15, 30, 25, E.METH);
  fill(w, 12, 26, 28, 26, E.FIRE, null, 900);
  run(w, 60);
  assert.ok(count(w, E.METH) < 100, `메테인 ${count(w, E.METH)}`);
  assert.ok(count(w, E.CO2) + count(w, E.STEAM) > 5);
});
