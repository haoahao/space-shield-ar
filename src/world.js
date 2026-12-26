// 場景：太空實驗室與恆星爆炸。全部由程式繪製，沒有使用原版素材。
import * as THREE from '../lib/three.module.min.js';

function wallTexture() {
  const W = 2048, H = 1024, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), n = 4, w = W / n;
  x.fillStyle = '#0c2630'; x.fillRect(0, 0, W, H);
  const poly = (p, f) => { x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
  for (let i = 0; i < n; i++) {
    const o = i * w, win = [[o + 96, 150], [o + w - 96, 150], [o + w - 46, 250], [o + w - 46, 520], [o + w - 110, 610], [o + 110, 610], [o + 46, 520], [o + 46, 250]];
    const g = x.createLinearGradient(0, 80, 0, 700); g.addColorStop(0, '#2b5663'); g.addColorStop(1, '#12333e'); x.fillStyle = g; x.fillRect(o + 14, 60, w - 28, 640);
    x.strokeStyle = '#061820'; x.lineWidth = 34; poly(win); x.stroke(); x.strokeStyle = '#7fd9db'; x.lineWidth = 5; poly(win); x.stroke();
    x.save(); x.globalCompositeOperation = 'destination-out'; poly(win, '#000'); x.restore();
    // 立柱、散熱孔、儀表
    x.fillStyle = '#081d26'; x.fillRect(o - 14, 0, 28, H); x.fillStyle = '#d8fbf8'; x.fillRect(o - 3, 120, 6, 560);
    for (let k = 0; k < 9; k++) { x.fillStyle = '#071b23'; x.fillRect(o + 60, 740 + k * 15, w - 120, 7); }
    x.fillStyle = '#ff7a3d'; x.fillRect(o + 60, 712, 70, 8); x.fillStyle = '#9ff1ea'; for (let k = 0; k < 14; k++) x.fillRect(o + w - 70 - k * 14, 710, 8, 12 * (0.4 + ((k * 7 + i * 3) % 6) / 8));
    x.fillStyle = '#0a222c'; x.fillRect(o + 14, 890, w - 28, 134);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(2, 1); t.anisotropy = 8; return t;
}
const NOISE = `float hash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
  float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
  float fbm(vec3 p){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*noise(p);p=p*2.03+1.7;a*=.5;}return s;}`;
function planet(r) {
  return new THREE.Mesh(new THREE.SphereGeometry(r, 64, 48), new THREE.ShaderMaterial({ uniforms: { sun: { value: new THREE.Vector3(0.7, -0.5, 0.5).normalize() } },
    vertexShader: 'varying vec3 n,w,v;void main(){n=normalize(normal);w=normalize(mat3(modelMatrix)*normal);vec4 q=modelMatrix*vec4(position,1.);v=normalize(cameraPosition-q.xyz);gl_Position=projectionMatrix*viewMatrix*q;}',
    fragmentShader: `varying vec3 n,w,v;uniform vec3 sun;${NOISE}
      void main(){float h=fbm(n*2.6+4.),c=fbm(n*4.5+vec3(9.,2.,n.z*3.));vec3 k=mix(vec3(.015,.10,.26),vec3(.03,.24,.38),smoothstep(.36,.5,h));k=mix(k,mix(vec3(.10,.26,.10),vec3(.45,.36,.2),smoothstep(.55,.72,h)),smoothstep(.5,.53,h));k=mix(k,vec3(.9),smoothstep(.52,.72,c)*.8);
      float l=max(0.,dot(w,sun)),f=pow(1.-max(0.,dot(w,v)),3.);gl_FragColor=vec4(k*(l*1.25+.03)+vec3(.2,.6,.95)*f*(l+.12),1.);
      #include <colorspace_fragment>
      }` }));
}
function stars(n, r) {
  const p = new Float32Array(n * 3), c = new Float32Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.randomDirection().multiplyScalar(r); p.set(v.toArray(), i * 3); const b = 0.25 + Math.random() ** 3 * 0.75; c.set([b, b * 0.97, b * (0.85 + Math.random() * 0.15)], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  return new THREE.Points(g, new THREE.PointsMaterial({ size: 2.2, sizeAttenuation: false, vertexColors: true }));
}

export function makeLab() {
  const g = new THREE.Group(), std = (o) => new THREE.MeshStandardMaterial({ metalness: 0.6, roughness: 0.5, ...o }), glow = (c, k = 1) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
  const disc = (r, h, m, z) => { const d = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 1.03, h, 96), m); d.rotation.x = Math.PI / 2; d.position.z = z - h / 2; d.receiveShadow = true; g.add(d); return d; };
  disc(640, 4, std({ color: 0x0d2832, roughness: 0.38 }), -34); disc(152, 14, std({ color: 0x14333f }), -20); disc(120, 10, std({ color: 0x1b4b58, roughness: 0.42 }), -10); disc(74, 10, std({ color: 0x55727a, roughness: 0.34, metalness: 0.8 }), -0.2);
  const ring = (a, b, z, m) => { const o = new THREE.Mesh(new THREE.RingGeometry(a, b, 96), m); o.position.z = z; g.add(o); };
  ring(74, 75.6, 0, glow(0x8ef4ea, 1.6)); ring(120, 121.4, -9.8, glow(0xff7a3d, 1.2)); ring(300, 303, -33.8, glow(0x4fb9bd)); ring(430, 432, -33.8, glow(0x2f7f88));
  // 地板發光板
  const tile = new THREE.Shape(); const a = 0.115; tile.absarc(0, 0, 146, -a, a, false); tile.absarc(0, 0, 126, a, -a, true);
  for (let i = 0; i < 18; i++) { const m = new THREE.Mesh(new THREE.ShapeGeometry(tile, 8), glow(0xc9fffa, i % 6 === 0 ? 1.25 : 0.62)); m.rotation.z = (i / 18) * 2 * Math.PI; m.position.z = -19.7; g.add(m); }
  // 牆面與天窗樑
  const wall = new THREE.Mesh(new THREE.CylinderGeometry(640, 640, 520, 96, 1, true), new THREE.MeshBasicMaterial({ map: wallTexture(), side: THREE.BackSide, transparent: true })); wall.rotation.x = Math.PI / 2; wall.position.z = 222; g.add(wall);
  const beam = std({ color: 0x1c4a57, roughness: 0.5 });
  for (let i = 0; i < 16; i++) { const p = new THREE.Group(), b = new THREE.Mesh(new THREE.BoxGeometry(420, 16, 20), beam); b.position.set(440, 0, 560); b.rotation.y = 0.46; const l = new THREE.Mesh(new THREE.BoxGeometry(400, 4, 1), glow(0x9ff1ea, 0.8)); l.position.set(437, 0, 549); l.rotation.y = 0.46; p.add(b, l); p.rotation.z = (i / 16) * 2 * Math.PI; g.add(p); }
  const hoop = new THREE.Mesh(new THREE.TorusGeometry(252, 12, 12, 80), beam); hoop.position.z = 652; g.add(hoop);
  const earth = planet(300); earth.position.set(-620, 1500, 260); earth.rotation.set(1.2, 0.3, 0.5); g.add(earth); g.earth = earth;
  g.add(stars(1400, 2600));
  const p1 = new THREE.PointLight(0x7af5ea, 50000, 0, 2); p1.position.set(-210, 200, 190); const p2 = new THREE.PointLight(0xff8a4d, 26000, 0, 2); p2.position.set(170, 90, 30); g.add(p1, p2, new THREE.HemisphereLight(0x9fdfe4, 0x0a1a20, 0.5));
  return g;
}

