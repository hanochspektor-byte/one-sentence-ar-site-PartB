// הדמויות: פסלי עץ מגולפים, כאילו אבא גילף אותם. העור הוא עץ חשוף, הבגדים צבועים, ובמרפקים צירי פליז.
import * as THREE from 'three';
import { wood, carve } from './wood.js';

// חומר אחיד לכל העולם: עץ צבוע (wood.js)
export const toon = (color, extra = {}) => { const { flatShading, ...e } = extra; return wood(color, e); };
export function outline(mesh) { return mesh; } // נשאר לתאימות: אין יותר קווי מתאר
const M = (geo, mat, pos, rot, scl) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scl) m.scale.set(...scl); m.castShadow = true; return m; };
const cyl = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

const SKIN = 0xd9a383;
// h: גובה ביחס ל־1.83 מ׳. אבא 1.74, אמא 1.59. העיניים של אורי המבוגר ב־1.62
const LOOK = {
  mom: { h: 0.87, skin: 0xdba67c, shirt: 0x9a6f86, pants: 0x6b4a5c, skirt: 0x7a5468, hair: 0xb9b0a4, bun: true, glasses: true, shoes: 0x3a2a24, belly: 0.015, nose: [1, 0.9], brow: -0.1, long: true, lip: 0xb5483c, scarf: 0xd9a441 },
  yosef: { h: 0.9, skin: 0xc8895e, shirt: 0xb09a5c, pants: 0x4f4438, apron: 0x7a4a2c, hair: 0xe4ded2, bald: true, cap: 0x55603a, mustache: true, stoop: 0.12, shoes: 0x2e2018, belly: 0.05, nose: [1.35, 1.35], jaw: 0.1, wide: 1.04 },
  nadav: { h: 0.97, skin: 0xc58455, shirt: 0xefe6d4, pants: 0x4a4038, apron: 0x33302c, hair: 0x2a1a12, curly: true, towel: true, shoes: 0x1f1a17, stubble: true, nose: [1.1, 1.1], jaw: 0.14 },
  dana: { h: 0.9, skin: 0xe2b087, shirt: 0xc8643a, pants: 0x46423a, hair: 0x5c2f18, pony: true, long: true, lip: 0xb83a34, shoes: 0xe2d6c0, nose: [0.85, 0.85], brow: 0.05 },
  meir: { h: 0.93, skin: 0xbd8259, shirt: 0x77736a, pants: 0x3f3a34, apron: 0xa39c8e, hair: 0x7b7268, cap: 0x3a3630, beard: true, shoes: 0x2a2420, nose: [1.2, 1.1] },
  // אבא (אבנר): מופיע רק בזיכרונות. הכחול הוא רק שלו
  avner: { h: 0.95, skin: 0xcf9162, shirt: 0x2f6fb4, pants: 0x55452f, apron: 0xb98a55, pencil: true, hair: 0x4a2f1e, mustache: true, shoes: 0x3a2a1e, nose: [1.2, 1.2], jaw: 0.12, top: 0.012 },
  momYoung: { h: 0.88, skin: 0xe0aa80, shirt: 0xc9704f, pants: 0x9a4f3c, skirt: 0xa85a42, hair: 0x43251a, bun: true, long: true, lip: 0xb83a34, shoes: 0x3a2a24, nose: [1, 0.9], brow: 0 },
  danaPast: { h: 0.9, skin: 0xe2b087, shirt: 0xd9a441, pants: 0x46423a, hair: 0x5c2f18, pony: true, long: true, lip: 0xb83a34, shoes: 0xe2d6c0, nose: [0.85, 0.85], brow: 0.05 },
  driver: { h: 0.95, skin: 0xaa6f48, shirt: 0xcf7a34, pants: 0x3f3a34, hair: 0x1f1510, cap: 0xb8492f, shoes: 0x221d1a, stubble: true, belly: 0.06, nose: [1.2, 1], sleeves: true, wide: 1.06 },
};

