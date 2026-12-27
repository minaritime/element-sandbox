// 12/26 넷째: 모든 원소 쌍을 점검하며 고친 것과 더한 실제 반응.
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
const box = (w, x0, y0, x1, y1, open = false) => {
  fill(w, x0 - 1, y0 - 1, x1 + 1, y1 + 1, E.GLAS);
  fill(w, x0, open ? y0 - 1 : y0, x1, y1, E.EMPTY);
};
const maxPressureOver = (w, n) => {
  let m = 0;
  for (let k = 0; k < n; k++) { step(w); for (const p of w.pressure) if (p > m) m = p; }
  return m;
};

// [이름, 장면, 틱, 판정]
const CASES = [
  // ── 고친 것 ──
  ['가만히 있는 산도 쇠를 녹이며 수소를 낸다', (w) => { box(w, 2, 2, 37, 27); fill(w, 2, 14, 19, 27, E.ACID); fill(w, 20, 14, 37, 27, E.METL); }, 150,
    (w) => count(w, E.HYDR) > 5],
  ['산은 석탄·황·TNT·구리선을 녹이지 않는다', (w) => { box(w, 2, 10, 37, 27, true); fill(w, 2, 26, 37, 27, E.ACID); fill(w, 2, 25, 9, 25, E.COAL); fill(w, 10, 25, 18, 25, E.SULF); fill(w, 19, 25, 27, 25, E.TNT); fill(w, 28, 25, 37, 25, E.WIRE); fill(w, 2, 20, 37, 24, E.ACID); }, 150,
    (w) => count(w, E.COAL) === 8 && count(w, E.SULF) === 9 && count(w, E.TNT) === 9 && count(w, E.WIRE) === 10 && count(w, E.HYDR) === 0],
  ['산에 젖은 화약은 불에 안 터진다', (w) => { fill(w, 0, 26, W - 1, H - 1, E.ACID); fill(w, 15, 22, 16, 25, E.GLAS); fill(w, 19, 22, 20, 25, E.GLAS); put(w, 17, 25, E.GUNP); put(w, 18, 25, E.ACID); put(w, 17, 24, E.FIRE); }, 1,
    (w) => count(w, E.GUNP) === 1],
  ['과산화수소는 그냥 두면 오래 간다', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 18, 29, 27, E.PERX); }, 600,
    (w) => count(w, E.PERX) > 190],
  ['마른 곳의 곰팡이는 그대로 쉰다', (w) => { fill(w, 0, 27, W - 1, H - 1, E.STONE); fill(w, 10, 26, 29, 26, E.FUNG); }, 600,
    (w) => count(w, E.FUNG) === 20],
  ['수소는 연기 없이 탄다', (w) => { fill(w, 10, 10, 29, 20, E.HYDR); put(w, 9, 15, E.SPRK); }, 80,
    (w) => count(w, E.HYDR) < 50 && count(w, E.SMOKE) === 0],
  ['산은 110°C 넘으면 끓어 날아간다', (w) => { box(w, 10, 20, 29, 27, true); fill(w, 10, 28, 29, 28, E.HEAT); fill(w, 10, 24, 29, 27, E.ACID); }, 300,
    (w) => count(w, E.ACID) < 70],
  // ── 더한 반응 ──
  ['달군 녹 + 수소 → 쇠와 수증기', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 25, 29, 27, E.RUST, 0, 900); fill(w, 10, 10, 29, 24, E.HYDR, 0, 300); }, 20,
    (w) => count(w, E.METL) > 0],
  ['녹 + 숯을 1000°C 넘게 달구면 쇳물(제련)', (w) => { box(w, 10, 20, 29, 27); for (let x = 10; x <= 29; x++) for (let y = 24; y <= 27; y++) put(w, x, y, (x + y) % 2 ? E.RUST : E.COAL, 0, 1300); fill(w, 10, 20, 29, 23, E.CO2); }, 10,
    (w) => count(w, E.MOLT) > 0],
  ['달군 마그네슘 + 녹 → 쇳물(테르밋)', (w) => { for (let x = 10; x <= 29; x++) put(w, x, 27, x % 2 ? E.RUST : E.MAGN, 0, 1000); fill(w, 0, 28, W - 1, H - 1, E.STONE); }, 5,
    (w) => count(w, E.MOLT) > 0],
  ['달군 쇠에 수증기 → 녹과 수소', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 24, 29, 27, E.METL, 0, 1000); fill(w, 10, 10, 29, 23, E.STEAM, 200, 300); }, 30,
    (w) => count(w, E.HYDR) > 0 && count(w, E.RUST) > 0],
  ['벌겋게 달군 숯에 수증기 → 수소(수성 가스)', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 24, 29, 27, E.COAL, 0, 1100); fill(w, 10, 10, 29, 23, E.STEAM, 200, 300); }, 20,
    (w) => count(w, E.HYDR) > 0],
  ['마그네슘은 이산화탄소 속에서도 타며 검은 탄소를 남긴다', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 10, 29, 27, E.CO2); fill(w, 12, 25, 27, 27, E.MAGN); put(w, 19, 24, E.FIRE, 70, 3000); }, 120,
    (w) => count(w, E.COAL) > 0, 'any'],
  ['과산화수소 + 표백제 → 산소가 거세게', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 24, 29, 27, E.BLCH); fill(w, 10, 20, 29, 23, E.PERX); }, 30,
    (w) => count(w, E.OXYGEN) > 10],
  ['중성자 + 리튬 → 헬륨과 삼중수소', (w) => { fill(w, 10, 20, 29, 27, E.LITH); fill(w, 10, 12, 29, 13, E.NEUT); }, 20,
    (w) => count(w, E.HELI) > 0],
  ['중성자 + 금 → 수은', (w) => { fill(w, 10, 20, 29, 27, E.GOLD); fill(w, 10, 12, 29, 13, E.NEUT); }, 40,
    (w) => count(w, E.HG) > 0, 'any'],
  ['베이킹소다를 섞은 모래는 850°C에서도 유리가 된다', (w) => { for (let x = 10; x <= 29; x++) for (let y = 24; y <= 27; y++) put(w, x, y, (x + y) % 2 ? E.SAND : E.SODA, 0, 850); fill(w, 0, 28, W - 1, H - 1, E.STONE); }, 5,
    (w) => count(w, E.GLAS) > 0],
  ['아이오딘 + 나트륨 → 불꽃과 소금', (w) => { fill(w, 0, 28, W - 1, H - 1, E.STONE); fill(w, 10, 27, 29, 27, E.NA); fill(w, 10, 26, 29, 26, E.IODN); }, 20,
    (w) => count(w, E.SALT) > 0],
  ['아이오딘 + 인 → 저절로 불', (w) => { fill(w, 0, 28, W - 1, H - 1, E.GLAS); fill(w, 10, 27, 29, 27, E.PHOS); fill(w, 10, 26, 29, 26, E.IODN); fill(w, 9, 20, 30, 25, E.NITR); }, 5,
    (w) => count(w, E.PHOS) < 20],
  ['아이오딘이 닿은 종이는 검푸르게 물든다', (w) => { fill(w, 10, 27, 29, 27, E.PAPR); fill(w, 10, 26, 29, 26, E.IODN); }, 60,
    (w) => w.life.some((l, i) => w.g[i] === E.PAPR && l === E.IODINE_STAIN)],
  ['암모니아 + 염소 → 흰 가루와 질소', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 19, 29, 27, E.CL2); fill(w, 10, 10, 29, 18, E.AMMO); }, 60,
    (w) => count(w, E.SALT) > 0],
  ['암모니아는 651°C 넘으면 공기 속에서 탄다', (w) => { fill(w, 10, 10, 29, 15, E.AMMO, 0, 800); }, 5,
    (w) => count(w, E.AMMO) < 100],
  ['리튬 + 염소 → 소금', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 26, 29, 27, E.LITH); fill(w, 10, 10, 29, 25, E.CL2); }, 60,
    (w) => count(w, E.SALT) > 0],
  ['달군 구리선은 염소 속에서 탄다', (w) => { box(w, 10, 10, 29, 27); fill(w, 10, 10, 29, 27, E.CL2); fill(w, 12, 20, 27, 20, E.WIRE, 0, 500); }, 20,
    (w) => count(w, E.WIRE) < 16],
  ['소금은 이끼를 죽인다', (w) => { fill(w, 0, 28, W - 1, H - 1, E.STONE); fill(w, 10, 27, 29, 27, E.MOSS); fill(w, 10, 26, 29, 26, E.SALT); }, 200,
    (w) => count(w, E.MOSS) < 20],
  ['표백제는 쇠를 녹슬게 한다', (w) => { box(w, 10, 15, 29, 27, true); fill(w, 10, 27, 29, 27, E.METL); fill(w, 10, 22, 29, 26, E.BLCH); }, 300,
    (w) => count(w, E.RUST) > 0],
  ['헬륨도 전기가 닿으면 빛난다', (w) => { fill(w, 5, 19, 30, 21, E.GLAS); fill(w, 2, 20, 4, 21, E.BATT); fill(w, 5, 20, 9, 20, E.WIRE); fill(w, 10, 20, 28, 20, E.HELI); }, 40,
    (w) => w.life.some((l, i) => w.g[i] === E.HELI && l > 0)],
  ['액체산소 위에 뜬 에탄올에 불꽃 → 폭발', (w) => { box(w, 10, 15, 29, 27); fill(w, 10, 24, 29, 27, E.LOX); fill(w, 10, 23, 29, 23, E.ETOH, 0, -150); put(w, 15, 22, E.FIRE); put(w, 15, 23, E.FIRE); }, 3,
    (w) => count(w, E.LOX) < 70],
];