// 隱形力場設計圖：深色科技底板，模擬模式墊在教具下面
export function blueprintCanvas(W = 2216, H = 1520) {
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), cx = W / 2, cy = H / 2, B = '#3d93d6', D = '#1d4d78';
  x.fillStyle = '#0d1722'; x.fillRect(0, 0, W, H); const line = (p, w = 6, k = B) => { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.stroke(); };
  const poly = (p, f) => { x.fillStyle = f; x.beginPath(); p.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.fill(); };
  poly([[0, 250], [330, 170], [520, 420], [380, 760], [520, 1100], [330, 1350], [0, 1270]], '#1b2834'); poly([[W, 250], [W - 330, 170], [W - 520, 420], [W - 380, 760], [W - 520, 1100], [W - 330, 1350], [W, 1270]], '#1b2834');
  x.fillStyle = '#16212d'; x.fillRect(420, 600, W - 840, 320); line([[420, 600], [W - 420, 600]], 4, D); line([[420, 920], [W - 420, 920]], 4, D);
  x.fillStyle = B; x.fillRect(cx - 420, 54, 840, 116); x.fillStyle = '#0d1722'; x.font = '900 82px "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('隱 形 力 場 設 計 圖', cx, 116);
  for (const [r, w, k] of [[330, 34, '#33424f'], [300, 6, B], [232, 26, '#4a5a68'], [206, 5, B], [120, 4, D]]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
  x.strokeStyle = B; x.lineWidth = 16; for (let i = 0; i < 24; i++) { x.beginPath(); x.arc(cx, cy, 266, i * 0.2618, i * 0.2618 + (i % 3 ? 0.1 : 0.19)); x.stroke(); }
  line([[cx - 80, cy], [cx + 80, cy]], 5); line([[cx, cy - 80], [cx, cy + 80]], 5);
  for (const s of [-1, 1]) { const mid = s < 0 ? Math.PI : 0; for (const [r, w, k] of [[620, 74, '#55646f'], [552, 26, B], [500, 8, D]]) { x.strokeStyle = k; x.lineWidth = w; x.beginPath(); x.arc(cx, cy, r, mid - 0.5, mid + 0.5); x.stroke(); }
    for (let i = 0; i < 11; i++) { x.strokeStyle = '#0d1722'; x.lineWidth = 9; const a = mid - 0.45 + i * 0.09; x.beginPath(); x.moveTo(cx + Math.cos(a) * 586, cy + Math.sin(a) * 586); x.lineTo(cx + Math.cos(a) * 654, cy + Math.sin(a) * 654); x.stroke(); }
    for (let i = 0; i < 5; i++) { const y = 260 + i * 44, o = cx + s * (500 + i * 60); line([[o, y], [o + s * (170 + i * 30), y], [o + s * (210 + i * 30), y + 40]], 7, i % 2 ? D : B); const v = H - 330 + i * 34; line([[cx + s * (560 + i * 40), v], [cx + s * (860 - i * 18), v], [cx + s * (900 - i * 18), v - 40]], 7, i % 2 ? B : D); }
    for (const [u, v, r] of [[930, 300, 40], [820, 1210, 54]]) { x.strokeStyle = B; x.lineWidth = 12; x.setLineDash([16, 10]); x.beginPath(); x.arc(cx + s * u, v, r, 0, 7); x.stroke(); x.setLineDash([]); x.fillStyle = B; x.beginPath(); x.arc(cx + s * u, v, r * 0.4, 0, 7); x.fill(); } }
  poly([[300, 1330], [430, 1240], [W - 430, 1240], [W - 300, 1330], [W - 420, 1420], [420, 1420]], '#25323e'); for (let i = 0; i < 15; i++) { x.fillStyle = '#7f8f9b'; x.beginPath(); x.arc(cx + (i - 7) * 84, 1330, 24, 0, 7); x.fill(); x.fillStyle = '#c4d0d8'; x.beginPath(); x.arc(cx + (i - 7) * 84 - 6, 1322, 9, 0, 7); x.fill(); }
  // 左右不對稱的細部電路：讓影像辨識分得出方向與位置
  let seed = 20170630; const R = () => ((seed = (seed * 16807) % 2147483647) / 2147483647); x.lineJoin = 'round';
  const free = (u, v) => Math.hypot(u - cx, v - cy) > 372 && !(Math.abs(u - cx) < 470 && v < 205) && !(v > 1200 && Math.abs(u - cx) < 860) && !(u < 540 && v < 150) && !(u > W - 340 && v > H - 160) && u > 60 && u < W - 60 && v > 50 && v < H - 50;
  // 大塊面板：低解析度追蹤時的定位點
  for (let i = 0, n = 0; i < 400 && n < 34; i++) { const u = 90 + R() * (W - 180), v = 90 + R() * (H - 180), a = 40 + R() * 62, b = 28 + R() * 40; if (![[-a, -b], [a, -b], [a, b], [-a, b]].every(([e, f]) => free(u + e, v + f))) continue; n++; const k = R() * 34, q = ['#8fb6cf', '#3d93d6', '#dbeaf3', '#5f7f94'][n % 4]; poly([[u - a + k, v - b], [u + a, v - b], [u + a, v + b - k], [u + a - k, v + b], [u - a, v + b], [u - a, v - b + k]], q); if (n % 3) { x.fillStyle = '#0d1722'; x.fillRect(u - a * 0.55, v - b * 0.4, a * (0.5 + R() * 0.6), b * 0.8); } }
  for (let i = 0; i < 175; i++) { let u = R() * W, v = R() * H; if (!free(u, v)) continue; const col = ['#7cc4f5', '#cfe9fb', '#4aa3e6', '#8fa3b2'][Math.floor(R() * 4)], w = 5 + R() * 9, p = [[u, v]]; let d = Math.floor(R() * 8);
    for (let k = 0; k < 3; k++) { const l = 28 + R() * 78, q = (d * Math.PI) / 4, n = u + Math.cos(q) * l, m = v + Math.sin(q) * l; if (!free(n, m) || !free((u + n) / 2, (v + m) / 2)) break; p.push([u = n, v = m]); d += R() < 0.5 ? 1 : -1; } if (p.length > 1) line(p, w, col);
    const [e, f] = p[0], z = 11 + R() * 17; x.fillStyle = x.strokeStyle = col; x.lineWidth = 6; if (R() < 0.5) { x.beginPath(); x.arc(e, f, z, 0, 7); x.fill(); x.fillStyle = '#0d1722'; x.beginPath(); x.arc(e, f, z * 0.45, 0, 7); x.fill(); } else if (R() < 0.6) x.fillRect(e - z, f - z * 0.6, z * 2, z * 1.2); else x.strokeRect(e - z, f - z, z * 2, z * 2); }
  x.fillStyle = '#cfe9fb'; x.font = '900 46px Arial,sans-serif'; x.fillText('N7-24', W - 210, H - 92); x.fillText('SPACE SHIELD', 260, 92);
  return c;
}
export function makeBoard() {
  const g = new THREE.Group(), t = new THREE.CanvasTexture(blueprintCanvas()); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16;
  const paper = new THREE.Mesh(new THREE.PlaneGeometry(297, 210), new THREE.MeshStandardMaterial({ color: 0xf2f6f8, roughness: 0.9 })); paper.position.z = -0.7;
  const print = new THREE.Mesh(new THREE.PlaneGeometry(277, 190), new THREE.MeshStandardMaterial({ map: t, roughness: 0.75, envMapIntensity: 0.5 })); print.position.z = -0.4; paper.receiveShadow = print.receiveShadow = true;
  const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#7d5a3d'; x.fillRect(0, 0, 512, 512); for (let i = 0; i < 260; i++) { x.strokeStyle = `rgba(${i % 2 ? '70,40,20' : '235,195,150'},${0.04 + Math.random() * 0.07})`; x.lineWidth = 1 + Math.random() * 3; const y = Math.random() * 512; x.beginPath(); x.moveTo(0, y); x.bezierCurveTo(170, y + 9, 340, y - 9, 512, y); x.stroke(); }
  const w = new THREE.CanvasTexture(c); w.colorSpace = THREE.SRGBColorSpace; w.wrapS = w.wrapT = THREE.RepeatWrapping; w.repeat.set(3, 5); w.anisotropy = 8;
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(1500, 1500), new THREE.MeshStandardMaterial({ map: w, roughness: 0.62, envMapIntensity: 0.6 })); desk.position.z = -1.2; desk.receiveShadow = true; g.add(desk, paper, print); return g;
}

