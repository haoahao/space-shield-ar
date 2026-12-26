// 遊戲主流程：畫面切換、任務步驟、按鈕。規則在 game.js，文字在 story.js。版面依 2017 年原版。
import { spinDirection, spinName, stepAngle } from './physics.js';
import { Mission, Progress, LEVELS, GOAL, START, FLOWS, partOf, studyFlow, stormSolved } from './game.js';
import { CAST, INTRO, BRIEF, LEVEL_TEXT, CAUSES, LOOK, DONE, STORM, MENU, LESSON } from './story.js';
import { Stage } from './scene.js';
import { ARSession } from './ar.js';
import { PORTRAIT, STARS, BOLT, ROCK, LIST, BOOK, HAND } from './art.js';

const FOV_KEY = 'spaceshield.fov', study = studyFlow(location.search), SAVE_KEY = study ? `spaceshield.study.${study}` : 'spaceshield.save3', SPEED = 0.8;
const $ = (id) => document.getElementById(id), body = document.body;
const store = { get(k) { try { return localStorage.getItem(k); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch { /* 私密瀏覽時不記 */ } } };
let saved = null; try { saved = JSON.parse(store.get(SAVE_KEY)); } catch { /* 存檔壞了就重來 */ }
let progress = new Progress(saved); if (study) progress.flow = study;
let fov = parseFloat(store.get(FOV_KEY)); if (!(fov >= 45 && fov <= 80)) fov = 62;
$('icE').insertAdjacentHTML('afterbegin', BOLT); $('icD').insertAdjacentHTML('afterbegin', ROCK); $('open').insertAdjacentHTML('afterbegin', LIST); $('finish').insertAdjacentHTML('afterbegin', BOOK); document.querySelector('.stars').innerHTML = STARS;

const stage = new Stage($('view'));
const ar = new ARSession({ video: $('cam'), stage, onEnd: (t) => { showSim(); note(t); } });
let state = { ...START }, spinning = false, playing = true, speed = 0, angle = 0, topSpeed = SPEED, last = 0, epoch = 0, screen = '', mission = null, tickFn = null;
const HOME = { az: 0.2, el: 0.5, d: 300, look: 40 }, TOP = { az: 0, el: 1.5, d: 330, look: 30 };
let aim = { ...HOME }, cam = { ...HOME }, drift = 0;

const resetName = study ? '換下一位學生' : '換人／換流程', press = (b, on) => b.setAttribute('aria-pressed', on);
let noteTimer; const note = (t) => { $('msg').textContent = t; clearTimeout(noteTimer); noteTimer = setTimeout(() => { $('msg').textContent = ''; }, 7000); };
const save = () => store.set(SAVE_KEY, JSON.stringify(progress)), wait = (ms) => new Promise((r) => setTimeout(r, ms)), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const base = () => (ar.active ? 'none' : 'board');

// ---------- 畫面 ----------
function show(name) {
  epoch++; body.classList.remove('cover'); $('hud').style.visibility = ''; screen = name; body.dataset.screen = name; tickFn = null; playing = true; stage.frozen = false;
  $('menu').hidden = name !== 'menu'; $('choose').hidden = name !== 'choose'; $('hud').hidden = !['mission', 'storm', 'free', 'lesson'].includes(name); $('talk').hidden = $('award').hidden = $('quick').hidden = $('finish').hidden = true; $('panel').innerHTML = ''; $('panel').className = '';
  if ($('hud').hidden && ar.active) stopAR();
  stage.storm.on = false; stage.shield.want = 0; stage.setLayers({ current: false, field: false, force: false }); stage.setArrow(false); topSpeed = SPEED;
  stage.setView(name === 'menu' || name === 'choose' ? 'lab' : base()); setTop(false); drift = 0; closeBoxes(); layout(); drawFlow();
}
// 畫面上方提示：目前流程與所在階段
function drawFlow() {
  const id = screen === 'lesson' ? 'lesson' : screen === 'storm' ? '3-4' : screen === 'mission' ? '3-2' : null, f = FLOWS[progress.flow], el = $('flow'); el.hidden = !id; if (!id) return;
  const at = f.parts.indexOf(partOf(id)); el.innerHTML = `<b>${f.name}</b>${f.parts.map((p, i) => `<span class="${i === at ? 'on' : i < at ? 'ok' : ''}"${i === at ? ' aria-current="step"' : ''}>${i + 1} ${p}</span>`).join('▸')}`;
}
function layout() {
  const side = !$('hud').hidden && innerWidth > innerHeight;
  stage.setShift(side ? -innerWidth * 0.17 : 0, screen === 'menu' ? -innerHeight * 0.17 : !$('hud').hidden && !side ? innerHeight * 0.14 : 0); stage.resize();
}
function setTop(on) { press($('top'), on); aim = { ...(on ? TOP : HOME) }; }
function put(s, coil, now = true) { state = { ...s }; stage.setPoles(s.positiveUp, s.northUp, now); stage.setCoil(coil, now); spinning = coil; if (!coil) { speed = 0; angle = 0; } }
const levelBtn = ([id, n], cls) => { const made = !!LEVELS[id] || id === '3-4', open = made && progress.can(id, !!study), done = made && progress.finished(id); return `<button data-id="${id}" class="${cls} ${id === progress.nextStage ? 'now' : ''} ${done ? 'done' : ''}" title="${n}" aria-label="${id} ${n}${made ? '' : '，製作中'}" ${open ? '' : 'disabled'}>${id}</button>`; };
function showMenu() {
  mission = null; show('menu'); put(START, true); stage.shield.want = 0.55; aim = { az: -0.3, el: 0.24, d: 520, look: 46 }; cam = { ...aim }; drift = 0.03;
  const next = progress.nextStage, name = next === 'lesson' ? '概念小教室' : next === '3-4' ? '3-4 即刻防禦' : next && `${next} ${LEVEL_TEXT[next].name}`;
  $('left').innerHTML = MENU[0].items.map((i) => levelBtn(i, '')).join(''); $('right').innerHTML = [...MENU[1].items, ...MENU[2].items].map((i) => levelBtn(i, '')).join('');
  const flow = progress.flow, idle = !flow || progress.allDone;
  $('menuHint').textContent = !flow ? '按「開始遊戲」，選擇學習流程' : !next ? (study ? '本次活動完成！請等老師的指示' : `「${FLOWS[flow].name}」完成！其他任務製作中`) : `${FLOWS[flow].name}　${progress.introSeen ? `下一步：${name}　研發能量 ${progress.energy}／${GOAL}` : '按「開始遊戲」，照順序完成任務'}`;
  $('play').textContent = progress.introSeen ? '繼續遊戲' : '開始遊戲'; $('play').hidden = progress.allDone;
  $('replay').hidden = !progress.introSeen || !!study; $('toFree').hidden = !!study || !idle; $('toLesson').hidden = !!study || !progress.allDone; $('print').hidden = !!study; $('reset').hidden = !flow; $('reset').textContent = resetName;
}
// 一開始先選流程；選好之後固定，要換就從頭開始
function showChoose() { mission = null; show('choose'); put(START, true); stage.shield.want = 0.55; aim = { az: -0.3, el: 0.24, d: 520, look: 46 }; cam = { ...aim }; }
$('cards').onclick = (e) => { const f = e.target.closest('button')?.dataset.flow; if (!f) return; progress = new Progress({ flow: f }); save(); intro(); };
$('back').onclick = showMenu;
const go = (id) => (id === 'lesson' ? startLesson() : id === '3-4' ? startStorm() : startMission(id));
const onward = () => { const n = progress.nextStage; if (n) go(n); else showMenu(); };

// ---------- 對話：逐字顯示。中途離開回傳 false ----------
let advance = null;
async function talk(lines) {
  const me = epoch, T = $('talk'); T.hidden = false;
  for (const l of lines) {
    const type = l.type ?? 'bar', cast = l.cast ?? []; T.dataset.t = type; T.className = l.center ? 'c' : '';
    if (l.scene && (type !== 'bar' || !ar.active)) stage.setView(l.scene); body.classList.toggle('cover', !!l.scene); $('hud').style.visibility = l.scene ? 'hidden' : ''; if (l.scene) stage.renderer.domElement.style.background = '#000';
    $('faceL').innerHTML = type === 'bar' ? PORTRAIT[l.who] : cast[0] ? PORTRAIT[cast[0]] : ''; $('faceR').innerHTML = type === 'pop' ? PORTRAIT[l.who] : cast[1] ? PORTRAIT[cast[1]] : '';
    $('tt').textContent = l.title ?? ''; $('who').textContent = l.who ? CAST[l.who] : ''; const el = $('line'); el.textContent = ''; el.setAttribute('aria-label', l.text);
    let n = 0, act = null; const from = performance.now(); let wake; const sleep = () => new Promise((r) => { wake = r; }); advance = (skip) => { act = skip ? 'skip' : n < l.text.length ? 'full' : 'next'; wake?.(); };
    while (me === epoch) {
      n = calm || act === 'full' ? l.text.length : Math.min(l.text.length, Math.floor((performance.now() - from) / 38)); el.textContent = l.text.slice(0, n);
      if (act === 'next' || act === 'skip') break; act = act === 'full' ? null : act; if (n < l.text.length) await Promise.race([wait(38), sleep()]); else { while (!act && me === epoch) await Promise.race([sleep(), wait(200)]); }
    }
    if (me !== epoch) return false; if (act === 'skip') break;
  }
  T.hidden = true; body.classList.remove('cover'); $('hud').style.visibility = ''; stage.renderer.domElement.style.background = ''; if (screen !== 'intro') stage.setView(base()); return true;
}
$('next').onclick = () => advance?.(false); $('skip').onclick = () => advance?.(true);
function award(text, again) { const me = epoch; $('award').hidden = false; $('awardText').textContent = text; $('awardAgain').hidden = !again; return new Promise((r) => { const end = (v) => { $('award').hidden = true; if (me === epoch) r(v); }; $('awardOk').onclick = () => end('ok'); $('awardAgain').onclick = () => end('again'); }); }

async function intro() { show('intro'); put(START, true); if (await talk(INTRO)) { progress.introSeen = true; save(); onward(); } }

// ---------- 任務 ----------
const icon = (d) => `<svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><g ${d > 0 ? '' : 'transform="translate(48 0) scale(-1 1)"'}><path d="M8 27a16 16 0 1 0 5-14"/><path d="M12 4v10h10"/></g></svg>`;
const dirBtn = (d) => `<button class="btn dir" data-dir="${d}" aria-pressed="false">${icon(d)}${spinName(d)}</button>`;
const pole = (k, v, t, on) => `<button class="btn" data-set="${k}" data-v="${v ? 1 : 0}" aria-pressed="${on}">${t}</button>`;
const poles = () => `<table><tr><td>火種源方向：</td><td>${pole('positiveUp', true, '正極向上', state.positiveUp)}</td><td>${pole('positiveUp', false, '正極向下', !state.positiveUp)}</td></tr><tr><td>魔法石方向：</td><td>${pole('northUp', true, 'N極向上', state.northUp)}</td><td>${pole('northUp', false, 'N極向下', !state.northUp)}</td></tr></table>`;
const layerBtns = () => `<div class="r">${[['current', '電流'], ['field', '磁力線'], ['force', '受力']].map(([k, n]) => `<button class="btn" data-layer="${k}" aria-pressed="${stage.layers[k]}">${n}</button>`).join('')}</div>`;
const slider = () => `<div class="slide"><label class="s" for="spd">軌道速度調整拉桿</label><input id="spd" type="range" min="0" max="2" step="0.05" value="${topSpeed}" style="--v:${topSpeed * 50}%"><div class="r"><button class="pb" data-play="1">PLAY</button><button class="pb" data-play="0">STOP</button></div></div>`;
function hud() { $('hudEnergy').textContent = progress.energy; $('hudDist').textContent = progress.distance; }
async function startMission(id) {
  mission = new Mission(id); show('mission'); put(START, true); $('mNo').textContent = '任務3-2'; $('mName').textContent = '變換隱形力場方向'; hud();
  if (await talk(BRIEF[id]) && await autoAR()) drawMission();
}
// 看現象：一次只多看一樣東西，前三步畫面靜止。只提問，不解釋
function lookView(m) {
  const l = LOOK[m.step - 1], ok = m.review.dirRight;
  const more = m.moving ? `<div class="r">${CAUSES.map(([k, n]) => `<button class="btn" data-idea="${k}" aria-pressed="${m.idea === k}">${n}</button>`).join('')}</div><p class="s">你預測${spinName(m.prediction.dir)}，實際是${spinName(m.answer)}${ok ? '，<span class="good">預測正確</span>' : ''}。</p>${slider()}<p class="s">${m.idea ? '記下來了！點右上角的「完成任務」。' : '選一個你認為的原因，才能完成任務。'}</p>` : '';
  return `<div class="dots" role="img" aria-label="第 ${m.step} 步，共 4 步">${[1, 2, 3, 4].map((n) => `<i class="${n <= m.step ? 'on' : ''}"></i>`).join('')}</div><h4>${m.step}　${l.title}</h4><p style="white-space:pre-line">${l.text}</p>${more}<div class="r">${m.step > 1 ? '<button class="btn" data-step="-1">上一步</button>' : ''}${m.moving ? '' : '<button class="btn y big" data-step="1">下一步</button>'}</div>`;
}
function applyStep() {
  const m = mission; stage.setLayers(m.layers); stage.frozen = !m.moving; playing = m.moving; topSpeed = 0.15; stage.setArrow(m.moving);
  if (!m.moving) { speed = 0; angle = 0; } drawMission();
}
function drawMission(extra = '') {
  const m = mission, t = LEVEL_TEXT[m.id], top = `<h3>隱形力場方向控制區</h3><h4>防禦策略：${t.plan}</h4>`; let h = ''; hud(); $('finish').hidden = !m.canFinish;
  if (m.phase === 'predict') h = `<p class="s">現在正極向上、N 極向上，從上往下看是<b>順時針</b>旋轉。</p><p>${t.task}<br>你預測會怎麼旋轉？</p><div class="r" data-pick="dir">${dirBtn(1)}${dirBtn(-1)}</div><p class="s">為什麼？</p><div class="r" data-pick="cause">${CAUSES.map(([k, n]) => `<button class="btn" data-cause="${k}" aria-pressed="false">${n}</button>`).join('')}</div><button id="ok" class="btn y big" disabled>送出預測</button>`;
  if (m.phase === 'do') h = `<p>${t.task}</p>${poles()}<button id="ok" class="btn y big" ${m.ready ? '' : 'disabled'}>放上線圈</button><p class="s">${m.ready ? '擺好了！點一下線圈，或按「放上線圈」。' : '用手指點電池或磁鐵，就會翻面。'}</p>`;
  if (m.phase === 'observe') h = `<p>從上往下看，線圈實際怎麼旋轉？<br><span class="s">${ar.active ? '從上方看會更清楚。' : '按左邊「從上方看」會更清楚。'}</span></p><div class="r">${dirBtn(1)}${dirBtn(-1)}</div>${extra}`;
  if (m.phase === 'look') h = lookView(m);
  $('panel').innerHTML = top + h; $('panel').scrollTop = 0;
}
$('finish').onclick = async () => { if (!mission?.canFinish) return; $('finish').hidden = true; $('panel').innerHTML = ''; mission.gained = progress.complete(mission.id); save(); hud(); if (await talk(DONE[mission.id])) onward(); };
function setPole(k, v) {
  if (!stage.settled || state[k] === v) return;
  if (screen === 'mission') { if (!mission.flip(k === 'positiveUp' ? 'battery' : 'magnet')) return; put(mission.state, false, false); drawMission(); return; }
  put({ ...state, [k]: v }, screen === 'free' && stage.coilOn, false); if (screen === 'storm') drawStorm(); else drawFree();
}

// ---------- 概念小教室 ----------
let page = 0;
async function startLesson() {
  mission = null; show('lesson'); put(START, false); $('mNo').textContent = '概念小教室'; $('mName').textContent = '單極馬達的原理'; hud(); page = 0;
  if (await talk([{ scene: 'room', who: 'bosh', text: LESSON.before }]) && await autoAR()) drawLesson();
}
function drawLesson() {
  const P = LESSON.pages, l = P[page], last = page === P.length - 1; put(START, l.coil, false); stage.frozen = !l.move; playing = !!l.move; topSpeed = 0.15; speed = 0; angle = 0; stage.setLayers(l.layers); stage.setArrow(!!l.move);
  $('panel').innerHTML = `<h3>概念 ${page + 1}／${P.length}</h3><h4>${l.title}</h4>${l.hand ? `<div class="hand">${HAND}</div>` : ''}<p style="white-space:pre-line">${l.text}</p><div class="r">${page ? '<button class="btn" data-page="-1">上一頁</button>' : ''}<button class="btn y big" data-page="1">${!last ? '下一頁' : progress.flow === 'learn' ? '學會了，開始任務' : '學會了，接受考驗'}</button></div>`; $('panel').scrollTop = 0;
}
function turnPage(d) { if (page + d >= LESSON.pages.length) { progress.lessonDone = true; save(); onward(); } else if (page + d >= 0) { page += d; drawLesson(); } }

// ---------- 3-4 即刻防禦 ----------
let storm = null; const NEED = 1, LIMIT = 20;
async function startStorm() {
  show('storm'); mission = null; put(START, false); storm = { phase: 'talk', left: LIMIT }; $('mNo').textContent = '任務3-4'; $('mName').textContent = '即刻防禦'; hud(); $('panel').className = 'final'; stage.storm.on = true; stage.storm.blocked = false; aim = { ...HOME, el: 0.36, d: 350 };
  if (!await talk(STORM.before) || !await autoAR()) return;
  storm.phase = 'choose'; const me = epoch;
  tickFn = (dt) => { if (storm.phase !== 'choose' || me !== epoch) return; if (ar.active && ['load', 'search'].includes(ar.status[0])) return; storm.left -= dt; clock(); // 還沒認到設計圖時不倒數
    if (storm.left <= 0) launch(true); }; drawStorm();
}
const clock = () => { const c = $('clock'); if (c) c.style.setProperty('--p', `${Math.min(100, (1 - storm.left / LIMIT) * 100)}%`); };
function drawStorm() {
  const c = storm.phase, face = (extra = '') => `<div class="clock" id="clock"><b style="left:50%;top:12%">20s</b><b style="left:86%;top:50%">5s</b><b style="left:50%;top:88%">10s</b><b style="left:15%;top:50%">15s</b>${extra}</div>`; let h = '';
  if (c === 'choose') h = `<h4>讓防護盾逆時針旋轉</h4><div class="r" style="align-items:center">${face()}</div>${poles()}<button id="ok" class="btn y big">啟動防護效果</button>`;
  if (c === 'run') h = `<h4>防護盾啟動中</h4>${face()}`;
  if (c === 'fail') h = `<h4>沒有擋住</h4>${face(storm.late ? '<em>時間到！</em>' : '')}<p>${storm.late ? '防護盾還沒啟動。' : '這樣擺是順時針旋轉，需要的是逆時針。'}</p><button id="ok" class="btn y big">再試一次</button>`;
  if (c === 'win') h = '<p>你完成了最後的考驗，獲得「榮譽科學家」封號！</p><button id="ok" class="btn y big">回主選單</button>';
  $('panel').innerHTML = `<div class="tab">最後的考驗</div>${h}`; clock();
}
async function launch(late = false) {
  if (storm.phase !== 'choose') return; const me = epoch, run = storm; run.phase = 'run'; run.late = late; drawStorm();
  if (!late) { put(state, true, false); stage.shield.want = 1; await wait(1700); if (me !== epoch) return; }
  const win = !late && stormSolved(state, NEED); stage.storm.blocked = win; if (!win) stage.shield.want = 0;
  await wait(win ? 3000 : 1300); if (me !== epoch) return;
  if (win) { progress.stormCleared = true; save(); await award('成功守護地球'); if (!await talk(STORM.after)) return; stage.storm.on = false; }
  run.phase = win ? 'win' : 'fail'; drawStorm();
}

// ---------- 自由實驗 ----------
function startFree() { mission = null; show('free'); put(START, true); $('mNo').textContent = '自由實驗'; $('mName').textContent = '組裝防護盾'; hud(); stage.setLayers({ field: true }); drawFree(); }
function drawFree() { const on = stage.coilOn; stage.setArrow(on); $('panel').innerHTML = `<h3>組裝防護盾控制區</h3>${poles()}<h4>${on ? `從上往下看：${spinName(spinDirection(state))}` : '線圈已拿下'}</h4>${layerBtns()}<div class="r"><button id="ok" class="btn y">${on ? '拿下線圈' : '放上線圈'}</button><button class="btn y" data-shield="1" aria-pressed="${stage.shield.want > 0}">啟動防護效果</button></div>${slider()}`; }

$('panel').addEventListener('input', (e) => { if (e.target.id === 'spd') { topSpeed = +e.target.value; e.target.style.setProperty('--v', `${topSpeed * 50}%`); playing = true; } });
$('panel').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b || b.disabled) return; const d = b.dataset;
  if (d.layer) { stage.setLayers({ [d.layer]: !stage.layers[d.layer] }); press(b, stage.layers[d.layer]); return; }
  if (d.play) { playing = d.play === '1'; return; }
  if (d.shield) { stage.shield.want = stage.shield.want ? 0 : 1; press(b, stage.shield.want > 0); return; }
  if (d.page) { turnPage(+d.page); return; }
  if (d.idea) { if (mission?.reflect(d.idea)) { const y = $('panel').scrollTop; drawMission(); $('panel').scrollTop = y; } return; }
  if (d.step) { if (mission?.move(+d.step)) applyStep(); return; }
  if (d.set) { setPole(d.set, d.v === '1'); return; }
  if (screen === 'mission') {
    if (mission.phase === 'predict' && (d.dir || d.cause)) { for (const x of b.parentElement.children) press(x, x === b); $('ok').disabled = $('panel').querySelectorAll('[aria-pressed=true]').length < 2; return; }
    if (mission.phase === 'observe' && d.dir && speed > SPEED * 0.6) {
      if (!mission.observe(+d.dir)) { drawMission('<p class="off">和實際的方向不一樣，換到從上方看，再看一次。</p>'); return; }
      const m = mission, me = epoch, pick = await award(m.review.dirRight ? '隱形力場方向預測正確' : '成功變換隱形力場方向', true); if (me !== epoch) return; if (pick === 'again') { startMission(m.id); return; }
      stage.shield.want = 0; setTop(false); applyStep(); return;
    }
    if (b.id !== 'ok') return;
    if (mission.phase === 'predict') { const v = (s) => $('panel').querySelector(`[data-pick=${s}] [aria-pressed=true]`)?.dataset; if (mission.predict(+v('dir').dir, v('cause').cause)) { put(START, false, false); drawMission(); } } else if (mission.phase === 'do' && stage.settled && mission.power()) { put(state, true, false); stage.shield.want = 0.4; drawMission(); }
  } else if (screen === 'storm' && b.id === 'ok') { if (storm.phase === 'choose') { if (stage.settled) launch(); } else if (storm.phase === 'fail') startStorm(); else if (storm.phase === 'win') showMenu(); } else if (screen === 'free' && b.id === 'ok') { if (stage.settled) { put(state, !stage.coilOn, false); drawFree(); } }
});
for (const id of ['left', 'right', 'quick']) $(id).addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || b.disabled) return; if (b.dataset.id) go(b.dataset.id); else if (b.dataset.home) showMenu(); else if (b.dataset.free) startFree(); });
$('open').onclick = () => { const q = $('quick'); q.hidden = !q.hidden; q.innerHTML = MENU.map((g) => `<p>${g.title}</p><div>${g.items.map((i) => levelBtn(i, 'btn')).join('')}</div>`).join('') + `<div><button class="btn" data-id="lesson" ${progress.can('lesson', !!study) ? '' : 'disabled'}>概念小教室</button>${study ? '' : `<button class="btn" data-free="1" ${!progress.flow || progress.allDone ? '' : 'disabled'}>自由實驗</button>`}`+'<button class="btn" data-home="1">回主選單</button></div>'; };
$('play').onclick = () => (!progress.flow ? showChoose() : progress.introSeen ? onward() : intro()); $('replay').onclick = intro; $('toFree').onclick = startFree; $('toLesson').onclick = startLesson;
$('style').onclick = () => { const on = $('style').getAttribute('aria-pressed') !== 'true'; press($('style'), on); stage.setStyle(on); };
let sure = 0; $('reset').onclick = () => { if (Date.now() - sure > 4000) { sure = Date.now(); $('reset').textContent = '再按一次確定清除'; setTimeout(() => { $('reset').textContent = resetName; }, 4000); return; } sure = 0; progress = new Progress({ flow: study }); save(); if (study) showMenu(); else showChoose(); };

