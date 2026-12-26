// 12/26 셋째로 더한 원소 20종의 반응.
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
const maxTemp = (w, v) => w.g.reduce((m, c, i) => (c === v ? Math.max(m, w.temp[i]) : m), -Infinity);
/** 유리 상자(안쪽 x0..x1, y0..y1, 위가 열림 open=true). */
const box = (w, x0, y0, x1, y1, open = false) => {
  fill(w, x0 - 1, y0 - 1, x1 + 1, y1 + 1, E.GLAS);
  fill(w, x0, open ? y0 - 1 : y0, x1, y1, E.EMPTY);
};
/** 배터리 → 구리선 → 재료 줄(x 10..29, y 20). */
const circuit = (w, v) => {
  fill(w, 2, 20, 4, 21, E.BATT);
  fill(w, 5, 20, 9, 20, E.WIRE);
  fill(w, 10, 20, 29, 20, v);
};

// [이름, 장면 짓기, 몇 틱, 맞는지(world) → true]
const CASES = [
  ['베이킹소다 + 산 → 이산화탄소 거품', (w) => { box(w, 10, 10, 29, 27, true); fill(w, 10, 25, 29, 27, E.SODA); fill(w, 10, 20, 29, 24, E.ACID); }, 80,
    (w) => count(w, E.CO2) > 10 && count(w, E.SODA) < 60],
  ['베이킹소다는 달구면 분해되어 이산화탄소를 낸다', (w) => { fill(w, 10, 27, 29, 27, E.HEAT); fill(w, 10, 24, 29, 26, E.SODA); }, 200,
    (w) => count(w, E.CO2) > 0],
  ['설탕은 물에 녹아 설탕물이 된다', (w) => { box(w, 5, 15, 34, 27, true); fill(w, 5, 20, 34, 27, E.WATER); fill(w, 15, 10, 24, 12, E.SUGR); }, 300,
    (w) => count(w, E.SYRP) > 10],
  ['설탕물을 끓이면 물만 날아가고 설탕(숯)이 남는다', (w) => { box(w, 5, 24, 34, 27, true); fill(w, 5, 28, 34, 28, E.HEAT); fill(w, 5, 26, 34, 27, E.SYRP); }, 100,
    (w) => count(w, E.SYRP) < 30 && count(w, E.SUGR) + count(w, E.COAL) > 0],
  ['설탕 + 산 → 숯과 수증기', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.SUGR); fill(w, 10, 20, 29, 23, E.ACID); }, 100,
    (w) => count(w, E.COAL) > 5],
  ['효모가 설탕물을 발효해 에탄올을 만든다', (w) => { box(w, 5, 12, 34, 27, true); fill(w, 5, 16, 34, 27, E.SYRP); fill(w, 15, 13, 24, 13, E.YEST); }, 800,
    (w) => count(w, E.ETOH) > 5],
  ['효모는 60°C 넘으면 죽는다', (w) => { fill(w, 10, 27, 29, 27, E.HEAT); fill(w, 10, 26, 29, 26, E.YEST); }, 200,
    (w) => count(w, E.ASH) > 0],
  ['과산화수소 + 녹 → 산소', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 27, 29, 27, E.RUST); fill(w, 10, 18, 29, 26, E.PERX); }, 100,
    (w) => count(w, E.OXYGEN) > 5],
  ['과산화수소만 두면 거의 그대로', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 18, 29, 27, E.PERX); }, 200,
    (w) => count(w, E.PERX) > 180],
  ['생석회에 물을 부으면 뜨거워진다', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.LIME); fill(w, 10, 22, 29, 23, E.WATER); }, 30,
    (w) => maxTemp(w, E.LIME) > 100],
  ['소석회는 이산화탄소를 먹고 돌로 굳는다', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 25, 29, 27, E.LIME, 1); fill(w, 10, 10, 29, 24, E.CO2); }, 300,
    (w) => count(w, E.STONE) > 5],
  ['아이오딘을 달구면 보라색 증기가 된다', (w) => { fill(w, 10, 27, 29, 27, E.HEAT); fill(w, 10, 25, 29, 26, E.IODN); }, 200,
    (w) => count(w, E.IODV) > 0],
  ['아이오딘 증기는 식으면 결정으로 맺힌다', (w) => { box(w, 10, 15, 29, 27); fill(w, 10, 15, 29, 20, E.IODV); }, 200,
    (w) => count(w, E.IODN) > 10],
  ['아이오딘 + 알루미늄 + 물 한 방울 → 불꽃', (w) => { box(w, 10, 20, 29, 27, true); fill(w, 10, 27, 29, 27, E.ALUM); fill(w, 10, 26, 29, 26, E.IODN); fill(w, 10, 25, 29, 25, E.WATER); }, 100,
    (w) => count(w, E.ALUM) < 20],
  ['리튬은 기름 위에도 뜬다', (w) => { box(w, 5, 12, 34, 27, true); fill(w, 5, 18, 34, 27, E.OIL); fill(w, 15, 12, 24, 13, E.LITH); }, 150,
    (w) => count(w, E.LITH) > 0 && meanY(w, E.LITH) < meanY(w, E.OIL)],
  ['리튬은 물에 닿아 수소를 낸다', (w) => { box(w, 5, 12, 34, 27, true); fill(w, 5, 18, 34, 27, E.WATER); fill(w, 15, 15, 24, 16, E.LITH); }, 200,
    (w) => count(w, E.LITH) < 20],
  ['암모니아 + 산 → 흰 가루(염화암모늄)', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 16, 29, 27, E.AMMO); fill(w, 10, 10, 29, 11, E.ACID); }, 100,
    (w) => count(w, E.SALT) > 0],
  ['암모니아는 물에 녹는다', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 24, 29, 27, E.WATER); fill(w, 10, 10, 29, 23, E.AMMO); }, 300,
    (w) => count(w, E.AMMO) < 270],
  ['표백제 + 산 → 염소 기체', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.BLCH); fill(w, 10, 20, 29, 23, E.ACID); }, 60,
    (w) => count(w, E.CL2) > 5],
  ['표백제는 곰팡이를 죽인다', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 27, 29, 27, E.FUNG); fill(w, 10, 22, 29, 26, E.BLCH); }, 100,
    (w) => count(w, E.FUNG) < 15],
  ['액체산소는 끓어 산소가 된다', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.LOX); }, 100,
    (w) => count(w, E.OXYGEN) > 0],
  ['액체산소 + 석탄 + 불꽃 → 폭발', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.LOX); fill(w, 18, 20, 21, 23, E.COAL); put(w, 19, 19, E.FIRE); put(w, 20, 23, E.FIRE); }, 5,
    (w) => count(w, E.LOX) < 70],
  ['니트로글리세린은 불꽃에 터진다', (w) => { box(w, 10, 20, 29, 27, true); fill(w, 10, 25, 29, 27, E.NITG); put(w, 20, 24, E.FIRE); }, 3,
    (w) => count(w, E.NITG) < 50],
  ['니트로글리세린은 가만히 두면 그대로', (w) => { box(w, 10, 20, 29, 27, true); fill(w, 10, 25, 29, 27, E.NITG); }, 200,
    (w) => count(w, E.NITG) === 60],
  ['프로판은 바닥에 가라앉는다', (w) => { fill(w, 0, 28, W - 1, H - 1, E.STONE); fill(w, 15, 5, 24, 9, E.PROP); }, 120,
    (w) => count(w, E.PROP) > 0 && meanY(w, E.PROP) > 20],
  ['바닥에 고인 프로판은 불꽃에 폭발하듯 탄다', (w) => { fill(w, 0, 28, W - 1, H - 1, E.STONE); fill(w, 5, 25, 34, 27, E.PROP); put(w, 4, 27, E.FIRE); }, 40,
    (w) => count(w, E.PROP) < 30],
  ['네온은 전기가 닿으면 빛나고 빛이 관을 따라 번진다', (w) => { circuit(w, E.GLAS); fill(w, 5, 19, 30, 21, E.GLAS); fill(w, 5, 20, 9, 20, E.WIRE); fill(w, 10, 20, 28, 20, E.NEON); }, 40,
    (w) => { let lit = 0; for (let x = 10; x <= 28; x++) if (w.g[20 * W + x] === E.NEON && w.life[20 * W + x] > 0) lit++; return lit >= 10; }],
  ['스펀지는 물을 빨아들인다', (w) => { box(w, 5, 8, 34, 27, true); fill(w, 5, 16, 34, 27, E.WATER); fill(w, 15, 10, 24, 19, E.SPNG); }, 150,
    // 물을 빨아들이고, 처음 물높이(16)보다 위까지 물기가 번진다
    (w) => count(w, E.WATER) < 250 && Math.max(...w.life.filter((_, i) => w.g[i] === E.SPNG && ((i / W) | 0) < 16)) > 0],
  ['흑연은 전기가 통한다(끝의 TNT가 터짐)', (w) => { circuit(w, E.GRPH); put(w, 30, 20, E.TNT); }, 60,
    (w) => count(w, E.TNT) === 0],
  ['텅스텐에 전류가 흐르면 하얗게 달아오른다', (w) => { box(w, 8, 17, 31, 23); fill(w, 8, 17, 31, 23, E.NEON); circuit(w, E.TUNG); fill(w, 1, 19, 7, 22, E.GLAS); fill(w, 2, 20, 4, 21, E.BATT); fill(w, 5, 20, 9, 20, E.WIRE); }, 60,
    (w) => maxTemp(w, E.TUNG) > 1500],
  ['공기 속 달군 텅스텐은 타 버린다', (w) => { fill(w, 10, 20, 29, 20, E.TUNG, 0, 2500); }, 30,
    (w) => count(w, E.TUNG) < 10],
  ['네온 속 달군 텅스텐은 타지 않는다(전구)', (w) => { box(w, 8, 17, 31, 23); fill(w, 8, 17, 31, 23, E.NEON); fill(w, 10, 20, 29, 20, E.TUNG, 0, 2500); }, 30,
    (w) => count(w, E.TUNG) === 20],
  ['은은 962°C에서 녹고 식으면 다시 은', (w) => { fill(w, 15, 27, 24, 29, E.SILV, 0, 1000); }, 1,
    (w) => count(w, E.MOLT) > 0],
  ['텅스텐은 3422°C에서야 녹는다', (w) => { fill(w, 15, 27, 24, 29, E.TUNG, 0, 3000); }, 1,
    (w) => count(w, E.MOLT) === 0],
  ['곰팡이는 젖은 나무를 먹고 흙을 남긴다', (w) => { fill(w, 0, 27, W - 1, H - 1, E.WATER); fill(w, 5, 23, 34, 26, E.WOOD); fill(w, 17, 23, 22, 23, E.FUNG); }, 1500,
    (w) => count(w, E.WOOD) < 110 && count(w, E.SOIL) + count(w, E.MUD) > 0], // 물가의 흙은 진흙이 된다
];

