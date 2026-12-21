// משפט אחד, משמעות גדולה · תחנה 1 (פתיחה), כמשחק בגוף ראשון: השחקן הוא אורי.
// הסיפור הוא התסריט: דמויות מדברות בבועות, אורי חושב בבועת מחשבה, והפעולות הן של השחקן.
// מסתכלים סביב בסיבוב הטלפון (גירוסקופ) או בגרירה (מגע/עכבר).
import * as THREE from 'three';
import { makePerson, animatePerson, bubble } from './people.js';
import { buildWorld, glow } from './world.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const mobile = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile || devicePixelRatio < 2.5 });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 70 : 62, innerWidth / innerHeight, 0.05, 200);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const SIT = new THREE.Vector3(-0.35, 1.12, 0.35), STAND = new THREE.Vector3(0.3, 1.62, -1.8);
rig.position.copy(SIT);

const W = buildWorld(scene);
const boat = W.boat, tarp = boat.userData.tarp;

// ---------- אבק זהוב ----------
const dust = (() => {
  const n = 220, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 12, Math.random() * 3, -Math.random() * 10 + 1], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,225,170,1)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.base = p.slice(); scene.add(m); return m;
})();

// ---------- סימן אחד לכל מה שאפשר לגעת בו: טבעת אור + חץ קופץ ----------
const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.strokeStyle = '#fff4d6'; x.lineCap = 'round'; for (let k = 0; k < 2; k++) { x.lineWidth = 9 - k * 4; x.globalAlpha = 0.95 - k * 0.4; x.beginPath(); for (let a = 0; a <= 6.4; a += 0.05) { const r = 100 + Math.sin(a * 3 + k) * 4 + k * 8, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; a ? x.lineTo(px, py) : x.moveTo(px, py); } x.stroke(); } return new THREE.CanvasTexture(c); })();
const arrowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff4d6'; x.strokeStyle = '#3b2a22'; x.lineWidth = 8; x.lineJoin = 'round'; x.beginPath(); x.moveTo(30, 40); x.lineTo(98, 40); x.lineTo(64, 100); x.closePath(); x.fill(); x.stroke(); return new THREE.CanvasTexture(c); })();
const markers = [];
function marker(pos, r = 0.5, h = 1.0) {
  const g = new THREE.Group(); g.position.copy(pos);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2), new THREE.MeshBasicMaterial({ map: ringTex, transparent: true, depthWrite: false, opacity: 0 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.02; g.add(ring);
  const arrow = new THREE.Sprite(new THREE.SpriteMaterial({ map: arrowTex, transparent: true, depthTest: false, opacity: 0 })); arrow.scale.setScalar(0.28); arrow.position.y = h; arrow.renderOrder = 40; g.add(arrow);
  g.userData = { ring, arrow, h, on: 1 }; scene.add(g); markers.push(g); return g;
}
function unmark(m) { m.userData.on = 0; setTimeout(() => { scene.remove(m); markers.splice(markers.indexOf(m), 1); }, 600); }

// ---------- אודיו רך ----------
let ac, master;
function initAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
  // ים רחוק מהמערב
  const b = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const sw = ac.createGain(); sw.gain.value = 0.5; const lfo = ac.createOscillator(); lfo.frequency.value = 0.1; const lg = ac.createGain(); lg.gain.value = 0.35; lfo.connect(lg).connect(sw.gain); lfo.start();
  const pan = new PannerNode(ac, { panningModel: 'HRTF', positionX: -30, positionY: 1, positionZ: -4, refDistance: 6, rolloffFactor: 0.3 });
  s.connect(lp).connect(sw).connect(pan).connect(master); s.start();
  // צרצרים
  setInterval(() => { const t0 = ac.currentTime + 0.05; [-0.7, 0.6].forEach((p, i) => { if (Math.random() < 0.55) { const o = ac.createOscillator(), g = ac.createGain(), sp = new StereoPannerNode(ac, { pan: p }); o.frequency.value = 4200 + Math.random() * 300; for (let k = 0; k < 3; k++) { const t = t0 + i * 0.4 + k * 0.05; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.008, t + 0.01); g.gain.linearRampToValueAtTime(0, t + 0.035); } o.connect(g).connect(sp).connect(master); o.start(t0); o.stop(t0 + 1); } }); }, 1300);
}
function tone(f1, f2 = f1, dur = 0.12, vol = 0.05, type = 'sine') {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.15);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.2);
}
const sfx = {
  pop: () => tone(520, 700, 0.07, 0.03), // בועה מופיעה
  tap: () => { tone(330, 300, 0.08, 0.05, 'triangle'); tone(660, 600, 0.05, 0.015); }, // בחירה: "טוק" עץ רך
  note: () => { tone(880, 880, 0.08, 0.02); setTimeout(() => tone(1175, 1175, 0.1, 0.02), 90); },
  step: () => { if (!ac) return; const b = ac.createBuffer(1, 2400, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 700; const g = ac.createGain(); g.gain.value = 0.06; s.connect(f).connect(g).connect(master); s.start(); },
  rustle: () => { if (!ac) return; const n = ac.sampleRate * 0.9, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.6; const g = ac.createGain(); g.gain.value = 0.12; s.connect(f).connect(g).connect(master); s.start(); },
};
let ringT = null;
function ring(on) { clearInterval(ringT); if (!on) return; const r = () => { [0, 0.18, 0.5, 0.68].forEach((d, i) => setTimeout(() => tone(i % 2 ? 1320 : 990, i % 2 ? 1320 : 990, 0.09, 0.03), d * 1000)); navigator.vibrate?.([200, 100, 200]); }; r(); ringT = setInterval(r, 2000); }

// ---------- מבט: גירוסקופ + גרירה ----------
const look = { yaw: 0, pitch: -0.08, drag: false, x: 0, y: 0, moved: 0, gyro: false };
const g = { a: 0, b: 90, gm: 0, yaw0: null };
addEventListener('deviceorientation', e => { if (e.alpha == null) return; g.a = e.alpha; g.b = e.beta; g.gm = e.gamma; look.gyro = true; });
const eul = new THREE.Euler(), qz = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), Z = new THREE.Vector3(0, 0, 1), Y = new THREE.Vector3(0, 1, 0);
function updateLook() {
  if (look.gyro) {
    const d = THREE.MathUtils.degToRad, o = d(screen.orientation?.angle ?? window.orientation ?? 0);
    eul.set(d(g.b), d(g.a), -d(g.gm), 'YXZ'); camera.quaternion.setFromEuler(eul).multiply(q1).multiply(qz.setFromAxisAngle(Z, -o));
    if (g.yaw0 === null) { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion); g.yaw0 = Math.atan2(f.x, -f.z); }
    camera.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(Y, g.yaw0 + look.yaw));
  } else camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
}
canvas.addEventListener('pointerdown', e => { look.drag = true; look.x = e.clientX; look.y = e.clientY; look.moved = 0; });
addEventListener('pointerup', e => { if (look.drag && look.moved < 10) onTap(e.clientX, e.clientY); look.drag = false; });
addEventListener('pointermove', e => {
  if (!look.drag) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
  look.yaw += dx * 0.005 * (look.gyro ? 1 : 1); if (!look.gyro) look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.004, -1.2, 1.2);
});