// ---------- AR 與模擬切換；任務進度不受影響 ----------
function closeBoxes() { $('calibBox').hidden = $('statBox').hidden = true; for (const b of ['calib', 'stats']) press($(b), false); stage.guide.visible = false; $('panel').style.visibility = ''; }
function resetLock() { press($('lock'), false); $('lock').textContent = '固定位置'; }
function showSim() { body.classList.remove('ar-on'); $('mode').textContent = '開鏡頭 AR'; stage.setReal(false); press($('real'), false); $('real').textContent = '換成真電池'; resetLock(); closeBoxes(); if (['lab', 'none', 'board'].includes(stage.view)) stage.setView(screen === 'menu' ? 'lab' : 'board'); stage.orbit(cam); stage.resize(); }
function stopAR() { ar.close(); showSim(); }
// 預設用 AR：進入小教室或任務時自動開鏡頭。使用者選了模擬，或鏡頭開不了，就不再自動開
let wantAR = true;
async function autoAR() { const me = epoch; if (wantAR && !ar.active && !$('mode').disabled) await startAR(); return me === epoch; }
async function startAR() {
  const me = epoch; $('mode').disabled = true; const err = await ar.open(fov); $('mode').disabled = false;
  if (err) { wantAR = false; note(`${err}先用模擬模式進行，也可以按「開鏡頭 AR」再試。`); return; } if (me !== epoch && $('hud').hidden) { ar.close(); return; }
  body.classList.add('ar-on'); $('mode').textContent = '改用模擬'; stage.setView('none'); if (screen === 'mission' && mission.phase === 'observe') drawMission();
  try { await ar.track(fov); } catch (e) { console.error(e); stopAR(); note('辨識啟動失敗，已切回模擬模式。請重新整理再試一次。'); }
}
$('mode').onclick = () => { wantAR = !ar.active; if (ar.active) stopAR(); else startAR(); }; $('top').onclick = () => setTop($('top').getAttribute('aria-pressed') !== 'true');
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

