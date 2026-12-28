// המקומות שאורי הולך אליהם: הנגרייה של יוסף, החוף והמסעדה של נדב, בית העלמין. ומשאית השחר.
import * as THREE from 'three';
import { toon, outline } from './people.js';
import { box, canvasTex, glow } from './world.js';

const W = c => toon(c);

// ---------- הנגרייה של יוסף ----------
export function buildWorkshop() {
  const g = new THREE.Group(); g.visible = false;
  const plankT = canvasTex(512, 512, (x) => { for (let i = 0; i < 16; i++) { x.fillStyle = `hsl(28,${35 + Math.random() * 10}%,${42 + Math.random() * 8}%)`; x.fillRect(0, i * 32, 512, 32); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(0, i * 32, 512, 2); } }, [3, 2]);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(7, 6), new THREE.MeshLambertMaterial({ color: 0xc9a27a, map: plankT })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const wallM = W(0x8a6a4c);
  g.add(box(7, 3, 0.2, wallM, [0, 1.5, -3]), box(0.2, 3, 6, wallM, [-3.5, 1.5, 0]), box(0.2, 3, 6, wallM, [3.5, 1.5, 0]), box(7, 3, 0.2, wallM, [0, 1.5, 3]));
  g.add(box(7, 0.15, 6, W(0x5a4330), [0, 3, 0]));
  // שולחן עבודה גדול
  const tableM = W(0xa7794f);
  g.add(box(2.4, 0.1, 0.9, tableM, [0, 0.9, -1.4], 1.02));
  [[-1.1, -1.75], [1.1, -1.75], [-1.1, -1.05], [1.1, -1.05]].forEach(([x, z]) => g.add(box(0.08, 0.9, 0.08, tableM, [x, 0.45, z])));
  // כלים על הקיר
  const toolM = W(0x6d6a64);
  for (let i = 0; i < 9; i++) { const t = box(0.04, 0.3 + Math.random() * 0.3, 0.03, i % 3 ? toolM : W(0xb33a2c), [-1.6 + i * 0.4, 1.9, -2.88]); g.add(t); }
  g.add(box(3.6, 0.05, 0.3, tableM, [0, 1.45, -2.8]));
  for (let i = 0; i < 6; i++) g.add(box(0.12 + Math.random() * 0.1, 0.2 + Math.random() * 0.15, 0.12, W([0xc0643f, 0x4f6f8a, 0xd8b25a][i % 3]), [-1.4 + i * 0.5, 1.58, -2.8]));
  // קרשים נשענים, נסורת, מנורה תלויה
  for (let i = 0; i < 6; i++) { const p = box(0.18, 2.2, 0.03, W(0xc99b6a), [2.6 + i * 0.12, 1.05, -2.6]); p.rotation.z = -0.15; g.add(p); }
  const saw = new THREE.Mesh(new THREE.CircleGeometry(0.8, 24), new THREE.MeshBasicMaterial({ color: 0xe2c79a, transparent: true, opacity: 0.25, depthWrite: false })); saw.rotation.x = -Math.PI / 2; saw.position.set(0.2, 0.005, -1.6); g.add(saw);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.06, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(0, 2.3, -1.3); g.add(bulb);
  const bg = glow('rgba(255,205,130,', 1.6); bg.position.copy(bulb.position); g.add(bg);
  const l = new THREE.PointLight(0xffc27a, 7, 8, 1.4); l.position.copy(bulb.position); g.add(l);
  // הקרש המחוספס שעל השולחן, ובלוק השיוף של אבא
  const plank = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.04, 0.22), W(0x9c7a58)); plank.position.set(-0.1, 0.97, -1.2); outline(plank, 1.03); g.add(plank);
  const block = new THREE.Group(); block.add(box(0.15, 0.05, 0.08, W(0x8a6440), [0, 0, 0], 1.06), box(0.09, 0.006, 0.06, W(0x222018), [0, 0.028, 0])); block.position.set(0.7, 0.98, -1.25); g.add(block);
  // דלת פתוחה עם אור ערב
  const door = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.1), new THREE.MeshBasicMaterial({ color: 0xffb98a })); door.position.set(-2, 1.05, 2.89); door.rotation.y = Math.PI; g.add(door);
  return { g, plank, block, door, spot: new THREE.Vector3(0.3, 1.74, 0.6), yosefAt: new THREE.Vector3(0.6, 0, -2.1) };
}

