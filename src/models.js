// 教具模型：依 2017 年實驗照片重建。單位公釐，z 朝上，桌面 z = 0。
import * as THREE from '../lib/three.module.min.js';

// 依教具近照估計：兩顆磁鐵各高 7，線圈寬約 70、高約 80
export const SIZE = { washerH: 1.2, magR: 5, magH: 14, base: 15.2, battR: 17, battH: 61.5, coilL: -36.5, coilR: 33.5, coilTop: 84.5, coilLow: 8.2 };
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const mat = (o) => new THREE.MeshPhysicalMaterial(o);
const shadow = (o) => { o.traverse((m) => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } }); return o; };
// 以輪廓旋轉成形；輪廓點為 [半徑, 高度]，完成後 z 朝上
function lathe(profile, material, seg = 72) {
  const m = new THREE.Mesh(new THREE.LatheGeometry(profile.map(([r, h]) => new THREE.Vector2(r, h)), seg), material);
  m.rotation.x = Math.PI / 2; return m;
}

// 反光環境：深色房間加幾片柔光燈，金屬才有東西可以映照
export function makeEnvironment(renderer) {
  const s = new THREE.Scene(), g = new THREE.BoxGeometry(1, 1, 1);
  const add = (c, k, p, z) => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(...p); m.scale.set(...z); s.add(m); };
  add(0x9aa4ad, 0.75, [0, 0, 0], [20, 12, 20]);
  add(0x6b5a48, 0.7, [0, -5.8, 0], [19, 0.2, 19]);
  add(0xfffaf0, 9, [-3, 5.7, 1], [6, 0.1, 3]); add(0xffffff, 7, [5, 5.7, -4], [3, 0.1, 5]);
  add(0xdcecff, 5, [-9.8, 1.5, 2], [0.1, 5, 4]); add(0xffffff, 3, [9.8, 0.5, 4], [0.1, 6, 1.2]);
  add(0x20262c, 1, [3, -1, 9.8], [5, 8, 0.1]);
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.02).texture; p.dispose(); return t;
}

const FONT = '"PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
function labelTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  x.fillStyle = '#0b0c0f'; x.fillRect(0, 0, 2048, 1024); x.fillStyle = '#e6e7e8'; x.fillRect(0, 700, 2048, 324);
  x.fillStyle = '#0b0c0f'; for (let i = 0; i < 4; i++) x.fillRect(0, 738 + i * 62, 2048, 26); x.fillStyle = '#e6e7e8';
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const o of [0, 1024]) {
    const m = o + 512; x.fillStyle = '#e6e7e8'; x.beginPath(); x.ellipse(m, 370, 372, 300, 0, 0, 7); x.fill();
    x.fillStyle = '#9da1a5'; x.beginPath(); x.ellipse(m, 370, 340, 262, 0, 0, 7); x.fill(); x.fillStyle = '#c9ccce'; x.beginPath(); x.ellipse(m, 370, 326, 248, 0, 0, 7); x.fill();
    x.fillStyle = '#0b0c0f'; x.font = `900 176px ${FONT}`; x.fillText('火種源', m, 322); x.fillStyle = '#c4202a'; x.font = 'italic 900 92px Arial,sans-serif'; x.fillText('SHIELD', m, 474);
    x.fillStyle = '#e6e7e8'; x.beginPath(); x.ellipse(m, 850, 150, 104, 0, 0, 7); x.fill(); x.fillStyle = '#0b0c0f'; x.font = '900 170px Arial,sans-serif'; x.fillText('D', m, 858);
    x.fillStyle = '#e6e7e8'; x.font = '900 110px Arial,sans-serif'; x.fillText('+', o + 60, 80);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

export function makeBattery() {
  const { battR: R, battH: H } = SIZE, g = new THREE.Group(), y0 = -H / 2;
  const steel = mat({ color: 0xd3d6d8, metalness: 1, roughness: 0.24 });
  const body = (o) => mat({ metalness: 0.15, roughness: 0.36, clearcoat: 0.7, clearcoatRoughness: 0.18, ...o });
  // 金屬外殼：下緣捲邊、內凹的負極、上緣捲邊、突起的正極
  g.add(lathe([[0, 1.1], [7.5, 1.1], [8.3, 0.5], [9.5, 0.9], [13.4, 0.9], [14.2, 0.1], [15.6, 0], [16.3, 0.5], [16.5, 1.4], [16.1, 2.4], [15.8, 3]].map(([r, h]) => [r, h + y0]), steel));
  g.add(lathe([[15.8, 57], [16.3, 57.6], [16.5, 58.3], [16.1, 59], [15.3, 59.2], [14.5, 58.9], [14.1, 58.2]].map(([r, h]) => [r, h + y0]), steel));
  g.add(lathe([[14.2, 58.2], [6.8, 58.2]].map(([r, h]) => [r, h + y0]), mat({ color: 0xb3261f, roughness: 0.5 })));
  g.add(lathe([[7, 58.25], [6.4, 58.7], [5.2, 58.9], [4.85, 59.4], [4.75, 60.8], [4.4, 61.35], [3.7, 61.5], [0, 61.5]].map(([r, h]) => [r, h + y0]), steel));
  // 印刷外皮，上下緣收圓
  const h = 53.4, tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 96, 1, true), body({ map: labelTexture() }));
  tube.rotation.set(Math.PI / 2, -Math.PI / 2, 0); tube.position.z = y0 + 3.2 + h / 2; g.add(tube);
  g.add(lathe([[R, 56.6], [16.85, 57.1], [16.3, 57.35], [15.8, 57.3]].map(([r, k]) => [r, k + y0]), body({ color: 0xd5d8da, metalness: 1, roughness: 0.25 })));
  g.add(lathe([[15.8, 2.5], [16.3, 2.45], [16.85, 2.7], [R, 3.2]].map(([r, k]) => [r, k + y0]), body({ color: 0x0b0c0f })));
  g.traverse((m) => { if (m.isMesh) m.material.side = THREE.DoubleSide; });
  g.position.z = SIZE.base + H / 2; return shadow(g);
}

