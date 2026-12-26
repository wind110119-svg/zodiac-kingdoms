// 引導目標：依序完成
import * as D from './data.js';
import * as K from './core.js';
import * as E from './econ.js';
const any = (S, f) => K.citiesOf(S, S.player).some(f), has = (S, t, n = 1) => K.citiesOf(S, S.player).reduce((a, c) => a + E.count(c, t), 0) >= n;
const N = (S) => K.nat(S, S.player);
export const GOALS = [
  ['蓋一座伐木場', (S) => has(S, 'lumber'), '木材用來做木板和蓋農田。伐木場只需要金幣。點「建造」，在「原料」分類選伐木場，再點城裡的空地。'],
  ['蓋出食物來源', (S) => has(S, 'wheat') || has(S, 'fishery'), '小麥要送進麵包坊做成麵包才能吃；沿海城市可以改蓋漁場，魚能直接食用。'],
  ['讓食物能自給', (S) => has(S, 'bakery') || has(S, 'fishery', 2), '每 100 人每天吃 1 份食物。麵包坊和小麥田蓋在同一個街區，產量多 10%。'],
  ['蓋一座鋸木廠', (S) => has(S, 'sawmill'), '把木材鋸成木板，房屋和多數建築都需要木板。'],
  ['蓋兩棟房屋', (S) => has(S, 'house', 2), '每棟房屋可住 40 人。人口越多，稅收越高。'],
  ['人口達到 150', (S) => K.natPop(S, S.player) >= 150, '保持食物充足、房屋有空位、治安良好，人口就會增加。可以用快轉加速。'],
  [`人口達到 ${D.tierPop(1)}`, (S) => N(S).tier >= 1, `達到 ${D.tierPop(1)} 人會開放磚塊、工具、兵器、兵營、運輸和貿易。`],
  ['市政廳升到 2 級', (S) => any(S, (c) => c.lvl >= 2), '點城中央的市政廳升級。城牆會往外擴，空地變多。'],
  ['蓋一座市集', (S) => has(S, 'market'), '市集收取商稅，每級可開 1 條商路，把多的物資賣給別的城市。'],
  ['開一條商路', (S) => S.routes.some((r) => r.nat === S.player), '到「貿易」頁新增商路，把多的物資賣到價格高的城市。'],
  ['蓋一座兵營', (S) => has(S, 'barracks') || has(S, 'archery') || has(S, 'stable'), '步兵剋騎兵、騎兵剋弓兵、弓兵剋步兵。兵營決定能養多少兵。'],
  ['招募第二位將領', (S) => K.onField(N(S)).length >= 2, '到「將領」頁招募。內政型適合當市長，作戰型適合帶兵。'],
  ['擁有 60 名士兵', (S) => K.troops(S, S.player) >= 60, '到「軍事」頁徵兵。徵兵需要兵器，可以自己生產，也可以向市場買。'],
  ['占領第二座城', (S) => K.citiesOf(S, S.player).length >= 2, '在地圖點相鄰的灰旗城市出征。先挑不是樞紐、守軍少的城市。'],
  [`全國人口達到 ${D.tierPop(2)}`, (S) => N(S).tier >= 2, '新城市可以生產主城缺少的物資，設定最低庫存就會自動運送。'],
  ['供應衣服給城市', (S) => has(S, 'tailor') || any(S, (c) => c.stock.clothes > 5), '市政廳 3 級以上的城市需要衣服，缺少時治安和稅收會下降。'],
  ['占領樞紐城市', (S) => any(S, (c) => c.hub), '有黃色菱形的城市是樞紐，占下它才能到達後方。'],
  [`全國人口達到 ${D.tierPop(3)}`, (S) => N(S).tier >= 3, '試著把建築升到 3 級，同樣的土地能養更多人。'],
  [`全國人口達到 ${D.tierPop(4)}`, (S) => N(S).tier >= 4, '達到後首都可以升到 5 級，並建造奇觀。'],
  ['首都升到 5 級', (S) => S.cities[N(S).capital].lvl >= 5, '首都的人口要達到 2,200 人。'],
  ['完成生肖天壇', (S) => !!N(S).wonder, '需要一整個空街區。先把磚塊、石材和工具存夠，必要時多蓋倉庫。'],
  ['經營你的國家', () => false, '主要目標都完成了，接下來按自己的步調經營。'],
];
export function currentGoal(S) { while (S.goal < GOALS.length - 1 && GOALS[S.goal][1](S)) S.goal++; return GOALS[S.goal]; }
