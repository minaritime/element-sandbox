// 12/27 다섯째로 더한 원소 30종의 반응.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { World } from '../js/world.js';
import { step } from '../js/step.js';
import * as E from '../js/elements.js';

const W = 60, H = 45;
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
const floor = (w) => fill(w, 0, H - 1, W - 1, H - 1, E.STONE);
/** 유리 상자(안쪽 x0..x1, y0..y1). open이면 위가 열려 있다. */
const box = (w, x0, y0, x1, y1, open = true, v = E.GLAS) => {
  fill(w, x0 - 1, y0 - 1, x1 + 1, y1 + 1, v);
  fill(w, x0, open ? 0 : y0, x1, y1, E.EMPTY);
};
const count = (w, v) => w.g.reduce((s, c) => s + (c === v ? 1 : 0), 0);
const countIf = (w, pred) => w.g.reduce((s, c, i) => s + (pred(c, i) ? 1 : 0), 0);
const maxOver = (w, n, f) => { let m = -Infinity; for (let k = 0; k < n; k++) { step(w); m = Math.max(m, f(w)); } return m; };
const run = (w, n) => maxOver(w, n, () => 0);
const rowOf = (i) => (i / W) | 0;

test('질산칼륨은 숯·황과 맞닿으면 흑색화약이 된다', () => {
  const w = mk(); floor(w);
  fill(w, 10, 40, 12, 43, E.KNO3); fill(w, 13, 40, 13, 43, E.COAL); fill(w, 9, 40, 9, 43, E.SULF);
  run(w, 300);
  assert.ok(count(w, E.GUNP) > 2);
});

test('질산칼륨은 불 속에서 산소를 내며 불길을 키운다', () => {
  const w = mk(); floor(w);
  fill(w, 20, 38, 30, 43, E.KNO3);
  run(w, 30);
  fill(w, 20, 36, 30, 37, E.FIRE);
  const o2 = maxOver(w, 200, (ww) => count(ww, E.OXYGEN));
  assert.ok(o2 > 0);
  assert.ok(count(w, E.KNO3) < 66);
});

test('염화칼슘은 얼음을 녹이고 물에 녹으며 뜨거워진다', () => {
  const w = mk(); floor(w);
  fill(w, 10, 36, 20, 43, E.ICE, 0, -10);
  fill(w, 10, 34, 20, 35, E.CACL);
  run(w, 200);
  assert.ok(count(w, E.WATER) > 5);
  const v = mk(); floor(v);
  box(v, 30, 30, 40, 43);
  fill(v, 30, 36, 40, 43, E.WATER);
  fill(v, 33, 33, 37, 35, E.CACL);
  assert.ok(maxOver(v, 300, (ww) => Math.max(...ww.temp.filter((t, i) => ww.g[i] === E.WATER))) > 40);
});

test('과망간산칼륨 조금이 물을 넓게 보라색으로 물들인다', () => {
  const w = mk(); floor(w);
  box(w, 5, 20, 50, 43);
  fill(w, 5, 25, 50, 43, E.WATER);
  fill(w, 27, 24, 28, 24, E.KMNO);
  run(w, 900);
  assert.ok(count(w, E.KMNS) > 12, `보라 ${count(w, E.KMNS)}`);
});

test('과망간산칼륨과 글리세린은 잠시 조용하다가 저절로 불붙는다', () => {
  const w = mk(); floor(w);
  fill(w, 20, 40, 30, 43, E.GLYC);
  fill(w, 24, 38, 26, 39, E.KMNO);
  const early = maxOver(w, 60, (ww) => count(ww, E.FIRE));
  assert.equal(early, 0);
  assert.ok(maxOver(w, 1500, (ww) => count(ww, E.FIRE)) > 0);
});

