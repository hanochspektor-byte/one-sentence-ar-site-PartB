// שפה חזותית: סקיצת עיפרון על נייר, בשעת שקיעה. הכול פרוצדורלי וקל, כדי שירוץ חלק גם בטלפון ביניים.
import * as THREE from 'three';

const PAPER = 0xefe6d6, GRAPHITE = 0x2a2724;

// ---------- נייר ----------
let paperCanvas = null;
export function paperGrain() { // גרעין נייר אחד, משותף לכל הפאנלים
  if (paperCanvas) return paperCanvas;
  const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d');
  ctx.fillStyle = '#f3ecdf'; ctx.fillRect(0, 0, 256, 256);
  const img = ctx.getImageData(0, 0, 256, 256), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - 0.5) * 18; d[i] += n; d[i + 1] += n; d[i + 2] += n * 0.8; }
  ctx.putImageData(img, 0, 0);
  ctx.strokeStyle = 'rgba(120,100,70,0.06)'; // סיבים
  for (let k = 0; k < 90; k++) { ctx.beginPath(); const x = Math.random() * 256, y = Math.random() * 256; ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 30 - 15, y + Math.random() * 6 - 3); ctx.stroke(); }
  return (paperCanvas = c);
}
// דף נייר עם שוליים קרועים קלות וצל רך
export function paperSheet(ctx, w, h) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  ctx.beginPath();
  const j = () => (Math.random() - 0.5) * 5, m = 14;
  ctx.moveTo(m, m);
  for (let x = m; x <= w - m; x += 14) ctx.lineTo(x, m + j());
  for (let y = m; y <= h - m; y += 14) ctx.lineTo(w - m + j(), y);
  for (let x = w - m; x >= m; x -= 14) ctx.lineTo(x, h - m + j());
  for (let y = h - m; y >= m; y -= 14) ctx.lineTo(m + j(), y);
  ctx.closePath();
  ctx.fillStyle = ctx.createPattern(paperGrain(), 'repeat'); ctx.fill();
  ctx.restore();
  ctx.save(); ctx.clip(); // הכתמה חמה בפינות
  const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.2, w / 2, h / 2, Math.max(w, h) * 0.7);
  g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(140,100,50,0.18)'); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  ctx.restore();
}

// ---------- דמויות: סקיצה בעיפרון ----------
// גוף מנייר + קו מתאר כהה (inverted hull). קריא מכל זווית, זול לציור.
const paperMat = () => new THREE.MeshLambertMaterial({ color: PAPER, emissive: 0x3a2e22, transparent: true, opacity: 0 });
const lineMat = () => new THREE.MeshBasicMaterial({ color: GRAPHITE, side: THREE.BackSide, transparent: true, opacity: 0 });
function part(g, geo, pos, rot, fig) {
  const m = new THREE.Mesh(geo, fig.paper); m.position.set(...pos); if (rot) m.rotation.set(...rot);
  const o = new THREE.Mesh(geo, fig.line); o.scale.setScalar(1.13); m.add(o);
  g.add(m); return m;
}
const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 4, 10);

