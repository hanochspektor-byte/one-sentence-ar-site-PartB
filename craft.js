// מה שהיה "טבע": עצים, שיחים, עשב, ים, עננים ושמש. הכול מגולף, כמו תפאורה שאבא בנה במחסן.
import * as THREE from 'three';
import { mergeGeometries } from './vendor/utils/BufferGeometryUtils.js';
import { wood, woodU, bake } from './wood.js';

let sd = 11; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, R2 = (a, b) => a + R() * (b - a);
const plain = g => { const q = g.index ? g.toNonIndexed() : g; for (const k in q.attributes) if (!['position', 'normal'].includes(k)) q.deleteAttribute(k); return q; };
const merge = list => mergeGeometries(list.map(plain));
// גוש מגולף: כדור שנחתך במכות מפסלת רחבות
function lump(r, sx = 1, sy = 1, sz = 1, d = 3, cut = 0.16) {
  const g = new THREE.IcosahedronGeometry(r, d), P = g.attributes.position, v = new THREE.Vector3(), N = Array.from({ length: 17 }, () => new THREE.Vector3(R() - 0.5, R() - 0.5, R() - 0.5).normalize());
  for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).normalize(); let k = 1; for (const n of N) { const d = v.dot(n), lim = 1 - cut * 0.62; if (d > lim) k = Math.min(k, lim / d); } v.multiplyScalar(r * k).multiply(new THREE.Vector3(sx, sy, sz)); P.setXYZ(i, v.x, v.y, v.z); }
  g.computeVertexNormals(); return g;
}
const at = (g, x, y, z, rx = 0, ry = 0, rz = 0) => { g.rotateX(rx); g.rotateY(ry); g.rotateZ(rz); g.translate(x, y, z); return g; };
const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n);

function inst(group, geo, mat, list, { cast = true, tint = 0 } = {}) { // list: [x, z, ry, s, y]
  const m = new THREE.InstancedMesh(geo, mat, list.length), M = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), c = new THREE.Color();
  list.forEach(([x, z, r = 0, s = 1, y = 0, rx = 0], i) => { M.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(rx, r, 0, 'YXZ')), new THREE.Vector3().setScalar(s)); m.setMatrixAt(i, M); if (tint) m.setColorAt(i, c.setHSL(0, 0, 1 - R() * tint)); });
  m.computeBoundingSphere(); m.castShadow = cast; m.receiveShadow = true; bake(m); group.add(m); return m;
}
const MAT = {}; const mat = (k, c, o = {}) => (MAT[k] ??= wood(c, { gouge: 1, paint: 0.9, board: 0, ...o }));
const leafM = i => mat('leaf' + i, [0x7f9440, 0x5f7d42, 0xa3a048][i % 3]), barkM = () => mat('bark', 0x7a5638, { paint: 0.25 });

