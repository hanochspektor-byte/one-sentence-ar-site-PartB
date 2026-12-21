// משפט אחד, משמעות גדולה · פרוטוטייפ AR, תחנה 1 (פתיחה)
// שלושה מצבים: WebXR (ARCore) / מצלמה + גירוסקופ / עכבר במחשב. אותו סיפור בכולם.
import * as THREE from 'three';
import { paperSheet, makeFigure, figureOpacity, animateFigure, makeDust, animateDust, makeLamp, makeWorkbench, makeBackdrop, crickets } from './art.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.02, 60);
camera.position.set(0, 1.5, 0);
scene.add(camera);

// אור של 18:30: שמיים קרירים, שמש נמוכה וחמה מהמערב (כיוון הים)
scene.add(new THREE.HemisphereLight(0xcfd8ff, 0x5a4a3a, 1.1));
const sun = new THREE.DirectionalLight(0xffc28a, 1.6);
sun.position.set(-4, 3, 1);
scene.add(sun);

const WEST = new THREE.Vector3(-1, 0, 0); // הים תמיד מערבה, 600 מטר

// ---------- טקסטורות ציור ----------
const FONT = { hand: "700 {s}px 'Amatic SC', sans-serif", serif: "400 {s}px 'Frank Ruhl Libre', serif", ui: "400 {s}px 'Heebo', sans-serif" };
const font = (k, s) => FONT[k].replace('{s}', s);

function wrap(ctx, text, maxW) {
  const out = []; let line = '';
  for (const w of text.split(' ')) {
    const t = line ? line + ' ' + w : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  return out;
}

// פאנל טקסט בעולם: עברית מימין לשמאל, נייר או שקוף
function textPanel(text, { kind = 'serif', size = 52, width = 900, color = '#2b2620', paper = true, strike = false, meters = 1.2 } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  ctx.font = font(kind, size);
  const lines = wrap(ctx, text, width - 80);
  const lh = size * (kind === 'hand' ? 1.05 : 1.45);
  c.width = width; c.height = Math.ceil(lines.length * lh + 70);
  if (paper) paperSheet(ctx, c.width, c.height);
  ctx.font = font(kind, size); ctx.fillStyle = color; ctx.direction = 'rtl'; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
  lines.forEach((l, i) => {
    const y = 35 + lh * (i + 0.5) + (paper ? 2 : 0);
    ctx.fillText(l, c.width - 40, y);
    if (strike) { // קו מחיקה בעיפרון
      const w = ctx.measureText(l).width;
      ctx.strokeStyle = color; ctx.lineWidth = size * 0.09; ctx.beginPath();
      ctx.moveTo(c.width - 40 + 6, y + 3); ctx.lineTo(c.width - 40 - w - 6, y - 2); ctx.stroke();
    }
  });
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const h = meters * c.height / c.width;
  const m = new THREE.Mesh(new THREE.PlaneGeometry(meters, h), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide }));
  m.userData.billboard = true; m.renderOrder = 10;
  return m;
}
function roundRect(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }

// ה-signifier: עיגול בעיפרון, מצויר ביד. מופיע מתחת לכל מה שאפשר לגעת בו
function pencilRing(r = 0.35) {
  const c = document.createElement('canvas'); c.width = c.height = 512; const ctx = c.getContext('2d');
  ctx.strokeStyle = '#f4efe6'; ctx.lineCap = 'round';
  for (let k = 0; k < 3; k++) {
    ctx.lineWidth = 7 - k * 2; ctx.globalAlpha = 0.9 - k * 0.25; ctx.beginPath();
    const a0 = Math.random() * 6.28;
    for (let a = 0; a <= 6.5; a += 0.05) {
      const rr = 205 + Math.sin(a * 3 + k) * 6 + k * 7, x = 256 + Math.cos(a + a0) * rr, y = 256 + Math.sin(a + a0) * rr;
      a ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = 5;
  return m;
}

function shadowBlob(w, d) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 128);
  g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.003;
  return m;
}

