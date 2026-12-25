import test from 'node:test'; import assert from 'node:assert/strict';
import { spinDirection, spinName, stepAngle } from '../src/physics.js';
const T = [[true, true, '順時針'], [true, false, '逆時針'], [false, true, '逆時針'], [false, false, '順時針']];
for (const [p, n, want] of T) test(`正極${p ? '上' : '下'}、N極${n ? '上' : '下'} → ${want}`, () => assert.equal(spinName(spinDirection({ positiveUp: p, northUp: n })), want));

// 獨立驗證：用必歐－沙伐定律算磁場，再積分整條導線受的力矩
function field(p) { // N 極朝上的柱形磁鐵 ＝ 表面電流環，方向逆時針
  const R = 0.0075, L = 0.01, N = 90, M = 6, B = [0, 0, 0];
  for (let i = 0; i < M; i++) for (let k = 0; k < N; k++) {
    const z = -L / 2 + (L * (i + 0.5)) / M, a = (2 * Math.PI * k) / N, r = [p[0] - R * Math.cos(a), p[1] - R * Math.sin(a), p[2] - z], d = [-Math.sin(a), Math.cos(a), 0], n3 = Math.hypot(...r) ** 3;
    B[0] += (d[1] * r[2]) / n3; B[1] += (-d[0] * r[2]) / n3; B[2] += (d[0] * r[1] - d[1] * r[0]) / n3;
  } return B;
}
function torque(positiveUp, northUp) {
  let P = [[0, 0, 0.075], [0.027, 0, 0.075], [0.027, 0, 0], [0.0085, 0, 0]]; if (!positiveUp) P = P.reverse(); // 電流走向
  let t = 0; const s = northUp ? 1 : -1;
  for (let i = 1; i < P.length; i++) for (let k = 0; k < 60; k++) {
    const u = (k + 0.5) / 60, a = P[i - 1], b = P[i], x = a[0] + (b[0] - a[0]) * u, z = a[2] + (b[2] - a[2]) * u, dx = (b[0] - a[0]) / 60, dz = (b[2] - a[2]) / 60, B = field([x, 0, z]);
    t += x * s * (dz * B[0] - dx * B[2]);
  } return t;
}
for (const [p, n] of T) test(`力矩積分與規則一致：正極${p ? '上' : '下'}、N極${n ? '上' : '下'}`, () => assert.equal(Math.sign(torque(p, n)), spinDirection({ positiveUp: p, northUp: n })));
test('角度更新：順時針變小、逆時針變大，並保持在一圈內', () => { assert.ok(stepAngle(1, -1, 1, 0.01) < 1); assert.ok(stepAngle(1, 1, 1, 0.01) > 1); const a = stepAngle(0, -1, 1, 0.01); assert.ok(a > 0 && a < 2 * Math.PI); });
