// חידות בחצר. שום דבר כאן לא מוסבר: השחקן צריך להסתכל סביב, לנסות ולהבין לבד
import * as THREE from 'three';
import { toon } from './people.js';
import { box, canvasTex, glow } from './world.js';

const ICON = { // מה מצויר מעל כל גלגל. המספר הוא כמה כאלה יש בחצר
  step: x => { x.beginPath(); x.moveTo(20, 104); x.lineTo(20, 80); x.lineTo(48, 80); x.lineTo(48, 54); x.lineTo(76, 54); x.lineTo(76, 28); x.lineTo(108, 28); x.lineTo(108, 104); x.closePath(); x.stroke(); },
  shirt: x => { x.beginPath(); x.moveTo(44, 24); x.quadraticCurveTo(64, 42, 84, 24); x.lineTo(112, 42); x.lineTo(98, 62); x.lineTo(88, 56); x.lineTo(88, 106); x.lineTo(40, 106); x.lineTo(40, 56); x.lineTo(30, 62); x.lineTo(16, 42); x.closePath(); x.stroke(); },
  pot: x => { x.beginPath(); x.moveTo(36, 66); x.lineTo(92, 66); x.lineTo(84, 108); x.lineTo(44, 108); x.closePath(); x.stroke(); x.beginPath(); x.moveTo(64, 66); x.lineTo(64, 30); x.moveTo(64, 50); x.quadraticCurveTo(38, 46, 40, 24); x.moveTo(64, 46); x.quadraticCurveTo(90, 42, 88, 20); x.stroke(); },
};
export const CODE = [['step', 3], ['shirt', 4], ['pot', 2]];

