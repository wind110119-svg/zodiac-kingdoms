// 遊戲數值與內容資料。平衡調整以這個檔案為主。
export const VERSION = 1;
export const DAY_SECONDS = 20;       // 1 倍速時一天的秒數
export const STEP = 0.1;             // 模擬步長（天）
export const SEASON_DAYS = 20;
export const YEAR_DAYS = 80;
export const SEASONS = ['春', '夏', '秋', '冬'];

export const GOODS = {
  wheat:   { n: '小麥', p: 2, raw: 1 },
  fish:    { n: '魚',   p: 4, raw: 1, food: 1 },
  cotton:  { n: '棉花', p: 4, raw: 1 },
  wood:    { n: '木材', p: 2, raw: 1 },
  stone:   { n: '石材', p: 4, raw: 1 },
  clay:    { n: '黏土', p: 3, raw: 1 },
  iron:    { n: '鐵礦', p: 5, raw: 1 },
  bread:   { n: '麵包', p: 5, food: 1 },
  plank:   { n: '木板', p: 5 },
  brick:   { n: '磚塊', p: 7 },
  tool:    { n: '工具', p: 14 },
  weapon:  { n: '兵器', p: 16 },
  cloth:   { n: '布料', p: 10 },
  clothes: { n: '衣服', p: 20 },
};
export const GOOD_KEYS = Object.keys(GOODS);

export const TERRAIN = {
  plain:  { n: '平原', speed: 1,   def: 0,    spec: ['wheat', 'cotton'] },
  forest: { n: '森林', speed: 0.7, def: 0.15, spec: ['wood'] },
  hill:   { n: '丘陵', speed: 0.6, def: 0.25, spec: ['stone', 'iron'] },
  coast:  { n: '沿海', speed: 1,   def: 0,    spec: ['fish', 'clay'] },
};

// 全國人口解鎖門檻
export const TIERS = [0, 200, 1000, 3000, 7000];
export const tierPop = (t) => TIERS[t].toLocaleString();
export const TIER_NEWS = [
  '',
  '磚塊、工具、兵器、兵營，以及運輸與貿易',
  '布料、衣服、自動發展，建築可升到 3 級',
  '廟宇、進階城牆，建築可升到 4 級',
  '首都可升到 5 級，並可建造奇觀',
];

