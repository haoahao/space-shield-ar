import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { focalPx } from '../src/optics.js';
test('視角 90 度時，焦距等於長邊的一半；橫放直放結果相同', () => { assert.ok(Math.abs(focalPx(1280, 720, 90) - 640) < 1e-9); assert.equal(focalPx(720, 1280, 62), focalPx(1280, 720, 62)); });
test('只有 tracker.js 載入 MindAR，畫面模組不依賴它', () => { for (const f of ['physics', 'pose', 'optics', 'models', 'scene']) assert.doesNotMatch(readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'), /from '[^']*(mindar|tracker)/); });
