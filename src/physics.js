// 物理規則：全專案只有這裡決定轉向。純函式，不碰畫面。
// 座標：z 軸朝上、從裝置上方俯視。+1 = 逆時針，-1 = 順時針。
// 已知一列：正極朝上、N 極朝上 → 順時針。電流或磁場任一反向，轉向就反向。
export function spinDirection({ positiveUp, northUp }) {
  const current = positiveUp ? 1 : -1;
  const field = northUp ? 1 : -1;
  return -current * field;
}
export const spinName = (d) => (d < 0 ? '順時針' : '逆時針');

export function stepAngle(angle, dir, turnsPerSec, dt) {
  const a = (angle + dir * turnsPerSec * 2 * Math.PI * dt) % (2 * Math.PI);
  return a < 0 ? a + 2 * Math.PI : a;
}

// 線圈底邊、靠近磁鐵側面那一點的三個方向（以位於 +x 的那一側為準）。
// 電流：正極朝上時由外往磁鐵流；磁場：N 極朝上時，磁鐵側面外的磁場朝下。
export const currentAtCoil = (positiveUp) => [positiveUp ? -1 : 1, 0, 0];
export const fieldAtCoil = (northUp) => [0, 0, northUp ? -1 : 1];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]].map((v) => v + 0);
export const forceAtCoil = ({ positiveUp, northUp }) => cross(currentAtCoil(positiveUp), fieldAtCoil(northUp));
