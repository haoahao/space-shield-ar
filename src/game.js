// 遊戲規則：關卡流程、點數、進度。純邏輯，不碰畫面。
import { spinDirection } from './physics.js';

// 解釋階段一次只加一樣：磁力線 → 電流 → 受力，都看完才轉動（論文建議：先靜態，再逐步動態）
export const EXPLAIN_STEPS = 4;
export const GOAL = 200, START = { positiveUp: true, northUp: true };
export const LEVELS = {
  '3-2-1': { points: 5, target: { positiveUp: true, northUp: false }, cause: 'field' },
  '3-2-2': { points: 5, target: { positiveUp: false, northUp: true }, cause: 'current' },
  '3-2-3': { points: 10, target: { positiveUp: false, northUp: false }, cause: 'both' },
};
export const ORDER = Object.keys(LEVELS);
const same = (a, b) => a.positiveUp === b.positiveUp && a.northUp === b.northUp;

// 一關：predict → do → observe → explain。沒有送出預測，後面的資訊都不開放。
export class Mission {
  constructor(id) { this.id = id; this.level = LEVELS[id]; this.phase = 'predict'; this.state = { ...START }; this.tries = 0; this.step = 0; this.prediction = null; }
  get answer() { return spinDirection(this.level.target); }
  get layersOpen() { return this.phase === 'explain'; }
  predict(dir, cause) { if (this.phase !== 'predict' || ![1, -1].includes(dir) || !cause) return false; this.prediction = { dir, cause }; this.phase = 'do'; return true; }
  flip(part) { if (this.phase !== 'do') return false; const k = part === 'battery' ? 'positiveUp' : 'northUp'; this.state = { ...this.state, [k]: !this.state[k] }; return true; }
  get ready() { return same(this.state, this.level.target); }
  power() { if (this.phase !== 'do' || !this.ready) return false; this.phase = 'observe'; return true; }
  observe(dir) { if (this.phase !== 'observe') return null; this.tries++; const ok = dir === this.answer; if (ok) { this.phase = 'explain'; this.step = 1; } return ok; }
  move(d) { if (this.phase !== 'explain') return false; const n = this.step + d; if (n < 1 || n > EXPLAIN_STEPS) return false; this.step = n; return true; }
  get layers() { return { field: this.step >= 1, current: this.step >= 2, force: this.step >= 3 }; }
  get moving() { return this.step === EXPLAIN_STEPS; }
  get canFinish() { return this.phase === 'explain' && this.moving; }
  get review() { return { dirRight: this.prediction.dir === this.answer, causeRight: this.prediction.cause === this.level.cause }; }
}

// 最後的風暴：選一種作法，讓防護盾轉到指定方向
export const stormSolved = (state, need) => spinDirection(state) === need && (state.positiveUp !== START.positiveUp || state.northUp !== START.northUp);

// 兩種學習流程。差別只有概念小教室放在任務之前或之後
export const FLOWS = {
  learn: { name: '先學後玩', parts: ['學', '玩', '驗收'], order: ['lesson', ...ORDER, '3-4'] },
  play: { name: '先玩後學', parts: ['玩', '學', '驗收'], order: [...ORDER, 'lesson', '3-4'] },
};
export const partOf = (id) => (id === 'lesson' ? '學' : id === '3-4' ? '驗收' : '玩');

export class Progress {
  constructor(saved) { const list = Array.isArray(saved?.done) ? saved.done.filter((x) => LEVELS[x]) : []; this.done = new Set(list); this.introSeen = saved?.introSeen === true; this.lessonDone = saved?.lessonDone === true; this.flow = FLOWS[saved?.flow] ? saved.flow : 'learn'; this.stormCleared = saved?.stormCleared === true; }
  get energy() { return [...this.done].reduce((s, id) => s + LEVELS[id].points, 0); }
  complete(id) { if (!LEVELS[id] || this.done.has(id)) return 0; this.done.add(id); return LEVELS[id].points; }
  unlocked(id) { const i = ORDER.indexOf(id); return i === 0 || (i > 0 && this.done.has(ORDER[i - 1])) || this.done.has(id); }
  finished(id) { return id === 'lesson' ? this.lessonDone : id === '3-4' ? this.stormCleared : this.done.has(id); }
  // 依目前流程，下一個該進行的階段
  get nextStage() { return FLOWS[this.flow].order.find((id) => !this.finished(id)) ?? null; }
  get next() { return ORDER.find((id) => !this.done.has(id)) ?? null; }
  // 只推動劇情：每完成一小關，隕石距離更近，不會變成負數
  get distance() { return Math.max(0, 1000 - 300 * this.done.size); }
  toJSON() { return { done: [...this.done], introSeen: this.introSeen, stormCleared: this.stormCleared, lessonDone: this.lessonDone, flow: this.flow }; }
}
