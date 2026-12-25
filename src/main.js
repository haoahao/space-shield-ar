// 遊戲主流程：畫面切換、任務步驟、按鈕。規則在 game.js，文字在 story.js。
import { spinDirection, spinName, stepAngle } from './physics.js';
import { Mission, Progress, LEVELS, ORDER, GOAL, START, stormSolved } from './game.js';
import { CAST, INTRO, BRIEF, LEVEL_TEXT, CAUSES, EXPLAIN, STORM, MENU } from './story.js';
import { Stage } from './scene.js';
import { ARSession } from './ar.js';
import { PORTRAIT } from './art.js';

const FOV_KEY = 'spaceshield.fov', SAVE_KEY = 'spaceshield.save', SPEED = 0.8;
const $ = (id) => document.getElementById(id), body = document.body;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 私密瀏覽時不記 */ } } };
let saved = null; try { saved = JSON.parse(store.get(SAVE_KEY)); } catch { /* 存檔壞了就重來 */ }
let progress = new Progress(saved);
let fov = parseFloat(store.get(FOV_KEY)); if (!(fov >= 45 && fov <= 80)) fov = 62;

const stage = new Stage($('view'));
const ar = new ARSession({ video: $('cam'), stage, onEnd: (t) => { showSim(); note(t); } });
let state = { ...START }, spinning = false, speed = 0, angle = 0, topSpeed = SPEED, last = 0, epoch = 0, screen = '', mission = null, tickFn = null;
const HOME = { az: 0.24, el: 0.24, d: 285, look: 40 }, TOP = { az: 0, el: 1.5, d: 300, look: 30 };
let aim = { ...HOME }, cam = { ...HOME }, drift = 0;

const press = (b, on) => b.setAttribute('aria-pressed', on);
let noteTimer; const note = (t) => { $('msg').textContent = t; clearTimeout(noteTimer); noteTimer = setTimeout(() => { $('msg').textContent = ''; }, 7000); };
const save = () => store.set(SAVE_KEY, JSON.stringify(progress));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------- 畫面 ----------
function show(name) {
  epoch++; screen = name; body.dataset.screen = name; tickFn = null;
  for (const id of ['title', 'menu']) $(id).hidden = id !== name;
  $('hud').hidden = !['mission', 'storm', 'free'].includes(name); $('talk').hidden = true; $('panel').innerHTML = '';
  if ($('hud').hidden && ar.active) stopAR();
  stage.storm.on = false; stage.shield.want = 0; stage.setLayers({ current: false, field: false, force: false }); stage.setArrow(false); topSpeed = SPEED;
  stage.setView(ar.active ? 'none' : 'lab'); setTop(false); drift = 0; closeBoxes(); layout();
}
function layout() {
  const side = !$('hud').hidden && innerWidth > innerHeight && innerWidth > 640;
  stage.setShift(screen === 'title' ? innerWidth * 0.2 : side ? 170 : 0, !$('hud').hidden && !side ? innerHeight * 0.14 : 0); stage.resize();
}
function setTop(on) { press($('top'), on); aim = { ...(on ? TOP : HOME) }; }
function put(s, coil, now = true) { state = { ...s }; stage.setPoles(s.positiveUp, s.northUp, now); stage.setCoil(coil, now); spinning = coil; if (!coil) { speed = 0; angle = 0; } }

