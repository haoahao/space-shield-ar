// 教具模型：依 2017 年實驗照片重建。單位公釐，z 朝上，桌面 z = 0。
import * as THREE from '../lib/three.module.min.js';

export const SIZE = { washerH: 1.2, magR: 5, magH: 10, base: 11.2, battR: 17, battH: 61.5, coilX: 31, coilTop: 73.6, coilLow: 6 };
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

function labelTexture() {
  const c = document.createElement('canvas'); c.width = 2048; c.height = 1024; const x = c.getContext('2d');
  const F = '"PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif';
  x.fillStyle = '#10151c'; x.fillRect(0, 0, 2048, 1024);
  x.fillStyle = '#c4481a'; x.fillRect(0, 0, 2048, 150); x.fillStyle = '#e9e4d8'; x.fillRect(0, 150, 2048, 10);
  for (let i = 0; i < 4; i++) x.fillRect(0, 836 + i * 34, 2048, 12);
  x.textAlign = 'center'; x.textBaseline = 'middle';
  for (const o of [0, 1024]) {
    const m = o + 512;
    x.fillStyle = '#e9e4d8'; x.beginPath(); x.ellipse(m, 470, 330, 235, 0, 0, 7); x.fill();
    x.strokeStyle = '#c4481a'; x.lineWidth = 9; x.beginPath(); x.ellipse(m, 470, 306, 211, 0, 0, 7); x.stroke();
    x.fillStyle = '#10151c'; x.font = `900 168px ${F}`; x.fillText('火種源', m, 452);
    x.fillStyle = '#c4481a'; x.font = `700 58px ${F}`; x.fillText('SPACE SHIELD', m, 588);
    x.fillStyle = '#fff'; x.font = `900 120px ${F}`; x.fillText('＋', m, 78); 
    x.fillStyle = '#10151c'; x.fillRect(m - 150, 790, 300, 190); x.fillStyle = '#e9e4d8'; x.font = `900 120px ${F}`; x.fillText('－', m, 890);
    x.font = `500 27px ${F}`; x.fillText('1 號電池', o + 40 + 60, 250); x.fillText('1.5V', o + 100, 290); x.fillText('實驗教具', o + 940, 250); x.fillText('請勿短路', o + 940, 290);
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
  g.add(lathe([[14.2, 58.2], [6.8, 58.2]].map(([r, h]) => [r, h + y0]), mat({ color: 0x8c2f1b, roughness: 0.55 })));
  g.add(lathe([[7, 58.25], [6.4, 58.7], [5.2, 58.9], [4.85, 59.4], [4.75, 60.8], [4.4, 61.35], [3.7, 61.5], [0, 61.5]].map(([r, h]) => [r, h + y0]), steel));
  // 印刷外皮，上下緣收圓
  const h = 53.4, tube = new THREE.Mesh(new THREE.CylinderGeometry(R, R, h, 96, 1, true), body({ map: labelTexture() }));
  tube.rotation.set(Math.PI / 2, -Math.PI / 2, 0); tube.position.z = y0 + 3.2 + h / 2; g.add(tube);
  g.add(lathe([[R, 56.6], [16.85, 57.1], [16.3, 57.35], [15.8, 57.3]].map(([r, k]) => [r, k + y0]), body({ color: 0xc4481a })));
  g.add(lathe([[15.8, 2.5], [16.3, 2.45], [16.85, 2.7], [R, 3.2]].map(([r, k]) => [r, k + y0]), body({ color: 0x10151c })));
  g.traverse((m) => { if (m.isMesh) m.material.side = THREE.DoubleSide; });
  g.position.z = SIZE.base + H / 2; return shadow(g);
}

// 鍍鎳釹鐵硼磁鐵與墊圈。兩端細色環標示極性：紅 N、藍 S
export function makeMagnet() {
  const { washerH: w, magR: R, magH: H } = SIZE, g = new THREE.Group();
  const nickel = mat({ color: 0xc9c7c1, metalness: 1, roughness: 0.13 });
  const body = lathe([[0, 0], [R - 0.5, 0], [R - 0.13, 0.13], [R, 0.5], [R, H - 0.5], [R - 0.13, H - 0.13], [R - 0.5, H], [0, H]], nickel); body.position.z = w; g.add(body);
  const paint = () => mat({ color: 0xffffff, roughness: 0.42, clearcoat: 0.5 });
  const band = (z) => { const m = lathe([[R, 0], [R + 0.09, 0.08], [R + 0.09, 0.92], [R, 1]], paint()); m.position.z = z; g.add(m); return m.material; };
  const low = band(w + 0.9), high = band(w + H - 1.9);
  const zinc = mat({ color: 0xaeb3b5, metalness: 1, roughness: 0.38 });
  g.add(lathe([[3.4, 0.12], [3.5, 0], [8.85, 0], [9, 0.15], [9, w - 0.15], [8.85, w], [3.5, w], [3.4, w - 0.12], [3.4, 0.12]], zinc));
  return { group: shadow(g), setNorthUp(up) { high.color.set(up ? 0xc8201a : 0x1c55c4); low.color.set(up ? 0x1c55c4 : 0xc8201a); } };
}

// 圓角折線
function roundedPath(points, r) {
  const path = new THREE.CurvePath(); let at = points[0].clone();
  for (let i = 1; i < points.length; i++) {
    const p = points[i], next = points[i + 1];
    if (!next) { path.add(new THREE.LineCurve3(at, p.clone())); break; }
    const a = p.clone().add(at.clone().sub(p).setLength(r)), b = p.clone().add(next.clone().sub(p).setLength(r));
    path.add(new THREE.LineCurve3(at, a)); path.add(new THREE.QuadraticBezierCurve3(a, p.clone(), b)); at = b;
  }
  return path;
}
// 兩股細銅線絞在一起；wobble 是手工彎折的不平整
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
function twisted(points, r, material, opt) {
  const g = new THREE.Group(), path = roundedPath(points, r), n = Math.round(path.getLength() * 1.9);
  for (const ph of [0, Math.PI]) g.add(new THREE.Mesh(new THREE.TubeGeometry(new Strand(path, ph, opt), n, 0.42, 7), material));
  return g;
}

export function makeCoil() {
  const { coilX: X, coilTop: T, coilLow: L, magR } = SIZE, g = new THREE.Group();
  const copper = mat({ color: 0xe8a27a, metalness: 1, roughness: 0.25, envMapIntensity: 1.25 }), solder = mat({ color: 0xb9bcc0, metalness: 1, roughness: 0.42 });
  const mid = 41, gapB = 5.2, gapR = 5.6, end = magR + 0.95;
  // 中央接觸點略低，壓在電極上
  const top = (s) => [V(0, 0, T - 0.75), V(s * 5, 0, T + 0.4), V(s * X, 0, T + 1.2)];
  g.add(twisted([...top(1), V(X, 0, mid + gapB)], 4, copper, { seed: 1 }), twisted([V(X, 0, mid - gapB), V(X, 0, L), V(end + 5, 0, L), V(end, 1.4, L)], 4, copper, { seed: 2 }));
  g.add(twisted([...top(-1), V(-X, 0, mid + gapR)], 4, copper, { seed: 3 }), twisted([V(-X, 0, mid - gapR), V(-X, 0, L), V(-end - 5, 0, L), V(-end, -1.4, L)], 4, copper, { seed: 4 }));
  g.add(twisted([V(0, 0, T - 0.8), V(0.5, 0.3, T + 9), V(-0.6, 0.2, T + 21)], 3, copper, { pitch: 3.4, seed: 5 }));
  const joint = (x, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), solder); m.scale.z = 1.5; m.position.set(x, 0, z); g.add(m); };
  joint(X, mid + gapB); joint(X, mid - gapB); joint(-X, mid + gapR); joint(-X, mid - gapR); joint(0, T - 0.1);
  const lead = (x, a, b) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, Math.abs(b - a), 10), solder); m.rotation.x = Math.PI / 2; m.position.set(x, 0, (a + b) / 2); g.add(m); };
  // 小燈泡：玻璃管、燈絲、兩端銲腳
  lead(X, mid - gapB, mid - 3.4); lead(X, mid + gapB, mid + 3.4);
  const glass = lathe([[0, -4], [1.3, -3.8], [1.95, -3], [2.1, -1.4], [2.1, 1.4], [1.95, 3], [1.3, 3.8], [0, 4]], mat({ color: 0xfff1d6, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.38, clearcoat: 1, emissive: 0xff9a3c, emissiveIntensity: 0.35, depthWrite: false }), 36); glass.position.set(X, 0, mid);
  const fil = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 4.2, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc56b).multiplyScalar(2.6) })); fil.rotation.x = Math.PI / 2; fil.position.set(X, 0, mid);
  // 光暈
  const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); gr.addColorStop(0, 'rgba(255,190,100,.85)'); gr.addColorStop(0.3, 'rgba(255,150,60,.28)'); gr.addColorStop(1, 'rgba(255,130,40,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), depthWrite: false })); glow.scale.set(17, 17, 1); glow.position.set(X, 0, mid);
  // 電阻：兩端較粗的本體與色環
  lead(-X, mid - gapR, mid - 3.2); lead(-X, mid + gapR, mid + 3.2);
  const skin = mat({ color: 0xd9bd8c, roughness: 0.5, clearcoat: 0.35 });
  const res = lathe([[0, -3.5], [0.9, -3.45], [1.4, -3], [1.45, -2.2], [1.18, -1.6], [1.18, 1.6], [1.45, 2.2], [1.4, 3], [0.9, 3.45], [0, 3.5]], skin, 32); res.position.set(-X, 0, mid);
  g.add(res); [[-2.55, 1.46, 0x7a4a1e], [-0.95, 1.2, 0x15130f], [0.05, 1.2, 0x15130f], [2.45, 1.46, 0xc9a13a]].forEach(([z, r, k]) => { const m = lathe([[r, -0.3], [r + 0.03, -0.26], [r + 0.03, 0.26], [r, 0.3]], mat({ color: k, roughness: 0.45, metalness: k === 0xc9a13a ? 0.8 : 0 }), 32); m.position.set(-X, 0, mid + z); g.add(m); });
  shadow(g); g.add(fil, glass, glow); return g;
}
