# 十二生肖國

手機直式的國家經營與戰略網頁遊戲。純 HTML/CSS/JavaScript，不需編譯；用任何靜態網頁伺服器開啟 `index.html` 即可。

- `js/data.js`：所有數值、國家、將領、建築資料
- `js/mapgen.js`：隨機大島
- `js/art-*.js`、`js/portraits.js`、`js/icons.js`：繪圖
- 字型：Huninn（粉圓）、LXGW WenKai TC（霞鶩文楷），皆為 SIL OFL 1.1，已裁切為遊戲用字

## 測試

- `node tests/rules.mjs`：規則檢查
- `node tests/sim.mjs 5 24 normal 2000`：無畫面自動模擬（局數、年數、侵略性、種子）
- `node tests/e2e.cjs`：手機畫面操作測試（需先在根目錄啟動 `python3 -m http.server 8123`）
