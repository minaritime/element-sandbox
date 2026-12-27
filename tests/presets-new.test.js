// 12/27 새 원소 프리셋: 장면마다 보여 주려는 현상이 실제로 일어나는지.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../js/elements.js';
import { World } from '../js/world.js';
import { step } from '../js/step.js';
import { PRESETS, applyPreset } from '../js/presets.js';

function scene(name, ticks) {
  const w = new World(E.GRID_W, E.GRID_H);
  assert.ok(applyPreset(w, PRESETS.findIndex((p) => p.name === name)), name);
  for (let t = 0; t < ticks; t++) step(w);
  return w;
}
const count = (w, v) => w.g.reduce((n, c) => n + (c === v ? 1 : 0), 0);

test('기체가 만나는 관: 암모니아와 염소가 만나 흰 가루가 생긴다', () => {
  assert.ok(count(scene('기체가 만나는 관', 240), E.SALT) > 50);
});

test('아이오딘 승화: 히터 위 아이오딘이 증기가 된다', () => {
  assert.ok(count(scene('아이오딘 승화', 120), E.IODV) > 20);
});

test('과산화수소와 촉매: 촉매 없는 비커는 그대로, 촉매 비커에서 산소가 나온다', () => {
  const w = scene('과산화수소와 촉매', 120);
  let plain = 0;
  for (let y = 210; y < 282; y++) for (let x = 23; x < 97; x++) if (w.g[y * w.w + x] === E.PERX) plain++;
  assert.ok(plain > 5000, `그대로 둔 비커 ${plain}`);
  assert.ok(count(w, E.OXYGEN) > 100);
});

test('프로판 누출: 흘러내린 프로판이 보일러 불씨에 불붙는다', () => {
  const w = new World(E.GRID_W, E.GRID_H);
  applyPreset(w, PRESETS.findIndex((p) => p.name === '프로판 누출'));
  let lit = false;
  for (let t = 0; t < 900 && !lit; t++) { step(w); if (t % 30 === 0) lit = count(w, E.FIRE) > 20; }
  assert.ok(lit);
});
