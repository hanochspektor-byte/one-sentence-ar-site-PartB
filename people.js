// הדמויות: פסלי עץ מגולפים, כאילו אבא גילף כל אחד מהם מגוש אחד.
// הצורה נוצרת ב־tools/sculpt (פייתון) ונשמרת ב־assets/people.glb. כאן: טעינה, תנוחות, הבעות, מבט ותנועה.
import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { wood, woodCfg } from './wood.js';

// חומר אחיד לכל העולם: עץ צבוע (wood.js)
export const toon = (color, extra = {}) => { const { flatShading, ...e } = extra; return wood(color, e); };
export function outline(mesh) { return mesh; } // נשאר לתאימות: אין יותר קווי מתאר

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), clamp = THREE.MathUtils.clamp;
// h: גובה. stand: מה הידיים עושות כשלא קורה כלום. mood: הפנים כשלא מדברים. st: כפיפות. weight: על איזו רגל נשענים
const WHO = {
  avner: { h: 0.95, stand: 'pocket', mood: 'warm', weight: 1 },
  mom: { h: 0.87, stand: 'clasp', mood: 'tender', st: 0.05, weight: -1 },
  yosef: { h: 0.9, stand: 'back', mood: 'gruff', st: 0.16, weight: 1 },
  nadav: { h: 0.97, stand: 'hip', mood: 'warm', weight: -1 },
  dana: { h: 0.9, stand: 'arm', mood: 'soft', weight: 1 },
  danaPast: { h: 0.9, stand: 'arm', mood: 'warm', weight: 1 },
  meir: { h: 0.93, stand: 'clasp', mood: 'calm', st: 0.05, weight: 1 },
  momYoung: { h: 0.88, stand: 'clasp', mood: 'warm', weight: 1 },
  driver: { h: 0.95, stand: 'hip', mood: 'calm', weight: 1 },
};
// הבעה: smile = זוויות הפה, up = גבות למעלה, inner = הקצה הפנימי של הגבה (עצב), lid = עפעף יורד, jaw = פה פתוח, down = ראש מורכן
const MOOD = {
  calm: { smile: 0.12 }, warm: { smile: 0.95, up: 0.2, lid: 0.12, inner: 0.12 }, tender: { smile: 0.3, inner: 0.5, lid: 0.16, tilt: 0.07 }, soft: { smile: 0.35, inner: 0.25, lid: 0.05, tilt: -0.06 }, gruff: { smile: 0.05, up: -0.25, inner: -0.2, lid: 0.14 },
  joy: { smile: 1.25, up: 0.5, lid: 0.24, jaw: 0.12 }, sad: { smile: -0.55, inner: 1, up: 0.1, lid: 0.3, down: 0.17 }, worry: { smile: -0.35, inner: 0.95, up: 0.4 }, firm: { smile: -0.15, up: -0.4, inner: -0.45, lid: 0.08 },
  ask: { smile: 0.15, up: 0.75, inner: 0.25, tilt: 0.06 }, surprise: { smile: 0, up: 1.2, lid: -0.18, jaw: 0.3 }, proud: { smile: 0.85, up: 0.3, lid: 0.16, inner: 0.35 }, asleep: { smile: 0.25, lid: 1, down: 0.2 },
};
// תנוחות ידיים, במרחב הגוף. s = ‎1 לשמאל, ‎-1 לימין. מחזיר [מקום שורש היד, כיוון האצבעות, כיוון כף היד, כיוון המרפק]
const side = (s, x, y, z) => [s * x, y, z];
const HAND = {
  relax: (s, t) => [side(s, 0.285, 0.865, 0.045), side(s, 0.03, -1, 0.16), side(s, -1, 0, -0.15), side(s, 0.35, 0, -1)],
  pocket: s => [side(s, 0.135, 1.0, 0.118), side(s, -0.42, -1, 0.1), side(s, 0.1, 0, -1), side(s, 1, 0, -0.45)],
  clasp: s => s > 0 ? [[0.075, 1.0, 0.2], [-0.9, -0.42, 0.12], [-0.1, 0.1, -1], [1, -0.2, -0.3]] : [[-0.07, 0.985, 0.225], [0.9, -0.4, 0.1], [0.1, 0.1, -1], [-1, -0.2, -0.3]],
  back: s => [side(s, 0.085, 0.95, -0.2), side(s, -0.75, -0.6, -0.05), [0, 0.1, -1], side(s, 1, 0, -0.5)],
  hip: (s, t, w) => s === -w ? [side(s, 0.225, 1.03, 0.045), side(s, -0.55, -0.5, 0.65), side(s, -0.75, -0.1, -0.6), side(s, 1, 0, -0.5)] : HAND.relax(s, t),
  arm: s => s < 0 ? [[0.115, 1.155, 0.185], [0.93, 0.18, -0.12], [-0.05, 0, -1], [-0.7, -0.6, 0.1]] : [[0.235, 0.9, 0.115], [-0.1, -1, 0.25], [-1, 0, -0.2], [0.6, 0, -1]],
  sit: s => [side(s, 0.125, 0.995, 0.25), side(s, -0.12, -0.25, 1), [0, -1, -0.2], side(s, 1, 0, -0.35)],
  wave: (s, t) => s < 0 ? [[-0.37 + Math.sin(t * 6) * 0.05, 1.6, 0.17], [Math.sin(t * 6) * 0.45, 1, 0.05], [0, 0, 1], [-0.7, -1, 0]] : HAND.relax(s, t),
  work: (s, t) => [[s * 0.13, 1.06 + Math.sin(t * 5) * 0.012, 0.31 + Math.sin(t * 5 + (s > 0 ? 0 : 0.5)) * 0.06], side(s, -0.3, -0.45, 1), [0, -1, -0.45], side(s, 1, -0.1, -0.4)],
  give: s => [side(s, 0.17, 1.14, 0.4), side(s, -0.1, 0.12, 1), [0, 1, -0.1], side(s, 0.6, -1, -0.3)],
  push: s => [side(s, 0.17, 0.94, 0.5), side(s, 0, 0.7, 0.75), [0, -0.5, 1], side(s, 1, -0.6, -0.2)],
  hold: s => [side(s, 0.13, 1.03, 0.3), side(s, -0.45, 0, 1), side(s, -0.2, 1, 0), side(s, 0.8, -0.7, -0.4)],
  tell: (s, t) => { const k = Math.sin(t * 2.1 + s); return [side(s, 0.2 + 0.03 * k, 1.13 + 0.035 * Math.sin(t * 3.3), 0.29 + 0.02 * k), side(s, 0.02 + 0.2 * k, 0.35 + 0.1 * k, 1), side(s, -0.75, 0.75, 0), side(s, 0.8, -0.8, -0.4)]; },
};

