// 3D 畫面。模型單位：公釐，原點在圖卡中央，z 朝上。
import * as THREE from '../lib/three.module.min.js';
import { focalPx } from './optics.js';

export const SIZE = { battR: 17, battH: 61.5, magR: 7.5, magH: 10, coilX: 27, coilTop: 77 };

function wire(points, r, mat) {
  const g = new THREE.Group();
  points.forEach((p, i) => {
    const a = new THREE.Vector3(...p);
    g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 14, 10), mat)).children.at(-1).position.copy(a);
    if (!i) return;
    const b = new THREE.Vector3(...points[i - 1]), d = a.clone().sub(b);
    const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, d.length(), 14), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    g.add(m);
  });
  return g;
}
function cyl(r, h, z, mat) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 48), mat);
  m.rotation.x = Math.PI / 2; m.position.z = z + h / 2; return m;
}
function label() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#17263c'; x.fillRect(0, 0, 1024, 512);
  x.fillStyle = '#c2410c'; x.fillRect(0, 0, 1024, 96);
  x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '900 84px "PingFang TC","Noto Sans CJK TC",sans-serif';
  for (const p of [256, 768]) { x.fillText('＋', p, 78); x.fillText('火種源', p, 300); x.fillText('－', p, 480); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 1, 5000);
    this.scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 2.2));
    const sun = new THREE.DirectionalLight(0xffffff, 2); sun.position.set(-1, 2, 2); this.scene.add(sun);
    this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.scene.add(this.root);
    this.#build();
    this.setReal(false); this.setPoles(true, true);
  }
  #build() {
    const S = SIZE, std = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0.2, ...o });
    // 虛擬電池：翻轉整組來表示正極朝下
    this.battery = new THREE.Group(); this.battery.position.z = S.magH + S.battH / 2;
    const steel = std(0xc9d1d8, { metalness: 0.6, roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(S.battR, S.battR, S.battH - 3, 64), [std(0xffffff, { map: label(), metalness: 0 }), steel, steel]);
    body.rotation.set(Math.PI / 2, Math.PI / 2, 0); this.battery.add(body);
    const nub = cyl(5, 3, (S.battH - 3) / 2, steel); this.battery.add(nub);
    // 磁鐵：紅 = N，藍 = S
    this.magTop = cyl(S.magR, S.magH / 2, S.magH / 2, std(0xd92d20)); this.magBottom = cyl(S.magR, S.magH / 2, 0, std(0x1d5fd1));
    this.magnets = new THREE.Group(); this.magnets.add(this.magTop, this.magBottom);
    // 真電池模式：看不見、只負責擋住後方線圈
    this.occluder = cyl(S.battR, S.battH, S.magH, new THREE.MeshBasicMaterial({ colorWrite: false })); this.occluder.renderOrder = -1;
    // 校正用輪廓
    this.guide = new THREE.Group();
    const gm = new THREE.MeshBasicMaterial({ color: 0x00e5ff, depthTest: false });
    for (const z of [S.magH, S.magH + S.battH]) { const t = new THREE.Mesh(new THREE.TorusGeometry(S.battR, 0.7, 8, 64), gm); t.position.z = z; t.renderOrder = 5; this.guide.add(t); }
    this.guide.visible = false;
    // 線圈：一側貼橘色標，方便看出轉到哪裡
    const cu = std(0xd97a1e, { metalness: 0.55, roughness: 0.3, emissive: 0x5a2a00 }), x = S.coilX;
    this.coil = wire([[S.magR + 1, 0, 5], [x, 0, 5], [x, 0, S.coilTop], [0, 0, S.coilTop], [-x, 0, S.coilTop], [-x, 0, 5], [-S.magR - 1, 0, 5]], 1.3, cu);
    const pin = cyl(1.3, 7, S.magH + S.battH - 1, cu); this.coil.add(pin);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(5, 3.4, 15), std(0xff4d00, { emissive: 0x7a2000 })); flag.position.set(x, 0, 42); this.coil.add(flag);
    // 轉向箭頭：貼近桌面的圓弧
    this.arrow = new THREE.Group();
    const am = new THREE.MeshBasicMaterial({ color: 0x00b8a9 });
    for (const o of [0, Math.PI]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(36, 1.5, 10, 48, Math.PI * 0.62), am); arc.rotation.z = o; this.arrow.add(arc);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(4.6, 11, 24), am), a = o + Math.PI * 0.62;
      tip.position.set(36 * Math.cos(a), 36 * Math.sin(a), 0); tip.rotation.z = a; tip.geometry.translate(0, 4, 0); this.arrow.add(tip);
    }
    this.arrow.position.z = 2;
    this.root.add(this.battery, this.magnets, this.occluder, this.guide, this.coil, this.arrow);
  }
  setReal(real) { this.battery.visible = !real; this.magnets.visible = !real; this.occluder.visible = real; }
  setPoles(positiveUp, northUp) {
    this.battery.rotation.x = positiveUp ? 0 : Math.PI;
    this.magTop.material.color.set(northUp ? 0xd92d20 : 0x1d5fd1); this.magBottom.material.color.set(northUp ? 0x1d5fd1 : 0xd92d20);
  }
  setSpin(angle, dir) { this.coil.rotation.z = angle; this.arrow.scale.y = dir > 0 ? 1 : -1; }
  // AR：相機投影要和裁切後的影片一致
  useCamera({ videoW, videoH, fovDeg, marker, widthMm }) {
    this.ar = { videoW, videoH, fovDeg }; const k = marker.width / widthMm;
    this.post = new THREE.Matrix4().makeTranslation(marker.width / 2, marker.height / 2, 0).multiply(new THREE.Matrix4().makeScale(k, k, k));
    this.camera.matrixAutoUpdate = false; this.camera.matrix.identity(); this.resize();
  }
  setPose(m) {
    this.root.visible = !!m;
    if (m) this.root.matrix.fromArray(m).multiply(this.post);
    this.root.matrixWorldNeedsUpdate = true;
  }
  // 模擬模式：繞著模型看
  orbit(az, el, d) {
    this.ar = null; this.root.visible = true; this.root.matrix.identity(); this.root.matrixWorldNeedsUpdate = true;
    const c = this.camera; c.matrixAutoUpdate = true; c.up.set(0, 0, 1);
    c.position.set(d * Math.cos(el) * Math.sin(az), -d * Math.cos(el) * Math.cos(az), d * Math.sin(el) + 30); c.lookAt(0, 0, 34);
  }
  resize() {
    const el = this.renderer.domElement.parentElement, w = el.clientWidth, h = el.clientHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); this.renderer.setSize(w, h);
    const c = this.camera;
    if (this.ar) {
      const { videoW, videoH, fovDeg } = this.ar, s = Math.max(w / videoW, h / videoH), f = focalPx(videoW, videoH, fovDeg) * s, n = 10, r = 1e5;
      c.projectionMatrix.set((2 * f) / w, 0, 0, 0, 0, (2 * f) / h, 0, 0, 0, 0, -(r + n) / (r - n), (-2 * r * n) / (r - n), 0, 0, -1, 0);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    } else { c.aspect = w / h; c.fov = 40; c.near = 1; c.far = 5000; c.updateProjectionMatrix(); }
  }
  // 測試用：模型座標（公釐）→ 畫面像素
  project(x, y, z) {
    this.scene.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, y, z).applyMatrix4(this.root.matrixWorld).project(this.camera), e = this.renderer.domElement;
    return [((v.x + 1) / 2) * e.clientWidth, ((1 - v.y) / 2) * e.clientHeight];
  }
  render() { this.renderer.render(this.scene, this.camera); }
}