// 兩顆疊放的鍍鎳釹鐵硼磁鐵與墊圈。色環標示極性：紅 N、藍 S。body 可翻面，墊圈不動
export function makeMagnet() {
  const { washerH: w, magR: R, magH: H } = SIZE, g = new THREE.Group(), h = H / 2;
  const plain = new THREE.Group(), tech = new THREE.Group();
  const nickel = mat({ color: 0xc9c7c1, metalness: 1, roughness: 0.15 }), body = new THREE.Group();
  for (const z of [-h, 0]) { const m = lathe([[0, 0], [R - 0.5, 0], [R - 0.13, 0.13], [R, 0.5], [R, h - 0.5], [R - 0.13, h - 0.13], [R - 0.5, h], [0, h]], nickel); m.position.z = z; plain.add(m); }
  const band = (z, color) => { const m = lathe([[R, 0], [R + 0.09, 0.08], [R + 0.09, 1.52], [R, 1.6]], mat({ color, roughness: 0.42, clearcoat: 0.5 })); m.position.z = z; plain.add(m); };
  band(h - 2.5, 0xc8201a); band(-h + 0.9, 0x1c55c4);
  // 機械外殼：八角艙體、藍綠燈窗、黃黑警示條
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 256; const q = cv.getContext('2d'); q.fillStyle = '#e9eeee'; q.fillRect(0, 0, 1024, 256);
  for (let i = 0; i < 8; i++) { const o = i * 128; q.fillStyle = '#12181b'; q.fillRect(o, 0, 9, 256);
    if (i % 2) for (let r = 0; r < 3; r++) { q.fillStyle = '#12181b'; q.fillRect(o + 18, 18 + r * 78, 100, 64); q.fillStyle = '#45e3dc'; q.fillRect(o + 28, 26 + r * 78, 80, 48); }
    else { q.save(); q.beginPath(); q.rect(o + 20, 84, 96, 88); q.clip(); q.fillStyle = '#f2c230'; q.fillRect(o, 84, 128, 88); q.strokeStyle = '#12181b'; q.lineWidth = 15; for (let k = -4; k < 8; k++) { q.beginPath(); q.moveTo(o + k * 32, 172); q.lineTo(o + k * 32 + 60, 84); q.stroke(); } q.restore(); q.fillStyle = '#7d878a'; q.fillRect(o + 20, 22, 96, 44); q.fillRect(o + 20, 190, 96, 44); } }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 8;
  const hull = new THREE.Mesh(new THREE.CylinderGeometry(7.6, 7.6, H - 2.4, 8, 1, true), mat({ map: tx, metalness: 0.35, roughness: 0.42, emissive: 0x2fd6cf, emissiveMap: tx, emissiveIntensity: 0.12 })); hull.rotation.x = Math.PI / 2; tech.add(hull);
  for (const z of [-h + 0.6, h - 0.6]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(6.6, 6.6, 1.2, 8), mat({ color: 0x23292c, metalness: 0.8, roughness: 0.4 })); m.rotation.x = Math.PI / 2; m.position.z = z; tech.add(m); }
  body.add(plain, tech);
  // N、S 標示：永遠面向鏡頭，貼在磁鐵右側，跟著磁鐵翻面
  const tags = [];
  const tag = (text, color, z) => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = color; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '900 60px Arial,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 48, 52); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, toneMapped: false, depthTest: false })); s.scale.set(6, 6, 1); s.center.set(-1.3, 0.5); s.position.z = z; s.renderOrder = 4; body.add(s); tags.push(s); };
  tag('N', '#c8201a', h - 3); tag('S', '#1c55c4', -h + 3);
  body.position.z = w + h; g.add(body);
  const zinc = mat({ color: 0xaeb3b5, metalness: 1, roughness: 0.38 });
  g.add(lathe([[3.4, 0.12], [3.5, 0], [8.85, 0], [9, 0.15], [9, w - 0.15], [8.85, w], [3.5, w], [3.4, w - 0.12], [3.4, 0.12]], zinc));
  return { group: shadow(g), body, style(real) { plain.visible = real; tech.visible = !real; }, showTags(on) { for (const t of tags) t.visible = on; } };
}