// ---------- פסלי עץ: הדמויות מגולפות, והעור הוא העץ עצמו ----------
const ga = (d, x, y, z, s) => { const l = Math.hypot(x, y, z), q = d.x * x / l + d.y * y / l + d.z * z / l; return Math.exp((q - 1) / (s * s)); };
// כל נקודה על כדור הופכת לנקודה על ראש: לסת, סנטר, ארובות עיניים, גבות, לחיים, שפתיים
function headAt(d, o, F) {
  const s = Math.max(0, -d.y), w = 0.108 * (1 - (0.34 - (F.jaw || 0)) * Math.pow(s, 1.7)) * (F.wide || 1), x2 = d.x;
  o.set(x2 * w, d.y * 0.138, d.z * (0.118 - 0.012 * s)); if (d.z < 0) o.z *= 1.08;
  const e = ga(d, 0.4, 0.1, 0.9, 0.17) + ga(d, -0.4, 0.1, 0.9, 0.17), b = ga(d, 0.34, 0.33, 0.88, 0.17) + ga(d, -0.34, 0.33, 0.88, 0.17), c = ga(d, 0.6, -0.2, 0.75, 0.2) + ga(d, -0.6, -0.2, 0.75, 0.2), ch = ga(d, 0, -0.86, 0.6, 0.2), m = ga(d, 0, -0.42, 0.9, 0.2);
  const k = -0.013 * e + 0.0085 * b + 0.007 * c + 0.012 * ch + 0.006 * m; return o.addScaledVector(d, k).setZ(o.z + 0.004 * ch);
}
function headGeo(F, hair) {
  const g = new THREE.SphereGeometry(1, hair ? 44 : 40, hair ? 30 : 32), P = g.attributes.position, d = new THREE.Vector3(), o = new THREE.Vector3(), C = new Float32Array(P.count * 3), keep = [];
  for (let i = 0; i < P.count; i++) {
    d.fromBufferAttribute(P, i).normalize(); headAt(d, o, F); const a = Math.atan2(d.x, d.z);
    if (hair) { const front = Math.cos(a), line = front > 0 ? 0.62 + 0.12 * Math.cos(a * 5) * front - (1 - front) * 0.72 : -0.1 + front * 0.52, k = THREE.MathUtils.smoothstep(d.y, line - 0.05, line + 0.12); keep.push(d.y > line - 0.05); o.multiplyScalar(1 + 0.012 + k * (0.075 + 0.02 * Math.sin(a * 11 + d.y * 6))); if (F.top) o.y += k * F.top * Math.max(0, d.y); }
    else { const c = 0.8 * (ga(d, 0.62, -0.18, 0.74, 0.17) + ga(d, -0.62, -0.18, 0.74, 0.17)) + 0.5 * ga(d, 0, -0.42, 0.9, 0.09), e = 0.45 * (ga(d, 0.4, 0.12, 0.9, 0.14) + ga(d, -0.4, 0.12, 0.9, 0.14)), s = F.stubble ? 0.4 * THREE.MathUtils.smoothstep(-d.y, 0.28, 0.6) * THREE.MathUtils.smoothstep(d.z, -0.1, 0.4) : 0; C[i * 3] = 1 + c * 0.1 - e * 0.35 - s; C[i * 3 + 1] = 1 - c * 0.42 - e * 0.45 - s; C[i * 3 + 2] = 1 - c * 0.45 - e * 0.4 - s * 0.9; }
    P.setXYZ(i, o.x, o.y, o.z);
  }
  if (hair) { const I = g.index.array, out = []; for (let i = 0; i < I.length; i += 3) if (keep[I[i]] && keep[I[i + 1]] && keep[I[i + 2]]) out.push(I[i], I[i + 1], I[i + 2]); g.setIndex(out); } else g.setAttribute('color', new THREE.BufferAttribute(C, 3));
  g.computeVertexNormals(); g.type = 'Head'; return g;
}
const lathe = (pts, n = 22, a = 0, l = Math.PI * 2, f = null) => { if (pts[0][1] > pts[pts.length - 1][1]) pts = [...pts].reverse(); const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)), n, a, l); if (f) { const P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), k = f(Math.atan2(x, z), y); P.setX(i, x * k); P.setZ(i, z * k); } g.computeVertexNormals(); } return g; };
const cap = (r, l, n = 10) => new THREE.CapsuleGeometry(r, l, 4, n);
const noseGeo = (w = 1, l = 1) => { const T = [0, 0.036, 0.002], A = [-0.011, 0.012, 0.006], B = [0.011, 0.012, 0.006], L = [-0.02 * w, -0.026, 0], R = [0.02 * w, -0.026, 0], N = [0, -0.02, 0.036 * l], S = [0, 0.014, 0.017 * l], U = [0, -0.031, 0.012], t = [T, A, S, T, S, B, A, L, N, A, N, S, B, S, N, B, N, R, L, U, N, R, N, U], g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(t.flat(), 3)); g.computeVertexNormals(); return g; };

