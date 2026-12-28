// נכסים מוכנים (CC0): טבע של Quaternius, רהיטים, מסעדה ורחוב של KayKit. ראו CREDITS.md
// העולם הבסיסי נבנה בקוד ותמיד עובד. כשהקבצים מגיעים הם מחליפים את החלקים שמסומנים userData.old
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';

const LIB = {}, matCache = new Map();
const soft = (m) => { // חומר אחד לכל טקסטורה, זול לציור
  const k = m.map?.uuid + '|' + m.color.getHex() + '|' + m.name; if (matCache.has(k)) return matCache.get(k);
  const leaf = /leaf|leaves|grass|flower|plant|bush/i.test(m.name) || m.alphaTest > 0 || m.transparent;
  const n = new THREE.MeshLambertMaterial({ map: m.map, color: m.color, side: leaf ? THREE.DoubleSide : THREE.FrontSide, alphaTest: leaf ? 0.45 : 0 }); n.name = m.name; n.userData.leaf = leaf;
  if (n.map) n.map.anisotropy = 4;
  if (leaf) n.color.multiply(new THREE.Color(0xc2c79a)); // ירוק ים־תיכוני, פחות ניאון
  // עלים: אור רך כמו מכדור אחד, בלי צד אחורי חשוך
  if (leaf) n.onBeforeCompile = sh => { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace(/gl_FrontFacing \? 1\.0 : ?- ?1\.0/, '1.0')); };
  matCache.set(k, n); return n;
};
export async function loadAssets(names) {
  const L = new GLTFLoader();
  await Promise.all(names.map(async f => { const g = await L.loadAsync(`./assets/${f}.glb`); g.scene.updateMatrixWorld(true); for (const c of g.scene.children) { const parts = []; c.traverse(o => { if (o.isMesh) parts.push({ geo: o.geometry, mat: soft(o.material), mx: o.matrixWorld.clone() }); }); const box = new THREE.Box3(); parts.forEach(p => { p.geo.computeBoundingBox(); box.union(p.geo.boundingBox.clone().applyMatrix4(p.mx)); }); 
    for (const p of parts) if (p.mat.userData.leaf && !p.geo.userData.puff) { // נורמלים כלפי חוץ ולמעלה
      p.geo.userData.puff = 1; const P = p.geo.attributes.position, c0 = p.geo.boundingBox.getCenter(new THREE.Vector3()), v = new THREE.Vector3(), N = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).sub(c0).normalize(); v.y += 0.55; v.normalize().toArray(N, i * 3); } p.geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); }
    LIB[c.name] = { parts, size: box.getSize(new THREE.Vector3()), box }; } }));
}
const wind = { value: 0 }; export const tickAssets = t => { wind.value = t; };
// at: [x, z, סיבוב, קנה מידה, y]. כל סוג הוא InstancedMesh אחד לכל חלק
export function scatter(group, name, at, { cast = true, h = null } = {}) {
  const A = LIB[name]; if (!A || !at.length) return []; const out = [], k = h ? h / A.size.y : 1, M = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const p of A.parts) { const im = new THREE.InstancedMesh(p.geo, p.mat, at.length); at.forEach(([x, z, r = 0, s = 1, y = 0], i) => { M.compose(new THREE.Vector3(x, y, z), q.setFromAxisAngle(up, r), Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3().setScalar(s * k)).multiply(p.mx); im.setMatrixAt(i, M); }); im.computeBoundingSphere(); im.castShadow = cast; im.receiveShadow = true; im.userData.asset = name; group.add(im); out.push(im); }
  return out;
}
export const put = (g, name, x, y, z, ry = 0, s = 1, o = {}) => scatter(g, name, [[x, z, ry, s, y]], o);
const hideOld = (root, tag) => root.traverse(o => { if (o.userData.old === tag) o.visible = false; });