// 圓角折線
function roundedPath(points, rMax = 4) {
  const path = new THREE.CurvePath(); let at = points[0].clone();
  for (let i = 1; i < points.length; i++) {
    const p = points[i], next = points[i + 1], r = next ? Math.min(rMax, 0.45 * at.distanceTo(p), 0.45 * p.distanceTo(next)) : 0;
    if (!next) { path.add(new THREE.LineCurve3(at, p.clone())); break; }
    const a = p.clone().add(at.clone().sub(p).setLength(r)), b = p.clone().add(next.clone().sub(p).setLength(r));
    path.add(new THREE.LineCurve3(at, a)); path.add(new THREE.QuadraticBezierCurve3(a, p.clone(), b)); at = b;
  }
  return path;
}
// gap 為 0 是單股線；大於 0 是兩股絞在一起。wobble 是手工彎折的不平整
class Strand extends THREE.Curve {
  constructor(path, phase, { pitch = 4.6, gap = 0.36, wobble = 0.35, seed = 0 } = {}) { super(); Object.assign(this, { path, phase, pitch, gap, wobble, seed, len: path.getLength() }); }
  getPoint(t, out = new THREE.Vector3()) {
    const p = this.path.getPointAt(t), d = this.path.getTangentAt(t), s = t * this.len;
    const u = V(0, 1, 0).cross(d).normalize(), v = d.clone().cross(u), a = this.phase + (s / this.pitch) * 2 * Math.PI, fade = Math.min(1, s / 6, (this.len - s) / 6);
    p.addScaledVector(u, Math.cos(a) * this.gap + fade * this.wobble * Math.sin(s * 0.21 + this.seed)).addScaledVector(v, Math.sin(a) * this.gap + fade * this.wobble * Math.sin(s * 0.33 + this.seed * 2));
    return out.copy(p);
  }
  // 弧長近似均勻，直接用參數即可，省去大量取樣
  getPointAt(t, o) { return this.getPoint(t, o); } getTangentAt(t, o) { return this.getTangent(t, o); }
}
function twisted(points, material, opt) {
  const g = new THREE.Group(), path = roundedPath(points, 2), n = Math.max(12, Math.round(path.getLength() * 3));
  for (const ph of [0, Math.PI]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new Strand(path, ph, { pitch: 3.2, gap: 0.4, wobble: 0.1, ...opt }), n, 0.4, 7), material));
  return g;
}
function wire(points, material, seed, wobble = 0.35) {
  const path = roundedPath(points, 5), n = Math.max(10, Math.round(path.getLength() * 1.2));
  return new THREE.Mesh(new THREE.TubeGeometry(new Strand(path, 0, { gap: 0, wobble, seed }), n, 0.42, 8), material);
}

