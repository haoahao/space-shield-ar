// 遊戲規則：關卡流程、點數、進度。純邏輯，不碰畫面。
import { spinDirection } from './physics.js';

// 看現象階段一次只加一樣：磁力線 → 電流 → 受力，都看完才轉動（論文建議：先靜態，再逐步動態）。
// 這裡只提問、不解釋；解釋全部放在概念小教室，兩種流程才會只差順序。
export const LOOK_STEPS = 4;
export const GOAL = 200, START = { positiveUp: true, northUp: true };
export const LEVELS = {
  '3-2-1': { points: 5, target: { positiveUp: true, northUp: false }, cause: 'field' },
  '3-2-2': { points: 5, target: { positiveUp: false, northUp: true }, cause: 'current' },
  '3-2-3': { points: 10, target: { positiveUp: false, northUp: false }, cause: 'both' },
};
export const ORDER = Object.keys(LEVELS);
const same = (a, b) => a.positiveUp === b.positiveUp && a.northUp === b.northUp;

// 一關：predict → do → observe → look。沒有送出預測，後面的資訊都不開放。
export class Mission {
  constructor(id) { this.id = id; this.level = LEVELS[id]; this.phase = 'predict'; this.state = { ...START }; this.tries = 0; this.step = 0; this.prediction = null; this.idea = null; }
  get answer() { return spinDirection(this.level.target); }
  get layersOpen() { return this.phase === 'look'; }
  predict(dir, cause) { if (this.phase !== 'predict' || ![1, -1].includes(dir) || !cause) return false; this.prediction = { dir, cause }; this.phase = 'do'; return true; }
  flip(part) { if (this.phase !== 'do') return false; const k = part === 'battery' ? 'positiveUp' : 'northUp'; this.state = { ...this.state, [k]: !this.state[k] }; return true; }
  get ready() { return same(this.state, this.level.target); }
  power() { if (this.phase !== 'do' || !this.ready) return false; this.phase = 'observe'; return true; }
  observe(dir) { if (this.phase !== 'observe') return null; this.tries++; const ok = dir === this.answer; if (ok) { this.phase = 'look'; this.step = 1; } return ok; }
  move(d) { if (this.phase !== 'look') return false; const n = this.step + d; if (n < 1 || n > LOOK_STEPS) return false; this.step = n; return true; }
  get layers() { return { field: this.step >= 1, current: this.step >= 2, force: this.step >= 3 }; }
  get moving() { return this.step === LOOK_STEPS; }
  // 看完現象後，再選一次理由。只記下來，不告訴學生對錯
  reflect(cause) { if (this.phase !== 'look' || !this.moving || !cause) return false; this.idea = cause; return true; }
  get canFinish() { return this.phase === 'look' && this.moving && this.idea !== null; }
  get review() { return { dirRight: this.prediction.dir === this.answer, causeRight: this.prediction.cause === this.level.cause }; }
}

// 最後的風暴：選一種作法，讓防護盾轉到指定方向
export const stormSolved = (state, need) => spinDirection(state) === need && (state.positiveUp !== START.positiveUp || state.northUp !== START.northUp);

// 兩種學習流程。差別只有概念小教室放在任務之前或之後
export const FLOWS = {
  learn: { name: '先學後玩', parts: ['學', '玩', '驗收'], order: ['lesson', ...ORDER, '3-4'] },
  play: { name: '先玩後學', parts: ['玩', '學', '驗收'], order: [...ORDER, 'lesson', '3-4'] },
};
// 網址帶 ?flow=learn 或 ?flow=play 就是研究模式：流程固定，學生不能自己換
export const studyFlow = (search) => { const f = new URLSearchParams(search).get('flow'); return Object.hasOwn(FLOWS, f ?? '') ? f : null; };
export const partOf = (id) => (id === 'lesson' ? '學' : id === '3-4' ? '驗收' : '玩');

export class Progress {
  constructor(saved) { const list = Array.isArray(saved?.done) ? saved.done.filter((x) => LEVELS[x]) : []; this.done = new Set(list); this.introSeen = saved?.introSeen === true; this.lessonDone = saved?.lessonDone === true; this.flow = Object.hasOwn(FLOWS, saved?.flow ?? '') ? saved.flow : null; this.stormCleared = saved?.stormCleared === true; }
  get energy() { return [...this.done].reduce((s, id) => s + LEVELS[id].points, 0); }
  complete(id) { if (!LEVELS[id] || this.done.has(id)) return 0; this.done.add(id); return LEVELS[id].points; }
  // 先看開場，再照流程一步一步往下走。全部完成後才能重看；研究用網址完成後也不能重看
  can(id, study = false) { return id === this.nextStage ? this.introSeen : !study && this.allDone && this.finished(id); }
  finished(id) { return id === 'lesson' ? this.lessonDone : id === '3-4' ? this.stormCleared : this.done.has(id); }
  // 依選定的流程，下一個該進行的階段；還沒選流程時是 null
  get nextStage() { return (this.flow && FLOWS[this.flow].order.find((id) => !this.finished(id))) || null; }
  get allDone() { return !!this.flow && !this.nextStage; }
  // 只推動劇情：每完成一小關，隕石距離更近，不會變成負數
  get distance() { return Math.max(0, 1000 - 300 * this.done.size); }
  toJSON() { return { done: [...this.done], introSeen: this.introSeen, stormCleared: this.stormCleared, lessonDone: this.lessonDone, flow: this.flow }; }
}