// ---------- HUD ----------
const hint = t => { $('hint').hidden = !t; if (t) $('hint').textContent = t; };
let waitTap = null;
const sleep = ms => new Promise(r => setTimeout(r, ms));
const readMs = t => Math.max(2200, t.length * 65 + 900);
const tapOrTime = ms => Promise.race([sleep(ms), new Promise(r => (waitTap = r))]).then(() => { waitTap = null; });
function note(time, text, cls = '') { $('phone').hidden = false; const li = document.createElement('li'); li.className = cls; li.innerHTML = `<b>${time}</b>`; li.append(text); $('notes').append(li); $('clock').textContent = time; sfx.note(); return li; }
async function think(text) { const t = $('think'); t.textContent = text; t.hidden = false; t.classList.remove('out'); sfx.pop(); await tapOrTime(readMs(text)); t.classList.add('out'); await sleep(300); t.hidden = true; }
async function voice(who, text) { const v = $('voice'); v.querySelector('.who').textContent = who; v.querySelector('.what').textContent = text; v.hidden = false; sfx.pop(); await tapOrTime(readMs(text)); v.hidden = true; }

// בועת דיבור מעל דמות
const bubbles = [];
async function say(person, text, opt = {}) {
  const b = bubble(text, opt); b.userData.owner = person; b.userData.h = opt.h ?? 1.95 * person.userData.body.scale.y; scene.add(b); bubbles.push(b);
  person.userData.talk = !opt.think; sfx.pop();
  await tapOrTime(readMs(text));
  person.userData.talk = false; b.userData.out = true; setTimeout(() => { scene.remove(b); bubbles.splice(bubbles.indexOf(b), 1); }, 400);
}
// הליכה לאורך נקודות
async function walk(p, pts, speed = 1.1) {
  p.userData.walk = 1; let last = 0;
  for (const to of pts) {
    const from = p.position.clone(), dist = from.distanceTo(to), dur = dist / speed * 1000, t0 = performance.now();
    const yaw = Math.atan2(to.x - from.x, to.z - from.z); p.rotation.y = yaw;
    while (true) { const k = Math.min(1, (performance.now() - t0) / dur); p.position.lerpVectors(from, to, k); if (performance.now() - last > 330) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); }
  }
  p.userData.walk = 0;
}
function face(p, target) { p.rotation.y = Math.atan2(target.x - p.position.x, target.z - p.position.z); }
// אורי קם והולך: תנועת מצלמה רכה
async function move(to, dur = 2400) { const from = rig.position.clone(), t0 = performance.now(); let last = 0; while (true) { const k = Math.min(1, (performance.now() - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; rig.position.lerpVectors(from, to, e); rig.position.y += Math.sin(k * Math.PI * 6) * 0.015; if (performance.now() - last > 420 && k < 0.95) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); } }

// ---------- קלט ----------
const ray = new THREE.Raycaster(); const taps = []; // {obj, radius, cb}
function onTapOn(obj, cb, radius = 0.6) { const t = { obj, cb, radius }; taps.push(t); return () => taps.splice(taps.indexOf(t), 1); }
function onTap(x, y) {
  if (!started) return;
  ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1), camera);
  let best = null, bd = 1e9; const c = new THREE.Vector3();
  for (const t of taps) { t.obj.getWorldPosition(c); const d = ray.ray.distanceToPoint(c), along = c.clone().sub(ray.ray.origin).dot(ray.ray.direction); if (along > 0 && d < t.radius && along < bd) { best = t; bd = along; } }
  if (best) { sfx.tap(); best.cb(); return; }
  waitTap?.();
}
const tapOnce = (obj, radius) => new Promise(r => { const off = onTapOn(obj, () => { off(); r(); }, radius); });

