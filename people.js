// דמויות בסגנון קריקטורה חמה: ראש גדול, עיניים, לחיים, קו מתאר חום רך. בנויות מצורות פשוטות.
import * as THREE from 'three';

// מפת גוונים של 3 מדרגות לחומר toon
const grad = (() => { const t = new THREE.DataTexture(new Uint8Array([90, 170, 255]), 3, 1, THREE.RedFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.needsUpdate = true; return t; })();
export const toon = (color, extra = {}) => new THREE.MeshToonMaterial({ color, gradientMap: grad, ...extra });
const INK = new THREE.MeshBasicMaterial({ color: 0x3b2a22, side: THREE.BackSide });
export function outline(mesh, k = 1.06) { const o = new THREE.Mesh(mesh.geometry, INK); o.scale.setScalar(k); mesh.add(o); return mesh; }
const M = (geo, mat, pos, rot, ol = 1.06) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (ol) outline(m, ol); return m; };
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 12);
const sph = (r) => new THREE.SphereGeometry(r, 20, 14);

const SKIN = 0xe9b48f, BLACK = new THREE.MeshBasicMaterial({ color: 0x1d1512 }), WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff }), CHEEK = new THREE.MeshBasicMaterial({ color: 0xf08a7a, transparent: true, opacity: 0.55 });

const LOOK = {
  mom: { h: 1.0, skin: SKIN, shirt: 0xb79ad6, pants: 0xb79ad6, skirt: 0x9d7fc4, hair: 0xb8b2aa, bun: true },
  yosef: { h: 0.98, skin: 0xdba27c, shirt: 0xb5a074, pants: 0x5b5148, apron: 0x7a4f2e, hair: 0xe9e4dc, bald: true, cap: 0x4c5a6b, mustache: true, stoop: 0.1 },
  nadav: { h: 1.1, skin: 0xd9a07a, shirt: 0xf3f0ea, pants: 0x3b4a63, apron: 0x2d2d2d, hair: 0x2b1f18, curly: true, towel: true },
  dana: { h: 1.03, skin: 0xf0c3a1, shirt: 0x4f8a8b, pants: 0x2f3f57, hair: 0x6a3f24, pony: true },
  // אבא (אבנר): מופיע רק בזיכרונות
  avner: { h: 1.1, skin: 0xe0a47e, shirt: 0x7d9bb0, pants: 0x5a4a3a, apron: 0x8a6a4a, hair: 0x5b4a3c, mustache: true },
  momYoung: { h: 1.0, skin: SKIN, shirt: 0xd98a7a, pants: 0xd98a7a, skirt: 0xc77a6a, hair: 0x4a2f22, bun: true },
  danaPast: { h: 1.03, skin: 0xf0c3a1, shirt: 0xd6a84f, pants: 0x2f3f57, hair: 0x6a3f24, pony: true },
  driver: { h: 1.05, skin: 0xc68e66, shirt: 0xd9813b, pants: 0x3d3d3d, hair: 0x1f1a17, cap: 0xd9813b },
};

export function makePerson(k) {
  const L = LOOK[k];
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(L.h);
  const shirt = toon(L.shirt), pants = toon(L.pants), skin = toon(L.skin), hair = toon(L.hair);
  // רגליים על צירים (להליכה)
  const legs = [0.085, -0.085].map(x => { const hip = new THREE.Group(); hip.position.set(x, 0.62, 0); hip.add(M(cap(0.07, 0.42), pants, [0, -0.3, 0])); hip.add(M(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), toon(0x3a2c25), [0, -0.6, 0.03], [0, 0, 0], 1.04)); body.add(hip); return hip; });
  if (L.skirt) body.add(M(new THREE.CylinderGeometry(0.17, 0.3, 0.6, 18, 1, true), toon(L.skirt, { side: THREE.DoubleSide }), [0, 0.5, 0]));
  const torso = M(cap(0.19, 0.28), shirt, [0, 0.93, 0]); torso.scale.set(1, 1, 0.78); body.add(torso);
  if (L.apron) body.add(M(new THREE.BoxGeometry(0.3, 0.5, 0.02), toon(L.apron), [0, 0.8, 0.15]));
  if (L.towel) body.add(M(new THREE.BoxGeometry(0.1, 0.03, 0.34), toon(0xd94f3d), [-0.15, 1.17, 0]));
  // ידיים על צירים
  const arms = [0.25, -0.25].map((x, i) => { const sh = new THREE.Group(); sh.position.set(x, 1.12, 0); sh.add(M(cap(0.055, 0.32), shirt, [0, -0.2, 0])); sh.add(M(sph(0.06), skin, [0, -0.42, 0])); sh.rotation.z = i ? -0.12 : 0.12; body.add(sh); return sh; });
  // ראש גדול
  const head = new THREE.Group(); head.position.set(0, 1.42, 0); body.add(head);
  head.add(M(sph(0.2), skin, [0, 0, 0], null, 1.04));
  [0.07, -0.07].forEach(x => { const e = new THREE.Mesh(sph(0.026), BLACK); e.position.set(x, 0.02, 0.185); e.scale.set(1, 1.3, 0.6); head.add(e); const w = new THREE.Mesh(sph(0.008), WHITE); w.position.set(x + 0.008, 0.035, 0.2); head.add(w); const c = new THREE.Mesh(new THREE.CircleGeometry(0.035, 12), CHEEK); c.position.set(x * 1.45, -0.05, 0.176); c.rotation.y = x * 2.2; head.add(c); });
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.008, 6, 14, Math.PI), BLACK); mouth.position.set(0, -0.07, 0.19); mouth.rotation.z = Math.PI; head.add(mouth);
  head.add(M(new THREE.SphereGeometry(0.03, 10, 8), skin, [0, -0.015, 0.2], null, 0)); // אף
  if (L.bald) { head.add(M(new THREE.SphereGeometry(0.205, 18, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.3), hair, [0, 0, -0.01], null, 0)); }
  else head.add(M(new THREE.SphereGeometry(0.212, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), hair, [0, 0.01, -0.012], [-0.25, 0, 0], 1.03));
  if (L.bun) head.add(M(sph(0.08), hair, [0, 0.14, -0.15]));
  if (L.curly) for (let i = 0; i < 9; i++) { const a = i / 9 * Math.PI * 2; head.add(M(sph(0.07), hair, [Math.cos(a) * 0.15, 0.12 + Math.sin(i) * 0.03, Math.sin(a) * 0.15 - 0.02], null, 0)); }
  if (L.pony) { head.add(M(cap(0.05, 0.16), hair, [0, 0.02, -0.22], [0.6, 0, 0])); [0.18, -0.18].forEach(x => head.add(M(cap(0.05, 0.14), hair, [x, -0.06, -0.03], null, 0))); }
  if (L.cap) { head.add(M(new THREE.CylinderGeometry(0.19, 0.205, 0.1, 18), toon(L.cap), [0, 0.15, -0.01])); head.add(M(new THREE.BoxGeometry(0.2, 0.015, 0.13), toon(L.cap), [0, 0.11, 0.2])); }
  if (L.mustache) head.add(M(new THREE.BoxGeometry(0.11, 0.025, 0.03), hair, [0, -0.045, 0.195], [0, 0, 0], 0));
  if (L.stoop) { body.rotation.x = L.stoop; head.position.z = 0.04; }
  // צל רך
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.28, 20), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.25, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.005; root.add(sh);
  root.userData = { body, legs, arms, head, mouth, walk: 0, talk: 0, wave: 0, phase: Math.random() * 6 };
  return root;
}