export const fill = { value: new THREE.Vector4(0.5, 0.4, 0.32, 0.05) }; // rgb = שפת אור סביב הדמות, w = אור עדין על הפנים
const LIB = {}; let skinM = null, eyeM = null;
export async function loadPeople(url = './assets/people.glb') {
  const g = await new GLTFLoader().loadAsync(url); eyeM = woodCfg.lite ? new THREE.MeshLambertMaterial({ vertexColors: true }) : new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.16, envMapIntensity: 1.4 }); eyeM.userData.raw = 1; eyeM.onBeforeCompile = sh => { sh.uniforms.uFill = fill; sh.fragmentShader = 'uniform vec4 uFill;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=diffuseColor.rgb*(.04+uFill.w*1.5);'); };
  skinM = wood(0xffffff, { board: 0, paint: 0.9, gouge: 0.35, roughness: 0.66, vertexColors: true, fill }); const c = new THREE.Color();
  for (const o of [...g.scene.children]) { LIB[o.name] = o; o.removeFromParent(); o.traverse(m => { if (!m.isMesh) return;
    // הגוון שקוף בקובץ = זרע הסיב (4 סיביות) וכמה הצבע חלק (4 סיביות)
    const G = m.geometry, P = G.attributes.position, C = G.attributes.color, n = P.count, a = new Float32Array(n * 3), h = new Float32Array(n * 4), q = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const A = Math.round(C.getW(i) * 255), sd = (A >> 4) / 16 + 0.03; a[i * 3] = P.getY(i) * 1.7; a[i * 3 + 1] = P.getX(i) * 1.7 + sd * 3; a[i * 3 + 2] = P.getZ(i) * 1.7 + sd; h[i * 4] = 2000; h[i * 4 + 1] = (A & 15) / 15; h[i * 4 + 2] = 99; h[i * 4 + 3] = sd; c.setRGB(C.getX(i), C.getY(i), C.getZ(i), THREE.SRGBColorSpace).toArray(q, i * 3); }
    G.setAttribute('aG', new THREE.BufferAttribute(a, 3)); G.setAttribute('aH', new THREE.BufferAttribute(h, 4)); G.setAttribute('color', new THREE.BufferAttribute(q, 3)); m.material = /eyes/.test(m.name) ? eyeM : skinM; m.castShadow = m.receiveShadow = !/eyes/.test(m.name); if (m.isSkinnedMesh) m.boundingSphere = new THREE.Sphere(V(0, 0.95, 0.1), 1.25); }); }
}
// חפץ מפוסל (חולצה, חגורת הצלה), בצבע שרוצים
export function makeProp(k, color = 0xffffff) { const m = LIB['prop_' + k].clone(); m.material = wood(color, { board: 0, paint: 0.92, gouge: 0.35, vertexColors: true }); return m; }