// 'any': 도중에 한 번이라도 맞으면 된다(생긴 탄소가 곁의 불에 다시 타 버리는 경우)
for (const [name, build, ticks, ok, when] of CASES) {
  test(name, () => {
    const w = mk();
    build(w);
    if (when === 'any') {
      let seen = false;
      for (let t = 0; t < ticks && !seen; t++) { run(w, 1); seen = ok(w); }
      assert.ok(seen);
      return;
    }
    run(w, ticks);
    assert.ok(ok(w));
  });
}

test('빈칸에 칠한 전기는 사라지고, 구리선에 칠한 전기는 구리선으로 돌아온다', () => {
  const w = mk();
  w.paint(10, 10, E.SPRK, 2);
  fill(w, 20, 20, 30, 20, E.WIRE);
  w.paint(25, 20, E.SPRK, 0);
  run(w, 20);
  assert.equal(count(w, E.SPRK), 0);
  assert.equal(count(w, E.WIRE), 11);
});

test('어는점 아래의 수은은 흐르지 않는다', () => {
  const w = mk();
  fill(w, 15, 5, 24, 9, E.HG, 0, -150);
  run(w, 10);
  let stay = 0;
  for (let y = 5; y <= 9; y++) for (let x = 15; x <= 24; x++) if (w.g[y * W + x] === E.HG) stay++;
  assert.ok(stay > 40, `제자리 ${stay}`);
});