// מנעול הספרות של הסככה (lock), וארגז הכלים של אבא שבתוכה
export function buildChest() {
  const g = new THREE.Group(), wood = toon(0x8a5a36), dark = toon(0x4a3222), brass = toon(0xd8b25a, { metalness: 0.4, roughness: 0.45 });
  g.add(box(1.0, 0.5, 0.5, wood, [0, 0.27, 0]), box(1.04, 0.05, 0.54, dark, [0, 0.03, 0])); [-0.42, 0.42].forEach(x => g.add(box(0.05, 0.52, 0.53, dark, [x, 0.27, 0])));
  const lid = new THREE.Group(); lid.position.set(0, 0.53, -0.26); g.add(lid); lid.add(box(1.04, 0.09, 0.56, wood, [0, 0.04, 0.27]), box(0.05, 0.1, 0.57, dark, [-0.42, 0.045, 0.27]), box(0.05, 0.1, 0.57, dark, [0.42, 0.045, 0.27]));
  const lock = new THREE.Group(); lock.add(box(0.96, 0.52, 0.03, dark, [0, 0.12, -0.02]));
  const digits = CODE.map(() => 0), dials = CODE.map(([k], i) => {
    const x = (i - 1) * 0.29;
    const pic = canvasTex(128, 128, c => { c.fillStyle = '#d9b483'; c.fillRect(0, 0, 128, 128); c.strokeStyle = '#33271d'; c.lineWidth = 7; c.lineJoin = c.lineCap = 'round'; ICON[k](c); });
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2), new THREE.MeshLambertMaterial({ map: pic })); p.position.set(x, 0.24, 0.002); lock.add(p);
    const cv = document.createElement('canvas'); cv.width = cv.height = 128; const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.05, 24), brass); drum.rotation.x = Math.PI / 2; drum.position.set(x, 0, 0.015); lock.add(drum);
    const f = new THREE.Mesh(new THREE.CircleGeometry(0.092, 28), new THREE.MeshLambertMaterial({ map: tex })); f.position.set(x, 0, 0.042); lock.add(f);
    let was = ''; // ghost = המספר שהיד מראה עכשיו, k = כמה ממנו כבר "ננעל", lit = הגלגל שמחכה למספר
    const draw = (ghost = 0, k = 0, lit = false, kept = false) => { const key = [digits[i], ghost, Math.round(k * 24), lit, kept].join(); if (key === was) return; was = key; const c = cv.getContext('2d'); c.fillStyle = lit ? '#fff3c9' : kept ? '#cfe3b4' : '#f4e8cc'; c.fillRect(0, 0, 128, 128); c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '700 92px Heebo';
      const n = lit && ghost ? ghost : digits[i]; c.fillStyle = lit && ghost ? '#c0762a' : '#33271d'; if (n) c.fillText(n, 64, 70); else { c.fillStyle = lit ? '#d99a4e' : 'rgba(51,39,29,.25)'; c.beginPath(); c.arc(64, 64, 9, 0, 7); c.fill(); } if (lit && k > 0) { c.strokeStyle = '#e08a2c'; c.lineWidth = 13; c.beginPath(); c.arc(64, 64, 54, -Math.PI / 2, -Math.PI / 2 + k * 6.283); c.stroke(); } tex.needsUpdate = true; }; draw();
    return { f, drum, draw };
  });
  // בפנים: הפחית הכחולה, מברשת, וקרש עם משפט
  const inside = new THREE.Group(); inside.visible = false; g.add(inside);
  const can = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 20), toon(0xc9ccd0, { metalness: 0.4, roughness: 0.5 })); can.position.set(-0.24, 0.5, 0.02); const paint = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.01, 20), toon(0x2f6fb4, { roughness: 0.3 })); paint.position.set(-0.24, 0.601, 0.02);
  inside.add(can, paint, box(0.05, 0.03, 0.2, toon(0xb98a55), [-0.02, 0.54, 0.02]), box(0.06, 0.035, 0.08, toon(0x2f6fb4), [-0.02, 0.54, 0.15])); const gl = glow('rgba(255,214,130,', 1.3); gl.position.set(0, 0.7, 0); inside.add(gl);
  // הפנס של אבא, עומד בתוך הארגז. y = הכיוון שאליו הוא מאיר
  const torch = new THREE.Group(), cyl = (a, b, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 20), m); o.position.y = y; torch.add(o); }; cyl(0.024, 0.024, 0.15, toon(0x2f6fb4), -0.03); cyl(0.04, 0.026, 0.05, toon(0xc9ccd0, { metalness: 0.4, roughness: 0.5 }), 0.07); cyl(0.036, 0.036, 0.006, new THREE.MeshBasicMaterial({ color: 0xfff0c0 }), 0.097); cyl(0.026, 0.026, 0.014, toon(0x2a2622), -0.11); torch.position.set(0.22, 0.58, 0.04); torch.rotation.z = -0.25; inside.add(torch);
  const C = { g, lock, dials, torch, open: false, at: new THREE.Vector3(),
    kept: [false, false, false], set(i, n) { digits[i] = n; dials[i].drum.rotation.y += 0.7; dials[i].draw(); }, right: () => digits.every((d, k) => d === CODE[k][1]),
    focus(i, n, k, t) { dials.forEach((d, j) => { d.draw(j === i ? n : 0, j === i ? k : 0, j === i, C.kept[j]); d.drum.scale.setScalar(j === i ? 1.06 + 0.05 * Math.sin(t * 4) : 1); }); },
    clear(keep) { digits.forEach((d, i) => { if (keep && d === CODE[i][1]) C.kept[i] = true; else if (!C.kept[i]) digits[i] = 0; dials[i].draw(); }); }, // אחרי שני ניסיונות, מה שנכון נשאר
    digits, turn(i) { digits[i] = digits[i] % 5 + 1; dials[i].draw(); dials[i].drum.rotation.y += 0.7; return digits.every((d, k) => d === CODE[k][1]); },
    swing(e) { lid.rotation.x = -1.9 * e; inside.visible = e > 0.05; gl.material.opacity = 0.7 * e; } };
  return C;
}
// המברג שאבא השאיר. y = לאורך המברג
export function buildDriver() {
  const g = new THREE.Group(), cyl = (a, b, h, m, y) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(a, b, h, 14), m); o.position.y = y; g.add(o); }, steel = toon(0xc9ccd0, { metalness: 0.5, roughness: 0.4 });
  cyl(0.024, 0.021, 0.085, toon(0x2f6fb4), -0.05); cyl(0.014, 0.014, 0.014, steel, 0); cyl(0.0075, 0.0075, 0.095, steel, 0.055); g.add(box(0.018, 0.016, 0.004, steel, [0, 0.108, 0]));
  return g;
}
// בקבוק בירה של אבא, על ארגז עץ בסדנה
export function buildBottle() {
  const g = new THREE.Group(), b = new THREE.Group(); g.add(box(0.36, 0.34, 0.3, toon(0x9a6b42), [0, 0.17, 0]), box(0.38, 0.03, 0.32, toon(0x6b4a33), [0, 0.34, 0]));
  const glass = toon(0x6a3a12, { roughness: 0.25 }), P = [[0, 0], [0.042, 0], [0.043, 0.14], [0.036, 0.17], [0.017, 0.21], [0.016, 0.265], [0.019, 0.27], [0, 0.27]].map(([x, y]) => new THREE.Vector2(x, y - 0.11));
  b.add(new THREE.Mesh(new THREE.LatheGeometry(P, 20), glass));
  const t = canvasTex(256, 128, c => { c.fillStyle = '#f1e6c8'; c.fillRect(0, 0, 256, 128); c.fillStyle = '#c9932b'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i / 10 * 6.283 - 1.571, r = i % 2 ? 15 : 36; c.lineTo(64 + Math.cos(a) * r, 64 + Math.sin(a) * r); } c.fill(); c.fillStyle = '#4a2612'; c.font = '700 40px Heebo, sans-serif'; c.direction = 'rtl'; c.textAlign = 'center'; c.fillText('בירה', 160, 78); });
  const lab = new THREE.Mesh(new THREE.CylinderGeometry(0.0445, 0.0445, 0.075, 24, 1, true), new THREE.MeshLambertMaterial({ map: t })); lab.position.y = -0.035; lab.rotation.y = -1.2; b.add(lab);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.014, 16), toon(0xc9932b, { metalness: 0.5, roughness: 0.4 })); cap.position.y = 0.168; b.add(cap);
  b.position.y = 0.465; g.add(b); return { g, b, home: b.position.clone() };
}
// מפת העולם של אבא, עם 3 סיכות אדומות. הציור מפושט, בלי גבולות
export function buildMap() {
  const g = new THREE.Group(), frame = toon(0x6b4a33), W = 1.0, H = 0.62, Y = 1.18;
  g.add(box(W + 0.09, H + 0.09, 0.035, frame, [0, Y, -0.02])); for (const x of [-0.4, 0.4]) g.add(box(0.05, Y + 0.2, 0.05, frame, [x, (Y + 0.2) / 2, -0.06]));
  const LAND = [[[30, 50], [110, 28], [150, 55], [125, 95], [105, 100], [95, 140], [70, 120], [55, 85]], [[110, 150], [150, 160], [165, 200], [140, 265], [122, 250], [118, 205]], [[232, 50], [285, 35], [300, 62], [268, 92], [236, 88]], [[238, 105], [295, 100], [325, 140], [300, 165], [285, 225], [262, 200], [252, 150], [232, 135]], [[292, 35], [420, 25], [485, 60], [440, 90], [452, 135], [418, 150], [398, 112], [368, 150], [345, 112], [305, 95]], [[420, 190], [470, 178], [488, 215], [448, 238], [418, 220]]];
  const t = canvasTex(512, 300, x => { x.fillStyle = '#8fb3b8'; x.fillRect(0, 0, 512, 300); x.strokeStyle = 'rgba(255,255,255,.3)'; x.lineWidth = 1; for (let i = 1; i < 8; i++) { x.beginPath(); x.moveTo(i * 64, 0); x.lineTo(i * 64, 300); x.moveTo(0, i * 42); x.lineTo(512, i * 42); x.stroke(); }
    x.fillStyle = '#e4cc95'; x.strokeStyle = '#7a5a30'; x.lineWidth = 3; x.lineJoin = 'round'; for (const L of LAND) { x.beginPath(); L.forEach(([a, b], i) => (i ? x.lineTo(a, b) : x.moveTo(a, b))); x.closePath(); x.fill(); x.stroke(); }
    x.setLineDash([7, 7]); x.strokeStyle = '#a8392c'; x.lineWidth = 3; x.beginPath(); x.moveTo(405, 110); x.quadraticCurveTo(330, 40, 250, 66); x.stroke(); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshLambertMaterial({ map: t })); m.position.set(0, Y, 0); g.add(m);
  const pins = [['shore', 405, 110], ['friends', 250, 66], ['dream', 135, 200]].map(([id, px, py]) => {
    const p = new THREE.Group(); p.position.set((px / 512 - 0.5) * W, Y + (0.5 - py / 300) * H, 0.02); const head = new THREE.Mesh(new THREE.SphereGeometry(0.026, 14, 10), toon(0xc8332a)); head.position.z = 0.025; p.add(head, box(0.006, 0.006, 0.04, toon(0xc9ccd0), [0, 0, 0.005])); g.add(p); return { id, obj: p };
  });
  return { g, pins };
}
// החוט של המנורה: מושכים, ויש אור
export function buildCord() { const g = new THREE.Group(); g.add(box(0.012, 0.62, 0.012, toon(0xe8dcc0), [0, 0.3, 0])); const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd98a })); g.add(k); const gl = glow('rgba(255,205,120,', 0.4); g.add(gl); return { g, knob: k, gl }; }