// ---------- החוף, המסעדה של נדב, והמעגן ----------
export function buildBeach() {
  const g = new THREE.Group(); g.visible = false;
  const sandT = canvasTex(256, 256, (x) => { x.fillStyle = '#e3c89a'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 1500; i++) { x.fillStyle = `rgba(${170 + Math.random() * 60},${140 + Math.random() * 50},${100},0.35)`; x.fillRect(Math.random() * 256, Math.random() * 256, 2, 2); } }, [12, 12]);
  const sand = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: 0xffffff, map: sandT })); sand.rotation.x = -Math.PI / 2; sand.position.set(34, 0.04, 0); g.add(sand);
  // ים: גלים עדינים שזזים (אנימציית vertices)
  const seaG = new THREE.PlaneGeometry(160, 120, 60, 40); seaG.rotateX(-Math.PI / 2);
  const sea = new THREE.Mesh(seaG, new THREE.MeshLambertMaterial({ color: 0x4f7fa8, transparent: true, opacity: 0.92 })); sea.position.set(-74, 0, 0); g.add(sea);
  sea.userData.base = seaG.attributes.position.array.slice();
  const foam = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 60), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5, depthWrite: false })); foam.rotation.x = -Math.PI / 2; foam.position.set(4.2, 0.05, 0); g.add(foam);
  const wet = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 60), new THREE.MeshLambertMaterial({ color: 0xb89a70 })); wet.rotation.x = -Math.PI / 2; wet.position.set(5.2, 0.045, 0); g.add(wet);
  // המסעדה: דק עץ, שולחנות, שרשרת נורות
  const deck = W(0xa8835e); g.add(box(8, 0.2, 6, deck, [14, 0.1, -2], 1.01));
  const table = (x, z) => [box(0.9, 0.05, 0.9, W(0xf2efe8), [x, 0.95, z], 1.04), box(0.06, 0.75, 0.06, W(0x444444), [x, 0.57, z])].forEach(m => { m.userData.old = 'table'; g.add(m); });
  table(12.5, -1); table(14.5, -3.2); table(16.5, -1.2);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); b.position.set(10.5 + i * 0.85, 2.6 - Math.sin(i / 8 * Math.PI) * 0.35, 0.8); g.add(b); const gl = glow('rgba(255,210,140,', 0.5); gl.position.copy(b.position); g.add(gl); }
  [[10.3, 0.8], [17.7, 0.8]].forEach(([x, z]) => g.add(box(0.1, 2.7, 0.1, W(0x5b4636), [x, 1.35, z])));
  g.add(box(8, 3, 0.3, W(0xe6dccb), [14, 1.7, -5]));
  // חזית: דלת, 2 חלונות מוארים וסוכך פסים
  [12, 16].forEach(x => { g.add(box(1.5, 1.05, 0.06, new THREE.MeshBasicMaterial({ color: 0xffcf8a }), [x, 1.45, -4.84])); g.add(box(1.7, 0.08, 0.16, W(0x7b5b3f), [x, 0.9, -4.8]), box(1.7, 0.08, 0.12, W(0x7b5b3f), [x, 2.0, -4.82]), box(0.07, 1.1, 0.1, W(0x7b5b3f), [x, 1.45, -4.82])); });
  g.add(box(1.05, 2.0, 0.08, W(0x2f6f86), [14, 1.2, -4.83]), box(0.6, 0.7, 0.03, new THREE.MeshBasicMaterial({ color: 0xffd9a0 }), [14, 1.6, -4.78]));
  for (let i = 0; i < 16; i++) { const s = box(0.5, 0.05, 1.1, W(i % 2 ? 0xf6efe2 : 0x2f7f98), [10.25 + i * 0.5, 2.32, -4.35]); s.rotation.x = 0.32; g.add(s); }
  const signT = canvasTex(512, 128, (x) => { x.fillStyle = '#1f4f6e'; x.fillRect(0, 0, 512, 128); x.fillStyle = '#ffe9c2'; x.font = "700 70px 'Amatic SC', Heebo"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText('המסעדה של נדב', 256, 66); });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.65), toon(0xffffff, { map: signT })); sign.position.set(14, 2.8, -4.84); g.add(sign);
  const lt = new THREE.PointLight(0xffc98a, 5, 9, 1.4); lt.position.set(14, 2.4, -1); g.add(lt);
  // מפית עם המספר
  const napT = canvasTex(256, 256, (x) => { x.fillStyle = '#f6f3ec'; x.fillRect(0, 0, 256, 256); x.fillStyle = '#2a4b8d'; x.font = "700 80px 'Amatic SC', Heebo"; x.textAlign = 'center'; x.textBaseline = 'middle'; x.save(); x.translate(128, 128); x.rotate(-0.12); x.fillText('45,000', 0, 0); x.restore(); });
  const napkin = new THREE.Mesh(new THREE.PlaneGeometry(0.28, 0.28), new THREE.MeshBasicMaterial({ map: napT })); napkin.rotation.x = -Math.PI / 2; napkin.position.set(12.4, 0.98, -0.95); g.add(napkin);
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.12, 0.02, 20), W(0xffffff)); plate.position.set(12.7, 0.985, -1.2); g.add(plate);
  // מעמד עץ ריק מול הים (לשם תגיע הסירה אם תימכר)
  const stand = new THREE.Group(); stand.add(box(2.6, 0.5, 0.9, W(0x7b5b3f), [0, 0.25, 0], 1.02)); stand.position.set(10, 0, 4.5); g.add(stand);
  // סלעים ודקלים
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.4, 0), W(0x8f8a80)); r.position.set(4 + Math.random() * 3, 0.1, -12 + Math.random() * 24); r.userData.old = 'rock'; g.add(r); }
  return { g, sea, napkin, stand,
    table: new THREE.Vector3(13.0, 1.38, 0.2), nadavAt: new THREE.Vector3(12.6, 0.2, -2.1),
    shore: new THREE.Vector3(7.2, 1.74, 1.5), water: new THREE.Vector3(3.2, 0, 1.5) };
}
export function waves(sea, t) { const p = sea.geometry.attributes.position, b = sea.userData.base; for (let i = 0; i < p.count; i++) { const x = b[i * 3], z = b[i * 3 + 2]; p.array[i * 3 + 1] = Math.sin(x * 0.35 + t * 1.3) * 0.025 + Math.sin(z * 0.5 + t * 0.9) * 0.015; } p.needsUpdate = true; }