test('활성탄은 염소를 빨아들인다', () => {
  const make = (withCarbon) => {
    const w = mk(); floor(w);
    box(w, 10, 20, 30, 40, false);
    fill(w, 10, 30, 30, 34, E.CL2);
    if (withCarbon) fill(w, 10, 38, 30, 40, E.ACTC);
    run(w, 400);
    return count(w, E.CL2);
  };
  assert.ok(make(true) < make(false) * 0.6);
});

test('아세톤은 스티로폼을 녹이고 상온에서도 증발한다', () => {
  const w = mk(); floor(w);
  box(w, 10, 30, 30, 43);
  fill(w, 10, 38, 30, 43, E.ACTN);
  fill(w, 15, 33, 25, 37, E.STYR);
  const styro = count(w, E.STYR);
  const vapor = maxOver(w, 400, (ww) => count(ww, E.ACVP));
  assert.ok(count(w, E.STYR) < styro * 0.5);
  assert.ok(vapor > 0);
});

test('꿀은 물보다 훨씬 느리게 퍼진다', () => {
  const spread = (v) => {
    const w = mk(); floor(w);
    fill(w, 28, 20, 32, 43, v);
    run(w, 60);
    let lo = W, hi = 0;
    for (let i = 0; i < w.g.length; i++) if (w.g[i] === v) { lo = Math.min(lo, i % W); hi = Math.max(hi, i % W); }
    return hi - lo;
  };
  assert.ok(spread(E.HONY) < spread(E.WATER) / 2);
});

test('스티로폼·코르크는 물속에서 떠올라 수면에 뜬다', () => {
  for (const v of [E.STYR, E.CORK]) {
    const w = mk(); floor(w);
    box(w, 10, 20, 40, 43);
    fill(w, 10, 25, 40, 43, E.WATER);
    fill(w, 20, 38, 24, 40, v);
    run(w, 200);
    let top = H;
    for (let i = 0; i < w.g.length; i++) if (w.g[i] === v) top = Math.min(top, rowOf(i));
    assert.ok(top <= 25, `${v}: 맨 위 ${top}`);
    assert.ok(top >= 22, `${v}: 수면 위로 튀어 오름 ${top}`);
  }
});

test('전기 불꽃은 산소를 오존으로 만들고, 오존은 데우면 산소로 돌아간다', () => {
  const w = mk();
  box(w, 10, 10, 30, 30, false);
  fill(w, 10, 10, 30, 30, E.OXYGEN);
  fill(w, 18, 18, 22, 22, E.SPRK);
  assert.ok(maxOver(w, 5, (ww) => count(ww, E.O3)) > 0);
  const v = mk();
  box(v, 10, 10, 30, 30, false);
  fill(v, 10, 10, 30, 30, E.O3, 0, 200);
  fill(v, 9, 9, 31, 31, E.HEAT);
  fill(v, 10, 10, 30, 30, E.O3, 0, 200);
  run(v, 120);
  assert.ok(count(v, E.O3) < 100);
});

test('이산화질소는 물에 녹아 산이 된다', () => {
  const w = mk(); floor(w);
  box(w, 10, 20, 30, 43, false);
  fill(w, 10, 38, 30, 43, E.WATER);
  fill(w, 10, 20, 30, 30, E.NO2);
  run(w, 400);
  assert.ok(count(w, E.ACID) > 5);
});

test('플루오린은 유리를 삭이지만 니켈 통은 버틴다', () => {
  const glass = mk(); box(glass, 10, 10, 20, 20, false, E.GLAS);
  fill(glass, 10, 10, 20, 20, E.F2);
  const g0 = count(glass, E.GLAS);
  run(glass, 200);
  assert.ok(count(glass, E.GLAS) < g0 - 5);
  const nickel = mk(); box(nickel, 10, 10, 20, 20, false, E.NICK);
  fill(nickel, 10, 10, 20, 20, E.F2);
  const n0 = count(nickel, E.NICK);
  run(nickel, 200);
  assert.equal(count(nickel, E.NICK), n0);
  assert.ok(count(nickel, E.F2) > 50);
});

