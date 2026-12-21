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
  return { g, plank, block, door, spot: new THREE.Vector3(0.3, 1.62, 0.6), yosefAt: new THREE.Vector3(0.6, 0, -2.1) };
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
  const table = (x, z) => { g.add(box(0.9, 0.05, 0.9, W(0xf2efe8), [x, 0.95, z], 1.04)); g.add(box(0.06, 0.75, 0.06, W(0x444444), [x, 0.57, z])); };
  table(12.5, -1); table(14.5, -3.2); table(16.5, -1.2);
  for (let i = 0; i < 9; i++) { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0 })); b.position.set(10.5 + i * 0.85, 2.6 - Math.sin(i / 8 * Math.PI) * 0.35, 0.8); g.add(b); const gl = glow('rgba(255,210,140,', 0.5); gl.position.copy(b.position); g.add(gl); }
  [[10.3, 0.8], [17.7, 0.8]].forEach(([x, z]) => g.add(box(0.1, 2.7, 0.1, W(0x5b4636), [x, 1.35, z])));
  g.add(box(8, 3, 0.3, W(0xe6dccb), [14, 1.7, -5]));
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
  for (let i = 0; i < 8; i++) { const r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + Math.random() * 0.4, 0), W(0x8f8a80)); r.position.set(4 + Math.random() * 3, 0.1, -12 + Math.random() * 24); g.add(r); }
  return { g, sea, napkin, stand,
    table: new THREE.Vector3(13.0, 1.25, 0.2), nadavAt: new THREE.Vector3(12.6, 0.2, -2.1),
    shore: new THREE.Vector3(7.2, 1.62, 1.5), water: new THREE.Vector3(3.2, 0, 1.5) };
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
  const engrave = (line, progress = 1) => {
    const x = c.getContext('2d'); x.fillStyle = '#e9e5dc'; x.fillRect(0, 0, 512, 1024);
    for (let i = 0; i < 800; i++) { x.fillStyle = `rgba(0,0,0,${Math.random() * 0.05})`; x.fillRect(Math.random() * 512, Math.random() * 1024, 3, 3); }
    x.fillStyle = '#4a4740'; x.direction = 'rtl'; x.textAlign = 'center';
    x.font = '600 64px "Frank Ruhl Libre", serif'; x.fillText('אבנר', 256, 190);
    x.font = '400 34px "Frank Ruhl Libre", serif'; x.fillText('איש יקר', 256, 250);
    if (line) { x.font = '600 50px "Frank Ruhl Libre", serif'; x.fillStyle = '#2f2c27'; const words = line.split(' '), out = []; let l = ''; for (const w of words) { const t = l ? l + ' ' + w : w; if (x.measureText(t).width > 440 && l) { out.push(l); l = w; } else l = t; } out.push(l); const shown = Math.ceil(out.length * progress); out.slice(0, shown).forEach((s, i) => x.fillText(s, 256, 380 + i * 70)); }
    tex.needsUpdate = true;
  };
  engrave('');
  // זרים ואבנים קטנות על המצבה
  for (let i = 0; i < 5; i++) g.add(box(0.06, 0.05, 0.06, W(0x9a958a), [-0.3 + i * 0.15, 0.43, -5.5]));
  return { g, engrave, stoneAt: new THREE.Vector3(0, 0, -6.2), spot: new THREE.Vector3(0, 1.62, -4.4) };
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