export function makePerson(k) {
  const L = LOOK[k], F = { stubble: L.stubble, wide: L.wide, jaw: L.jaw, top: L.top };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(L.h);
  const w = (c, o) => wood(c, { gouge: 0.8, board: 0, paint: 0.93, ...o }), shirt = w(L.shirt), pants = w(L.pants), skin = w(L.skin, { paint: 0.72, gouge: 0.45, roughness: 0.62 }), face = w(L.skin, { paint: 0.72, gouge: 0.4, roughness: 0.62, vertexColors: true }), hair = w(L.hair, { gouge: 1.3 }), shoe = w(L.shoes), brass = new THREE.MeshStandardMaterial({ color: 0xd8a445, metalness: 0.75, roughness: 0.35 }); brass.userData.raw = 1;
  const knees = [];
  const legs = [0.092, -0.092].map(x => {
    const hip = new THREE.Group(); hip.position.set(x, 0.9, 0); hip.add(M(lathe([[0.001, 0.03], [0.09, 0], [0.092, -0.12], [0.074, -0.43], [0.001, -0.46]], 14), pants));
    const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee); knees.push(knee);
    knee.add(M(lathe([[0.001, 0.05], [0.06, 0.035], [0.074, -0.02], [0.066, -0.2], [0.068, -0.37], [0.062, -0.385], [0.001, -0.38]], 14), pants));
    knee.add(M(ico(0.07, 3), shoe, [0, -0.422, 0.045], null, [0.9, 0.62, 1.75]), M(new THREE.BoxGeometry(0.115, 0.018, 0.235), w(0x3a2a20), [0, -0.452, 0.047]));
    body.add(hip); return hip;
  });
  // גו: פיסת עץ אחת שנחרטה במחרטה. שוליים, צווארון וכפתורי פליז
  const torso = new THREE.Group(); torso.scale.z = 0.74; body.add(torso); const bl = L.belly || 0;
  torso.add(M(lathe([[0.001, 1.605], [0.07, 1.6], [0.13, 1.578], [0.19, 1.535], [0.214, 1.47], [0.208, 1.36], [0.186 + bl * 0.6, 1.2], [0.182 + bl, 1.05], [0.196 + bl * 0.6, 0.9], [0.198 + bl * 0.4, 0.872], [0.186, 0.86], [0.001, 0.87]], 26), shirt));
  torso.add(M(new THREE.TorusGeometry(0.066, 0.017, 8, 20), shirt, [0, 1.603, 0.004], [Math.PI / 2 - 0.12, 0, 0], [1, 1.25, 1]));
  if (!L.apron) [1.5, 1.4, 1.3, 1.2].forEach(y => torso.add(M(new THREE.SphereGeometry(0.0085, 8, 6), brass, [0, y, 0.192 + (y > 1.3 ? 0.016 : 0) + (y < 1.25 ? bl * 0.6 : 0)], null, [1, 1, 0.6])));
  if (L.skirt) torso.add(M(lathe([[0.001, 0.98], [0.165, 0.98], [0.19, 0.9], [0.235, 0.62], [0.288, 0.36], [0.292, 0.335], [0.27, 0.33], [0.2, 0.45], [0.001, 0.5]], 48, 0, 6.2832, (a, y) => 1 + 0.045 * Math.sin(a * 12) * (0.95 - y) * 1.6), w(L.skirt)));
  if (L.apron) { const am = w(L.apron, { side: THREE.DoubleSide }), r = 0.012; torso.add(M(lathe([[0.2 + r, 1.45], [0.202 + r, 1.36], [0.186 + bl * 0.6 + r, 1.2], [0.19 + bl + r, 1.05], [0.205 + bl * 0.6 + r, 0.9], [0.225 + r, 0.62]], 14, -1.0, 2.0), am), M(lathe([[0.2 + bl + r * 2, 1.09], [0.21 + bl * 0.7 + r * 2, 0.94]], 8, -0.45, 0.9), am));
    for (const s of [-1, 1]) torso.add(M(cap(0.011, 0.2, 6), am, [s * 0.115, 1.5, 0.135], [-0.9, 0, s * 0.25]));
    if (L.pencil) torso.add(M(new THREE.CylinderGeometry(0.008, 0.008, 0.12, 6), w(0xc8402f), [0.06, 1.13, 0.222 + bl], [0.05, 0, -0.12])); }
  if (L.towel) torso.add(M(new THREE.BoxGeometry(0.1, 0.022, 0.34, 1, 1, 6), w(0xb8492f), [-0.15, 1.572, 0], [0, 0, 0.42]));
  if (L.scarf) torso.add(M(new THREE.TorusGeometry(0.083, 0.03, 8, 22), w(L.scarf), [0, 1.6, 0.01], [Math.PI / 2 - 0.2, 0, 0]), M(cap(0.028, 0.2, 8), w(L.scarf), [0.05, 1.47, 0.23], [0.12, 0, 0.12], [1.3, 1, 0.5]));
  const elbows = [];
  const arms = [0.228, -0.228].map((x, i) => {
    const sh = new THREE.Group(), s = i ? -1 : 1; sh.position.set(x, 1.5, 0); sh.add(M(lathe([[0.001, 0.055], [0.045, 0.045], [0.064, 0.005], [0.062, -0.1], [0.05, -0.29], [0.001, -0.31]], 14), shirt));
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el); elbows.push(el); const bare = L.apron || L.sleeves, fore = bare ? skin : shirt;
    if (bare) sh.add(M(new THREE.TorusGeometry(0.05, 0.013, 8, 16), shirt, [0, -0.275, 0], [Math.PI / 2, 0, 0]));
    el.add(M(lathe([[0.001, 0.045], [0.042, 0.035], [0.05, 0], [0.047, -0.08], [0.036, -0.23], [0.001, -0.25]], 14), fore)); if (!bare) el.add(M(new THREE.TorusGeometry(0.036, 0.011, 8, 16), shirt, [0, -0.228, 0], [Math.PI / 2, 0, 0]));
    el.add(M(new THREE.CylinderGeometry(0.013, 0.013, 0.108, 10), brass, [0, 0, 0], [0, 0, Math.PI / 2])); // ציר פליז, כמו בבובת עץ
    const hand = new THREE.Group(); hand.position.y = -0.252; hand.scale.setScalar(1.22); el.add(hand); hand.add(M(ico(0.036, 3), skin, [0, -0.034, 0.002], null, [0.98, 1.12, 0.52]));
    for (let f = 0; f < 4; f++) hand.add(M(cap(0.0088, 0.042 - Math.abs(f - 1.4) * 0.007, 7), skin, [(f - 1.5) * 0.0175 * s, -0.088 + Math.abs(f - 1.4) * 0.005, 0.007], [0.3, 0, (f - 1.5) * 0.09 * s])); hand.add(M(cap(0.0105, 0.034, 7), skin, [-0.036 * s, -0.036, 0.014], [0.45, 0, -s * 0.7]));
    sh.rotation.set(-0.06, 0, i ? -0.05 : 0.05); el.rotation.x = -0.14; body.add(sh); return sh;
  });
  body.add(M(lathe([[0.05, 1.56], [0.046, 1.62], [0.05, 1.69]], 14), skin));
  const head = new THREE.Group(); head.position.set(0, 1.765, 0.012); head.scale.setScalar(1.08); body.add(head);
  head.add(M(headGeo(F), face), M(noseGeo(L.nose?.[0], L.nose?.[1]), skin, [0, -0.012, 0.114], null, [1.12, 1.12, 1.12]));
  const eyeM = new THREE.MeshStandardMaterial({ color: 0x1d130d, roughness: 0.16, envMapIntensity: 1.6 }), eyes = []; eyeM.userData.raw = 1;
  [1, -1].forEach(s => { const e = new THREE.Group(); e.position.set(s * 0.0415, 0.016, 0.1015); e.rotation.y = s * 0.32; e.add(M(new THREE.SphereGeometry(0.0128, 14, 10), eyeM, null, null, [1, 1.12, 0.6])); const g = new THREE.Mesh(new THREE.SphereGeometry(0.0032, 6, 5), new THREE.MeshBasicMaterial({ color: 0xfff6e2 })); g.position.set(-0.0035, 0.005, 0.0085); e.add(g); head.add(e); eyes.push(e);
    head.add(M(cap(0.0062, 0.034, 6), hair, [s * 0.043, 0.05, 0.1045], [0, s * 0.35, Math.PI / 2 - s * (L.brow ?? 0.14)], [1, 1, 0.8])); head.add(M(ico(0.027, 3), skin, [s * 0.108, 0.0, -0.004], [0, s * 0.35, 0], [0.42, 1.05, 0.78])); });
  const mouth = new THREE.Group(); mouth.position.set(0, -0.062, 0.1055); mouth.add(M(new THREE.SphereGeometry(0.02, 12, 8), Object.assign(new THREE.MeshStandardMaterial({ color: 0x4a1f18, roughness: 0.7 }), { userData: { raw: 1 } }), null, null, [1, 0.17, 0.3])); head.add(mouth); head.add(M(cap(0.0052, 0.024, 6), w(L.lip || 0xb0644c, { paint: 0.8 }), [0, -0.0725, 0.1045], [0, 0, Math.PI / 2], [1, 1, 0.8]));
  // שיער, כובע, שפם: כל אחד צורה אחת ברורה, כדי שיזהו את הדמות מרחוק
  if (L.bald) head.add(M(new THREE.TorusGeometry(0.1, 0.027, 8, 22, Math.PI * 1.25), hair, [0, 0.0, -0.006], [Math.PI / 2, 0, Math.PI * 0.875], [1, 1.12, 1.5])); else head.add(M(headGeo(F, true), hair));
  if (L.long) head.add(M(ico(0.1, 3), hair, [0, -0.045, -0.052], null, [1.12, 1.15, 0.72]), ...[1, -1].map(s => M(cap(0.024, 0.07, 8), hair, [s * 0.103, -0.012, 0.022], [0, 0, s * 0.1], [0.8, 1, 1.25])));
  if (L.bun) head.add(M(ico(0.05, 3), hair, [0, 0.105, -0.095]), M(new THREE.TorusGeometry(0.034, 0.012, 8, 18), hair, [0, 0.128, -0.114], [0.9, 0, 0]));
  if (L.curly) for (let i = 0; i < 15; i++) { const a = i * 2.4, r = 0.03 + (i / 15) * 0.074; head.add(M(ico(0.036, 2), hair, [Math.cos(a) * r, 0.15 - r * 0.62, Math.sin(a) * r - 0.018])); }
  if (L.pony) head.add(M(new THREE.TorusGeometry(0.022, 0.009, 8, 14), w(L.scarf || 0xc8643a), [0, 0.06, -0.13], [0.5, 0, 0]), M(lathe([[0.001, 0.02], [0.022, 0], [0.04, -0.08], [0.034, -0.17], [0.001, -0.25]], 12), hair, [0, 0.055, -0.145], [0.32, 0, 0]));
  if (L.cap) head.add(M(lathe([[0.001, 0.165], [0.06, 0.158], [0.112, 0.125], [0.121, 0.075], [0.116, 0.06], [0.001, 0.07]], 20), w(L.cap), [0, 0, -0.008], [-0.05, 0, 0], [1, 1, 1.14]), M(ico(0.06, 3), w(L.cap), [0, 0.066, 0.115], [0.14, 0, 0], [1.3, 0.16, 1.05]));
  if (L.mustache) [1, -1].forEach(s => head.add(M(cap(0.0125, 0.032, 8), hair, [s * 0.021, -0.045, 0.116], [0.1, s * 0.3, Math.PI / 2 - s * 0.38], [1, 1, 0.8])));
  if (L.glasses) [1, -1].forEach(s => head.add(M(new THREE.TorusGeometry(0.026, 0.0032, 6, 22), brass, [s * 0.043, 0.012, 0.121], [0, s * 0.18, 0]), M(new THREE.CylinderGeometry(0.0025, 0.0025, 0.12, 5), brass, [s * 0.09, 0.016, 0.06], [Math.PI / 2 - 0.03, 0, -s * 0.42])));
  if (L.beard) head.add(M(ico(0.082, 3), hair, [0, -0.088, 0.034], null, [1, 0.62, 0.92]));
  if (L.stoop) { body.rotation.x = L.stoop; head.rotation.x = -L.stoop; }
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ map: blobT(), transparent: true, opacity: 0.6, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; root.add(sh);
  root.userData = { body, legs, arms, knees, elbows, head, mouth, eyes, blink: 1 + Math.random() * 3, walk: 0, talk: 0, wave: 0, phase: Math.random() * 6 };
  carve(root); return root;
}
let _blob = null; function blobT() { if (_blob) return _blob; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(20,10,4,.85)'); g.addColorStop(0.5, 'rgba(20,10,4,.4)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_blob = new THREE.CanvasTexture(c)); }