// 用手指直接點教具：點電池或磁鐵翻面，點線圈放上或拿下。AR 模式也能用
const canTap = () => (screen === 'mission' && mission?.phase === 'do') || (screen === 'storm' && storm?.phase === 'choose') || (screen === 'free');
let down = null;
cv.addEventListener('pointerdown', (e) => { down = e.isPrimary ? [e.clientX, e.clientY] : null; });
cv.addEventListener('pointermove', (e) => { if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 12) down = null; });
cv.addEventListener('pointerup', (e) => {
  if (!down || !e.isPrimary || !canTap() || !stage.settled) return; down = null; const p = stage.pick(e.clientX, e.clientY);
  if (p === 'battery') setPole('positiveUp', !state.positiveUp); else if (p === 'magnet') setPole('northUp', !state.northUp); else if (p === 'coil' && screen !== 'storm') $('ok')?.click();
});
function drawTips() {
  const on = canTap() && $('talk').hidden && stage.root.visible && !(screen === 'free' && stage.coilOn), T = $('tips'); T.hidden = !on; if (!on) return;
  const a = stage.project(0, 0, 52), b = stage.project(0, 0, 9), mm = Math.hypot(a[0] - b[0], a[1] - b[1]) / 43;
  [[a, 20], [b, 13]].forEach(([p, w], i) => { const el = T.children[i]; el.style.transform = `translate(${Math.max(el.offsetWidth + 4, p[0] - Math.max(w * mm, w * 1.6) - 10)}px,${p[1]}px) translate(-100%,-50%)`; });
}