// 科技實驗室：對話時的背景。暗色鋼板牆、中央大螢幕、兩側儀表
export class Room {
  constructor(env) {
    const s = this.scene = new THREE.Scene(); s.background = new THREE.Color(0x05090d); s.environment = env; s.environmentIntensity = 0.42; s.fog = new THREE.Fog(0x05090d, 900, 2200); this.camera = new THREE.PerspectiveCamera(42, 1.5, 5, 4000);
    const steel = (c, r = 0.55) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.75, roughness: r }), box = (w, h, d, x, y, z, m, ry = 0) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; s.add(o); return o; };
    const dark = steel(0x4a5a66), mid = steel(0x71828e, 0.45), rust = steel(0x7a5f48), lit = (c, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) });
    box(2200, 20, 1400, 0, -190, 0, steel(0x1f2930, 0.42)); for (let i = -7; i < 8; i++) box(4, 3, 1400, i * 150, -179, 0, steel(0x0d1317)); for (let i = 0; i < 6; i++) box(2200, 3, 4, 0, -179, -400 + i * 150, steel(0x0d1317));
    for (let i = -4; i < 5; i++) { box(236, 330, 26, i * 250, 40, -480, i % 2 ? dark : mid); box(236, 60, 30, i * 250, -130, -476, i % 2 ? rust : dark); box(16, 480, 60, i * 250 + 125, 40, -470, steel(0x1a2227)); for (const y of [180, -80]) for (const q of [-90, 90]) box(9, 9, 8, i * 250 + q, y, -465, steel(0x9aa6ad)); }
    box(2200, 60, 90, 0, 250, -450, dark); for (let i = -3; i < 4; i++) box(130, 7, 20, i * 300, 214, -420, lit(i % 3 ? 0xffc98a : 0x8fe6ff, 1.5));
    for (const y of [285, 310]) box(2200, 12, 12, 0, y, -380, rust);
    this.t = 0; this.screens = []; const scr = (w, h, x, y, z, ry, kind) => { const c = document.createElement('canvas'); c.width = 768; c.height = Math.round((768 * h) / w); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, toneMapped: false })); m.position.set(x, y, z); m.rotation.y = ry; box(w + 22, h + 22, 14, x - Math.sin(ry) * 9, y, z - Math.cos(ry) * 9, steel(0x161e24), ry); s.add(m); this.screens.push({ c, t, kind }); };
    scr(330, 190, 60, 62, -360, 0, 'main'); scr(170, 116, -230, 36, -330, 0.42, 'wave'); scr(150, 132, 330, 32, -330, -0.42, 'bars');
    box(900, 22, 150, 60, -92, -300, mid); box(860, 70, 120, 60, -140, -310, dark); box(880, 4, 6, 60, -80, -224, lit(0x39b8ff, 1.4)); for (let i = 0; i < 26; i++) box(18, 4, 12, -250 + i * 25, -79, -262, lit(i % 5 ? 0x1d6fa8 : 0xffb35a, 1.1));
    const p = (c, k, x, y, z) => { const l = new THREE.PointLight(c, k, 0, 2); l.position.set(x, y, z); s.add(l); }; p(0x3aa8ff, 160000, 60, 60, -230); p(0xffb066, 130000, -560, 200, -260); p(0xffb066, 110000, 620, 200, -240); p(0x9fc4d8, 260000, 0, 200, 60); this.draw(0);
  }
  draw(t) {
    for (const { c, t: tex, kind } of this.screens) { const x = c.getContext('2d'), W = c.width, H = c.height; x.fillStyle = '#03121d'; x.fillRect(0, 0, W, H); x.strokeStyle = '#0c3a56'; x.lineWidth = 2; for (let i = 0; i < W; i += 48) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, H); x.stroke(); } for (let i = 0; i < H; i += 48) { x.beginPath(); x.moveTo(0, i); x.lineTo(W, i); x.stroke(); }
      x.strokeStyle = '#2fb4ff'; x.lineWidth = 9; x.strokeRect(14, 14, W - 28, H - 28); x.lineWidth = 5;
      if (kind === 'wave') for (let k = 0; k < 3; k++) { x.strokeStyle = ['#58f0c8', '#2fb4ff', '#d5fff5'][k]; x.beginPath(); for (let i = 40; i < W - 40; i += 6) { const y = H / 2 + Math.sin(i * 0.021 * (k + 1) + t * (1.4 + k)) * 46 * Math.sin(i * 0.009 + k) + Math.sin(i * 0.13 + t * 3) * 7; i === 40 ? x.moveTo(i, y) : x.lineTo(i, y); } x.stroke(); }
      if (kind === 'bars') for (let i = 0; i < 12; i++) { x.fillStyle = i % 4 ? '#2fb4ff' : '#ffb35a'; const h = (0.3 + 0.6 * Math.abs(Math.sin(i * 1.7 + t * 0.7))) * (H - 130); x.fillRect(60 + i * 55, H - 60 - h, 34, h); }
      if (kind === 'main') { const cx = W / 2, cy = H / 2; for (const [r, a, d] of [[150, t * 0.4, [90, 26]], [124, -t * 0.7, [30, 14]], [92, t * 0.9, [140, 50]]]) { x.save(); x.translate(cx, cy); x.rotate(a); x.setLineDash(d); x.strokeStyle = '#4cc4ff'; x.lineWidth = 9; x.beginPath(); x.arc(0, 0, r, 0, 7); x.stroke(); x.restore(); } x.setLineDash([]);
        x.strokeStyle = '#ffb35a'; x.lineWidth = 7; x.strokeRect(cx - 26, cy - 46, 52, 92); x.fillStyle = '#ffb35a'; x.fillRect(cx - 11, cy - 58, 22, 12); x.strokeStyle = '#d5fff5'; x.strokeRect(cx - 58, cy - 66, 116, 132);
        x.font = '700 26px Arial,sans-serif'; x.fillStyle = '#7fd6ff'; x.textAlign = 'left'; x.fillText('SPACE SHIELD', 40, 56); for (let i = 0; i < 9; i++) { x.fillStyle = i % 3 ? '#1b6ea3' : '#58f0c8'; x.fillRect(44, 100 + i * 30, 60 + 70 * Math.abs(Math.sin(i * 2.3)), 12); x.fillRect(W - 170, 100 + i * 30, 60 + 60 * Math.abs(Math.cos(i * 1.3)), 12); } }
      tex.needsUpdate = true; }
  }
  tick(dt, asp) { this.t += dt; if (Math.floor(this.t * 12) !== this.last) { this.last = Math.floor(this.t * 12); this.draw(this.t); } this.camera.aspect = asp; this.camera.position.set(Math.sin(this.t * 0.1) * 26 - 60, 40, 330); this.camera.lookAt(20, 12, -360); this.camera.updateProjectionMatrix(); }
}