// מצבים: נשימה, הליכה, דיבור, נפנוף, עבודה בידיים, הושטת יד, ישיבה
export function animatePerson(p, t, dt, lookAt) {
  const u = p.userData, e = Math.min(1, dt * 8), to = (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * e; };
  u.body.position.y = Math.sin(t * 1.6 + u.phase) * 0.004 + (u.walk ? Math.abs(Math.sin(t * 7)) * 0.02 : 0);
  const ph = t * 7, sw = u.walk ? Math.sin(ph) * 0.42 : 0;
  // הליכה: הברך מתכופפת כשהרגל חוזרת אחורה, הידיים מתנדנדות עם מרפק רפוי
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
  u.knees[0].rotation.x = u.walk ? Math.max(0, Math.sin(ph + 1.2)) * 0.75 : 0; u.knees[1].rotation.x = u.walk ? Math.max(0, -Math.sin(ph + 1.2)) * 0.75 : 0;
  let ax = [-sw * 0.6, sw * 0.6], ex = [-0.14 - Math.max(0, sw) * 0.4, -0.14 - Math.max(0, -sw) * 0.4];
  if (u.sit) { u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; u.knees[0].rotation.x = u.knees[1].rotation.x = 1.45; ax = [-0.2, -0.2]; ex = [-0.75, -0.75]; }
  if (u.work) { const k = Math.sin(t * 5) * 0.18; ax = [-0.55 + k, -0.55 - k]; ex = [-1.0, -1.0]; }
  if (u.reach) { ax[1] = -1.2; ex[1] = -0.15; }
  u.arms[0].rotation.x = u.walk ? ax[0] : u.arms[0].rotation.x + (ax[0] - u.arms[0].rotation.x) * e;
  u.arms[1].rotation.x = u.walk ? ax[1] : u.arms[1].rotation.x + (ax[1] - u.arms[1].rotation.x) * e;
  to(u.elbows[0], 'x', ex[0]);
  if (u.wave) { u.arms[1].rotation.z = -2.5 + Math.sin(t * 6) * 0.25; u.elbows[1].rotation.x = -0.35; } else { to(u.arms[1], 'z', -0.05); to(u.elbows[1], 'x', ex[1]); }
  u.mouth.scale.y += ((u.talk ? 1 + Math.abs(Math.sin(t * 11 + Math.sin(t * 5.3) * 2)) * 4.2 : 1) - u.mouth.scale.y) * Math.min(1, dt * 22); u.blink -= dt; if (u.blink < -0.13) u.blink = 1.6 + Math.random() * 3.6; { const s = u.asleep ? 0.12 : u.blink < 0 ? 0.12 : 1; u.eyes.forEach(q => { q.scale.y = s; }); }
  if (u.talk && !u.walk && !u.work && !u.wave) { u.arms[0].rotation.x += Math.sin(t * 2.3 + u.phase) * 0.004; u.elbows[0].rotation.x += Math.sin(t * 3.1) * 0.01; }
  if (lookAt) { const q = p.worldToLocal(lookAt.clone()); const yaw = THREE.MathUtils.clamp(Math.atan2(q.x, q.z), -0.9, 0.9); u.head.rotation.y += (yaw - u.head.rotation.y) * Math.min(1, dt * 3); u.head.rotation.z = Math.sin(t * 0.5 + u.phase) * 0.03; }
}

