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

// ── 새 원소 ──
export const LN2_BOIL = -196;           // 액체질소 끓는점
export const IRON_MELT = 1538, IRON_FREEZE = 1500;     // 철(금속) 녹는점·굳는 온도
export const COPPER_FREEZE = 1050;      // 녹은 구리가 다시 구리선이 되는 온도
export const THERMITE_IGNITE = 900;     // 테르밋은 웬만한 불로는 안 붙고 아주 뜨거워야 붙는다
export const THERMITE_BURN_TEMP = 2500; // 테르밋 반응열(녹은 철)
export const NAOH_SALT = 40;            // 나트륨이 물에 녹아 생긴 수산화나트륨 용액(전기가 통함)

// ── 원소 번호 ──
export const EMPTY = 0, SAND = 1, WATER = 2, STONE = 3, WOOD = 4, FIRE = 5,
  OXYGEN = 6, STEAM = 7, ICE = 8, LAVA = 9, SMOKE = 10, TNT = 11, WIRE = 12,
  SPRK = 13, BATT = 14, OIL = 15, COAL = 16, GUNP = 17, ACID = 18, PLNT = 19,
  GLAS = 20, SALT = 21, METL = 22, ASH = 23, HYDR = 24,
  SNOW = 25, LN2 = 26, NITR = 27, CO2 = 28, NA = 29, CEMT = 30, SEED = 31, RUST = 32,
  THRM = 33, MOLT = 34, URAN = 35, NEUT = 36;

export const VIEW_NORMAL = 0, VIEW_PRESSURE = 1, VIEW_TEMP = 2, VIEW_LIFE = 3;
export const VIEW_NAMES = ['일반', '압력', '온도', '수명'];

