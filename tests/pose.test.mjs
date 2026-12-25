import test from 'node:test'; import assert from 'node:assert/strict';
import { PoseKeeper } from '../src/pose.js';
const M = (x, y = 0, z = -500) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1], K = () => new PoseKeeper({ unitPerMm: 1 });
test('還沒認到圖時沒有位置', () => { const k = K(); assert.equal(k.update(null, 0), null); assert.equal(k.state, 'search'); });
test('圖卡被遮住時沿用最後位置，恢復後記錄時間', () => { const k = K(); k.update(M(3), 0); assert.equal(k.update(null, 100)[12], 3); assert.equal(k.state, 'hold'); k.update(M(4), 900); assert.equal(k.state, 'track'); assert.equal(k.lossCount, 1); assert.deepEqual(k.recoveries, [800]); });
test('單次跳走的錯誤位置會被擋掉', () => { const k = K(); k.update(M(0), 0); assert.equal(k.update(M(200), 1)[12], 0); assert.equal(k.update(M(1), 2)[12], 1); });
test('真的移動圖卡時，連續確認後會跟上', () => { const k = K(); k.update(M(0), 0); let p; for (let i = 0; i < 4; i++) p = k.update(M(200 + i), i); assert.equal(p[12], 203); });
test('固定位置後不再更新，解除後恢復', () => { const k = K(); assert.equal(k.lock(true), false); k.update(M(0), 0); assert.equal(k.lock(true), true); assert.equal(k.update(M(9), 1)[12], 0); k.lock(false); assert.equal(k.update(M(9), 2)[12], 9); });
test('飄移量：左右交替 1 公釐時為 1 公釐', () => { const k = K(); for (let i = 0; i < 20; i++) k.update(M(i % 2 ? 1 : -1), i); assert.ok(Math.abs(k.jitterMm() - 1) < 1e-9); });
