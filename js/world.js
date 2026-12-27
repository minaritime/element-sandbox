// 격자 상태와 기본 조작(칠하기, 이동, 교환, 폭발). 한 칸 = 배열의 한 자리(i = y*w + x).
import {
  AMBIENT_TEMP, ELEMENT_BY_ID, EMPTY, FIRE, SMOKE, EXPLOSION_PRESSURE, SPRK, WATER, IS_CONDUCTOR, IS_DEVICE,
} from './elements.js';
import { initChunks, wakeRect, wakeAll } from './chunks.js';

const SPARSE = new Set(['powder', 'liquid', 'gas', 'energy']);

export class World {
  /** @param {number} w @param {number} h */
  constructor(w, h) {
    this.w = w;
    this.h = h;
    const n = w * h;
    this.g = new Uint8Array(n);
    this.life = new Uint16Array(n);
    this.temp = new Float32Array(n).fill(AMBIENT_TEMP);
    this.pressure = new Float32Array(n);
    this.pressureNext = new Float32Array(n);
    this.hasPressure = false;
    this.flash = 0; // 핵폭발 섬광이 남은 틱
    this.vy = new Float32Array(n);
    this.fallingCol = new Uint8Array(n);   // 이번 틱 공중에서 떨어지는 가루 기둥
    this.sparkOrigin = new Uint8Array(n);  // 스파크가 덮은 원래 도체
    this.sparkSalt = new Uint16Array(n);   // 스파크가 지나는 소금물의 염분 보관
    this.sparkWcool = new Uint8Array(n);   // 소금물 스파크 쿨다운
    this.fireFueled = new Uint8Array(n);   // 연료를 태운 불(꺼질 때 재 남김)
    this.stamp = new Uint32Array(n);       // 이번 틱에 이미 움직인 칸 표시
    this.tick = 1;
    this.heatTick = 0;
    this.rowMin = 0;           // 무언가 들어 있는 행 범위(틱 시작 때 계산)
    this.rowMax = h - 1;
    this.tmax = AMBIENT_TEMP;
    this.tmin = AMBIENT_TEMP;
    this.counts = new Int32Array(256);     // 틱 시작 때 원소별 칸 수
    this.tex = makeGrain(n);
    initChunks(this);
  }

  clear() {
    this.g.fill(EMPTY);
    this.life.fill(0);
    this.temp.fill(AMBIENT_TEMP);
    this.pressure.fill(0);
    this.hasPressure = false;
    this.flash = 0; // 핵폭발 섬광이 남은 틱
    this.vy.fill(0);
    this.sparkOrigin.fill(0);
    this.sparkSalt.fill(0);
    this.sparkWcool.fill(0);
    this.fireFueled.fill(0);
    this.laserBeams = []; // 레이저 빛줄기 [행, 시작 x, 끝 x] 셋씩(그리기만 함, life.js)
    wakeAll(this);
  }

  inside(x, y) {
    return x >= 0 && x < this.w && y >= 0 && y < this.h;
  }

  /** 원 모양으로 칠한다. 가루·액체·기체·불은 40%를 비워 흩뿌린다. */
  paint(cx, cy, element, radius) {
    const e = ELEMENT_BY_ID.get(element);
    if (!e) return;
    const sparse = SPARSE.has(e.category);
    const r2 = radius * radius;
    const x0 = Math.max(0, cx - radius), x1 = Math.min(this.w, cx + radius + 1);
    const y0 = Math.max(0, cy - radius), y1 = Math.min(this.h, cy + radius + 1);
    for (let y = y0; y < y1; y++) {
      const dy = y - cy;
      for (let x = x0; x < x1; x++) {
        const dx = x - cx;
        if (dx * dx + dy * dy > r2) continue;
        if (sparse && radius > 0 && Math.random() < 0.4) continue; // 한 칸 브러시는 늘 찍힌다
        const i = y * this.w + x;
        // 전기를 칠하면 원래 칸을 기억했다가 불꽃이 지나간 뒤 되돌린다(빈칸이면 사라짐)
        const under = element === SPRK ? this.g[i] : 0;
        const underLife = this.life[i];
        this.g[i] = element;
        this.life[i] = e.initialLife;
        this.temp[i] = e.defaultTemp;
        this.vy[i] = 0;
        this.fireFueled[i] = 0;
        this.sparkOrigin[i] = IS_CONDUCTOR[under] || under === WATER ? under : 0;
        this.sparkSalt[i] = under === WATER ? underLife : 0;
        this.sparkWcool[i] = 0;
      }
    }
    wakeRect(this, x0, y0, x1, y1);
  }