// בועה: דיבור או מחשבה. טקסט גדול וברור, רקע נייר בהיר, מסגרת עדינה
export function bubble(text, { think = false, max = 20, who = '' } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const fs = 50, font = `${think ? 400 : 500} ${fs}px Heebo, sans-serif`; ctx.font = font;
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const tt = line ? line + ' ' + w : w; if (tt.length > max && line) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const nameH = who ? 40 : 0; ctx.font = '600 32px Heebo, sans-serif'; const ww = who ? ctx.measureText(who).width : 0;
  const W = Math.ceil(Math.max(tw, ww) + 76), H = Math.ceil(lines.length * fs * 1.28 + 48 + nameH), tail = think ? 34 : 30;
  c.width = W + 24; c.height = H + tail + 24;
  ctx.translate(12, 12);
  // תווית נייר שנחתכה ביד: קצוות קצת לא ישרים, ופס עיפרון של נגר
  ctx.shadowColor = 'rgba(30,14,4,0.38)'; ctx.shadowBlur = 11; ctx.shadowOffsetY = 4;
  ctx.fillStyle = think ? 'rgba(244,234,214,0.96)' : '#faf1de'; ctx.strokeStyle = 'rgba(96,58,28,0.55)'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round'; let sd = text.length * 7919 + 13; const jt = a => ((sd = (sd * 16807) % 2147483647) / 2147483647 - 0.5) * a;
  const cut = () => { const c = 15, P = [[c, 0], [W * 0.35, 0], [W * 0.7, 0], [W - c, 0], [W, c], [W, H / 2], [W, H - c], [W - c, H], [W / 2 + 18, H], ...(think ? [] : [[W / 2 + 2, H + tail - 4]]), [W / 2 - 16, H], [c, H], [0, H - c], [0, H / 2], [0, c]]; ctx.beginPath(); P.forEach(([x, y], i) => { const a = y > H ? 0 : 5; ctx[i ? 'lineTo' : 'moveTo'](x + jt(a), y + jt(a)); }); ctx.closePath(); };
  if (think) {
    cut(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
    [[W / 2, H + 12, 9], [W / 2 - 12, H + 28, 5]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); });
  } else {
    cut(); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
  }
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (who) { ctx.fillStyle = '#7a6656'; ctx.font = '600 32px Heebo, sans-serif'; ctx.fillText(who, W / 2, 40); }
  ctx.fillStyle = think ? '#4a3424' : '#2a170b'; ctx.font = font;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 24 + nameH + fs * 1.28 * (i + 0.5)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0 }));
  s.center.set(0.5, 0); s.renderOrder = 50;
  s.userData.aspect = c.width / c.height; s.userData.px = c.height;
  return s;
}