// cat: 建造選單分類；cost.gold 為金幣；tier 為解鎖階段；w 為所需工人
export const BUILDINGS = {
  house:    { n: '房屋', cat: 'live', cost: { gold: 10, plank: 10 }, days: 4, tier: 0, w: 0, max: 4, d: '讓更多人住進城裡' },
  wheat:    { n: '小麥田', cat: 'food', cost: { gold: 30, wood: 10 }, days: 3, tier: 0, w: 6, max: 3, out: 'wheat', d: '種植小麥，要送進麵包坊才能吃' },
  fishery:  { n: '漁場', cat: 'food', cost: { gold: 35, wood: 10 }, days: 3, tier: 0, w: 6, max: 3, out: 'fish', spec: 1, d: '捕魚，可以直接食用' },
  bakery:   { n: '麵包坊', cat: 'food', cost: { gold: 30, wood: 15 }, days: 4, tier: 0, w: 6, max: 3, out: 'bread', in: { wheat: 1 }, rate: 2, d: '把小麥做成麵包' },
  lumber:   { n: '伐木場', cat: 'raw', cost: { gold: 40 }, days: 3, tier: 0, w: 6, max: 3, out: 'wood', d: '砍伐木材' },
  quarry:   { n: '採石場', cat: 'raw', cost: { gold: 50, plank: 8 }, days: 5, tier: 0, w: 8, max: 3, out: 'stone', spec: 1, d: '開採石材，用於城牆與箭塔' },
  claypit:  { n: '黏土坑', cat: 'raw', cost: { gold: 45, plank: 6 }, days: 4, tier: 0, w: 6, max: 3, out: 'clay', spec: 1, d: '挖掘黏土，供磚窯使用' },
  mine:     { n: '鐵礦場', cat: 'raw', cost: { gold: 60, plank: 10 }, days: 6, tier: 0, w: 8, max: 3, out: 'iron', spec: 1, d: '開採鐵礦，供工具坊與兵器坊使用' },
  cotton:   { n: '棉花田', cat: 'raw', cost: { gold: 40, plank: 6 }, days: 4, tier: 1, w: 6, max: 3, out: 'cotton', spec: 1, d: '種植棉花，供織布坊使用' },
  sawmill:  { n: '鋸木廠', cat: 'make', cost: { gold: 30, wood: 15 }, days: 4, tier: 0, w: 6, max: 3, out: 'plank', in: { wood: 1 }, rate: 2, d: '把木材鋸成木板' },
  kiln:     { n: '磚窯', cat: 'make', cost: { gold: 60, plank: 15 }, days: 5, tier: 1, w: 8, max: 3, out: 'brick', in: { clay: 1 }, rate: 2, d: '把黏土燒成磚塊' },
  toolshop: { n: '工具坊', cat: 'make', cost: { gold: 80, plank: 20 }, days: 6, tier: 1, w: 8, max: 3, out: 'tool', in: { iron: 1, wood: 1 }, rate: 1, d: '鐵礦加木材做成工具' },
  smith:    { n: '兵器坊', cat: 'make', cost: { gold: 90, plank: 20 }, days: 6, tier: 1, w: 8, max: 3, out: 'weapon', in: { iron: 1, wood: 1 }, rate: 1, d: '鐵礦加木材打造兵器' },
  weaver:   { n: '織布坊', cat: 'make', cost: { gold: 100, plank: 20, brick: 10 }, days: 6, tier: 2, w: 8, max: 3, out: 'cloth', in: { cotton: 1 }, rate: 1, d: '把棉花織成布料' },
  tailor:   { n: '裁縫鋪', cat: 'make', cost: { gold: 120, plank: 20, brick: 10 }, days: 6, tier: 2, w: 8, max: 3, out: 'clothes', in: { cloth: 1 }, rate: 1, d: '把布料做成衣服' },
  market:   { n: '市集', cat: 'public', cost: { gold: 90, plank: 20 }, days: 6, tier: 1, w: 8, max: 3, d: '收取商稅，每級可開 1 條對外商路' },
  post:     { n: '驛站', cat: 'public', cost: { gold: 60, plank: 15 }, days: 5, tier: 1, w: 6, max: 3, d: '每級增加 1 支運輸商隊' },
  store:    { n: '倉庫', cat: 'public', cost: { gold: 40, plank: 15 }, days: 4, tier: 0, w: 2, max: 3, d: '每級讓每種物資多存 150' },
  garden:   { n: '園林', cat: 'public', cost: { gold: 40, wood: 10 }, days: 3, tier: 0, w: 0, max: 1, d: '治安 +2，同街區有房屋時再 +1' },
  yamen:    { n: '衙門', cat: 'public', cost: { gold: 90, plank: 20 }, days: 6, tier: 1, w: 6, max: 3, one: 1, d: '每級治安 +6，每城限 1 座' },
  temple:   { n: '廟宇', cat: 'public', cost: { gold: 300, plank: 40, brick: 40 }, days: 12, tier: 3, w: 8, max: 1, one: 1, d: '治安 +10、人口成長 +10%，每城限 1 座' },
  wonder:   { n: '生肖天壇', cat: 'public', cost: { gold: 6000, plank: 200, brick: 300, stone: 300, tool: 60 }, days: 120, tier: 4, w: 40, max: 1, one: 1, big: 1, d: '全島唯一的奇觀，占一整個街區。完成後治安 +15' },
  barracks: { n: '步兵營', cat: 'army', cost: { gold: 80, plank: 20 }, days: 6, tier: 1, w: 4, max: 4, unit: 'inf', d: '容納並訓練步兵，步兵剋騎兵' },
  archery:  { n: '弓兵營', cat: 'army', cost: { gold: 80, plank: 25 }, days: 6, tier: 1, w: 4, max: 4, unit: 'arc', d: '容納並訓練弓兵，弓兵剋步兵' },
  stable:   { n: '騎兵營', cat: 'army', cost: { gold: 110, plank: 25 }, days: 7, tier: 1, w: 4, max: 4, unit: 'cav', d: '容納並訓練騎兵，騎兵剋弓兵' },
};
export const CATS = { live: '房屋', food: '食物', raw: '原料', make: '加工', public: '公共', army: '軍事' };

