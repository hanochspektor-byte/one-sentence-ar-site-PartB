// העולם של אורי: החצר של הבית בקריית ים, 18:30, השמש שוקעת מעל הים במערב (x שלילי).
// השחקן יושב על המדרגות מול דלת המטבח (בראשית הצירים) ומסתכל אל הסירה (z שלילי).
import * as THREE from 'three';
import { toon, outline } from './people.js';
import { makeCloud, makeSun, skyBoards } from './craft.js';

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
  skyBoards(sky.material); E.add(sky); W.sky = sky; // u=0 -> +x בטקסטורה; מסובבים כך שהשקיעה במערב
  sky.rotation.y = Math.PI;
  const sunS = glow('rgba(255,190,110,', 24); sunS.position.set(-80, 4, -6); E.add(sunS); W.sunS = sunS;
  const sunD = makeSun(); sunD.position.set(-82, 5, -6); sunD.rotation.y = Math.PI / 2; E.add(sunD); W.sunD = sunD;
  // עננים ורודים
  for (let i = 0; i < 7; i++) { const c = makeCloud(i), a = Math.PI + (i / 6 - 0.5) * 2.5; c.position.set(Math.cos(a) * (62 + i % 3 * 6), 13 + (i * 5 % 4) * 5.5, Math.sin(a) * 62); c.scale.setScalar(1.05 + (i % 3) * 0.25); c.rotation.y = Math.PI / 2 - (a - Math.PI) * 0.9; E.add(c); (W.clouds ||= []).push(c); }
  // הים, 600 מטר מערבה: פס אופק מנצנץ בין הבתים
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(400, 120), new THREE.MeshBasicMaterial({ color: 0x6d8f8f, fog: false }));
  sea.rotation.x = -Math.PI / 2; sea.position.set(-262, 0.3, 0); E.add(sea); W.seaFar = sea;
  const shimmer = glow('rgba(255,200,140,', 30); shimmer.scale.set(60, 3, 1); shimmer.position.set(-82, 0.8, -6); E.add(shimmer); W.shimmer = shimmer;

  // ---------- קרקע ----------
  // דשא ליד הבית שמתמזג בחול ככל שמתקרבים לים (מערב = שמאל בטקסטורה)
  const dirt = canvasTex(1024, 512, (x, w, h) => {
    const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#d9bd8b'); g.addColorStop(0.2, '#d2b583'); g.addColorStop(0.48, '#8d9350'); g.addColorStop(1, '#6f8a42'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 22000; i++) { const px = Math.random() * w, py = Math.random() * h, grassy = Math.random() < Math.min(1, Math.max(0, (px / w - 0.18) * 2.6)); // כתמים: הגבול בין הדשא לחול לא ישר
      x.fillStyle = grassy ? `rgba(${75 + Math.random() * 45},${112 + Math.random() * 40},52,0.55)` : `rgba(${205 + Math.random() * 40},${178 + Math.random() * 35},${120 + Math.random() * 30},0.55)`; x.beginPath(); x.ellipse(px, py, 1 + Math.random() * 1.4, 2 + Math.random() * 4, Math.random() - 0.5, 0, 7); x.fill(); }
  });
  const yard = new THREE.Mesh(new THREE.PlaneGeometry(13, 11), new THREE.MeshLambertMaterial({ color: 0xfff1dc, map: dirt, userData: { raw: true } })); yard.rotation.x = -Math.PI / 2; yard.position.set(0, 0, -4.3); Y.add(yard);
  const asph = new THREE.Mesh(new THREE.PlaneGeometry(300, 300, 24, 24), new THREE.MeshLambertMaterial({ color: 0x6d625e })); asph.rotation.x = -Math.PI / 2; asph.position.y = -0.02; Y.add(asph);
  { const sand = canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#d9bd8b'; x.fillRect(0, 0, w, h); for (let i = 0; i < 2500; i++) { x.fillStyle = Math.random() < 0.5 ? 'rgba(255,235,190,0.6)' : 'rgba(150,115,70,0.35)'; x.fillRect(Math.random() * w, Math.random() * h, 2, 2); } }, [5, 20]);
    const flat = (wd, d, m, x, y, z) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(wd, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); Y.add(p); return p; };
    flat(9, 40, new THREE.MeshLambertMaterial({ color: 0xfff1dc, map: sand, userData: { raw: true } }), -11, -0.006, -4);
    W.seaNear = flat(60, 90, new THREE.MeshBasicMaterial({ color: 0x6d8f8f }), -45.4, 0.004, -4);
    W.foam = flat(0.35, 60, new THREE.MeshBasicMaterial({ color: 0xf4efe4, transparent: true, opacity: 0.8 }), -15.5, 0.012, -4); }
  // שביל בטון מהמדרגות לסירה
  const tileM = toon(0xbdb3a3);
  for (let i = 0; i < 5; i++) Y.add(box(0.7, 0.03, 0.5, tileM, [0.1 * Math.sin(i), 0.015, -0.6 - i * 0.65]));

  // ---------- הבית: קיר, דלת, מדרגות, חלון המטבח ----------
  const wallM = toon(0xe3d3b8), trimM = toon(0x7d5a3c);
  Y.add(box(13, 3.4, 0.3, wallM, [0, 1.7, 1.05]));
  Y.add(box(13.2, 0.15, 0.5, toon(0xb98b65), [0, 3.45, 1.0]));
  // חצי צריף: קרשים עומדים, כל אחד בגוון אחר, וגג פח
  { const tones = [0xc99b6a, 0xbf8f5e, 0xd4ab7c, 0xb6875a].map(c => toon(c)); for (let i = 0; i < 43; i++) Y.add(box(0.27, 3.36, 0.012, tones[(i * 7) % 4], [-6.3 + i * 0.3, 1.7, 0.898]));
    const tin = [toon(0x9aa0a0, { metalness: 0.3 }), toon(0x8a5a44)]; for (let i = 0; i < 44; i++) { const t = box(0.29, 0.05, 0.75, tin[i % 9 === 4 ? 1 : 0], [-6.45 + i * 0.3, 3.56 + (i % 2) * 0.025, 0.85]); t.rotation.x = -0.18; Y.add(t); } }
  Y.add(box(0.95, 2.05, 0.06, toon(0xa8553a), [0, 1.03, 0.88], 1.02)); // דלת
  Y.add(box(0.06, 0.04, 0.06, toon(0xd8b25a), [0.36, 1.0, 0.84]));
  [[0, 0.11, 0.55, 1.4, 0.22, 0.7], [0, 0.32, 0.67, 1.3, 0.2, 0.46], [0, 0.52, 0.8, 1.2, 0.2, 0.2]].forEach(([x, y, z, w, h, d]) => Y.add(box(w, h, d, toon(0xb8aea0), [x, y, z], 1.01)));
  // חלון המטבח, מואר. אמא בפנים
  const win = new THREE.Group(); win.position.set(2.4, 1.65, 0.89); Y.add(win);
  win.add(box(1.3, 1.0, 0.04, new THREE.MeshBasicMaterial({ color: 0xffc77a, toneMapped: false }), [0, 0, 0]));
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
  W.shed = makeShed(); Y.add(W.shed);
  // מנורת עבודה של אבא
  const lamp = new THREE.Group(), wood = toon(0x6b4a33);
  lamp.add(box(0.06, 2.2, 0.06, wood, [0, 1.1, 0], 1.04), box(0.7, 0.05, 0.05, wood, [-0.33, 2.17, 0], 1.04));
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.05, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe9b8, toneMapped: false })); bulb.position.set(-0.65, 1.95, 0); lamp.add(bulb);
  const bg = glow('rgba(255,205,130,', 1.4); bg.position.copy(bulb.position); lamp.add(bg);
  const bl = new THREE.PointLight(0xffb96b, 4, 7, 1.5); bl.position.copy(bulb.position); lamp.add(bl);
  lamp.position.set(1.9, 0, -5.0); Y.add(lamp); W.lamp = { light: bl, glow: bg };
  // פינת עבודה: סוס עבודה, קרשים, ארגז כלים
  const bench = new THREE.Group(), w2 = toon(0xc99b6a);
  bench.add(box(1.0, 0.06, 0.12, wood, [0, 0.66, 0], 1.04), box(1.3, 0.03, 0.18, w2, [0.1, 0.7, 0], 1.04));
  [[-0.4, 1], [-0.4, -1], [0.4, 1], [0.4, -1]].forEach(([x, s]) => { const l = box(0.05, 0.7, 0.05, wood, [x, 0.33, 0.12 * s]); l.rotation.x = 0.2 * s; bench.add(l); });
  for (let i = 0; i < 3; i++) { const p = box(1.5, 0.03, 0.16, i % 2 ? w2 : wood, [0.2, 0.015 + i * 0.03, 0.5 + i * 0.05], 1.03); p.rotation.y = -0.1 + i * 0.08; bench.add(p); }
  bench.add(box(0.45, 0.2, 0.22, toon(0xb33a2c), [-0.8, 0.1, 0.35], 1.04));
  bench.position.set(-3.3, 0, -5.4); bench.rotation.y = 0.3; Y.add(bench);

  // ---------- עץ לימון, חבל כביסה עם החולצות של אבא ----------
  const tree = new THREE.Group();
  { const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.13, 1.5, 8), wood); tr.position.y = 0.75; tr.userData.old = 'green'; tree.add(tr); }
  [[0, 1.9, 0, 0.9], [0.5, 1.6, 0.2, 0.6], [-0.45, 1.7, -0.1, 0.65], [0.1, 2.4, -0.2, 0.55]].forEach(([x, y, z, r]) => { const c = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), toon(0x5d8a3e)); c.position.set(x, y, z); c.userData.old = 'green'; tree.add(c); });
  for (let i = 0; i < 14; i++) { const l = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), toon(0xf3d23c)); const a = Math.random() * 6.28, r = 0.75 + Math.random() * 0.2; l.position.set(Math.cos(a) * r * 0.9, 1.5 + Math.random() * 0.9, Math.sin(a) * r * 0.9); tree.add(l); }
  tree.position.set(-4.2, 0, -1.6); Y.add(tree);
  // קולב עץ על הגדר המזרחית, ועליו החולצות של אבא (סופרים אותן בשביל המנעול)
  const poleM = toon(0x8d8d8d), peg = toon(0x6b4a33), rack = new THREE.Group();
  rack.add(box(0.07, 0.07, 2.95, peg, [6.37, 1.68, -3.88], 1.04), box(0.07, 1.72, 0.07, peg, [6.37, 0.86, -2.42], 1.04), box(0.07, 1.72, 0.07, peg, [6.37, 0.86, -5.34], 1.04));
  const half = [[0.07, 0.3], [0.16, 0.3], [0.29, 0.17], [0.21, 0.08], [0.15, 0.13], [0.16, -0.3]], cut = new THREE.Shape(); // צללית של חולצה, מגולפת בעץ
  cut.moveTo(0, 0.25); half.forEach(([x, y]) => cut.lineTo(x, y)); [...half].reverse().forEach(([x, y]) => cut.lineTo(-x, y)); cut.lineTo(0, 0.25);
  const shirtG = new THREE.ExtrudeGeometry(cut, { depth: 0.025, bevelEnabled: false });
  const shirts = [0x2f6fb4, 0xefe6d4, 0x8a9a5a, 0xd9a441]; // הכחולה: של אבא
  W.laundry = [];
  shirts.forEach((c, i) => { const s = new THREE.Mesh(shirtG, toon(c)); s.position.set(6.34, 1.36, -2.95 - i * 0.62); s.rotation.order = 'YXZ'; s.rotation.y = -Math.PI / 2; rack.add(s, box(0.11, 0.035, 0.035, peg, [6.33, 1.66, s.position.z])); W.laundry.push(s); });
  Y.add(rack);

  W.puddles = new THREE.Group(); Y.add(W.puddles); W.puddles.visible = false;
  { const water = new THREE.MeshBasicMaterial({ color: 0x34487a, transparent: true, opacity: 0.55, depthWrite: false }), shine = new THREE.MeshBasicMaterial({ color: 0xa9bce8, transparent: true, opacity: 0.45, depthWrite: false });
    [[0.9, -1.5, 0.42], [-1.1, -2.2, 0.3], [2.6, -3.0, 0.55], [-3.0, -3.6, 0.4], [3.4, -6.4, 0.35], [-0.3, -0.9, 0.2]].forEach(([x, z, r]) => { const p = new THREE.Mesh(new THREE.CircleGeometry(r, 18), water); p.rotation.x = -Math.PI / 2; p.scale.y = 0.6; p.position.set(x, 0.035, z); const h = new THREE.Mesh(new THREE.CircleGeometry(r * 0.3, 12), shine); h.position.set(-r * 0.3, r * 0.35, 0.002); h.scale.y = 0.5; p.add(h); W.puddles.add(p); }); }
  // מרק קובה על אדן החלון של אמא
  { const pot = new THREE.Group(); pot.position.set(1.95, 1.11, 0.74); const m = toon(0x8f2f26), c = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.11, 0.17, 18), m); c.position.y = 0.085; const soup = new THREE.Mesh(new THREE.CircleGeometry(0.115, 18), toon(0xc8571f)); soup.rotation.x = -Math.PI / 2; soup.position.y = 0.172;
    pot.add(c, soup, box(0.34, 0.025, 0.035, m, [0, 0.14, 0])); W.steam = [0, 1, 2].map(i => { const s = glow('rgba(255,244,230,', 0.16); s.material.opacity = 0.25; s.position.y = 0.26 + i * 0.1; pot.add(s); return s; }); Y.add(pot); }
  // ---------- גדר, שער לרחוב (מערב, לים) ושער צפוני ----------
  const fenceM = toon(0xd8d0c2), fenceG = new THREE.BoxGeometry(0.12, 1.4, 0.12);
  const wallSeg = (x1, z1, x2, z2) => { const len = Math.hypot(x2 - x1, z2 - z1); const m = box(len, 1.3, 0.18, fenceM, [(x1 + x2) / 2, 0.65, (z1 + z2) / 2], 1.01); m.rotation.y = -Math.atan2(z2 - z1, x2 - x1); Y.add(m); };
  [0.6, -0.9, -2.4, -3.1, -4.7, -6.2, -7.7, -9.2].forEach((z, i) => Y.add(box(0.09, i % 2 ? 0.42 : 0.55, 0.09, toon(0x8a6f55), [-6.5, 0.22, z], 1.04))); // מערב: רק עמודים נמוכים, הים מעבר להם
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
  const addBlock = (x, z, w, d, h, ry) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [toon(blockCols[Math.abs(Math.round(x + z)) % 4], { board: 0 }), toon(blockCols[1], { board: 0 }), toon(0x9b8f80), toon(0x9b8f80), toon(0xe9d6b4, { map: winT, board: 0 }), toon(0xe9d6b4, { map: winT, board: 0 })]); m.position.set(x, h / 2, z); m.rotation.y = ry; Y.add(m); };
  for (let i = 0; i < 6; i++) addBlock(-14 + i * 6.5, -27, 4.5, 4, 5 + (i % 3) * 2, 0);
  for (let i = 0; i < 4; i++) addBlock(22, -16 + i * 7, 4, 5, 6 + (i % 2) * 2, Math.PI / 2);
  const poleWood = toon(0x5b4636);
  [[-8, -11], [4, -11.5], [12, -11.5]].forEach(([x, z]) => { Y.add(box(0.14, 6, 0.14, poleWood, [x, 3, z])); Y.add(box(1.2, 0.08, 0.08, poleWood, [x, 5.6, z])); });
  const bushM = [toon(0x557f3c), toon(0x4a7036), toon(0x6a8f45)];
  for (let i = 0; i < 40; i++) { const a = Math.random(), x = -6 + a * 20, z = -11 - Math.random() * 5; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + Math.random() * 1.2, 1), bushM[i % 3]); b.position.set(x, 0.6 + Math.random() * 1.5, z); b.scale.y = 0.8 + Math.random() * 0.8; b.userData.old = 'green'; Y.add(b); }
  for (let i = 0; i < 20; i++) { const z = -10 + Math.random() * 12, x = 8 + Math.random() * 4; const b = new THREE.Mesh(new THREE.IcosahedronGeometry(0.8 + Math.random(), 1), bushM[i % 3]); b.position.set(x, 0.7 + Math.random() * 1.2, z); b.userData.old = 'green'; Y.add(b); }

  // ---------- שלטים ומקומות: לאן אפשר ללכת ----------
  W.spots = {
    yosef: new THREE.Vector3(2.9, 0, -10.6), // שער צפוני: 2 רחובות עד הנגרייה
    nadav: new THREE.Vector3(-7.4, 0, -3.9), // שער מערבי: הדרך לחוף ולמסעדה
    mom: new THREE.Vector3(2.4, 0, 1.5), // בתוך המטבח, מאחורי החלון
    dana: new THREE.Vector3(0.45, 0.63, 0.6), // הטלפון שנשאר על המדרגה
  };
  const sign = (text, pos, ry) => { const t = canvasTex(512, 160, (x) => { x.fillStyle = '#caa06a'; x.fillRect(0, 0, 512, 160); x.strokeStyle = '#5a3218'; x.lineWidth = 6; x.strokeRect(14, 14, 484, 132); x.fillStyle = '#4a2612'; x.font = "700 84px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 256, 82); }); const m = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.4), toon(0xffffff, { map: t })); m.position.copy(pos); m.rotation.y = ry; Y.add(m); Y.add(box(0.05, pos.y, 0.05, poleM, [pos.x, pos.y / 2 - 0.2, pos.z - 0.02])); };
  sign('← לים', new THREE.Vector3(-7.2, 2.1, -5.0), Math.PI / 2);
  sign('רחוב הנגרים', new THREE.Vector3(4.2, 2.1, -10.2), 0);

  return W;
}

// ---------- הסירה של אבא ----------
function plankTex(paint) { // paint = הדופן מבחוץ: צבועה, כדי שהסירה לא תיבלע בעץ של הסככה
  return canvasTex(1024, 256, (x) => {
    for (let i = 0; i < 9; i++) { x.fillStyle = paint ? `hsl(42,38%,${84 + Math.random() * 5}%)` : `hsl(30,${45 + Math.random() * 10}%,${60 + Math.random() * 8}%)`; x.fillRect(0, i * 28.4, 1024, 28.4); x.fillStyle = 'rgba(70,40,20,0.5)'; x.fillRect(0, i * 28.4, 1024, 2); }
    if (paint) for (const y of [36, 198]) { x.fillStyle = '#a8392c'; x.fillRect(0, y, 1024, 22); } // פס אדום משני הצדדים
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
  g.addGroup(0, idx.length, 0); g.addGroup(0, idx.length, 1); // אותה דופן פעמיים: מבחוץ צבועה, מבפנים עץ
  const hull = new THREE.Mesh(g, [toon(0xffffff, { map: plankTex(true), side: THREE.BackSide }), toon(0xffffff, { map: plankTex(), side: THREE.FrontSide })]); body.add(hull);
  const dark = toon(0x7a3326);
  [[0.2, 0.75], [-1.15, 0.6]].forEach(([x, w]) => body.add(box(0.22, 0.04, w, dark, [x, H - 0.1, 0], 1.04)));
  const rim = []; for (let i = 0; i <= NU; i++) { const k = i * (NV + 1); rim.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  for (let i = NU; i >= 0; i--) { const k = i * (NV + 1) + NV; rim.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim, true), 160, 0.025, 6, true), dark));
  const blockM = toon(0x9a9893);
  [[-0.85, -0.3], [-0.85, 0.3], [0.85, -0.3], [0.85, 0.3]].forEach(([x, z]) => boat.add(box(0.45, 0.24, 0.22, blockM, [x, 0.12, z], 1.04)));
  const sh = new THREE.Mesh(new THREE.CircleGeometry(1, 24), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); sh.scale.set(2, 0.8, 1); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.01; boat.add(sh);
  boat.userData = { hull };
  return boat;
}

// ---------- הסככה של אבא ----------
// הסירה נעולה בפנים. שתי דלתות הזזה שנפתחות לצדדים, בלי גג (המנוף מרים מלמעלה). open(0..1)
export const SHED = { w: 2.2, f: -2.75, b: -5.85 };
function makeShed() {
  const g = new THREE.Group(), { w, f, b } = SHED, H = 2.1, BH = 1.45, dark = toon(0x6b4a33), slat = [toon(0xb98b65), toon(0xa8784f)];
  for (const x of [-w, w]) { for (let i = 0; i < 11; i++) g.add(box(0.07, H - 0.1, 0.2, slat[i % 3 ? 0 : 1], [x, (H - 0.1) / 2, f - 0.2 - i * 0.27])); for (const z of [f, b]) g.add(box(0.14, H + 0.1, 0.14, dark, [x, (H + 0.1) / 2, z], 1.03)); g.add(box(0.1, 0.1, f - b, dark, [x, H, (f + b) / 2])); }
  for (let i = 0; i < 16; i++) g.add(box(0.2, BH, 0.07, slat[i % 3 ? 0 : 1], [-w + 0.2 + i * 0.267, BH / 2, b]));
  g.add(box(2 * w, 0.09, 0.1, dark, [0, BH, b]), box(4 * w + 0.1, 0.1, 0.09, dark, [0, H + 0.08, f + 0.07])); // המסילה
  const doors = [-1, 1].map(s => { const d = new THREE.Group(); d.position.set(s * w / 2, 0, f + 0.08);
    for (let i = 0; i < 8; i++) d.add(box(0.26, H - 0.06, 0.05, slat[i % 3 ? 0 : 1], [(i - 3.5) * 0.272, H / 2, 0]));
    d.add(box(w - 0.05, 0.11, 0.04, dark, [0, 0.3, 0.045]), box(w - 0.05, 0.11, 0.04, dark, [0, 1.82, 0.045])); g.add(d); return d; });
  const handle = box(0.06, 0.34, 0.06, toon(0x2f6fb4), [-w / 2 + 0.14, 0.62, 0.09]); doors[1].add(handle); // כחול: נוגעים
  g.userData = { doors, handle, k: 0, open(k) { this.k = k; doors.forEach((d, i) => (d.position.x = (i ? 1 : -1) * w * (0.5 + k * 0.75))); } };
  return g;
}
