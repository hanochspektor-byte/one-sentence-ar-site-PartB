// פאזל הזיכרון: תמונה של הזיכרון מצוירת על פאזל עץ, והחלקים מרחפים בעומקים שונים.
// מסובבים או מטים את המכשיר, ורק מזווית אחת כל החלקים מתחברים לתמונה שלמה.
import * as THREE from 'three';

const NX = 5, NY = 3;
export function makeJigsaw(tex, W = 0.96, H = 0.6) {
  const g = new THREE.Group(), V = []; let s = 7; const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let j = 0; j <= NY; j++) for (let i = 0; i <= NX; i++) V.push([(i / NX - 0.5) * W + (i && i < NX ? (R() - 0.5) * W / NX * 0.55 : 0), (j / NY - 0.5) * H + (j && j < NY ? (R() - 0.5) * H / NY * 0.55 : 0)]);
  const face = new THREE.MeshBasicMaterial({ map: tex }), edge = new THREE.MeshStandardMaterial({ color: 0xd2a468, roughness: 0.7, emissive: 0x3a2412 }), parts = [];
  for (let j = 0; j < NY; j++) for (let i = 0; i < NX; i++) {
    const a = V[j * (NX + 1) + i], b = V[j * (NX + 1) + i + 1], c = V[(j + 1) * (NX + 1) + i + 1], d = V[(j + 1) * (NX + 1) + i], q = [a, b, c, d], cx = (a[0] + b[0] + c[0] + d[0]) / 4, cy = (a[1] + b[1] + c[1] + d[1]) / 4, sh = new THREE.Shape(); q.forEach((p, k) => sh[k ? 'lineTo' : 'moveTo'](p[0] - cx, p[1] - cy)); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.014, bevelEnabled: false }), P = geo.attributes.position, U = geo.attributes.uv; for (let k = 0; k < P.count; k++) U.setXY(k, (P.getX(k) + cx) / W + 0.5, (P.getY(k) + cy) / H + 0.5);
    const m = new THREE.Mesh(geo, [face, edge]), z = (parts.length % 2 ? 1 : -1) * (0.45 + 0.55 * R()); m.userData = { cx, cy, z, r: (R() - 0.5) * 2 }; m.castShadow = m.receiveShadow = false; g.add(m); parts.push(m);
  }
  // x, y: כמה רחוקים מהזווית הנכונה. 0,0 = התמונה שלמה
  const set = (x, y, t = 0) => { let l = Math.hypot(x, y); if (l > 0.75) { x *= 0.75 / l; y *= 0.75 / l; l = 0.75; } for (const m of parts) { const u = m.userData, f = 1 - 0.32 * u.z * Math.min(1, l * 2.2); m.position.set(u.cx * f + x * u.z * 0.55, u.cy * f + y * u.z * 0.55 + Math.sin(t * 1.3 + u.r * 5) * 0.006 * Math.min(1, l * 6), u.z * 0.2 * Math.min(1, l * 2.2)); m.rotation.set(y * u.z * 0.9, x * u.z * 1.1, u.r * l * 0.8); m.scale.setScalar(1 - 0.012 * Math.min(1, l * 8)); } };
  parts[0].onBeforeRender = r => r.clearDepth(); parts.forEach((m, i) => (m.renderOrder = i ? 31 : 30)); set(1, 0); return { g, set, face, edge, dispose() { parts.forEach(m => m.geometry.dispose()); face.dispose(); edge.dispose(); } };
}