// ---------- הסירה ----------
function plankTexture() {
  const c = document.createElement('canvas'); c.width = 1024; c.height = 256; const ctx = c.getContext('2d');
  const n = 9;
  for (let i = 0; i < n; i++) {
    const l = 62 + Math.random() * 10;
    ctx.fillStyle = `hsl(32,${38 + Math.random() * 10}%,${l}%)`; ctx.fillRect(0, i * 256 / n, 1024, 256 / n);
    ctx.fillStyle = 'rgba(80,50,25,0.12)';
    for (let k = 0; k < 40; k++) ctx.fillRect(Math.random() * 1024, i * 256 / n + Math.random() * 256 / n, 60 + Math.random() * 200, 1);
    ctx.fillStyle = 'rgba(60,35,15,0.55)'; ctx.fillRect(0, i * 256 / n, 1024, 2);
  }
  ctx.strokeStyle = 'rgba(45,40,35,0.55)'; ctx.lineWidth = 2; // סימני עיפרון של אבא על הקרש: ספירה
  for (let i = 0; i < 19; i++) { const x = 300 + i * 9 + (i % 5 === 4 ? 6 : 0); ctx.beginPath(); if (i % 5 === 4) { ctx.moveTo(x - 40, 150); ctx.lineTo(x + 2, 128); } else { ctx.moveTo(x, 152); ctx.lineTo(x + 2, 128); } ctx.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

function makeBoat() {
  const L = 2.6, B = 0.95, H = 0.46, NU = 40, NV = 16;
  const pos = [], uv = [], idx = [];
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++) {
    const u = i / NU * 2 - 1, v = j / NV * 2 - 1;
    const half = B / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u + 0.12 * (u < 0 ? 0 : 0)), 2.2)), 0.55) * (u < 0 ? 1 - 0.18 * u * u : 1);
    const y = H - H * Math.pow(1 - v * v, 0.75) * (1 - 0.35 * u * u) + 0.08 * u * u;
    pos.push(v * half, y, u * L / 2); uv.push(u * 0.5 + 0.5, v * 0.5 + 0.5);
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
    const a = i * (NV + 1) + j, b = a + NV + 1;
    idx.push(a, b, a + 1, b, b + 1, a + 1);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  const wood = new THREE.MeshStandardMaterial({ map: plankTexture(), roughness: 0.8, side: THREE.DoubleSide });
  const hull = new THREE.Mesh(g, wood);

  const boat = new THREE.Group(), body = new THREE.Group(); body.position.y = 0.2; boat.add(body); body.add(hull);
  const dark = new THREE.MeshStandardMaterial({ color: 0x9c7348, roughness: 0.85 });
  // ספסלים: אמצע וירכתיים (הספסל שמתחתיו, בתחנה 3, מסתתרות שורות העיפרון)
  [[0.15, 0.62], [-0.95, 0.5]].forEach(([z, w]) => {
    const s = new THREE.Mesh(new THREE.BoxGeometry(w, 0.035, 0.2), dark); s.position.set(0, H - 0.09, z); body.add(s);
  });
  // שפת הסירה
  const rimPts = []; for (let i = 0; i <= NU; i++) { const k = i * (NV + 1); rimPts.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  for (let i = NU; i >= 0; i--) { const k = i * (NV + 1) + NV; rimPts.push(new THREE.Vector3(pos[k * 3], pos[k * 3 + 1], pos[k * 3 + 2])); }
  body.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 160, 0.018, 6, true), dark));

  // 4 בלוקים
  const block = new THREE.MeshStandardMaterial({ color: 0x9a9893, roughness: 1 });
  [[-0.25, -0.7], [0.25, -0.7], [-0.25, 0.7], [0.25, 0.7]].forEach(([x, z]) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.2, 0.4), block); b.position.set(x, 0.1, z); boat.add(b);
  });
  boat.add(shadowBlob(1.6, 3.2));

  // ברזנט כחול
  const tg = new THREE.PlaneGeometry(B * 1.6, L * 1.08, 24, 40); tg.rotateX(-Math.PI / 2);
  const p = tg.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), d = Math.abs(x) / (B / 2), e = Math.abs(z) / (L / 2);
    let y = H + 0.06 + 0.02 * Math.sin(x * 9 + z * 5) + 0.015 * Math.sin(z * 13);
    if (d > 0.8) y -= (d - 0.8) * 1.1;
    if (e > 0.9) y -= (e - 0.9) * 1.6;
    p.setY(i, y);
  }
  tg.computeVertexNormals(); tg.userData.base = p.array.slice();
  const tarp = new THREE.Mesh(tg, new THREE.MeshStandardMaterial({ color: 0x2d5ea8, roughness: 0.65, side: THREE.DoubleSide, transparent: true }));
  body.add(tarp);
  boat.userData = { tarp, L, B };
  return boat;
}

