// 화면: 캔버스 크기 맞추기, 칠하기, 단축키, 옆 메뉴, 시뮬레이션 반복.
import {
  GRID_W, GRID_H, ELEMENTS, ELEMENT_BY_ID, ELEMENT_BY_KEY, SAND, SPEED_OPTIONS, PALETTE_GROUPS, EMPTY,
  DEFAULT_SPEED_INDEX, VIEW_NAMES,
} from './elements.js';
import { World } from './world.js';
import { step } from './step.js';
import { renderWorld } from './render.js';
import { PRESETS, applyPreset } from './presets.js';

const TICKS_PER_SECOND = 60;
const INFO_INTERVAL_MS = 100;
const STEP_BUDGET_MS = 11; // 렌더와 브라우저 몫을 남긴 60fps 한 프레임 안의 시뮬레이션 시간
const BRUSH_MIN = 0, BRUSH_MAX = 40; // 0이면 한 칸만
const ZOOMS = [1, 1.5, 2, 3, 4, 6, 8, 12, 16];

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
  group: -1,
  zoomIdx: 0,
  panX: 0, // 확대한 캔버스를 옮긴 거리(화면 px)
  panY: 0,
  dragging: null, // 오른쪽·가운데 단추로 끌어 옮기는 중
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
  applyView();
}

// ── 확대: 캔버스에 transform만 걸어 그림판처럼 키운다(시뮬레이션·렌더는 그대로) ──
const brushRing = document.getElementById('brushRing');

/** 확대한 그림이 캔버스 자리를 늘 덮도록 옮긴 거리를 묶는다. */
function clampPan() {
  const z = ZOOMS[state.zoomIdx];
  const cw = canvas.offsetWidth, ch = canvas.offsetHeight;
  state.panX = Math.min(0, Math.max(cw * (1 - z), state.panX));
  state.panY = Math.min(0, Math.max(ch * (1 - z), state.panY));
}
function applyView() {
  clampPan();
  const z = ZOOMS[state.zoomIdx];
  canvas.style.transform = z === 1 ? '' : `translate(${state.panX}px, ${state.panY}px) scale(${z})`;
  updateBrushRing();
}
/** 화면 좌표(cx, cy)가 가리키는 곳을 그대로 둔 채 확대 단계를 바꾼다. */
function zoomAt(d, cx, cy) {
  const next = Math.max(0, Math.min(ZOOMS.length - 1, state.zoomIdx + d));
  if (next === state.zoomIdx) return;
  const r = canvas.getBoundingClientRect();
  const z0 = ZOOMS[state.zoomIdx], z1 = ZOOMS[next];
  const left = r.left - state.panX, top = r.top - state.panY; // 확대하지 않은 캔버스 자리
  const px = cx ?? left + canvas.offsetWidth / 2, py = cy ?? top + canvas.offsetHeight / 2;
  state.panX = px - left - ((px - r.left) / z0) * z1;
  state.panY = py - top - ((py - r.top) / z0) * z1;
  state.zoomIdx = next;
  applyView();
}

/** 브러시가 칠할 범위를 칸 테두리에 맞춰 보여 준다. */
function updateBrushRing() {
  const c = state.pointerCell;
  if (!c || !c.inside || state.dragging) { brushRing.hidden = true; return; }
  const r = canvas.getBoundingClientRect();
  const s = stage.getBoundingClientRect();
  const cell = r.width / GRID_W;
  const span = (state.brush * 2 + 1) * cell;
  brushRing.hidden = false;
  brushRing.style.width = `${span}px`;
  brushRing.style.height = `${span}px`;
  brushRing.style.left = `${r.left - s.left + (c.x - state.brush) * cell}px`;
  brushRing.style.top = `${r.top - s.top + (c.y - state.brush) * cell}px`;
  brushRing.classList.toggle('round', state.brush >= 2);
}
new ResizeObserver(fitCanvas).observe(stage);

// ── 옆 메뉴 ──
const palette = document.getElementById('palette');
const tabs = document.getElementById('tabs');
const groupOf = new Map();
PALETTE_GROUPS.forEach(([, ids], gi) => ids.forEach((eid) => groupOf.set(eid, gi)));
const elementButtons = new Map(ELEMENTS.map((e) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'el';
  const sw = document.createElement('span');
  sw.className = 'swatch';
  sw.style.background = `rgb(${e.color.join(',')})`;
  const label = document.createElement('span');
  label.textContent = e.key ? `${e.name} [${e.key}]` : e.name;
  b.append(sw, label);
  b.addEventListener('click', () => setElement(e.eid));
  return [e.eid, b];
}));
const tabButtons = PALETTE_GROUPS.map(([name], gi) => {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'tab';
  b.setAttribute('role', 'tab');
  b.textContent = name;
  b.addEventListener('click', () => showGroup(gi));
  tabs.append(b);
  return b;
});

/** 탭 gi의 원소 버튼만 보인다(지우개는 늘 맨 앞). */
function showGroup(gi) {
  state.group = gi;
  palette.replaceChildren(elementButtons.get(EMPTY), ...PALETTE_GROUPS[gi][1].map((eid) => elementButtons.get(eid)));
  refreshButtons();
}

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
document.getElementById('zoomOut').addEventListener('click', () => zoomAt(-1));
document.getElementById('zoomIn').addEventListener('click', () => zoomAt(1));
document.getElementById('clear').addEventListener('click', () => world.clear());
const info = document.getElementById('info');

const presetSelect = document.getElementById('preset');
{
  const groups = new Map();
  PRESETS.forEach((p, idx) => {
    if (!groups.has(p.group)) {
      const g = document.createElement('optgroup');
      g.label = p.group;
      presetSelect.append(g);
      groups.set(p.group, g);
    }
    groups.get(p.group).append(new Option(p.name, String(idx)));
  });
}
presetSelect.addEventListener('change', () => {
  applyPreset(world, Number(presetSelect.value));
  presetSelect.value = '';
  presetSelect.blur(); // 단축키가 선택 상자로 가지 않게
});