for (const [name, build, ticks, ok] of CASES) {
  test(name, () => {
    const w = mk();
    build(w);
    run(w, ticks);
    assert.ok(ok(w));
  });
}

test('녹은 은·텅스텐은 식으면 제 금속으로 굳는다(텅스텐은 공기에 타지 않게 네온 속에서)', () => {
  const v = mk();
  fill(v, 10, 28, 14, 29, E.MOLT, 5, 900);
  run(v, 40);
  assert.equal(count(v, E.MOLT), 0);
  assert.ok(count(v, E.SILV) > 0);
  const w = mk();
  box(w, 10, 24, 29, 28);
  fill(w, 10, 24, 29, 28, E.NEON);
  fill(w, 15, 27, 19, 28, E.MOLT, 6, 3000);
  run(w, 40);
  assert.equal(count(w, E.MOLT), 0);
  assert.equal(count(w, E.TUNG), 10);
});

test('흑연은 높은 압력과 열을 받으면 다이아몬드가 된다', () => {
  const w = mk();
  fill(w, 15, 15, 24, 20, E.GRPH, 0, 2000);
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.GRPH) w.pressure[i] = 60;
  w.hasPressure = true;
  run(w, 3);
  assert.ok(count(w, E.DIAM) > 0);
});

test('물을 머금은 스펀지는 누르면 물을 짜낸다', () => {
  const w = mk();
  fill(w, 15, 15, 24, 20, E.SPNG, 12);
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.SPNG) w.pressure[i] = 10;
  w.hasPressure = true;
  run(w, 2);
  assert.ok(count(w, E.WATER) > 0);
});

test('새 원소는 모두 옆 메뉴 탭에 있다', () => {
  const inTabs = new Set(E.PALETTE_GROUPS.flatMap(([, ids]) => ids));
  const missing = E.ELEMENTS.filter((e) => e.eid !== E.EMPTY && !inTabs.has(e.eid)).map((e) => e.name);
  assert.deepEqual(missing, []);
});