test('플루오린은 크세논과 화합물을 만들고, 그것은 물에 닿으면 크세논을 내놓는다', () => {
  const w = mk(); box(w, 10, 10, 30, 30, false, E.NICK);
  fill(w, 10, 10, 30, 20, E.F2); fill(w, 10, 21, 30, 30, E.XE);
  assert.ok(maxOver(w, 400, (ww) => count(ww, E.XEFL)) > 0);
  const v = mk(); floor(v);
  fill(v, 10, 40, 20, 43, E.WATER); fill(v, 14, 38, 16, 39, E.XEFL);
  assert.ok(maxOver(v, 300, (ww) => count(ww, E.XE)) > 0);
});

test('플루오린 속 나무는 불씨 없이 불붙는다', () => {
  const w = mk(); box(w, 10, 10, 30, 30, false, E.NICK);
  fill(w, 10, 10, 30, 30, E.F2); fill(w, 18, 18, 22, 22, E.WOOD);
  assert.ok(maxOver(w, 30, (ww) => count(ww, E.FIRE)) > 0);
});

test('아산화질소는 불을 산소보다 세게 키운다', () => {
  const burn = (gas) => {
    const w = mk(); box(w, 10, 10, 30, 30, false, E.STONE);
    fill(w, 10, 10, 30, 30, gas);
    fill(w, 10, 28, 30, 30, E.WOOD);
    put(w, 20, 27, E.FIRE);
    run(w, 200);
    return count(w, E.WOOD);
  };
  assert.ok(burn(E.N2O) < burn(E.NITR));
});

test('크세논은 전기에 푸르게 빛나고 불을 끈다', () => {
  const w = mk();
  fill(w, 10, 10, 20, 12, E.XE);
  put(w, 9, 11, E.SPRK);
  assert.ok(maxOver(w, 10, (ww) => countIf(ww, (c, i) => c === E.XE && ww.life[i] > 0)) > 0);
});

test('니켈은 자석에 닿으면 철가루를 끌고, 358°C를 넘으면 놓는다', () => {
  const held = (t) => {
    const w = mk(); floor(w);
    fill(w, 25, 5, 35, 6, E.MAGT);
    fill(w, 29, 7, 31, 20, E.NICK, 0, t);
    fill(w, 24, 22, 36, 24, E.FEPW);
    for (let k = 0; k < 300; k++) { step(w); for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.NICK) w.temp[i] = t; }
    return countIf(w, (c, i) => c === E.FEPW && rowOf(i) < 22);
  };
  assert.ok(held(22) > 5, `차가운 니켈 ${held(22)}`);
  assert.equal(held(400), 0);
});

test('주석은 232°C에 녹고, 녹은 비스무트는 굳으며 무지갯빛 결정이 된다', () => {
  const w = mk(); floor(w);
  fill(w, 10, 40, 14, 43, E.TIN, 0, 260);
  step(w);
  assert.ok(count(w, E.MOLT) > 0);
  const v = mk(); floor(v);
  fill(v, 10, 40, 14, 43, E.MOLT, 13, 300);
  run(v, 600);
  assert.ok(countIf(v, (c, i) => c === E.BISM && v.life[i] === E.BISM_CRYSTAL) > 5);
});

test('백금은 수소를 불씨 없이 태우며 달아오른다', () => {
  const w = mk(); floor(w);
  fill(w, 20, 40, 30, 43, E.PLAT);
  fill(w, 20, 34, 30, 39, E.HYDR);
  const steam = maxOver(w, 100, (ww) => count(ww, E.STEAM));
  assert.ok(steam > 0);
});