test('녹(산화철)은 1565°C에 녹고 식으면 다시 녹', () => {
  const w = mk();
  fill(w, 15, 28, 19, 29, E.RUST, 0, 1700);
  step(w);
  assert.ok(w.life.some((l, i) => w.g[i] === E.MOLT && l === 7));
  for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.MOLT) w.temp[i] = 1200;
  run(w, 40);
  assert.equal(count(w, E.MOLT), 0);
  assert.ok(count(w, E.RUST) > 0);
});

test('모래에 스며든 니트로글리세린은 작은 충격에 안 터진다(다이너마이트)', () => {
  const mkScene = (withSand) => {
    const w = mk();
    for (let x = 10; x <= 29; x++) { put(w, x, 27, E.NITG); put(w, x, 26, withSand ? E.SAND : E.GLAS); put(w, x, 28, withSand ? E.SAND : E.GLAS); }
    for (let i = 0; i < w.g.length; i++) if (w.g[i] === E.NITG) w.pressure[i] = 10;
    w.hasPressure = true;
    step(w);
    return count(w, E.NITG);
  };
  assert.equal(mkScene(true), 20);
  assert.ok(mkScene(false) < 20);
});

test('기름불에 물을 부으면 터지며 불이 튄다', () => {
  const w = mk();
  box(w, 5, 10, 34, 27, true);
  fill(w, 5, 24, 34, 27, E.OIL);
  fill(w, 5, 23, 34, 23, E.FIRE);
  run(w, 3);
  fill(w, 15, 20, 24, 21, E.WATER);
  assert.ok(maxPressureOver(w, 20) >= 5);
});
