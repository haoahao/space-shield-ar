// 鏡頭換算：長邊視角（度）→ 焦距（像素）。辨識與畫面共用，不依賴任何函式庫。
export const focalPx = (w, h, fovDeg) => Math.max(w, h) / 2 / Math.tan((fovDeg * Math.PI) / 360);