// k: mom / yosef / nadav / dana
export function makeFigure(k) {
  const fig = { paper: paperMat(), line: lineMat() };
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body);
  const H = { mom: 1.58, yosef: 1.62, nadav: 1.8, dana: 1.66 }[k], s = H / 1.7;
  body.scale.setScalar(s);
  const legL = part(body, cap(0.06, 0.62), [0.09, 0.42, 0], null, fig), legR = part(body, cap(0.06, 0.62), [-0.09, 0.42, 0], null, fig);
  const torso = part(body, new THREE.CylinderGeometry(0.17, 0.14, 0.56, 12), [0, 1.08, 0], null, fig);
  const head = part(body, new THREE.SphereGeometry(0.115, 16, 12), [0, 1.53, 0.01], null, fig);
  const armL = part(body, cap(0.045, 0.5), [0.22, 1.08, 0], [0, 0, 0.12], fig);
  const armR = part(body, cap(0.045, 0.5), [-0.22, 1.08, 0], [0, 0, -0.12], fig);
  if (k === 'mom') { // חלוק ארוך, שיער אסוף, ידיים שלובות
    part(body, new THREE.CylinderGeometry(0.15, 0.27, 0.72, 14, 1, true), [0, 0.5, 0], null, fig);
    part(body, new THREE.SphereGeometry(0.07, 10, 8), [0, 1.6, -0.1], null, fig);
    armL.rotation.set(-1.1, 0, -0.5); armL.position.set(0.15, 1.05, 0.12);
    armR.rotation.set(-1.1, 0, 0.5); armR.position.set(-0.15, 1.05, 0.12);
  } else if (k === 'yosef') { // נגר זקן: גב כפוף, סינר, כובע
    body.rotation.x = 0.12; head.position.z = 0.07;
    part(body, new THREE.BoxGeometry(0.3, 0.55, 0.02), [0, 0.88, 0.16], null, fig);
    part(body, new THREE.CylinderGeometry(0.12, 0.125, 0.05, 14), [0, 1.62, 0.03], null, fig);
    part(body, new THREE.BoxGeometry(0.2, 0.012, 0.1), [0, 1.6, 0.12], null, fig);
    armR.rotation.set(-0.7, 0, -0.15);
  } else if (k === 'nadav') { // בעל מסעדה: גבוה, סינר, מגבת על הכתף
    part(body, new THREE.BoxGeometry(0.32, 0.6, 0.02), [0, 0.8, 0.16], null, fig);
    part(body, new THREE.BoxGeometry(0.1, 0.03, 0.32), [-0.17, 1.37, 0], null, fig);
    armL.rotation.set(-0.5, 0, 0.3); // יד מושטת
  } else { // דנה: קוקו, טלפון ליד האוזן
    part(body, cap(0.035, 0.16), [0, 1.5, -0.13], [0.5, 0, 0], fig);
    armL.rotation.set(-2.3, 0, 0.5); armL.position.set(0.2, 1.3, 0.05);
    part(body, new THREE.BoxGeometry(0.04, 0.09, 0.01), [0.14, 1.53, 0.06], null, fig);
  }
  root.userData = { fig, head, body, breathe: Math.random() * 6 };
  return root;
}
export function figureOpacity(f, v) { f.userData.fig.paper.opacity = v * 0.82; f.userData.fig.line.opacity = v * 0.95; }
export function animateFigure(f, t, lookAt) {
  const u = f.userData; u.body.position.y = Math.sin(t * 1.4 + u.breathe) * 0.006;
  if (lookAt) { // הראש פונה מעט לשחקן
    const p = f.worldToLocal(lookAt.clone()); u.head.rotation.y = THREE.MathUtils.clamp(Math.atan2(p.x, p.z), -0.7, 0.7) * 0.6;
  }
}

// ---------- אווירה ----------
// אבק וחרקים שמרחפים באור השקיעה
export function makeDust(n = 160, R = 3.2) {
  const pos = new Float32Array(n * 3), seed = new Float32Array(n);
  for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, r = Math.sqrt(Math.random()) * R; pos.set([Math.cos(a) * r, 0.2 + Math.random() * 2.2, Math.sin(a) * r], i * 3); seed[i] = Math.random() * 100; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const c = document.createElement('canvas'); c.width = c.height = 64; const ctx = c.getContext('2d');
  const gr = ctx.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,230,180,1)'); gr.addColorStop(0.3, 'rgba(255,200,130,0.5)'); gr.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = gr; ctx.fillRect(0, 0, 64, 64);
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.035, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.8 }));
  m.userData = { base: pos.slice(), seed };
  return m;
}
export function animateDust(d, t) {
  const p = d.geometry.attributes.position, b = d.userData.base, s = d.userData.seed;
  for (let i = 0; i < s.length; i++) {
    const k = s[i];
    p.array[i * 3] = b[i * 3] + Math.sin(t * 0.13 + k) * 0.25;
    p.array[i * 3 + 1] = b[i * 3 + 1] + Math.sin(t * 0.21 + k * 2) * 0.12;
    p.array[i * 3 + 2] = b[i * 3 + 2] + Math.cos(t * 0.11 + k) * 0.25;
  }
  p.needsUpdate = true;
}

export function glowSprite(color = 'rgba(255,190,110,', size = 0.6) {
  const c = document.createElement('canvas'); c.width = c.height = 128; const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, color + '1)'); g.addColorStop(0.25, color + '0.45)'); g.addColorStop(1, color + '0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 128);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  s.scale.setScalar(size); return s;
}

// מנורת עבודה של אבא: נורה חשופה על עמוד, אור חם שנופל על הסירה
export function makeLamp() {
  const g = new THREE.Group(), wood = new THREE.MeshLambertMaterial({ color: 0x5a4330 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 2.1, 8), wood); pole.position.y = 1.05;
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.03, 0.03), wood); arm.position.set(-0.23, 2.05, 0);
  const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.25, 4), new THREE.MeshBasicMaterial({ color: 0x111111 })); wire.position.set(-0.46, 1.92, 0);
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 12, 8), new THREE.MeshBasicMaterial({ color: 0xffe2b0 })); bulb.position.set(-0.46, 1.78, 0);
  const glow = glowSprite('rgba(255,200,120,', 0.9); glow.position.copy(bulb.position);
  const light = new THREE.PointLight(0xffb96b, 2.2, 6, 1.6); light.position.copy(bulb.position);
  g.add(pole, arm, wire, bulb, glow, light);
  g.userData = { glow, light };
  return g;
}