// ---------- ארבעת החפצים ----------
function napkinTex() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256; const ctx = c.getContext('2d');
  ctx.fillStyle = '#f6f3ec'; ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = 'rgba(0,0,0,0.06)'; for (let i = 0; i < 256; i += 16) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 256); ctx.stroke(); }
  ctx.fillStyle = '#2a4b8d'; ctx.font = font('hand', 78); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.save(); ctx.translate(128, 128); ctx.rotate(-0.12); ctx.fillText('45,000', 0, 0); ctx.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function phoneTex() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 256; const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#2c3e5a'); g.addColorStop(1, '#141c2b');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 128, 256);
  ctx.fillStyle = '#fff'; ctx.font = font('ui', 30); ctx.textAlign = 'center'; ctx.fillText('דנה', 64, 90);
  ctx.fillStyle = '#2f9e5b'; ctx.beginPath(); ctx.arc(64, 200, 18, 0, 7); ctx.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function makeObject(k) {
  const g = new THREE.Group();
  if (k === 'mom') { // כוס תה מהמטבח
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.1, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf2efe8, side: THREE.DoubleSide, roughness: 0.4 }));
    const base = new THREE.Mesh(new THREE.CircleGeometry(0.04, 24), cup.material); base.rotation.x = -Math.PI / 2; base.position.y = -0.05;
    const tea = new THREE.Mesh(new THREE.CircleGeometry(0.047, 24), new THREE.MeshStandardMaterial({ color: 0x7a4a1e, roughness: 0.2 })); tea.rotation.x = -Math.PI / 2; tea.position.y = 0.03;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.03, 0.008, 8, 20, Math.PI * 1.3), cup.material); handle.position.x = 0.055; handle.rotation.z = -Math.PI * 0.65;
    g.add(cup, base, tea, handle);
  } else if (k === 'yosef') { // בלוק השיוף של אבא, שחור במקום שבו נחו אצבעות
    const b = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.05, 0.08), new THREE.MeshStandardMaterial({ color: 0x8a6440, roughness: 0.9 }));
    const worn = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.004, 0.06), new THREE.MeshStandardMaterial({ color: 0x222018, roughness: 1 })); worn.position.y = 0.027;
    const paper = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.008, 0.082), new THREE.MeshStandardMaterial({ color: 0xa79a7d, roughness: 1 })); paper.position.y = -0.028;
    g.add(b, worn, paper);
  } else if (k === 'nadav') { // המפית עם המספר
    const n = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.2, 4, 4), new THREE.MeshStandardMaterial({ map: napkinTex(), side: THREE.DoubleSide, roughness: 1 }));
    n.rotation.x = -1.1; g.add(n);
  } else { // הטלפון של דנה, מצלצל
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.15, 0.009), new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.3 }));
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.14), new THREE.MeshBasicMaterial({ map: phoneTex() })); scr.position.z = 0.0051;
    g.add(body, scr); g.rotation.x = -0.3; g.userData.ringing = true;
  }
  return g;
}

const OBJ_S = 2.6;
const PEOPLE = {
  mom: { label: 'אמא, במטבח', went: 'הלכתי למטבח, אל אמא.', echo: '״אני לא יודעת לשחות,״ אמרה אמא, בלי הסבר מקדים.' },
  yosef: { label: 'יוסף, הנגר', went: 'הלכתי לנגרייה של יוסף.', echo: '״אבא שלך סיים את הסירה לפני 8 שנים,״ אמר יוסף.' },
  nadav: { label: 'נדב, במסעדה', went: 'נסעתי לנדב, למסעדה.', echo: '״לפני 3 שנים הוא בא לפה ושאל כמה נותנים על סירה כזאת.״' },
  dana: { label: 'דנה, בטלפון', went: 'התקשרתי לדנה.', echo: '״אני סיפרתי לך למה הסירה בחצר,״ אמרה דנה.' },
};

// ---------- אודיו: ים מהמערב, טלפון, עיפרון, ברזנט ----------
let ac, seaGain, seaPanner, crickTimer;
function noiseBuffer(sec, brown) {
  const b = ac.createBuffer(1, ac.sampleRate * sec, ac.sampleRate), d = b.getChannelData(0); let last = 0;
  for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; if (brown) { last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; } else d[i] = w; }
  return b;
}
function initAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)();
  const src = ac.createBufferSource(); src.buffer = noiseBuffer(6, true); src.loop = true;
  const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700;
  const swell = ac.createGain(); swell.gain.value = 0.6;
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.11; const lfoG = ac.createGain(); lfoG.gain.value = 0.4; lfo.connect(lfoG).connect(swell.gain); lfo.start();
  seaPanner = new PannerNode(ac, { panningModel: 'HRTF', distanceModel: 'inverse', refDistance: 4, rolloffFactor: 0.4 });
  seaGain = ac.createGain(); seaGain.gain.value = 0.0;
  src.connect(lp).connect(swell).connect(seaGain).connect(seaPanner).connect(ac.destination); src.start();
}
function fadeSea(v, t = 3) { if (seaGain) seaGain.gain.linearRampToValueAtTime(v, ac.currentTime + t); }
let ringTimer = null;
function ring(on) {
  clearInterval(ringTimer); if (!on || !ac) return;
  const burst = () => [0, 0.45].forEach(off => {
    [440, 480].forEach(f => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, ac.currentTime + off); g.gain.linearRampToValueAtTime(0.06, ac.currentTime + off + 0.02); g.gain.linearRampToValueAtTime(0, ac.currentTime + off + 0.38); o.connect(g).connect(ac.destination); o.start(ac.currentTime + off); o.stop(ac.currentTime + off + 0.4); });
  });
  burst(); ringTimer = setInterval(burst, 2200);
  navigator.vibrate?.([300, 150, 300]);
}
function scratch(len = 0.35, freq = 3200, vol = 0.25) {
  if (!ac) return;
  const s = ac.createBufferSource(); s.buffer = noiseBuffer(len, false);
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.2;
  const g = ac.createGain(); g.gain.setValueAtTime(vol, ac.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + len);
  s.connect(bp).connect(g).connect(ac.destination); s.start();
}

// ---------- מצבי תצוגה ----------
let mode = 'mouse'; // 'xr' | 'camera' | 'mouse'
let xrSession = null, hitSource = null, viewerSpace = null;
const reticle = pencilRing(0.3); reticle.visible = false; reticle.material.opacity = 0.9; scene.add(reticle);