export function dressNature({ yard, beach, cem, boatClear }, LITE) {
  let sd = 7; const R = () => (sd = (sd * 16807) % 2147483647) / 2147483647, n = k => Math.round(k * (LITE ? 0.45 : 1));
  // החצר: עץ הלימון, גבול ירוק מאחורי הגדר, עשב ופרחים לאורך הקירות
  hideOld(yard, 'green'); put(yard, 'CommonTree_2', -4.4, 0, -1.7, 1, 1, { h: 3.6 });
  const T = LITE ? ['CommonTree_3'] : ['CommonTree_1', 'CommonTree_2', 'CommonTree_3'];
  T.forEach((t, j) => { const at = []; for (let i = j; i < 15; i += T.length) at.push([-13 + i * 1.9 + R(), -12.6 - R() * 4, R() * 6, 0.8 + R() * 0.45]); for (let i = j; i < 5; i += T.length) at.push([9.6 + R() * 3, -9 + i * 2.6, R() * 6, 0.75 + R() * 0.4]); scatter(yard, t, at, { h: 5.4, cast: false }); });
  scatter(yard, 'Bush_Large', Array.from({ length: n(16) }, (_, i) => [-12 + i * 25 / n(16) + R(), -11 - R() * 1.2, R() * 6, 0.7 + R() * 0.5]).filter(([x]) => x < 1.6 || x > 4.4), { h: 2.2, cast: false });
  scatter(yard, 'Bush_Common', Array.from({ length: n(9) }, (_, i) => [7.6 + R(), -9 + i * 9 / n(9), R() * 6, 0.8 + R() * 0.5]), { h: 1.7, cast: false });
  scatter(yard, 'Bush_Common_Flowers', [[-6, -9.2, 0, 1], [-5.9, -7.9, 2, 0.8], [6, -9.2, 4, 1], [5.9, -8.2, 1, 0.75], [-5.9, -0.2, 3, 0.8]], { h: 1.0 });
  const edge = []; for (let i = 0; i < n(120); i++) { const s = R() * 3 | 0, r = R(); let x = s === 0 ? -6.25 + R() * 0.9 : s === 1 ? 6.25 - R() * 0.9 : -6 + r * 12, z = s === 2 ? -9.6 + R() * 0.9 : -9.4 + r * 9.8; if ((x < -5 && z < -3 && z > -5) || (z < -8.6 && x > 2 && x < 3.9)) continue; edge.push([x, z, R() * 6, 0.6 + R() * 0.7]); }
  for (let i = 0; i < n(60); i++) { const x = -5.5 + R() * 11, z = -8.8 + R() * 8; if (boatClear(x, z)) edge.push([x, z, R() * 6, 0.35 + R() * 0.45]); }
  scatter(yard, 'Grass_Common_Short', edge.filter((_, i) => i % 3), { h: 0.34, cast: false }); scatter(yard, 'Grass_Wispy_Tall', edge.filter((_, i) => !(i % 3)), { h: 0.42, cast: false });
  scatter(yard, 'Flower_3_Group', [[-5.9, -6.5, 0], [-5.7, -2.2, 2], [5.9, -5.2, 1], [-1.6, -9.3, 4], [1.2, -9.4, 5]], { h: 0.45, cast: false }); scatter(yard, 'Flower_4_Group', [[-3.6, -9.2, 1], [5.8, -2.4, 3], [-5.8, -5.7, 2]], { h: 0.55, cast: false });
  scatter(yard, 'Pebble_Round_1', Array.from({ length: n(22) }, () => [-5.8 + R() * 11.6, -9 + R() * 9, R() * 6, 0.3 + R() * 0.7]), { cast: false });
  scatter(yard, 'Rock_Medium_3', [[-5.6, -8.7, 1], [5.7, -7, 3, 0.7]], { h: 0.45 });
  [[-0.85, 0.82], [0.85, 0.65]].forEach(([x, z], i) => put(yard, i ? 'Flower_4_Group' : 'Bush_Common_Flowers', x, 0.22, z, i * 2, 1, { h: i ? 0.42 : 0.38, cast: false }));
  // בוגנוויליה מטפסת על קיר הבית
  const pink = new Map(); [['Bush_Common', 0xe0559a, 20], ['Bush_Common', 0xffffff, 9]].forEach(([b, col, k], j) => scatter(yard, b, Array.from({ length: k }, (_, i) => { const t = (i + R()) / k; return [-4.4 + t * 2.7, 0.8, R() * 6, 0.7 + R() * 0.6, 0.7 + Math.sin(t * 3) * 0.9 + R() * 1.0 + j * 0.1]; }), { h: 0.4, cast: false }).forEach(m => { const key = m.material.uuid + col; if (!pink.has(key)) { const c = m.material.clone(); const base = m.material.onBeforeCompile; m.material.userData.base ??= base; c.onBeforeCompile = base; c.color.setHex(col); if (!j) c.onBeforeCompile = sh => { m.material.userData.base?.(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', 'vec4 tx = texture2D(map, vMapUv); diffuseColor.a *= tx.a; diffuseColor.rgb *= 0.55 + 0.9 * tx.g;'); }; c.customProgramCacheKey = () => 'pink' + j; pink.set(key, c); } m.material = pink.get(key); }));
  // החוף: סלעים, שיחי חוף ועשב גבוה על הדיונה
  hideOld(beach, 'rock');
  const rk = [[4.6, -9], [5.6, -7.4, 1, 1.2], [4.2, -11.5, 2, 1.6], [6.2, -10.4, 3], [4.8, 8.6, 4, 1.3], [5.8, 10.2, 5], [4.1, 11.6, 1, 1.7], [6.6, 9.4, 2, 0.6]]; ['Rock_Medium_1', 'Rock_Medium_2', 'Rock_Medium_3'].forEach((r, j) => scatter(beach, r, rk.filter((_, i) => i % 3 === j), { h: 1.1 }));
  scatter(beach, 'Pebble_Round_2', Array.from({ length: n(40) }, () => [5 + R() * 5, -14 + R() * 28, R() * 6, 0.3 + R() * 0.8, 0.04]), { cast: false });
  scatter(beach, 'Grass_Wispy_Tall', Array.from({ length: n(70) }, () => [19 + R() * 5, -16 + R() * 32, R() * 6, 0.7 + R() * 0.8]), { h: 0.9, cast: false }); scatter(beach, 'Bush_Large', Array.from({ length: n(14) }, (_, i) => [23 + R() * 4, -18 + i * 36 / n(14), R() * 6, 0.7 + R() * 0.5]), { h: 2.4, cast: false });
  // בית העלמין: עשב, פרחים ועצים שקטים
  scatter(cem, 'Grass_Common_Short', Array.from({ length: n(170) }, () => [-8 + Math.round(R() * 8) * 2 + 1 + (R() - 0.5) * 0.7, -1 - R() * 14, R() * 6, 0.5 + R() * 0.7]).filter(([x, z]) => Math.abs(x) > 0.75 || z < -8), { h: 0.3, cast: false });
  scatter(cem, 'Flower_3_Group', [[-1, -7.4, 0], [1, -5.4, 2, 0.8], [-3, -4.6, 1], [3, -8.2, 3], [5, -5, 4]], { h: 0.4, cast: false }); T.forEach((t, j) => scatter(cem, t, [[-12, -8, 0], [12, -11, 2], [-5, -20, 1, 1.2], [6, -21, 4, 1.1], [-13, -16, 3], [13, -4, 5]].filter((_, i) => i % T.length === j), { h: 6, cast: false }));
  put(cem, 'Bush_Common_Flowers', 0.95, 0, -7.1, 0, 1, { h: 0.7 });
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