export function makePerson(k) {
  const W = WHO[k], root = new THREE.Group(), body = new THREE.Group(), fig = LIB[k]; root.add(body); body.scale.setScalar(W.h); body.add(fig);
  const B = {}, R = {}; fig.traverse(o => { if (o.isBone) { const n = o.name.replace(/_\d+$/, ''); B[n] = o; R[n] = o.position.clone(); } }); B.head.scale.setScalar(1.1);
  // אורכים וכיוונים של הגפיים בתנוחת הפיסול
  const limb = (a, b, c, p) => ({ a: B[a], b: B[b], c: B[c], at: R[a], l1: R[b].length(), l2: R[c].length(), u0: R[b].clone().normalize(), f0: R[c].clone().normalize(), parent: B[p] });
  const arms = [1, -1].map(s => { const n = s > 0 ? 'L' : 'R', L = limb('uarm' + n, 'farm' + n, 'hand' + n, 'chest'), h = HAND.relax(s, 0); L.s = s; L.T = V(...h[0]); L.F = V(...h[1]); L.N = V(...h[2]); L.P = V(...h[3]); const z = V(0, 0, 1).addScaledVector(L.f0, -L.f0.z).normalize(); L.H0 = basis(L.f0, V().crossVectors(z, L.f0).multiplyScalar(s).negate()).invert(); return L; });
  const legs = [1, -1].map(s => { const n = s > 0 ? 'L' : 'R', L = limb('thigh' + n, 'shin' + n, 'foot' + n, 'hips'); L.s = s; L.T = V(s * 0.1, 0.085, 0); return L; });
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.34, 20), new THREE.MeshBasicMaterial({ map: blobT(), transparent: true, opacity: 0.6, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.012; root.add(sh);
  root.userData = { blob: sh, body, head: B.head, B, R, W, arms, legs, face: { ...FACE0 }, mood: null, tilt: 0, blink: 1 + Math.random() * 3, walk: 0, talk: 0, wave: 0, phase: Math.random() * 6, step: 0, side: W.weight, gaze: V(), sac: 0, sx: 0, sy: 0, g: 0 };
  return root;
}
const FACE0 = { smile: 0, up: 0, inner: 0, lid: 0, jaw: 0, down: 0, tilt: 0 };
let _blob = null; function blobT() { if (_blob) return _blob; const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(20,10,4,.85)'); g.addColorStop(0.5, 'rgba(20,10,4,.4)'); g.addColorStop(1, 'rgba(20,10,4,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return (_blob = new THREE.CanvasTexture(c)); }

// ---------- גפה בשתי עצמות: מביאים את היד או הרגל למקום, והמרפק או הברך פונים לכיוון pole ----------
const m1 = new THREE.Matrix4(), m2 = new THREE.Matrix4(), t1 = V(), t2 = V(), t3 = V(), d1 = V(), d2 = V(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), q3 = new THREE.Quaternion();
function basis(f, n) { const F = f.clone().normalize(), N = n.clone().addScaledVector(F, -n.dot(F)).normalize(), S = V().crossVectors(F, N); return new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(S, F, N)); }
function solve(L, inv, target, pole) {
  t1.copy(target).applyMatrix4(inv).sub(L.at); const d = clamp(t1.length(), Math.abs(L.l1 - L.l2) + 0.02, (L.l1 + L.l2) * 0.998); t1.normalize(); t2.copy(pole).transformDirection(inv); t2.addScaledVector(t1, -t2.dot(t1)).normalize();
  const x = (d * d + L.l1 * L.l1 - L.l2 * L.l2) / (2 * d), y = Math.sqrt(Math.max(0, L.l1 * L.l1 - x * x)); d1.copy(t1).multiplyScalar(x).addScaledVector(t2, y); d2.copy(t1).multiplyScalar(d).sub(d1).normalize(); d1.normalize();
  L.a.quaternion.setFromUnitVectors(L.u0, d1); L.b.quaternion.setFromUnitVectors(L.f0, d2.applyQuaternion(q1.copy(L.a.quaternion).invert()));
}

const E3 = new THREE.Euler();
export function animatePerson(p, t, dt, lookAt) {
  const u = p.userData, B = u.B, R = u.R, W = u.W, k = r => 1 - Math.exp(-dt * r), ph = u.phase; if (!B) return;  u.blob.visible = !u.sit;
  const F = u.face, M = MOOD[u.mood || W.mood], f1 = k(5); for (const n in FACE0) F[n] += ((M[n] || 0) - F[n]) * f1;
  // הליכה לפי המרחק שעברנו באמת, כדי שהרגליים לא יחליקו
  const A = 0.23; if (u.walk) { const ds = u.last ? Math.min(0.12, Math.hypot(p.position.x - u.last.x, p.position.z - u.last.z)) / W.h : 0; u.step += ds > 1e-4 ? Math.PI * ds / (2 * A) : dt * 4; } (u.last ??= V()).copy(p.position); u.w = (u.w || 0) + ((u.walk ? 1 : 0) - (u.w || 0)) * k(9); const w = u.w, idle = (1 - w) * (u.sit ? 0 : 1);
  // עמידה: המשקל על רגל אחת, ולפעמים עובר לשנייה
  const sw = Math.sin(t * 0.23 + ph), wt = u.side * (0.75 + 0.35 * sw) * idle, br = Math.sin(t * 1.55 + ph), st = W.st || 0, talk = (u.tk = (u.tk || 0) + ((u.talk ? 1 : 0) - (u.tk || 0)) * k(6));
  B.hips.position.set(R.hips.x + wt * 0.034, R.hips.y - 0.012 * idle - w * (0.022 - 0.016 * Math.cos(u.step * 2)) , R.hips.z + (u.sit ? 0 : 0.004 * Math.sin(t * 0.7 + ph)));
  B.hips.rotation.set(w * 0.04, w * 0.1 * Math.cos(u.step), wt * -0.06 + w * 0.03 * Math.sin(u.step)); B.spine.rotation.set(st + 0.01 * br + (u.work ? 0.12 : 0) * idle + (u.ps = (u.ps || 0) + ((u.push ? 0.34 : 0) - (u.ps || 0)) * k(4)), -w * 0.08 * Math.cos(u.step), wt * 0.075); B.chest.rotation.set(st * 0.6 - 0.018 * br + (u.reach ? 0.06 : 0), -w * 0.09 * Math.cos(u.step) + 0.03 * Math.sin(t * 0.4 + ph) * idle, wt * 0.02 + 0.012 * talk * Math.sin(t * 2.3)); B.chest.scale.setScalar(1 + 0.006 * br);
  B.hips.updateMatrix(); B.spine.updateMatrix(); B.chest.updateMatrix(); m1.copy(B.hips.matrix); m2.multiplyMatrices(m1, B.spine.matrix).multiply(B.chest.matrix); const hq = q3.copy(B.hips.quaternion).invert().clone(), cq = B.hips.quaternion.clone().multiply(B.spine.quaternion).multiply(B.chest.quaternion); m1.invert(); m2.invert();
  for (const L of u.legs) { // רגליים: כף הרגל נשארת על הרצפה
    const s = L.s, c = u.step + (s > 0 ? 0 : Math.PI), lift = Math.max(0, Math.sin(c)); if (u.sit) t3.set(s * 0.105, R.hips.y - 0.4, 0.43); else t3.set(s * (0.105 - 0.02 * w) , 0.085 + w * lift * 0.075 + (1 - w) * 0, -Math.cos(c) * A * w + (1 - w) * (s === u.side ? -0.015 : 0.045));
    L.T.lerp(t3, u.walk ? 1 : k(8)); solve(L, m1, L.T, t3.set(s * 0.18, u.sit ? 0.6 : 0, 1)); const splay = s * (s === u.side ? 0.12 : 0.26) * (1 - w); L.c.quaternion.copy(q1.copy(hq).multiply(q2.setFromEuler(E3.set(w * (lift * 0.35 - Math.max(0, Math.cos(c + 0.6)) * 0.25), splay, 0)))); q1.copy(L.a.quaternion).multiply(L.b.quaternion).invert(); L.c.quaternion.premultiply(q1); }
  // ידיים
  u.g += ((u.talk && Math.sin(t * 0.8 + ph) > -0.35 ? 1 : 0) - u.g) * k(3); const ka = k(u.wave || u.work ? 9 : 4.5);
  for (const L of u.arms) { const s = L.s; let h;
    if (u.wave && s < 0) h = HAND.wave(s, t); else if (u.push) h = HAND.push(s); else if (u.reach === 3) h = HAND.hold(s); else if (u.reach && s === (u.reach === 2 ? 1 : -1)) h = HAND.give(s); else if (u.sit) h = HAND.sit(s); else if (u.work) h = HAND.work(s, t); else if (u.walk || u.wave) { h = HAND.relax(s, t); h[0][2] += Math.cos(u.step + (s > 0 ? 0 : Math.PI)) * 0.17 * w; h[0][1] += Math.abs(Math.cos(u.step)) * 0.02 * w; } else if (u.g > 0.5 && s === -u.side) h = HAND.tell(s, t); else h = HAND[u.reach || (u.g > 0.5 && W.stand !== 'hip' && W.stand !== 'pocket') ? 'relax' : W.stand](s, t, u.side);
    L.T.lerp(t3.set(...h[0]), ka); L.F.lerp(t3.set(...h[1]).normalize(), ka); L.N.lerp(t3.set(...h[2]).normalize(), ka); L.P.lerp(t3.set(...h[3]).normalize(), ka); solve(L, m2, t3.copy(L.T).setY(L.T.y + 0.004 * br), L.P);
    // כיוון כף היד. חלק מהסיבוב עובר לאמה, כמו אצל אדם
    q1.copy(cq).multiply(L.a.quaternion).multiply(L.b.quaternion).invert(); const q = q1.multiply(basis(L.F, L.N)).multiply(q2.copy(L.H0)), a = L.f0, dt_ = q.x * a.x + q.y * a.y + q.z * a.z, sg = q.w < 0 ? -1 : 1; q2.set(a.x * dt_ * sg, a.y * dt_ * sg, a.z * dt_ * sg, q.w * sg).normalize(); q3.identity().slerp(q2, 0.55); L.b.quaternion.multiply(q3); L.c.quaternion.copy(q3.invert()).multiply(q); }
  // מבט: העיניים קודם, הראש אחריהן
  let yaw = 0, pit = 0; if (lookAt) { t3.copy(lookAt); p.worldToLocal(t3); yaw = Math.atan2(t3.x, t3.z); pit = Math.atan2(t3.y - 1.72 * W.h, Math.hypot(t3.x, t3.z)); if (Math.abs(yaw) > 1.5) yaw = pit = 0; }
  if (u.work) { yaw *= 0.15; pit = -0.5; } const hy = clamp(yaw, -0.85, 0.85), hp = clamp(pit, -0.45, 0.4); u.gaze.x += (hy - u.gaze.x) * k(3.2); u.gaze.y += (hp - u.gaze.y) * k(3.2);
  const nod = talk * (0.03 * Math.sin(t * 2.7) + 0.018 * Math.sin(t * 4.3 + 1)), hx = -u.gaze.y * 0.8 + F.down + nod - st * 1.45 - (u.ps || 0) * 0.8 - (u.work ? 0.1 : 0), hz = F.tilt + u.tilt + wt * -0.02 + 0.02 * Math.sin(t * 0.5 + ph);
  B.neck.rotation.set(hx * 0.35, u.gaze.x * 0.35, hz * 0.35); B.head.rotation.set(hx * 0.65, u.gaze.x * 0.62, hz * 0.65);
  u.sac -= dt; if (u.sac < 0) { u.sac = 0.5 + Math.random() * 2.2; u.sx = (Math.random() - 0.5) * 0.09; u.sy = (Math.random() - 0.5) * 0.05; if (Math.random() < 0.16 && !u.talk) { u.sx *= 5; u.sy = -0.12; u.sac *= 0.5; } }
  const ey = clamp(yaw - u.gaze.x + u.sx, -0.42, 0.42), ex = clamp(-(pit - u.gaze.y) + F.down * 0.5 - u.sy, -0.25, 0.32); for (const e of [B.eyeL, B.eyeR]) { e.rotation.y += (ey - e.rotation.y) * k(22); e.rotation.x += (ex - e.rotation.x) * k(22); }
  u.blink -= dt; if (u.blink < -0.16) u.blink = 1.8 + Math.random() * 3.8; const bl = u.blink < 0 ? Math.sin(Math.min(1, -u.blink / 0.16) * Math.PI) : 0, lid = Math.max(bl, clamp(F.lid * 0.75 + 0.02 + F.lid * F.lid * 0.32, -0.22, 1)) * 0.86 + B.eyeL.rotation.x * 0.55 * (1 - bl); B.lidL.rotation.x = B.lidR.rotation.x = lid;
  // גבות, פה ולסת
  for (const [n, s] of [['L', 1], ['R', -1]]) { const b = B['brow' + n], r = R['brow' + n], c = B['corner' + n], rc = R['corner' + n]; b.position.set(r.x - s * 0.002 * Math.max(0, -F.up), r.y + 0.0092 * F.up + 0.003 * Math.max(0, F.inner) - bl * 0.0012 + talk * 0.0014 * Math.sin(t * 1.9), r.z); b.rotation.z = -s * F.inner * 0.42; c.position.set(rc.x + s * 0.0055 * F.smile, rc.y + 0.0098 * F.smile, rc.z - 0.002 * Math.abs(F.smile)); }
  const o = u.talk ? Math.max(0, 0.45 + 0.4 * Math.sin(t * 13 + 2 * Math.sin(t * 5.3)) + 0.25 * Math.sin(t * 21)) : 0; u.o = (u.o || 0) + (o - (u.o || 0)) * k(26); const open = u.o + F.jaw; B.jaw.position.set(R.jaw.x, R.jaw.y - 0.0125 * open, R.jaw.z - 0.002 * open); B.uplip.position.set(R.uplip.x, R.uplip.y + 0.0018 * open + 0.001 * F.smile, R.uplip.z);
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
