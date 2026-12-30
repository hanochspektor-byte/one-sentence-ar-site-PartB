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
// החוט של המנורה: מושכים, ויש אור
export function buildCord() { const g = new THREE.Group(); g.add(box(0.012, 0.62, 0.012, toon(0xe8dcc0), [0, 0.3, 0])); const k = new THREE.Mesh(new THREE.SphereGeometry(0.045, 14, 10), new THREE.MeshBasicMaterial({ color: 0xffd98a })); g.add(k); const gl = glow('rgba(255,205,120,', 0.4); g.add(gl); return { g, knob: k, gl }; }