async function detectMode() {
  try { if (navigator.xr && await navigator.xr.isSessionSupported('immersive-ar')) return 'xr'; } catch (e) { }
  if (matchMedia('(pointer:coarse)').matches && navigator.mediaDevices?.getUserMedia) return 'camera';
  return 'mouse';
}
const MODE_TEXT = { xr: 'מצב AR מלא (ARCore): הסירה תעמוד על הרצפה שלך.', camera: 'מצב מצלמה וגירוסקופ: מסתובבים במקום כדי להסתכל סביב.', mouse: 'מצב מחשב: גוררים עם העכבר כדי להסתכל סביב.' };

async function startXR() {
  const session = await navigator.xr.requestSession('immersive-ar', {
    requiredFeatures: ['hit-test', 'local-floor'], optionalFeatures: ['dom-overlay'], domOverlay: { root: $('overlay') },
  });
  renderer.xr.setReferenceSpaceType('local-floor');
  await renderer.xr.setSession(session);
  xrSession = session;
  viewerSpace = await session.requestReferenceSpace('viewer');
  hitSource = await session.requestHitTestSource({ space: viewerSpace });
  session.addEventListener('select', onSelectXR);
  session.addEventListener('end', () => location.reload());
  // לחיצה על כפתורי HTML לא נחשבת "בחירה" בעולם
  $('overlay').addEventListener('beforexrselect', e => { if (e.target.closest('button')) e.preventDefault(); });
}

// גירוסקופ: אוריינטציית המכשיר -> סיבוב המצלמה (כולל מסך לרוחב)
const gyro = { a: 0, b: 90, g: 0, ok: false, yaw0: null };
function onOrient(e) { if (e.alpha == null) return; gyro.a = e.alpha; gyro.b = e.beta; gyro.g = e.gamma; gyro.ok = true; }
const zee = new THREE.Vector3(0, 0, 1), euler = new THREE.Euler(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5));
function applyGyro() {
  const d = THREE.MathUtils.degToRad, orient = d(screen.orientation?.angle ?? window.orientation ?? 0);
  euler.set(d(gyro.b), d(gyro.a), -d(gyro.g), 'YXZ');
  camera.quaternion.setFromEuler(euler).multiply(q1).multiply(q0.setFromAxisAngle(zee, -orient));
  if (gyro.yaw0 === null) { // הכיוון שבו השחקן מסתכל בהתחלה הופך ל"צפון" של הסיפור
    const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); gyro.yaw0 = Math.atan2(f.x, -f.z);
  }
  camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), gyro.yaw0));
}
async function startCamera() {
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1920 } }, audio: false });
    $('cam').srcObject = st; document.body.classList.add('camera');
  } catch (e) { mode = 'mouse'; return; }
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { await DeviceOrientationEvent.requestPermission(); } catch (e) { } }
  addEventListener('deviceorientation', onOrient);
}

// עכבר: גרירה להסתכלות
const look = { yaw: 0, pitch: -0.12, drag: false, x: 0, y: 0, moved: 0 };
canvas.addEventListener('pointerdown', e => { look.drag = true; look.x = e.clientX; look.y = e.clientY; look.moved = 0; });
addEventListener('pointerup', e => { if (look.drag && look.moved < 8) onTap(e.clientX, e.clientY); look.drag = false; });
addEventListener('pointermove', e => {
  if (!look.drag) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
  if (mode === 'mouse') { look.yaw += dx * 0.005; look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.004, -1.2, 1.2); }
});
function sky() { // רקע לשעת ערב, רק במחשב
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256); g.addColorStop(0, '#26304a'); g.addColorStop(0.5, '#c98a6b'); g.addColorStop(0.52, '#4d4438'); g.addColorStop(1, '#2a251f');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ map: t, side: THREE.BackSide, depthWrite: false }));
  m.position.y = 1.5; return m;
}

// ---------- הסיפור: תחנה 1 ----------
const world = new THREE.Group(); scene.add(world);
const boat = makeBoat(); boat.visible = false; world.add(boat);
const ghost = makeBoat(); ghost.traverse(o => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; } }); ghost.visible = false; scene.add(ghost);
const tarpRing = pencilRing(0.32);
const objects = {}; const picked = [];
const fades = []; // {mat, to, speed}
function fadeTo(obj, to, speed = 1.5) { obj.traverse(o => { if (o.material) { o.material.transparent = true; for (let i = fades.length - 1; i >= 0; i--) if (fades[i].m === o.material) fades.splice(i, 1); fades.push({ m: o.material, to, speed }); } }); }
let step = 'intro', waitTap = null;
const hint = t => { const h = $('hint'); if (!t) { h.hidden = true; return; } h.textContent = t; h.hidden = false; };
function note(t, x, uri) {
  $('phone').hidden = false;
  const li = document.createElement('li'); if (uri) li.className = 'uri';
  li.innerHTML = `<b>${t}</b>`; li.append(x); $('notes').append(li); $('clock').textContent = t; scratch(0.25, 5200, 0.12);
}
const sleep = ms => new Promise(r => setTimeout(r, ms));
// פאנל שמופיע, נשאר זמן קריאה (או עד הקשה), ונעלם
async function say(text, pos, opt = {}) {
  const p = textPanel(text, opt); p.position.copy(near(pos, opt.dist ?? 1.7)); world.add(p); fadeTo(p, 1, 2.5);
  const ms = opt.hold ?? Math.max(2600, text.length * 62);
  await Promise.race([sleep(ms), new Promise(r => (waitTap = r))]); waitTap = null;
  if (!opt.keep) { fadeTo(p, 0, 2); setTimeout(() => world.remove(p), 900); }
  return p;
}
// טקסט קריא: מושכים את הפאנל לכיוון השחקן, לכל היותר במרחק dist ממנו
const camPos = new THREE.Vector3(0, 1.5, 0);
function near(pos, dist) { const d = pos.clone().sub(camPos); if (d.length() > dist) d.setLength(dist); const r = camPos.clone().add(d); r.y = Math.min(pos.y, camPos.y - 0.05); return r; }
const at = (x, y, z) => boat.position.clone().add(new THREE.Vector3(x, y, z));

