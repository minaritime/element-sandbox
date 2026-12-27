// 12/27 넷째로 더한 원소 32종의 반응.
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
const box = (w, x0, y0, x1, y1, open = true) => {
  fill(w, x0 - 1, y0 - 1, x1 + 1, y1 + 1, E.GLAS);
  fill(w, x0, open ? 0 : y0, x1, y1, E.EMPTY);
};
const count = (w, v) => w.g.reduce((s, c) => s + (c === v ? 1 : 0), 0);
const countIf = (w, pred) => w.g.reduce((s, c, i) => s + (pred(c, i) ? 1 : 0), 0);
const row = (i) => (i / W) | 0;
/** n틱 돌리며 f(w)의 가장 큰 값. */
const maxOver = (w, n, f) => { let m = -Infinity; for (let k = 0; k < n; k++) { step(w); m = Math.max(m, f(w)); } return m; };
const run = (w, n) => maxOver(w, n, () => 0);
const maxPressure = (w) => Math.max(...w.pressure);
/** 가루 무더기가 가라앉은 뒤 x0..x1 맨 위 칸에 불을 놓는다. */
const igniteTop = (w, x0, x1) => {
  run(w, 40);
  for (let x = x0; x <= x1; x++) {
    let y = 0;
    while (y < H && w.g[y * W + x] === E.EMPTY) y++;
    if (y > 0) put(w, x, y - 1, E.FIRE);
  }
};

