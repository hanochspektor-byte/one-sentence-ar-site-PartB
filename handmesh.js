// היד של אורי: משטח אחד רציף (אמה, כף, אצבעות) שנמתח בכל פריים על 21 הנקודות של היד האמיתית.
// בלי מפרקים נפרדים ובלי תפרים, כדי שתיראה כמו יד ולא כמו בובת עץ.
import * as THREE from 'three';
import { toon } from './people.js';

const V = () => new THREE.Vector3();
const FINGERS = [ // נקודות לאורך האצבע, ורדיוס בכל נקודה
  { ids: [1, 2, 3, 4], r: [0.0165, 0.0128, 0.0108, 0.0088] },
  { ids: [5, 6, 7, 8], r: [0.0108, 0.0093, 0.0083, 0.007] },
  { ids: [9, 10, 11, 12], r: [0.0112, 0.0096, 0.0086, 0.0072] },
  { ids: [13, 14, 15, 16], r: [0.0106, 0.009, 0.008, 0.0068] },
  { ids: [17, 18, 19, 20], r: [0.0096, 0.008, 0.007, 0.006] },
];
const FR = 16, FS = 10, PS = 18; // טבעות באצבע, צלעות באצבע, צלעות בכף
const BACK = new THREE.Color(0xd39a76), PALM = new THREE.Color(0xe9b799), KNUCKLE = new THREE.Color(0xc98a68);