function placeBoat(position) {
  boat.position.copy(position); boat.visible = true; ghost.visible = false; reticle.visible = false;
  // הסירה מכוונת כך שהחרטום פונה לים (מערבה)
  boat.rotation.y = Math.PI / 2;
  boat.scale.setScalar(0.01); boat.userData.grow = 0;
  dressYard();
  scratch(0.6, 900, 0.35); hint(null);
  // מקור קול הים: 600 מטר מערבה (בפועל 15 מטר, עם ניחות חלש)
  run();
}

// התפאורה: מנורת עבודה ופינת עבודה בצד הרחוק של הסירה, אבק מרחף, ואמא שמחכה ליד הבית
const props = {};
function dressYard() {
  const toCam = camPos.clone().sub(boat.position).setY(0).normalize(), far = toCam.clone().negate();
  const side = new THREE.Vector3(-far.z, 0, far.x);
  props.lamp = makeLamp(); props.lamp.position.copy(boat.position).addScaledVector(far, 0.95).addScaledVector(side, 0.5);
  props.lamp.lookAt(boat.position.x, 0, boat.position.z); props.lamp.rotateY(Math.PI / 2);
  props.bench = makeWorkbench(); props.bench.position.copy(boat.position).addScaledVector(far, 1.15).addScaledVector(side, -0.9);
  props.bench.lookAt(boat.position.x, 0, boat.position.z);
  props.dust = makeDust(); props.dust.position.copy(boat.position);
  world.add(props.lamp, props.bench, props.dust);
  [props.lamp, props.bench].forEach(o => { o.scale.setScalar(0.01); o.userData.grow = 0; growers.push(o); });
}
const growers = [];

async function run() {
  step = 'story';
  await sleep(1400);
  fadeSea(0.35, 6);
  // מאיר מתקשר
  $('call').hidden = false; ring(true);
  await new Promise(r => ($('answer').onclick = r));
  ring(false); $('call').hidden = true;
  await say('״גילוי המצבה בעוד כשבוע, ואני חורט מחר. אמא שלך אמרה שאת השורה אתה מביא. עד מחר ב־8:00 בבוקר, בסדר?״', at(0, 1.55, 0), {});
  note('18:30', 'מאיר: שורה למצבה של אבא, עד 8:00.');
  await sleep(600);
  // הטיוטות של אורי, נמחקות באוויר
  for (const [d, x] of [['אב ובעל אהוב.', 0.35], ['איש משפחה.', -0.35]]) {
    const p = textPanel(d, { kind: 'hand', size: 92, paper: false, color: '#f4efe6', width: 700, meters: 1.1 });
    p.position.copy(near(at(x * 1.6, 1.35, 0), 2)); world.add(p); fadeTo(p, 1, 3); scratch(0.4, 4000, 0.15);
    await sleep(1500);
    const s = textPanel(d, { kind: 'hand', size: 92, paper: false, color: '#f4efe6', width: 700, meters: 1.1, strike: true });
    s.position.copy(p.position); world.add(s); s.material.opacity = 1; world.remove(p); scratch(0.3, 2600, 0.3);
    await sleep(900); fadeTo(s, 0, 1); setTimeout(() => world.remove(s), 1200);
  }
  await say('כל משפט התאים ל־1,000 אנשים. אף אחד מהם לא בנה סירה 19 שנה והשאיר אותה על 4 בלוקים בחצר.', at(0, 1.5, 0), {});
  // פעולה: להסיר את הברזנט. ה-signifier מופיע בפעם הראשונה
  tarpRing.position.copy(at(0, 0.01, 0)); tarpRing.scale.setScalar(4.2); world.add(tarpRing); fadeTo(tarpRing, 0.9, 1);
  hint('הקישו על הברזנט');
  step = 'tarp';
  await new Promise(r => (boat.userData.onTarp = r));
  hint(null); step = 'story'; fadeTo(tarpRing, 0, 2);
  scratch(1.1, 600, 0.5); boat.userData.lift = 0; // אנימציית הסרה
  await sleep(1600);
  await say('5 מטרים של עץ בהיר. כשהייתי בן 12 הייתי בטוח שבקיץ הבא נשוט בה. בגיל 16 הפסקתי לשאול.', at(0, 1.45, 0), {});
  fadeSea(0.6, 4);
  // אמא, מאחורי השחקן (מכיוון הבית)
  const behind = houseDir();
  const mom = makeFigure('mom'); mom.position.set(behind.x, 0, behind.z); mom.lookAt(boat.position.x, 0, boat.position.z); world.add(mom); figs.push(mom);
  fadeFig(mom, 1);
  await sleep(700);
  await say('״נדב, החבר שלך, רוצה לקנות את הסירה. אם אגיד לו כן, תבוא משאית מחר ב־7:00 בבוקר לאסוף אותה.״', at(1.1, 1.62, 0.3), {});
  note('18:30', 'אמא: נדב רוצה לקנות את הסירה. המשאית ב־7:00.');
  fadeFig(mom, 0, 0.6);
  await say('הים 600 מטר מכאן. למה אדם בונה סירה 19 שנה ולא מוריד אותה למים?', at(0, 1.45, 0), {});
  await say('רק 4 אנשים אולי יודעים למה. עד הבוקר אספיק לדבר רק עם 2 מהם.', at(0, 1.45, 0), { kind: 'hand', size: 80, paper: false, color: '#f4efe6' });
  showObjects();
}

