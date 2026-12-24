// 원소 정의와 시뮬레이션 상수. 파이썬판(main.py)의 값과 이름을 그대로 옮겼다.

export const GRID_W = 400;
export const GRID_H = 300;

export const SPEED_OPTIONS = [0.25, 0.5, 1.0, 2.0, 4.0];
export const DEFAULT_SPEED_INDEX = 2;

// ── 온도 ──
export const AMBIENT_TEMP = 22;
export const HEAT_RATE = 0.10;
export const AMBIENT_LOSS = 0.0015;
export const LAVA_SOLIDIFY_PROB = 0.14;
export const STONE_MELT_TEMP = 1100;
export const STONE_MELT_PROB = 0.02;
export const QUENCH_STONE_TEMP = 300;
export const TEMP_MIN = -200;
export const TEMP_MAX = 5000;
export const ICE_COLD = -6.0;
export const SALT_PAYLOAD = 800;
export const SALT_DISSOLVE = 60;
export const SALT_DIFFUSE = 0.15;
export const SALT_CONVECT = 0.50;
export const RADIANT_T0 = 150.0;
export const RADIANT_RATE = 0.012;
export const RADIANT_MAX_GAIN = 9.0;
export const RADIANT_RADIUS = 10;

// ── 압력 ──
export const PRESSURE_DIFFUSION = 0.25;
export const PRESSURE_DECAY = 0.94;
export const EXPLOSION_PRESSURE = 80.0;
export const TNT_TRIGGER_PRESSURE = 25.0;

// ── 운동 ──
export const GRAVITY = 0.30;
export const AIR_DRAG = 0.99;
export const WATER_DRAG = 0.72;
export const DENSE_FLUID_DRAG = 0.65;
export const MAX_VELOCITY = 6.0;
export const LIQUID_FLOW_RANGE = 20;
export const LIQUID_FALL_SPEED = 4;

// ── 전기 ──
export const BATTERY_CHARGE = 900;
export const SALT_CONDUCT_MIN = 8;
export const SALT_CONDUCT_FULL = 90;
export const SALT_JOULE_HEAT = 1.2;
export const RESIST_HEAT_MAX = 800;
export const COPPER_MELT_TEMP = 1085;
export const BATT_EXPLODE_TEMP = 900;

// ── 웹판에서 더한 상호작용 ──
export const H2_IGNITE_TEMP = 500;      // 수소 자연발화(실제 약 500~585°C)
export const H2_BURN_PRESSURE = 12;     // 수소가 탈 때의 작은 압력(화약 점화 10보다 큼, TNT 25보다 작음)
export const ASH_GROW_BOOST = 0.012;    // 재(칼륨 비료) 근처 식물 성장 확률(기본 0.005)
export const NEUTRAL_SALT = 40;         // 산+재 중화로 생긴 물의 염분

// ── 원소 번호 ──
export const EMPTY = 0, SAND = 1, WATER = 2, STONE = 3, WOOD = 4, FIRE = 5,
  OXYGEN = 6, STEAM = 7, ICE = 8, LAVA = 9, SMOKE = 10, TNT = 11, WIRE = 12,
  SPRK = 13, BATT = 14, OIL = 15, COAL = 16, GUNP = 17, ACID = 18, PLNT = 19,
  GLAS = 20, SALT = 21, METL = 22, ASH = 23, HYDR = 24;

export const VIEW_NORMAL = 0, VIEW_PRESSURE = 1, VIEW_TEMP = 2, VIEW_LIFE = 3;
export const VIEW_NAMES = ['일반', '압력', '온도', '수명'];

// cond: 열전도 0~100, cap: 열용량, ign: 자연발화점(0=없음)
const E = (eid, name, color, key, category, o = {}) => ({
  eid, name, color, key, category,
  density: o.density ?? 0,
  initialLife: o.life ?? 0,
  defaultTemp: o.temp ?? AMBIENT_TEMP,
  cond: o.cond ?? 30,
  cap: o.cap ?? 1.0,
  ign: o.ign ?? 0,
});

