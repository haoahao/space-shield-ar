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
  disc(640, 4, std({ color: 0x0d2832, roughness: 0.38 }), -34); disc(152, 14, std({ color: 0x16404c }), -20); disc(120, 10, std({ color: 0x1b4b58, roughness: 0.42 }), -10); disc(74, 10, std({ color: 0x55727a, roughness: 0.34, metalness: 0.8 }), -0.2);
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

// 恆星爆炸：全螢幕著色器；k 為 0–1 的爆炸進度
export class Nova {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.u = { t: { value: 0 }, k: { value: 0 }, asp: { value: 1.5 } };
    this.scene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: this.u, depthTest: false, vertexShader: 'varying vec2 p;void main(){p=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: `varying vec2 p;uniform float t,k,asp;${NOISE}
      void main(){vec2 q=vec2(p.x*asp,p.y)-vec2(asp*.3,.18);float r=length(q),a=atan(q.y,q.x);vec3 d=vec3(cos(a),sin(a),0.);
      vec2 sg=p*vec2(asp,1.)*46.;float s=hash(vec3(floor(sg),3.));float star=step(.975,s)*smoothstep(.35,.0,length(fract(sg)-.5))*(.4+.6*fract(s*91.));
      float n=fbm(d*2.2+vec3(0.,0.,r*2.4-t*.35)),R=.12+.95*k;float shell=exp(-pow((r-R*(.75+.5*n))/(.05+.16*k),2.));
      float cloud=smoothstep(.42,.8,n)*exp(-r*(2.2-1.4*k))*(.4+k);float core=.02/(r*r+.012)*(1.-.55*k);float ray=pow(max(0.,noise(d*7.+t*.05)),3.)*exp(-r*2.4);
      vec3 c=vec3(star)*(1.-smoothstep(.0,.5,cloud));c+=vec3(.75,.16,.05)*cloud*1.5+vec3(.05,.22,.34)*smoothstep(.45,.75,fbm(vec3(p*1.4,t*.02)+4.))*.4;c+=mix(vec3(1.,.36,.1),vec3(.35,.85,.95),smoothstep(.45,.7,n))*shell*(.3+.8*k);c+=vec3(1.,.86,.66)*(core*.55+ray*.6);
      gl_FragColor=vec4(1.-exp(-c*1.25),1.);
      #include <colorspace_fragment>
      }` })));
  }
}