export function makeHand() {
  const g = new THREE.Group();
  const PR = 15, n = 5 * FR * FS + PR * PS, pos = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = [];
  const tube = (o, rings, seg) => { for (let i = 0; i < rings - 1; i++) for (let j = 0; j < seg; j++) { const a = o + i * seg + j, b = o + i * seg + (j + 1) % seg, c = a + seg, d = b + seg; idx.push(a, b, c, b, d, c); } };
  for (let f = 0; f < 5; f++) tube(f * FR * FS, FR, FS);
  tube(5 * FR * FS, PR, PS);
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.75, side: THREE.DoubleSide })); mesh.frustumCulled = false; g.add(mesh);
  const nailM = new THREE.MeshStandardMaterial({ color: 0xf1cdbd, roughness: 0.4 }), nailG = new THREE.SphereGeometry(1, 10, 6);
  const nails = FINGERS.map(() => { const m = new THREE.Mesh(nailG, nailM); g.add(m); return m; });
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.047, 0.039, 0.24, 16, 1), toon(0x5d6b7c)); g.add(cuff);
  const h = Array.from({ length: 21 }, V), side = V(), pn = V(), u = V(), v = V(), w = V(), c = V(), t = V(), p = V(), q = V(), m4 = new THREE.Matrix4(), Y = new THREE.Vector3(0, 1, 0), cc = new THREE.Color();
  const chain = Array.from({ length: 6 }, V);
  const cat = (P, k, x, out) => { // Catmull-Rom
    const a = P[Math.max(0, k - 1)], b = P[k], d = P[k + 1], e = P[Math.min(P.length - 1, k + 2)], x2 = x * x, x3 = x2 * x;
    for (const s of ['x', 'y', 'z']) out[s] = 0.5 * (2 * b[s] + (d[s] - a[s]) * x + (2 * a[s] - 5 * b[s] + 4 * d[s] - e[s]) * x2 + (3 * b[s] - a[s] - 3 * d[s] + e[s]) * x3); return out;
  };
  const put = (i, vx, back, red) => { pos[i * 3] = vx.x; pos[i * 3 + 1] = vx.y; pos[i * 3 + 2] = vx.z; cc.copy(PALM).lerp(BACK, back); if (red) cc.lerp(KNUCKLE, red); col[i * 3] = cc.r; col[i * 3 + 1] = cc.g; col[i * 3 + 2] = cc.b; };
  // pts: 21 נקודות במטרים. sign: לאיזה כיוון פונה כף היד
  function update(pts, sign) {
    pts.forEach((a, i) => h[i].set(a[0], a[1], a[2]).multiplyScalar(1.02));
    pn.subVectors(h[5], h[0]).cross(v.subVectors(h[17], h[0])).normalize().multiplyScalar(sign); // אל מחוץ לכף היד
    side.subVectors(h[5], h[17]).normalize();
    FINGERS.forEach((F, f) => {
      const P = chain; P[0].lerpVectors(h[0], h[F.ids[0]], f ? 0.62 : 0.35); F.ids.forEach((id, k) => P[k + 1].copy(h[id]));
      const pts5 = P.slice(0, 5), R = [F.r[0] * (f ? 0.8 : 0.72), ...F.r];
      // צד כף היד של האצבע, לפי הכיפוף שלה עצמה
      w.subVectors(h[F.ids[3]], h[F.ids[1]]); u.subVectors(h[F.ids[1]], h[F.ids[0]]);
      for (let i = 0; i < FR; i++) {
        const last = i >= FR - 3, s = last ? 3.999 : i / (FR - 4) * 3.999, k = Math.min(3, Math.floor(s)), x = s - k;
        cat(pts5, k, x, c); cat(pts5, k, Math.max(0, x - 0.08), t); u.subVectors(c, t).normalize();
        let r = THREE.MathUtils.lerp(R[k], R[k + 1], x);
        if (last) { const e = (i - (FR - 4)) / 3, a = e * Math.PI / 2; c.addScaledVector(u, Math.sin(a) * r * 0.95); r *= Math.max(0.02, Math.cos(a)); }
        // v = הגב של האצבע בנקודה הזאת
        if (f) { v.crossVectors(u, side); w.subVectors(h[9], h[0]).cross(side); if (w.dot(pn) > 0) v.negate(); }
        else { v.copy(pn).multiplyScalar(-0.75).addScaledVector(side, 0.65); }
        v.addScaledVector(u, -v.dot(u)).normalize(); w.crossVectors(u, v);
        const knuckle = Math.max(0, 1 - Math.abs(s - 2) * 3.5) + Math.max(0, 1 - Math.abs(s - 3) * 4);
        for (let j = 0; j < FS; j++) { const a = j / FS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a); p.copy(c).addScaledVector(v, ca * r * 0.95).addScaledVector(w, sa * r * 1.04); put((f * FR + i) * FS + j, p, THREE.MathUtils.smoothstep(ca, -0.5, 0.4), ca > 0.3 ? knuckle * 0.5 : 0); }
        if (i === FR - 4) { // ציפורן
          const N = nails[f]; N.position.copy(c).addScaledVector(u, -r * 0.35).addScaledVector(v, r * 0.72); q.crossVectors(u, v).normalize(); N.quaternion.setFromRotationMatrix(m4.makeBasis(q, u, v)); N.scale.set(r * 0.68, r * 0.95, r * 0.3);
        }
      }
    });
    // אמה, שורש כף היד וכף היד: רצף אחד של חתכים
    u.subVectors(h[9], h[0]).normalize(); const o = 5 * FR;
    const L = V(), R = V(), wl = V().copy(h[0]).addScaledVector(side, 0.02), wr = V().copy(h[0]).addScaledVector(side, -0.02);
    for (let i = 0; i < PR; i++) {
      let hw, ht;
      if (i < 5) { const e = 1 - i / 5; c.copy(h[0]).addScaledVector(u, -0.2 * e); hw = 0.0265 + e * 0.009; ht = 0.019 + e * 0.013; q.copy(side); }
      else { const e = Math.min(1, (i - 5) / 7), cap = i > 12 ? (i - 12) / 2 : 0, ez = Math.pow(e, 0.75); L.lerpVectors(wl, h[5], ez); R.lerpVectors(wr, h[17], ez); c.addVectors(L, R).multiplyScalar(0.5); q.subVectors(L, R); hw = q.length() / 2 + 0.0085; q.normalize(); p.addVectors(h[9], h[13]).multiplyScalar(0.5).sub(v.addVectors(h[5], h[17]).multiplyScalar(0.5)); c.addScaledVector(p, ez * 0.6); ht = 0.019 - ez * 0.0065; if (cap) { c.addScaledVector(u, 0.007 * Math.sin(cap * Math.PI / 2)); const z = Math.max(0.05, Math.cos(cap * Math.PI / 2)); hw *= 0.85 + 0.15 * z; ht *= z; } }
      v.crossVectors(q, u).normalize(); if (v.dot(pn) > 0) v.negate(); // הגב
      for (let j = 0; j < PS; j++) { const a = j / PS * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a), sq = Math.sign(sa) * Math.pow(Math.abs(sa), 0.8), cq = Math.sign(ca) * Math.pow(Math.abs(ca), 0.8); p.copy(c).addScaledVector(q, sq * hw).addScaledVector(v, cq * ht); put(o * FS + i * PS + j, p, THREE.MathUtils.smoothstep(ca, -0.35, 0.35), 0); }
    }
    cuff.quaternion.setFromUnitVectors(Y, w.copy(u).negate()); cuff.position.copy(h[0]).addScaledVector(u, -0.25);
    geo.attributes.position.needsUpdate = geo.attributes.color.needsUpdate = true; geo.computeVertexNormals();
  }
  g.visible = false;
  return { g, update };
}
