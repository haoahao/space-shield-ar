import { spinDirection, spinName, stepAngle } from './physics.js';
import { PoseKeeper } from './pose.js';
import { Stage } from './scene.js';

const MARKER_MM = 277, TURNS = 0.8, FOV_KEY = 'spaceshield.fov', FOV_DEFAULT = 62;
const $ = (id) => document.getElementById(id);
const video = $('cam'), box = $('stage');
const store = { get: () => { try { return parseFloat(localStorage.getItem(FOV_KEY)); } catch { return NaN; } }, set: (v) => { try { localStorage.setItem(FOV_KEY, v); } catch { /* 私密瀏覽時不記 */ } } };

let stage, mode = null, tracker = null, keeper = null, stream = null, run = 0;
let state = { positiveUp: true, northUp: true }, angle = 0, last = 0;
let fov = store.get(); if (!(fov >= 45 && fov <= 80)) fov = FOV_DEFAULT;
let t0 = 0, firstFound = null, frames = [], view = { az: 0.22, el: 0.24, d: 235 };

function setStatus(s, text) { const e = $('status'); if (e.dataset.s === s) return; e.dataset.s = s; e.lastElementChild.textContent = text; }
function applyState() {
  stage.setPoles(state.positiveUp, state.northUp);
  $('dir').lastElementChild.textContent = spinName(spinDirection(state));
}
function press(btn, on) { btn.setAttribute('aria-pressed', on); }

const ERR = {
  NotAllowedError: '鏡頭沒有開啟權限。請到 iPad「設定 → Safari → 相機」改成允許，再重新整理。',
  NotFoundError: '找不到鏡頭。', NotReadableError: '鏡頭正被其他 APP 使用，關掉後再試一次。',
};

async function startTracking() {
  const id = ++run;
  tracker?.stop();
  const { ImageTracker } = await import('./tracker.js');
  if (id !== run) return;
  firstFound = null; frames = []; keeper = null; stage.setPose(null);
  const t = new ImageTracker({
    video, targetUrl: 'assets/marker.mind', fovDeg: fov,
    onPose: (m) => {
      if (id !== run || !keeper) return;
      const now = performance.now();
      stage.setPose(keeper.update(m, now));
      if (m && firstFound === null) firstFound = now - t0;
    },
    onFrame: () => { frames.push(performance.now()); if (frames.length > 40) frames.shift(); },
  });
  tracker = t;
  setStatus('load', '準備辨識中');
  const marker = await t.start();
  if (!marker || id !== run) return;
  keeper = new PoseKeeper({ unitPerMm: marker.width / MARKER_MM });
  stage.useCamera({ videoW: video.videoWidth, videoH: video.videoHeight, fovDeg: fov, marker, widthMm: MARKER_MM });
  t0 = performance.now();
}

async function startAR() {
  const btn = $('goAR'); btn.disabled = true; $('msg').textContent = '';
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { text: '這個網址不能開鏡頭。請用 https 開頭的網址，並用 Safari 開啟。' });
    stream = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } } });
    video.srcObject = stream;
    stream.getVideoTracks()[0].addEventListener('ended', () => leave('鏡頭被中斷了，請重新開始。'));
    await video.play();
    if (!video.videoWidth) await new Promise((r) => video.addEventListener('loadedmetadata', r, { once: true }));
    enter('ar'); await startTracking();
  } catch (e) { console.error(e); leave(e.text || ERR[e.name] || '啟動失敗，請重新整理再試一次。'); }
  btn.disabled = false;
}
function enter(m) {
  mode = m; $('start').hidden = true; $('hud').hidden = false; box.classList.toggle('sim', m === 'sim');
  for (const id of ['lock', 'real', 'calib', 'stats']) $(id).hidden = m === 'sim';
  stage.setReal(false); press($('real'), false); $('real').textContent = '換成真電池'; applyState();
  if (m === 'sim') { stage.orbit(view.az, view.el, view.d); stage.resize(); setStatus('sim', '模擬模式：拖曳轉視角，兩指或滾輪縮放'); }
}
function leave(text = '') {
  run++; tracker?.stop(); tracker = null; keeper = null; mode = null;
  stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null;
  $('hud').hidden = true; $('start').hidden = false; $('msg').textContent = text;
  for (const b of ['lock', 'calib', 'stats']) press($(b), false);
  $('lock').textContent = '固定位置'; $('calibBox').hidden = $('statBox').hidden = true; stage.guide.visible = false; $('panel').hidden = false;
}