// ---------- בית העלמין ----------
export function buildCemetery() {
  const g = new THREE.Group(); g.visible = false;
  const grass = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshLambertMaterial({ color: 0x8fa36b })); grass.rotation.x = -Math.PI / 2; g.add(grass);
  const stoneM = W(0xb9b3a6), stoneM2 = W(0xa39d92);
  for (let r = 0; r < 4; r++) for (let c = 0; c < 7; c++) { if (r === 1 && c === 3) continue; const s = box(0.9, 0.35, 1.9, (r + c) % 2 ? stoneM : stoneM2, [-6 + c * 2, 0.17, -3 - r * 3.2], 1.02); g.add(s); g.add(box(0.85, 0.7, 0.15, stoneM, [-6 + c * 2, 0.5, -3.95 - r * 3.2], 1.02)); }
  const cyp = (x, z) => { const t = new THREE.Mesh(new THREE.ConeGeometry(0.55, 4.5, 8), W(0x35552f)); t.position.set(x, 2.25, z); outline(t, 1.03); g.add(t); };
  for (let i = 0; i < 8; i++) { cyp(-8, -2 - i * 2.2); cyp(8, -2 - i * 2.2); }
  // המצבה של אבנר
  const slab = box(1.0, 0.4, 2.0, W(0xe9e5dc), [0, 0.2, -6.2], 1.02); g.add(slab);
  const c = document.createElement('canvas'); c.width = 512; c.height = 1024; const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(0.98, 1.96), new THREE.MeshLambertMaterial({ map: tex })); top.rotation.x = -Math.PI / 2; top.position.set(0, 0.405, -6.2); g.add(top);
  const engrave = (line, progress = 1, at = 400) => {
    const x = c.getContext('2d'); x.fillStyle = '#e9e5dc'; x.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 800; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; x.fillRect(Math.random() * 512, Math.random() * 1024, 3, 3); }
    x.fillStyle = '#4a4740'; x.direction = 'rtl'; x.textAlign = 'center';
    x.font = '600 64px "Frank Ruhl Libre", serif'; x.fillText('אבנר', 256, 190);
    x.font = '400 34px "Frank Ruhl Libre", serif'; x.fillText('איש יקר', 256, 250);
    // הסירה החרוטה: צלע לכל משפט של אבא שנמצא
    if (engrave.ribs != null) { x.save(); x.strokeStyle = '#4a4740'; x.lineWidth = 5; x.lineCap = 'round'; x.beginPath(); x.moveTo(166, 62); x.quadraticCurveTo(186, 118, 236, 118); x.lineTo(286, 118); x.quadraticCurveTo(332, 116, 348, 56); x.quadraticCurveTo(256, 80, 166, 62); x.stroke(); x.lineWidth = 4; for (let i = 0; i < engrave.ribs; i++) { x.beginPath(); x.moveTo(198 + i * 17, 74); x.quadraticCurveTo(194 + i * 17, 94, 198 + i * 17, 112 - Math.abs(i - 3.5) * 3); x.stroke(); } x.restore(); }
    const wrap = (t, w) => { const out = []; let l = ''; for (const p of t.split(' ')) { const q = l ? l + ' ' + p : p; if (x.measureText(q).width > w && l) { out.push(l); l = p; } else l = q; } out.push(l); return out; };
    engrave.rows.forEach((r, i) => { if (r.a <= 0) return; x.globalAlpha = r.a; x.fillStyle = '#3a3a40'; let f = 70, o; do { x.font = `700 ${f}px 'Amatic SC', Heebo`; o = wrap(r.t, 470); f -= 4; } while (o.length > 2 && f > 40); o.forEach((s, k) => x.fillText(s, 256, engrave.rowY(i) + (k - (o.length - 1) / 2) * 58 + 18)); x.globalAlpha = 1; });
    if (line) { x.font = '600 64px "Frank Ruhl Libre", serif'; x.fillStyle = '#2f2c27'; const out = wrap(line, 470), all = line.length * progress; let n = 0; out.forEach((s, i) => { const k = Math.max(0, Math.min(1, (all - n) / s.length)); n += s.length; if (k <= 0) return; const w = x.measureText(s).width, y = at + (i - (out.length - 1) / 2) * 76 + 18; x.save(); x.beginPath(); x.rect(256 + w / 2 - w * k, y - 60, w * k + 4, 80); x.clip(); x.globalAlpha = 0.6; x.fillStyle = '#fff'; x.fillText(s, 258, y + 2); x.globalAlpha = 1; x.fillStyle = '#2f2c27'; x.fillText(s, 256, y); x.restore(); }); } // נחרת מימין לשמאל
    tex.needsUpdate = true;
  };
  engrave.rows = []; engrave.rowY = i => 350 + i * 158; engrave.rowZ = i => -7.18 + engrave.rowY(i) / 1024 * 1.96; // שורות בעיפרון שמחכות לבחירה
  engrave('');
  // זרים ואבנים קטנות על המצבה
  for (let i = 0; i < 5; i++) g.add(box(0.06, 0.05, 0.06, W(0x9a958a), [-0.36 + i * 0.18, 0.42, -5.27]));
  return { g, engrave, stoneAt: new THREE.Vector3(0, 0, -6.2), spot: new THREE.Vector3(0, 1.7, -4.9) };
}