export const ELEMENTS = [
  E(EMPTY, '지우개', [15, 15, 25], 'x', 'empty', { cond: 1, cap: 0.3 }),
  E(SAND, '모래', [220, 200, 120], '1', 'powder', { density: 7, cond: 25, cap: 0.8 }),
  E(WATER, '물', [60, 120, 220], '2', 'liquid', { density: 5, cond: 60, cap: 4.2 }),
  E(STONE, '돌', [110, 110, 115], '3', 'solid', { density: 9, cond: 40, cap: 1.0 }),
  E(WOOD, '나무', [110, 70, 35], '4', 'solid', { density: 4, cond: 8, cap: 1.7, ign: 280 }),
  E(FIRE, '불', [255, 140, 30], '5', 'energy', { density: 1, life: 80, temp: 800, cond: 50, cap: 0.3 }),
  E(OXYGEN, '산소', [180, 230, 255], '6', 'gas', { density: 1, cond: 4, cap: 0.3 }),
  E(STEAM, '수증기', [200, 210, 220], '7', 'gas', { density: 1, life: 300, temp: 110, cond: 4, cap: 2.0 }),
  E(ICE, '얼음', [170, 220, 255], '8', 'solid', { density: 6, temp: -15, cond: 50, cap: 2.1 }),
  E(LAVA, '용암', [220, 80, 30], '9', 'liquid', { density: 8, temp: 1200, cond: 20, cap: 3.0 }),
  E(SMOKE, '연기', [70, 70, 75], '0', 'gas', { density: 1, life: 180, temp: 150, cond: 5, cap: 0.4 }),
  E(TNT, 'TNT', [200, 50, 50], 't', 'solid', { density: 5, cond: 15, cap: 1.2, ign: 240 }),
  E(WIRE, '구리선', [180, 110, 60], 'w', 'electronic', { density: 8, cond: 95, cap: 0.4 }),
  E(SPRK, '전기', [240, 240, 120], 'e', 'electronic', { density: 1, life: 4, cond: 90, cap: 0.3 }),
  E(BATT, '배터리', [100, 200, 100], 'b', 'electronic', { density: 8, life: BATTERY_CHARGE, cond: 70, cap: 0.7 }),
  E(OIL, '기름', [90, 75, 35], 'o', 'liquid', { density: 4, cond: 15, cap: 2.0, ign: 210 }),
  E(COAL, '석탄', [45, 45, 50], 'c', 'solid', { density: 5, cond: 10, cap: 1.3, ign: 450 }),
  E(GUNP, '화약', [140, 100, 90], 'g', 'powder', { density: 4, cond: 15, cap: 1.0, ign: 200 }),
  E(ACID, '산', [160, 230, 80], 'a', 'liquid', { density: 6, cond: 40, cap: 2.5 }),
  E(PLNT, '식물', [60, 160, 70], 'p', 'solid', { density: 3, cond: 12, cap: 2.5, ign: 250 }),
  E(GLAS, '유리', [190, 220, 230], 'l', 'solid', { density: 6, cond: 6, cap: 1.0 }),
  E(SALT, '소금', [232, 234, 240], 's', 'powder', { density: 6, life: SALT_PAYLOAD, cond: 12, cap: 0.9 }),
  E(METL, '금속', [158, 166, 182], 'm', 'electronic', { density: 9, cond: 90, cap: 0.5 }),
  E(ASH, '재', [88, 84, 82], 'h', 'powder', { density: 3, cond: 8, cap: 0.9 }),
  E(HYDR, '수소', [235, 225, 250], 'r', 'gas', { density: 0, cond: 18, cap: 0.3 }),
];

export const ELEMENT_BY_ID = new Map(ELEMENTS.map((e) => [e.eid, e]));
export const ELEMENT_BY_KEY = new Map(ELEMENTS.map((e) => [e.key, e]));

// ── 조회표 ──
export const COLOR_R = new Uint8Array(256);
export const COLOR_G = new Uint8Array(256);
export const COLOR_B = new Uint8Array(256);
export const COND = new Float32Array(256);
export const CAP = new Float32Array(256).fill(1);
export const DENS = new Int16Array(256);
export const IGNITE = new Float32Array(256);
export const IS_GAS = new Uint8Array(256);     // 산소·증기·연기·수소
export const IS_LIQUID = new Uint8Array(256);  // 물·기름·용암·산
export const IS_GRAV = new Uint8Array(256);    // 모래·재·소금·화약·얼음
for (const e of ELEMENTS) {
  [COLOR_R[e.eid], COLOR_G[e.eid], COLOR_B[e.eid]] = e.color;
  COND[e.eid] = e.cond * 0.01;
  CAP[e.eid] = e.cap;
  DENS[e.eid] = e.density;
  IGNITE[e.eid] = e.ign;
}
for (const v of [OXYGEN, STEAM, SMOKE, HYDR]) IS_GAS[v] = 1;
for (const v of [WATER, OIL, LAVA, ACID]) IS_LIQUID[v] = 1;
for (const v of [SAND, ASH, SALT, GUNP, ICE]) IS_GRAV[v] = 1;

// 빈칸이거나 기체 (낙하물이 지나갈 수 있는 매질)
export const isAir = (v) => v === EMPTY || IS_GAS[v] === 1;