export const LEVEL_OUT = [0, 1, 1.6, 2.3, 3];
export const HOUSE_CAP = [0, 40, 70, 110, 160];
export const HALL_HOUSING = [0, 120, 160, 220, 300, 400];
export const CAMP_CAP = [0, 50, 90, 140, 200];
export const UPKEEP = { default: 0.06, house: 0, garden: 0.03, barracks: 0.3, archery: 0.3, stable: 0.4, temple: 0.8, yamen: 0.4, wonder: 3 };

// 市政廳升級：城市範圍與等級上限
export const HALL_UP = [null, null,
  { gold: 200, goods: { plank: 40 }, pop: 200, tier: 0, days: 10 },
  { gold: 700, goods: { plank: 80, brick: 60 }, pop: 600, tier: 1, days: 16 },
  { gold: 2000, goods: { plank: 150, brick: 150, tool: 25 }, pop: 1300, tier: 2, days: 24 },
  { gold: 5000, goods: { plank: 250, brick: 250, tool: 50, clothes: 40 }, pop: 2200, tier: 4, days: 40, capital: 1 },
];
export const WALL_HP = [0, 160, 320, 560, 900, 1300];
export const WALL_UP = [null, null,
  { gold: 100, goods: { stone: 40 }, tier: 0, days: 8 },
  { gold: 300, goods: { stone: 90 }, tier: 1, days: 12 },
  { gold: 800, goods: { stone: 180, brick: 60 }, tier: 3, days: 18 },
  { gold: 1600, goods: { stone: 300, brick: 120 }, tier: 3, days: 24 },
];
export const TOWER_SLOTS = 12;
export const TOWER_OPEN = [0, 4, 6, 8, 12, 12];
export const TOWER_UP = [null,
  { gold: 60, goods: { stone: 15, plank: 10 }, tier: 0, days: 5 },
  { gold: 120, goods: { stone: 30, plank: 15 }, tier: 1, days: 6 },
  { gold: 260, goods: { stone: 50, brick: 25 }, tier: 3, days: 8 },
];
export const TOWER_DMG = [0, 1.8, 3.2, 5.2]; // 每天擊倒的士兵數

export const UNITS = {
  inf: { n: '步兵', camp: 'barracks', gold: 2,   weapon: 0.15, speed: 1,    wall: 0.055, beats: 'cav' },
  arc: { n: '弓兵', camp: 'archery',  gold: 2.5, weapon: 0.15, speed: 1,    wall: 0.03,  beats: 'inf' },
  cav: { n: '騎兵', camp: 'stable',   gold: 4,   weapon: 0.25, speed: 1.3,  wall: 0.025, beats: 'arc' },
};
export const UKEYS = ['inf', 'arc', 'cav'];
export const COUNTER = 1.3, COUNTERED = 0.8;

export const RULES = {
  tax: 3.2,               // 每 100 人每天金幣
  taxRate: { low: [0.7, 8, '輕稅'], mid: [1, 0, '一般'], high: [1.3, -14, '重稅'] },
  food: 1,                // 每 100 人每天
  growth: 0.42,              // 100 人的城每天增加人數，隨人口的 0.4 次方增加
  troopShare: 0.2,
  overCap: 2.5,
  soldierPay: 0.02,
  salary: 0.35,
  distTax: 0.08, distMax: 0.4,
  adminStep: 0.05, adminFree: 3,
  store: 200,
  buy: 1.6, sell: 0.4,
  capBonus: 0.2,
  maxGenerals: 6,
  containOn: 0.4, containOff: 0.35, containDays: 160, containCool: 240,
  marchSpeed: 6, caravanSpeed: 6, caravanLoad: 40,
  captiveDays: 80, hurtDays: 20,
  autoSpeed: 0.7, autoTax: 0.9,
};