// ---------- משאית עם מנוף ----------
export function buildTruck() {
  const g = new THREE.Group(), body = W(0xd9813b), dark = W(0x2d2d2d);
  g.add(box(1.7, 1.4, 1.6, body, [2.6, 1.15, 0], 1.02)); // תא
  g.add(box(0.05, 0.6, 1.3, new THREE.MeshBasicMaterial({ color: 0x9fc6e0 }), [3.46, 1.4, 0]));
  g.add(box(3.6, 0.3, 1.9, W(0x6b6b6b), [-0.2, 0.75, 0], 1.02)); // ארגז שטוח
  [[-1.4, 0.95], [-1.4, -0.95], [0.8, 0.95], [0.8, -0.95], [2.6, 0.95], [2.6, -0.95]].forEach(([x, z]) => { const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.28, 16), dark); w.rotation.x = Math.PI / 2; w.position.set(x, 0.38, z); g.add(w); });
  const crane = new THREE.Group(); crane.position.set(1.4, 0.9, 0); g.add(crane);
  const arm = box(0.2, 0.2, 2.8, W(0xe8c23a), [0, 0, 0], 1.04); arm.rotation.y = Math.PI / 2; arm.position.set(-1.2, 0.2, 0); crane.add(arm);
  crane.rotation.z = 0.5;
  return { g, crane };
}