function houseDir() { // מול הים: מזרחה מהסירה (כיוון הבית)
  return at(2.1, 1.55, 0.5);
}
// דמויות: דהייה פנימה/החוצה
const figs = [], figFades = [];
function fadeFig(f, to, speed = 1.2) { for (let i = figFades.length - 1; i >= 0; i--) if (figFades[i].f === f) figFades.splice(i, 1); figFades.push({ f, to, speed, v: f.userData.v ?? 0 }); }

function showObjects() {
  const keys = ['mom', 'yosef', 'nadav', 'dana'];
  // מסביב לסירה, בארבע פינות; בלי ללכת (מצלמה/מחשב) הם מסביב לשחקן
  const center = mode === 'xr' ? boat.position.clone() : new THREE.Vector3(0, 0, 0);
  const R = mode === 'xr' ? 1.7 : 2.1;
  keys.forEach((k, i) => {
    const a = (mode === 'xr' ? Math.PI / 4 : Math.PI / 3) + i * Math.PI / 2;
    const g = makeObject(k), ringM = pencilRing(0.22), lab = textPanel(PEOPLE[k].label, { kind: 'hand', size: 70, paper: false, color: '#f4efe6', width: 520, meters: 0.75 });
    const p = center.clone().add(new THREE.Vector3(Math.sin(a) * R, 0, -Math.cos(a) * R));
    g.position.set(p.x, 1.05, p.z);
    ringM.position.set(p.x, 0.02, p.z); lab.position.set(p.x, 0.7, p.z);
    const fig = makeFigure(k), b2 = a + 0.28, fp = center.clone().add(new THREE.Vector3(Math.sin(b2) * (R + 0.9), 0, -Math.cos(b2) * (R + 0.9)));
    fig.position.copy(fp); fig.lookAt(center.x, 0, center.z); figs.push(fig);
    world.add(g, ringM, lab, fig); fadeTo(ringM, 0.9, 1); fadeTo(lab, 1, 1); fadeFig(fig, 0.45, 0.5);
    g.scale.setScalar(0.01); g.userData.grow = 0;
    objects[k] = { g, ringM, lab, fig, base: 1.05, phase: i };
  });
  hint('בחרו 2 מתוך 4');
  step = 'choose';
}

async function pick(k) {
  if (picked.includes(k) || picked.length >= 2) return;
  picked.push(k); const o = objects[k];
  o.chosen = true; scratch(0.5, 3000, 0.3); fadeTo(o.ringM, 0, 2); fadeFig(o.fig, 1, 1.5);
  note(picked.length === 1 ? '19:00' : '21:30', PEOPLE[k].went, true);
  await say(PEOPLE[k].echo, o.g.position.clone().add(new THREE.Vector3(0, 0.5, 0)), { size: 50, meters: 1.1, dist: 1.5 });
  if (picked.length === 2) {
    step = 'done'; hint(null);
    Object.keys(objects).filter(x => !picked.includes(x)).forEach(x => { fadeTo(objects[x].g, 0, 1); fadeTo(objects[x].lab, 0, 1); fadeTo(objects[x].ringM, 0, 1); fadeFig(objects[x].fig, 0, 0.8); });
    await sleep(1400);
    const names = picked.map(x => PEOPLE[x].label.split(',')[0]);
    const missed = Object.keys(PEOPLE).filter(x => !picked.includes(x)).map(x => PEOPLE[x].label.split(',')[0]);
    $('outro-title').textContent = `הלכת אל ${names[0]} ואל ${names[1]}.`;
    $('outro-body').textContent = `את ${missed[0]} ואת ${missed[1]} כבר לא תספיק לשאול הלילה. בגרסה המלאה: שני הביקורים, לילה בתוך הסירה, המשאית של 7:00, והשורה שתיחרט על האבן.`;
    $('outro').hidden = false;
  }
}