// ---------- התסריט ----------
const people = {};
const PEOPLE = {
  mom: { name: 'אמא', went: 'הלכתי למטבח, אל אמא.', echo: 'אני לא יודעת לשחות, אורי.' },
  yosef: { name: 'יוסף', went: 'הלכתי לנגרייה של יוסף.', echo: 'אבא שלך סיים את הסירה לפני 8 שנים. בוא, תראה.' },
  nadav: { name: 'נדב', went: 'נסעתי לנדב, למסעדה.', echo: 'לפני 3 שנים הוא שאל אותי כמה נותנים על סירה כזאת.' },
  dana: { name: 'דנה', went: 'התקשרתי לדנה.', echo: 'אורי, אני סיפרתי לך למה הסירה בחצר.' },
};
let started = false, picked = [];

async function story() {
  await sleep(1800);
  // 1. מאיר מתקשר
  $('call').hidden = false; ring(true);
  await new Promise(r => ($('answer').onclick = () => { sfx.tap(); r(); }));
  ring(false); $('call').hidden = true;
  await voice('מאיר · חרט מצבות', 'גילוי המצבה בעוד כשבוע, ואני חורט מחר.');
  await voice('מאיר · חרט מצבות', 'אמא שלך אמרה שאת השורה אתה מביא. עד מחר ב־8:00 בבוקר, בסדר?');
  note('18:30', 'מאיר: שורה למצבה של אבא, עד 8:00.');
  // 2. הטיוטות: השחקן מוחק אותן בעצמו
  await think('שורה אחת. אני כותב סלוגנים למחייתי. כמה קשה זה יכול להיות?');
  for (const d of ['אב ובעל אהוב.', 'איש משפחה.']) {
    const li = note('18:31', d, 'draft'); const x = document.createElement('button'); x.className = 'x'; x.textContent = '✕'; li.append(x); hint('מחקו את הטיוטה');
    await new Promise(r => (x.onclick = () => { sfx.tap(); li.classList.add('struck'); x.remove(); r(); }));
    hint(null); await sleep(500);
  }
  await think('כל משפט מתאים לאלף אנשים. אף אחד מהם לא בנה סירה 19 שנה והשאיר אותה על 4 בלוקים בחצר.');
  // 3. אמא יוצאת מהמטבח
  const mom = makePerson('mom'); people.mom = mom; mom.position.set(0.25, 0.62, 0.72); scene.add(mom);
  await walk(mom, [new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.95, 0, -1.9)], 0.9);
  face(mom, rig.position);
  await say(mom, 'שמעתי שמאיר התקשר.');
  await say(mom, 'אתה תמצא משהו. אתה מכיר את אבא.');
  face(mom, boat.position.clone().setX(-6)); // לא מסתכלת על הסירה
  await sleep(700); face(mom, rig.position);
  await say(mom, 'נדב, החבר שלך, רוצה לקנות את הסירה.');
  await say(mom, 'אם אגיד לו כן, תבוא משאית מחר ב־7:00 בבוקר לאסוף אותה.');
  note('18:35', 'אמא: נדב רוצה לקנות את הסירה. המשאית ב־7:00.');
  walk(mom, [new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.25, 0.62, 0.72)], 0.9).then(() => { scene.remove(mom); momWindow.visible = true; });
  await think('אם הייתי באמת מכיר את אבא, הייתי יודע למה אדם בונה סירה 19 שנה ולא מוריד אותה לים.');
  // 4. לקום וללכת לסירה
  let m = marker(new THREE.Vector3(0.2, 0, -2.6), 0.55, 1.3); hint('לכו אל הסירה');
  await tapOnce(boat.userData.hull, 2.0); unmark(m); hint(null);
  await move(STAND);
  // 5. להסיר את הברזנט
  m = marker(boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.75)), 0.4, 1.05); hint('משכו את הברזנט');
  await tapOnce(tarp, 2.0); unmark(m); hint(null);
  sfx.rustle(); pullTarp = 0;
  await sleep(1500);
  await think('בגיל 12 הייתי בטוח שבקיץ הבא נשוט בה. בגיל 16 הפסקתי לשאול.');
  await think('הים 600 מטר מכאן. רק 4 אנשים אולי יודעים למה היא עדיין פה.');
  await think('עד הבוקר אספיק לדבר רק עם 2 מהם.');
  // 6. ארבעה כיוונים בעולם. בוחרים 2
  showChoices();
}