// ---------- זיכרונות ----------
// הסלון של פעם: ספה, טלוויזיה מהבהבת, שטיח, מנורה. ערב סרט
export function buildLiving() {
  const g = new THREE.Group(); g.visible = false;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(6, 6), new THREE.MeshLambertMaterial({ color: 0xcdb89a })); floor.rotation.x = -Math.PI / 2; g.add(floor);
  const rug = new THREE.Mesh(new THREE.CircleGeometry(1.4, 28), new THREE.MeshLambertMaterial({ color: 0xa8584a })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.01, -0.6); rug.scale.set(1.3, 1, 1); rug.userData.old = 'lamp'; g.add(rug);
  const wallM = W(0xe9d6b8);
  g.add(box(6, 2.8, 0.15, wallM, [0, 1.4, -3]), box(0.15, 2.8, 6, wallM, [-3, 1.4, 0]), box(0.15, 2.8, 6, wallM, [3, 1.4, 0]), box(6, 2.8, 0.15, wallM, [0, 1.4, 3]));
  g.add(box(6, 0.1, 6, W(0xf4ead8), [0, 2.8, 0]));
  // ספה (הצופה יושב עליה) וטלוויזיה
  const sofaM = W(0x6f8a6a);
  g.add(box(2.4, 0.45, 0.9, sofaM, [0, 0.25, 1.6], 1.02), box(2.4, 0.6, 0.25, sofaM, [0, 0.75, 2.0], 1.02), box(0.25, 0.65, 0.9, sofaM, [-1.2, 0.45, 1.6], 1.02), box(0.25, 0.65, 0.9, sofaM, [1.2, 0.45, 1.6], 1.02));
  g.add(box(1.4, 0.5, 0.45, W(0x7b5b3f), [0, 0.25, -2.6], 1.02));
  const tv = box(1.0, 0.75, 0.5, W(0x3a3633), [0, 0.88, -2.6], 1.03); g.add(tv);
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.58), new THREE.MeshBasicMaterial({ color: 0x9fc4e8 })); scr.position.set(0, 0.9, -2.34); g.add(scr);
  const tvl = new THREE.PointLight(0x9fc4e8, 3, 6, 1.5); tvl.position.set(0, 1, -1.8); g.add(tvl);
  const lampL = new THREE.PointLight(0xffc27a, 2.5, 6, 1.5); lampL.position.set(-2.2, 1.6, 1.2); g.add(lampL);
  const pole = box(0.06, 1.5, 0.06, W(0x3a3633), [-2.2, 0.75, 1.2]); pole.userData.old = 'lamp'; g.add(pole);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.3, 16, 1, true), W(0xf2d9a6)); shade.position.set(-2.2, 1.6, 1.2); shade.userData.old = 'lamp'; g.add(shade);
  // קערת פופקורן על השולחן
  g.add(box(0.9, 0.06, 0.5, W(0x8a6440), [0.3, 0.42, 0.6], 1.03));
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), W(0xc0643f)); bowl.position.set(0.3, 0.6, 0.6); bowl.material.side = THREE.DoubleSide; g.add(bowl);
  for (let i = 0; i < 14; i++) { const p = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 4), W(0xfff3d6)); p.userData.corn = 1; p.position.set(0.3 + (Math.random() - 0.5) * 0.18, 0.58 + Math.random() * 0.04, 0.6 + (Math.random() - 0.5) * 0.18); g.add(p); }
  // תמונה של הסירה על הקיר: עדיין שלד
  const frT = canvasTex(256, 192, (x) => { x.fillStyle = '#f3e9d4'; x.fillRect(0, 0, 256, 192); x.strokeStyle = '#5a4030'; x.lineWidth = 4; for (let i = 0; i < 7; i++) { x.beginPath(); x.arc(40 + i * 30, 70, 40, 0.2, Math.PI - 0.2); x.stroke(); } x.fillStyle = '#5a4030'; x.fillRect(30, 108, 200, 8); });
  const fr = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.45), new THREE.MeshBasicMaterial({ map: frT })); fr.position.set(1.6, 1.6, -2.9); g.add(fr);
  // דלת החוצה, והבגד של אבא עוד תלוי לידה. חלון עם שקיעה
  const door = new THREE.Group(); door.position.set(-2.9, 1.03, -0.8); door.rotation.y = Math.PI / 2; g.add(door);
  door.add(box(1.15, 2.2, 0.04, W(0xf4ead8), [0, 0.05, -0.01]), box(0.95, 2.05, 0.07, W(0x5f7f8f), [0, 0, 0.02], 1.02), box(0.07, 0.05, 0.08, W(0xd8b25a), [0.36, -0.02, 0.08]));
  const coat = new THREE.Group(); coat.position.set(-2.86, 1.45, 0.35); g.add(coat); coat.add(box(0.07, 0.04, 0.5, W(0x7b5b3f), [0, 0.42, 0]), box(0.12, 0.75, 0.42, W(0x6b5340), [0.05, 0, 0]), box(0.1, 0.6, 0.11, W(0x614a38), [0.06, 0.02, 0.26]), box(0.1, 0.6, 0.11, W(0x614a38), [0.06, 0.02, -0.26]));
  const wT = canvasTex(128, 160, (x) => { const s = x.createLinearGradient(0, 0, 0, 160); s.addColorStop(0, '#e9a9a0'); s.addColorStop(0.6, '#ffd08a'); s.addColorStop(1, '#d98a5a'); x.fillStyle = s; x.fillRect(0, 0, 128, 160); x.fillStyle = '#fff1c8'; x.beginPath(); x.arc(70, 100, 14, 0, 7); x.fill(); });
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 1.3), new THREE.MeshBasicMaterial({ map: wT })); win.position.set(2.9, 1.55, -0.6); win.rotation.y = -Math.PI / 2; g.add(win);
  g.add(box(0.08, 1.4, 0.07, W(0xf4ead8), [2.88, 1.55, -0.6]), box(0.08, 0.07, 1.3, W(0xf4ead8), [2.88, 1.55, -0.6]), box(0.14, 0.07, 1.4, W(0xf4ead8), [2.86, 0.88, -0.6]));
  const base = [tvl.intensity, tvl.color.getHex()];
  const morning = on => { win.visible = on; scr.material.color.setHex(on ? 0x20242a : 0x9fc4e8); tvl.color.setHex(on ? 0xffb878 : base[1]); tvl.intensity = on ? 5 : base[0]; tvl.position.set(on ? 2.0 : 0, on ? 1.6 : 1, on ? -0.6 : -1.8); bowl.visible = !on; g.children.forEach(o => { if (o.userData.corn) o.visible = !on; }); coat.visible = on; }; // הסלון ביום שאורי מתעורר בו, מול ערב הסרט
  return { g, door, photo: fr, morning, get coatOn() { return coat.visible; }, tv: scr, tvl, bowl, seat: new THREE.Vector3(0.45, 1.05, 1.6), dadAt: new THREE.Vector3(-0.45, 0.2, 1.5), momAt: new THREE.Vector3(-0.95, 0.2, 1.5) };
}

