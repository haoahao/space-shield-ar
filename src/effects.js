// 看不見的東西：電流、磁力線、受力、防護盾、風暴。方向一律由 physics.js 決定。
import * as THREE from '../lib/three.module.min.js';
import { SIZE } from './models.js';
import { currentAtCoil, fieldAtCoil, forceAtCoil } from './physics.js';

export const COLOR = { current: 0xffd23f, field: 0xe8141c, force: 0xf47be6 };
const css = (c) => `#${c.toString(16).padStart(6, '0')}`;
const Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);

function label(text, color) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d');
  x.fillStyle = 'rgba(4,20,28,.86)'; x.beginPath(); x.roundRect(4, 4, 248, 88, 16); x.fill();
  x.fillStyle = css(color); x.font = '900 60px "PingFang TC","Noto Sans CJK TC","Microsoft JhengHei",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 52);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, toneMapped: false })); s.scale.set(16, 6, 1); s.renderOrder = 9; return s;
}
function makeArrow(color, len, text, w = 1.5) {
  const g = new THREE.Group(), m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.42, roughness: 0.55 });
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(w, w, len - 8, 4), m); rod.position.y = (len - 8) / 2;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(w * 2.3, 8, 4), m); tip.position.y = len - 4; g.add(rod, tip);
  if (text) { const l = label(text, color); l.position.y = len + 6; g.add(l); }
  g.point = (v) => g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...v).normalize()); return g;
}

// 電流：沿著真正的線圈路線移動的亮點
export class CurrentFlow {
  constructor(paths) {
    this.tracks = paths.map((p) => p.getSpacedPoints(260)); this.n = 13; this.t = 0;
    this.group = new THREE.InstancedMesh(new THREE.ConeGeometry(2.7, 5.4, 14), new THREE.MeshBasicMaterial({ color: COLOR.current, toneMapped: false }), this.n * paths.length); this.group.frustumCulled = false;
  }
  update(dt, positiveUp) {
    const s = positiveUp ? 1 : -1; this.t = (this.t + s * dt * 0.09 + 1) % 1; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), one = new THREE.Vector3(1, 1, 1); let k = 0;
    for (const pts of this.tracks) for (let i = 0; i < this.n; i++) { const f = ((i / this.n + this.t) % 1) * (pts.length - 2), a = Math.floor(f), d = pts[a + 1].clone().sub(pts[a]).multiplyScalar(s).normalize(); q.setFromUnitVectors(Y, d); m.compose(pts[a].clone().lerp(pts[a + 1], f - a), q, one); this.group.setMatrixAt(k++, m); }
    this.group.instanceMatrix.needsUpdate = true;
  }
}

// 磁力線：偶極場 r = L sin²θ。桌面以下畫得較淡
export class FieldLines {
  constructor() {
    this.group = new THREE.Group(); const cz = SIZE.washerH + SIZE.magH / 2; this.curves = []; this.t = 0;
    const mat = new THREE.MeshBasicMaterial({ color: COLOR.field, vertexColors: true, transparent: true, depthWrite: false, toneMapped: false });
    for (let k = 0; k < 12; k++) for (const L of [22, 42, 72]) {
      const a = (k / 12) * 2 * Math.PI + 0.2, pts = [], lim = Math.asin(Math.sqrt(4.2 / L) * 0.98);
      for (let i = 0; i <= 48; i++) { const th = lim + ((Math.PI - 2 * lim) * i) / 48, r = L * Math.sin(th) ** 2; pts.push(new THREE.Vector3(r * Math.sin(th) * Math.cos(a), r * Math.sin(th) * Math.sin(a), cz + r * Math.cos(th))); }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 64, L > 60 ? 0.24 : 0.42, 6), p = geo.attributes.position, col = new Float32Array(p.count * 4);
      for (let i = 0; i < p.count; i++) col.set([1, 1, 1, p.getZ(i) < 0 ? 0.1 : 0.92], i * 4);
      geo.setAttribute('color', new THREE.BufferAttribute(col, 4)); this.group.add(new THREE.Mesh(geo, mat)); this.curves.push(pts);
    }
    this.cones = new THREE.InstancedMesh(new THREE.ConeGeometry(1.35, 4.4, 10), new THREE.MeshBasicMaterial({ color: COLOR.field, toneMapped: false }), this.curves.length * 2); this.cones.frustumCulled = false; this.group.add(this.cones);
  }
  update(dt, northUp) {
    // 磁鐵外面從 N 走到 S：N 朝上時沿曲線由上往下
    const s = northUp ? 1 : -1; this.t = (this.t + s * dt * 0.12 + 1) % 1; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(); let k = 0;
    for (const pts of this.curves) for (const o of [0, 0.5]) { const f = ((this.t + o) % 1) * (pts.length - 1.001), a = Math.floor(f), p = pts[a].clone().lerp(pts[a + 1], f - a); q.setFromUnitVectors(Y, pts[a + 1].clone().sub(pts[a]).multiplyScalar(s).normalize()); sc.setScalar(p.z < 1 ? 0.001 : 1); this.cones.setMatrixAt(k++, m.compose(p, q, sc)); }
    this.cones.instanceMatrix.needsUpdate = true;
  }
}