// 國家與將領加成使用同一組代號，同一項合計上限 20%
export const EFFECTS = {
  tax: '稅收', build: '建造速度', grow: '人口成長', farm: '小麥產量', fish: '漁獲', industry: '加工產量', mine: '石材與鐵礦產量', wood: '木材產量',
  trade: '貿易收入', recruit: '徵兵成本', inf: '步兵攻擊', arc: '弓兵攻擊', cav: '騎兵攻擊', atk: '全軍攻擊', def: '守方防禦',
  siege: '破壞城牆', march: '行軍速度', cavspd: '騎兵速度', ration: '軍隊糧耗', eat: '人口糧耗', order: '治安', dist: '距離稅損', tower: '箭塔傷害',
};

export const NATIONS = {
  ox:      { ch: '牛', n: '牛國', color: '#4c5fb5', dark: '#2f3d80', title: '農業之國', fx: { farm: 0.125, ration: -0.05, march: -0.075 }, startGold: 1,
             pro: ['小麥產量 +12.5%', '軍隊糧耗 −5%'], con: ['行軍速度 −7.5%'], tip: '糧食穩定，適合第一次玩', cities: ['牧原', '犁丘', '厚土', '青牯', '耕山'], fav: 'inf' },
  tiger:   { ch: '虎', n: '虎國', color: '#e5761b', dark: '#a34a08', title: '步兵之國', fx: { inf: 0.1, siege: 0.05, tax: -0.05 }, startGold: 1,
             pro: ['步兵攻擊 +10%', '破壞城牆 +5%'], con: ['稅收 −5%'], tip: '攻城有力，但要多留意財政', cities: ['嘯林', '伏岡', '斑城', '王嶺', '震谷'], fav: 'inf' },
  horse:   { ch: '馬', n: '馬國', color: '#b0262f', dark: '#74131b', title: '騎兵之國', fx: { cav: 0.1, cavspd: 0.075, arc: -0.075 }, startGold: 1,
             pro: ['騎兵攻擊 +10%', '騎兵速度 +7.5%'], con: ['弓兵攻擊 −7.5%'], tip: '調動最快，擅長野戰', cities: ['驪原', '奔川', '踏雪', '長韁', '風驛'], fav: 'cav' },
  rooster: { ch: '雞', n: '雞國', color: '#d9a90c', dark: '#8f6c00', title: '弓兵之國', fx: { arc: 0.1, cav: -0.075 }, scout: 1, startGold: 1,
             pro: ['弓兵攻擊 +10%', '提早發現來犯敵軍'], con: ['騎兵攻擊 −7.5%'], tip: '守城穩健，敵人難以偷襲', cities: ['曙城', '啼曉', '金翎', '朝鳴', '丹冠'], fav: 'arc' },
  pig:     { ch: '豬', n: '豬國', color: '#d4568f', dark: '#8e2c5a', title: '貿易之國', fx: { trade: 0.125, eat: 0.05 }, startGold: 1.1,
             pro: ['貿易收入 +12.5%', '起始金幣 +10%'], con: ['人口糧耗 +5%'], tip: '靠買賣補足缺少的物資', cities: ['豐倉', '福田', '圓滿', '裕港', '聚寶'], fav: 'arc' },
};
export const NATION_KEYS = Object.keys(NATIONS);
export const NEUTRAL_COLOR = '#7d858c';
export const NEUTRAL_NAMES = ['雲岫', '石門', '白沙', '竹溪', '望海', '落霞', '松風', '古渡', '赤岩', '清泉', '月牙', '寒水', '柳塘', '平湖', '鳴沙', '翠屏'];

