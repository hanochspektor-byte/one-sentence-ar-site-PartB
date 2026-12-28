// עקבות: מה שהשחקן בחר נשאר בעולם. בחצר בלילה ובשחר, ואחר כך ליד המצבה
import * as THREE from 'three';
import { toon } from './people.js';
import { box, canvasTex } from './world.js';

const add = (g, ...m) => { g.add(...m); return g; }, G = () => new THREE.Group();
const card = (w, h, draw, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshLambertMaterial({ map: canvasTex(256, Math.round(256 * h / w), draw), side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.rotation.z = ry; return m; };
const text = (t, col, bg, px) => (x, w, h) => { x.fillStyle = bg; x.fillRect(0, 0, w, h); x.fillStyle = col; x.font = `700 ${px}px 'Amatic SC', Heebo`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(t, w / 2, h / 2); };
const cyl = (a, b, h, mat, pos) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 18), mat); m.position.set(...pos); return m; };

// חפץ קטן לכל בחירה ולכל זיכרון. רוחב של כ־20 ס"מ, עומד על y=0
export const TOKEN = {
  sail: () => { const g = G(), b = toon(0x2f8fc4), k = toon(0x20303c); for (const s of [-1, 1]) { const r = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.012, 8, 18), b); r.position.set(s * 0.045, 0.03, 0); r.rotation.x = -1.2; g.add(r); } const st = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.006, 6, 24, Math.PI), k); st.rotation.x = -Math.PI / 2; st.position.y = 0.012; return add(g, st); }, // משקפת שחייה
  stay: () => add(G(), box(0.2, 0.025, 0.15, toon(0x7fa7c9), [0, 0.013, 0]), box(0.19, 0.025, 0.145, toon(0xe8e2d4), [0, 0.038, 0]), box(0.07, 0.012, 0.03, toon(0xd8d0c0), [0, 0.056, -0.04])), // חולצה מקופלת
  sand: () => add(G(), box(0.26, 0.025, 0.1, toon(0xe9c48c, { roughness: 0.35 }), [0, 0.013, 0])), // קרש משויף
  pocket: () => add(G(), box(0.15, 0.05, 0.08, toon(0x8a6440), [0, 0.025, 0]), box(0.13, 0.006, 0.07, toon(0x222018), [0, 0.053, 0])), // בלוק השיוף
  sold: () => add(G(), Object.assign(card(0.17, 0.17, text('45,000 ✓', '#2a4b8d', '#f6f3ec', 72), 0.2), {}), box(0.03, 0.03, 0.03, toon(0x9a958a), [0.05, 0.02, 0.05])),
  wait: () => add(G(), card(0.17, 0.17, text('45,000 ?', '#2a4b8d', '#f6f3ec', 72), -0.2), box(0.03, 0.03, 0.03, toon(0x9a958a), [-0.05, 0.02, 0.05])),
  listen: () => { const g = G(); for (let i = 0; i < 5; i++) { const s = cyl(0.004, 0.004, 0.2, toon(0x4f7a3a), [(i - 2) * 0.018, 0.02 + (i % 2) * 0.012, 0]); s.rotation.x = Math.PI / 2; s.rotation.z = (i - 2) * 0.12; const f = new THREE.Mesh(new THREE.IcosahedronGeometry(0.026, 1), toon([0xf4d35e, 0xffffff, 0xee6c8a][i % 3])); f.position.set((i - 2) * 0.034, 0.035, -0.1); g.add(s, f); } return g; }, // פרחים
  defend: () => { const g = add(G(), card(0.2, 0.13, (x, w, h) => { x.fillStyle = '#efe6d2'; x.fillRect(0, 0, w, h); x.strokeStyle = '#a89878'; x.lineWidth = 4; x.strokeRect(2, 2, w - 4, h - 4); x.beginPath(); x.moveTo(0, 0); x.lineTo(w / 2, h * 0.55); x.lineTo(w, 0); x.stroke(); }, 0.15)); g.children[0].position.y = 0.012; return g; }, // מעטפה סגורה
  sea: () => { const g = G(); for (let i = 0; i < 7; i++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.03, 10, 6), toon(i % 2 ? 0xf3d9c4 : 0xe0ab92)); s.scale.set(0.5, 0.45, 2.1); const a = (i - 3) * 0.3; s.position.set(Math.sin(a) * 0.045, 0.015, -Math.cos(a) * 0.045); s.rotation.y = -a; g.add(s); } return g; }, // צדף
  film: () => { const g = add(G(), cyl(0.07, 0.045, 0.06, toon(0xc0643f), [0, 0.03, 0])); for (let i = 0; i < 9; i++) { const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.02, 0), toon(0xfff3d6)); p.position.set(Math.cos(i * 2.4) * 0.04 * (i % 3) / 2, 0.066, Math.sin(i * 2.4) * 0.04 * (i % 3) / 2); g.add(p); } return g; }, // פופקורן
  army: () => { const g = G(), m = toon(0xb9c0c6, { metalness: 0.4, roughness: 0.4 }); for (const s of [0, 1]) { const d = cyl(0.03, 0.03, 0.006, m, [s * 0.05 - 0.02, 0.006 + s * 0.006, s * 0.03]); d.scale.z = 1.6; g.add(d); } const c = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.003, 5, 28), m); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.004, -0.04); return add(g, c); }, // דיסקית
  pesach: () => add(G(), cyl(0.032, 0.006, 0.07, toon(0x7a1f35), [0, 0.1, 0]), cyl(0.005, 0.005, 0.06, toon(0xd8dde2), [0, 0.04, 0]), cyl(0.03, 0.032, 0.006, toon(0xd8dde2), [0, 0.004, 0])), // כוס יין
};
// בחצר: כל בחירה משנה פינה אחת. נקרא לפני כל חזרה לחצר
export function yardTraces(W, S, prev) {
  if (prev) W.yard.remove(prev); const g = G(), at = (o, x, y, z, s = 1, r = 0) => { o.position.set(x, y, z); o.scale.setScalar(s); o.rotation.y = r; g.add(o); };
  if (S.yosef === 'sand') at(box(1.25, 0.035, 0.2, toon(0xf0cd96, { roughness: 0.3 }), [0, 0, 0]), -2.7, 0.735, -5.4, 1, 0.3); // הקרש ששייפת, על סוס העבודה של אבא
  if (S.yosef === 'pocket') at(TOKEN.pocket(), -0.42, 0.62, 0.72, 1.3, 0.5);
  if (S.mom === 'stay') { at(TOKEN.stay(), 1.7, 0.445, -0.5, 1.7, -0.6); at(TOKEN.stay(), 1.72, 0.53, -0.5, 1.5, -0.4); }
  if (S.mom === 'sail') { const v = add(G(), box(0.36, 0.42, 0.07, toon(0xf07a2a), [0, 0, 0]), box(0.05, 0.42, 0.08, toon(0xf6efe2), [-0.09, 0, 0]), box(0.05, 0.42, 0.08, toon(0xf6efe2), [0.09, 0, 0])); at(v, 1.82, 0.68, -0.66, 1, -0.6); } // חגורת הצלה על הכיסא
  if (S.nadav === 'sold') { const c = card(0.5, 0.26, text('נמכר', '#ffffff', '#b8372c', 110)); c.rotation.set(0, 0, 0); at(c, 0.4, 0.62, -3.14); g.userData.sign = c; }
  if (S.dana === 'listen') { at(cyl(0.045, 0.04, 0.09, toon(0xe8e2d4), [0, 0, 0]), -0.1, 0.665, 0.74); at(cyl(0.045, 0.04, 0.09, toon(0x4f8f7f), [0, 0, 0]), -0.24, 0.665, 0.76); } // 2 כוסות תה
  if (S.dana === 'defend') at(cyl(0.045, 0.04, 0.09, toon(0xe8e2d4), [0, 0, 0]), -0.1, 0.665, 0.74);
  g.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); W.yard.add(g); return g;
}
