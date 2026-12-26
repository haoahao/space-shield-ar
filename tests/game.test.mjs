import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { Mission, Progress, LEVELS, ORDER, stormSolved, START, FLOWS, partOf, studyFlow } from '../src/game.js';
import { spinDirection, forceAtCoil } from '../src/physics.js';
import { BRIEF, LEVEL_TEXT, LOOK, LESSON, DONE, MENU } from '../src/story.js';
const play = (id) => { const m = new Mission(id); m.predict(m.answer, m.level.cause); if (!m.level.target.positiveUp) m.flip('battery'); if (!m.level.target.northUp) m.flip('magnet'); return m; };
test('受力方向（電流×磁場）與轉向規則四種都一致', () => { for (const positiveUp of [true, false]) for (const northUp of [true, false]) assert.equal(forceAtCoil({ positiveUp, northUp })[1], spinDirection({ positiveUp, northUp })); });
test('三小關答案：逆、逆、順', () => assert.deepEqual(ORDER.map((id) => new Mission(id).answer), [1, 1, -1]));
test('沒有預測就不能動手、通電或看圖層', () => { const m = new Mission('3-2-1'); assert.equal(m.flip('battery'), false); assert.equal(m.power(), false); assert.equal(m.layersOpen, false); assert.equal(m.predict(1, null), false); });
test('擺錯不能通電，擺對才行', () => { const m = new Mission('3-2-2'); m.predict(1, 'current'); m.flip('magnet'); assert.equal(m.power(), false); m.flip('magnet'); m.flip('battery'); assert.equal(m.power(), true); });
test('觀察記錯可以重看，記對才進入看現象', () => { const m = play('3-2-3'); m.power(); assert.equal(m.observe(1), false); assert.equal(m.phase, 'observe'); assert.equal(m.observe(-1), true); assert.equal(m.layersOpen, true); });
test('預測錯誤也能過關，並分開回饋方向與原因', () => { const m = new Mission('3-2-1'); m.predict(-1, 'field'); m.flip('magnet'); m.power(); m.observe(1); assert.deepEqual(m.review, { dirRight: false, causeRight: true }); });
test('點數：三小關共 20，重玩不重複加', () => { const p = new Progress(); for (const id of ORDER) p.complete(id); assert.equal(p.complete('3-2-1'), 0); assert.equal(p.energy, 20); assert.ok(p.distance >= 0); });
test('依序解鎖；存檔損壞時從頭開始', () => { const p = new Progress({ flow: 'play', introSeen: true }); assert.equal(p.can('3-2-2'), false); p.complete('3-2-1'); assert.equal(p.can('3-2-2'), true); assert.deepEqual([...new Progress(JSON.parse(JSON.stringify(p))).done], ['3-2-1']); for (const bad of [null, 5, { done: 'x' }, { done: ['9-9'] }]) assert.equal(new Progress(bad).energy, 0); });
test('風暴：只翻一個可以擋下，不翻或都翻不行', () => { assert.equal(stormSolved(START, 1), false); assert.equal(stormSolved({ positiveUp: false, northUp: true }, 1), true); assert.equal(stormSolved({ positiveUp: true, northUp: false }, 1), true); assert.equal(stormSolved({ positiveUp: false, northUp: false }, 1), false); });
test('每一關的文字齊全，選單包含每一關', () => { const ids = MENU.flatMap((g) => g.items.map((i) => i[0])); for (const id of Object.keys(LEVELS)) { assert.ok(BRIEF[id].length && LEVEL_TEXT[id]); assert.ok(ids.includes(id)); } });
test('看現象分四步：一次只多一種圖層，最後一步才動；再選一次理由才能完成', () => {
  const m = play('3-2-1'); assert.equal(m.move(1), false); m.power(); m.observe(1); const seen = [];
  do { assert.equal(m.canFinish, false); if (!m.moving) assert.equal(m.reflect('field'), false); seen.push([Object.values(m.layers).filter(Boolean).length, m.moving]); } while (m.move(1));
  assert.deepEqual(seen, [[1, false], [2, false], [3, false], [3, true]]); assert.equal(m.reflect(null), false); assert.equal(m.reflect('current'), true); assert.equal(m.canFinish, true); assert.equal(m.move(-1), true); assert.equal(m.canFinish, false);
});
test('玩的階段不出現解釋用語，解釋只在小教室', () => { const said = JSON.stringify([BRIEF, LEVEL_TEXT, LOOK, DONE]); for (const w of ['受力就', '受力跟著', '定則', '反向兩次', '從 N 極走到']) assert.ok(!said.includes(w), w); assert.ok(JSON.stringify(LESSON).includes('反向兩次')); });
test('照流程解鎖：先選流程、看開場，只開放下一步；全部完成才能重看', () => {
  const none = new Progress(); assert.equal(none.flow, null); assert.equal(none.nextStage, null); assert.equal(none.allDone, false); for (const id of ['lesson', '3-2-1', '3-4']) assert.equal(none.can(id), false);
  assert.equal(new Progress({ flow: 'learn' }).can('lesson'), false);
  const l = new Progress({ flow: 'learn', introSeen: true }), p = new Progress({ flow: 'play', introSeen: true });
  assert.equal(l.can('lesson'), true); assert.equal(l.can('3-2-1'), false); assert.equal(p.can('lesson'), false); assert.equal(p.can('3-2-1'), true);
  l.lessonDone = true; assert.equal(l.can('lesson'), false); assert.equal(l.can('3-2-1'), true); for (const id of ORDER) l.complete(id); l.stormCleared = true; assert.equal(l.allDone, true);
  assert.equal(l.can('lesson'), true); assert.equal(l.can('lesson', true), false);
  assert.equal(studyFlow('?flow=play'), 'play'); assert.equal(studyFlow('?flow=learn&x=1'), 'learn'); for (const q of ['', '?flow=', '?flow=x', '?flow=toString']) assert.equal(studyFlow(q), null);
});
test('兩種流程只差小教室的位置，依序走完；選擇會存檔', () => {
  const run = (flow) => { const p = new Progress({ flow }), out = []; for (let id; (id = p.nextStage); ) { out.push(id); if (id === 'lesson') p.lessonDone = true; else if (id === '3-4') p.stormCleared = true; else p.complete(id); } return out; };
  assert.deepEqual(run('learn'), ['lesson', ...ORDER, '3-4']); assert.deepEqual(run('play'), [...ORDER, 'lesson', '3-4']);
  for (const f of Object.values(FLOWS)) assert.deepEqual([...new Set(f.order.map(partOf))], f.parts);
  assert.equal(new Progress(JSON.parse(JSON.stringify(new Progress({ flow: 'play' })))).flow, 'play'); assert.equal(new Progress({ flow: 'x' }).flow, null);
});
