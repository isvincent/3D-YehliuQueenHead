import { boot } from './core/boot.js';
import { stations, quiz } from './content.js';
import { cape } from './scenes/cape.js';
import { lab } from './scenes/lab.js';
import { gate } from './scenes/gate.js';
import { map } from './scenes/map.js';
import { harbor } from './scenes/harbor.js';
const B = 'https://www.ylgeopark.org.tw';
const site = {
  key: 'yl3d_', title: '野柳女王頭', mark: '<svg viewBox="0 0 26 26" aria-hidden="true"><path d="M7 9.200C6.200 5.400 9.600 2 14 2.300c4.600.300 7.400 3.500 6.600 6.900-.600 2.500-2.900 3.200-3.500 5-.500 1.600.300 3.200 1.600 5H9.800c1.300-2 1.700-3.800 1.100-5.300-.400-1.100-1.500-1.200-2.300-1.700-.700-.400-.3-1-.8-1.400z" fill="#a8430f"/><path d="M4 23.500c1.500-2.600 4-4.300 9.300-4.300s7.900 1.700 9.400 4.300z" fill="#e0a75e"/></svg>',
  introTitle: '野柳女王頭<br>3D 互動導覽', introText: '走進真實地形做成的野柳岬。看一顆石頭怎麼變成女王，練習拍出最美的側臉，再把票價、規定和交通一次弄清楚。', introNote: `${stations.length} 站、${stations.reduce((a, s) => a + s.steps.length, 0)} 段臺灣語音導覽。資料查核至 2026 年 12 月 29 日。`, introZone: 'cape', introCam: [[4.6, 4.5, 3.4], [.6, 4.3, -.2]], introCamM: [[2.4, 5, 8, 1], [0, 4.4, 0]],
  chords: [['C3', 'G3', 'E4', 'D4'], ['A2', 'E3', 'C4', 'B4'], ['F2', 'C3', 'A3', 'G4'], ['G2', 'D3', 'B3', 'D4']], quiz,
  about: '<p>這個網站用可互動的 3D 場景，介紹新北市萬里區的野柳女王頭、周邊奇岩、必拍角度、入園規範、交通和漁村生活。它是獨立製作的教育導覽，不是野柳地質公園的官方網站。</p><p>岬角地形、海岸線、步道和道路來自公開的高程、衛星影像和開放街圖。女王頭模型依照片輪廓製作，用 2024 年的頸圍校正大小；她的實際高度沒有可靠的公開數字，所以是推估。燭臺石、薑石、象石、花生石、地球石等位置，以及入口、漁港、廟宇、人物和對話，都是示意。搖晃臺和頸圍推算用來說明道理，不是工程分析或預測。</p><p>資料查核日為 <b>2026 年 12 月 29 日</b>。票價、開放時間、公車、停車和活動都可能調整，出發前請看<a href="https://www.ylgeopark.org.tw" target="_blank" rel="noopener">野柳地質公園官網</a>。</p><p>海況與天氣由 <a href="https://open-meteo.com" target="_blank" rel="noopener">Open-Meteo</a> 提供（CC BY 4.0），是模式估計值，不能當成下海或靠近海邊的依據。</p><p>地圖資料 © OpenStreetMap 貢獻者（ODbL）。衛星影像：Sentinel-2 cloudless（https://s2maps.eu），EOX IT Services GmbH 製作，含修改過的 Copernicus Sentinel 資料。</p>',
  sources: [['野柳地質公園官方網站', B], ['官網：票價與開放時間', B + '/VisitInformationView/TicketPrice'], ['官網：交通資訊', B + '/VisitInformationView/Transportation'], ['官網：常見問題', B + '/VisitInformationView/CommonProblem'], ['北海岸及觀音山國家風景區管理處', 'https://www.northguan-nsa.gov.tw'], ['新北市觀光旅遊網', 'https://newtaipei.travel'], ['維基百科：女王頭', 'https://zh.wikipedia.org/wiki/女王頭'], ['聯合新聞網：女王頭頸圍報導', 'https://udn.com/news/story/7323/8882477'], ['工商時報：野柳鐵塔報導', 'https://www.ctee.com.tw/news/20260107701538-431401'], ['野柳海洋世界', 'https://www.oceanworld.com.tw'], ['全國法規資料庫', 'https://law.moj.gov.tw'], ['Open-Meteo 海象與天氣', 'https://open-meteo.com'], ['OpenStreetMap', 'https://www.openstreetmap.org/copyright'], ['Sentinel-2 cloudless（EOX）', 'https://s2maps.eu'], ['AWS Terrain Tiles', 'https://registry.opendata.aws/terrain-tiles/']],
};
boot({ site, stations, hook: '__yl', zones: { cape, lab, gate, map, harbor } });