let momWindow;
function momSilhouette() { // הצללית של אמא בחלון המטבח
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(80,45,40,0.75)';
  x.beginPath(); x.arc(64, 40, 18, 0, 7); x.fill(); x.beginPath(); x.arc(64, 20, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(30, 128); x.quadraticCurveTo(36, 62, 64, 60); x.quadraticCurveTo(92, 62, 98, 128); x.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.set(2.25, 1.55, 0.86); m.rotation.y = Math.PI; return m;
}

function showChoices() {
  const yosef = makePerson('yosef'), nadav = makePerson('nadav');
  people.yosef = yosef; people.nadav = nadav;
  yosef.position.copy(W.spots.yosef); nadav.position.copy(W.spots.nadav);
  scene.add(yosef, nadav);
  [yosef, nadav].forEach(p => { face(p, rig.position); p.userData.wave = 1; });
  // הטלפון שנשאר על המדרגה, דנה מתקשרת
  const phone = new THREE.Group(); const sc = document.createElement('canvas'); sc.width = 64; sc.height = 128; const x = sc.getContext('2d'); x.fillStyle = '#1d2c44'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fff'; x.font = '600 18px Heebo'; x.textAlign = 'center'; x.fillText('דנה', 32, 50); x.fillStyle = '#3fae6a'; x.beginPath(); x.arc(32, 98, 10, 0, 7); x.fill();
  phone.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.16), new THREE.MeshBasicMaterial({ color: 0x111111 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.145), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.006; phone.add(scr);
  const pg = glow('rgba(150,200,255,', 0.5); pg.position.y = 0.05; phone.add(pg);
  phone.position.copy(W.spots.dana); phone.rotation.y = 0.3; scene.add(phone); people.dana = phone;
  const anchors = { mom: momWindow, yosef, nadav, dana: phone };
  const mk = { mom: marker(new THREE.Vector3(2.25, 0, 0.45), 0.6, 2.35), yosef: marker(W.spots.yosef, 0.55, 2.2), nadav: marker(W.spots.nadav, 0.55, 2.35), dana: marker(W.spots.dana.clone().setY(0.63), 0.25, 0.4) };
  const labels = {};
  for (const k in anchors) {
    labels[k] = bubble(PEOPLE[k].name + '?', { max: 12 }); labels[k].userData.owner = k === 'mom' ? momWindow : k === 'dana' ? phone : anchors[k]; labels[k].userData.h = k === 'mom' ? 0.6 : k === 'dana' ? 0.25 : 2.0; labels[k].userData.small = true; scene.add(labels[k]); bubbles.push(labels[k]);
    onTapOn(anchors[k], () => pick(k, mk, labels), k === 'dana' ? 0.35 : 0.8);
  }
  hint('בחרו 2 מתוך 4');
}

async function pick(k, mk, labels) {
  if (picked.includes(k) || picked.length >= 2 || busy) return;
  busy = true; picked.push(k); unmark(mk[k]); labels[k].userData.out = true;
  note(picked.length === 1 ? '19:00' : '21:30', PEOPLE[k].went, 'uri');
  hint(null);
  if (k === 'dana') { ring(false); await voice('דנה', PEOPLE.dana.echo); }
  else if (k === 'mom') { await say(momWindow, PEOPLE.mom.echo, { h: 0.55 }); }
  else { const p = people[k]; p.userData.wave = 0; await say(p, PEOPLE[k].echo); }
  busy = false;
  if (picked.length < 2) { hint('ועוד אחד'); return; }
  for (const x in mk) if (!picked.includes(x)) { unmark(mk[x]); labels[x].userData.out = true; }
  await sleep(1200);
  const n = picked.map(x => PEOPLE[x].name), miss = Object.keys(PEOPLE).filter(x => !picked.includes(x)).map(x => PEOPLE[x].name);
  $('outro-title').textContent = `הלכת אל ${n[0]} ואל ${n[1]}.`;
  $('outro-body').textContent = `את ${miss[0]} ואת ${miss[1]} כבר לא תספיק לשאול הלילה. בגרסה המלאה: שני הביקורים, לילה בתוך הסירה, המשאית של 7:00, והשורה שתיחרט על האבן.`;
  $('outro').hidden = false;
}
let busy = false, pullTarp = null;

// ---------- התחלה ----------
momWindow = momSilhouette(); momWindow.visible = false; scene.add(momWindow);
momWindow.userData.body = { scale: { y: 1 } }; // לבועות
$('start').onclick = async () => {
  await Promise.all(["500 40px Heebo", "700 40px 'Amatic SC'"].map(f => document.fonts.load(f, 'אבג')));
  initAudio();
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { await DeviceOrientationEvent.requestPermission(); } catch (e) { } }
  $('intro').hidden = true; document.body.classList.add('started'); started = true;
  await sleep(600);
  hint(look.gyro ? 'סובבו את הטלפון כדי להסתכל סביב' : 'גררו כדי להסתכל סביב');
  setTimeout(() => hint(null), 3500);
  story();
};
$('again').onclick = () => location.reload();
$('mode-note').textContent = mobile ? 'מסתכלים סביב בסיבוב הטלפון, ומקישים על מה שמסומן.' : 'גוררים עם העכבר כדי להסתכל סביב, ולוחצים על מה שמסומן.';

