// נכסים מוכנים (CC0): טבע של Quaternius, רהיטים, מסעדה ורחוב של KayKit. ראו CREDITS.md
// העולם הבסיסי נבנה בקוד ותמיד עובד. כשהקבצים מגיעים הם מחליפים את החלקים שמסומנים userData.old
import * as THREE from 'three';
import { trees, bushes, grass, flowers, cypress, stones, palms } from './craft.js';
import { wood, bake } from './wood.js';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const LIB = {}, matCache = new Map();
const soft = (m) => { // חומר אחד לכל טקסטורה, זול לציור
  const k = m.map?.uuid + '|' + m.color.getHex() + '|' + m.name; if (matCache.has(k)) return matCache.get(k);
  const leaf = /leaf|leaves|grass|flower|plant|bush/i.test(m.name) || m.alphaTest > 0 || m.transparent;
  const n = wood(m.color, { map: m.map, board: 0, paint: 0.95 }); n.name = m.name; if (n.map) n.map.anisotropy = 4;
  matCache.set(k, n); return n;
};
export async function loadAssets(names) {
  const L = new GLTFLoader();
  await Promise.all(names.map(async f => { const g = await L.loadAsync(`./assets/${f}.glb`); g.scene.updateMatrixWorld(true); for (const c of g.scene.children) { const parts = []; c.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: soft(o.material), mx: o.matrixWorld.clone() }); }); const box = new THREE.Box3(); parts.forEach(p => { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox.clone().applyMatrix4(p.mx)); }); 
    LIB[c.name] = { parts, size: box.getSize(new THREE.Vector3()), box }; } }));
}
const wind = { value: 0 }; export const tickAssets = t => { wind.value = t; };
// at: [x, z, סיבוב, קנה מידה, y]. כל סוג הוא InstancedMesh אחד לכל חלק
export function scatter(group, name, at, { cast = true, h = null } = {}) {
  const A = LIB[name]; if (!A || !at.length) return []; const out = [], k = h ? h / A.size.y : 1, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const p of A.parts) { const im = new THREE.InstancedMesh(p.geo, p.mat, at.length); at.forEach(([x, z, r = 0, s = 1, y = 0], i) => { M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3().setScalar(s * k)).multiply(p.mx); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); bake(im); im.castShadow = cast; im.receiveShadow = true; im.userData.asset = name; group.add(im); out.push(im); }
  return out;
}
export const put = (g, name, x, y, z, ry = 0, s = 1, o = {}) => scatter(g, name, [[x, z, ry, s, y]], o);
const hideOld = (root, tag) => root.traverse(o => { if (o.userData.old === tag) o.visible = false; });

