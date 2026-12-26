// 影像辨識轉接層：只有這個檔案認識 MindAR。日後要換引擎，改這裡就好。
import { Controller } from '../lib/mindar-image.prod.js';
import { focalPx } from './optics.js';

export class ImageTracker {
  constructor({ video, targetUrl, fovDeg, onPose, onFrame }) {
    Object.assign(this, { video, targetUrl, fovDeg, onPose, onFrame });
  }
  async start() {
    const w = this.video.videoWidth, h = this.video.videoHeight;
    this.video.width = w; this.video.height = h;
    const c = new Controller({
      inputWidth: w, inputHeight: h, maxTrack: 1, warmupTolerance: 3, missTolerance: 3,
      filterMinCF: 0.001, filterBeta: 1000,
      onUpdate: (d) => {
        if (this.stopped) return;
        // 兩張設計圖（深色、淺色）都認得，一次只追一張
        if (d.type === 'updateMatrix') { if (d.worldMatrix) this.seen = d.targetIndex; if (d.targetIndex === this.seen) this.onPose(d.worldMatrix); }
        else if (d.type === 'processDone') this.onFrame();
      },
    });
    // MindAR 固定假設 45 度視角，立體物件會歪；改用實際鏡頭視角。
    const f = focalPx(w, h, this.fovDeg);
    c.projectionTransform = [[f, 0, w / 2], [0, f, h / 2], [0, 0, 1]];
    this.controller = c;
    const { dimensions } = await c.addImageTargets(this.targetUrl);
    await c.dummyRun(this.video);
    if (this.stopped) { c.dispose(); return null; }
    c.processVideo(this.video);
    return { width: dimensions[0][0], height: dimensions[0][1] };
  }
  stop() { this.stopped = true; if (this.controller) this.controller.dispose(); }
}
