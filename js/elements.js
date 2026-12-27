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
  THRM = 33, MOLT = 34, URAN = 35, NEUT = 36,
  SOIL = 37, SULF = 38, MAGN = 39, KAL = 40, PHOS = 41,
  ETOH = 42, HG = 43, MUD = 44, LWAX = 45,
  METH = 46, CL2 = 47, SO2 = 48, HELI = 49,
  BRCK = 50, DIAM = 51, PAPR = 52, WAX = 53, RUBR = 54, DICE = 55,
  GOLD = 56, LEAD = 57, ALUM = 58, MOSS = 59,
  HEAT = 60, COOL = 61, CLNE = 62, VOID = 63,
  // 12/26 셋째
  SODA = 64, SUGR = 65, LIME = 66, IODN = 67, LITH = 68, YEST = 69,
  SYRP = 70, PERX = 71, BLCH = 72, LOX = 73, NITG = 74,
  AMMO = 75, PROP = 76, NEON = 77, IODV = 78,
  SPNG = 79, GRPH = 80, TUNG = 81, SILV = 82, FUNG = 83,
  // 12/27 넷째
  CAC2 = 84, CUSO = 85, FLOR = 86, ZINC = 87, FEPW = 88, AMNT = 89, FWRK = 90, CESM = 91,
  VNGR = 92, GASO = 93, BROM = 94, CUSL = 95, MPLS = 96, LGAL = 97,
  ACET = 98, CO = 99, H2S = 100, ARGN = 101, RADN = 102, GSVP = 103, BRVP = 104,
  LMST = 105, OBSD = 106, PLAS = 107, COTN = 108, GALL = 109, TITN = 110,
  EMBR = 111, ALGA = 112, IVY = 113, FAN = 114, MAGT = 115,
  // 12/27 다섯째
  KNO3 = 116, CACL = 117, KMNO = 118, ACTC = 119, GLYC = 120, ACTN = 121, HONY = 122,
  O3 = 123, NO2 = 124, F2 = 125, N2O = 126, XE = 127, STYR = 128, CORK = 129, CERA = 130, QRTZ = 131,
  NICK = 132, TIN = 133, PLAT = 134, BISM = 135, NCEL = 136, FISH = 137, BAMB = 138, MUSH = 139,
  LASR = 140, PUMP = 141, KMNS = 142, ACVP = 143, XEFL = 144;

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
  // ── 12/26 추가(단축키 없음, 옆 메뉴 탭에서 고른다) ──
  E(SOIL, '흙', [112, 82, 52], '', 'powder', { density: 130, cond: 15, cap: 1.5 }),
  E(SULF, '황', [228, 208, 58], '', 'powder', { density: 207, cond: 3, cap: 1.5, ign: 232 }),
  E(MAGN, '마그네슘', [196, 198, 204], '', 'powder', { density: 174, cond: 80, cap: 1.8, ign: 473 }),
  E(KAL, '칼륨', [186, 178, 200], '', 'powder', { density: 86, cond: 60, cap: 0.7, ign: 100 }),
  E(PHOS, '인', [236, 228, 196], '', 'powder', { density: 182, cond: 3, cap: 1.4, ign: 30 }),
  E(ETOH, '에탄올', [214, 232, 240], '', 'liquid', { density: 79, cond: 17, cap: 1.9, ign: 363 }),
  E(HG, '수은', [178, 184, 196], '', 'liquid', { density: 1353, cond: 30, cap: 1.9 }),
  E(MUD, '진흙', [96, 72, 48], '', 'liquid', { density: 170, cond: 20, cap: 3.0 }),
  E(LWAX, '녹은 왁스', [246, 236, 200], '', 'liquid', { density: 90, temp: 80, cond: 3, cap: 2.0, ign: 245 }),
  E(METH, '메탄', [168, 200, 168], '', 'gas', { density: 0, cond: 4, cap: 0.3 }),
  E(CL2, '염소', [186, 218, 86], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(SO2, '이산화황', [204, 192, 122], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(HELI, '헬륨', [250, 214, 232], '', 'gas', { density: 0, cond: 15, cap: 0.3 }),
  E(BRCK, '벽돌', [168, 72, 52], '', 'solid', { density: 190, cond: 8, cap: 1.6 }),
  E(DIAM, '다이아몬드', [176, 238, 250], '', 'solid', { density: 351, cond: 100, cap: 1.8 }),
  E(PAPR, '종이', [240, 238, 226], '', 'solid', { density: 80, cond: 5, cap: 1.0, ign: 233 }),
  E(WAX, '양초', [238, 228, 204], '', 'solid', { density: 90, cond: 3, cap: 2.0, ign: 245 }),
  E(RUBR, '고무', [42, 42, 48], '', 'solid', { density: 110, cond: 2, cap: 1.8, ign: 350 }),
  E(DICE, '드라이아이스', [222, 232, 240], '', 'solid', { density: 156, temp: -79, cond: 10, cap: 1.3 }),
  E(GOLD, '금', [250, 198, 52], '', 'electronic', { density: 1930, cond: 100, cap: 2.5 }),
  E(LEAD, '납', [108, 114, 130], '', 'electronic', { density: 1134, cond: 35, cap: 1.5 }),
  E(ALUM, '알루미늄', [204, 210, 220], '', 'electronic', { density: 270, cond: 100, cap: 2.4 }),
  E(MOSS, '이끼', [72, 122, 52], '', 'solid', { density: 60, cond: 10, cap: 2.5, ign: 260 }),
  E(HEAT, '히터', [196, 64, 40], '', 'device', { density: 0, temp: 500, cond: 60, cap: 1.0 }),
  E(COOL, '냉각기', [64, 128, 220], '', 'device', { density: 0, temp: -100, cond: 60, cap: 1.0 }),
  E(CLNE, '복제기', [204, 182, 64], '', 'device', { density: 0, cond: 1, cap: 1.0 }),
  E(VOID, '블랙홀', [70, 20, 96], '', 'device', { density: 0, cond: 1, cap: 1.0 }),
  // ── 12/26 셋째(밀도는 물 = 100, 열용량은 부피 기준) ──
  E(SODA, '베이킹소다', [242, 242, 232], '', 'powder', { density: 220, cond: 10, cap: 2.2 }),
  E(SUGR, '설탕', [250, 248, 244], '', 'powder', { density: 159, cond: 10, cap: 2.0, ign: 350 }),
  E(LIME, '생석회', [228, 226, 212], '', 'powder', { density: 334, cond: 10, cap: 2.6 }),
  E(IODN, '아이오딘', [72, 58, 92], '', 'powder', { density: 493, cond: 5, cap: 1.1 }),
  E(LITH, '리튬', [214, 212, 222], '', 'powder', { density: 53, cond: 85, cap: 1.9, ign: 180 }),
  E(YEST, '효모', [204, 174, 116], '', 'powder', { density: 110, cond: 10, cap: 2.5 }),
  E(SYRP, '설탕물', [224, 198, 140], '', 'liquid', { density: 120, cond: 50, cap: 3.6 }),
  E(PERX, '과산화수소', [206, 230, 246], '', 'liquid', { density: 111, cond: 55, cap: 3.7 }),
  E(BLCH, '표백제', [230, 238, 190], '', 'liquid', { density: 111, cond: 55, cap: 3.8 }),
  E(LOX, '액체산소', [136, 176, 250], '', 'liquid', { density: 114, temp: -183, cond: 15, cap: 1.9 }),
  E(NITG, '니트로글리세린', [238, 230, 186], '', 'liquid', { density: 160, cond: 10, cap: 1.9 }),
  E(AMMO, '암모니아', [200, 222, 214], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(PROP, '프로판', [214, 194, 158], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(NEON, '네온', [226, 176, 160], '', 'gas', { density: 0, cond: 5, cap: 0.3 }),
  E(IODV, '아이오딘 증기', [150, 66, 190], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(SPNG, '스펀지', [232, 204, 92], '', 'solid', { density: 30, cond: 3, cap: 1.0, ign: 400 }),
  E(GRPH, '흑연', [62, 64, 70], '', 'solid', { density: 222, cond: 80, cap: 1.6 }),
  E(TUNG, '텅스텐', [150, 152, 146], '', 'electronic', { density: 1925, cond: 90, cap: 2.6 }),
  E(SILV, '은', [214, 218, 228], '', 'electronic', { density: 1049, cond: 100, cap: 2.5 }),
  E(FUNG, '곰팡이', [212, 206, 180], '', 'solid', { density: 60, cond: 10, cap: 2.5 }),
  // ── 12/27 넷째 ──
  E(CAC2, '탄화칼슘', [96, 96, 104], '', 'powder', { density: 222, cond: 10, cap: 1.5 }),
  E(CUSO, '황산구리', [36, 104, 222], '', 'powder', { density: 228, cond: 8, cap: 2.0 }),
  E(FLOR, '밀가루', [238, 232, 214], '', 'powder', { density: 59, cond: 5, cap: 1.7, ign: 380 }),
  E(ZINC, '아연', [176, 184, 196], '', 'powder', { density: 714, cond: 60, cap: 2.8 }),
  E(FEPW, '철가루', [84, 84, 92], '', 'powder', { density: 400, cond: 40, cap: 2.0 }),
  E(AMNT, '질산암모늄', [244, 244, 238], '', 'powder', { density: 172, cond: 8, cap: 2.9 }),
  E(FWRK, '불꽃놀이 가루', [150, 84, 120], '', 'powder', { density: 180, cond: 10, cap: 1.0, ign: 250 }),
  E(CESM, '세슘', [222, 200, 132], '', 'powder', { density: 193, cond: 36, cap: 0.5 }),
  E(VNGR, '식초', [226, 214, 170], '', 'liquid', { density: 101, cond: 55, cap: 4.0 }),
  E(GASO, '휘발유', [232, 196, 120], '', 'liquid', { density: 74, cond: 12, cap: 1.6, ign: 280 }),
  E(BROM, '브로민', [104, 18, 12], '', 'liquid', { density: 312, cond: 12, cap: 1.5 }),
  E(CUSL, '황산구리 용액', [24, 170, 236], '', 'liquid', { density: 110, cond: 60, cap: 4.0 }),
  E(MPLS, '녹은 플라스틱', [236, 120, 150], '', 'liquid', { density: 90, temp: 200, cond: 3, cap: 2.0, ign: 350 }),
  E(LGAL, '액체 갈륨', [190, 196, 214], '', 'liquid', { density: 609, temp: 40, cond: 40, cap: 2.4 }),
  E(ACET, '아세틸렌', [212, 210, 236], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(CO, '일산화탄소', [62, 66, 80], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(H2S, '황화수소', [196, 206, 130], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(ARGN, '아르곤', [150, 140, 190], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(RADN, '라돈', [120, 170, 130], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(GSVP, '휘발유 증기', [176, 156, 112], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(BRVP, '브로민 증기', [212, 112, 64], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(LMST, '석회암', [206, 198, 176], '', 'solid', { density: 271, cond: 25, cap: 2.2 }),
  E(OBSD, '흑요석', [34, 26, 44], '', 'solid', { density: 240, cond: 12, cap: 2.0 }),
  E(PLAS, '플라스틱', [226, 92, 130], '', 'solid', { density: 95, cond: 4, cap: 1.9, ign: 350 }),
  E(COTN, '솜', [248, 248, 252], '', 'solid', { density: 15, cond: 2, cap: 1.3, ign: 255 }),
  E(GALL, '갈륨', [168, 178, 204], '', 'electronic', { density: 591, cond: 40, cap: 2.4 }),
  E(TITN, '티타늄', [146, 146, 156], '', 'electronic', { density: 451, cond: 22, cap: 2.4 }),
  E(EMBR, '불티', [255, 200, 120], '', 'energy', { density: 1, life: 0, temp: 600, cond: 30, cap: 0.3 }),
  E(ALGA, '해조류', [52, 132, 96], '', 'solid', { density: 100, cond: 12, cap: 3.0 }),
  E(IVY, '덩굴', [44, 120, 40], '', 'solid', { density: 70, cond: 10, cap: 2.5, ign: 260, life: 200 }),
  E(FAN, '선풍기', [150, 186, 200], '', 'device', { density: 0, cond: 10, cap: 1.0 }),
  E(MAGT, '자석', [180, 40, 52], '', 'device', { density: 750, cond: 10, cap: 0.6 }),
  // ── 12/27 다섯째 ──
  E(KNO3, '질산칼륨', [236, 234, 222], '', 'powder', { density: 211, cond: 8, cap: 2.0 }),
  E(CACL, '염화칼슘', [244, 240, 232], '', 'powder', { density: 215, cond: 8, cap: 1.4 }),
  E(KMNO, '과망간산칼륨', [86, 26, 92], '', 'powder', { density: 270, cond: 8, cap: 2.0 }),
  E(ACTC, '활성탄', [30, 30, 34], '', 'powder', { density: 50, cond: 6, cap: 0.5, ign: 450 }),
  E(GLYC, '글리세린', [226, 232, 222], '', 'liquid', { density: 126, cond: 20, cap: 3.0, ign: 370 }),
  E(ACTN, '아세톤', [220, 234, 246], '', 'liquid', { density: 78, cond: 15, cap: 1.7, ign: 465 }),
  E(HONY, '꿀', [222, 152, 36], '', 'liquid', { density: 142, cond: 40, cap: 3.2 }),
  E(O3, '오존', [150, 186, 250], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(NO2, '이산화질소', [150, 66, 28], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(F2, '플루오린', [226, 232, 140], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(N2O, '아산화질소', [206, 212, 226], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(XE, '크세논', [160, 168, 196], '', 'gas', { density: 0, cond: 1, cap: 0.3 }),
  E(STYR, '스티로폼', [246, 246, 240], '', 'solid', { density: 15, cond: 1, cap: 0.1, ign: 490 }),
  E(CORK, '코르크', [176, 128, 80], '', 'solid', { density: 24, cond: 2, cap: 0.4, ign: 300 }),
  E(CERA, '세라믹', [226, 218, 200], '', 'solid', { density: 390, cond: 8, cap: 3.0 }),
  E(QRTZ, '석영', [236, 230, 238], '', 'solid', { density: 265, cond: 12, cap: 2.0 }),
  E(NICK, '니켈', [170, 166, 150], '', 'electronic', { density: 891, cond: 60, cap: 3.9 }),
  E(TIN, '주석', [196, 196, 188], '', 'electronic', { density: 729, cond: 45, cap: 1.7 }),
  E(PLAT, '백금', [208, 210, 214], '', 'electronic', { density: 2145, cond: 50, cap: 2.9 }),
  E(BISM, '비스무트', [196, 184, 196], '', 'electronic', { density: 978, cond: 8, cap: 1.2 }),
  E(NCEL, '면화약', [236, 230, 206], '', 'solid', { density: 20, cond: 2, cap: 0.3, ign: 170 }),
  E(FISH, '물고기', [236, 132, 52], '', 'powder', { density: 105, cond: 10, cap: 3.5 }),
  E(BAMB, '대나무', [128, 170, 70], '', 'solid', { density: 70, cond: 8, cap: 1.7, ign: 300, life: 90 }),
  E(MUSH, '버섯', [236, 228, 210], '', 'solid', { density: 60, cond: 10, cap: 2.5, ign: 260 }),
  E(LASR, '레이저', [150, 30, 40], '', 'device', { density: 0, cond: 10, cap: 1.0 }),
  E(PUMP, '펌프', [80, 104, 136], '', 'device', { density: 0, cond: 10, cap: 1.0 }),
  E(KMNS, '과망간산칼륨 용액', [150, 40, 160], '', 'liquid', { density: 100, cond: 60, cap: 4.0 }),
  E(ACVP, '아세톤 증기', [196, 212, 224], '', 'gas', { density: 0, cond: 2, cap: 0.3 }),
  E(XEFL, '플루오린화 크세논', [246, 246, 250], '', 'powder', { density: 443, cond: 5, cap: 1.0 }),
];

export const ELEMENT_BY_ID = new Map(ELEMENTS.map((e) => [e.eid, e]));
export const ELEMENT_BY_KEY = new Map(ELEMENTS.filter((e) => e.key).map((e) => [e.key, e]));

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
/** 모든 기체(기체 단계는 이 목록의 칸 수로 건너뛸지 정한다). */
export const GAS_LIST = [OXYGEN, STEAM, SMOKE, HYDR, NITR, CO2, METH, CL2, SO2, HELI, AMMO, PROP, NEON, IODV,
  ACET, CO, H2S, ARGN, RADN, GSVP, BRVP, O3, NO2, F2, N2O, XE, ACVP];
for (const v of GAS_LIST) IS_GAS[v] = 1;
for (const v of [WATER, OIL, LAVA, ACID, LN2, MOLT, ETOH, HG, MUD, LWAX, SYRP, PERX, BLCH, LOX, NITG,
  VNGR, GASO, BROM, CUSL, MPLS, LGAL, GLYC, ACTN, HONY, KMNS]) IS_LIQUID[v] = 1;
for (const v of [SAND, ASH, SALT, GUNP, ICE, SNOW, NA, CEMT, SEED, RUST, THRM, SOIL, SULF, MAGN, KAL, PHOS,
  SODA, SUGR, LIME, IODN, LITH, YEST, CAC2, CUSO, FLOR, ZINC, FEPW, AMNT, FWRK, CESM,
  KNO3, CACL, KMNO, ACTC, XEFL, STYR, CORK]) IS_GRAV[v] = 1;
/** 물에 뜨는 고체 조각(스티로폼·코르크): 비스듬히 미끄러지지 않고 곧게 떨어져 모양을 지키며, 액체 속에서는 떠오르고 수면 위로는 안 튀어 오른다. */
export const IS_FLOATER = new Uint8Array(256);
IS_FLOATER[STYR] = 1; IS_FLOATER[CORK] = 1;
// 기체 밀도(공기 = 1). 가벼운 기체는 무거운 기체 위로 올라가고, 1.3보다 무거운 기체는 가라앉는다.
export const GAS_DENS = new Float32Array(256).fill(1);
for (const [v, d] of [[HYDR, 0.07], [HELI, 0.14], [METH, 0.55], [STEAM, 0.6], [SMOKE, 0.9], [NITR, 0.97],
  [OXYGEN, 1.1], [CO2, 1.52], [SO2, 2.26], [CL2, 2.49],
  [AMMO, 0.59], [NEON, 0.70], [PROP, 1.52], [IODV, 8.8],
  [ACET, 0.91], [CO, 0.97], [H2S, 1.19], [ARGN, 1.38], [RADN, 7.7], [GSVP, 3.4], [BRVP, 5.5],
  [O3, 1.66], [NO2, 1.58], [F2, 1.31], [N2O, 1.53], [XE, 4.56], [ACVP, 2.0]]) GAS_DENS[v] = d;
export const HEAVY_GAS_DENS = 1.3;
// 전기가 통하는 금속(life = 스파크 뒤 쉬는 틱)
export const IS_CONDUCTOR = new Uint8Array(256);
for (const v of [WIRE, METL, GOLD, LEAD, ALUM, HG, TUNG, SILV, GRPH, GALL, LGAL, TITN, NICK, TIN, PLAT]) IS_CONDUCTOR[v] = 1;
// 장치: 그 자리에 고정되고 다른 반응에 쓰이지 않는다
export const IS_DEVICE = new Uint8Array(256);
for (const v of [HEAT, COOL, CLNE, VOID, FAN, MAGT, LASR, PUMP]) IS_DEVICE[v] = 1;
export const HEATER_TEMP = 500;
export const COOLER_TEMP = -100;

// 옆 메뉴 탭(지우개는 탭과 상관없이 맨 앞)
/** 녹은 금속(MOLT)의 life 번호 → 굳으면 될 원소. */
export const MOLT_SOLID = [METL, WIRE, GOLD, LEAD, ALUM, SILV, TUNG, RUST, TITN, ZINC, NICK, TIN, PLAT, BISM];
/** 비스무트의 life: 녹았다가 굳으면 1(겉에 산화막이 생겨 무지갯빛 계단 결정). */
export const BISM_CRYSTAL = 1;
/** 액체가 얼어 흐르지 않게 되는 온도(실제 어는점, 수용액은 묽은 용액 기준). 없으면 얼지 않음. */
export const FREEZE_PT = new Float32Array(256).fill(-1e9);
for (const [v, t] of [[OIL, -20], [ACID, -30], [ETOH, -114], [HG, -39], [MUD, 0], [SYRP, -5],
  [PERX, -25], [BLCH, -10], [NITG, 13], [LOX, -218], [LN2, -210], [VNGR, -2], [BROM, -7], [CUSL, -2],
  [ACTN, -95], [KMNS, -1]]) FREEZE_PT[v] = t;
/** 종이 life 2: 아이오딘에 닿아 녹말이 검푸르게 물듦. */
export const IODINE_STAIN = 2;
/** 수은의 life: 금을 녹여 아말감이 되면 1. */
export const AMALGAM = 1;
/** 종이의 life: 물에 젖으면 1(타지 않음, 100°C 넘으면 마름). */
export const WET_PAPER = 1;
/** 철가루의 life: 1 = 자석에 붙음, 2 = 자력에 끌려가는 중. 0이 아니면 가루 낙하 단계가 건너뛴다. */
export const FEPW_HELD = 1, FEPW_LIFTED = 2;

export const PALETTE_GROUPS = [
  ['가루', [SAND, SALT, ASH, SNOW, SOIL, CEMT, RUST, SULF, MAGN, NA, KAL, LITH, CESM, PHOS, SODA, SUGR, LIME, IODN,
    CAC2, CUSO, FLOR, ZINC, FEPW, KNO3, CACL, KMNO, ACTC, XEFL]],
  ['액체', [WATER, OIL, ACID, LAVA, LN2, LOX, MOLT, ETOH, HG, MUD, LWAX, SYRP, PERX, BLCH, VNGR, GASO, BROM, CUSL,
    MPLS, LGAL, GLYC, ACTN, HONY, KMNS]],
  ['기체', [OXYGEN, HYDR, NITR, CO2, STEAM, SMOKE, METH, PROP, CL2, SO2, HELI, NEON, AMMO, IODV, ACET, CO, H2S,
    ARGN, RADN, GSVP, BRVP, O3, NO2, F2, N2O, XE, ACVP]],
  ['고체', [STONE, WOOD, ICE, GLAS, COAL, GRPH, BRCK, DIAM, PAPR, WAX, RUBR, DICE, SPNG, LMST, OBSD, PLAS, COTN, STYR, CORK, CERA, QRTZ]],
  ['금속', [METL, WIRE, GOLD, SILV, LEAD, ALUM, TUNG, GALL, TITN, NICK, TIN, PLAT, BISM, BATT, SPRK]],
  ['불·폭발', [FIRE, TNT, NITG, GUNP, THRM, AMNT, FWRK, NCEL, EMBR, URAN, NEUT]],
  ['생물', [PLNT, SEED, MOSS, YEST, FUNG, ALGA, IVY, FISH, BAMB, MUSH]],
  ['장치', [HEAT, COOL, CLNE, VOID, FAN, MAGT, LASR, PUMP]],
];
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