// שלד הסירה: שדרה וצלעות, כמו שהייתה כשאורי היה בן 12
export function buildFrame() {
  const g = new THREE.Group(), wood = W(0xd9b07a);
  g.add(box(3.4, 0.1, 0.12, wood, [0, 0.35, 0], 1.04)); // שדרה
  for (let i = 0; i < 9; i++) {
    const x = -1.4 + i * 0.35, r = 0.55 * Math.sqrt(Math.max(0.15, 1 - Math.pow(x / 1.7, 2)));
    const rib = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 6, 20, Math.PI), wood); rib.rotation.set(0, Math.PI / 2, Math.PI); rib.position.set(x, 0.35 + r, 0); g.add(rib);
  }
  [[-0.85, -0.3], [-0.85, 0.3], [0.85, -0.3], [0.85, 0.3]].forEach(([x, z]) => g.add(box(0.45, 0.24, 0.22, W(0x9a9893), [x, 0.12, z], 1.04)));
  // קרש ארוך שאבא מקצע, ואורי מחזיק את הקצה
  const plank = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.2), W(0xe2c08a)); plank.position.set(0.2, 0.95, 1.2); outline(plank, 1.02); g.add(plank);
  const horse = (x) => { g.add(box(0.08, 0.9, 0.5, W(0x8a6a4c), [x, 0.45, 1.2], 1.04)); };
  horse(1.2);
  return { g, plank };
}