function setElement(eid) {
  state.current = eid;
  const gi = groupOf.get(eid);
  if (gi !== undefined && gi !== state.group) showGroup(gi);
  else refreshButtons();
}
function adjustBrush(d) { state.brush = Math.max(BRUSH_MIN, Math.min(BRUSH_MAX, state.brush + d)); updateBrushRing(); }
function togglePause() { state.paused = !state.paused; refreshButtons(); }

function refreshButtons() {
  elementButtons.forEach((b, eid) => b.classList.toggle('on', eid === state.current));
  tabButtons.forEach((b, gi) => {
    b.classList.toggle('on', gi === state.group);
    b.setAttribute('aria-selected', String(gi === state.group));
  });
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
  if (ev.button === 1 || ev.button === 2) { // 오른쪽·가운데 단추로 끌면 확대한 화면을 옮긴다
    if (state.zoomIdx === 0) return;
    ev.preventDefault();
    canvas.setPointerCapture(ev.pointerId);
    state.dragging = { x: ev.clientX, y: ev.clientY, panX: state.panX, panY: state.panY };
    canvas.classList.add('grab');
    updateBrushRing();
    return;
  }
  if (ev.button !== 0) return;
  canvas.setPointerCapture(ev.pointerId);
  state.painting = true;
  state.lastCell = null;
  state.pointerCell = cellAt(ev);
});
canvas.addEventListener('pointermove', (ev) => {
  const d = state.dragging;
  if (d) {
    state.panX = d.panX + ev.clientX - d.x;
    state.panY = d.panY + ev.clientY - d.y;
    applyView();
    return;
  }
  state.pointerCell = cellAt(ev);
  updateBrushRing();
});
canvas.addEventListener('pointerleave', () => { if (!state.painting) { state.pointerCell = null; updateBrushRing(); } });
const stopPaint = () => {
  state.painting = false;
  state.lastCell = null;
  if (state.dragging) { state.dragging = null; canvas.classList.remove('grab'); }
};
canvas.addEventListener('pointerup', stopPaint);
canvas.addEventListener('pointercancel', stopPaint);
canvas.addEventListener('contextmenu', (ev) => ev.preventDefault());
canvas.addEventListener('mousedown', (ev) => { if (ev.button === 1) ev.preventDefault(); }); // 가운데 단추 자동 스크롤 막기
// 휠은 브러시 크기, Ctrl+휠(노트북 터치패드 오므리기 포함)은 그림판처럼 마우스 자리를 중심으로 확대
canvas.addEventListener('wheel', (ev) => {
  ev.preventDefault();
  const d = ev.deltaY < 0 ? 1 : -1;
  if (ev.ctrlKey || ev.metaKey) zoomAt(d, ev.clientX, ev.clientY);
  else adjustBrush(d);
}, { passive: false });

window.addEventListener('keydown', (ev) => {
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const key = ev.key.toLowerCase();
  const el = ELEMENT_BY_KEY.get(key);
  if (el) { setElement(el.eid); return; }
  if (key === ' ') { ev.preventDefault(); togglePause(); }
  else if (key === 'delete') world.clear();
  else if (key === '[') adjustBrush(-1);
  else if (key === ']') adjustBrush(1);
  else if (key === '=' || key === '+') zoomAt(1);
  else if (key === '-') zoomAt(-1);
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
  const brush = state.brush === 0 ? '1칸' : state.brush;
  const lines = [`FPS:${fps}  브:${brush}  확대:${ZOOMS[state.zoomIdx]}×`, `보기: ${VIEW_NAMES[state.viewMode]}  [V키]`];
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
let infoAt = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - lastTime) / 1000);
  lastTime = now;
  paintFrame();
  if (!state.paused) {
    // 밀린 틱을 한 프레임에 몰아 돌리면 더 느려지는 악순환이 생긴다.
    // 한 프레임에는 배속만큼만 돌리고, 따라잡지 못한 몫은 버린다(느린 컴퓨터에선 시뮬레이션이 느려질 뿐).
    const speed = SPEED_OPTIONS[state.speedIdx];
    state.acc += dt * TICKS_PER_SECOND * speed;
    const n = Math.min(Math.ceil(speed), Math.floor(state.acc));
    // 한 프레임에 쓸 시간을 넘기면 남은 틱은 버린다(화면은 부드럽게, 시뮬레이션만 느려짐)
    let done = 0;
    const t0 = performance.now();
    while (done < n && (done === 0 || performance.now() - t0 < STEP_BUDGET_MS)) { step(world); done++; }
    state.acc = Math.min(state.acc - done, 1);
  }
  renderWorld(world, pixels, state.viewMode);
  ctx.putImageData(image, 0, 0);
  fpsFrames++;
  if (now - fpsSince >= 500) {
    fps = Math.round((fpsFrames * 1000) / (now - fpsSince));
    fpsFrames = 0;
    fpsSince = now;
  }
  if (now - infoAt >= INFO_INTERVAL_MS) { // 글자 갱신은 레이아웃을 다시 잡으므로 가끔만
    const text = infoText();
    if (text !== info.textContent) info.textContent = text;
    infoAt = now;
  }
  requestAnimationFrame(frame);
}

showGroup(groupOf.get(state.current) ?? 0);
fitCanvas();
requestAnimationFrame(frame);

// 자동 시험용(?test): 상태를 밖에서 읽고 조작할 수 있게
if (new URLSearchParams(location.search).has('test')) {
  window.__sandbox = { world, state, step };
}