// עץ: גזע חרוט וצמרת מגושים מגולפים
const TREE = {};
function treeGeo(k) {
  if (TREE[k]) return TREE[k]; const H = 3.6 + k * 0.5, tr = lathe([[0.001, 0], [0.24, 0], [0.17, 0.12], [0.125, 0.5], [0.105, H * 0.36], [0.085, H * 0.58], [0.001, H * 0.6]], 12);
  { const P = tr.attributes.position; for (let i = 0; i < P.count; i++) { const y = P.getY(i); P.setX(i, P.getX(i) + Math.sin(y * 0.9 + k) * 0.09); P.setZ(i, P.getZ(i) + Math.cos(y * 1.1 + k * 2) * 0.05); } tr.computeVertexNormals(); }
  const L = [tr]; for (const s of [-1, 1]) L.push(at(new THREE.CylinderGeometry(0.03, 0.06, 1.1, 8), s * 0.34, H * 0.5, s * 0.1, 0, 0, -s * 0.75));
  const C = []; const n = 6 + k; for (let i = 0; i < n; i++) { const a = i / n * 6.283 + k, q = i === 0 ? 0 : 0.62 + R() * 0.28; C.push(at(lump(R2(0.52, 0.78) * (i ? 1 : 1.3), 1, 0.82, 1, 3, 0.2), Math.cos(a) * q, H * 0.72 + (i ? R2(-0.25, 0.45) : 0.35), Math.sin(a) * q, 0, R() * 6)); }
  return (TREE[k] = [merge(L), merge(C)]);
}
export function trees(g, list, { cast = true } = {}) { [0, 1, 2].forEach(k => { const l = list.filter((_, i) => i % 3 === k); if (!l.length) return; const [t, c] = treeGeo(k); inst(g, t, barkM(), l, { cast }); inst(g, c, leafM(k), l, { cast, tint: 0.25 }); }); }
let bushG = null; export function bushes(g, list, { cast = false, flowers = null, bloom = null } = {}) {
  bushG ??= [0, 1].map(() => merge([0, 1, 2, 3].map(i => at(lump(R2(0.3, 0.46), 1.1, 0.8, 1, 2, 0.2), Math.cos(i * 1.7) * 0.32 * !!i, 0.28 + 0.1 * !i, Math.sin(i * 1.7) * 0.3 * !!i)))); [0, 1].forEach(k => { const l = list.filter((_, i) => i % 2 === k); if (l.length) inst(g, bushG[k], bloom && k ? mat('bloom' + bloom, bloom) : leafM(k + (l.length > 4 ? 1 : 0)), l, { cast, tint: 0.3 }); });
  if (flowers) { const f = []; list.forEach(([x, z, r, s = 1, y = 0]) => { for (let i = 0; i < 16; i++) { const a = R() * 6.28, e = R2(0.1, 1.3), q = 0.62 * s; f.push([x + Math.cos(a) * Math.cos(e) * q, z + Math.sin(a) * Math.cos(e) * q * 0.9, R() * 6, R2(0.7, 1.3) * (bloom ? 1.25 : Math.max(0.7, s)), y + 0.3 * s + Math.sin(e) * q * 0.6, R2(-0.8, 0.8)]); } }); inst(g, rose(), mat('fl' + flowers, flowers, { gouge: 0 }), f, { cast: false, tint: 0.2 }); }
}
// שבב עץ מסולסל: מה שנושר מהמקצוע של אבא. צבוע ירוק הוא עשב, צבוע אדום הוא פרח
function curl(len, w, turns, r0, tilt) { const n = 16, P = [], I = []; let x = 0, y = 0, a = Math.PI / 2; for (let i = 0; i <= n; i++) { const t = i / n, ww = w * (1 - t * 0.55); P.push(x, y, -ww / 2, x, y, ww / 2); if (i < n) { const k = i * 2; I.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); } a -= turns * 6.283 / n * (0.25 + t * t * 2.1) * 0.62; x += Math.cos(a) * len / n; y += Math.sin(a) * len / n; } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); g.rotateZ(tilt); return g; }
let tuftG = null, roseG = null;
const tuft = () => (tuftG ??= merge(Array.from({ length: 6 }, (_, i) => at(curl(R2(0.24, 0.46), 0.05, R2(0.35, 1.25), 0, R2(-0.1, 0.3)), Math.cos(i) * 0.03, 0, Math.sin(i) * 0.03, 0, i * 1.05 + R()))));
const rose = () => (roseG ??= merge(Array.from({ length: 6 }, (_, i) => at(curl(0.11, 0.075, 0.8, 0, -0.9), 0, 0, 0, 0, i * 1.047))));
export function grass(g, list) { [0, 1].forEach(k => inst(g, tuft(), mat('tuft' + k, k ? 0xc9a850 : 0x8a9a45, { gouge: 0, side: THREE.DoubleSide, paint: 0.85 }), list.filter((_, i) => (i % 3 === 0) === !!k), { cast: false, tint: 0.3 })); }
export function flowers(g, list, color) { const l = []; const st = []; list.forEach(([x, z]) => { for (let i = 0; i < 4; i++) { const a = R() * 6, d = R() * 0.16, h = R2(0.18, 0.38); l.push([x + Math.cos(a) * d, z + Math.sin(a) * d, R() * 6, R2(0.8, 1.2), h, 0.3]); st.push([x + Math.cos(a) * d, z + Math.sin(a) * d, 0, h, 0]); } }); inst(g, rose(), mat('fl' + color, color, { gouge: 0, side: THREE.DoubleSide }), l, { cast: false, tint: 0.2 }); const s = new THREE.CylinderGeometry(0.02, 0.02, 1, 5); s.translate(0, 0.5, 0); inst(g, s, leafM(1), st, { cast: false }); }
export function cypress(g, list) { const p = [[0.001, 0.2]]; for (let i = 0; i <= 12; i++) { const t = i / 12, r = 0.52 * Math.pow(Math.sin(Math.PI * Math.pow(0.12 + t * 0.86, 0.75)), 0.8); p.push([r * (i % 2 ? 1 : 0.86), 0.25 + t * 4.5]); } p.push([0.001, 4.85]); inst(g, merge([lathe(p, 12)]), leafM(1), list, { tint: 0.25 }); inst(g, new THREE.CylinderGeometry(0.07, 0.09, 0.6, 8), barkM(), list.map(([x, z, r, s]) => [x, z, r, s, 0.15]), {}); }
export function stones(g, list, c = 0xa89c8a) { inst(g, lump(0.2, 1.2, 0.55, 0.9, 2, 0.35), mat('stone' + c, c, { paint: 0.96 }), list, { cast: false, tint: 0.3 }); }
export function palms(g, list) {
  const H = 4.9, T = []; for (let k = 0; k < 9; k++) { const t = k / 9; T.push(at(new THREE.CylinderGeometry(0.17 - t * 0.05, 0.13 - t * 0.045, H / 9 + 0.03, 10), Math.pow(t, 2) * 0.5, H * (k + 0.5) / 9, 0)); }
  const F = []; for (let f = 0; f < 11; f++) { const n = 18, P = [], I = [], len = R2(1.7, 2.1), droop = f % 2 ? 1.0 : 0.6; for (let i = 0; i <= n; i++) { const t = i / n, x = len * t, y = Math.sin(t * 2.2) * 0.42 - t * t * droop, w = 0.3 * Math.sin(Math.PI * Math.min(1, 0.1 + t * 0.9)) * (i % 2 ? 1 : 0.45); P.push(x + (i % 2 ? 0.05 : 0), y - w * 0.45, -w, x, y, 0, x + (i % 2 ? 0.05 : 0), y - w * 0.45, w); if (i < n) { const a = i * 3; I.push(a, a + 1, a + 3, a + 3, a + 1, a + 4, a + 1, a + 2, a + 4, a + 4, a + 2, a + 5); } } const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); b.setIndex(I); b.computeVertexNormals(); F.push(at(b, 0.45, H, 0, 0, f / 11 * 6.283)); }
  inst(g, merge(T), barkM(), list); inst(g, merge(F), mat('frond', 0x7b8a3e, { side: THREE.DoubleSide, gouge: 0 }), list, { tint: 0.2 });
}