// ---------- קלט ----------
const ray = new THREE.Raycaster();
function hitTest(origin, dir) {
  ray.set(origin, dir);
  if (step === 'tarp') { const h = ray.intersectObject(boat, true); if (h.length) { boat.userData.onTarp?.(); return true; } }
  if (step === 'choose') {
    for (const k in objects) {
      const o = objects[k]; if (o.chosen) continue;
      // יעד נדיב: כדור סביב החפץ
      const c = o.g.position, toC = c.clone().sub(origin), t = toC.dot(dir); if (t < 0) continue;
      if (origin.clone().add(dir.clone().multiplyScalar(t)).distanceTo(c) < 0.32) { pick(k); return true; }
    }
  }
  return false;
}
function onTap(x, y) {
  if (step === 'intro' || mode === 'xr') return;
  if (step === 'place' && mode !== 'xr') { placeBoat(ghost.position.clone()); return; }
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  if (!hitTest(ray.ray.origin.clone(), ray.ray.direction.clone()) && waitTap) waitTap();
}
const ctrl = renderer.xr.getController(0); scene.add(ctrl);
function onSelectXR() {
  if (step === 'place') { if (reticle.visible) placeBoat(reticle.position.clone()); return; }
  const o = new THREE.Vector3().setFromMatrixPosition(ctrl.matrixWorld), d = new THREE.Vector3(0, 0, -1).applyQuaternion(new THREE.Quaternion().setFromRotationMatrix(ctrl.matrixWorld));
  if (!hitTest(o, d) && waitTap) waitTap();
}

// ---------- התחלה ----------
detectMode().then(m => { mode = m; $('mode-note').textContent = MODE_TEXT[m]; });
$('start').onclick = async () => {
  await Promise.all(['hand', 'serif', 'ui'].map(k => document.fonts.load(font(k, 40), 'אבג')));
  initAudio();
  if (mode === 'xr') { try { await startXR(); } catch (e) { console.warn(e); mode = 'camera'; } }
  if (mode === 'camera') await startCamera();
  if (mode === 'mouse') { scene.add(makeBackdrop()); scene.fog = new THREE.Fog(0x6b5550, 9, 26); }
  crickTimer = crickets(ac, ac.destination);
  $('intro').hidden = true; document.body.classList.add('started');
  step = 'place';
  if (mode === 'xr') hint('כוונו לרצפה והקישו כדי להניח את הסירה');
  else { ghost.visible = true; hint(mode === 'mouse' ? 'לחצו כדי להניח את הסירה' : 'הקישו כדי להניח את הסירה'); }
};
$('again').onclick = () => location.reload();

