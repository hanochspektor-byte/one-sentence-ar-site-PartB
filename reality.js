// הגשר בין החדר האמיתי לעולם של אבא: תמונת המצלמה כרקע, קופסת העץ שהעולם יוצא ממנה, והמקום של כף היד בחדר.
import * as THREE from 'three';
import { wood, carve } from './wood.js';

// החדר האמיתי: תמונת המצלמה ממלאת את המסך, מאחורי הכול. k = כמה מהחדר רואים (1 = חדר, 0 = העולם של אבא)
export function makeRoomView() {
  const U = { t: { value: null }, c: { value: new THREE.Vector2(1, 1) }, k: { value: 0 }, warm: { value: 0 } };
  const m = new THREE.ShaderMaterial({ uniforms: U, depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: 'varying vec2 v;uniform vec2 c;void main(){v=position.xy*c*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader: 'uniform sampler2D t;uniform float k,warm;varying vec2 v;void main(){vec3 c=texture2D(t,v).rgb;float d=length((v-.5)*vec2(1.,1.1));c*=mix(1.,1.-smoothstep(.25,.75,d)*.75,warm);c=mix(c,c*vec3(1.08,.93,.76),warm);gl_FragColor=vec4(c,k);}' });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), m); mesh.frustumCulled = false; mesh.renderOrder = -10; mesh.visible = false; mesh.castShadow = false; let own = null;
  return { mesh, U, update(video, aspect, mirror) { // video של המצלמה, או הקנבס של ה־AR
    if (!video || (video.readyState ?? 4) < 2) return false; const tex = video.tex || (own?.image === video ? own : (own = Object.assign(new THREE.VideoTexture(video), { colorSpace: THREE.NoColorSpace, generateMipmaps: false, minFilter: THREE.LinearFilter }))); U.t.value = tex;
    const va = (video.videoWidth || 4) / (video.videoHeight || 3); U.c.value.set((mirror ? -1 : 1) / Math.max(1, va / aspect), 1 / Math.max(1, aspect / va)); return true; } };
}

// הקופסה של אבא. המידות במטרים, והציר של המכסה בצד הרחוק (x חיובי)
export function makeBox(w = 0.47, d = 0.42, h = 0.15) {
  const g = new THREE.Group(), t = 0.012, walnut = wood(0x7a4a2a, { paint: 0.62, board: 0, gouge: 0.5 }), light = wood(0xc99a62, { paint: 0.3, board: 0 }), blue = wood(0x2f6fb4, { board: 0 }), brass = new THREE.MeshStandardMaterial({ color: 0xd8a445, metalness: 0.75, roughness: 0.35 }); brass.userData.raw = 1;
  const b = (sx, sy, sz, m, x, y, z, p = g) => { const o = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, sz), m); o.position.set(x, y, z); p.add(o); return o; };
  b(w + t * 2, t, d + t * 2, walnut, 0, -t / 2, 0); b(t, h, d + t * 2, walnut, w / 2 + t / 2, h / 2, 0); b(t, h, d + t * 2, walnut, -w / 2 - t / 2, h / 2, 0); b(w, h, t, walnut, 0, h / 2, d / 2 + t / 2); b(w, h, t, walnut, 0, h / 2, -d / 2 - t / 2);
  [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([x, z]) => b(0.022, h * 0.96, 0.022, light, x * (w / 2 + t * 0.8), h / 2, z * (d / 2 + t * 0.8))); // פינות
  const lid = new THREE.Group(); lid.position.set(w / 2 + t, h, 0); g.add(lid); b(w + t * 2.6, 0.016, d + t * 2.6, walnut, -w / 2 - t, 0.008, 0, lid); b(w * 0.8, 0.008, d * 0.74, light, -w / 2 - t, 0.018, 0, lid);
  // הסירה הקטנה שמגולפת על המכסה, צבועה בכחול של אבא
  const s = new THREE.Shape(); s.moveTo(-0.075, 0.018); s.quadraticCurveTo(0, 0.004, 0.08, 0.026); s.quadraticCurveTo(0.055, -0.03, 0.03, -0.032); s.lineTo(-0.035, -0.032); s.quadraticCurveTo(-0.062, -0.026, -0.075, 0.018); const bo = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: true, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 2 }), blue); bo.rotation.set(-Math.PI / 2, 0, -Math.PI / 2, 'XYZ'); bo.scale.setScalar(1.5); bo.position.set(-w / 2, 0.023, 0); lid.add(bo);
  const knob = new THREE.Group(); knob.position.set(-w - t * 2.3, 0.004, 0); lid.add(knob); const loop = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.0075, 10, 24), blue); loop.rotation.y = Math.PI / 2; loop.rotation.x = 0; knob.add(loop); // לולאת חבל כחולה
  [-1, 1].forEach(z => { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.06, 10), brass); c.rotation.x = Math.PI / 2; c.position.set(0, 0.006, z * d * 0.3); lid.add(c); });
  const sh = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, d * 1.9), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, vertexShader: 'varying vec2 v;void main(){v=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 v;void main(){vec2 q=max(abs(v)-.2,0.);gl_FragColor=vec4(0.,0.,0.,.5*(1.-smoothstep(0.,.28,length(q))));}' })); sh.rotation.x = -Math.PI / 2; sh.position.y = -t; g.add(sh);
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0xffd28a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); glow.rotation.x = -Math.PI / 2; glow.position.y = h * 0.98; g.add(glow);
  carve(g); g.userData = { lid, knob, glow, sh }; return g;
}