function metrics() {
  const fps = frames.length > 5 ? ((frames.length - 1) * 1000) / (frames.at(-1) - frames[0]) : null;
  const j = keeper?.jitterMm() ?? null, r = keeper?.recoveries.at(-1) ?? null;
  return { firstFoundSec: firstFound === null ? null : +(firstFound / 1000).toFixed(2), trackFps: fps && +fps.toFixed(1), jitterMm: j === null ? null : +j.toFixed(2), lossCount: keeper?.lossCount ?? 0, lastRecoverSec: r === null ? null : +(r / 1000).toFixed(2), video: `${video.videoWidth}×${video.videoHeight}`, fov };
}
function drawStats() {
  const m = metrics(), u = (v, s) => (v === null ? '—' : v + s);
  const rows = [['第一次認到', u(m.firstFoundSec, ' 秒')], ['辨識速度', u(m.trackFps, ' 次／秒')], ['疊圖飄移', u(m.jitterMm, ' 公釐')], ['跟丟次數', m.lossCount], ['上次中斷多久', u(m.lastRecoverSec, ' 秒')], ['鏡頭', m.video]];
  $('statBox').firstElementChild.innerHTML = rows.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('');
}

function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min((now - last) / 1000, 0.1); last = now;
  if (!mode) return;
  const dir = spinDirection(state);
  angle = stepAngle(angle, dir, TURNS, dt);
  stage.setSpin(angle, dir);
  if (mode === 'ar' && keeper) {
    if (keeper.locked) setStatus('lock', '位置已固定');
    else if (keeper.state === 'track') setStatus('track', '已認到設計圖');
    else if (keeper.state === 'hold') setStatus('hold', '圖被遮住，沿用剛才的位置');
    else setStatus('search', '找設計圖中，請讓整張圖入鏡');
  }
  stage.render();
}

stage = new Stage($('view'));
$('goAR').onclick = startAR; $('goSim').onclick = () => enter('sim'); $('home').onclick = () => leave();
document.querySelectorAll('.seg').forEach((s) => s.addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b) return;
  state[s.dataset.k] = b.dataset.v === '1'; s.querySelectorAll('button').forEach((x) => press(x, x === b)); applyState();
}));
$('lock').onclick = () => { if (!keeper) return; const on = !keeper.locked; if (keeper.lock(on)) { press($('lock'), on); $('lock').textContent = on ? '解除固定' : '固定位置'; } };
$('real').onclick = () => { const on = $('real').getAttribute('aria-pressed') !== 'true'; press($('real'), on); stage.setReal(on); $('real').textContent = on ? '換成虛擬電池' : '換成真電池'; };
$('calib').onclick = () => { const on = $('calibBox').hidden; $('calibBox').hidden = !on; $('panel').hidden = on; press($('calib'), on); stage.guide.visible = on; };
$('stats').onclick = () => { const on = $('statBox').hidden; $('statBox').hidden = !on; press($('stats'), on); drawStats(); };
setInterval(() => { if (!$('statBox').hidden) drawStats(); }, 500);
$('fov').value = fov; $('fovOut').textContent = `${fov}°`;
$('fov').oninput = () => { $('fovOut').textContent = `${$('fov').value}°`; };
$('fov').onchange = () => { fov = +$('fov').value; store.set(fov); if (mode === 'ar') { press($('lock'), false); $('lock').textContent = '固定位置'; startTracking().catch((e) => { console.error(e); leave('校正後重新啟動失敗，請再試一次。'); }); } };
$('copy').onclick = async () => {
  const text = JSON.stringify({ time: new Date().toISOString(), ...metrics(), screen: `${innerWidth}×${innerHeight}`, device: navigator.userAgent }, null, 1);
  try { await navigator.clipboard.writeText(text); $('copy').textContent = '已複製'; } catch { prompt('請手動複製', text); }
  setTimeout(() => { $('copy').textContent = '複製測試紀錄'; }, 1500);
};
addEventListener('resize', () => stage.resize());
// 平板轉向時鏡頭畫面尺寸會變，重新啟動辨識
let rt; video.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (mode === 'ar' && keeper) startTracking().catch(console.error); }, 400); });
// 模擬模式：一指（或滑鼠）轉視角，兩指或滾輪縮放
const cv = $('view'), touch = new Map(); let pinch = 0;
const zoom = (k) => { view.d = Math.min(420, Math.max(90, view.d * k)); stage.orbit(view.az, view.el, view.d); };
const span = () => { const [a, b] = [...touch.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointerdown', (e) => { if (mode !== 'sim') return; touch.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (touch.size === 2) pinch = span(); });
cv.addEventListener('pointermove', (e) => {
  const old = touch.get(e.pointerId); if (!old || mode !== 'sim') return;
  touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch.size === 2) { const n = span(); if (n > 0 && pinch > 0) zoom(pinch / n); pinch = n; return; }
  if (touch.size > 2) return;
  view.az -= (e.clientX - old[0]) * 0.008; view.el = Math.min(1.5, Math.max(0.03, view.el + (e.clientY - old[1]) * 0.006)); stage.orbit(view.az, view.el, view.d);
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { touch.delete(e.pointerId); });
cv.addEventListener('wheel', (e) => { if (mode !== 'sim') return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });
requestAnimationFrame(loop);
// 自動測試用
window.__app = { metrics, project: (...p) => stage.project(...p), get angle() { return angle; }, get state() { return $('status').dataset.s; }, stage };
