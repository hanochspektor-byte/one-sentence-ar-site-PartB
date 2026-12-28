// העולם של אורי: החצר של הבית בקריית ים, 18:30, השמש שוקעת מעל הים במערב (x שלילי).
// השחקן יושב על המדרגות מול דלת המטבח (בראשית הצירים) ומסתכל אל הסירה (z שלילי).
import * as THREE from 'three';
import { toon, outline } from './people.js';

const box = (w, h, d, mat, pos, ol = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(...pos); if (ol) outline(m, ol); return m; };
const canvasTex = (w, h, draw, rep) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; };
export { box, canvasTex };
export function glow(color, size) {
  const t = canvasTex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color + '1)'); g.addColorStop(0.3, color + '0.4)'); g.addColorStop(1, color + '0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false })); s.scale.setScalar(size); return s;
}

export function buildWorld(scene) {
  const W = { tappables: [] }, E = new THREE.Group(), Y = new THREE.Group(); scene.add(E, Y); W.env = E; W.yard = Y;
  scene.background = new THREE.Color(0x8c6f7a);
  scene.fog = new THREE.Fog(0xc99a86, 18, 70);
  W.hemi = new THREE.HemisphereLight(0xffd9c4, 0x6a4a35, 1.25); E.add(W.hemi);
  const sun = new THREE.DirectionalLight(0xffb070, 2.6); sun.position.set(-10, 4, -2); E.add(sun); W.sun = sun;

  // ---------- שמיים ----------
  const skyT = canvasTex(1024, 512, (x, w, h) => {
    for (let i = 0; i < w; i++) {
      const a = i / w * Math.PI * 2, west = Math.pow(Math.max(0, Math.cos(a)), 1.5);
      const g = x.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, `rgb(${46 + 30 * west},${54 + 20 * west},${102 - 20 * west})`);
      g.addColorStop(0.3, `rgb(${120 + 70 * west},${104 + 40 * west},${150 - 30 * west})`);
      g.addColorStop(0.47, `rgb(${226 + 29 * west},${150 + 60 * west},${128 - 10 * west})`);
      g.addColorStop(0.5, `rgb(${240},${180 + 30 * west},${140})`);
      g.addColorStop(1, '#c99a86');
      x.fillStyle = g; x.fillRect(i, 0, 1, h);
    }
  });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 24), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false }));
  E.add(sky); W.sky = sky; // u=0 -> +x בטקסטורה; מסובבים כך שהשקיעה במערב
  sky.rotation.y = Math.PI;
  const sunS = glow('rgba(255,215,150,', 26); sunS.position.set(-80, 4, -6); E.add(sunS); W.sunS = sunS;
  const sunD = new THREE.Mesh(new THREE.CircleGeometry(3.2, 32), new THREE.MeshBasicMaterial({ color: 0xffe2a8, fog: false })); sunD.position.set(-82, 3, -6); sunD.lookAt(0, 3, -6); E.add(sunD); W.sunD = sunD;
  // עננים ורודים
  for (let i = 0; i < 9; i++) {
    const t = canvasTex(256, 96, (x) => { for (let k = 0; k < 26; k++) { const u = Math.random(), cx = 30 + u * 196, cy = 58 - Math.sin(u * Math.PI) * 26 * Math.random(), r = 14 + Math.sin(u * Math.PI) * 24 * (0.5 + Math.random() * 0.5), g = x.createRadialGradient(cx, cy - r * 0.3, 0, cx, cy, r); g.addColorStop(0, 'rgba(255,226,208,.55)'); g.addColorStop(0.55, 'rgba(255,196,176,.3)'); g.addColorStop(1, 'rgba(240,160,150,0)'); x.fillStyle = g; x.fillRect(cx - r, cy - r, r * 2, r * 2); } });
    const c = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, opacity: 0.75, fog: false, depthWrite: false }));
    const a = Math.PI + (Math.random() - 0.5) * 2.4; c.position.set(Math.cos(a) * 75, 18 + Math.random() * 16, Math.sin(a) * 75); c.scale.set(28, 10, 1); E.add(c); (W.clouds ||= []).push(c);
  }
  // הים, 600 מטר מערבה: פס אופק מנצנץ בין הבתים
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), new THREE.MeshBasicMaterial({ color: 0x6f7fa3, fog: false }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(-262, 0.3, 0); E.add(sea); W.seaFar = sea;
  const shimmer = glow('rgba(255,200,140,', 30); shimmer.scale.set(60, 3, 1); shimmer.position.set(-82, 0.8, -6); E.add(shimmer); W.shimmer = shimmer;

  // ---------- קרקע ----------
  const dirt = canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#9b7f5f'; x.fillRect(0, 0, w, h); for (let i = 0; i < 3500; i++) { const g = Math.random() < 0.35; x.fillStyle = g ? `rgba(${90 + Math.random() * 30},${120 + Math.random() * 30},${60},0.5)` : `rgba(${130 + Math.random() * 50},${105 + Math.random() * 30},${75},0.45)`; x.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 6, 2 + Math.random() * 6); } }, [5, 5]);
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshLambertMaterial({ color: 0xffe2c4, map: dirt })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0, -4.3); Y.add(yard);
  const asph = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.MeshLambertMaterial({ color: 0x6d625e })); asph.rotation.x = -Math.PI / 2; asph.position.y = -0.02; Y.add(asph);
  // שביל בטון מהמדרגות לסירה
  const tileM = toon(0xbdb3a3);
  for (let i = 0; i < 5; i++) Y.add(box(0.7, 0.03, 0.5, tileM, [0.1 * Math.sin(i), 0.015, -0.6 - i * 0.65]));

  // ---------- הבית: קיר, דלת, מדרגות, חלון המטבח ----------
  const wallM = toon(0xe3d3b8), trimM = toon(0x7d5a3c);
  Y.add(box(13, 3.4, 0.3, wallM, [0, 1.7, 1.05]));
  Y.add(box(13.2, 0.15, 0.5, toon(0xb98b65), [0, 3.45, 1.0]));
  Y.add(box(0.95, 2.05, 0.06, toon(0x5f7f8f), [0, 1.03, 0.88], 1.02)); // דלת
  Y.add(box(0.06, 0.04, 0.06, toon(0xd8b25a), [0.36, 1.0, 0.84]));
  [[0, 0.11, 0.55, 1.4, 0.22, 0.7], [0, 0.32, 0.67, 1.3, 0.2, 0.46], [0, 0.52, 0.8, 1.2, 0.2, 0.2]].forEach(([x, y, z, w, h, d]) => Y.add(box(w, h, d, toon(0xb8aea0), [x, y, z], 1.01)));
  // חלון המטבח, מואר. אמא בפנים
  const win = new THREE.Group(); win.position.set(2.4, 1.65, 0.89); Y.add(win);
  win.add(box(1.3, 1.0, 0.04, new THREE.MeshBasicMaterial({ color: 0xffc77a }), [0, 0, 0]));
  win.add(box(1.42, 0.08, 0.12, trimM, [0, 0.54, -0.02], 1.02), box(1.42, 0.1, 0.2, trimM, [0, -0.54, -0.05], 1.02), box(0.06, 1.0, 0.06, trimM, [0, 0, -0.02]));
  const wl = new THREE.PointLight(0xffb066, 1.6, 4, 1.6); wl.position.set(2.4, 1.6, 0.4); Y.add(wl); W.winLight = wl;
  const wg = glow('rgba(255,190,110,', 1.9); wg.material.opacity = 0.6; wg.position.set(2.4, 1.65, 0.7); Y.add(wg); W.winGlow = wg;
  W.kitchenWindow = win;
  // בוגנוויליה על הקיר
  const bou = toon(0xd94f8f), leaf = toon(0x4f7a3a);
  for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.07 + Math.random() * 0.07, 1), i % 3 ? bou : leaf); const t = Math.random(); m.position.set(-4.2 + t * 2.4 + Math.random() * 0.3, 1.2 + Math.sin(t * 3) * 0.9 + Math.random() * 1.2, 0.86 - Math.random() * 0.12); m.userData.old = 'green'; Y.add(m); }
  // עציצים על המדרגות, כיסא פלסטיק לבן
  [[-0.85, 0.82], [0.85, 0.65]].forEach(([x, z]) => { Y.add(box(0.25, 0.25, 0.25, toon(0xc0643f), [x, 0.12, z], 1.04)); const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), leaf); p.position.set(x, 0.38, z); p.userData.old = 'green'; Y.add(p); });
  const chair = new THREE.Group(), white = toon(0xf2f0ea); chair.add(box(0.45, 0.05, 0.45, white, [0, 0.42, 0], 1.04), box(0.45, 0.45, 0.05, white, [0, 0.66, -0.2], 1.04)); [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].forEach(([x, z]) => chair.add(box(0.04, 0.42, 0.04, white, [x, 0.21, z]))); chair.position.set(1.7, 0, -0.5); chair.rotation.y = -0.6; Y.add(chair);

  // ---------- הסירה ----------
  W.boat = makeBoat(); W.boat.position.set(0, 0, -4.2); Y.add(W.boat);
  // מנורת עבודה של אבא
  const lamp = new THREE.Group(), wood = toon(0x6b4a33);
  lamp.add(box(0.06, 2.2, 0.06, wood, [0, 1.1, 0], 1.04), box(0.7, 0.05, 0.05, wood, [-0.33, 2.17, 0], 1.04));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xfff0c8 })); bulb.position.set(-0.65, 1.95, 0); lamp.add(bulb);
  const bg = glow('rgba(255,205,130,', 1.4); bg.position.copy(bulb.position); lamp.add(bg);
  const bl = new THREE.PointLight(0xffb96b, 4, 7, 1.5); bl.position.copy(bulb.position); lamp.add(bl);
  lamp.position.set(1.9, 0, -5.0); Y.add(lamp); W.lamp = { light: bl, glow: bg };
  // פינת עבודה: סוס עבודה, קרשים, ארגז כלים
  const bench = new THREE.Group(), w2 = toon(0xc99b6a);
  bench.add(box(1.0, 0.06, 0.12, wood, [0, 0.66, 0], 1.04), box(1.3, 0.03, 0.18, w2, [0.1, 0.7, 0], 1.04));
  [[-0.4, 1], [-0.4, -1], [0.4, 1], [0.4, -1]].forEach(([x, s]) => { const l = box(0.05, 0.7, 0.05, wood, [x, 0.33, 0.12 * s]); l.rotation.x = 0.2 * s; bench.add(l); });
  for (let i = 0; i < 3; i++) { const p = box(1.5, 0.03, 0.16, i % 2 ? w2 : wood, [0.2, 0.015 + i * 0.03, 0.5 + i * 0.05], 1.03); p.rotation.y = -0.1 + i * 0.08; bench.add(p); }
  bench.add(box(0.45, 0.2, 0.22, toon(0xb33a2c), [-0.8, 0.1, 0.35], 1.04));
  bench.position.set(-2.7, 0, -5.4); bench.rotation.y = 0.3; Y.add(bench);

  // ---------- עץ לימון, חבל כביסה עם החולצות של אבא ----------
  const tree = new THREE.Group();
  { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.5, 8), wood); tr.position.y = 0.75; tr.userData.old = 'green'; tree.add(tr); }
  [[0, 1.9, 0, 0.9], [0.5, 1.6, 0.2, 0.6], [-0.45, 1.7, -0.1, 0.65], [0.1, 2.4, -0.2, 0.55]].forEach(([x, y, z, r]) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), toon(0x5d8a3e)); c.position.set(x, y, z); c.userData.old = 'green'; tree.add(c); });
  for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), toon(0xf3d23c)); const a = Math.random() * 6.28, r = 0.75 + Math.random() * 0.2; l.position.set(Math.cos(a) * r * 0.9, 1.5 + Math.random() * 0.9, Math.sin(a) * r * 0.9); tree.add(l); }
  tree.position.set(-4.2, 0, -1.6); Y.add(tree);
  const poleM = toon(0x8d8d8d), p1 = new THREE.Vector3(3.6, 1.8, -1.2), p2 = new THREE.Vector3(5.2, 1.8, -6.5);
  [p1, p2].forEach(p => Y.add(box(0.05, 1.8, 0.05, poleM, [p.x, 0.9, p.z])));
  const line = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, p1.distanceTo(p2), 4), new THREE.MeshBasicMaterial({ color: 0x333333 }));
  line.position.copy(p1).lerp(p2, 0.5); line.lookAt(p2); line.rotateX(Math.PI / 2); Y.add(line);
  const shirts = [0x7fa7c9, 0xe8e2d4, 0x6d8f5e, 0xc9a27f];
  W.laundry = [];
  shirts.forEach((c, i) => { const s = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.6, 2, 3), toon(c, { side: THREE.DoubleSide })); s.position.copy(p1).lerp(p2, 0.18 + i * 0.2); s.position.y -= 0.32; s.lookAt(s.position.clone().add(new THREE.Vector3(1, 0, 0.3))); Y.add(s); W.laundry.push(s); });

  // ---------- גדר, שער לרחוב (מערב, לים) ושער צפוני ----------
  const fenceM = toon(0xd8d0c2), fenceG = new THREE.BoxGeometry(0.12, 1.4, 0.12);
  const wallSeg = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1); const m = box(len, 1.3, 0.18, fenceM, [(x1 + x2) / 2, 0.65, (z1 + z2) / 2], 1.01); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); Y.add(m); };
  wallSeg(-6.5, 0.9, -6.5, -3.2); wallSeg(-6.5, -4.6, -6.5, -9.8); // מערב, עם פתח
  wallSeg(-6.5, -9.8, 2.2, -9.8); wallSeg(3.6, -9.8, 6.5, -9.8); // צפון, עם פתח
  wallSeg(6.5, -9.8, 6.5, 0.9);
  // חתול ישן על הגדר
  const cat = new THREE.Group(), catM = toon(0xe0a25c);
  const cb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), catM); cb.scale.set(1.4, 0.8, 1); outline(cb, 1.06); cat.add(cb);
  const ch = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 10), catM); ch.position.set(0.22, 0.05, 0); outline(ch, 1.06); cat.add(ch);
  [0.03, -0.03].forEach(z => { const e = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.07, 4), catM); e.position.set(0.24, 0.14, z * 2); cat.add(e); });
  const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.025, 0.25, 3, 6), catM); tail.position.set(-0.25, -0.02, 0.05); tail.rotation.z = 1.3; cat.add(tail);
  cat.position.set(6.5, 1.42, -3); cat.rotation.y = Math.PI / 2; Y.add(cat); W.catTail = tail;

  // ---------- הרחוב: שיכונים, עמודי חשמל, דקלים ----------
  const blockCols = [0xd9c6a5, 0xcbb9a0, 0xe0cfb3, 0xc4b49c];
  const winT = canvasTex(128, 256, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) { const lit = Math.random() < 0.35; x.fillStyle = lit ? '#ffc977' : '#6b6f86'; x.fillRect(10 + c * 30, 12 + r * 31, 18, 18); x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(6 + c * 30, 32 + r * 31, 26, 3); } });
  const addBlock = (x, z, w, d, h, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [toon(blockCols[Math.abs(Math.round(x + z)) % 4]), toon(blockCols[1]), toon(0x9b8f80), toon(0x9b8f80), toon(0xffffff, { map: winT }), toon(0xffffff, { map: winT })]); m.position.set(x, h / 2, z); m.rotation.y = ry; Y.add(m); };
  for (let i = 0; i < 6; i++) addBlock(-14 + i * 6.5, -27, 4.5, 4, 5 + (i % 3) * 2, 0);
  for (let i = 0; i < 4; i++) addBlock(22, -16 + i * 7, 4, 5, 6 + (i % 2) * 2, Math.PI / 2);
  for (let i = 0; i < 3; i++) addBlock(-16, -18 + i * 6.5, 4, 4, 4, Math.PI / 2); // מערב: נמוכים, כדי שהים ייראה
  const poleWood = toon(0x5b4636);
  [[-8, -11], [4, -11.5], [12, -11.5]].forEach(([x, z]) => { Y.add(box(0.14, 6, 0.14, poleWood, [x, 3, z])); Y.add(box(1.2, 0.08, 0.08, poleWood, [x, 5.6, z])); });
  // דקל: גזע מעוקל וכפות שנופלות, עם שוליים משוננים
  const frondT = canvasTex(128, 512, (x) => { x.strokeStyle = '#6f8f3f'; x.lineWidth = 7; x.beginPath(); x.moveTo(64, 0); x.lineTo(64, 512); x.stroke(); for (let i = 0; i < 46; i++) { const y = 500 - i * 10.6, L = 60 * Math.sin(Math.PI * Math.min(1, 0.12 + i / 52)); for (const s of [-1, 1]) { x.strokeStyle = i % 3 ? '#5f8a3a' : '#7fa348'; x.lineWidth = 6; x.beginPath(); x.moveTo(64, y); x.quadraticCurveTo(64 + s * L * 0.6, y - 10, 64 + s * L, y - 34); x.stroke(); } } });
  const frondG = new THREE.PlaneGeometry(0.95, 2.7, 2, 8); frondG.translate(0, 1.35, 0); { const p = frondG.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i), a = y * 0.62; p.setXYZ(i, p.getX(i), Math.sin(a * 0.9) * 1.25, y * 0.86 - Math.abs(p.getX(i)) * 0.0); p.setY(i, Math.sin(a) * 1.0 - y * 0.32 - Math.abs(p.getX(i)) * 0.5); } frondG.computeVertexNormals(); }
  const frondM = new THREE.MeshLambertMaterial({ map: frondT, alphaTest: 0.4, side: THREE.DoubleSide }), trunkM = toon(0x8a6a48);
  const palm = (x, z) => { const g = new THREE.Group(), H = 4.6 + Math.random(); for (let k = 0; k < 6; k++) { const s = new THREE.Mesh(new THREE.CylinderGeometry(0.15 - k * 0.008, 0.19 - k * 0.012, H / 6 + 0.02, 8), trunkM); s.position.set(Math.pow(k / 6, 2) * 0.45, H * (k + 0.5) / 6, 0); g.add(s); } const top = Math.pow(5.4 / 6, 2) * 0.45; const fr = new THREE.InstancedMesh(frondG, frondM, 12), d = new THREE.Object3D(); for (let k = 0; k < 12; k++) { d.position.set(top, H, 0); d.rotation.set(k % 2 ? 0.25 : -0.12, k / 12 * Math.PI * 2, 0, 'YXZ'); d.updateMatrix(); fr.setMatrixAt(k, d.matrix); } g.add(fr); g.position.set(x, 0, z); g.rotation.y = Math.random() * 6; Y.add(g); };
  palm(-9.5, -7); palm(9, -4); palm(-10, 2.5); palm(8.5, -12); palm(-3, -14);
  const bushM = [toon(0x557f3c), toon(0x4a7036), toon(0x6a8f45)];
  for (let i = 0; i < 40; i++) { const a = Math.random(), x = -12 + a * 26, z = -11 - Math.random() * 5; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + Math.random() * 1.2, 1), bushM[i % 3]); b.position.set(x, 0.6 + Math.random() * 1.5, z); b.scale.y = 0.8 + Math.random() * 0.8; b.userData.old = 'green'; Y.add(b); }
  for (let i = 0; i < 20; i++) { const z = -10 + Math.random() * 12, x = 8 + Math.random() * 4; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + Math.random(), 1), bushM[i % 3]); b.position.set(x, 0.7 + Math.random() * 1.2, z); b.userData.old = 'green'; Y.add(b); }

  // ---------- שלטים ומקומות: לאן אפשר ללכת ----------
  W.spots = {
    yosef: new THREE.Vector3(2.9, 0, -10.6), // שער צפוני: 2 רחובות עד הנגרייה
    nadav: new THREE.Vector3(-7.4, 0, -3.9), // שער מערבי: הדרך לחוף ולמסעדה
    mom: new THREE.Vector3(2.4, 0, 1.5), // בתוך המטבח, מאחורי החלון
    dana: new THREE.Vector3(0.45, 0.63, 0.6), // הטלפון שנשאר על המדרגה
  };
  const sign = (text, pos, ry) => { const t = canvasTex(512, 160, (x) => { x.fillStyle = '#2f5d8a'; x.beginPath(); x.roundRect(6, 6, 500, 148, 18); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#fff'; x.font = '600 56px Heebo'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 82); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.4), toon(0xffffff, { map: t })); m.position.copy(pos); m.rotation.y = ry; Y.add(m); Y.add(box(0.05, pos.y, 0.05, poleM, [pos.x, pos.y / 2 - 0.2, pos.z - 0.02])); };
  sign('← לחוף · 600 מ׳', new THREE.Vector3(-7.2, 2.1, -5.0), Math.PI / 2);
  sign('רחוב הנגרים', new THREE.Vector3(4.2, 2.1, -10.2), 0);

  return W;
}

// ---------- הסירה של אבא ----------
function plankTex() {
  return canvasTex(1024, 256, (x) => {
    for (let i = 0; i < 9; i++) { x.fillStyle = `hsl(30,${45 + Math.random() * 10}%,${60 + Math.random() * 8}%)`; x.fillRect(0, i * 28.4, 1024, 28.4); x.fillStyle = 'rgba(70,40,20,0.5)'; x.fillRect(0, i * 28.4, 1024, 2); }
    x.strokeStyle = 'rgba(45,40,35,0.55)'; x.lineWidth = 2;
    for (let i = 0; i < 19; i++) { const xx = 300 + i * 9 + (i % 5 === 4 ? 6 : 0); x.beginPath(); if (i % 5 === 4) { x.moveTo(xx - 40, 150); x.lineTo(xx + 2, 128); } else { x.moveTo(xx, 152); x.lineTo(xx + 2, 128); } x.stroke(); }
  });
}
function makeBoat() {
  const L = 3.2, B = 1.15, H = 0.55, NU = 40, NV = 16, pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU * 2 - 1, v = j / NV * 2 - 1;
    const half = B / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 2.2)), 0.55) * (u < 0 ? 1 - 0.18 * u * u : 1);
    const y = H - H * Math.pow(1 - v * v, 0.75) * (1 - 0.35 * u * u) + 0.1 * u * u;
    pos.push(u * L / 2, y, v * half); uv.push(u * 0.5 + 0.5, v * 0.5 + 0.5);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const a = i * (NV + 1) + j, b = a + NV + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  const boat = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.24; boat.add(body);
  const hull = new THREE.Mesh(g, toon(0xffffff, { map: plankTex(), side: THREE.DoubleSide })); body.add(hull);
  const dark = toon(0x9c7348);
  [[0.2, 0.75], [-1.15, 0.6]].forEach(([x, w]) => body.add(box(0.22, 0.04, w, dark, [x, H - 0.1, 0], 1.04)));
  const rim = []; for (let i = 0; i <= NU; i++) { const k = i * (NV + 1); rim.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  for (let i = NU; i >= 0; i--) { const k = i * (NV + 1) + NV; rim.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 160, 0.025, 6, true), dark));
  const blockM = toon(0x9a9893);
  [[-0.85, -0.3], [-0.85, 0.3], [0.85, -0.3], [0.85, 0.3]].forEach(([x, z]) => boat.add(box(0.45, 0.24, 0.22, blockM, [x, 0.12, z], 1.04)));
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.scale.set(2, 0.8, 1); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; boat.add(sh);
  // ברזנט כחול
  const tg = new THREE.PlaneGeometry(L * 1.08, B * 1.6, 40, 20); tg.rotateX(-Math.PI / 2);
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.abs(z) / (B / 2), e = Math.abs(x) / (L / 2); let y = H + 0.07 + 0.02 * Math.sin(x * 5 + z * 9); if (d > 0.8) y -= (d - 0.8) * 1.1; if (e > 0.9) y -= (e - 0.9) * 1.6; p.setY(i, y); }
  tg.computeVertexNormals(); tg.userData.base = p.array.slice();
  const tarp = new THREE.Mesh(tg, toon(0x2f62b0, { side: THREE.DoubleSide, transparent: true })); body.add(tarp);
  boat.userData = { tarp, hull };
  return boat;
}