// שבבי עץ שעפים מהקופסה כשהיא נפתחת
export function makeShavings(n = 90) {
  const g0 = new THREE.BufferGeometry(), P = [], I = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * 5, r = 0.012 + i * 0.0009; P.push(Math.cos(a) * r, Math.sin(a) * r, -0.007, Math.cos(a) * r, Math.sin(a) * r, 0.007); if (i < 10) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } } g0.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g0.setIndex(I); g0.computeVertexNormals();
  const im = new THREE.InstancedMesh(g0, new THREE.MeshStandardMaterial({ color: 0xe8bd80, roughness: 0.7, side: THREE.DoubleSide }), n); im.frustumCulled = false; im.visible = false; im.castShadow = false; im.material.userData.raw = 1;
  const S = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: new THREE.Vector3(), s: 1, l: 0 })), M = new THREE.Matrix4(), q = new THREE.Quaternion(), z = new THREE.Vector3();
  return { im, burst(o, spread = 0.18, up = 1.5, size = 1) { im.visible = true; for (const s of S) { s.p.set(o.x + (Math.random() - 0.5) * spread * 2, o.y, o.z + (Math.random() - 0.5) * spread * 2); s.v.set((Math.random() - 0.5) * 1.1, up * (0.4 + Math.random()), (Math.random() - 0.5) * 1.1); s.w.set(Math.random() * 9, Math.random() * 9, Math.random() * 9); s.s = (0.6 + Math.random() * 1.3) * size; s.l = 1.6 + Math.random() * 2.2; } },
    tick(dt) { if (!im.visible) return; let on = 0; S.forEach((s, i) => { s.l -= dt; if (s.l > 0) on++; s.v.y -= dt * 1.5; s.v.multiplyScalar(1 - dt * 0.9); s.p.addScaledVector(s.v, dt); s.r.x += s.w.x * dt; s.r.y += s.w.y * dt; s.r.z += s.w.z * dt; im.setMatrixAt(i, M.compose(s.p, q.setFromEuler(s.r), z.setScalar(s.s * Math.min(1, Math.max(0, s.l) * 2)))); }); im.instanceMatrix.needsUpdate = true; if (!on) im.visible = false; } };
}

// איפה כף היד בחדר, ביחס למצלמה (מטרים). המרחק נאמד מגודל כף היד בתמונה
const _p = new THREE.Vector3();
export function palmPos(H, camera, out = _p) {
  const L = H?.present && H.L; if (!L) return null; const va = (H.video.videoWidth || 4) / (H.video.videoHeight || 3), A = camera.aspect, ex = Math.max(1, va / A), ey = Math.max(1, A / va), m = H.mirror ? -1 : 1, T = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
  const N = i => [(2 * L[i].x - 1) * ex * m * A, (1 - 2 * L[i].y) * ey], a = N(0), b = N(9), c = N(5), d = N(17), len = Math.max(Math.hypot(a[0] - b[0], a[1] - b[1]), Math.hypot(c[0] - d[0], c[1] - d[1]) * 1.25), z = THREE.MathUtils.clamp(0.095 / Math.max(0.02, len * T), 0.22, 0.9);
  const x = (a[0] * 2 + b[0] * 2 + c[0] + d[0]) / 6, y = (a[1] * 2 + b[1] * 2 + c[1] + d[1]) / 6; return out.set(x * T * z, y * T * z, -z);
}
