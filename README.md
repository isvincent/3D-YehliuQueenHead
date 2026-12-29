# 野柳女王頭 3D 互動導覽

走進用真實地形做成的野柳岬。看一顆石頭怎麼變成女王，練習拍出最美的側臉，再把票價、規定和交通一次弄清楚。

**線上瀏覽：<https://isvincent.github.io/3D-YehliuQueenHead/>**

![封面](icons/cover.jpg)

> 資料查核至 **2026 年 12 月 29 日**。票價、開放時間、公車和活動都可能調整，出發前請看[野柳地質公園官網](https://www.ylgeopark.org.tw)。這是獨立製作的教育導覽，不是官方網站。

## 內容

二十站、六十九段臺灣語音旁白，分布在五個 3D 場景。

| 站 | 場景 | 重點 |
|---|---|---|
| 序幕、女王 | 野柳岬 | 岬角全貌、女王頭的側臉、斷裂與命名、年齡推估、頸圍 |
| 位置、開車、一日遊 | 北海岸立體地圖 | 道路距離、開車路線、停車費試算、四種行程 |
| 岬角、一生、頸圍 | 地質實驗室 | 岩層抬升與侵蝕、蕈狀岩四階段、壺穴水槽、頸圍監測、搖晃臺 |
| 一區、二區、三區 | 野柳岬 | 俏皮公主、燭臺石、薑石、海膽化石、仙女鞋、象石、林添禎塑像、豆腐岩、蜂窩岩、燈杆 |
| 必拍 | 野柳岬 | 六個角度、四種光線，可以試拍、評分、存檔 |
| 票價、規範、公車 | 園區入口 | 票價計算機、八項規定與罰則、出發前檢查表、公車查詢 |
| 安全 | 野柳岬 | 紅線、越線示範、禁航區、大浪與休園、即時海況 |
| 漁港、廟會 | 野柳漁港 | 萬里蟹尺寸檢查、集魚燈、保安宮、神明淨港、過火 |
| 夜訪 | 野柳岬夜間 | 光影投影、2026 年活動紀錄 |
| 測驗 | 野柳岬 | 每次從十四題抽十題 |

## 操作

| 動作 | 電腦 | 手機、平板 |
|---|---|---|
| 旋轉 | 滑鼠左鍵拖曳 | 單指滑動 |
| 縮放 | 滾輪 | 雙指開合 |
| 平移 | 右鍵拖曳 | 雙指滑動 |
| 回到全景 | 右上角全景按鈕 | 同左 |
| 與人物、物品互動 | 點一下 | 同左 |
| 換段 | 左右方向鍵，或底部的石頭列 | 上一段、下一段，或底部的石頭列 |

- **自動導覽**：按「播放」，語音、鏡頭、場景動作和儀表板會一起往下走。
- **手動導覽**：隨時可以暫停，自己轉動視角，或從底部跳到任一站。

### 語音

使用瀏覽器內建的語音合成，預設選擇臺灣語音（例如 Windows 的 Hanhan、Yating，Apple 的美佳）。裝置沒有臺灣語音時會提示，可以在設定裡自行挑選。沒有語音功能時，改用字幕計時播放。

## 放上 GitHub Pages

1. 建立新的 repository，把這個資料夾裡的**所有檔案**（包含 `.nojekyll` 和 `.github`）上傳到 `main` 分支的根目錄。
2. 到 **Settings → Pages**，把 Source 設為 **GitHub Actions**。
3. 等 Actions 跑完，網址是 `https://你的帳號.github.io/repository名稱/`。

也可以把 Source 設為 **Deploy from a branch**，選 `main` 和 `/ (root)`。網站使用相對路徑，不需要建置。

`index.html` 裡的 `og:image` 和 `og:url` 預設寫成 `isvincent.github.io/3D-YehliuQueenHead`，這會影響社群分享的縮圖。repository 用別的名稱時，請改成實際網址。

## 在自己的電腦預覽

ES modules 不能直接雙擊 `index.html` 開啟，需要一個本機伺服器：

```
node tools/serve.mjs 5500
```

再開啟 <http://localhost:5500>。沒有 Node.js 的話，也可以用 `python -m http.server 5500`。

## 離線與安裝

第一次開啟後，Service Worker 會把全部檔案存起來，之後沒有網路也能使用（即時海況除外）。Chrome、Edge 可從網址列安裝；iPhone、iPad 用 Safari 的「加入主畫面」。

修改檔案後請執行 `python -X utf8 tools/release.py`。它會重做字型子集、更新離線快取版本，並打包到 `dist/`。需要 Python 3 與 `fonttools`、`brotli`。

## 檔案架構

```
index.html              首頁
manifest.webmanifest    PWA 設定
sw.js                   離線快取（由 release.py 產生）
css/                    core.css 共用版面、theme.css 本站配色
js/main.js              網站設定、資料來源、查核日期
js/content.js           二十站的旁白、鏡頭、儀表板與測驗
js/core/                共用引擎：舞台、導覽、介面、圖表、音效、物理、人物
js/scenes/              cape 野柳岬、lab 實驗室、gate 入口、map 地圖、harbor 漁港
data/                   地形高程、海岸線、步道、道路、衛星影像
vendor/                 Three.js、GSAP、Tone.js、Rapier（已內含，不連外部 CDN）
fonts/  icons/          字型子集、圖示與封面
tools/                  serve 預覽、release 打包、icons 圖示、bake 地形資料
.github/workflows/      GitHub Pages 自動部署
```

## 使用技術

- **Three.js**：3D 幾何、光源、陰影、鏡頭
- **GSAP**：鏡頭與場景動畫
- **Tone.js**：背景音樂與音效
- **Rapier**：壺穴小石子、搖晃臺的物理模擬
- **Web Speech API**：語音導覽

地圖站使用實際高程和衛星影像做成的立體模型，不是 CesiumJS 或 MapLibre，所以不需要金鑰，也能離線使用。

## 哪些是真實資料，哪些是示意

| 項目 | 說明 |
|---|---|
| 岬角地形、海岸線、步道、道路 | 來自公開的高程、衛星影像與開放街圖 |
| 女王頭 | 依照片輪廓製作，用 2024 年頸圍 116.59 公分校正。實際高度沒有可靠的公開數字，所以是推估 |
| 女王頭、俏皮公主、冰淇淋石、仙女鞋、豆腐岩、塑像 | 位置取自開放街圖 |
| 燭臺石、薑石、海膽化石、象石、花生石、地球石 | 放在所屬園區內，位置是示意 |
| 入口、漁港、保安宮、書店 | 配置與外觀是示意 |
| 公車到站看板 | 示範動畫，不是即時資料 |
| 海況與天氣 | Open-Meteo 模式估計值；連不上時會標示為示範數值 |
| 頸圍推算、搖晃臺 | 說明道理用，不是工程分析或預測 |

## 需要定期更新的內容

都在 `js/content.js`，查核日期在 `js/main.js`：

- 票價、開放時間（夏季延長的月份每年公告）
- 公車票價與停車費
- 女王頭最新頸圍（`js/scenes/lab.js` 的 `GIRTH`）
- 鐵塔拆除或重建的決定、步道封閉範圍
- 夜訪女王的日期與票價（2027 年尚未公布）
- 神明淨港的日期（2027 年元宵節是 2 月 20 日，時間待公告）

## 資料與授權

- 主要資料：野柳地質公園官網、北海岸及觀音山國家風景區管理處、新北市觀光旅遊網、新聞報導。完整清單在網站左上角的「關於」。
- 地圖資料 © OpenStreetMap 貢獻者（ODbL）
- 衛星影像：[Sentinel-2 cloudless](https://s2maps.eu)，EOX IT Services GmbH 製作，含修改過的 Copernicus Sentinel 資料（CC BY 4.0）
- 高程：AWS Terrain Tiles
- 海況與天氣：[Open-Meteo](https://open-meteo.com)（CC BY 4.0）
- 字型：Noto Sans TC（SIL OFL 1.1）
- 程式碼授權見 `LICENSE`，第三方函式庫授權見 `vendor/licenses/`