// ---------- לולאה ----------
const clock = new THREE.Clock(), camPos = new THREE.Vector3(), fwd = new THREE.Vector3(), tmp = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  updateLook(); camera.getWorldPosition(camPos); camera.getWorldDirection(fwd);
  for (const k in people) if (people[k].userData.legs) animatePerson(people[k], t, dt, camPos);
  // בועות: מעל הבעלים, בגודל קבוע על המסך
  for (const b of bubbles) {
    const o = b.userData.owner; o.getWorldPosition(tmp); b.position.set(tmp.x, tmp.y + b.userData.h, tmp.z);
    const dist = b.position.distanceTo(camPos), hpx = (b.userData.small ? 0.1 : 0.14) * dist;
    b.scale.set(hpx * b.userData.aspect, hpx, 1);
    const target = b.userData.out ? 0 : 1; b.material.opacity += (target - b.material.opacity) * Math.min(1, dt * 8);
  }
  for (const m of markers) { const u = m.userData; u.ring.material.opacity += (u.on * 0.9 - u.ring.material.opacity) * Math.min(1, dt * 5); u.arrow.material.opacity = u.ring.material.opacity; u.arrow.position.y = u.h + Math.abs(Math.sin(t * 3)) * 0.12; u.ring.rotation.z += dt * 0.3; const d = m.position.distanceTo(camPos); u.arrow.scale.setScalar(Math.max(0.22, d * 0.06)); }
  // ברזנט: רוח, ואז נמשך הצידה
  const tg = tarp.geometry, pa = tg.attributes.position, base = tg.userData.base;
  for (let i = 0; i < pa.count; i++) { const z = base[i * 3 + 2], x = base[i * 3], e = Math.max(0, Math.abs(z) - 0.3); pa.array[i * 3 + 1] = base[i * 3 + 1] + e * 0.06 * Math.sin(t * 2.2 + x * 3 + z * 2); }
  pa.needsUpdate = true;
  if (pullTarp !== null && tarp.visible) { pullTarp += dt * 0.8; const k = pullTarp; tarp.position.set(0, 0.45 * Math.sin(Math.min(k, 1) * Math.PI), -1.6 * k * k); tarp.rotation.x = -0.9 * k; tarp.material.opacity = Math.max(0, 1 - Math.max(0, k - 0.6) * 1.5); if (k > 1.4) tarp.visible = false; }
  // אבק, מנורה, חתול, כביסה
  const dp = dust.geometry.attributes.position, db = dust.userData.base; for (let i = 0; i < dp.count; i++) { dp.array[i * 3] = db[i * 3] + Math.sin(t * 0.15 + i) * 0.3; dp.array[i * 3 + 1] = db[i * 3 + 1] + Math.sin(t * 0.22 + i * 1.7) * 0.15; } dp.needsUpdate = true;
  const f = 1 + Math.sin(t * 13) * 0.02 + Math.sin(t * 4.1) * 0.04; W.lamp.light.intensity = 4 * f; W.lamp.glow.material.opacity = 0.9 * f;
  W.catTail.rotation.z = 1.3 + Math.sin(t * 1.3) * 0.25;
  W.laundry.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.7 + i) * 0.12; });
  if (momWindow.visible) momWindow.position.x = 2.25 + Math.sin(t * 0.4) * 0.25;
  updateEdges();
  renderer.render(scene, camera);
});