// 單股細銅線彎成的框：左側接小燈泡，右側接電阻，底邊貼著磁鐵側面。
// 回傳 paths：電流從上方接點沿左右兩臂到磁鐵的路線，給電流動畫使用。
export function makeRealCoil() {
  const { coilL: L, coilR: R, coilTop: T, coilLow: Z, magR, base, battH } = SIZE, g = new THREE.Group(), side = magR + 0.42;
  const copper = mat({ color: 0xd98a5f, metalness: 1, roughness: 0.27, envMapIntensity: 1.3 }), solder = mat({ color: 0xc3c6ca, metalness: 1, roughness: 0.36 });
  const tip = V(0, 0, base + battH + 0.3), P = (x, z, y = 0) => V(x, y, z);
  const l1 = [P(-1, T - 0.6), P(-14, T + 1.6), P(L + 2, T + 0.6), P(L - 0.4, T - 14), P(L, 62)], l2 = [P(L, 30), P(L - 0.6, 12), P(L + 4, 5.4), P(-14, 7, -2.6), P(-3.5, Z, -side), P(0, Z, -side)];
  const r1 = [P(6, T - 0.4), P(17, T - 4), P(R - 3, T - 8.5), P(R - 1.4, T - 14), P(R, 60)], r2 = [P(R, 26), P(R - 1, 16), P(R - 5, 13.6), P(14, 10, -2.6), P(3.5, Z, -side), P(0, Z, -side)];
  g.add(wire([tip, P(-0.4, T - 4), P(-1, T - 0.6)], copper, 9, 0), wire([P(5.4, T - 0.4), P(4.4, T + 9), P(4.2, T + 24)], copper, 5));
  g.add(wire(l1, copper, 1), wire(l2, copper, 2), wire(r1, copper, 3), wire(r2, copper, 4));
  const st = (a, b, s) => g.add(twisted([a, b], solder, { seed: s }));
  st(P(-1, T - 0.6), P(6, T - 0.4), 1); st(P(L, 62.6), P(L + 0.3, 51), 2); st(P(L + 0.3, 39), P(L, 29.4), 3); st(P(R, 60.6), P(R + 0.2, 51), 4); st(P(R + 0.2, 37), P(R, 25.4), 5);
  // 小燈泡向外伸出；電阻直接串在右臂上
  const bz = 45, bx = L - 5;
  g.add(wire([P(L + 0.3, 51.5), P(L - 1.5, 47.4), P(bx, bz + 0.7)], solder, 0, 0), wire([P(bx, bz - 0.7), P(L - 1.5, 42.6), P(L + 0.3, 38.5)], solder, 0, 0));
  g.add(wire([P(R + 0.2, 51.4), P(R, 47)], solder, 0, 0), wire([P(R, 41), P(R + 0.2, 36.6)], solder, 0, 0));
  const glass = lathe([[0, 0], [1.5, 0.1], [1.9, 0.8], [1.95, 5.2], [1.5, 6.4], [0.7, 7], [0, 7.1]], mat({ color: 0xfff1d6, roughness: 0.04, transparent: true, opacity: 0.4, clearcoat: 1, depthWrite: false }), 36);
  const holder = new THREE.Group(); holder.add(glass); holder.rotation.y = -Math.PI / 2; holder.position.set(bx, 0, bz);
  const filMat = new THREE.MeshBasicMaterial({ color: 0x5a4a3a });
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 3.6, 10), filMat); fil.rotation.z = Math.PI / 2; fil.position.set(bx - 3, 0, bz);
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,190,100,.85)'); gr.addColorStop(0.3, 'rgba(255,150,60,.28)'); gr.addColorStop(1, 'rgba(255,130,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false })); glow.scale.set(19, 19, 1); glow.position.set(bx - 3, 0, bz);
  const res = lathe([[0, -3.3], [0.9, -3.25], [1.35, -2.8], [1.4, -2.1], [1.1, -1.5], [1.1, 1.5], [1.4, 2.1], [1.35, 2.8], [0.9, 3.25], [0, 3.3]], mat({ color: 0xd9bd8c, roughness: 0.5, clearcoat: 0.35 }), 32); res.position.set(R, 0, 44); g.add(res);
  for (const [z, r, k] of [[-2.4, 1.4, 0x7a4a1e], [-0.9, 1.12, 0x15130f], [0.1, 1.12, 0x15130f], [2.35, 1.4, 0xc9a13a]]) { const m = lathe([[r, -0.3], [r + 0.03, -0.26], [r + 0.03, 0.26], [r, 0.3]], mat({ color: k, roughness: 0.45 }), 32); m.position.set(R, 0, 44 + z); g.add(m); }
  shadow(g); g.add(fil, holder, glow);
  const paths = [roundedPath([tip, ...l1, P(L, 51), P(bx - 1, bz), P(L, 39), ...l2], 3), roundedPath([tip, P(-0.4, T - 4), ...r1, ...r2], 3)];
  return { group: g, paths, setLit(on) { glow.visible = on; filMat.color.set(0xffc56b).multiplyScalar(on ? 2.6 : 0.3); } };
}

