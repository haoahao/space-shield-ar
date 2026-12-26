// 3D 畫面。模型單位：公釐，原點在圖卡中央，z 朝上。
import * as THREE from '../lib/three.module.min.js';
import { focalPx } from './optics.js';
import { SIZE, makeBattery, makeMagnet, makeCoil, makeRealCoil, makeEnvironment } from './models.js';
import { CurrentFlow, FieldLines, ForceArrows, Shield, Storm } from './effects.js';
import { makeLab, makeBoard, Room, Nova } from './world.js';

export class Stage {
  constructor(canvas) {
    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 1, 2, 6000);
    const r = this.renderer; r.toneMapping = THREE.NeutralToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
    this.scene.environment = makeEnvironment(r); this.shift = [0, 0]; this.maxRatio = 2;
    this.root = new THREE.Group(); this.root.matrixAutoUpdate = false; this.scene.add(this.root);
    this.#build();
    this.pose = { battery: 0, magnet: 0, coil: 1 }; this.state = { positiveUp: true, northUp: true }; this.coilOn = true; this.real = false; this.layers = { current: false, field: false, force: false };
    this.setReal(false); this.setPoles(true, true, true); this.setArrow(false); this.setShift(0);
  }
  #build() {
    const S = SIZE;
    this.battery = makeBattery(); this.magnet = makeMagnet(); this.coil = new THREE.Group(); this.rigs = [makeCoil(), makeRealCoil()].map((r) => { const flow = new CurrentFlow(r.paths); r.group.add(flow.group); r.flow = flow; this.coil.add(r.group); return r; });
    // 真電池模式：看不見、只負責擋住後方線圈
    this.occluder = new THREE.Mesh(new THREE.CylinderGeometry(S.battR, S.battR, S.battH, 48), new THREE.MeshBasicMaterial({ colorWrite: false }));
    this.occluder.rotation.x = Math.PI / 2; this.occluder.position.z = S.base + S.battH / 2; this.occluder.renderOrder = -1;
    // 校正用輪廓
    this.guide = new THREE.Group();
    const gm = new THREE.MeshBasicMaterial({ color: 0x00e5ff, depthTest: false });
    for (const z of [S.base, S.base + S.battH]) { const t = new THREE.Mesh(new THREE.TorusGeometry(S.battR, 0.7, 8, 64), gm); t.position.z = z; t.renderOrder = 5; this.guide.add(t); }
    this.guide.visible = false;
    // 主光與落在紙面上的影子
    const sun = this.sun = new THREE.DirectionalLight(0xfff4e2, 2.1); sun.position.set(-110, -90, 260); sun.target.position.set(0, 0, 25);
    sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.radius = 7;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(260, 260), new THREE.ShadowMaterial({ opacity: 0.26 })); ground.receiveShadow = true;
    // 底座接觸陰影
    const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 14, 64, 64, 64);
    gr.addColorStop(0, 'rgba(0,0,0,.55)'); gr.addColorStop(0.45, 'rgba(0,0,0,.2)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 128, 128);
    this.contact = new THREE.Mesh(new THREE.PlaneGeometry(44, 44), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); this.contact.position.z = 0.05;
    this.root.add(sun, sun.target, ground);
    // 轉向箭頭：貼近桌面的圓弧
    this.arrow = new THREE.Group();
    const am = new THREE.MeshBasicMaterial({ color: 0x00b8a9, transparent: true, opacity: 0.82 });
    for (const o of [0, Math.PI]) {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(42, 0.9, 10, 64, Math.PI * 0.62), am); arc.rotation.z = o; this.arrow.add(arc);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(3.2, 9, 24), am), a = o + Math.PI * 0.62;
      tip.position.set(42 * Math.cos(a), 42 * Math.sin(a), 0); tip.rotation.z = a; tip.geometry.translate(0, 4, 0); this.arrow.add(tip);
    }
    this.arrow.position.z = 1.2;
    this.field = new FieldLines(); this.force = new ForceArrows(); this.coil.add(this.force.group); this.setStyle(false);
    this.shield = new Shield(); this.storm = new Storm(); this.root.add(this.field.group, this.shield.mesh, this.storm.mesh);
    this.lab = makeLab(); this.scene.add(this.lab); this.nova = new Nova(); this.view = 'lab'; this.ground = ground;
    this.board = makeBoard(); this.board.visible = false; this.scene.add(this.board); this.room = new Room(this.scene.environment); this.boardBg = new THREE.Color(0x2e4a7c);
    // 黃色對焦框：認到設計圖時出現
    this.frame = new THREE.Group(); const fy = new THREE.MeshBasicMaterial({ color: 0xffee1f, toneMapped: false }); const bar = (w, h, x, y) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), fy); m.position.set(x, y, 0.4); this.frame.add(m); };
    for (const s of [-1, 1]) for (const q of [-1, 1]) for (const o of [0, 9]) bar(5, 34, s * (86 + o), q * 22); for (const s of [-1, 1]) for (const q of [-1, 1]) bar(68, 1.1, s * 42, q * 44); this.frame.visible = false; this.root.add(this.frame);
    // 手指點選用的隱形範圍，比實物大一點
    const hit = (g, name, parent, z, turn) => { const m = new THREE.Mesh(g); m.visible = false; m.name = name; m.position.z = z; if (turn) m.rotation.x = Math.PI / 2; parent.add(m); return m; };
    this.hits = [hit(new THREE.CylinderGeometry(21, 21, 20, 20), 'magnet', this.root, 7, true), hit(new THREE.CylinderGeometry(S.battR + 1, S.battR + 1, S.battH, 20), 'battery', this.root, S.base + S.battH / 2, true), hit(new THREE.BoxGeometry(80, 14, 90), 'coil', this.coil, 48)]; this.ray = new THREE.Raycaster();
    this.root.add(this.contact, this.battery, this.magnet.group, this.occluder, this.guide, this.coil, this.arrow);
  }
  setReal(real) { this.real = real; this.battery.visible = !real; this.magnet.group.visible = this.contact.visible = !real; this.occluder.visible = real; }
  setPoles(positiveUp, northUp, now = false) {
    this.state = { positiveUp, northUp }; this.force.set(this.state);
    if (now) { this.pose.battery = positiveUp ? 0 : 1; this.pose.magnet = northUp ? 0 : 1; }
  }
  setCoil(on, now = false) { this.coilOn = on; if (now) this.pose.coil = on ? 1 : 0; }
  get settled() { const p = this.pose; return p.battery === (this.state.positiveUp ? 0 : 1) && p.magnet === (this.state.northUp ? 0 : 1) && p.coil === (this.coilOn ? 1 : 0); }
  setLayers(l) { Object.assign(this.layers, l); }
  setArrow(on) { this.arrowOn = on; }
  // 換場景：lab 實驗室、nova 恆星爆炸、none 只有教具（AR）
  setView(v) { this.view = v; this.lab.visible = v === 'lab'; this.board.visible = v === 'board'; this.ground.visible = v === 'none'; this.scene.background = v === 'board' ? this.boardBg : null; this.nova.u.mode.value = v === 'alert' ? 1 : 0; }
  // 原版風格或擬真教具
  setStyle(real) { this.rig = this.rigs[real ? 1 : 0]; this.rigs.forEach((r) => { r.group.visible = r === this.rig; }); this.magnet.style(real); }
  // 每一格更新動畫。turns 為帶正負號的轉速（圈／秒，正為逆時針）
  tick(dt, angle, turns) {
    const p = this.pose, go = (k, to, sec) => { const d = to - p[k], m = dt / sec; p[k] = Math.abs(d) <= m ? to : p[k] + Math.sign(d) * m; }, ease = (x) => x * x * (3 - 2 * x);
    go('battery', this.state.positiveUp ? 0 : 1, 0.9); go('magnet', this.state.northUp ? 0 : 1, 0.9); go('coil', this.coilOn ? 1 : 0, 0.8);
    const lift = Math.sin(Math.PI * p.magnet) * 16, off = 1 - ease(p.coil);
    this.battery.rotation.x = Math.PI * ease(p.battery); this.battery.position.z = SIZE.base + SIZE.battH / 2 + lift + Math.sin(Math.PI * p.battery) * 14;
    this.magnet.body.rotation.x = Math.PI * ease(p.magnet); this.magnet.body.position.z = SIZE.washerH + SIZE.magH / 2 + Math.sin(Math.PI * p.magnet) * 5;
    // 拿下來的線圈立在電池後方
    this.coil.position.set(0, 56 * off, 95 * off * (1 - off) * 2 - 4.6 * off); this.coil.rotation.z = angle * p.coil;
    const on = this.coilOn && this.settled; this.rig.setLit(on);
    this.rig.flow.group.visible = this.layers.current && on; this.field.group.visible = this.layers.field; this.force.group.visible = this.layers.force && on; this.force.parts(this.layers.current, this.layers.field);
    this.arrow.visible = this.arrowOn; this.arrow.scale.y = turns > 0 ? 1 : -1;
    if (this.rig.flow.group.visible) this.rig.flow.update(this.frozen ? 0 : dt, this.state.positiveUp);
    if (this.field.group.visible) this.field.update(this.frozen ? 0 : dt, this.state.northUp);
    this.shield.update(dt, turns); this.storm.update(dt, this.shield);
    if (this.lab.visible) this.lab.earth.rotation.y += dt * 0.012;
    this.nova.u.t.value += dt; if (this.view === 'room') this.room.tick(dt, this.nova.u.asp.value);
  }
  // 陰影範圍用世界座標，要跟著模型比例；環境光的上方也因模式不同
  #light(k, zUp) {
    const c = this.sun.shadow.camera; c.left = c.bottom = -62 * k; c.right = c.top = 62 * k; c.near = 120 * k; c.far = 420 * k; c.updateProjectionMatrix();
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.25 * k; this.scene.environmentRotation.set(zUp ? Math.PI / 2 : 0, 0, 0);
  }
  // AR：相機投影要和裁切後的影片一致
  useCamera({ videoW, videoH, fovDeg, marker, widthMm }) {
    this.ar = { videoW, videoH, fovDeg }; const k = marker.width / widthMm;
    this.post = new THREE.Matrix4().makeTranslation(marker.width / 2, marker.height / 2, 0).multiply(new THREE.Matrix4().makeScale(k, k, k));
    this.magnet.showTags(false); this.camera.matrixAutoUpdate = false; this.camera.matrix.identity(); this.camera.updateMatrixWorld(true); this.#light(k, false); this.resize();
  }
  setPose(m) {
    this.root.visible = !!m;
    if (m) this.root.matrix.fromArray(m).multiply(this.post);
    this.root.matrixWorldNeedsUpdate = true;
  }
  // 模擬模式：繞著模型看
  orbit({ az, el, d, look }) {
    this.ar = null; this.#light(1, true); this.root.visible = true; this.root.matrix.identity(); this.root.matrixWorldNeedsUpdate = true;
    const c = this.camera; c.matrixAutoUpdate = true; c.up.set(0, 0, 1);
    c.position.set(d * Math.cos(el) * Math.sin(az), -d * Math.cos(el) * Math.cos(az), d * Math.sin(el) + look); c.lookAt(0, 0, look); this.magnet.showTags(el < 0.75);
  }
  // 面板佔掉左側時，把畫面中心往右移（像素）
  setShift(x, y = 0) { this.shift = [x, y]; if (!this.ar) this.resize(); }
  lowerQuality() { if (Math.min(devicePixelRatio, this.maxRatio) <= 1) return; this.maxRatio = Math.max(1, Math.min(devicePixelRatio, this.maxRatio) - 0.5); this.resize(); }
  resize() {
    const el = this.renderer.domElement.parentElement, w = el.clientWidth, h = el.clientHeight;
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, this.maxRatio)); this.renderer.setSize(w, h);
    const c = this.camera;
    if (this.ar) {
      const { videoW, videoH, fovDeg } = this.ar, s = Math.max(w / videoW, h / videoH), f = focalPx(videoW, videoH, fovDeg) * s, n = 10, r = 1e5;
      c.projectionMatrix.set((2 * f) / w, 0, 0, 0, 0, (2 * f) / h, 0, 0, 0, 0, -(r + n) / (r - n), (-2 * r * n) / (r - n), 0, 0, -1, 0);
      c.projectionMatrixInverse.copy(c.projectionMatrix).invert();
    } else { c.aspect = w / h; c.fov = 40; c.near = 2; c.far = 6000; c.setViewOffset(w, h, -this.shift[0], this.shift[1], w, h); c.updateProjectionMatrix(); }
    this.nova.u.asp.value = w / h;
  }
  // 手指點到什麼：magnet、battery、coil 或 null
  pick(x, y) {
    if (!this.root.visible) return null; const e = this.renderer.domElement; this.scene.updateMatrixWorld(true);
    this.ray.setFromCamera(new THREE.Vector2((x / e.clientWidth) * 2 - 1, 1 - (y / e.clientHeight) * 2), this.camera); return this.ray.intersectObjects(this.hits, false)[0]?.object.name ?? null;
  }
  // 模型座標（公釐）→ 畫面像素
  project(x, y, z) {
    this.scene.updateMatrixWorld(true);
    const v = new THREE.Vector3(x, y, z).applyMatrix4(this.root.matrixWorld).project(this.camera), e = this.renderer.domElement;
    return [((v.x + 1) / 2) * e.clientWidth, ((1 - v.y) / 2) * e.clientHeight];
  }
  render() { if (this.view === 'nova' || this.view === 'alert') this.renderer.render(this.nova.scene, this.nova.camera); else if (this.view === 'room') this.renderer.render(this.room.scene, this.room.camera); else this.renderer.render(this.scene, this.camera); }
}
