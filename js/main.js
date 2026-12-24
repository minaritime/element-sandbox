// 화면: 캔버스 크기 맞추기, 칠하기, 단축키, 옆 메뉴, 시뮬레이션 반복.
import {
  GRID_W, GRID_H, ELEMENTS, ELEMENT_BY_ID, ELEMENT_BY_KEY, SAND, SPEED_OPTIONS,
  DEFAULT_SPEED_INDEX, VIEW_NAMES,
} from './elements.js';
import { World } from './world.js';
import { step } from './step.js';
import { renderWorld } from './render.js';

const TICKS_PER_SECOND = 60;
const MAX_STEPS_PER_FRAME = 8;
const BRUSH_MIN = 1, BRUSH_MAX = 40;

const world = new World(GRID_W, GRID_H);
const state = {
  current: SAND,
  brush: 5,
  paused: false,
  speedIdx: DEFAULT_SPEED_INDEX,
  viewMode: 0,
  painting: false,
  lastCell: null,
  pointerCell: null,
  acc: 0,
};

const canvas = /** @type {HTMLCanvasElement} */ (document.getElementById('sim'));
const ctx = canvas.getContext('2d');
const image = ctx.createImageData(GRID_W, GRID_H);
const pixels = new Uint32Array(image.data.buffer);
const stage = document.getElementById('stage');

// ── 캔버스 크기: 4:3 비율 유지, 칸이 정수 배율이면 더 또렷 ──
function fitCanvas() {
  const r = stage.getBoundingClientRect();
  const scale = Math.max(1, Math.min(r.width / GRID_W, (r.height || window.innerHeight * 0.6) / GRID_H));
  const s = scale >= 2 ? Math.floor(scale * 2) / 2 : scale;
  canvas.style.width = `${Math.floor(GRID_W * s)}px`;
  canvas.style.height = `${Math.floor(GRID_H * s)}px`;
}
new ResizeObserver(fitCanvas).observe(stage);

// ── 옆 메뉴 ──
const palette = document.getElementById('palette');
const elementButtons = ELEMENTS.map((e) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'el';
  const sw = document.createElement('span');
  sw.className = 'swatch';
  sw.style.background = `rgb(${e.color.join(',')})`;
  const label = document.createElement('span');
  label.textContent = `${e.name} [${e.key}]`;
  b.append(sw, label);
  b.addEventListener('click', () => setElement(e.eid));
  palette.append(b);
  return b;
});

const speeds = document.getElementById('speeds');
const speedButtons = SPEED_OPTIONS.map((s, idx) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = `${s}×`;
  b.addEventListener('click', () => { state.speedIdx = idx; refreshButtons(); });
  speeds.append(b);
  return b;
});

const pauseBtn = document.getElementById('pause');
pauseBtn.addEventListener('click', togglePause);
document.getElementById('brushDown').addEventListener('click', () => adjustBrush(-1));
document.getElementById('brushUp').addEventListener('click', () => adjustBrush(1));
document.getElementById('clear').addEventListener('click', () => world.clear());
const info = document.getElementById('info');

function setElement(eid) { state.current = eid; refreshButtons(); }
function adjustBrush(d) { state.brush = Math.max(BRUSH_MIN, Math.min(BRUSH_MAX, state.brush + d)); }
function togglePause() { state.paused = !state.paused; refreshButtons(); }

function refreshButtons() {
  ELEMENTS.forEach((e, k) => elementButtons[k].classList.toggle('on', e.eid === state.current));
  speedButtons.forEach((b, k) => b.classList.toggle('on', k === state.speedIdx));
  pauseBtn.textContent = state.paused ? '▶ 재개 (Space)' : '❚❚ 일시정지 (Space)';
}

// ── 입력 ──
function cellAt(ev) {
  const r = canvas.getBoundingClientRect();
  const x = Math.floor(((ev.clientX - r.left) / r.width) * GRID_W);
  const y = Math.floor(((ev.clientY - r.top) / r.height) * GRID_H);
  return { x: Math.max(0, Math.min(GRID_W - 1, x)), y: Math.max(0, Math.min(GRID_H - 1, y)), inside: x >= 0 && y >= 0 && x < GRID_W && y < GRID_H };
}

canvas.addEventListener('pointerdown', (ev) => {
  if (ev.button !== 0) return;
  canvas.setPointerCapture(ev.pointerId);
  state.painting = true;
  state.lastCell = null;
  state.pointerCell = cellAt(ev);
});
canvas.addEventListener('pointermove', (ev) => { state.pointerCell = cellAt(ev); });
canvas.addEventListener('pointerleave', () => { if (!state.painting) state.pointerCell = null; });
const stopPaint = () => { state.painting = false; state.lastCell = null; };
canvas.addEventListener('pointerup', stopPaint);
canvas.addEventListener('pointercancel', stopPaint);
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
canvas.addEventListener('wheel', (ev) => { ev.preventDefault(); adjustBrush(ev.deltaY < 0 ? 1 : -1); }, { passive: false });

window.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const key = ev.key.toLowerCase();
  const el = ELEMENT_BY_KEY.get(key);
  if (el) { setElement(el.eid); return; }
  if (key === ' ') { ev.preventDefault(); togglePause(); }
  else if (key === 'delete') world.clear();
  else if (key === '[') adjustBrush(-1);
  else if (key === ']') adjustBrush(1);
  else if (key === 'v') state.viewMode = (state.viewMode + 1) % VIEW_NAMES.length;
});

function paintFrame() {
  if (!state.painting || !state.pointerCell) return;
  const { x, y } = state.pointerCell;
  const last = state.lastCell;
  if (last) world.paintLine(last.x, last.y, x, y, state.current, state.brush);
  else world.paint(x, y, state.current, state.brush);
  state.lastCell = { x, y };
}

// ── 화면 정보 ──
let fps = 0, fpsFrames = 0, fpsSince = performance.now();
function infoText() {
  const lines = [`FPS:${fps}  브:${state.brush}`, `보기: ${VIEW_NAMES[state.viewMode]}  [V키]`];
  const c = state.pointerCell;
  if (c && c.inside) {
    const i = c.y * GRID_W + c.x;
    const e = ELEMENT_BY_ID.get(world.g[i]);
    lines.push(`호버: ${e ? e.name : '?'}`);
    lines.push(`T=${Math.round(world.temp[i])}°C  L=${world.life[i]}  P=${Math.round(world.pressure[i])}`);
  }
  return lines.join('\n');
}

// ── 반복 ──
let lastTime = performance.now();
function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  paintFrame();
  if (!state.paused) {
    state.acc += dt * TICKS_PER_SECOND * SPEED_OPTIONS[state.speedIdx];
    const n = Math.min(MAX_STEPS_PER_FRAME, Math.floor(state.acc));
    state.acc -= Math.floor(state.acc);
    for (let k = 0; k < n; k++) step(world);
  }
  renderWorld(world, pixels, state.viewMode);
  ctx.putImageData(image, 0, 0);
  fpsFrames++;
  if (now - fpsSince >= 500) {
    fps = Math.round((fpsFrames * 1000) / (now - fpsSince));
    fpsFrames = 0;
    fpsSince = now;
  }
  info.textContent = infoText();
  requestAnimationFrame(frame);
}

refreshButtons();
fitCanvas();
requestAnimationFrame(frame);

// 자동 시험용(?test): 상태를 밖에서 읽고 조작할 수 있게
if (new URLSearchParams(location.search).has('test')) {
  window.__sandbox = { world, state, step };
}