// 戰鬥中施放的技能。val 會併入 20% 上限；instant 為立即效果。
export const ACTIVES = {
  infUp:  { n: '步陣齊進', d: '步兵攻擊 +15%，持續 1 天', fx: { inf: 0.15 }, dur: 10, cd: 30 },
  arcUp:  { n: '萬箭齊發', d: '弓兵攻擊 +15%，持續 1 天', fx: { arc: 0.15 }, dur: 10, cd: 30 },
  cavUp:  { n: '鐵騎衝鋒', d: '騎兵攻擊 +15%，持續 1 天', fx: { cav: 0.15 }, dur: 10, cd: 30 },
  guard:  { n: '堅守不退', d: '我軍防禦 +15%，持續 1 天', fx: { guard: 0.15 }, dur: 10, cd: 30 },
  rally:  { n: '重整旗鼓', d: '立刻讓 6% 受傷士兵歸隊', heal: 0.06, cd: 35 },
  ram:    { n: '衝車破門', d: '立刻打掉城牆 8% 耐久；野戰時改為全軍攻擊 +8%', ram: 0.08, fx: { atk: 0.08 }, dur: 10, cd: 35 },
  // 專屬技能
  oxWall: { n: '九牛不動', d: '我軍防禦 +18%，持續 1.5 天', fx: { guard: 0.18 }, dur: 15, cd: 35, u: 1 },
  oxHerd: { n: '火牛陣', d: '立刻擊倒敵軍 5%，並打亂敵陣，敵方攻擊 −8% 持續 0.5 天', hit: 0.05, foe: { atk: -0.08 }, dur: 5, cd: 40, u: 1 },
  tgRoar: { n: '虎嘯山林', d: '敵方攻擊 −12%，持續 1 天', foe: { atk: -0.12 }, dur: 10, cd: 35, u: 1 },
  tgRend: { n: '裂城爪', d: '立刻打掉城牆 14% 耐久；野戰時擊倒敵軍 4%', ram: 0.14, hitField: 0.04, cd: 40, u: 1 },
  hsStorm:{ n: '千里奔襲', d: '騎兵攻擊 +18%，並立刻擊倒敵軍 2%', fx: { cav: 0.18 }, hit: 0.02, dur: 10, cd: 35, u: 1 },
  hsRing: { n: '回馬槍', d: '立刻擊倒敵軍 5%', hit: 0.05, cd: 35, u: 1 },
  rsDawn: { n: '一鳴驚曉', d: '全軍攻擊 +12%，持續 1 天', fx: { atk: 0.12 }, dur: 10, cd: 35, u: 1 },
  rsRain: { n: '金翎箭雨', d: '弓兵攻擊 +18%，並立刻擊倒敵軍 2%', fx: { arc: 0.18 }, hit: 0.02, dur: 10, cd: 35, u: 1 },
  pgFeast:{ n: '大宴三軍', d: '立刻讓 9% 受傷士兵歸隊', heal: 0.09, cd: 40, u: 1 },
  pgCharge:{ n: '野豬突進', d: '步兵攻擊 +15%，並打掉城牆 6% 耐久', fx: { inf: 0.15 }, ram: 0.06, dur: 10, cd: 35, u: 1 },
};