// שולחן בחצר בפסח: לפטופ פתוח, כוסות יין
export function buildPesach() {
  const g = new THREE.Group();
  g.add(box(1.6, 0.06, 0.9, W(0xf2efe8), [-0.6, 0.75, 0.2], 1.03));
  [[-1.3, -0.15], [0.1, -0.15], [-1.3, 0.55], [0.1, 0.55]].forEach(([x, z]) => g.add(box(0.05, 0.72, 0.05, W(0x5b4636), [x, 0.37, z])));
  const lap = new THREE.Group(); lap.position.set(-0.55, 0.79, 0.35);
  lap.add(box(0.36, 0.02, 0.25, W(0x9a9ca2), [0, 0, 0], 1.04));
  const scrC = document.createElement('canvas'); scrC.width = 256; scrC.height = 160; const tex = new THREE.CanvasTexture(scrC); tex.colorSpace = THREE.SRGBColorSpace;
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.22), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); scr.position.set(0, 0.12, -0.13); scr.rotation.x = -0.25; lap.add(scr);
  g.add(lap);
  const drawMail = (n, title) => { const x = scrC.getContext('2d'); x.fillStyle = '#f4f6fa'; x.fillRect(0, 0, 256, 160); x.fillStyle = '#2a4b8d'; x.fillRect(0, 0, 256, 24); x.fillStyle = '#fff'; x.font = '600 14px Heebo'; x.direction = 'rtl'; x.textAlign = 'right'; x.fillText('דואר נכנס (' + n + ')', 246, 17); x.fillStyle = '#333'; x.font = '500 15px Heebo'; for (let i = 0; i < 5; i++) { x.fillStyle = i === 0 ? '#c8443a' : '#555'; x.fillText(i === 0 ? title : ['בריף: רשת מזרנים', 'תיקונים לקמפיין', 'פגישה מחר 9:00', 'RE: סלוגן'][i - 1], 246, 48 + i * 24); } tex.needsUpdate = true; };
  drawMail(3, 'דחוף: הסלוגן למזרנים');
  for (let i = 0; i < 3; i++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.025, 0.1, 10), new THREE.MeshLambertMaterial({ color: 0x8a1f2c, transparent: true, opacity: 0.85 })); c.position.set(-1.1 + i * 0.25, 0.83, 0.05); g.add(c); }
  return { g, lap, scr, drawMail, seat: new THREE.Vector3(-0.55, 1.15, 1.0) };
}

// כוכבים וירח ללילה
export function buildStars() {
  const n = 500, p = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, e = Math.acos(Math.random() * 0.9), r = 85; p.set([Math.cos(a) * Math.sin(e) * r, Math.cos(e) * r * 0.9 + 5, Math.sin(a) * Math.sin(e) * r], i * 3); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const g = new THREE.Group();
  g.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: 0xfff6e0, size: 0.35, fog: false, transparent: true, opacity: 0.85, depthWrite: false })));
  const moon = new THREE.Mesh(new THREE.CircleGeometry(2.4, 32), new THREE.MeshBasicMaterial({ color: 0xf4eedc, fog: false })); moon.position.set(30, 45, -55); moon.lookAt(0, 0, 0); g.add(moon);
  const mg = glow('rgba(220,230,255,', 18); mg.position.copy(moon.position); mg.material.fog = false; g.add(mg);
  g.visible = false; return g;
}