// ים של לוחות: כל גל הוא קרש חתוך בקו גלי, והלוחות זזים זה מול זה כמו בתיאטרון ישן
export function makeSea() {
  const g = new THREE.Group(), L = 44, sh = new THREE.Shape(), step = 1.1; sh.moveTo(-L, -0.5); for (let i = 0; i <= L * 2 / step; i++) { const x = -L + i * step; if (i) sh.quadraticCurveTo(x - step * 0.62, -0.055, x, 0.1); else sh.lineTo(x, 0.1); } sh.lineTo(L, -0.5); sh.closePath();
  const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.09, bevelEnabled: false, curveSegments: 5 }); geo.translate(0, 0, -0.045); geo.rotateY(Math.PI / 2);
  const P = geo.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const y = P.getY(i), k = THREE.MathUtils.smoothstep(y, 0.028, 0.06); const d = y < -0.3 ? 0.5 : 1; C[i * 3] = d + k * 5.5; C[i * 3 + 1] = d + k * 2.4; C[i * 3 + 2] = d + k * 1.6; } geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
  const n = 46, m = wood(0xffffff, { vertexColors: true, board: 0, paint: 0.95, gouge: 0 }), im = new THREE.InstancedMesh(geo, m, n), row = [], c = new THREE.Color(); im.frustumCulled = false; im.receiveShadow = true;
  for (let i = 0; i < n; i++) { const t = i / n; row.push({ x: 3.7 - i * 0.62 - t * t * 26, s: 1 + t * 1.7, ph: i * 1.9, o: (i % 2) * 0.55 }); im.setColorAt(i, c.setHSL(0.515 - t * 0.02, 0.4 - t * 0.1, 0.45 + (i % 3) * 0.03 + t * 0.1)); }
  bake(im); g.add(im); const far = new THREE.Mesh(new THREE.PlaneGeometry(140, 240), wood(0x7fa09b, { board: 1.4, paint: 0.97 })); far.rotation.x = -Math.PI / 2; far.position.set(-118, 0.12, 0); g.add(far); bake(far);
  const M = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), v = new THREE.Vector3(); g.userData = { im, row, far, amp: 1 };
  g.tick = t => { row.forEach((r, i) => { const d = i % 2 ? 1 : -1; p.set(r.x, -0.02 + Math.sin(t * 0.9 + r.ph) * 0.045 * r.s, r.o + d * Math.sin(t * 0.55 + r.ph * 0.4) * 0.34 * r.s); M.compose(p, q, v.set(1, r.s, r.s)); im.setMatrixAt(i, M); }); im.instanceMatrix.needsUpdate = true; }; g.tick(0); return g;
}
// ענן: לוח חתוך שתלוי על שני חוטים
export function makeCloud(i) {
  const g = new THREE.Group(), sh = new THREE.Shape(), n = 5 + i % 2, w = 5.2; sh.moveTo(-w, 0); let x = -w; for (let k = 0; k < n; k++) { const ww = w * 2 / n, h = 1.1 + Math.sin((k + 0.5) / n * Math.PI) * 1.9 + R() * 0.4; sh.bezierCurveTo(x - ww * 0.18, h, x + ww * 1.12, h * 1.12, x + ww, k === n - 1 ? 0 : h * 0.55); x += ww; } sh.closePath();
  const m = wood(0xffffff, { fog: false, paint: 0.95, board: 0.9, ground: true }); [0, 1].forEach(k => { const e = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2, curveSegments: 8 }); if (k) { e.scale(0.62, 0.6, 1); e.translate(1.6 * (i % 2 ? 1 : -1), -0.35, 0.7); } const q = new THREE.Mesh(e, m); bake(q); g.add(q); });
  const s = new THREE.MeshBasicMaterial({ color: 0x4a3a30, fog: false, transparent: true, opacity: 0.55 }); [-w * 0.55, w * 0.5].forEach(x => { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 60, 4), s); l.position.set(x, 31, 0.1); g.add(l); }); g.material = m; return g;
}
export function makeSun() { // שמש מפליז, עם קרניים שמסתובבות לאט
  const g = new THREE.Group(), gold = new THREE.MeshBasicMaterial({ color: 0xffd58a, fog: false }), sh = new THREE.Shape(); for (let i = 0; i <= 36; i++) { const a = i / 36 * 6.2832, r = i % 2 ? 3.35 : i % 4 ? 4.5 : 5.3; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const ray = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xf0a55a, fog: false })); ray.position.z = -0.2; const d = new THREE.Mesh(new THREE.CircleGeometry(3.05, 40), gold), rim = new THREE.Mesh(new THREE.RingGeometry(3.05, 3.3, 40), new THREE.MeshBasicMaterial({ color: 0xc9803a, fog: false })); g.add(ray, d, rim); g.userData.ray = ray; return g;
}
export const skyBoards = m => { m.onBeforeCompile = s => { Object.assign(s.uniforms, woodU); s.fragmentShader = 'uniform sampler2D tG;\n' + s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
  { float n=78.,x=vMapUv.x*n,f=fract(x),id=floor(x); float r=fract(sin(id*91.7)*4375.5); vec4 T=textureGrad(tG,vec2(vMapUv.y*2.2+r*7.,f*.32+r*3.),vec2(dFdx(vMapUv.y)*2.2,0.),vec2(dFdy(vMapUv.y)*2.2,0.)); float e=min(f,1.-f); diffuseColor.rgb*=(.86+.24*T.r)*(.94+.1*r)*(1.-.34*(1.-smoothstep(.0,.035,e))); }`); }; m.customProgramCacheKey = () => 'skyb'; };