// density: 밀도(물 = 100, 실제 비율), cond: 열전도 0~100, cap: 열용량, ign: 자연발화점(0=없음)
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
  E(SAND, '모래', [220, 200, 120], '1', 'powder', { density: 160, cond: 25, cap: 0.8 }),
  E(WATER, '물', [60, 120, 220], '2', 'liquid', { density: 100, cond: 60, cap: 4.2 }),
  E(STONE, '돌', [110, 110, 115], '3', 'solid', { density: 260, cond: 40, cap: 1.0 }),
  E(WOOD, '나무', [110, 70, 35], '4', 'solid', { density: 60, cond: 8, cap: 1.7, ign: 280 }),
  E(FIRE, '불', [255, 140, 30], '5', 'energy', { density: 1, life: 80, temp: 800, cond: 50, cap: 0.3 }),
  E(OXYGEN, '산소', [180, 230, 255], '6', 'gas', { density: 1, cond: 4, cap: 0.3 }),
  E(STEAM, '수증기', [200, 210, 220], '7', 'gas', { density: 1, life: 300, temp: 110, cond: 4, cap: 2.0 }),
  E(ICE, '얼음', [170, 220, 255], '8', 'solid', { density: 92, temp: -15, cond: 50, cap: 2.1 }),
  E(LAVA, '용암', [220, 80, 30], '9', 'liquid', { density: 270, temp: 1200, cond: 20, cap: 3.0 }),
  E(SMOKE, '연기', [70, 70, 75], '0', 'gas', { density: 1, life: 180, temp: 150, cond: 5, cap: 0.4 }),
  E(TNT, 'TNT', [200, 50, 50], 't', 'solid', { density: 165, cond: 15, cap: 1.2, ign: 240 }),
  E(WIRE, '구리선', [180, 110, 60], 'w', 'electronic', { density: 890, cond: 95, cap: 0.4 }),
  E(SPRK, '전기', [240, 240, 120], 'e', 'electronic', { density: 1, life: 4, cond: 90, cap: 0.3 }),
  E(BATT, '배터리', [100, 200, 100], 'b', 'electronic', { density: 300, life: BATTERY_CHARGE, cond: 70, cap: 0.7 }),
  E(OIL, '기름', [90, 75, 35], 'o', 'liquid', { density: 90, cond: 15, cap: 2.0, ign: 210 }),
  E(COAL, '석탄', [45, 45, 50], 'c', 'solid', { density: 135, cond: 10, cap: 1.3, ign: 450 }),
  E(GUNP, '화약', [140, 100, 90], 'g', 'powder', { density: 170, cond: 15, cap: 1.0, ign: 200 }),
  E(ACID, '산', [160, 230, 80], 'a', 'liquid', { density: 120, cond: 40, cap: 2.5 }),
  E(PLNT, '식물', [60, 160, 70], 'p', 'solid', { density: 70, cond: 12, cap: 2.5, ign: 250 }),
  E(GLAS, '유리', [190, 220, 230], 'l', 'solid', { density: 250, cond: 6, cap: 1.0 }),
  E(SALT, '소금', [232, 234, 240], 's', 'powder', { density: 217, life: SALT_PAYLOAD, cond: 12, cap: 0.9 }),
  E(METL, '금속', [158, 166, 182], 'm', 'electronic', { density: 790, cond: 90, cap: 0.5 }),
  E(ASH, '재', [88, 84, 82], 'h', 'powder', { density: 50, cond: 8, cap: 0.9 }),
  E(HYDR, '수소', [235, 225, 250], 'r', 'gas', { density: 0, cond: 18, cap: 0.3 }),
  E(SNOW, '눈', [240, 245, 252], 'n', 'powder', { density: 30, temp: -5, cond: 5, cap: 2.1 }),
  E(LN2, '액체질소', [200, 225, 245], 'q', 'liquid', { density: 81, temp: -196, cond: 14, cap: 2.0 }),
  E(NITR, '질소', [120, 135, 165], 'z', 'gas', { density: 0, cond: 3, cap: 0.3 }),
  E(CO2, '이산화탄소', [105, 115, 108], 'k', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(NA, '나트륨', [205, 205, 195], 'd', 'powder', { density: 97, cond: 60, cap: 1.2, ign: 125 }),
  E(CEMT, '시멘트', [168, 164, 156], 'i', 'powder', { density: 150, cond: 10, cap: 0.9 }),
  E(SEED, '씨앗', [150, 112, 52], 'f', 'powder', { density: 110, cond: 10, cap: 1.5, ign: 250 }),
  E(RUST, '녹', [150, 72, 38], 'u', 'powder', { density: 300, cond: 10, cap: 0.7 }),
  E(THRM, '테르밋', [125, 70, 72], 'j', 'powder', { density: 300, cond: 10, cap: 0.8 }),
  E(MOLT, '녹은 금속', [255, 175, 70], 'y', 'liquid', { density: 700, temp: 1600, cond: 60, cap: 3.0 }),
  E(URAN, '우라늄', [96, 128, 72], ',', 'solid', { density: 1905, cond: 27, cap: 2.3 }),
  E(NEUT, '중성자', [190, 255, 225], '.', 'energy', { density: 0, life: 90, cond: 1, cap: 0.3 }),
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
for (const v of [OXYGEN, STEAM, SMOKE, HYDR, NITR, CO2]) IS_GAS[v] = 1;
for (const v of [WATER, OIL, LAVA, ACID, LN2, MOLT]) IS_LIQUID[v] = 1;
for (const v of [SAND, ASH, SALT, GUNP, ICE, SNOW, NA, CEMT, SEED, RUST, THRM]) IS_GRAV[v] = 1;
// 닿으면 불을 붙이는 뜨거운 액체
export const IS_HOT_LIQUID = new Uint8Array(256);
IS_HOT_LIQUID[LAVA] = 1; IS_HOT_LIQUID[MOLT] = 1;

// 빈칸이거나 기체 (낙하물이 지나갈 수 있는 매질)
// 핵분열: 우라늄 덩어리에 중성자가 닿으면 임계량 이상일 때 연쇄 반응으로 폭발한다
export const CRITICAL_MASS = 150;      // 이어진 우라늄 칸 수
export const NUKE_RADIUS_BASE = 20;    // 폭발 반지름 = 기본 + 칸 수의 제곱근 × 배율
export const NUKE_RADIUS_PER_ROOT = 2.2;
export const NUKE_RADIUS_MAX = 95;

export const isAir = (v) => v === EMPTY || IS_GAS[v] === 1;