// מצבים: idle (נשימה), walking (רגליים וידיים), talking (פה), waving (יד)
export function animatePerson(p, t, dt, lookAt) {
  const u = p.userData;
  u.body.position.y = Math.sin(t * 1.6 + u.phase) * 0.006 + (u.walk ? Math.abs(Math.sin(t * 9)) * 0.025 : 0);
  const sw = u.walk ? Math.sin(t * 9) * 0.55 : 0;
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
  u.arms[0].rotation.x = -sw * 0.7; u.arms[1].rotation.x = sw * 0.7;
  if (u.wave) { u.arms[1].rotation.z = -2.6 + Math.sin(t * 8) * 0.35; } else if (!u.walk) u.arms[1].rotation.z += (-0.12 - u.arms[1].rotation.z) * Math.min(1, dt * 6);
  if (u.sit) { u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; }
  if (u.work) { const k = Math.sin(t * 6) * 0.25; u.arms[0].rotation.x = -0.9 + k; u.arms[1].rotation.x = -0.9 + k; }
  if (u.reach) u.arms[1].rotation.x = -1.3;
  u.mouth.scale.y = u.talk ? 0.6 + Math.abs(Math.sin(t * 14)) * 1.4 : 1;
  if (lookAt) { const q = p.worldToLocal(lookAt.clone()); const yaw = THREE.MathUtils.clamp(Math.atan2(q.x, q.z), -0.9, 0.9); u.head.rotation.y += (yaw - u.head.rotation.y) * Math.min(1, dt * 3); u.head.rotation.x = Math.sin(t * 0.7 + u.phase) * 0.04; }
}

// בועת דיבור (או מחשבה) כספרייט שתמיד פונה למצלמה
export function bubble(text, { think = false, max = 22, who = '' } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const fs = 44; ctx.font = `500 ${fs}px Heebo, sans-serif`;
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const tt = line ? line + ' ' + w : w; if (tt.length > max && line) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const nameH = who ? 34 : 0; ctx.font = '500 30px Heebo, sans-serif'; const ww = who ? ctx.measureText(who).width : 0; ctx.font = `500 ${fs}px Heebo, sans-serif`;
  const W = Math.ceil(Math.max(tw, ww) + 80), H = Math.ceil(lines.length * fs * 1.3 + 56 + nameH), tail = 40;
  c.width = W + 20; c.height = H + tail + 20;
  ctx.translate(10, 10);
  ctx.fillStyle = '#fffdf7'; ctx.strokeStyle = '#3b2a22'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
  if (think) {
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, H / 2.2); ctx.fill(); ctx.stroke();
    [[W / 2, H + 14, 11], [W / 2 - 14, H + 34, 6]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); });
  } else {
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, 34);
    ctx.moveTo(W / 2 - 22, H - 2); ctx.lineTo(W / 2, H + tail - 4); ctx.lineTo(W / 2 + 20, H - 2);
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#fffdf7'; ctx.fillRect(W / 2 - 18, H - 8, 34, 9);
  }
  ctx.fillStyle = '#2b201b'; ctx.font = `500 ${fs}px Heebo, sans-serif`; ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (who) { ctx.fillStyle = '#8a7465'; ctx.font = '500 30px Heebo, sans-serif'; ctx.fillText(who, W / 2, 44); ctx.fillStyle = '#2b201b'; ctx.font = `500 ${fs}px Heebo, sans-serif`; }
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 28 + nameH + fs * 1.3 * (i + 0.5)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0 }));
  s.center.set(0.5, 0); s.renderOrder = 50;
  s.userData.aspect = c.width / c.height; s.userData.px = c.height;
  return s;
}