// [이름, 장면, 판정]
const CASES = [
  ['탄화칼슘은 물에 닿아 아세틸렌을 낸다', (w) => {
    box(w, 10, 20, 49, 43); fill(w, 10, 35, 49, 43, E.WATER); fill(w, 25, 20, 34, 24, E.CAC2); run(w, 200);
    return count(w, E.ACET) > 5;
  }],
  ['황산구리는 물에 녹아 파란 용액이 된다', (w) => {
    box(w, 10, 20, 49, 43); fill(w, 10, 30, 49, 43, E.WATER); fill(w, 28, 26, 31, 29, E.CUSO); run(w, 300);
    return count(w, E.CUSL) > 10;
  }],
  ['황산구리 용액 속 쇠에는 구리가 입혀진다', (w) => {
    box(w, 10, 30, 49, 43); fill(w, 10, 30, 49, 43, E.CUSL); fill(w, 28, 36, 31, 43, E.METL); run(w, 300);
    return count(w, E.WIRE) > 3 && count(w, E.METL) > 0;
  }],
  ['데운 황산구리는 하얘지고 물이 닿으면 다시 파래진다', (w) => {
    floor(w); fill(w, 20, 43, 39, 43, E.HEAT); fill(w, 20, 40, 39, 42, E.CUSO); run(w, 300);
    const white = () => countIf(w, (c, i) => c === E.CUSO && w.life[i] === 1);
    const hot = white();
    fill(w, 20, 43, 39, 43, E.STONE, 0, 22);
    w.g.forEach((c, i) => { if (c === E.CUSO) w.temp[i] = 22; });
    fill(w, 20, 35, 39, 36, E.WATER); run(w, 200);
    return hot > 10 && white() < hot;
  }],
  ['흩날린 밀가루는 불꽃에 터지고 쌓인 밀가루는 터지지 않는다', (w) => {
    for (let y = 10; y < 30; y += 2) for (let x = 10; x < 50; x += 2) put(w, x + (y % 4 ? 1 : 0), y, E.FLOR);
    fill(w, 29, 30, 31, 31, E.FIRE);
    const cloud = maxOver(w, 30, maxPressure);
    const pile = mk(); floor(pile); fill(pile, 20, 36, 39, 43, E.FLOR); put(pile, 30, 35, E.FIRE);
    return cloud > 50 && maxOver(pile, 60, maxPressure) < 20;
  }],
  ['아연과 황을 섞어 불을 대면 다 타 버린다', (w) => {
    floor(w); for (let y = 38; y < 44; y++) for (let x = 20; x < 40; x++) put(w, x, y, (x + y) % 2 ? E.ZINC : E.SULF);
    igniteTop(w, 22, 37); run(w, 120);
    return count(w, E.ZINC) < 20;
  }],
  ['자석은 철가루를 끌어 올린다', (w) => {
    floor(w); fill(w, 28, 26, 31, 29, E.MAGT); fill(w, 15, 40, 45, 43, E.FEPW); run(w, 300);
    return countIf(w, (c, i) => c === E.FEPW && row(i) < 32) > 5;
  }],
  ['질산암모늄이 녹으면 물이 차가워진다', (w) => {
    box(w, 20, 25, 39, 43); fill(w, 20, 32, 39, 43, E.WATER); fill(w, 25, 28, 34, 31, E.AMNT);
    return maxOver(w, 200, (w) => -Math.min(...w.temp.filter((t, i) => w.g[i] === E.WATER))) > -10;
  }],
  ['질산암모늄은 불로는 안 터지고 TNT 폭발에 터진다', (w) => {
    floor(w); fill(w, 25, 40, 34, 43, E.AMNT); fill(w, 20, 39, 39, 39, E.FIRE, 200, 800);
    const fire = maxOver(w, 200, maxPressure);
    const tnt = mk(); floor(tnt); fill(tnt, 20, 36, 39, 43, E.AMNT); put(tnt, 30, 35, E.TNT); put(tnt, 30, 34, E.FIRE); run(tnt, 10);
    return fire < 20 && count(w, E.AMNT) > 20 && count(tnt, E.AMNT) === 0;
  }],
  ['불꽃놀이 가루는 불티로 터져 퍼진다', (w) => {
    floor(w); fill(w, 28, 40, 31, 43, E.FWRK); igniteTop(w, 27, 32);
    return maxOver(w, 40, (w) => count(w, E.EMBR)) > 20;
  }],
  ['세슘은 아르곤 속에서는 그대로이고 물에 닿으면 터진다', (w) => {
    box(w, 20, 30, 39, 43, false); fill(w, 20, 30, 39, 43, E.ARGN); fill(w, 28, 41, 31, 43, E.CESM); run(w, 300);
    const wet = mk(); box(wet, 10, 25, 49, 43); fill(wet, 10, 35, 49, 43, E.WATER); fill(wet, 29, 25, 30, 26, E.CESM);
    return count(w, E.FIRE) === 0 && count(w, E.CESM) === 12 && maxOver(wet, 80, maxPressure) > 40;
  }],
  ['식초와 베이킹소다는 이산화탄소 거품을 낸다', (w) => {
    box(w, 15, 15, 44, 43); fill(w, 15, 38, 44, 43, E.SODA); fill(w, 15, 30, 44, 37, E.VNGR); run(w, 200);
    return count(w, E.CO2) > 30;
  }],
  ['휘발유는 상온에서 증발한다', (w) => {
    floor(w); fill(w, 5, 42, 20, 43, E.GASO); run(w, 300);
    return count(w, E.GSVP) > 3;
  }],
  ['브로민은 붉은 증기를 내고 알루미늄을 태운다', (w) => {
    box(w, 20, 20, 39, 43); fill(w, 20, 38, 39, 43, E.BROM); run(w, 300);
    const al = mk(); box(al, 20, 20, 39, 43); fill(al, 20, 40, 39, 43, E.BROM); fill(al, 28, 36, 31, 39, E.ALUM); run(al, 600);
    return count(w, E.BRVP) > 3 && count(al, E.ALUM) < 16;
  }],
  ['산소와 섞인 아세틸렌은 공기 중보다 뜨거운 불꽃으로 탄다', (w) => {
    for (let y = 23; y < 44; y++) for (let x = 27; x < 33; x++) put(w, x, y, (x + y) % 2 ? E.ACET : E.OXYGEN);
    put(w, 30, 44, E.FIRE);
    return maxOver(w, 30, (w) => Math.max(...w.temp.filter((t, i) => w.g[i] === E.FIRE))) > 2500;
  }],
  ['공기 없이 꺼지는 불은 일산화탄소를 남긴다', (w) => {
    box(w, 10, 30, 49, 43, false); fill(w, 10, 34, 49, 43, E.WOOD);
    for (let x = 12; x < 48; x += 2) put(w, x, 39, E.FIRE);
    run(w, 200);
    return count(w, E.CO) > 0;
  }],
  ['일산화탄소는 달군 녹을 쇠로 되돌린다', (w) => {
    box(w, 20, 30, 39, 43, false); fill(w, 20, 40, 39, 43, E.RUST, 0, 700); fill(w, 20, 30, 39, 39, E.CO); run(w, 100);
    return count(w, E.METL) > 5;
  }],
  ['황화수소와 이산화황이 만나면 황이 생긴다', (w) => {
    box(w, 20, 30, 39, 43, false);
    for (let y = 30; y < 44; y++) for (let x = 20; x < 40; x++) put(w, x, y, (x + y) % 2 ? E.H2S : E.SO2);
    run(w, 200);
    return count(w, E.SULF) > 50;
  }],
  ['아르곤은 불을 끄고 전기가 닿으면 보랏빛으로 빛난다', (w) => {
    box(w, 20, 30, 39, 43, false); fill(w, 20, 40, 39, 43, E.WOOD); fill(w, 20, 39, 39, 39, E.FIRE, 100, 800); fill(w, 20, 30, 39, 38, E.ARGN); run(w, 100);
    const lit = mk(); box(lit, 20, 30, 39, 32, false); fill(lit, 20, 30, 39, 32, E.ARGN); put(lit, 19, 31, E.WIRE); put(lit, 18, 31, E.BATT);
    return count(w, E.FIRE) === 0 && maxOver(lit, 30, (w) => countIf(w, (c, i) => c === E.ARGN && w.life[i] > 0)) > 10;
  }],
  ['라돈은 붕괴해 헬륨이 된다', (w) => {
    box(w, 20, 30, 39, 43, false); fill(w, 20, 30, 39, 43, E.RADN); run(w, 600);
    return count(w, E.HELI) > 30;
  }],
  ['달군 석회암은 생석회와 이산화탄소가 된다', (w) => {
    floor(w); fill(w, 20, 43, 39, 43, E.HEAT); fill(w, 20, 40, 39, 42, E.LMST, 0, 900); run(w, 200);
    return count(w, E.LIME) > 5;
  }],
  ['물에 갑자기 식은 용암은 일부 흑요석이 된다', (w) => {
    box(w, 10, 20, 49, 43); fill(w, 10, 36, 49, 43, E.WATER); fill(w, 25, 22, 34, 28, E.LAVA); run(w, 200);
    return count(w, E.OBSD) > 3;
  }],
  ['플라스틱은 데우면 녹아 흐른다', (w) => {
    floor(w); fill(w, 20, 43, 39, 43, E.HEAT); fill(w, 25, 36, 34, 42, E.PLAS); run(w, 300);
    return count(w, E.MPLS) > 20;
  }],
  ['액체 갈륨은 알루미늄을 녹여 먹는다', (w) => {
    box(w, 20, 30, 39, 43); fill(w, 20, 42, 39, 43, E.ALUM); fill(w, 25, 38, 34, 41, E.LGAL); run(w, 400);
    return count(w, E.ALUM) < 38;
  }],
  ['티타늄은 산에 녹지 않는다', (w) => {
    box(w, 20, 30, 39, 43); fill(w, 20, 42, 39, 43, E.TITN); fill(w, 20, 36, 39, 41, E.ACID); run(w, 200);
    return count(w, E.TITN) === 40 && count(w, E.HYDR) === 0;
  }],
  ['해조류는 물속에서 자라며 산소 거품을 낸다', (w) => {
    box(w, 20, 10, 39, 43); fill(w, 20, 12, 39, 43, E.WATER); fill(w, 25, 43, 34, 43, E.ALGA);
    const o2 = maxOver(w, 1200, (w) => count(w, E.OXYGEN));
    return o2 > 10 && count(w, E.ALGA) > 15;
  }],
  ['덩굴은 벽을 타고 위로 오른다', (w) => {
    floor(w); fill(w, 30, 5, 31, 43, E.BRCK); put(w, 29, 43, E.IVY); run(w, 1200);
    return countIf(w, (c, i) => c === E.IVY && row(i) < 30) > 0;
  }],
  ['산소-아세틸렌 불꽃은 세운 쇠판을 잘라 내고 아세틸렌만으로는 못 자른다', (w) => {
    const torch = (w, oxy) => {
      floor(w); fill(w, 34, 10, 36, 43, E.METL);
      for (let y = 20; y < 35; y++) put(w, 30, y, E.CLNE, oxy && y % 2 ? E.OXYGEN : E.ACET);
      fill(w, 31, 20, 33, 34, E.FIRE);
      run(w, 600);
      return countIf(w, (c, i) => c === E.METL && row(i) >= 20 && row(i) < 35);
    };
    const air = mk();
    return torch(w, true) < 15 && torch(air, false) > 30; // 공기 불꽃 쪽은 달군 쇠가 수증기에 조금 녹슬 뿐
  }],
  ['액체는 바닥에 깔린 무거운 기체를 밀어내고 평평하게 퍼진다', (w) => {
    floor(w); fill(w, 10, 38, 49, 43, E.BRVP, null, 20); fill(w, 28, 20, 31, 37, E.WATER);
    run(w, 300);
    return countIf(w, (c, i) => c === E.WATER && row(i) < 40) < 10;
  }],
  ['선풍기는 모래를 띄워 올린다', (w) => {
    floor(w); fill(w, 20, 43, 39, 43, E.FAN); fill(w, 25, 38, 34, 42, E.SAND); run(w, 120);
    return countIf(w, (c, i) => c === E.SAND && row(i) < 35) > 5;
  }],
];

for (const [name, check] of CASES) {
  test(name, () => assert.ok(check(mk())));
}

test('새 원소도 모두 옆 메뉴 탭에 있고 이름이 겹치지 않는다', () => {
  const inTabs = new Set(E.PALETTE_GROUPS.flatMap(([, ids]) => ids));
  const missing = E.ELEMENTS.filter((e) => e.eid !== E.EMPTY && !inTabs.has(e.eid)).map((e) => e.name);
  assert.deepEqual(missing, []);
  const names = E.ELEMENTS.map((e) => e.name);
  assert.equal(new Set(names).size, names.length);
});