function showTitle() { show('title'); put(START, true); stage.shield.want = 0.8; aim = { az: 0.35, el: 0.16, d: 330, look: 44 }; cam = { ...aim }; drift = 0.05; $('play').textContent = progress.introSeen ? '繼續遊戲' : '開始遊戲'; $('replay').hidden = !progress.introSeen; }
function showMenu() {
  mission = null; show('menu'); put(START, true); aim = { az: -0.3, el: 0.3, d: 420, look: 30 }; drift = 0.03;
  const next = progress.next;
  $('menuHint').textContent = next ? `目前可以玩任務 3-2。下一關：${next} ${LEVEL_TEXT[next].name}` : progress.stormCleared ? '任務 3-2 全部完成。其他任務還在製作中。' : '三小關都完成了。風暴來襲，去擋下它！';
  $('menuEnergy').textContent = `${progress.energy}／${GOAL}`; document.querySelector('.gauge em').style.width = `${(progress.energy / GOAL) * 100}%`;
  $('groups').innerHTML = MENU.map((g) => `<section><h3>${g.title}</h3>${g.items.map(([id, n]) => {
    const made = !!LEVELS[id], open = made && progress.unlocked(id), tag = !made ? '製作中' : progress.done.has(id) ? '完成' : open ? `${LEVELS[id].points} 點` : '未解鎖';
    return `<button data-id="${id}" class="${id === next ? 'now' : ''}" ${open ? '' : 'disabled'}><b>${id}</b><span>${n}</span><small>${tag}</small></button>`; }).join('')}</section>`).join('');
  $('toStorm').disabled = !!next; $('toStorm').className = !next && !progress.stormCleared ? 'main' : '';
}

// ---------- 對話。中途離開回傳 false ----------
let advance = null;
async function talk(lines) {
  const me = epoch; $('talk').hidden = false;
  for (const l of lines) {
    if (l.scene) stage.setView(ar.active ? 'none' : l.scene);
    $('face').innerHTML = l.who ? PORTRAIT[l.who] : ''; $('who').textContent = l.who ? CAST[l.who] : ''; $('line').textContent = l.text;
    const skip = await new Promise((r) => { advance = r; });
    if (me !== epoch) return false;
    if (skip) break;
  }
  $('talk').hidden = true; return true;
}
$('next').onclick = () => advance?.(false); $('skip').onclick = () => advance?.(true);

async function intro() {
  show('intro'); put(START, true); stage.nova.u.k.value = 0; stage.shield.want = 0.8; const me = epoch, from = performance.now();
  tickFn = () => { stage.nova.u.k.value = 1 - Math.exp(-(performance.now() - from) / 9000); };
  if (await talk(INTRO)) { progress.introSeen = true; save(); showMenu(); } else if (me === epoch) showMenu();
}