// פינת העבודה ליד הסירה: סוס עבודה, קרשים, ארגז כלים, חבל
export function makeWorkbench() {
  const g = new THREE.Group();
  const w1 = new THREE.MeshLambertMaterial({ color: 0x9b7650 }), w2 = new THREE.MeshLambertMaterial({ color: 0xc49a6c }), metal = new THREE.MeshLambertMaterial({ color: 0x6d6a64 }), red = new THREE.MeshLambertMaterial({ color: 0x8e2f24 });
  // סוס עבודה
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.05, 0.1), w1); top.position.y = 0.62; g.add(top);
  [[-0.38, 1], [-0.38, -1], [0.38, 1], [0.38, -1]].forEach(([x, s]) => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.66, 0.04), w1); l.position.set(x, 0.31, 0.12 * s); l.rotation.x = 0.2 * s; g.add(l); });
  const plankOn = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.025, 0.16), w2); plankOn.position.set(0.1, 0.66, 0); plankOn.rotation.y = 0.08; g.add(plankOn);
  // קרשים על הרצפה
  for (let i = 0; i < 3; i++) { const p = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.022, 0.14), i % 2 ? w2 : w1); p.position.set(0.15 + i * 0.03, 0.012 + i * 0.022, 0.45 + i * 0.05); p.rotation.y = -0.1 + i * 0.07; g.add(p); }
  // ארגז כלים אדום, ופטיש
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.18, 0.2), red); box.position.set(-0.75, 0.09, 0.3); g.add(box);
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.02), metal); handle.position.set(-0.75, 0.24, 0.3); g.add(handle);
  const hamH = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 6), w1); hamH.rotation.z = Math.PI / 2; hamH.position.set(0.05, 0.665, 0.03); g.add(hamH);
  const hamM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.03), metal); hamM.position.set(0.19, 0.665, 0.03); g.add(hamM);
  // חבל מגולגל
  const rope = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.018, 6, 24), new THREE.MeshLambertMaterial({ color: 0xb5a27c })); rope.rotation.x = Math.PI / 2; rope.position.set(-0.55, 0.02, -0.35); g.add(rope);
  const rope2 = rope.clone(); rope2.scale.setScalar(0.8); rope2.position.y = 0.05; g.add(rope2);
  // נסורת
  const saw = new THREE.Mesh(new THREE.CircleGeometry(0.5, 20), new THREE.MeshBasicMaterial({ color: 0xd9bf8f, transparent: true, opacity: 0.35, depthWrite: false })); saw.rotation.x = -Math.PI / 2; saw.position.set(0.1, 0.004, 0); g.add(saw);
  return g;
}