test('면화약은 산소 없는 곳에서도 순식간에 다 타고 재를 남기지 않는다', () => {
  const w = mk(); box(w, 10, 10, 30, 30, false, E.STONE);
  fill(w, 10, 10, 30, 30, E.CO2);
  fill(w, 12, 20, 28, 28, E.NCEL);
  put(w, 11, 24, E.HEAT);                   // 달군 쇠붙이(작은 불꽃은 이산화탄소 속에서 바로 꺼진다)
  run(w, 150);                              // 약 90틱에 170°C를 넘으면 열 틱 남짓에 다 탄다
  assert.equal(count(w, E.NCEL), 0);
  assert.equal(count(w, E.ASH), 0);
});

test('석영은 1713°C에 석영 유리가 되고 세라믹은 1800°C도 버틴다', () => {
  const w = mk();
  fill(w, 10, 10, 12, 12, E.QRTZ, 0, 1750);
  fill(w, 20, 10, 22, 12, E.CERA, 0, 1800);
  for (let k = 0; k < 60; k++) {
    step(w);
    for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.CERA) w.temp[i] = 1800;
    for (let i = 0; i < w.g.length; i++) if ((w.g[i] === E.QRTZ || w.g[i] === E.GLAS) && i % W < 15) w.temp[i] = 1750;
  }
  assert.ok(countIf(w, (c, i) => c === E.GLAS && w.life[i] === 1) > 0);
  assert.equal(count(w, E.CERA), 9);
});

test('물고기는 물속을 헤엄치고 물 밖에서는 죽는다', () => {
  const w = mk(); floor(w);
  box(w, 5, 20, 50, 43);
  fill(w, 5, 25, 50, 43, E.WATER);
  put(w, 10, 35, E.FISH);
  run(w, 300);
  const at = w.g.indexOf(E.FISH);
  assert.ok(at >= 0 && at !== 35 * W + 10);
  const v = mk(); floor(v);
  put(v, 30, 30, E.FISH);
  run(v, 2500);
  assert.equal(count(v, E.FISH), 0);
});

test('대나무는 젖은 흙에서 위로 곧게 자라고 마른 모래에서는 안 자란다', () => {
  const grow = (ground) => {
    const w = mk(); floor(w);
    fill(w, 10, 38, 40, 43, ground);
    if (ground === E.SOIL) fill(w, 30, 40, 34, 43, E.WATER);
    put(w, 28, 37, E.BAMB);
    run(w, 600);
    return count(w, E.BAMB);
  };
  assert.ok(grow(E.SOIL) > 20);
  assert.equal(grow(E.SAND), 1);
});

test('버섯은 젖은 나무 위에 갓을 펼친다', () => {
  const w = mk(); floor(w);
  fill(w, 10, 36, 40, 43, E.WOOD);
  fill(w, 19, 39, 23, 43, E.WATER);          // 물을 머금은 나무
  fill(w, 20, 36, 22, 36, E.MUSH);
  run(w, 3000);
  assert.ok(countIf(w, (c, i) => c === E.MUSH && w.life[i] === 1) > 0);
});

test('레이저는 유리 너머 나무에 불을 붙인다', () => {
  const w = mk();
  fill(w, 5, 20, 6, 22, E.LASR);
  fill(w, 20, 18, 21, 24, E.GLAS);
  fill(w, 40, 18, 42, 24, E.WOOD);
  assert.ok(maxOver(w, 60, (ww) => count(ww, E.FIRE)) > 0);
  assert.ok(w.laserBeams.length >= 3);
});

test('펌프는 아래 물을 기둥 꼭대기 위 물탱크로 퍼 올린다', () => {
  const w = mk(); floor(w);
  box(w, 5, 30, 50, 43);
  fill(w, 5, 34, 50, 43, E.WATER);
  box(w, 13, 5, 27, 14);                    // 위쪽 물탱크(바닥 15행)
  fill(w, 20, 15, 20, 33, E.PUMP);          // 탱크 바닥을 뚫고 올라온 펌프 기둥
  run(w, 300);
  assert.ok(countIf(w, (c, i) => c === E.WATER && rowOf(i) < 15) > 30);
});