// ---------- 任務 ----------
const icon = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g ${d > 0 ? '' : 'transform="translate(48 0) scale(-1 1)"'}><path d="M8 27a16 16 0 1 0 5-14"/><path d="M12 4v10h10"/></g></svg>`;
const dirBtn = (d) => `<button class="dir" data-dir="${d}" aria-pressed="false">${icon(d)}${spinName(d)}</button>`;
const poles = () => `<div class="now-state"><div><span>火種源正極</span><b>${state.positiveUp ? '朝上' : '朝下'}</b></div><div><span>魔法石 N 極</span><b>${state.northUp ? '朝上' : '朝下'}</b></div></div>`;
const layerBtns = () => `<div class="three">${[['current', '電流'], ['field', '磁場'], ['force', '受力']].map(([k, n]) => `<button data-layer="${k}" aria-pressed="${stage.layers[k]}">${n}</button>`).join('')}</div>`;
const flipBtns = () => `<div class="two"><button data-flip="battery">翻轉電池</button><button data-flip="magnet">翻轉磁鐵</button></div>`;
function hud() {
  $('hudEnergy').textContent = `${progress.energy}／${GOAL}`; $('hudDist').textContent = `${progress.distance.toLocaleString()} 公里`; $('hudDist').parentElement.classList.toggle('warn', progress.distance < 1000);
  $('steps').hidden = screen !== 'mission'; const at = mission ? ['predict', 'do', 'observe', 'explain'].indexOf(mission.phase) : -1;
  [...$('steps').children].forEach((li, i) => { li.className = i < at ? 'done' : i === at ? 'on' : ''; });
}
async function startMission(id) {
  mission = new Mission(id); show('mission'); put(START, true); $('mNo').textContent = id; $('mName').textContent = LEVEL_TEXT[id].name; hud();
  if (await talk(BRIEF[id])) drawMission();
}
function drawMission(extra = '') {
  const m = mission, t = LEVEL_TEXT[m.id], p = $('panel'); hud(); p.scrollTop = 0;
  if (m.phase === 'predict') p.innerHTML = `<p>現在：正極朝上、N 極朝上。從上往下看，線圈<b>順時針</b>轉。</p><h3>${t.task}</h3><p class="q">${t.question}</p><div class="two" data-pick="dir">${dirBtn(-1)}${dirBtn(1)}</div><p class="q">為什麼？</p><div class="list" data-pick="cause">${CAUSES.map(([k, n]) => `<button data-cause="${k}" aria-pressed="false">${n}</button>`).join('')}</div><button id="ok" class="main" disabled>送出預測</button>`;
  if (m.phase === 'do') p.innerHTML = `<h3>${t.task}</h3><p>線圈先拿下來了。擺好以後，再把線圈放回去。</p>${poles()}${flipBtns()}<button id="ok" class="main" ${m.ready ? '' : 'disabled'}>放上線圈</button>${m.ready ? '' : '<p class="q">擺成任務要的樣子，才能放上線圈。</p>'}`;
  if (m.phase === 'observe') p.innerHTML = `<h3>線圈實際往哪邊轉？</h3><p>${ar.active ? '從上方往下看，再記錄你看到的方向。' : '按右上角「從上方看」，比較容易判斷。'}</p><div class="two">${dirBtn(-1)}${dirBtn(1)}</div>${extra}`;
  if (m.phase === 'explain') {
    const r = m.review, cause = CAUSES.find(([k]) => k === m.prediction.cause)[1], next = progress.next;
    p.innerHTML = `<h3>結果：${spinName(m.answer)}</h3><p>你的預測：${spinName(m.prediction.dir)}，<span class="${r.dirRight ? 'good' : 'off'}">${r.dirRight ? '方向正確' : '方向不同'}</span>。<br>你的理由：${cause}，<span class="${r.causeRight ? 'good' : 'off'}">${r.causeRight ? '理由正確' : '再想想看'}</span>。</p><p>${EXPLAIN[m.id]}</p>${layerBtns()}<p class="q">箭頭：黃色是電流，藍色是磁場，橘紅色是線圈受力。</p>${m.gained ? `<p class="good">研發能量 +${m.gained}</p>` : ''}<button id="ok" class="main">${next ? `下一關 ${next}` : '風暴來襲'}</button>`;
  }
}
function flip(part) {
  if (!stage.settled) return;
  if (screen === 'mission') { if (!mission.flip(part)) return; put(mission.state, false, false); drawMission(); return; }
  const k = part === 'battery' ? 'positiveUp' : 'northUp'; put({ ...state, [k]: !state[k] }, false, false);
  if (screen === 'storm') drawStorm(); else drawFree();
}

// ---------- 風暴 ----------
let storm = null; const NEED = 1, LIMIT = 20;
async function startStorm() {
  show('storm'); mission = null; put(START, false); storm = { phase: 'talk', left: LIMIT }; $('mNo').textContent = '警告'; $('mName').textContent = '風暴來襲'; hud(); stage.storm.on = true; stage.storm.blocked = false; aim = { ...HOME, d: 350 };
  if (!await talk(STORM.before)) return;
  storm.phase = 'choose'; const me = epoch; let shown = -1;
  tickFn = (dt) => { if (storm.phase !== 'choose' || me !== epoch) return; storm.left -= dt; const n = Math.max(0, Math.ceil(storm.left)); if (n !== shown && $('count')) { shown = n; $('count').textContent = `${n} 秒`; } if (storm.left <= 0) launch(true); };
  drawStorm();
}
function drawStorm() {
  const p = $('panel'), c = storm.phase;
  if (c === 'choose') p.innerHTML = `<p class="count" id="count" aria-live="off">${Math.max(0, Math.ceil(storm.left))} 秒</p><h3>讓防護盾逆時針轉</h3>${poles()}${flipBtns()}<button id="ok" class="main">啟動防護盾</button>`;
  if (c === 'run') p.innerHTML = '<h3>防護盾啟動中</h3>';
  if (c === 'fail') p.innerHTML = `<h3>沒有擋住</h3><p>${storm.late ? '時間到，防護盾還沒啟動。' : `這樣擺，防護盾是<b>順時針</b>轉。需要的是逆時針。`}</p><button id="ok" class="main">再試一次</button>`;
  if (c === 'win') p.innerHTML = `<h3>地球安全了</h3><p>你完成了任務 3-2。防護盾的方向，已經在你的掌握之中。</p><button id="ok" class="main">回任務總表</button>`;
}
async function launch(late = false) {
  if (storm.phase !== 'choose') return; const me = epoch, run = storm; run.phase = 'run'; run.late = late; drawStorm();
  if (!late) { put(state, true, false); stage.shield.want = 1; await wait(1700); if (me !== epoch) return; }
  const win = !late && stormSolved(state, NEED); stage.storm.blocked = win; if (!win) stage.shield.want = 0;
  await wait(win ? 3200 : 1500); if (me !== epoch) return;
  if (win) { progress.stormCleared = true; save(); if (!await talk(STORM.after)) return; stage.storm.on = false; }
  run.phase = win ? 'win' : 'fail'; drawStorm();
}

// ---------- 自由實驗 ----------
function startFree() { mission = null; show('free'); put(START, true); $('mNo').textContent = '自由實驗'; $('mName').textContent = ''; hud(); stage.setArrow(true); drawFree(); }
function drawFree() { const on = stage.coilOn; stage.setArrow(on); $('panel').innerHTML = `<h3>${on ? `從上往下看：${spinName(spinDirection(state))}` : '線圈已拿下'}</h3>${poles()}${flipBtns()}<button id="ok" class="main">${on ? '拿下線圈' : '放上線圈'}</button><p class="q">顯示看不見的東西</p>${layerBtns()}<button data-shield="1" aria-pressed="${stage.shield.want > 0}">防護盾特效</button>`; }

$('panel').addEventListener('click', (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.layer) { stage.setLayers({ [d.layer]: !stage.layers[d.layer] }); press(b, stage.layers[d.layer]); return; }
  if (d.shield) { stage.shield.want = stage.shield.want ? 0 : 1; press(b, stage.shield.want > 0); return; }
  if (d.flip) { flip(d.flip); return; }
  if (screen === 'mission') {
    if (mission.phase === 'predict' && (d.dir || d.cause)) { for (const x of b.parentElement.children) press(x, x === b); $('ok').disabled = $('panel').querySelectorAll('[aria-pressed=true]').length < 2; return; }
    if (mission.phase === 'observe' && d.dir && speed > SPEED * 0.6) {
      if (mission.observe(+d.dir)) { mission.gained = progress.complete(mission.id); save(); topSpeed = 0.12; stage.shield.want = 0; stage.setLayers({ current: true, field: true, force: true }); stage.setArrow(true); setTop(false); drawMission(); }
      else drawMission('<p class="off">和實際的方向不一樣。換到從上方看，再看一次。</p>');
      return;
    }
    if (b.id !== 'ok') return;
    if (mission.phase === 'predict') { const v = (s) => $('panel').querySelector(`[data-pick=${s}] [aria-pressed=true]`)?.dataset; if (mission.predict(+v('dir').dir, v('cause').cause)) { put(START, false, false); drawMission(); } } else if (mission.phase === 'do') { if (stage.settled && mission.power()) { put(state, true, false); stage.shield.want = 0.45; drawMission(); } } else if (mission.phase === 'explain') { if (progress.next) startMission(progress.next); else startStorm(); }
  } else if (screen === 'storm' && b.id === 'ok') { if (storm.phase === 'choose') { if (stage.settled) launch(); } else if (storm.phase === 'fail') startStorm(); else if (storm.phase === 'win') showMenu(); } else if (screen === 'free' && b.id === 'ok') { if (stage.settled) { put(state, !stage.coilOn, false); drawFree(); } }
});
$('groups').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !b.disabled) startMission(b.dataset.id); });
$('play').onclick = () => (progress.introSeen ? showMenu() : intro()); $('replay').onclick = intro;
$('toStorm').onclick = startStorm; $('toFree').onclick = startFree; $('toTitle').onclick = showTitle; $('exit').onclick = showMenu;
let sure = 0; $('reset').onclick = () => { if (Date.now() - sure > 4000) { sure = Date.now(); $('reset').textContent = '再按一次確定清除'; setTimeout(() => { $('reset').textContent = '清除進度'; }, 4000); return; } sure = 0; $('reset').textContent = '清除進度'; const seen = progress.introSeen; progress = new Progress({ introSeen: seen }); save(); showMenu(); };

// ---------- AR 與模擬切換；任務進度不受影響 ----------
function closeBoxes() { $('calibBox').hidden = $('statBox').hidden = true; for (const b of ['calib', 'stats']) press($(b), false); stage.guide.visible = false; $('panel').style.visibility = ''; }
function resetLock() { press($('lock'), false); $('lock').textContent = '固定位置'; }
function showSim() { body.classList.remove('ar-on'); $('mode').textContent = '開鏡頭 AR'; stage.setReal(false); press($('real'), false); $('real').textContent = '換成真電池'; resetLock(); closeBoxes(); stage.setView('lab'); stage.orbit(cam); stage.resize(); }
function stopAR() { ar.close(); showSim(); }
async function startAR() {
  const me = epoch; $('mode').disabled = true; const err = await ar.open(fov); $('mode').disabled = false;
  if (err) { note(err); return; } if (me !== epoch && $('hud').hidden) { ar.close(); return; }
  body.classList.add('ar-on'); $('mode').textContent = '改用模擬'; stage.setView('none'); if (screen === 'mission' && mission.phase === 'observe') drawMission();
  try { await ar.track(fov); } catch (e) { console.error(e); stopAR(); note('辨識啟動失敗，已切回模擬模式。請重新整理再試一次。'); }
}
$('mode').onclick = () => (ar.active ? stopAR() : startAR()); $('top').onclick = () => setTop($('top').getAttribute('aria-pressed') !== 'true');
$('lock').onclick = () => { const k = ar.keeper; if (!k) return; const on = !k.locked; if (k.lock(on)) { press($('lock'), on); $('lock').textContent = on ? '解除固定' : '固定位置'; } };
$('real').onclick = () => { const on = !stage.real; press($('real'), on); stage.setReal(on); $('real').textContent = on ? '換成虛擬電池' : '換成真電池'; };
$('calib').onclick = () => { const on = $('calibBox').hidden; $('calibBox').hidden = !on; $('panel').style.visibility = on ? 'hidden' : ''; press($('calib'), on); stage.guide.visible = on; };
$('stats').onclick = () => { const on = $('statBox').hidden; $('statBox').hidden = !on; press($('stats'), on); drawStats(); };
function drawStats() { const m = ar.metrics(), u = (v, s) => (v === null ? '—' : v + s); $('statBox').firstElementChild.innerHTML = [['第一次認到', u(m.firstFoundSec, ' 秒')], ['辨識速度', u(m.trackFps, ' 次／秒')], ['疊圖飄移', u(m.jitterMm, ' 公釐')], ['跟丟次數', m.lossCount], ['上次中斷多久', u(m.lastRecoverSec, ' 秒')], ['鏡頭', m.video]].map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join(''); }
setInterval(() => { if (!$('statBox').hidden) drawStats(); }, 500);
$('fov').value = fov; $('fovOut').textContent = `${fov}°`; $('fov').oninput = () => { $('fovOut').textContent = `${$('fov').value}°`; };
const retrack = () => { if (!ar.active) return; resetLock(); ar.track(fov).catch((e) => { console.error(e); stopAR(); note('重新啟動辨識失敗，已切回模擬模式。'); }); };
$('fov').onchange = () => { fov = +$('fov').value; store.set(FOV_KEY, fov); retrack(); };
$('copy').onclick = async () => { const text = JSON.stringify({ time: new Date().toISOString(), ...ar.metrics(), screen: `${innerWidth}×${innerHeight}`, device: navigator.userAgent }, null, 1); try { await navigator.clipboard.writeText(text); $('copy').textContent = '已複製'; } catch { prompt('請手動複製', text); } setTimeout(() => { $('copy').textContent = '複製測試紀錄'; }, 1500); };
// 平板轉向時鏡頭畫面尺寸會變，重新啟動辨識
let rt; $('cam').addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (ar.keeper) retrack(); }, 400); });
addEventListener('resize', layout);

// ---------- 模擬視角：一指轉、兩指或滾輪縮放 ----------
const cv = $('view'), touch = new Map(); let pinch = 0;
const canTurn = () => !ar.active && !$('hud').hidden, zoom = (k) => { aim.d = Math.min(480, Math.max(110, aim.d * k)); }, span = () => { const [a, b] = [...touch.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
cv.addEventListener('pointerdown', (e) => { if (!canTurn()) return; touch.set(e.pointerId, [e.clientX, e.clientY]); cv.setPointerCapture(e.pointerId); if (touch.size === 2) pinch = span(); });
cv.addEventListener('pointermove', (e) => {
  const old = touch.get(e.pointerId); if (!old) return; touch.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch.size === 2) { const n = span(); if (n > 0 && pinch > 0) zoom(pinch / n); pinch = n; return; } if (touch.size > 2) return;
  aim.az -= (e.clientX - old[0]) * 0.008; aim.el = Math.min(1.5, Math.max(0.03, aim.el + (e.clientY - old[1]) * 0.006)); if (aim.el < 1.2) press($('top'), false);
});
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => touch.delete(e.pointerId));
cv.addEventListener('wheel', (e) => { if (!canTurn()) return; e.preventDefault(); zoom(Math.exp(e.deltaY * 0.001)); }, { passive: false });

let slow = 0;
function loop(now) {
  requestAnimationFrame(loop); const gap = now - last, dt = Math.min(gap / 1000, 0.1); last = now;
  // 連續 1.5 秒左右低於每秒 40 格，就降低解析度
  slow = gap > 25 && gap < 400 ? slow + 1 : Math.max(0, slow - 2); if (slow > 50) { slow = 0; stage.lowerQuality(); } tickFn?.(dt);
  const dir = spinDirection(state), want = spinning && stage.settled ? topSpeed : 0; speed += (want - speed) * Math.min(1, dt * 2.2); angle = stepAngle(angle, dir, speed, dt);
  stage.tick(dt, angle, dir * speed);
  if (ar.active) { const [s, t] = ar.status, e = $('status'); if (e.dataset.s !== s) { e.dataset.s = s; e.lastElementChild.textContent = t; } }
  else { aim.az += drift * dt; const k = Math.min(1, dt * 5); for (const a of ['az', 'el', 'd', 'look']) cam[a] += (aim[a] - cam[a]) * k; stage.orbit(cam); $('status').dataset.s = 'sim'; }
  stage.render();
}
showTitle(); requestAnimationFrame(loop);
// 自動測試用
window.__app = { stage, ar, metrics: () => ar.metrics(), project: (...p) => stage.project(...p), get angle() { return angle; }, get speed() { return speed; }, get state() { return $('status').dataset.s; }, get screen() { return screen; }, get progress() { return progress; } };