// ---------- רק במצב מחשב: חצר שלמה ----------
export function makeBackdrop() {
  const g = new THREE.Group();
  // שמיים: שקיעה במערב (x שלילי), כחול במזרח
  const c = document.createElement('canvas'); c.width = 1024; c.height = 512; const ctx = c.getContext('2d');
  for (let x = 0; x < 1024; x++) {
    const a = x / 1024 * Math.PI * 2, west = Math.max(0, Math.cos(a - Math.PI)); // u=0.5 -> -x
    const gr = ctx.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, `rgb(${30 + 40 * west},${38 + 20 * west},${70 - 10 * west})`);
    gr.addColorStop(0.42, `rgb(${120 + 120 * west},${110 + 50 * west},${130 - 40 * west})`);
    gr.addColorStop(0.5, `rgb(${170 + 80 * west},${130 + 60 * west},${110 - 20 * west})`);
    gr.addColorStop(0.5001, '#3d342b'); gr.addColorStop(1, '#2a241e');
    ctx.fillStyle = gr; ctx.fillRect(x, 0, 1, 512);
  }
  // השמש נוגעת באופק במערב, ופס ים מנצנץ
  const sx = 512, sun = ctx.createRadialGradient(sx, 250, 0, sx, 250, 120); sun.addColorStop(0, 'rgba(255,230,170,1)'); sun.addColorStop(0.12, 'rgba(255,200,120,0.9)'); sun.addColorStop(1, 'rgba(255,160,90,0)');
  ctx.fillStyle = sun; ctx.fillRect(sx - 140, 120, 280, 140);
  ctx.fillStyle = 'rgba(255,210,150,0.55)'; for (let i = 0; i < 40; i++) ctx.fillRect(400 + Math.random() * 224, 252 + Math.random() * 4, 6 + Math.random() * 20, 1);
  // קו רקיע של שיכונים בקריית ים, במזרח
  ctx.fillStyle = '#2b2733';
  for (let x = 0; x < 1024; x += 22) { const east = Math.max(0, Math.cos(x / 1024 * Math.PI * 2)); if (east < 0.35) continue; const h = 10 + Math.random() * 26 * east; ctx.fillRect(x, 256 - h, 18, h); }
  ctx.fillStyle = 'rgba(255,200,120,0.7)';
  for (let x = 0; x < 1024; x += 22) { const east = Math.max(0, Math.cos(x / 1024 * Math.PI * 2)); if (east < 0.5) continue; for (let k = 0; k < 3; k++) if (Math.random() < 0.3) ctx.fillRect(x + 3 + Math.random() * 12, 256 - 6 - Math.random() * 20, 2, 2); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const sky = new THREE.Mesh(new THREE.SphereGeometry(30, 48, 24), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false, fog: false }));
  sky.position.y = 1.5; sky.rotation.y = Math.PI; g.add(sky);
  // קרקע: חול ואדמה עם כתמי עשב
  const gc = document.createElement('canvas'); gc.width = gc.height = 512; const gx = gc.getContext('2d');
  gx.fillStyle = '#6b5a45'; gx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 2500; i++) { gx.fillStyle = Math.random() < 0.3 ? 'rgba(70,90,50,0.35)' : `rgba(${90 + Math.random() * 60},${75 + Math.random() * 40},${55 + Math.random() * 30},0.4)`; gx.fillRect(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 5, 2 + Math.random() * 5); }
  const gt = new THREE.CanvasTexture(gc); gt.wrapS = gt.wrapT = THREE.RepeatWrapping; gt.repeat.set(6, 6); gt.colorSpace = THREE.SRGBColorSpace;
  const ground = new THREE.Mesh(new THREE.CircleGeometry(14, 48), new THREE.MeshLambertMaterial({ map: gt })); ground.rotation.x = -Math.PI / 2; g.add(ground);
  // גדר עץ נמוכה
  const fm = new THREE.MeshLambertMaterial({ color: 0x5b4a3a });
  const pg = new THREE.BoxGeometry(0.11, 1, 0.025);
  for (let a = 0; a < Math.PI * 2; a += 0.018) { if (Math.cos(a) < -0.8) continue; const p = new THREE.Mesh(pg, fm); p.scale.y = 0.85 + Math.random() * 0.12; p.position.set(Math.cos(a) * 7, p.scale.y / 2, Math.sin(a) * 7); p.rotation.y = -a + Math.PI / 2; g.add(p); }
  // קיר הבית במזרח, עם חלון המטבח המואר
  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.3, 3, 6), new THREE.MeshLambertMaterial({ color: 0xb8ab97 })); wall.position.set(5.2, 1.5, 0.5); g.add(wall);
  const win = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.8), new THREE.MeshBasicMaterial({ color: 0xffc77a })); win.position.set(5.04, 1.6, -0.6); win.rotation.y = -Math.PI / 2; g.add(win);
  const frame = new THREE.Mesh(new THREE.PlaneGeometry(0.04, 0.8), new THREE.MeshBasicMaterial({ color: 0x3a3028 })); frame.position.set(5.03, 1.6, -0.6); frame.rotation.y = -Math.PI / 2; g.add(frame);
  const wg = glowSprite('rgba(255,190,110,', 2.6); wg.position.set(4.9, 1.6, -0.6); g.add(wg);
  const door = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 2), new THREE.MeshLambertMaterial({ color: 0x4a3a2c })); door.position.set(5.04, 1, 1.4); door.rotation.y = -Math.PI / 2; g.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 1.2), new THREE.MeshLambertMaterial({ color: 0x8d8579 })); step.position.set(4.8, 0.075, 1.4); g.add(step);
  return g;
}

// ---------- צלילי ערב ----------
export function crickets(ac, out) {
  const chirp = (when, pan) => {
    const o = ac.createOscillator(), g = ac.createGain(), p = new StereoPannerNode(ac, { pan });
    o.frequency.value = 4300 + Math.random() * 300; o.type = 'sine';
    for (let k = 0; k < 3; k++) { const t = when + k * 0.045; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.012, t + 0.008); g.gain.linearRampToValueAtTime(0, t + 0.03); }
    o.connect(g).connect(p).connect(out); o.start(when); o.stop(when + 0.2);
  };
  const tick = () => { const t = ac.currentTime + 0.05; [-0.7, 0.5, 0.1].forEach((pan, i) => { if (Math.random() < 0.6) chirp(t + i * 0.37 + Math.random() * 0.2, pan); }); };
  return setInterval(tick, 1100);
}
