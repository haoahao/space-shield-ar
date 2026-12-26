// 鏡頭與圖卡追蹤的開關流程。畫面交給 Stage，辨識交給 tracker。
import { PoseKeeper } from './pose.js';
export const MARKER_MM = 277;
const ERR = {
  NotAllowedError: '鏡頭沒有開啟權限。請到 iPad「設定 → Safari → 相機」改成允許，再重新整理。',
  NotFoundError: '找不到鏡頭。', NotReadableError: '鏡頭正被其他 APP 使用，關掉後再試一次。',
};
export class ARSession {
  constructor({ video, stage, onEnd }) { Object.assign(this, { video, stage, onEnd, run: 0, frames: [], fov: 62 }); }
  get active() { return !!this.stream; }
  async open(fov) {
    this.fov = fov;
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { text: '這個網址不能開鏡頭。請用 https 開頭的網址，並用 Safari 開啟。' });
      const s = this.stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
      this.video.srcObject = s;
      s.getVideoTracks()[0].addEventListener('ended', () => { if (this.stream === s) { this.close(); this.onEnd('鏡頭被中斷了，已切回模擬模式。'); } });
      await this.video.play();
      if (!this.video.videoWidth) await new Promise((r) => this.video.addEventListener('loadedmetadata', r, { once: true }));
      return null;
    } catch (e) { console.warn(e); this.close(); return e.text || ERR[e.name] || '鏡頭啟動失敗，請重新整理再試一次。'; }
  }
  async track(fov = this.fov) {
    this.fov = fov; const id = ++this.run; this.tracker?.stop(); this.keeper = null; this.first = null; this.frames = []; this.stage.setPose(null);
    const { ImageTracker } = await import('./tracker.js'); if (id !== this.run) return;
    const t = this.tracker = new ImageTracker({ video: this.video, targetUrl: 'assets/marker.mind', fovDeg: fov,
      onPose: (m) => { if (id !== this.run || !this.keeper) return; const now = performance.now(); this.stage.setPose(this.keeper.update(m, now)); if (m && this.first === null) this.first = now - this.t0; },
      onFrame: () => { this.frames.push(performance.now()); if (this.frames.length > 40) this.frames.shift(); } });
    const marker = await t.start(); if (!marker || id !== this.run) return;
    this.keeper = new PoseKeeper({ unitPerMm: marker.width / MARKER_MM });
    this.stage.useCamera({ videoW: this.video.videoWidth, videoH: this.video.videoHeight, fovDeg: fov, marker, widthMm: MARKER_MM }); this.t0 = performance.now();
  }
  close() { this.run++; this.tracker?.stop(); this.tracker = this.keeper = null; this.stream?.getTracks().forEach((t) => t.stop()); this.stream = null; this.video.srcObject = null; }
  get status() { const k = this.keeper; if (!k) return ['load', '準備辨識中']; if (k.locked) return ['lock', '位置已固定']; if (k.state === 'track') return ['track', '已認到設計圖']; if (k.state === 'hold') return ['hold', '圖被遮住，沿用剛才的位置']; return ['search', '找設計圖中：整張圖入鏡，電池位置放在畫面偏左']; }
  metrics() {
    const f = this.frames, k = this.keeper, n = (v, d) => (v === null || v === undefined ? null : +v.toFixed(d)), r = k?.recoveries.at(-1);
    return { firstFoundSec: n(this.first == null ? null : this.first / 1000, 2), trackFps: f.length > 5 ? n(((f.length - 1) * 1000) / (f.at(-1) - f[0]), 1) : null, jitterMm: n(k?.jitterMm(), 2), lossCount: k?.lossCount ?? 0, lastRecoverSec: n(r === undefined ? null : r / 1000, 2), video: `${this.video.videoWidth}×${this.video.videoHeight}`, fov: this.fov };
  }
}