// 原版風格線圈：橘色粗銅管、細導線、藍綠電阻、黃色燈管，四角標 A、B、C、D
export function makeCoil() {
  const { coilR: R, coilLow: Z, magR, base, battH } = SIZE, g = new THREE.Group(), P = (x, z, y = 0) => V(x, y, z), top = base + battH + 5, W = R + 1;
  const orange = mat({ color: 0xf08a12, metalness: 0.45, roughness: 0.26, clearcoat: 0.6, emissive: 0x7a3300, emissiveIntensity: 0.25 }), silver = mat({ color: 0xdfe5e8, metalness: 0.9, roughness: 0.3 });
  const tube = (pts, r, m, bend = 11) => { const p = roundedPath(pts, bend); g.add(new THREE.Mesh(new THREE.TubeGeometry(p, Math.max(8, Math.round(p.getLength() * 1.4)), r, 14), m)); for (const e of [pts[0], pts.at(-1)]) { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), m); c.position.copy(e); g.add(c); } };
  const tip = P(0, base + battH + 0.4), reach = magR + 3.4;
  tube([P(0, base + battH + 1.6), P(0, top + 42)], 1.5, orange);
  tube([P(-W, 62), P(-W, top), P(0, top), P(W, top), P(W, 62)], 1.55, orange);
  tube([P(-W, 34), P(-W, Z + 1), P(-reach, Z)], 1.55, orange); tube([P(W, 34), P(W, Z + 1), P(reach, Z)], 1.55, orange);
  for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(P(s * reach, Z), P(s * magR, Z)), 4, 0.42, 8), silver));
  for (const s of [-1, 1]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.LineCurve3(P(s * W, 62), P(s * W, 34)), 4, 0.42, 8), silver));
  const res = lathe([[0, -5], [0.9, -4.6], [2, -3.4], [2.1, -2.2], [1.25, -1], [1.25, 1], [2.1, 2.2], [2, 3.4], [0.9, 4.6], [0, 5]], mat({ color: 0x1fc3dc, roughness: 0.22, clearcoat: 1 }), 28); res.position.set(-W, 0, 48); g.add(res);
  const lampMat = mat({ color: 0xf4e87a, emissive: 0xffe95c, emissiveIntensity: 0.2, roughness: 0.25, clearcoat: 1 }), lamp = new THREE.Mesh(new THREE.CapsuleGeometry(1.05, 6.4, 6, 16), lampMat); lamp.rotation.z = Math.PI / 2; lamp.position.set(W + 4.4, 0, 48); g.add(lamp);
  shadow(g);
  const letters = new THREE.Group(); for (const [t, x, z] of [['A', -W - 7, top + 5], ['B', -W - 7, Z - 1], ['C', W + 7, Z - 1], ['D', W + 7, top + 5]]) {
    const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); k.font = '900 104px Arial,sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.lineWidth = 9; k.strokeStyle = 'rgba(40,52,58,.75)'; k.strokeText(t, 64, 70); k.fillStyle = '#fff'; k.fillText(t, 64, 70);
    const m = new THREE.CanvasTexture(c); m.colorSpace = THREE.SRGBColorSpace; const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: m, toneMapped: false, depthTest: false })); s.scale.set(11, 11, 1); s.position.set(x, 0, z); s.renderOrder = 4; letters.add(s);
  } g.add(letters);
  const paths = [roundedPath([tip, P(0, top), P(-W, top), P(-W, Z), P(-magR, Z)], 11), roundedPath([tip, P(0, top), P(W, top), P(W, Z), P(magR, Z)], 11)];
  return { group: g, paths, letters, setLit(on) { lampMat.emissiveIntensity = on ? 1.5 : 0.1; } };
}