// 受力：線圈底邊兩側各一支箭頭，方向相反，合起來讓線圈轉動
export class ForceArrows {
  constructor() {
    this.group = new THREE.Group(); this.f = [makeArrow(COLOR.force, 26, '受力', 2.8), makeArrow(COLOR.force, 26, '受力', 2.8)]; this.f[0].position.set(16, -2, 10); this.f[1].position.set(-16, -2, 7);
    this.i = makeArrow(COLOR.current, 15, null); this.b = makeArrow(COLOR.field, 17, null); this.group.add(...this.f, this.i, this.b);
  }
  set(s) { const F = forceAtCoil(s), I = currentAtCoil(s.positiveUp); this.f[0].point(F); this.f[1].point(F.map((v) => -v)); this.i.point(I); this.i.position.set(16, -2, 10); this.b.point(fieldAtCoil(s.northUp)); this.b.position.set(16, -2, 10); }
  parts(current, field) { this.i.visible = current; this.b.visible = field; }
}

// 防護盾：半透明的力場球，光帶跟著線圈同方向旋轉
export class Shield {
  constructor() {
    this.u = { t: { value: 0 }, level: { value: 0 }, hit: { value: 0 }, tone: { value: new THREE.Color(0x5aa8ff) } };
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(66, 72, 48), new THREE.ShaderMaterial({
      uniforms: this.u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'varying vec3 p,n,v;void main(){p=position;vec4 e=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-e.xyz);gl_Position=projectionMatrix*e;}',
      fragmentShader: `varying vec3 p,n,v;uniform float t,level,hit;uniform vec3 tone;
        void main(){if(p.z<-43.)discard;float a=atan(p.y,p.x)/6.28318,h=p.z/66.,f=pow(1.-abs(dot(n,v)),2.4);
        float w=fract(a*3.-t+h*.55);float band=smoothstep(.0,.55,w)*smoothstep(1.,.93,w);
        vec2 g=vec2(a*36.,asin(clamp(h,-1.,1.))*8.6),s=vec2(1.,1.732);vec2 c1=mod(g,s)-s*.5,c2=mod(g-s*.5,s)-s*.5,q=abs(dot(c1,c1)<dot(c2,c2)?c1:c2);float cell=smoothstep(.43,.49,max(q.x,dot(q,vec2(.5,.866))))*(1.-smoothstep(.72,.9,abs(h)));
        float k=f*.75+band*.17+cell*(.06+.3*hit)+hit*f*.6;gl_FragColor=vec4(tone*k*level,k*level);
        #include <colorspace_fragment>
        }` }));
    this.mesh.position.z = 43; this.mesh.renderOrder = 3; this.level = 0; this.want = 0;
  }
  update(dt, turns) { this.level += (this.want - this.level) * Math.min(1, dt * 3); this.u.level.value = this.level; this.u.t.value += turns * 3 * dt; this.u.hit.value *= Math.exp(-dt * 4); this.mesh.visible = this.level > 0.01; }
}

// 風暴：碎片從一側撲來。盾撐住時在表面彈開
export class Storm {
  constructor(n = 90) {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ color: 0x7a5a48, emissive: 0xff3c0a, emissiveIntensity: 0.32, roughness: 0.9, flatShading: true }), n);
    const tail = new THREE.ConeGeometry(0.9, 1, 10, 1, true); tail.translate(0, 0.5, 0);
    this.tail = new THREE.InstancedMesh(tail, new THREE.MeshBasicMaterial({ color: 0xff7a30, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }), n); this.tail.frustumCulled = false; this.mesh.add(this.tail);
    this.mesh.frustumCulled = false; this.mesh.visible = false; this.on = false; this.blocked = false; this.list = Array.from({ length: n }, () => this.#spawn({}, true));
  }
  #spawn(o, any) { const y = (Math.random() - 0.5) * 190, z = 8 + Math.random() * 130; o.p = new THREE.Vector3(200 + Math.random() * (any ? 420 : 160), y, z); o.v = new THREE.Vector3(-150 - Math.random() * 110, y * -0.25, (42 - z) * 0.35); o.s = 0.9 + Math.random() * 2.4; o.r = Math.random() * 6; o.hit = false; return o; }
  update(dt, shield) {
    this.mesh.visible = this.on; if (!this.on) return; const m = new THREE.Matrix4(), q = new THREE.Quaternion(), c = new THREE.Vector3(0, 0, 43), sc = new THREE.Vector3();
    this.list.forEach((o, i) => {
      o.p.addScaledVector(o.v, dt); o.r += dt * 3; const d = o.p.clone().sub(c);
      if (this.blocked && !o.hit && d.length() < 68) { d.normalize(); o.v.reflect(d).multiplyScalar(0.6).addScaledVector(d, 40); o.hit = true; shield.u.hit.value = 1; }
      if (o.p.x < -230 || o.p.x > 700 || Math.abs(o.p.y) > 260 || o.p.z < 0 || o.p.z > 260) this.#spawn(o, false);
      q.setFromAxisAngle(Z, o.r); sc.set(o.s * 1.3, o.s, o.s); this.mesh.setMatrixAt(i, m.compose(o.p, q, sc));
      q.setFromUnitVectors(Y, o.v.clone().normalize().negate()); sc.set(o.s, o.s * (o.hit ? 5 : 13), o.s); this.tail.setMatrixAt(i, m.compose(o.p, q, sc));
    });
    this.mesh.instanceMatrix.needsUpdate = this.tail.instanceMatrix.needsUpdate = true;
  }
}