// נקודות בשולי המסך שמצביעות על סימונים שלא רואים
function updateEdges() {
  const box = $('edges'), list = markers.filter(m => m.userData.on);
  while (box.children.length < list.length) box.append(Object.assign(document.createElement('div'), { className: 'dot' }));
  [...box.children].forEach((d, i) => {
    const m = list[i]; if (!m) { d.style.opacity = 0; return; }
    const v = m.position.clone().setY(m.userData.h * 0.6).project(camera), behind = v.z > 1; let x = v.x, y = v.y; if (behind) { x = -x; y = -y; }
    if (!behind && Math.abs(x) < 0.95 && Math.abs(y) < 0.95) { d.style.opacity = 0; return; }
    const mm = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= mm; y /= mm;
    d.style.left = ((x * 0.93 + 1) / 2 * innerWidth) + 'px'; d.style.top = ((-y * 0.88 + 1) / 2 * innerHeight) + 'px'; d.style.opacity = 0.9;
  });
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// לבדיקות בלבד
window.__dbg = { look, next: () => waitTap?.(), tapAt: (o) => { for (const t of taps) if (t.obj === o || o === undefined) { t.cb(); return; } }, taps, boat, tarp, people, pick: k => document.dispatchEvent(new CustomEvent('dbgpick', { detail: k })), get rig() { return rig.position; } };
