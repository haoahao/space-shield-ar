# 幻影迴旋：星際傳奇

2017 年單極馬達 AR 遊戲的網頁重製版。介面、流程與台詞依 2017 年原版重製；角色、場景與圖卡重新繪製。目前可玩：開場劇情、任務 3-2（三小關）、任務 3-4、自由實驗。其他任務製作中。

不開鏡頭也能玩完整流程；iPad Safari 對著「隱形力場設計圖」，可切換成 AR。進度只存在這台裝置的瀏覽器裡。

## 上線（GitHub Pages）
1. 在 GitHub 開一個新的公開 repo，把這個資料夾**裡面的**所有檔案上傳到最外層。
2. Settings → Pages → Source 選 `Deploy from a branch`，分支選 `main`、資料夾選 `/ (root)`。
3. 等網址出現後，用 iPad 的 Safari 開啟。網址必須是 https，鏡頭才能用。

## 在自己的電腦上試
點兩下 `start.bat`，瀏覽器會自動打開。需要 Python 3。直接點兩下 `index.html` 不能執行。

## 使用
1. 列印 `assets/設計圖_原版風格_A4列印.pdf`（深色）；先前的 `assets/設計圖_A4列印.pdf`（淺色）也能用：A4 橫式、實際大小 100%、霧面紙。用尺量右下角的線，應為 5 公分。
2. 平板放上立架，從斜上方往下拍，角度約 40 度以上，整張圖入鏡。
3. 用真電池時：1 號電池下方疊兩顆磁鐵，磁鐵下再墊一片墊圈（合計約 1.5 公分），放在圓圈正中央，按「換成真電池」，再按「校正」。

線圈通電會發熱，每次只接通幾秒。強力磁鐵要遠離心律調節器，也不可吞食。

## 結構
- `src/physics.js` 轉向規則（唯一來源）
- `src/game.js` 關卡步驟、點數、存檔規則
- `src/story.js` 劇情與題目文字
- `src/pose.js` 遮住時沿用位置、擋掉錯誤位置
- `src/optics.js` 鏡頭視角換算
- `src/tracker.js` 影像辨識轉接層，只有這裡用到 MindAR
- `src/models.js` 線圈、磁鐵、電池的 3D 模型
- `src/effects.js` 電流、磁力線、受力、防護盾、風暴
- `src/world.js` 主選單、科技實驗室、星雲背景與設計圖
- `src/art.js` 角色立繪
- `src/ar.js` 鏡頭與追蹤的開關流程
- `src/scene.js` 3D 畫面、光線與陰影
- `src/main.js` 介面與流程
- `tests/` 單元測試，執行 `node --test tests/*.test.mjs`

使用 MindAR 1.2.5 與 three.js r170，皆為 MIT 授權，授權檔在 `lib/`。