// 太空背景：mode 0 藍色星雲（故事頁），mode 1 地球上空與星系（緊急警戒）
export class Nova {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.u = { t: { value: 0 }, mode: { value: 0 }, asp: { value: 1.5 } };
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 p;uniform float t,mode,asp;${NOISE}
      float star(vec2 q,float d){vec2 g=q*d,i=floor(g);float s=hash(vec3(i,d));vec2 o=vec2(hash(vec3(i,1.+d)),hash(vec3(i,2.+d)))*.6-.3;return step(.94,s)*smoothstep(.16,.0,length(fract(g)-.5-o))*(.3+.7*fract(s*77.))*(.8+.2*sin(t*2.+s*300.));}
      void main(){vec2 q=vec2(p.x*asp,p.y);vec3 c=vec3(star(q,26.)+star(q+3.,48.)*.6);
      if(mode<.5){float n=fbm(vec3(q*1.25+2.,t*.012)),m=fbm(vec3(q*2.6-1.,t*.02+5.));float cl=smoothstep(.40,.98,n*.72+m*.4)*exp(-dot(q-vec2(.25,-.12),q-vec2(.25,-.12))*.95);c+=vec3(.015,.10,.27)*cl*2.3+vec3(.0,.22,.38)*pow(cl,3.)*1.5;
        c+=vec3(.12,.95,.85)*(.0022/(dot(q-vec2(.42,-.14),q-vec2(.42,-.14))+.0016))*.55+vec3(.1,.6,.8)*(.0008/(dot(q-vec2(.0,-.42),q-vec2(.0,-.42))+.001))*.6;}
      else{vec2 o=vec2(asp*.95,2.75);float r=length(q-o),R=2.42;float land=fbm(vec3((q-o)*3.,1.));vec3 pl=mix(vec3(.03,.07,.17),vec3(.12,.19,.30),smoothstep(.4,.7,land))*(.16+.5*smoothstep(R-1.1,R,r));float a=exp(-pow((r-R)/.035,2.))+.45*exp(-abs(r-R)/.09);
        vec2 g=q-vec2(-.35,-.42);g=mat2(.96,-.27,.27,.96)*g;g.y*=3.1;float d=length(g),w=fbm(vec3(g*3.4+atan(g.y,g.x)*.6,2.));c+=vec3(.75,.55,.42)*exp(-d*3.1)*(.35+w)*1.1+vec3(1.,.86,.7)*.012/(d*d+.02);
        c=mix(c,pl,step(r,R));c+=vec3(.1,.95,.8)*a*.9;}
      gl_FragColor=vec4(1.-exp(-c*1.25),1.);
      #include <colorspace_fragment>
      }` })));
  }
}