// הטבע מגולף בקוד (craft.js), ולא נטען מקובץ
export function dressNature({ yard, beach, cem, boatClear }, LITE) {
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, n = k => Math.round(k * (LITE ? 0.6 : 1)), pts = (k, f) => Array.from({ length: n(k) }, f);
  [yard, beach].forEach(g => hideOld(g, 'green')); hideOld(beach, 'rock');
  // החצר: עץ הלימון, שדרה מאחורי הגדר, עשב מסולסל לאורך הקירות
  trees(yard, [[-4.4, -1.7, 1, 0.82]]); { const L = []; for (let i = 0; i < 15; i++) L.push([-13 + i * 1.9 + R(), -12.8 - R() * 4, R() * 6, 1.05 + R() * 0.5]); for (let i = 0; i < 5; i++) L.push([9.8 + R() * 3, -9 + i * 2.6, R() * 6, 1 + R() * 0.45]); trees(yard, L.filter(([x]) => x < 1.4 || x > 4.6), { cast: false }); }
  bushes(yard, pts(15, (_, i) => [-12 + i * 25 / n(15) + R(), -11 - R() * 1.2, R() * 6, 1.6 + R() * 0.9]).filter(([x]) => x < 1.6 || x > 4.4)); bushes(yard, [[-6, -9.2, 0, 0.95], [-5.9, -7.9, 2, 0.75], [6, -9.2, 4, 0.95], [5.9, -8.2, 1, 0.7], [-5.9, -0.2, 3, 0.8]], { cast: true, flowers: 0xd9694a });
  const edge = []; for (let i = 0; i < n(130); i++) { const s = R() * 3 | 0, r = R(); let x = s === 0 ? -6.25 + R() * 0.9 : s === 1 ? 6.25 - R() * 0.9 : -6 + r * 12, z = s === 2 ? -9.6 + R() * 0.9 : -9.4 + r * 9.8; if ((x < -5 && z < -3 && z > -5) || (z < -8.6 && x > 2 && x < 3.9)) continue; edge.push([x, z, R() * 6, 0.7 + R() * 0.7]); }
  for (let i = 0; i < n(46); i++) { const x = -5.5 + R() * 11, z = -8.8 + R() * 8; if (boatClear(x, z)) edge.push([x, z, R() * 6, 0.4 + R() * 0.4]); } grass(yard, edge);
  flowers(yard, [[-5.9, -6.5], [-5.7, -2.2], [5.9, -5.2], [-1.6, -9.3], [1.2, -9.4]], 0xe3b23c); flowers(yard, [[-3.6, -9.2], [5.8, -2.4], [-5.8, -5.7]], 0xe9e0cc);
  stones(yard, pts(22, () => [-5.8 + R() * 11.6, -9 + R() * 9, R() * 6, 0.3 + R() * 0.6, 0.02])); stones(yard, [[-5.6, -8.7, 1, 2.4, 0.1], [5.7, -7, 3, 1.8, 0.1]]);
  bushes(yard, [[-0.85, 0.82, 0, 0.36, 0.22], [0.85, 0.65, 2, 0.36, 0.22]], { flowers: 0xe3b23c });
bushes(yard, Array.from({ length: 22 }, (_, i) => { const t = (i + R() * 0.5) / 22; return [-4.35 + 2.75 * Math.pow(t, 1.5) + (R() - 0.5) * 0.25, 0.84, R() * 6, 0.62 - t * 0.2 + R() * 0.12, -0.05 + 2.35 * Math.sin(Math.min(1, t * 1.25) * 1.45)]; }), { flowers: 0xe86aa2, bloom: 0xc9447e }); // בוגנוויליה: מטפסת מהאדמה ונשפכת מעל הדלת
  // החוף
  stones(beach, [[4.6, -9], [5.6, -7.4, 1, 1.2], [4.2, -11.5, 2, 1.6], [6.2, -10.4, 3], [4.8, 8.6, 4, 1.3], [5.8, 10.2, 5], [4.1, 11.6, 1, 1.7], [6.6, 9.4, 2, 0.6]].map(([x, z, r = 0, s = 1]) => [x, z, r, s * 4.6, 0.25 * s]), 0x9a8b78); stones(beach, pts(40, () => [5 + R() * 5, -14 + R() * 28, R() * 6, 0.3 + R() * 0.6, 0.06]), 0xcdb894);
  grass(beach, pts(80, () => [19 + R() * 5, -16 + R() * 32, R() * 6, 1.4 + R() * 1.4])); bushes(beach, pts(14, (_, i) => [23 + R() * 4, -18 + i * 36 / n(14), R() * 6, 1.8 + R() * 0.8]));
  // בית העלמין
  grass(cem, pts(170, () => [-8 + Math.round(R() * 8) * 2 + 1 + (R() - 0.5) * 0.7, -1 - R() * 14, R() * 6, 0.6 + R() * 0.6]).filter(([x, z]) => Math.abs(x) > 0.75 || z < -8)); flowers(cem, [[-1, -7.4], [1, -5.4], [-3, -4.6], [3, -8.2], [5, -5]], 0xd9694a);
  trees(cem, [[-12, -8, 0], [12, -11, 2], [-5, -20, 1, 1.2], [6, -21, 4, 1.1], [-13, -16, 3], [13, -4, 5]].map(([x, z, r, s = 1]) => [x, z, r, s * 1.35]), { cast: false }); cypress(cem, Array.from({ length: 16 }, (_, i) => [i % 2 ? 8 : -8, -2 - (i >> 1) * 2.2, i, 0.9 + R() * 0.25])); bushes(cem, [[1.0, -7.3, 0, 0.6]], { flowers: 0xe9e0cc });
  palms(yard, [[-9.5, -7, 1], [9, -4, 2, 1.05], [-10, 2.5, 3], [8.5, -12, 4, 0.95], [-3, -14, 5, 1.1]]); palms(beach, [[19, 6, 1], [20.5, -10, 3, 1.1]]);
}
export function dressStreet({ yard, beach }) {
  put(yard, 'car_hatchback', 5.6, 0.02, -12.6, 1.45, 4.3); put(yard, 'car_stationwagon', -10.2, 0.02, -9.3, 0.1, 4.4); put(yard, 'streetlight', 1.4, 0, -11.2, 0, 4.4); put(yard, 'bench', -9.2, 0, 0.2, Math.PI / 2, 4.2);
  put(beach, 'bench', 11.6, 0.04, 8.2, -Math.PI / 2, 4.2); put(beach, 'car_sedan', 22, 0.05, 5, 0.2, 4.4);
}
export function dressHome({ living, shop }) {
  hideOld(living, 'lamp');
  put(living, 'lamp_standing', -2.3, 0, 1.2, 0, 0.72); put(living, 'rug_oval_A', 0, 0.005, -0.6, 0, 1.15, { cast: false });
  put(living, 'shelf_B_large_decorated', -1.35, 1.75, -2.78, 0, 0.62); put(living, 'cabinet_medium_decorated', 2.35, 0, -2.45, 0, 0.62); put(living, 'armchair_pillows', 1.95, 0, 0.75, -2.0, 0.62); put(living, 'cactus_medium_A', -2.45, 0, -2.45, 1, 0.75);
  put(living, 'pictureframe_medium', -2.0, 1.55, -2.88, 0, 0.6); put(living, 'pictureframe_small_B', -2.89, 1.65, 1.0, Math.PI / 2, 0.6);
  put(shop, 'chair_stool_wood', -1.8, 0, -0.6, 0.4, 0.8); put(shop, 'cabinet_small', -3.0, 0, -2.4, 0, 0.85); put(shop, 'lamp_table', -3.0, 0.85, -2.4, 0, 0.45);
}
export function dressTable({ beach, shop }) {
  hideOld(beach, 'table'); const D = 0.2;
  [[12.5, -1], [14.5, -3.2], [16.5, -1.2]].forEach(([x, z], i) => { put(beach, 'table_round_A', x, D, z, 0, [0.36, 0.765, 0.36]); if (i) { put(beach, 'chair_A', x - 0.75, D, z, Math.PI / 2, 0.8); put(beach, 'chair_A', x + 0.75, D, z, -Math.PI / 2, 0.8); put(beach, 'food_dinner', x, D + 0.765, z, i, 0.34); } });
  put(beach, 'crate_tomatoes', 17.2, D, -4.3, 0.2, 0.4); put(beach, 'crate_carrots', 16.3, D, -4.4, -0.1, 0.4); put(beach, 'crate', 16.8, D + 0.36, -4.4, 0.4, 0.36);
  ['jar_A_medium', 'jar_B_small', 'jar_C_small'].forEach((j, i) => put(shop, j, -1.2 + i * 0.24, 1.475, -2.72, i, 0.4));
}
