// 位置管理：圖卡看不到時沿用最後的位置，並擋掉突然跳走的錯誤位置。純邏輯。
const center = (m) => [m[12], m[13], m[14]];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

export class PoseKeeper {
  constructor({ unitPerMm, maxJumpMm = 25, confirm = 4, window = 30 }) {
    Object.assign(this, { unitPerMm, maxJumpMm, confirm, window });
    this.reset();
  }
  reset() {
    this.pose = null; this.state = 'search'; this.locked = false;
    this.pending = null; this.pendingCount = 0; this.history = [];
    this.lossCount = 0; this.lostAt = null; this.recoveries = [];
  }
  // matrix：16 個數字（欄優先）或 null（這一格沒認到）
  update(matrix, now) {
    if (this.locked) return this.pose;
    if (!matrix) {
      if (this.state === 'track') { this.state = 'hold'; this.lossCount++; this.lostAt = now; }
      this.pending = null; this.pendingCount = 0;
      return this.pose;
    }
    if (this.pose && dist(center(matrix), center(this.pose)) / this.unitPerMm > this.maxJumpMm) {
      const same = this.pending && dist(center(matrix), center(this.pending)) / this.unitPerMm <= this.maxJumpMm;
      this.pendingCount = same ? this.pendingCount + 1 : 1;
      this.pending = matrix;
      if (this.pendingCount < this.confirm) return this.pose;
      this.history = [];
    }
    this.pending = null; this.pendingCount = 0;
    if (this.state === 'hold' && this.lostAt !== null) { this.recoveries.push(now - this.lostAt); this.lostAt = null; }
    this.pose = matrix; this.state = 'track';
    this.history.push(center(matrix));
    if (this.history.length > this.window) this.history.shift();
    return this.pose;
  }
  lock(on) { if (on && !this.pose) return false; this.locked = on; if (!on) this.history = []; return true; }
  // 疊圖飄移：最近幾格中心點左右、上下晃動的均方根（公釐）
  jitterMm() {
    const h = this.history; if (h.length < 10) return null;
    const z = h.reduce((s, p) => s + p[2], 0) / h.length;
    const q = h.map((p) => [(p[0] / p[2]) * z, (p[1] / p[2]) * z]);
    const mx = q.reduce((s, p) => s + p[0], 0) / q.length, my = q.reduce((s, p) => s + p[1], 0) / q.length;
    return Math.sqrt(q.reduce((s, p) => s + (p[0] - mx) ** 2 + (p[1] - my) ** 2, 0) / q.length) / this.unitPerMm;
  }
}