let slow = 0;
function loop(now) {
  requestAnimationFrame(loop); const gap = now - last, dt = Math.min(gap / 1000, 0.1); last = now;
  // 連續約 1.5 秒低於每秒 40 格，就降低解析度
  slow = gap > 25 && gap < 400 ? slow + 1 : Math.max(0, slow - 2); if (slow > 50) { slow = 0; stage.lowerQuality(); }
  tickFn?.(dt);
  const dir = spinDirection(state), want = spinning && playing && stage.settled ? topSpeed : 0; speed += (want - speed) * Math.min(1, dt * 2.2); angle = stepAngle(angle, dir, speed, dt);
  stage.tick(dt, angle, dir * speed); stage.frame.visible = !$('hud').hidden && (!ar.active || ar.status[0] !== 'search');
  if (ar.active) { const [s, t] = ar.status, e = $('status'); if (e.dataset.s !== s) { e.dataset.s = s; e.lastElementChild.textContent = t; } }
  else { aim.az += drift * dt; const k = Math.min(1, dt * 5); for (const a of ['az', 'el', 'd', 'look']) cam[a] += (aim[a] - cam[a]) * k; stage.orbit(cam); $('status').dataset.s = 'sim'; }
  stage.render(); drawTips();
}
showMenu(); requestAnimationFrame(loop);
// 自動測試用
window.__app = { stage, ar, metrics: () => ar.metrics(), project: (...p) => stage.project(...p), get angle() { return angle; }, get speed() { return speed; }, get state() { return $('status').dataset.s; }, get screen() { return screen; }, get progress() { return progress; } };