// ---------- לולאה ----------
const clock = new THREE.Clock(), tmp = new THREE.Vector3(), fwd = new THREE.Vector3();
renderer.setAnimationLoop((t, frame) => {
  const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;
  if (mode === 'camera' && gyro.ok) applyGyro();
  if (mode === 'mouse') camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
  const cam = renderer.xr.isPresenting ? renderer.xr.getCamera() : camera;
  cam.getWorldPosition(tmp); cam.getWorldDirection(fwd); camPos.copy(tmp);

  // AR: עיגול העיפרון על הרצפה, איפה שהסירה תעמוד
  if (frame && hitSource && step === 'place') {
    const hits = frame.getHitTestResults(hitSource);
    if (hits.length) { const pose = hits[0].getPose(renderer.xr.getReferenceSpace()); reticle.visible = true; reticle.position.setFromMatrixPosition(new THREE.Matrix4().fromArray(pose.transform.matrix)); reticle.scale.setScalar(1 + 0.05 * Math.sin(time * 3)); }
    else reticle.visible = false;
  }
  // לא-AR: סירת רפאים 2.6 מטר לפנים, על הרצפה
  if (ghost.visible) { const f = fwd.clone().setY(0).normalize(); const D = mode === 'mouse' ? 3.4 : 2.8; ghost.position.set(tmp.x + f.x * D, 0, tmp.z + f.z * D); ghost.rotation.y = Math.PI / 2; }

  // הופעת הסירה והחפצים
  [boat, ...Object.values(objects).map(o => o.g)].forEach(o => { if (o.userData.grow !== undefined && o.userData.grow < 1) { o.userData.grow = Math.min(1, o.userData.grow + dt * 1.4); const e = 1 - Math.pow(1 - o.userData.grow, 3); o.scale.setScalar(o === boat ? e : e * OBJ_S); } });
  growers.forEach(o => { if (o.userData.grow < 1) { o.userData.grow = Math.min(1, o.userData.grow + dt * 1.2); o.scale.setScalar(1 - Math.pow(1 - o.userData.grow, 3)); } });
  if (props.dust) animateDust(props.dust, time);
  if (props.lamp) { const f = 1 + Math.sin(time * 17) * 0.02 + Math.sin(time * 5.3) * 0.03; props.lamp.userData.light.intensity = 2.2 * f; props.lamp.userData.glow.material.opacity = 0.85 * f; }
  { // רוח קלה בברזנט
    const tg = boat.userData.tarp.geometry, pa = tg.attributes.position, b = tg.userData.base;
    for (let i = 0; i < pa.count; i++) { const x = b[i * 3], z = b[i * 3 + 2], edge = Math.max(0, Math.abs(x) - 0.3); pa.array[i * 3 + 1] = b[i * 3 + 1] + edge * 0.05 * Math.sin(time * 2.1 + z * 3 + x * 2); }
    pa.needsUpdate = true;
  }
  for (let i = figFades.length - 1; i >= 0; i--) { const f = figFades[i], d = f.to - f.v, st = dt * f.speed; f.v = Math.abs(d) <= st ? f.to : f.v + Math.sign(d) * st; f.f.userData.v = f.v; figureOpacity(f.f, f.v); if (f.v === f.to) figFades.splice(i, 1); }
  figs.forEach(f => animateFigure(f, time, tmp));
  // הברזנט עף הצידה
  const tp = boat.userData.tarp; if (boat.userData.lift !== undefined && tp.visible) {
    boat.userData.lift += dt * 0.7; const k = boat.userData.lift;
    tp.position.set(0.9 * k * k, 0.4 * Math.sin(Math.min(k, 1) * Math.PI), 0); tp.rotation.z = -1.4 * k; tp.material.opacity = Math.max(0, 1 - k * 0.9);
    if (k > 1.15) tp.visible = false;
  }
  // חפצים מרחפים; הטלפון של דנה רוטט; הנבחרים עולים
  for (const k in objects) {
    const o = objects[k];
    o.g.position.y = o.chosen ? Math.min(o.g.position.y + dt * 0.25, 1.45) : o.base + 0.03 * Math.sin(time * 1.6 + o.phase);
    o.g.rotation.y += dt * (o.chosen ? 1.2 : 0.35);
    if (o.g.userData.ringing && !o.chosen) o.g.rotation.z = Math.sin(time * 40) * 0.05 * (Math.sin(time * 1.5) > 0.4 ? 1 : 0);
    o.ringM.rotation.z += dt * 0.15;
  }
  tarpRing.rotation.z += dt * 0.1;
  // פאנלים פונים לשחקן
  world.children.forEach(o => { if (o.userData.billboard) { o.lookAt(tmp.x, o.position.y, tmp.z); } });
  // דהיות
  for (let i = fades.length - 1; i >= 0; i--) { const f = fades[i], d = f.to - f.m.opacity, s = dt * f.speed; if (Math.abs(d) <= s) { f.m.opacity = f.to; fades.splice(i, 1); } else f.m.opacity += Math.sign(d) * s; }
  // מאזין האודיו = המצלמה; הים 15 מטר מערבה מהסירה (או מהשחקן לפני ההנחה)
  if (ac) {
    const L = ac.listener, up = new THREE.Vector3(0, 1, 0).applyQuaternion(cam.getWorldQuaternion(new THREE.Quaternion()));
    if (L.positionX) { L.positionX.value = tmp.x; L.positionY.value = tmp.y; L.positionZ.value = tmp.z; L.forwardX.value = fwd.x; L.forwardY.value = fwd.y; L.forwardZ.value = fwd.z; L.upX.value = up.x; L.upY.value = up.y; L.upZ.value = up.z; }
    else { L.setPosition(tmp.x, tmp.y, tmp.z); L.setOrientation(fwd.x, fwd.y, fwd.z, up.x, up.y, up.z); }
    const sp = (boat.visible ? boat.position : tmp).clone().addScaledVector(WEST, 15);
    if (seaPanner.positionX) { seaPanner.positionX.value = sp.x; seaPanner.positionY.value = 1; seaPanner.positionZ.value = sp.z; } else seaPanner.setPosition(sp.x, 1, sp.z);
  }
  updateEdges(cam);
  renderer.render(scene, camera);
});

// נקודות בשולי המסך שמצביעות על מה שאפשר לגעת בו ולא רואים
function updateEdges(cam) {
  const box = $('edges'); const targets = step === 'choose' ? Object.values(objects).filter(o => !o.chosen).map(o => o.g.position) : step === 'tarp' ? [boat.position] : [];
  while (box.children.length < targets.length) box.append(Object.assign(document.createElement('div'), { className: 'dot' }));
  [...box.children].forEach((d, i) => {
    const p = targets[i]; if (!p) { d.style.opacity = 0; return; }
    const v = p.clone().project(cam), behind = v.z > 1;
    let x = v.x, y = v.y; if (behind) { x = -x; y = -y; }
    const inside = !behind && Math.abs(x) < 0.95 && Math.abs(y) < 0.95;
    if (inside) { d.style.opacity = 0; return; }
    const m = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= m; y /= m;
    d.style.left = ((x * 0.92 + 1) / 2 * innerWidth) + 'px'; d.style.top = ((-y * 0.88 + 1) / 2 * innerHeight) + 'px'; d.style.opacity = 0.85;
  });
}

addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// לבדיקות בלבד
window.__dbg = { pick: k => pick(k), look, get step() { return step; }, tarp: () => boat.userData.onTap?.() || boat.userData.onTarp?.(), next: () => waitTap?.() };