  paintLine(x0, y0, x1, y1, element, radius) {
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      this.paint(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), element, radius);
    }
  }

  /** a 칸의 내용을 빈칸 b로 옮긴다. */
  mv(a, b) {
    const { g, life, temp, vy, fireFueled } = this;
    g[b] = g[a]; life[b] = life[a]; temp[b] = temp[a]; vy[b] = vy[a]; fireFueled[b] = fireFueled[a];
    g[a] = EMPTY; life[a] = 0; vy[a] = 0; fireFueled[a] = 0;
    this.stamp[b] = this.tick;
  }

  /** a와 b의 내용을 맞바꾼다. */
  sw(a, b) {
    const { g, life, temp, vy, fireFueled } = this;
    let t = g[a]; g[a] = g[b]; g[b] = t;
    t = life[a]; life[a] = life[b]; life[b] = t;
    let f = temp[a]; temp[a] = temp[b]; temp[b] = f;
    f = vy[a]; vy[a] = vy[b]; vy[b] = f;
    t = fireFueled[a]; fireFueled[a] = fireFueled[b]; fireFueled[b] = t;
    this.stamp[a] = this.tick;
    this.stamp[b] = this.tick;
  }

  set(i, v, life = 0, temp = null) {
    this.g[i] = v;
    this.life[i] = life;
    if (temp !== null) this.temp[i] = temp;
  }

  /** 원형 폭발: 가운데 빈칸, 중간 불, 가장자리 연기 + 반경 두 배의 압력파. */
  explode(cy, cx, radius = 6) {
    const { w, h, g, life, temp } = this;
    const r2 = radius * radius;
    for (let y = Math.max(0, cy - radius); y < Math.min(h, cy + radius + 1); y++) {
      const dy = y - cy;
      for (let x = Math.max(0, cx - radius); x < Math.min(w, cx + radius + 1); x++) {
        const dx = x - cx;
        const d2 = dy * dy + dx * dx;
        if (d2 > r2) continue;
        const i = y * w + x;
        if (IS_DEVICE[g[i]]) continue; // 히터·복제기 같은 장치는 폭발에 부서지지 않는다
        if (d2 < r2 * 0.4) { g[i] = EMPTY; life[i] = 0; temp[i] = 800; }
        else if (d2 < r2 * 0.75) { g[i] = FIRE; life[i] = 50; temp[i] = 700; }
        else if (Math.random() < 0.6) { g[i] = SMOKE; life[i] = 100; temp[i] = 300; }
      }
    }
    this.pushPressure(cy, cx, radius * 2, EXPLOSION_PRESSURE);
  }

  /** 거리에 따라 줄어드는 압력파를 남긴다(이미 더 센 곳은 그대로). */
  pushPressure(cy, cx, pr, peak) {
    const { w, h, pressure } = this;
    const pr2 = pr * pr;
    for (let y = Math.max(0, cy - pr); y < Math.min(h, cy + pr + 1); y++) {
      const dy = y - cy;
      for (let x = Math.max(0, cx - pr); x < Math.min(w, cx + pr + 1); x++) {
        const dx = x - cx;
        const d2 = dy * dy + dx * dx;
        if (d2 > pr2) continue;
        const s = peak * (1 - Math.sqrt(d2 / pr2));
        const i = y * w + x;
        if (s > pressure[i]) pressure[i] = s;
      }
    }
    this.hasPressure = true;
  }
}

/** 칸마다 고정된 밝기 잡음(-14~14). 같은 색 덩어리가 평평해 보이지 않게. */
function makeGrain(n) {
  const tex = new Int8Array(n);
  let s = 0x5a17;
  for (let i = 0; i < n; i++) {
    s = (s * 1103515245 + 12345) >>> 0;
    tex[i] = ((s >>> 16) % 29) - 14;
  }
  return tex;
}