// [姓名, 類型(c內政/m作戰/b兼具), 政治, 統率, 武勇, 被動加成, 主動技能, 專屬稱號]
const G = {
  ox: [
    ['牟耕', 'c', 92, 40, 35, { farm: 0.08, grow: 0.06 }, null, '神農遺風'],
    ['黃犇', 'm', 35, 86, 94, { def: 0.08, inf: 0.05 }, 'oxWall', '鐵壁將軍'],
    ['田單角', 'b', 70, 88, 72, { atk: 0.05, build: 0.06 }, 'oxHerd', '火牛奇謀'],
    ['司牧遠', 'c', 88, 52, 40, { order: 5, eat: -0.05 }, null, '仁厚長者'],
    ['犁明', 'c', 78, 45, 38, { farm: 0.06, wood: 0.06 }, null, ''],
    ['青犢', 'c', 72, 50, 48, { build: 0.08, tax: 0.03 }, null, ''],
    ['石角', 'm', 32, 74, 84, { inf: 0.06, siege: 0.06 }, 'infUp', ''],
    ['牛大力', 'm', 25, 66, 90, { siege: 0.08 }, 'ram', ''],
    ['角金剛', 'm', 38, 78, 78, { def: 0.06 }, 'guard', ''],
    ['伍厚德', 'b', 74, 68, 60, { order: 4, ration: -0.06 }, 'rally', ''],
    ['駱原', 'b', 66, 70, 66, { farm: 0.05, march: 0.05 }, 'infUp', ''],
    ['耕四方', 'b', 70, 62, 70, { grow: 0.05, def: 0.05 }, 'guard', ''],
  ],
  tiger: [
    ['王嘯天', 'm', 45, 94, 92, { atk: 0.06, inf: 0.05 }, 'tgRoar', '山林之主'],
    ['班裂山', 'm', 28, 82, 97, { siege: 0.1 }, 'tgRend', '破城先鋒'],
    ['寅先生', 'c', 93, 60, 42, { tax: 0.08, order: 3 }, null, '虎帳謀主'],
    ['胡嵐', 'b', 80, 80, 68, { recruit: -0.08, inf: 0.05 }, 'infUp', '練兵名師'],
    ['金睛', 'c', 80, 55, 50, { mine: 0.08, tax: 0.03 }, null, ''],
    ['山君明', 'c', 76, 58, 45, { order: 5 }, null, ''],
    ['斑若', 'c', 74, 46, 52, { industry: 0.06, wood: 0.05 }, null, ''],
    ['伏虎', 'm', 34, 76, 86, { inf: 0.07 }, 'infUp', ''],
    ['虎賁', 'm', 30, 72, 89, { atk: 0.05 }, 'ram', ''],
    ['嘯風', 'b', 64, 80, 76, { march: 0.07 }, 'rally', ''],
    ['黃尾', 'b', 68, 70, 72, { build: 0.05, siege: 0.05 }, 'ram', ''],
    ['踞石', 'b', 72, 66, 68, { mine: 0.05, def: 0.06 }, 'guard', ''],
  ],
  horse: [
    ['馬追風', 'm', 42, 92, 93, { cav: 0.07, march: 0.05 }, 'hsStorm', '千里神駒'],
    ['驍長纓', 'm', 38, 85, 95, { atk: 0.06 }, 'hsRing', '無雙槍騎'],
    ['駱賓', 'c', 90, 50, 40, { trade: 0.08, build: 0.05 }, null, '驛路總管'],
    ['司馬韁', 'b', 84, 84, 62, { order: 4, ration: -0.07 }, 'rally', '軍政雙全'],
    ['白蹄', 'c', 77, 48, 52, { tax: 0.05, grow: 0.04 }, null, ''],
    ['草原青', 'c', 74, 52, 46, { farm: 0.07 }, null, ''],
    ['騏文', 'c', 80, 44, 38, { industry: 0.05, order: 3 }, null, ''],
    ['赤驥', 'm', 32, 78, 87, { cav: 0.06 }, 'cavUp', ''],
    ['烏騅', 'm', 30, 74, 90, { cav: 0.05, atk: 0.03 }, 'cavUp', ''],
    ['踏燕', 'b', 66, 82, 75, { march: 0.08 }, 'rally', ''],
    ['驛千里', 'b', 70, 72, 64, { trade: 0.05, march: 0.05 }, 'cavUp', ''],
    ['奔雷', 'b', 64, 70, 76, { wood: 0.05, cav: 0.05 }, 'cavUp', ''],
  ],
  rooster: [
    ['司晨', 'b', 82, 86, 64, { arc: 0.06, order: 3 }, 'rsDawn', '報曉軍師'],
    ['金羽', 'm', 40, 90, 88, { arc: 0.08 }, 'rsRain', '百步穿楊'],
    ['冠文', 'c', 94, 48, 30, { tax: 0.07, build: 0.06 }, null, '百官之首'],
    ['鳳來儀', 'c', 88, 56, 44, { order: 6, grow: 0.04 }, null, '百姓歸心'],
    ['黎明', 'c', 78, 50, 42, { farm: 0.05, order: 3 }, null, ''],
    ['彩翎', 'c', 75, 46, 46, { industry: 0.07 }, null, ''],
    ['鐵喙', 'm', 30, 76, 88, { arc: 0.05, atk: 0.03 }, 'arcUp', ''],
    ['丹爪', 'm', 34, 72, 86, { atk: 0.05 }, 'arcUp', ''],
    ['高鳴', 'm', 44, 82, 74, { def: 0.08 }, 'guard', ''],
    ['霜翅', 'b', 65, 78, 80, { arc: 0.06 }, 'rally', ''],
    ['雄飛', 'b', 68, 72, 70, { tax: 0.03, arc: 0.05 }, 'arcUp', ''],
    ['曉霞', 'b', 74, 68, 62, { trade: 0.05, def: 0.05 }, 'guard', ''],
  ],
  pig: [
    ['朱滿倉', 'c', 93, 44, 38, { trade: 0.075, tax: 0.05 }, null, '天下首富'],
    ['亥大廚', 'b', 78, 76, 66, { ration: -0.08, eat: -0.04 }, 'pgFeast', '三軍伙頭'],
    ['剛鬣', 'm', 26, 84, 96, { inf: 0.07, siege: 0.05 }, 'pgCharge', '獠牙猛將'],
    ['圓通', 'c', 86, 58, 36, { order: 5, trade: 0.05 }, null, '八面玲瓏'],
    ['福來', 'c', 80, 46, 40, { grow: 0.07 }, null, ''],
    ['金寶', 'c', 82, 40, 34, { tax: 0.05, industry: 0.03 }, null, ''],
    ['朱鐵牙', 'm', 28, 74, 88, { atk: 0.05 }, 'infUp', ''],
    ['拱山', 'm', 24, 70, 91, { siege: 0.08 }, 'ram', ''],
    ['黑豚', 'm', 38, 78, 80, { def: 0.07 }, 'guard', ''],
    ['豕突', 'b', 62, 76, 84, { cav: 0.06 }, 'cavUp', ''],
    ['田肥', 'b', 72, 64, 62, { farm: 0.06, ration: -0.05 }, 'rally', ''],
    ['裕如', 'b', 76, 70, 58, { trade: 0.05, arc: 0.05 }, 'arcUp', ''],
  ],
};
export const TYPE_NAME = { c: '內政', m: '作戰', b: '兼具' };
export const GENERALS = Object.fromEntries(Object.entries(G).map(([k, list]) => [k, list.map((g, i) => ({
  i, n: g[0], type: g[1], pol: g[2], cmd: g[3], mig: g[4], fx: g[5], act: g[6], title: g[7],
}))]));

export const FOCUS = { balance: '均衡', food: '糧食', industry: '工業', army: '軍事' };
export const AGGR = {
  peace: { n: '和平', d: '敵國只占中立城市，被攻擊才反擊' },
  normal: { n: '一般', d: '敵國有明顯優勢時才進攻，也會談和' },
  war: { n: '好戰', d: '敵國經常進攻，並爭奪樞紐城市' },
};

export function fxText(k, v) {
  if (k === 'order') return `治安 ${v > 0 ? '+' : '−'}${Math.abs(v)}`;
  return `${EFFECTS[k]} ${v > 0 ? '+' : '−'}${+(Math.abs(v) * 100).toFixed(1)}%`;
}
