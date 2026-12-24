// משפט אחד, משמעות גדולה · המשחק המלא, בגוף ראשון: השחקן הוא אורי.
// הסיפור (v40) הוא התסריט. אין מספר: דמויות מדברות בבועות, אורי חושב בבועת מחשבה,
// והטלפון שביד של אורי רוטט ועולה מול העיניים כשמישהו מתקשר, כשכותבים פתק או כשצריך לבחור.
// מסתכלים סביב בסיבוב הטלפון (גירוסקופ) או בגרירה. מקישים על מה שמסומן בטבעת אור.
import * as THREE from 'three';
import { makePerson, animatePerson, bubble, toon } from './people.js';
import { buildWorld, glow, box, canvasTex } from './world.js';
import { makePhone } from './phone.js';
import { buildWorkshop, buildBeach, buildCemetery, buildTruck, waves, buildLiving, buildFrame, buildPesach, buildStars } from './places.js';
import { PHRASE, PENCIL, BOAT_PHRASE, epitaph, WHY, mirror, trait } from './story.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const mobile = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile || devicePixelRatio < 2.5 });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 70 : 62, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const SIT = new THREE.Vector3(-0.35, 1.12, 0.35), STAND = new THREE.Vector3(0.3, 1.62, -1.8);
rig.position.copy(SIT);

const W = buildWorld(scene);
const boat = W.boat, tarp = boat.userData.tarp;
const shop = buildWorkshop(), beach = buildBeach(), cem = buildCemetery(), truck = buildTruck();
const living = buildLiving(), frame = buildFrame(), pesach = buildPesach(), stars = buildStars();
scene.add(shop.g, beach.g, cem.g, living.g, stars); frame.g.position.copy(W.boat.position); frame.g.visible = false; W.yard.add(frame.g); pesach.g.position.set(-1.0, 0, -0.6); pesach.g.visible = false; W.yard.add(pesach.g); truck.g.visible = false; truck.g.position.set(1.6, 0, -8.8); W.yard.add(truck.g);
const phone = makePhone(camera);
// צללים אמיתיים: השמש עוקבת אחרי השחקן, כך שמפת הצל קטנה וחדה
{ const s = W.sun; s.castShadow = true; s.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); const c = s.shadow.camera; c.left = c.bottom = -12; c.right = c.top = 12; c.near = 1; c.far = 60; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; s.shadow.radius = 3; scene.add(s.target); }
function shadowAll(root) { root.traverse(o => { if (!o.isMesh || o.material?.isMeshBasicMaterial || o.material?.isSpriteMaterial) return; const tr = o.material?.transparent && o.material.opacity < 0.9; o.receiveShadow = true; if (!tr) o.castShadow = true; }); }
shadowAll(scene);
// פנס הטלפון
const torch = new THREE.SpotLight(0xfff4dc, 0, 6, 0.5, 0.6, 1.2); torch.position.set(0, -0.05, 0); camera.add(torch); const torchT = new THREE.Object3D(); torchT.position.set(0, 0.1, -1); camera.add(torchT); torch.target = torchT;

// ---------- אבק זהוב ----------
const dust = (() => {
  const n = 220, p = new Float32Array(n * 3); for (let i = 0; i < n; i++) p.set([(Math.random() - 0.5) * 12, Math.random() * 3, -Math.random() * 10 + 1], i * 3);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d'); const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,225,170,1)'); gr.addColorStop(1, 'rgba(255,200,130,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32);
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: 0.05, map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })); m.userData.base = p.slice(); W.yard.add(m); return m;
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
function unmark(m) { if (!m || !m.userData.on) return; m.userData.on = 0; setTimeout(() => { scene.remove(m); const i = markers.indexOf(m); if (i >= 0) markers.splice(i, 1); }, 600); }

// ---------- אודיו רך: ים, רוח, ובלי צפצופים ----------
let ac, master, seaGain, hum;
function initAudio() {
  ac = new (window.AudioContext || window.webkitAudioContext)(); master = ac.createGain(); master.gain.value = 0.9; master.connect(ac.destination);
  const b = ac.createBuffer(1, ac.sampleRate * 6, ac.sampleRate), d = b.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = (l + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = l * 3.5; }
  const s = ac.createBufferSource(); s.buffer = b; s.loop = true; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 500;
  const sw = ac.createGain(); sw.gain.value = 0.5; const lfo = ac.createOscillator(); lfo.frequency.value = 0.1; const lg = ac.createGain(); lg.gain.value = 0.35; lfo.connect(lg).connect(sw.gain); lfo.start();
  seaGain = ac.createGain(); seaGain.gain.value = 0;
  const pan = new PannerNode(ac, { panningModel: 'HRTF', positionX: -30, positionY: 1, positionZ: -4, refDistance: 6, rolloffFactor: 0.3 });
  s.connect(lp).connect(sw).connect(seaGain).connect(pan).connect(master); s.start();
  seaGain.gain.linearRampToValueAtTime(1, ac.currentTime + 5); // הים עולה לאט עם הפתיחה
}
function setSea(v, t = 2) { if (seaGain) seaGain.gain.linearRampToValueAtTime(v, ac.currentTime + t); }
function tone(f1, f2 = f1, dur = 0.12, vol = 0.05, type = 'sine') {
  if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type;
  o.frequency.setValueAtTime(f1, t); o.frequency.exponentialRampToValueAtTime(f2, t + dur);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0008, t + dur + 0.2);
  o.connect(g).connect(master); o.start(t); o.stop(t + dur + 0.25);
}
function noise(dur, freq, vol, q = 0.7, type = 'bandpass') { if (!ac) return; const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(i / n * Math.PI); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const g = ac.createGain(); g.gain.value = vol; s.connect(f).connect(g).connect(master); s.start(); }
const sfx = {
  tap: () => tone(300, 280, 0.08, 0.035, 'triangle'), // "טוק" עץ רך ונמוך
  step: () => noise(0.06, 600, 0.05, 0.5, 'lowpass'),
  rustle: () => noise(0.9, 1300, 0.1, 0.6),
  sand: () => noise(0.25, 2600, 0.035, 1.2),
  paper: () => noise(0.3, 3200, 0.03, 0.8),
  // רטט: זמזום נמוך ועמום, כמו טלפון שרוטט ביד. לא צלצול
  buzz: () => { if (!ac) return; [0, 0.5].forEach(dl => { const o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter(), t = ac.currentTime + dl; o.type = 'sawtooth'; o.frequency.value = 140; f.type = 'lowpass'; f.frequency.value = 260; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.03); g.gain.setValueAtTime(0.05, t + 0.32); g.gain.linearRampToValueAtTime(0, t + 0.38); o.connect(f).connect(g).connect(master); o.start(t); o.stop(t + 0.4); }); navigator.vibrate?.([350, 150, 350]); },
  engine: (on) => { if (!ac) return; if (on && !hum) { const o = ac.createOscillator(), f = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.value = 48; f.type = 'lowpass'; f.frequency.value = 180; g.gain.value = 0; g.gain.linearRampToValueAtTime(0.06, ac.currentTime + 1.5); o.connect(f).connect(g).connect(master); o.start(); hum = { o, g }; } if (!on && hum) { hum.g.gain.linearRampToValueAtTime(0, ac.currentTime + 2); const h = hum; setTimeout(() => h.o.stop(), 2200); hum = null; } },
  chisel: () => { for (let i = 0; i < 10; i++) setTimeout(() => noise(0.08, 3800, 0.03, 3), i * 140); },
};
let buzzT = null;
function vibrate(on) { clearInterval(buzzT); phone.buzz = on ? 99 : 0; if (!on) return; sfx.buzz(); buzzT = setInterval(sfx.buzz, 1800); }

// ---------- מבט: גירוסקופ + גרירה ----------
const look = { yaw: Math.PI / 2, pitch: -0.05, drag: false, x: 0, y: 0, moved: 0, gyro: false, rub: null };
const gy = { a: 0, b: 90, gm: 0, yaw0: null };
let onStand = false; // על מעמד: בלי גירוסקופ, גוררים כדי להסתכל, מצלמה קדמית
addEventListener('deviceorientation', e => { if (e.alpha == null || onStand) return; gy.a = e.alpha; gy.b = e.beta; gy.gm = e.gamma; look.gyro = true; });
const eul = new THREE.Euler(), qz = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), Zax = new THREE.Vector3(0, 0, 1), Yax = new THREE.Vector3(0, 1, 0), devQ = new THREE.Quaternion();
const headingOf = q => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(-f.x, -f.z); };
function updateLook() {
  if (look.gyro) {
    const d = THREE.MathUtils.degToRad, o = d(screen.orientation?.angle ?? window.orientation ?? 0);
    eul.set(d(gy.b), d(gy.a), -d(gy.gm), 'YXZ'); devQ.setFromEuler(eul).multiply(q1).multiply(qz.setFromAxisAngle(Zax, -o));
    if (gy.yaw0 === null) gy.yaw0 = -headingOf(devQ);
    camera.quaternion.copy(devQ).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, gy.yaw0 + look.yaw));
  } else camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
}
// לכוון את המבט לנקודה (במעבר בין סצנות)
function aim(target, pitch = -0.05) { const p = rig.position, yaw = Math.atan2(-(target.x - p.x), -(target.z - p.z)); look.yaw = yaw; look.pitch = pitch; if (look.gyro) gy.yaw0 = -headingOf(devQ); }
const ndc = (x, y) => new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
canvas.addEventListener('pointerdown', e => {
  look.drag = true; look.x = e.clientX; look.y = e.clientY; look.moved = 0; look.rubbing = false;
  if (look.rub) { ray.setFromCamera(ndc(e.clientX, e.clientY), camera); if (ray.intersectObject(look.rub.obj, true)[0]) look.rubbing = true; }
});
addEventListener('pointerup', e => { if (look.drag && look.moved < 10) onTap(e.clientX, e.clientY); look.drag = false; look.rubbing = false; });
addEventListener('pointermove', e => {
  if (!look.drag) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
  if (look.rubbing) { look.rub.add((Math.abs(dx) + Math.abs(dy)) / innerWidth); return; }
  look.yaw += dx * 0.005; if (!look.gyro) look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.004, -1.2, 1.2);
});

// ---------- זמן ----------
const sp = () => window.__fast || 1;
const sleep = ms => new Promise(r => setTimeout(r, ms / sp()));
const readMs = t => Math.max(2400, t.length * 70 + 1000);
let waitTap = null;
const tapOrTime = ms => Promise.race([sleep(ms), new Promise(r => (waitTap = r))]).then(() => { waitTap = null; });

// ---------- בועות ----------
// בעולם: מעל דמות. במצלמה: המחשבות והדיבור של אורי, וקולות מהטלפון. גודל הטקסט קבוע על המסך
const bubbles = [];
function addBubble(b) { bubbles.push(b); return b; }
function dropBubble(b) { b.userData.out = true; setTimeout(() => { b.parent?.remove(b); const i = bubbles.indexOf(b); if (i >= 0) bubbles.splice(i, 1); }, 400); }
async function say(person, text, opt = {}) {
  for (const part of chunks(text)) {
    const b = bubble(part, opt); b.userData.owner = person; b.userData.h = opt.h ?? 1.95 * (person.userData.body?.scale.y ?? 1); scene.add(b); addBubble(b);
    person.userData.talk = !opt.think;
    await tapOrTime(readMs(part));
    person.userData.talk = false; dropBubble(b); await sleep(250);
  }
}
// במצלמה: think = מחשבה של אורי, me = אורי מדבר, voice = מישהו בטלפון
async function cam(text, kind = 'think', who = '') {
  for (const part of chunks(text)) {
    const b = bubble(part, { think: kind === 'think', who: kind === 'voice' ? who : '' });
    const up = phone.target > 0.5, y = up ? 0.17 : kind === 'me' ? -0.3 : -0.12;
    b.position.set(0, y, -1); b.userData.cam = true; camera.add(b); addBubble(b);
    await tapOrTime(readMs(part)); dropBubble(b); await sleep(250);
  }
}
const think = t => cam(t, 'think'), me = t => cam(t, 'me'), voice = (who, t) => cam(t, 'voice', who);
// פיצול טקסט ארוך לבועות קצרות, לפי משפטים
function chunks(text, max = 56) {
  const parts = text.match(/[^.?!״]+[.?!]+״?|[^.?!]+$/g)?.map(s => s.trim()).filter(Boolean) || [text], out = [];
  for (const p of parts) { const last = out[out.length - 1]; if (last && last.length + p.length < max) out[out.length - 1] = last + ' ' + p; else out.push(p); }
  return out;
}

// ---------- תנועה ----------
async function walk(p, pts, speed = 1.1) {
  p.userData.walk = 1; let last = 0;
  for (const to of pts) {
    const from = p.position.clone(), dist = from.distanceTo(to), dur = dist / speed * 1000 / sp(), t0 = performance.now();
    p.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    while (true) { const k = Math.min(1, (performance.now() - t0) / dur); p.position.lerpVectors(from, to, k); if (performance.now() - last > 330) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); }
  }
  p.userData.walk = 0;
}
function face(p, target) { p.rotation.y = Math.atan2(target.x - p.position.x, target.z - p.position.z); }
async function move(to, dur = 2400, steps = true) { const from = rig.position.clone(), t0 = performance.now(); dur /= sp(); let last = 0; while (true) { const k = Math.min(1, (performance.now() - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; rig.position.lerpVectors(from, to, e); if (steps) rig.position.y += Math.sin(k * Math.PI * 6) * 0.015; if (steps && performance.now() - last > 420 && k < 0.95) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); } }
async function tween(dur, fn) { const t0 = performance.now(); dur /= sp(); while (true) { const k = Math.min(1, (performance.now() - t0) / dur); fn(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, k); if (k >= 1) break; await sleep(16); } }

// ---------- מסך שחור בין סצנות ----------
async function fade(caption = '', narr = '') { const f = $('fade'); $('cap').textContent = caption; $('narr').textContent = narr; f.classList.add('on'); await sleep(1300); if (caption) await sleep(1600); if (narr) await tapOrTime(narr.length * 55 + 1200); }
async function unfade() { $('fade').classList.remove('on'); await sleep(1200); }

// ---------- קלט ----------
const ray = new THREE.Raycaster(); let taps = []; // {obj, radius, cb}
function onTapOn(obj, cb, radius = 0.6) { const t = { obj, cb, radius }; taps.push(t); return () => { taps = taps.filter(x => x !== t); }; }
function onTap(x, y) {
  if (!started) return;
  ray.setFromCamera(ndc(x, y), camera);
  const ph = phone.hit(ray); if (ph && phoneTap) { const f = phoneTap; if (f(ph) !== false) { sfx.tap(); return; } }
  if (ph) return;
  // קודם: מה שמתחת לאצבע. אחר כך: מה שבמרכז המבט (הכוונת). כך במשחק בגירוסקופ מסתכלים על משהו ומקישים איפה שנוח
  const best = pickAt(ray) || gazeT;
  if (best) { sfx.tap(); best.cb(); return; }
  waitTap?.();
}
const _c = new THREE.Vector3();
function pickAt(r) {
  let best = null, bd = 1e9;
  for (const t of [...taps, ...ambient]) { if (t.when && !t.when()) continue; t.obj.getWorldPosition(_c); const d = r.ray.distanceToPoint(_c), along = _c.clone().sub(r.ray.origin).dot(r.ray.direction); if (along > 0 && d < t.radius && along < bd) { best = t; bd = along; } }
  return best;
}
let gazeT = null; const gazeRay = new THREE.Raycaster(), CENTER = new THREE.Vector2(0, 0);
function updateGaze() { gazeRay.setFromCamera(CENTER, camera); gazeT = started ? pickAt(gazeRay) : null; $('reticle').classList.toggle('hot', !!gazeT); }
// דברים קטנים בעולם שתמיד אפשר לגעת בהם (ולא מקדמים את הסיפור)
const ambient = [];
let phoneTap = null;
const tapOnce = (obj, radius) => new Promise(r => { const fin = () => { off(); pend = null; r(); }, off = onTapOn(obj, fin, radius); pend = { tap: fin }; });
const phoneButton = (id) => new Promise(r => { const fin = () => { phoneTap = null; pend = null; r(); }; phoneTap = b => { if (b !== id) return false; fin(); }; pend = { tap: fin, phone: true }; });
let pend = null; // הפעולה שהמשחק מחכה לה (גם לבדיקות)

// ---------- רמז: כשהשחקן לא יודע מה לעשות, שורה קצרה בתחתית המסך אומרת בדיוק מה ----------
let hintDelay = 8000, hintProg = null, pendSeen = null, pendT = 0;
const onScreen = m => { const v = m.position.clone().setY(m.position.y + m.userData.h * 0.6).project(camera); return v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95; };
function hintText() {
  if (pend.hint) return pend.hint;
  if (pend.phone || phoneTap) return hands ? 'לצבוט באצבעות על הכפתור בטלפון' : 'לגעת בכפתור על הטלפון';
  const live = markers.filter(m => m.userData.on);
  if (live.length && !live.some(onScreen)) return look.gyro ? 'לסובב את הטלפון אל הנקודה בשולי המסך' : 'לגרור את המסך אל הנקודה בשוליים';
  return hands ? (onStand ? 'לצבוט באוויר מול המסך, על מה שמסומן' : 'להושיט יד ולצבוט על מה שמסומן') : mobile ? 'לגעת במה שמסומן בטבעת אור' : 'ללחוץ על מה שמסומן בטבעת אור';
}
let toastT = '', toastEnd = 0; const toast = t => { toastT = t; toastEnd = performance.now() + 4500; };
function updateHint(now) {
  if (now < toastEnd && hintProg === null) { $('hint-t').textContent = toastT; $('hint-bar').style.opacity = 0; $('hint').classList.add('on'); return; }
  if (pend !== pendSeen) { pendSeen = pend; pendT = now; }
  const show = started && pend && (now - pendT > hintDelay / sp() || hintProg !== null), el = $('hint');
  if (show) { const t = hintText(); if ($('hint-t').textContent !== t) $('hint-t').textContent = t; $('hint-bar').style.transform = `scaleX(${hintProg ?? 0})`; $('hint-bar').style.opacity = hintProg === null ? 0 : 1; }
  el.classList.toggle('on', !!show);
}

// בחירה בעולם: לכל אפשרות סימן + תווית קטנה. או בחירה על מסך הטלפון
function choose(opts, onPhone = false) {
  return new Promise(res => {
    const live = [];
    const done = id => { live.forEach(f => f()); phoneTap = null; pend = null; if (onPhone) { phone.mode = 'notes'; phone.draw(); } res(id); };
    if (onPhone) {
      phone.choices = opts.map(o => ({ t: o.t, id: o.id, sub: o.sub })); phone.ask = opts.ask || ''; phone.mode = 'choice'; phone.draw(); phone.raise();
      phoneTap = b => { if (!opts.some(o => o.id === b)) return false; done(b); };
    } else for (const o of opts) {
      const m = o.at ? marker(o.at, o.r ?? 0.5, o.mh ?? 1.2) : null;
      const lb = bubble(o.t, { max: 18 }); lb.userData.owner = o.obj; lb.userData.h = o.h ?? 1.2; lb.userData.small = true; scene.add(lb); addBubble(lb);
      const off = onTapOn(o.obj, () => done(o.id), o.radius ?? 0.7);
      live.push(() => { unmark(m); dropBubble(lb); off(); });
    }
    pend = { choose: done, ids: opts.map(o => o.id), phone: onPhone };
  });
}

// ---------- אור וזמן ביום ----------
const TIMES = {
  dusk: { bg: 0x8c6f7a, fog: 0xc99a86, hs: 0xffd9c4, hg: 0x6a4a35, hi: 1.25, sc: 0xffb070, si: 2.6, sky: 0xffffff, sun: 1, lamp: 1, win: 1.6, sp: [-10, 4, -2], rot: Math.PI },
  evening: { bg: 0x3a3f5c, fog: 0x4a4a66, hs: 0x9aa6d6, hg: 0x3a3040, hi: 0.75, sc: 0x8a90c0, si: 0.6, sky: 0x7d84b4, sun: 0, lamp: 1, win: 2.2, sp: [-10, 6, -2], rot: Math.PI },
  night: { bg: 0x0d1020, fog: 0x10142a, hs: 0x5a6aa0, hg: 0x101018, hi: 0.3, sc: 0x6070a0, si: 0.18, sky: 0x1e2440, sun: 0, lamp: 0.3, win: 2.5, sp: [-6, 10, 2], rot: Math.PI },
  dark: { bg: 0x05060c, fog: 0x06070e, hs: 0x2a3050, hg: 0x05050a, hi: 0.08, sc: 0x303860, si: 0.04, sky: 0x0b0e1a, sun: 0, lamp: 0, win: 0.6, sp: [-6, 10, 2], rot: Math.PI },
  dawn: { bg: 0xc9b4c0, fog: 0xe0c4b8, hs: 0xffe6d8, hg: 0x7a6a60, hi: 1.1, sc: 0xffd0a0, si: 1.8, sky: 0xffeeee, sun: 0, lamp: 0, win: 0.4, sp: [10, 4, 2], rot: 0 },
  noon: { bg: 0xf0dcc0, fog: 0xf2e2c8, hs: 0xfff4e4, hg: 0x8a7860, hi: 1.5, sc: 0xffe8c8, si: 2.4, sky: 0xfff0dc, sun: 0, lamp: 0, win: 0, sp: [-6, 10, 3], rot: Math.PI },
  day: { bg: 0xa9c4e0, fog: 0xcfdbe6, hs: 0xffffff, hg: 0x8a8070, hi: 1.4, sc: 0xfff0dc, si: 2.3, sky: 0xc4d8ff, sun: 0, lamp: 0, win: 0, sp: [5, 10, 3], rot: 0 },
};
let lampK = 1; const sunDir = new THREE.Vector3(-10, 4, -2).normalize().multiplyScalar(25);
function setTime(k) {
  const T = TIMES[k]; scene.background.set(T.bg); scene.fog.color.set(T.fog);
  W.hemi.color.set(T.hs); W.hemi.groundColor.set(T.hg); W.hemi.intensity = T.hi; W.sun.color.set(T.sc); W.sun.intensity = T.si; sunDir.set(...T.sp).normalize().multiplyScalar(25);
  W.sky.material.color.set(T.sky); W.sky.rotation.y = T.rot; W.sunS.visible = W.sunD.visible = W.shimmer.visible = !!T.sun;
  W.clouds.forEach(c => { c.material.color.set(T.sky); c.position.x = Math.abs(c.position.x) * (T.rot ? -1 : 1); });
  lampK = T.lamp; W.winLight.intensity = T.win; W.winGlow.visible = T.win > 0.3;
  dust.visible = k === 'dusk' || k === 'dawn' || k === 'noon';
  stars.visible = k === 'night' || k === 'dark' || k === 'evening'; stars.children[0].material.opacity = k === 'evening' ? 0.35 : 0.85;
}
function setPlace(k) { W.yard.visible = k === 'yard'; shop.g.visible = k === 'shop'; living.g.visible = k === 'living'; beach.g.visible = k === 'beach'; cem.g.visible = k === 'cem'; setSea(k === 'beach' ? 1.6 : (k === 'shop' || k === 'living') ? 0.2 : k === 'cem' ? 0.15 : 1); }

// ---------- הדמויות ----------
const cast = {};
function person(k, pos) { if (!cast[k]) { cast[k] = makePerson(k); scene.add(cast[k]); } const p = cast[k]; p.visible = true; if (pos) p.position.copy(pos); Object.assign(p.userData, { walk: 0, talk: 0, wave: 0, work: 0, reach: 0, sit: 0 }); return p; }
function clearCast() { for (const k in cast) cast[k].visible = false; for (const b of [...bubbles]) dropBubble(b); markers.forEach(unmark); taps = []; }

// ---------- מצב הסיפור ----------
const S = { memories: [], heardPesach: null, ink: null, met: [], mom: null, yosef: null, nadav: null, dana: null, alone: false, pencil: null, boat: null, line: null };
const has = k => S.met.includes(k);
const AT = () => ['19:00', '21:30'][S.met.length - 1];
const NAMES = { mom: 'אמא', yosef: 'יוסף', nadav: 'נדב', dana: 'דנה' };
const PLACE = { mom: 'המדרגות בחצר, עם אמא', yosef: 'הנגרייה של יוסף', nadav: 'המסעדה של נדב, על החוף', dana: 'החוף, שיחה עם דנה' };
const FACT = { mom: () => 'אמא לא יודעת לשחות. אבא חיכה לה.', yosef: () => 'יוסף: הסירה גמורה כבר 8 שנים.', nadav: () => 'נדב: אבא שאל על מחיר, בשבילי.' + (S.nadav === 'sold' ? ' לחצנו יד.' : ' ביקשתי זמן.'), dana: () => 'דנה: אבא חיכה שאבוא לדחוף.' };
let started = false;

// הטלפון: פתק נכתב אות אחר אות
async function typeNote(text, o = {}) { const n = { text: '', draft: true, ...o }; phone.notes.push(n); for (let i = 1; i <= text.length; i++) { n.text = text.slice(0, i); if (i % 2 === 0 || i === text.length) phone.draw(); await sleep(38); } return n; }
function addNote(time, text) { phone.time = time; phone.notes.push({ text: time + '  ' + text }); phone.draw(); }

// =====================================================================
//                                התסריט
// =====================================================================
async function opening() {
  setTime('dusk'); setPlace('yard'); rig.position.copy(SIT); aim(new THREE.Vector3(-20, 1.6, -6));
  await unfade();
  await sleep(4500); // זמן להסתכל סביב. ים, שקיעה, חתול
  await think('שבועיים.');
  await sleep(2500);
  await think('הסירה של אבא מאחוריי. הים 600 מטר מכאן.');
  await sleep(2500);
  // הטלפון רוטט בכיס, ואז עולה מהיד
  vibrate(true); await sleep(1500);
  phone.mode = 'call'; phone.who = 'מאיר'; phone.sub = 'חרט מצבות · שיחה נכנסת'; phone.time = '18:30'; phone.draw(); phone.raise();
  await phoneButton('answer');
  vibrate(false); phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
  await voice('מאיר', 'גילוי המצבה בעוד כשבוע, ואני חורט מחר.');
  await voice('מאיר', 'אמא שלך אמרה שאת השורה אתה מביא. עד מחר ב־8:00 בבוקר, בסדר?');
  await me('בסדר.');
  phone.mode = 'notes'; addNote('18:30', 'מאיר: שורה למצבה של אבא, עד 8:00.');
  await think('שורה אחת. אני כותב סלוגנים למחייתי. כמה קשה זה יכול להיות?');
  for (const d of ['אב ובעל אהוב.', 'איש משפחה.']) {
    const n = await typeNote(d, { deletable: true });
    await sleep(500); await phoneButton('del'); n.struck = true; n.deletable = false; phone.draw(); await sleep(500);
  }
  await think('כל משפט מתאים לאלף אנשים. אף אחד מהם לא בנה סירה 19 שנה.');
  phone.lower();
  // אמא יוצאת מהבית
  const mom = person('mom', new THREE.Vector3(0.25, 0.62, 0.72));
  await walk(mom, [new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.95, 0, -1.9)], 0.9);
  face(mom, rig.position);
  await say(mom, 'שמעתי שמאיר התקשר.');
  await say(mom, 'אתה תמצא משהו. אתה מכיר את אבא.');
  face(mom, new THREE.Vector3(-6, 0, -1.9)); await sleep(900); face(mom, rig.position); // לא מסתכלת על הסירה
  await say(mom, 'נדב, החבר שלך, רוצה לקנות את הסירה.');
  await say(mom, 'אם אגיד לו כן, תבוא משאית מחר ב־7:00 בבוקר לאסוף אותה.');
  phone.notes.push({ text: '18:35  אמא: נדב רוצה לקנות את הסירה. המשאית ב־7:00.' });
  walk(mom, [new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.25, 0.62, 0.72)], 0.9).then(() => { mom.visible = false; momWindow.visible = true; });
  await think('למה אדם בונה סירה 19 שנה, ולא מוריד אותה לים?');
  // אל הסירה
  let m = marker(new THREE.Vector3(0.2, 0, -2.6), 0.55, 1.3);
  await tapOnce(boat.userData.hull, 2.0); unmark(m);
  await move(STAND);
  m = marker(boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.75)), 0.4, 1.05);
  await tapOnce(tarp, 2.0); unmark(m);
  sfx.rustle(); pullTarp = 0;
  await sleep(1500);
  await think('בגיל 12 הייתי בטוח שבקיץ הבא נשוט בה. בגיל 16 הפסקתי לשאול.');
  await think('רק 4 אנשים אולי יודעים למה היא עדיין פה. עד הבוקר אספיק לדבר רק עם 2 מהם.');
}

// ארבעה כיוונים בחצר: יוסף בשער הצפוני, נדב בשער לחוף, אמא בחלון, הטלפון של דנה על המדרגה
let danaPhone;
async function pickVisit() {
  setPlace('yard'); rig.position.copy(STAND);
  const opts = [];
  if (!has('yosef')) { const p = person('yosef', W.spots.yosef); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'yosef', obj: p, at: W.spots.yosef, r: 0.55, mh: 2.4, h: 2.15, t: 'יוסף?', radius: 0.9 }); }
  if (!has('nadav')) { const p = person('nadav', W.spots.nadav); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'nadav', obj: p, at: W.spots.nadav, r: 0.55, mh: 2.5, h: 2.3, t: 'נדב?', radius: 0.9 }); }
  if (!has('mom')) { momWindow.visible = true; opts.push({ id: 'mom', obj: momWindow, at: new THREE.Vector3(2.25, 0, 0.45), r: 0.6, mh: 2.35, h: 0.6, t: 'אמא?', radius: 0.8 }); }
  if (!has('dana')) { danaPhone.visible = true; opts.push({ id: 'dana', obj: danaPhone, at: W.spots.dana.clone().setY(0.63), r: 0.25, mh: 0.4, h: 0.25, t: 'דנה?', radius: 0.4 }); }
  const k = await choose(opts);
  S.met.push(k);
  if (S.met.length === 1) addNote(AT(), { mom: 'הלכתי אל אמא.', yosef: 'הלכתי לנגרייה של יוסף.', nadav: 'נסעתי לנדב, למסעדה.', dana: 'התקשרתי לדנה.' }[k]);
  await fade(AT() + ' · ' + PLACE[k], { mom: 'אורי נשאר בחצר, עם אמא.', yosef: 'אורי הלך 2 רחובות, אל יוסף, הנגר הזקן.', nadav: 'אורי נסע אל החוף, אל המסעדה של נדב.', dana: 'אורי ירד לחוף, והתקשר לדנה.' }[k]);
  clearCast(); momWindow.visible = false; danaPhone.visible = false;
  await VISIT[k]();
}

// "הטיוטה": מה אורי הבין, ואז הוא כותב את זה בטלפון. הפעם לא מוחק
async function draft(k) {
  await think(WHY[k][S[k]].replace(/^אורי חשב: /, '').replace('אורי הסתכל', 'הסתכלתי').replace('בראשו של אורי', 'בראש שלי'));
  phone.mode = 'notes'; phone.raise(); await sleep(700);
  addNote(AT(), FACT[k]());
  await typeNote(PHRASE[k][S[k]] + '.');
  await sleep(900);
  if (S.met.length === 1) await think('הפעם לא מחקתי.'); else await sleep(1200);
  phone.lower();
}

const VISIT = {
  async mom() {
    setPlace('yard'); setTime(S.met.length === 1 ? 'dusk' : 'evening'); rig.position.copy(SIT);
    const shirts = new THREE.Group(); for (let i = 0; i < 5; i++) shirts.add(box(0.36, 0.05, 0.3, new THREE.MeshLambertMaterial({ color: [0x6b8fb5, 0xd9d2c0, 0x8a6a4c, 0x4f6f5a, 0xb35b4a][i] }), [0, 0.03 + i * 0.055, 0], 1.03));
    shirts.position.set(0.55, 0.42, 0.05); W.yard.add(shirts); VISIT.shirts = shirts;
    const mom = person('mom', new THREE.Vector3(0.95, 0.0, -0.75)); face(mom, rig.position);
    aim(mom.position.clone().setY(1.2)); await unfade();
    if (has('yosef')) { await me('יוסף אומר שהסירה מוכנה כבר 8 שנים.'); await say(mom, 'ברור שהסירה מוכנה. אתה חושב שאני לא יודעת לספור קרשים?'); }
    else await me('למה אבא לא הוריד את הסירה לים?');
    if (has('nadav')) { await me('נדב סיפר לי על המפית. 45,000.'); await say(mom, 'ידעתי שאבא שאל על מחיר. לא ידעתי כמה הציעו לו.'); }
    if (has('dana')) { await me('אבא אמר לדנה: ״כשאורי יבוא לדחוף.״'); await say(mom, 'גם לי אבא אמר משהו כזה, בפסח.'); }
    await sleep(1800);
    await say(mom, 'אני לא יודעת לשחות.');
    await me('אני יודע. אבל איך זה קשור לסירה?');
    await say(mom, 'כבר בקיץ הראשון אבא אמר לי: ״אנחנו יוצאים שנינו או לא יוצאים בכלל. נחכה שתלמדי לשחות.״');
    await say(mom, '3 פעמים נרשמתי לקורס שחייה, ו־3 פעמים לא הלכתי.');
    await say(mom, 'בשבת בבוקר שמעתי את הפטיש בחצר וידעתי איפה הוא. מבחינתי זה היה בית, אורי.');
    await me('וזה לא?');
    await say(mom, 'בית זה משהו שמישהו מחליט כל שבת לא לצאת ממנו, כי הוא אוהב להיות בו.');
    face(mom, new THREE.Vector3(3, 0, -1)); await sleep(800);
    await say(mom, 'אולי יצרתי לאבא חסך.');
    S.mom = await choose([
      { id: 'sail', obj: tarp, at: boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.8)), r: 0.45, mh: 1.15, h: 1.0, t: '״אבא רצה אותך בסירה. את עוד יכולה לעלות עליה.״', radius: 1.6 },
      { id: 'stay', obj: shirts, at: shirts.position.clone().setY(0.42), r: 0.3, mh: 0.5, h: 0.45, t: 'לשבת לידה ולקפל איתה, בשקט', radius: 0.5 },
    ]);
    if (S.mom === 'sail') {
      await me('אבא רצה אותך בסירה. את עוד יכולה לעלות עליה.');
      face(mom, rig.position); await say(mom, 'בגילי?');
      await walk(mom, [new THREE.Vector3(0.7, 0, -2.6)], 0.6); face(mom, boat.position);
      await sleep(2500);
      await think('בפעם הראשונה מאז הלוויה היא הסתכלה ישר אל הברזנט הכחול.');
    } else {
      face(mom, rig.position); mom.userData.work = 1;
      for (let i = 4; i >= 0; i--) { await sleep(900); shirts.children[i].visible = false; sfx.paper(); }
      mom.userData.work = 0;
      await say(mom, 'ככה בדיוק אבא שלך היה יושב איתי. עושה משהו עם הידיים, ולא אומר מילה.');
    }
    await draft('mom');
    W.yard.remove(shirts);
  },

  async yosef() {
    setPlace('shop'); rig.position.copy(shop.spot);
    const y = person('yosef', shop.yosefAt); face(y, new THREE.Vector3(0.6, 0, 0)); y.userData.work = 1; noiseLoop = setInterval(() => sfx.sand(), 700);
    aim(new THREE.Vector3(0.3, 1.1, -1.4), -0.3); await unfade();
    await sleep(1500);
    await me('למה אבא לא הוריד את הסירה לים?');
    await sleep(2000); clearInterval(noiseLoop); y.userData.work = 0; face(y, rig.position);
    await say(y, 'אבא שלך סיים את הסירה לפני 8 שנים. מרחנו שכבה אחרונה, פתחנו בירה, והוא אמר ״זהו״.');
    await say(y, 'שבועיים אחר כך אני רואה אותו מפרק את ספסל הירכתיים. אמר שיש בו משהו. כלום לא היה בספסל.');
    await say(y, 'מאז הוא החליף חצי סירה. אתה חושב שהאיש רצה לשוט?');
    await say(y, 'האיש רצה את 6 עד 8 בערב. שהיד תדע מה היא עושה, והראש ישתוק.');
    if (has('mom')) { await me('אמא חושבת שהוא חיכה לה.'); await say(y, 'גם נכון. בן אדם יכול לחכות ולשייף בו זמנית.'); }
    if (has('nadav')) { await me('נדב הציע לו 45,000.'); await say(y, 'ואבא שלך לא מכר. מי ששואל מחיר לא תמיד רוצה לשמוע את התשובה.'); }
    if (has('dana')) { await me('הוא אמר לדנה: ״כשאורי יבוא לדחוף.״'); await say(y, 'אז לא רק ידיים. אבא שלך גם חיכה לך.'); }
    await say(y, 'זה של אבא שלך.'); // הבלוק
    await say(y, 'והקרש הזה מחכה.');
    S.yosef = await choose([
      { id: 'sand', obj: shop.plank, at: shop.plank.position.clone().setY(0.92), r: 0.35, mh: 0.3, h: 0.12, t: 'ללטש את הקרש עד הסוף, גם אם זה ייקח שעה', radius: 0.45 },
      { id: 'pocket', obj: shop.block, at: shop.block.position.clone().setY(0.93), r: 0.18, mh: 0.25, h: 0.1, t: 'אין זמן. הבלוק לכיס', radius: 0.3 },
    ]);
    if (S.yosef === 'sand') {
      // מיני-משחק: לשפשף את הקרש (גרירה עליו, או הקשות)
      shop.block.position.set(-0.1, 1.01, -1.2);
      const m = marker(shop.plank.position.clone().setY(0.92), 0.4, 0.3);
      let prog = 0; const base = new THREE.Color(0x9c7a58), smooth = new THREE.Color(0xe8c99a);
      await new Promise(res => {
        const add = v => { prog = Math.min(1, prog + v); shop.plank.material.color.lerpColors(base, smooth, prog); shop.block.position.x = -0.1 + Math.sin(prog * 40) * 0.35; if (Math.random() < 0.3) sfx.sand(); if (prog >= 1) { look.rub = null; off(); res(); } };
        look.rub = { obj: shop.plank, add: v => add(v * 0.5) };
        const off = onTapOn(shop.plank, () => add(0.08), 0.5);
        mot.shake = 0; const shk = setInterval(() => { if (mot.shake > 0.05) { add(Math.min(0.06, mot.shake * 0.25)); mot.shake = 0; } if (prog >= 1) clearInterval(shk); }, 200);
        pend = { tap: () => add(1), hint: hands ? 'להעביר את היד הלוך ושוב מעל הקרש' : mobile ? 'לשפשף את הקרש באצבע, או לנער את הטלפון' : 'לגרור על הקרש הלוך ושוב' };
      });
      unmark(m); pend = null;
      await think('10 דקות חשבתי על מאיר. אחר כך על העבודה. ואחר כך על כלום.');
      await fade(); await sleep(600); await unfade();
      face(y, rig.position); await say(y, 'עברה שעה ורבע.');
      await think('זאת הייתה השעה הראשונה מאז שאבא מת שבה לא כאב לי.');
    } else {
      await tween(700, k => { shop.block.position.lerpVectors(new THREE.Vector3(0.7, 0.98, -1.25), rig.position.clone().add(new THREE.Vector3(0, -1.0, 0)), k); });
      shop.block.visible = false;
      await say(y, 'ברור. אין זמן.'); y.userData.work = 1; face(y, new THREE.Vector3(0.6, 0, 0));
      await think('הוא חזר לשייף. עמדתי עוד רגע בדלת, ופתאום לא הייתי בטוח לאן אני ממהר.');
    }
    y.userData.work = 0;
    await draft('yosef');
  },

  async nadav() {
    setPlace('beach'); rig.position.copy(beach.table);
    const n = person('nadav', beach.nadavAt.clone().add(new THREE.Vector3(2, 0, -1)));
    aim(beach.nadavAt.clone().setY(1.1), -0.15); await unfade();
    await walk(n, [beach.nadavAt], 1); face(n, rig.position);
    await say(n, 'קודם תאכל. אחר כך תדבר.');
    await me('למה אבא לא הוריד את הסירה?');
    await say(n, 'את זה אני לא יודע. מה שאני כן יודע: לפני 3 שנים הוא בא לפה ושאל כמה נותנים על סירה כזאת.');
    await me('אבא רצה למכור?');
    await say(n, 'אתה זוכר מה היה אז?');
    await think('אני ודנה חיפשנו דירה. לא היה לנו כסף למקדמה.');
    const nm = marker(beach.napkin.position.clone().setY(1.0), 0.2, 0.25);
    await say(n, 'אמרתי לו 45,000. הוא רשם על מפית.');
    unmark(nm);
    await say(n, 'אחרי חודש קיבלת את העבודה בסוכנות, והוא לא העלה את זה יותר.');
    await say(n, 'זאת הייתה הקופה שלו, אורי. שאם הבן נופל, יש.');
    face(n, beach.stand.position); await sleep(600);
    await say(n, 'אני עדיין נותן 45,000. אעמיד אותה שם, על מעמד, מול הים.');
    face(n, rig.position);
    await say(n, 'היא תקבל את הכבוד שמגיע לה, ואמא שלך תקבל את הכסף.');
    if (has('yosef')) await think('6 עד 8 בערב, ועכשיו המפית. שני הדברים היו אבא.');
    n.userData.reach = 1; await sleep(700);
    const hand = new THREE.Object3D(); hand.position.set(0.2, 1.1, 0.45); n.add(hand);
    S.nadav = await choose([
      { id: 'sold', obj: hand, h: 0.25, t: 'ללחוץ את היד. אמא צריכה את הכסף', radius: 0.4 },
      { id: 'wait', obj: beach.napkin, at: beach.napkin.position.clone().setY(1.0), r: 0.18, mh: 0.22, h: 0.1, t: '״תן לי עד הבוקר״', radius: 0.3 },
    ]);
    if (S.nadav === 'sold') {
      sfx.tap(); await sleep(500); n.userData.reach = 0;
      await say(n, 'המשאית תגיע ב־7:00.');
      await think('מספר ברור. בעיה אחת פחות. ההקלה החזיקה בדיוק עד החניה.');
    } else {
      await me('תן לי עד הבוקר.');
      await sleep(900); n.userData.reach = 0;
      await say(n, 'עד הבוקר.');
      await say(n, 'אבל תדע שאבא שלך שאל מחיר. אל תעשה ממנו, או מהסירה, משהו קדוש.');
    }
    await draft('nadav');
  },

  async dana() {
    setPlace('beach'); rig.position.copy(beach.shore); aim(new THREE.Vector3(-20, 1.4, 1.5));
    await unfade(); await sleep(3000);
    await think('דנה הייתה איתי 3 ימים בשבעה. אחר כך אמרתי לה שאני מסתדר.');
    phone.mode = 'call'; phone.who = 'דנה'; phone.sub = 'מחייג…'; phone.buttons = []; phone.draw(); phone.raise();
    await sleep(2600);
    phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
    await me('מאיר התקשר. אני צריך שורה למצבה, ואף אחד לא מבין למה הסירה עדיין בחצר.');
    await sleep(2200); // שקט ארוך בצד השני
    if (has('mom')) { await me('אמא לא יודעת לשחות.'); await voice('דנה', 'אני יודעת. אמא שלך סיפרה לי בפסח.'); }
    if (has('nadav')) { await me('אבא שאל את נדב כמה שווה הסירה.'); await voice('דנה', 'אז אבא שלך כן חשב על כסף. בשבילך.'); }
    await voice('דנה', 'אתה רציני? אני סיפרתי לך למה הסירה בחצר.');
    await me('מה סיפרת לי?');
    await voice('דנה', 'בפסח. יצאתי לאבא שלך לחצר כשענית למיילים. שאלתי מתי הוא מוריד את הסירה למים.');
    await voice('דנה', 'והוא אמר, כאילו זה הדבר הכי פשוט בעולם: ״כשאורי יבוא לדחוף.״');
    await voice('דנה', 'אמרתי לך את זה באוטו, בדרך חזרה. אתה אמרת ״אהה״.');
    await think('עבדתי אז על סלוגן למזרנים. את מה שהיא אמרה לא זכרתי בכלל.');
    await voice('דנה', 'וככה זה גם איתי. אתה אוהב אותי, אני יודעת. אבל כשאני מדברת, הראש שלך במקום אחר.');
    S.dana = await choose(Object.assign([
      { id: 'defend', t: '״הייתי באמצע משהו. איך יכולתי לדעת?״' },
      { id: 'listen', t: '״לא שמעתי אותך. תגידי לי שוב, לאט.״' },
    ], { ask: 'מה עונים לדנה?' }), true);
    phone.mode = 'talk'; phone.draw();
    if (S.dana === 'defend') {
      await me('הייתי באמצע משהו. איך יכולתי לדעת שזה חשוב?');
      await voice('דנה', 'לא יכולת. אף פעם אי אפשר לדעת מראש. בגלל זה כדאי תמיד להקשיב למי שקרוב אליך.');
      await voice('דנה', 'אני אבוא לגילוי בשבוע הבא.');
      phone.sub = 'השיחה הסתיימה'; phone.mode = 'call'; phone.buttons = []; phone.draw(); await sleep(1500);
    } else {
      await me('לא שמעתי אותך. תגידי לי עוד פעם, לאט.');
      await voice('דנה', 'יצאתי לחצר. אבא שלך שייף את הצד. שאלתי אותו מתי הוא מוריד אותה למים.');
      await voice('דנה', 'הוא משך בכתף, ככה, ואמר: ״כשאורי יבוא לדחוף.״');
      await sleep(1200);
      await think('בכיתי. פעם ראשונה מאז הלוויה. היא לא ניחמה. היא רק נשארה על הקו.');
    }
    phone.lower(); await sleep(800);
    await draft('dana');
  },
};
let noiseLoop;

// ---------- לילה ----------
function paperNote(text) { // הפתק של אמא, מול העיניים
  const t = canvasTex(512, 640, (x) => {
    x.fillStyle = '#f4efe2'; x.fillRect(0, 0, 512, 640); x.fillStyle = 'rgba(120,140,190,0.35)'; for (let i = 1; i < 16; i++) x.fillRect(0, 40 + i * 38, 512, 2);
    x.fillStyle = '#26324f'; x.font = "700 44px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'right';
    let y = 86, line = ''; for (const w of text.split(' ')) { const tt = line ? line + ' ' + w : w; if (x.measureText(tt).width > 440 && line) { x.fillText(line, 480, y); y += 38; line = w; } else line = tt; } x.fillText(line, 480, y);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.4), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthTest: false })); m.renderOrder = 60; m.position.set(0, -0.02, -0.55); m.rotation.z = 0.03; camera.add(m); return m;
}
const pencilBoard = (() => { // צד הספסל, מכוסה בעיפרון של אבא. 4 שורות הן דלתות לזיכרונות
  const base = ['3.4.06 צלעות 3 ו־4.', 'דבק לא תפס, לחזור.', '1999. צלע ראשונה. אורי החזיק את הקצה.'];
  const t = canvasTex(1024, 640, (x) => {
    x.fillStyle = '#c9a171'; x.fillRect(0, 0, 1024, 640); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(120,80,40,${Math.random() * 0.15})`; x.beginPath(); x.moveTo(0, Math.random() * 640); x.bezierCurveTo(300, Math.random() * 640, 700, Math.random() * 640, 1024, Math.random() * 640); x.stroke(); }
    x.fillStyle = 'rgba(55,50,45,0.85)'; x.font = "700 42px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'right';
    base.forEach((l, i) => { x.save(); x.translate(980 - (i % 2) * 30, 52 + i * 50); x.rotate(-0.02 + Math.random() * 0.03); x.fillText(l, 0, 0); x.restore(); });
    x.save(); x.translate(960, 610); x.fillText('לשייף שוב צד שמאל', 0, 0); x.restore();
  });
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.69), new THREE.MeshLambertMaterial({ map: t })); g.add(m);
  const line = (text, y, xo = 0) => { const tt = canvasTex(512, 64, (x) => { x.fillStyle = 'rgba(55,50,45,0.95)'; x.font = "700 44px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.fillText(text, 256, 46); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.07), new THREE.MeshLambertMaterial({ map: tt, transparent: true, emissive: 0x000000 })); p.position.set(-0.05 + xo, y, 0.002); g.add(p); return p; };
  g.userData.sea = line('לא עבדתי. אורי רצה ים.', 0.06, 0.1); g.userData.film = line('לא עבדתי. אמא רצתה סרט.', -0.03, -0.12);
  g.userData.army = line('אורי התגייס. עבדתי עד 1:00.', -0.12, 0.08); g.userData.pesach = line('פסח. דנה שאלה מתי. אמרתי לה.', -0.21, -0.1);
  g.position.set(-0.75, 0.62, -4.2); g.rotation.y = Math.PI / 2; g.visible = false; W.yard.add(g); return g;
})();

// ---------- זיכרונות: נכנסים אליהם מהשורות בעיפרון ----------
function memoryLook(on) { document.body.classList.toggle('memory', on); }
async function enterMemory(caption, narr = '') { await fade(caption, narr); clearCast(); torch.intensity = 0; phone.lower(); phone.g.visible = false; pencilBoard.visible = false; memoryLook(true); stars.visible = false; }
async function backToBoat() {
  await fade(); clearCast(); memoryLook(false); frame.g.visible = false; boat.visible = true; tarp.visible = false; pesach.g.visible = false;
  setPlace('yard'); setTime('dark'); rig.position.set(0.3, 1.0, -4.2); aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  phone.mode = 'light'; phone.draw(); phone.raise(); phone.target = 0.35; torch.intensity = 9; pencilBoard.visible = true;
  await unfade();
}
const MEM = {
  // יום בים, אורי בן 8
  async sea() {
    await enterMemory('לא עבדתי. אורי רצה ים.', 'אורי היה בן 8. שבת בבוקר.');
    setPlace('beach'); setTime('noon'); rig.position.set(9.2, 1.0, 1.5); aim(new THREE.Vector3(-20, 1.0, 1.5), 0.02);
    const d = person('avner', new THREE.Vector3(7.7, 0, 0.3)); face(d, new THREE.Vector3(-20, 0, 0.3));
    await unfade(); await sleep(1500);
    await say(d, 'רואה שם, איפה שהאור נוגע במים? יום אחד נשוט עד לשם.');
    face(d, rig.position); d.userData.reach = 1;
    const hand = new THREE.Object3D(); hand.position.set(0.2, 1.05, 0.45); d.add(hand);
    await say(d, 'בוא. תן יד.');
    const c = await choose([{ id: 'hand', obj: hand, h: 0.2, t: 'לתת לאבא יד', radius: 0.45 }]);
    d.userData.reach = 0; sfx.tap();
    walk(d, [new THREE.Vector3(5.6, 0, 0.7)], 0.8); await move(new THREE.Vector3(5.9, 1.0, 1.4), 3800);
    face(d, new THREE.Vector3(-20, 0, 0.7)); setSea(2.2);
    await me('אבא, מתי הסירה תהיה מוכנה?');
    face(d, rig.position);
    await say(d, 'כשתהיה גדול מספיק לדחוף אותה.');
    await say(d, 'היום אין סירה. היום יש ים.');
    await think('אבא לא עבד באותה שבת. אני לא זכרתי את זה. הוא זכר, ורשם.');
    S.memories.push('sea');
  },
  // ערב סרט בסלון
  async film() {
    await enterMemory('לא עבדתי. אמא רצתה סרט.', 'ערב אחד, לפני הרבה שנים.');
    setPlace('living'); setTime('night'); stars.visible = false; W.hemi.color.set(0xffd9b0); W.hemi.intensity = 1.1; rig.position.copy(living.seat); aim(new THREE.Vector3(-1.6, 0.9, -1.2), -0.12);
    const d = person('avner', living.dadAt), mm = person('momYoung', living.momAt);
    [d, mm].forEach(p => { p.userData.sit = 1; p.position.y = -0.2; face(p, new THREE.Vector3(p.position.x, 0, -3)); });
    await unfade(); await sleep(1800);
    await say(mm, 'אתה לא הולך לחצר הערב?');
    await say(d, 'הסירה תחכה. היא יודעת לחכות.');
    await sleep(1200);
    await think('הידיים שלו הריחו מלכה. כל הסרט הוא החזיק לה את היד.');
    const k = await choose([{ id: 'bowl', obj: living.bowl, at: living.bowl.position.clone().setY(0.45), r: 0.25, mh: 0.3, h: 0.22, t: 'להעביר לאבא את הפופקורן', radius: 0.35 }]);
    await tween(800, e => living.bowl.position.set(0.3 - e * 0.6, 0.6 + Math.sin(e * Math.PI) * 0.15, 0.6 + e * 0.5));
    face(d, rig.position); await say(d, 'תודה, חבר.'); face(d, new THREE.Vector3(-0.45, 0, -3));
    mm.userData.head.rotation.z = 0.35; mm.position.x += 0.15;
    await sleep(1500);
    await think('אמא נרדמה עליו באמצע. הוא לא זז עד הסוף, שלא תתעורר.');
    S.memories.push('film');
  },
  // הלילה שאורי התגייס. אבא לבד בחצר, ואורי רק צופה
  async army() {
    await enterMemory('אורי התגייס. עבדתי עד 1:00.', 'הלילה שאורי התגייס. אבא נשאר לבד בחצר.');
    setPlace('yard'); setTime('night'); lampK = 1.6; boat.visible = true; tarp.visible = false; rig.position.set(-2.4, 1.62, -1.4); aim(boat.position.clone().setY(0.8), -0.15);
    const d = person('avner', new THREE.Vector3(0.9, 0, -3.3)); face(d, boat.position); d.userData.work = 1;
    await unfade(); await sleep(1500);
    await think('אני לא באמת פה. זה הלילה שהתגייסתי. אני בבסיס, 200 קילומטר מכאן.');
    await say(d, 'הוא התגייס היום. הבית שקט מדי.');
    await sleep(1000);
    const k = await choose([{ id: 'touch', obj: d, at: d.position.clone(), r: 0.5, mh: 2.3, h: 2.1, t: 'להתקרב אליו', radius: 0.9 }]);
    await move(new THREE.Vector3(-0.4, 1.62, -2.4), 2200);
    d.userData.work = 0; face(d, rig.position); await sleep(900);
    await say(d, 'מישהו פה?');
    await sleep(1200); face(d, boat.position); d.userData.work = 1;
    await say(d, 'כשהוא יחזור, נוריד אותך. מבטיח.');
    await think('הוא עבד עד אחת בלילה. אחר כך כתב את זה מתחת לספסל.');
    S.memories.push('army');
  },
  // פסח שעבר. אורי ליד הלפטופ, ודנה יוצאת אל אבא
  async pesach() {
    await enterMemory('פסח. דנה שאלה מתי. אמרתי לה.', 'פסח שעבר. אורי ענה למיילים.');
    setPlace('yard'); setTime('dusk'); boat.visible = true; tarp.visible = false; pesach.g.visible = true;
    rig.position.copy(pesach.seat).add(pesach.g.position); aim(pesach.lap.getWorldPosition(new THREE.Vector3()), -0.5);
    const dn = person('danaPast', new THREE.Vector3(-0.2, 0, 0.5)), d = person('avner', new THREE.Vector3(1.1, 0, -3.4));
    face(dn, rig.position); face(d, boat.position); d.userData.work = 1;
    await unfade();
    let n = 3; const ping = setInterval(() => { n++; pesach.drawMail(n, ['דחוף: הסלוגן למזרנים', 'הלקוח מחכה', 'עוד גרסה?', 'אתה זמין?'][n % 4]); tone(660, 660, 0.05, 0.012); }, 2600 / sp());
    await think('פסח שעבר. רק עוד מייל אחד.');
    await say(dn, 'אני יוצאת רגע לאבא שלך.');
    await me('אהה.');
    await walk(dn, [new THREE.Vector3(0.6, 0, -2.4)], 0.9); face(dn, d.position); d.userData.work = 0; face(d, dn.position);
    await say(dn, 'מתי אתה מוריד אותה למים?');
    await sleep(1400);
    // השורה החשובה נשמעת רק למי שהרים את הראש מהמסך
    const lap = pesach.lap.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); camera.getWorldDirection(f);
    const atScreen = f.dot(lap.sub(camPos).normalize()) > 0.86;
    S.heardPesach = !atScreen;
    await say(d, S.heardPesach ? 'כשאורי יבוא לדחוף.' : '· · ·', S.heardPesach ? {} : { think: false });
    clearInterval(ping);
    await think(S.heardPesach ? 'הפעם הרמתי את הראש. שמעתי אותו. שנה מאוחר מדי.' : 'לא שמעתי. גם הפעם הסתכלתי במסך.');
    S.memories.push('pesach');
  },
};

async function night() {
  setTime('night'); setPlace('yard'); rig.position.copy(STAND); phone.time = '23:30';
  pullTarp = null; tarp.visible = true; tarp.position.set(0, 0, 0); tarp.rotation.set(0, 0, 0); tarp.material.opacity = 1;
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0xf4efe2 })); note.rotation.x = -Math.PI / 2; note.position.set(0.45, 0.645, 0.5); W.yard.add(note);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14), new THREE.MeshLambertMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.8 })); jar.position.set(0.5, 0.7, 0.53); W.yard.add(jar);
  aim(new THREE.Vector3(0.45, 0.8, 0.5), -0.35); await unfade();
  await think('על המדרגה חיכה פתק מאמא.');
  let m = marker(note.position.clone().setY(0.64), 0.2, 0.3); await tapOnce(note, 0.4); unmark(m);
  sfx.paper();
  const text = (S.nadav === 'sold' ? 'נדב התקשר לתאם משאית. אמר שסגרתם. אולי ככה יותר טוב. אני לא יכולה לראות אותה כל בוקר.' : 'נדב התקשר. אמרתי לו כן. אל תכעס. אני לא יכולה לראות אותה כל בוקר. המשאית תגיע ב־7:00.') + (S.mom === 'sail' ? ' ניסיתי להסתכל על הסירה כמו שאמרת. זה עוד לא הזמן.' : '') + ' אמא';
  const paper = paperNote(text); await tween(500, k => (paper.material.opacity = k));
  await tapOrTime(readMs(text) + 2500);
  await tween(400, k => (paper.material.opacity = 1 - k)); camera.remove(paper); W.yard.remove(note);
  phone.notes.push({ text: '23:30  פתק מאמא: היא אמרה לנדב כן.' });
  if (S.nadav === 'sold') await think('לחצתי יד כדי לעזור לה. עכשיו, כשהיא מסכימה, גיליתי שקיוויתי שמישהו יתנגד.');
  await think('עוד כמה שעות לא יהיה שם כלום. רק 4 בלוקים וריבוע של אדמה בלי עשב.');
  aim(boat.position.clone().setY(0.8), -0.2);
  m = marker(boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.8)), 0.45, 1.15);
  await tapOnce(tarp, 2.0); unmark(m);
  sfx.rustle(); pullTarp = 0;
  await move(new THREE.Vector3(0.3, 1.0, -4.2), 2600);
  setTime('dark'); S.alone = true; phone.time = '01:00'; phone.battery = 31;
  aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  await think('שכבתי על קרקעית הסירה, כמו שהיה אסור לי כשהייתי ילד.');
  phone.mode = 'light'; phone.draw(); phone.raise(); torch.intensity = 9; pencilBoard.visible = true; sfx.tap();
  phone.g.visible = true; await sleep(800); phone.target = 0.35; // הטלפון יורד קצת, הפנס מאיר קדימה
  await think('בפנס של הטלפון ראיתי את הצד של ספסל הירכתיים. מכוסה במילים בעיפרון.');
  await think('אבא לא כתב מימיו כרטיס ברכה ארוך מ־3 מילים. וכאן היו 19 שנים.');
  await think('״צלע ראשונה. אורי החזיק את הקצה.״ את זה זכרתי.');
  await think('הסוללה על 31%. מספיק לעוד 2 זיכרונות.');
  const L = pencilBoard.userData, LBL = { sea: 'יום בים', film: 'ערב סרט', army: 'הלילה שהתגייסתי', pesach: 'פסח שעבר' };
  for (let i = 0; i < 2; i++) {
    const left = ['sea', 'film', 'army', 'pesach'].filter(k => !S.memories.includes(k));
    L.glow = left;
    const k = await choose(left.map(id => ({ id, obj: L[id], h: 0.02, t: LBL[id], radius: 0.09 })));
    L.glow = null; L[k].material.emissive.set(0x3a3020);
    await MEM[k]();
    phone.battery -= 12; await backToBoat();
  }
  // הפנס מהבהב: הסוללה נגמרת
  await think('7%. לפני שכיביתי את הפנס חזרתי אל שורה אחת.');
  L.glow = ['sea', 'film'];
  S.pencil = await choose(['sea', 'film'].map(id => ({ id, obj: L[id], h: 0.02, t: id === 'sea' ? 'אורי רצה ים' : 'אמא רצתה סרט', radius: 0.09 })));
  L.glow = null; L[S.pencil].material.emissive.set(0x5a4a30);
  await think(S.pencil === 'sea' ? (S.memories.includes('sea') ? 'ים. ״כשתהיה גדול מספיק לדחוף אותה.״' : 'את היום ההוא לא זכרתי. אבא זכר, ורשם אותו כאן, בין הצלעות לדבק.') : (S.memories.includes('film') ? 'הוא לא זז עד הסוף, שלא תתעורר.' : 'אבא, שעבד גם בלילות, עצר בשביל סרט, ורשם את זה כמו עוד שלב בבנייה.'));
  phone.mode = 'notes'; phone.raise(); await sleep(600);
  addNote('01:00', 'מתחת לספסל: 19 שנים בעיפרון.'); await typeNote(PENCIL[S.pencil] + '.'); await sleep(1200);
  phone.battery = 4; phone.draw(); phone.lower();
  for (let i = 0; i < 4; i++) { torch.intensity = i % 2 ? 9 : 1; await sleep(140); } torch.intensity = 0; await sleep(600);
  await think('הפנס כבה. נשארתי לשכב.');
  pencilBoard.visible = false;
}

// ---------- שחר ----------
async function dawn() {
  await fade('6:50 · 600 מטר מהים', 'המשאית הגיעה 10 דקות לפני הזמן.');
  clearCast(); setTime('dawn'); setPlace('yard'); rig.position.copy(STAND); phone.time = '6:50';
  tarp.visible = false; truck.g.visible = true; truck.g.position.set(1.6, 0, -8.8);
  const mom = person('mom', new THREE.Vector3(0.25, 0.62, 0.72)); face(mom, boat.position);
  const drv = person('driver', new THREE.Vector3(2.9, 0, -7.6)); face(drv, rig.position);
  if (S.dana === 'listen') { const d = person('dana', new THREE.Vector3(-0.6, 0, -1.4)); face(d, boat.position); }
  sfx.engine(true);
  aim(drv.position.clone().setY(1.2), -0.05); await unfade();
  await walk(drv, [new THREE.Vector3(1.3, 0, -5.6)], 1); face(drv, boat.position); await sleep(500); face(drv, rig.position);
  sfx.engine(false);
  await say(drv, 'זאת? קלה.');
  if (S.dana === 'listen') await think('דנה לא הודיעה שהיא באה. היא נעמדה לידי בלי לשאול מה אעשה.');
  if (S.yosef) await think('בכיס, בלוק השיוף של אבא לחץ לי על הירך.');
  await say(drv, 'כתוב לי להוביל אותה למסעדה של נדב. זה נכון?');
  const gate = new THREE.Object3D(); gate.position.set(-7.2, 1.6, -4.2); W.yard.add(gate);
  S.boat = await choose([
    { id: 'sold', obj: truck.g, at: new THREE.Vector3(1.2, 0, -7.4), r: 0.6, mh: 2.4, h: 2.4, t: 'לתת למשאית לקחת אותה לנדב', radius: 1.6 },
    { id: 'yard', obj: boat.userData.hull, at: boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.8)), r: 0.45, mh: 1.15, h: 1.3, t: 'לשלם לנהג ולהשאיר אותה בחצר', radius: 1.4 },
    { id: 'sea', obj: gate, at: new THREE.Vector3(-6.6, 0, -4.2), r: 0.6, mh: 2.2, h: 0.8, t: '״לים. 600 מטר מערבה.״', radius: 1.2 },
  ]);
  phone.notes.push({ text: '7:00  ' + { sold: 'הסירה נסעה לנדב.', yard: 'הסירה נשארת בחצר.', sea: 'הסירה בים.' }[S.boat] });
  await FATE[S.boat](mom, drv);
}
const FATE = {
  async sold(mom, drv) {
    await me('תיקח אותה.');
    sfx.engine(true);
    const from = boat.position.clone(), top = new THREE.Vector3(0.6, 2.6, -6.4), bed = new THREE.Vector3(1.4, 0.65, -8.8);
    await tween(2500, k => { boat.position.lerpVectors(from, top, k); truck.crane.rotation.z = 0.5 + k * 0.3; });
    await think('לרגע אחד היא הייתה באוויר, ונראתה כמו שאף פעם לא נראתה: כמו משהו שזז.');
    await tween(2000, k => { boat.position.lerpVectors(top, bed, k); truck.crane.rotation.z = 0.8 - k * 0.3; });
    if (S.mom === 'sail') { await say(mom, 'לפחות הייתה באוויר.'); } else { walk(mom, [new THREE.Vector3(0.25, 0.62, 1.2)], 0.7).then(() => (mom.visible = false)); }
    drv.visible = false;
    const t0 = truck.g.position.clone(); W.yard.attach(boat); truck.g.attach(boat);
    await tween(3500, k => truck.g.position.set(t0.x + k * 18, 0, t0.z));
    sfx.engine(false);
    vibrate(true); await sleep(700); vibrate(false);
    phone.mode = 'notes'; phone.raise(); addNote('7:20', 'נדב: 45,000 יגיעו לאמא שלך עד הצהריים.'); await sleep(2500);
    await think('שנה בלי חשבונות לאמא. אני לא מתבייש בזה.');
    phone.lower();
  },
  async yard(mom, drv) {
    await me('אני אשלם לך על הנסיעה. היא נשארת.');
    await say(drv, 'בכיף.'); walk(drv, [new THREE.Vector3(2.9, 0, -7.6)], 1.2).then(() => { drv.visible = false; sfx.engine(true); tween(3000, k => truck.g.position.x = 1.6 + k * 18).then(() => sfx.engine(false)); });
    phone.mode = 'talk'; phone.who = 'נדב'; phone.sub = 'בשיחה'; phone.draw(); phone.raise(); await sleep(800);
    if (S.nadav === 'sold') await me('אני לוקח בחזרה את לחיצת היד.');
    await sleep(1800); await voice('נדב', 'טוב. בהצלחה איתה.');
    phone.lower(); await sleep(600);
    if (S.yosef === 'sand') await think('העברתי את הבלוק על הדופן. פעם, ועוד פעם. היד כבר ידעה.');
    else { tarp.visible = true; tarp.position.set(0, 0, 0); tarp.rotation.set(0, 0, 0); tarp.material.opacity = 1; sfx.rustle(); await think('משכתי את הברזנט בחזרה, לאט, כמו שמכסים מישהו.'); }
    face(mom, rig.position);
    await say(mom, S.mom === 'sail' ? 'אז היא נשארת. תוריד אותו. אני רוצה לראות אותה.' : 'אז היא נשארת.');
    if (S.mom === 'sail') { tarp.visible = false; }
  },
  async sea(mom, drv) {
    if (S.nadav === 'sold') { phone.mode = 'talk'; phone.who = 'נדב'; phone.draw(); phone.raise(); await me('נדב, אני לוקח בחזרה את לחיצת היד.'); await sleep(1200); phone.mode = 'call'; phone.sub = 'השיחה הסתיימה'; phone.buttons = []; phone.draw(); await sleep(1200); phone.lower(); }
    await say(drv, 'זה לא כתוב לי.');
    await sleep(900);
    await say(drv, 'אבא שלי היה דייג בעכו. עלה.');
    await fade('7:10 · החוף', '600 מטר. אורי הלך אותם לפני המשאית.');
    clearCast(); setTime('dawn'); setPlace('beach');
    // הסירה על החוף
    beach.g.attach(boat); boat.position.set(7.4, 0, 1.5); boat.rotation.y = 0; tarp.visible = false;
    rig.position.set(9.6, 1.62, 2.4); aim(boat.position.clone().setY(0.5), -0.25);
    const d2 = person('driver', new THREE.Vector3(9.2, 0, 0.2)); face(d2, boat.position);
    let m2 = null; if (S.mom) { m2 = person('mom', new THREE.Vector3(8.8, 0, 3.8)); face(m2, boat.position); }
    let dn = null; if (S.dana === 'listen') { dn = person('dana', new THREE.Vector3(8.4, 0, 0.1)); face(dn, boat.position); }
    await unfade();
    await think('600 מטר. המכולת, בית הספר, הרמזור. 7 דקות הליכה, שאבא לא עשה איתה 19 שנה.');
    if (dn) await say(dn, 'תדחוף.'); else await think('אף אחד לא היה צריך להגיד לי.');
    // מיני-משחק: לדחוף לים. כל הקשה, עוד חצי מטר
    const m = marker(boat.position.clone().add(new THREE.Vector3(1.9, 0, 0)), 0.5, 1.0);
    let pushes = 0;
    await new Promise(res => {
      const push = async () => { pushes++; noise(0.4, 400, 0.08, 0.6); const x0 = boat.position.x; await tween(450, k => (boat.position.x = x0 - 0.6 * k)); m.position.x = boat.position.x + 1.9; rig.position.x = boat.position.x + 2.2; if (dn) dn.position.x = boat.position.x + 1.2; if (pushes >= 7) { off(); res(); } };
      const off = onTapOn(boat.userData.hull, push, 2.2); mot.onThrust = () => push();
      pend = { tap: () => { boat.position.x = 3.2; off(); res(); }, hint: hands ? 'לדחוף קדימה עם כף יד פתוחה' : mot.has ? 'לדחוף את הטלפון קדימה, או לגעת בסירה' : 'ללחוץ על הסירה, שוב ושוב' };
    });
    mot.onThrust = null; unmark(m); pend = null; floatBoat = true;
    setSea(2);
    if (S.mom === 'sail') {
      await walk(m2, [new THREE.Vector3(4.0, -0.3, 2.4)], 0.6); face(m2, boat.position);
      await say(m2, 'אל תזיז את הסירה. אני עולה.');
      m2.position.copy(boat.position).add(new THREE.Vector3(-0.9, 0.35, 0)); m2.parent.remove(m2); boat.add(m2); m2.position.set(-1.0, 0.35, 0); m2.rotation.y = Math.PI / 2;
      await think('היא ישבה על ספסל הירכתיים, בים שגובהו חצי מטר, לבנה מפחד, ולא ירדה.');
    } else if (S.mom === 'stay') { await think('אמא עמדה על החול היבש, יד על הפה.'); }
    else await think('אמא נשארה על המדרגה בחצר, קטנה, בחלוק.');
    await say(d2, 'עץ צריך להתנפח. תחזיק.');
    await think(S.yosef === 'sand' ? 'הידיים עוד זכרו את הקרש של יוסף, והחזיקו בלי לרעוד.' : S.yosef === 'pocket' ? 'הבלוק בכיס היה כבד מהמים, ולא ידעתי מה לעשות איתו.' : 'עמדתי במים עד המותניים והחזקתי.');
    await sleep(1000);
    await think('אחרי רבע שעה המים הפסיקו לעלות.');
  },
};
let floatBoat = false;

// ---------- 8:00, מאיר ----------
async function meirCall() {
  phone.time = '8:00'; await sleep(1500);
  vibrate(true); await sleep(1200);
  phone.mode = 'call'; phone.who = 'מאיר'; phone.sub = 'חרט מצבות · שיחה נכנסת'; phone.draw(); phone.raise();
  await phoneButton('answer'); vibrate(false);
  phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
  if (S.boat === 'sea') await think('המכנסיים שלי עוד נטפו.');
  await voice('מאיר', 'נו. מה לכתוב?');
  await think('פתחתי את הפתקים.');
  phone.mode = 'notes'; phone.draw(); await sleep(1500);
  S.line = await choose(Object.assign([{ id: 'heard', t: epitaph(S, 'heard'), sub: 'ממה ששמעתי מהם' }, { id: 'did', t: epitaph(S, 'did'), sub: 'ממה שמצאתי בעצמי' }], { ask: '' }), true);
  phone.mode = 'talk'; phone.draw();
  await me(epitaph(S, S.line));
  await voice('מאיר', S.line === 'heard' ? 'זה ארוך. אקטין את האותיות.' : 'טוב.');
  await voice('מאיר', 'תשלח לי את זה בכתב היד שלך. אני חורט בדיוק כמו שכתוב, כל קו.');
  await think(mobile ? 'לקחתי דף ועט.' : 'כתבתי את השורה ביד.');
  await handwriting();
  await voice('מאיר', 'קיבלתי.');
  sfx.chisel();
  await sleep(1500); phone.lower();
}

// ---------- שבוע אחר כך ----------
async function cemetery() {
  await fade('שבוע אחר כך · בית העלמין', 'כעבור שבוע חשפו את המצבה.');
  clearCast(); setTime('day'); setPlace('cem'); rig.position.copy(cem.spot); floatBoat = false;
  const line = epitaph(S, S.line); cem.engrave('');
  const around = [['mom', [-1.3, 0, -4.6]], ['dana', [1.4, 0, -4.4]], ...(has('yosef') ? [['yosef', [-1.8, 0, -7.6]]] : []), ...(has('nadav') ? [['nadav', [1.9, 0, -7.8]]] : [])];
  for (const [k, p] of around) { const c = person(k, new THREE.Vector3(...p)); face(c, cem.stoneAt); }
  aim(cem.stoneAt.clone(), -0.8); await unfade();
  await sleep(1200); sfx.chisel();
  await tween(4500, k => cem.engrave(line, k, S.ink));
  await sleep(2500);
  // הראי: האם השורה מדברת על אבא, או עליו
  for (const s of mirror(S).split(/(?<=\.)\s+/)) await think(s.replace('אורי קרא', 'קראתי').replace('ופתאום לא היה בטוח', 'ופתאום לא הייתי בטוח').replace('עליו.', 'עליי.').replace(/^בין הערב לבוקר /, 'בין הערב לבוקר '));
  // מה קרה עם כל אחד
  const P = {
    mom: S.mom === 'sail' ? 'בקיץ אמא נרשמה לקורס שחייה, בפעם הרביעית. הפעם הלכה.' : 'אמא ידעה שהיא יכולה לסמוך עליי. מאז אני בא אליה בשבתות, גם בלי סיבה.',
    yosef: S.yosef === 'sand' ? null : 'יוסף אמר שאות אחת עקומה. בחורף התקשרתי ושאלתי אם הקרש עוד פנוי. ״הוא מחכה,״ אמר.',
    nadav: S.nadav === 'sold' && S.boat === 'sold' ? 'נדב יציב ליד הסירה שלט עם השם של אבא. את כל הסכום העברתי לחשבון על שם אמא.' : S.nadav === 'sold' ? 'נדב לא אמר מילה על לחיצת היד שלקחתי בחזרה.' : S.boat === 'sold' ? 'נדב שילם את הסכום המלא ולא אמר מילה. העברתי הכול לחשבון על שם אמא.' : null,
    dana: S.dana === 'listen' ? 'דנה החזיקה לי את היד וסיפרה עוד דבר קטן על אבא. הפעם הקשבתי, ושאלתי מה עוד.' : 'דנה באה לגילוי ונסעה לפני שהספקתי להגיע אליה. מה שניסתה להגיד לי בפסח עוד מחכה לי.',
  };
  for (const k of S.met) if (P[k]) await think(P[k]);
  // הזיכרונות שבחרת לחיות מחדש בלילה
  const MEMO = { sea: 'לפעמים אני עוד שומע אותו: ״כשתהיה גדול מספיק לדחוף אותה.״', film: 'אני חושב על ערב הסרט. הוא לא זז עד הסוף.', army: '״כשהוא יחזור, נוריד אותך. מבטיח.״ חזרתי. הוא חיכה.', pesach: S.heardPesach ? 'בפסח הבא אשב בחצר. בלי מסך.' : 'גם בזיכרון לא שמעתי אותו. אבל אני יודע מה הוא אמר.' };
  if (S.memories.length) await think(MEMO[S.memories[S.memories.length - 1]]);
  await sleep(800);
  const where = { sold: 'כעבור חודש נשארתי במסעדה של נדב עד אחרי הסגירה, ונכנסתי לסירה שעל המעמד, מול הים.', yard: 'בשבת הראשונה אחרי הגילוי נכנסתי לסירה שבחצר.', sea: 'בשבת הראשונה אחרי הגילוי ירדתי למעגן הקטן ונכנסתי לסירה.' }[S.boat];
  const last = { doing: 'שייפתי את צד שמאל עד שהיד כאבה. אחר כך כתבתי את התאריך, ומתחתיו: ״צד שמאל. נעשה.״', caution: 'כתבתי את התאריך, ומתחתיו: ״אמא בסדר. אל תדאג.״', presence: 'שייפתי קצת עם הבלוק של אבא, ואז כתבתי את התאריך, ומתחתיו: ״בוצע.״' }[trait(S)];
  await fade();
  $('outro-title').textContent = line;
  if (S.ink) { const im = $('outro-ink'); im.src = S.ink.toDataURL(); im.hidden = false; }
  $('outro-body').textContent = where + ' מתחת לספסל, אחרי ״לשייף שוב צד שמאל״, עדיין נשאר מקום ריק. ' + last;
  $('outro').hidden = false; $('fade').classList.remove('on');
}

// ---------- תנועה פיזית של הטלפון (devicemotion) ----------
// יציבות (להחזיק את הקצה), דחיפה קדימה (לדחוף את הסירה), ניעור (לשייף). לכל אחד יש חלופה במגע
const mot = { has: false, rot: 0, shake: 0, lastThrust: 0, onThrust: null };
addEventListener('devicemotion', e => {
  const r = e.rotationRate; if (r && r.alpha != null) { mot.has = true; mot.rot = Math.hypot(r.alpha || 0, r.beta || 0, r.gamma || 0); }
  const a = e.acceleration; if (a && a.x != null) {
    const m = Math.hypot(a.x, a.y, a.z); mot.shake += m * 0.004;
    if (Math.abs(a.z) > 6 && Math.abs(a.z) > (Math.abs(a.x) + Math.abs(a.y)) * 1.2 && performance.now() - mot.lastThrust > 700) { mot.lastThrust = performance.now(); mot.onThrust?.(); }
  }
});

// ---------- הידיים במצלמה ----------
let hands = null;
// היד של אורי בעולם: נבנית מחדש בכל פריים מ־21 הנקודות של היד האמיתית.
// כך האצבעות מתקפלות לכיוון הנכון, ורואים אם זו כף היד (בהירה יותר) או גב היד (עם ציפורניים)
const FING = [[1, 2, 3, 4], [5, 6, 7, 8], [9, 10, 11, 12], [13, 14, 15, 16], [17, 18, 19, 20]];
const RAD = [0.0115, 0.0095, 0.0098, 0.0092, 0.0082];
const ghost = (() => {
  const g = new THREE.Group(), skin = toon(0xd9a07c), palmSkin = toon(0xe8b597, { side: THREE.DoubleSide }), backSkin = toon(0xd9a07c, { side: THREE.DoubleSide }), nailM = toon(0xf6dcd2, { roughness: 0.35 }), sleeve = toon(0x5d6b7c);
  const bone = new THREE.CylinderGeometry(0.88, 1, 1, 10, 1), joint = new THREE.IcosahedronGeometry(1, 1);
  const bones = [], joints = [], nails = [];
  FING.forEach((f, fi) => {
    for (let j = 0; j < 3; j++) { const m = new THREE.Mesh(bone, skin); m.userData = { a: f[j], b: f[j + 1], r: RAD[fi] * (1 - j * 0.1) }; g.add(m); bones.push(m); }
    f.forEach((id, j) => { const m = new THREE.Mesh(joint, skin); m.userData = { id, r: RAD[fi] * (1.02 - j * 0.1) * (fi && !j ? 1.25 : 1) }; g.add(m); joints.push(m); });
    const n = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), nailM); n.userData = { a: f[2], b: f[3], r: RAD[fi] * 0.78 }; g.add(n); nails.push(n);
  });
  { const m = new THREE.Mesh(joint, skin); m.userData = { id: 0, r: 0.019 }; g.add(m); joints.push(m); } // שורש כף היד
  // כף היד: לוח עבה שנבנה מהמפרקים 0,1,2,5,9,13,17. הצד של כף היד בהיר יותר מהגב
  const RIM = [0, 1, 2, 5, 9, 13, 17], nV = RIM.length;
  const pg = new THREE.BufferGeometry(), pos = new Float32Array((nV + 1) * 2 * 3), idx = [];
  for (let i = 0; i < nV; i++) { const j = (i + 1) % nV; idx.push(nV, i, j); }
  const top = idx.length; for (let i = 0; i < nV; i++) { const j = (i + 1) % nV, o = nV + 1; idx.push(o + nV, o + j, o + i); }
  const bot = idx.length; for (let i = 0; i < nV; i++) { const j = (i + 1) % nV, o = nV + 1; idx.push(i, o + i, j, j, o + i, o + j); }
  pg.setAttribute('position', new THREE.BufferAttribute(pos, 3)); pg.setIndex(idx); pg.addGroup(0, top, 0); pg.addGroup(top, idx.length - top, 1);
  const palm = new THREE.Mesh(pg, [palmSkin, backSkin]); palm.frustumCulled = false; g.add(palm);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.027, 0.0185, 0.24, 12, 1), skin), cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.2, 12, 1), sleeve); g.add(arm, cuff);
  g.userData = { bones, joints, nails, palm, pos, arm, cuff, RIM, top, k: 0 }; g.visible = false; camera.add(g); return g;
})();
function handTap(nx, ny) { onTap((nx + 1) / 2 * innerWidth, (1 - ny) / 2 * innerHeight); }
const handRay = new THREE.Raycaster(), hv = Array.from({ length: 21 }, () => new THREE.Vector3()), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _n = new THREE.Vector3(), _w = new THREE.Vector3(), _side = new THREE.Vector3(), _m4 = new THREE.Matrix4(), Y1 = new THREE.Vector3(0, 1, 0);
const place = (m, a, b, r, len = null) => { _u.subVectors(b, a); const L = len ?? _u.length(); m.position.addVectors(a, b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(Y1, _u.normalize()); m.scale.set(r, L, r); };
function buildHand() {
  const u = ghost.userData, HS = 1.05; hands.pts.forEach((p, i) => hv[i].set(p[0], p[1], p[2]).multiplyScalar(HS));
  // נורמל כף היד: מצביע מהצד של כף היד החוצה
  _n.subVectors(hv[5], hv[0]).cross(_v.subVectors(hv[17], hv[0])).normalize().multiplyScalar(hands.palmSign);
  for (const m of u.bones) place(m, hv[m.userData.a], hv[m.userData.b], m.userData.r);
  for (const m of u.joints) { m.position.copy(hv[m.userData.id]); m.scale.setScalar(m.userData.r); }
  // ציפורן: בגב של הפרק האחרון. הגב של כל אצבע מסתובב יחד עם הכיפוף שלה
  _side.subVectors(hv[5], hv[17]).normalize();
  u.nails.forEach((m, i) => {
    const a = hv[m.userData.a], b = hv[m.userData.b], r = m.userData.r; _u.subVectors(b, a).normalize();
    if (i === 0) { _v.subVectors(hv[3], hv[2]).normalize().sub(_u); if (_v.lengthSq() < 0.02) _v.copy(_n).negate(); } // אגודל: הצד שממנו הוא מתכופף
    else { _v.crossVectors(_u, _side); _w.subVectors(hv[9], hv[0]).cross(_side); if (_w.dot(_n) > 0) _v.negate(); }
    _v.addScaledVector(_u, -_v.dot(_u)).normalize(); // _v = כיוון הגב של האצבע
    m.position.copy(b).addScaledVector(_u, -r * 0.6).addScaledVector(_v, r * 0.85);
    m.quaternion.setFromRotationMatrix(_m4.makeBasis(_w.crossVectors(_u, _v).normalize(), _u, _v)); m.scale.set(r * 1.5, r * 1.9, r * 0.35);
  });
  const P = u.pos, T = 0.014, nV = u.RIM.length; let cx = 0, cy = 0, cz = 0;
  u.RIM.forEach((id, i) => { const p = hv[id]; P.set([p.x + _n.x * T, p.y + _n.y * T, p.z + _n.z * T], i * 3); P.set([p.x - _n.x * T, p.y - _n.y * T, p.z - _n.z * T], (nV + 1 + i) * 3); cx += p.x; cy += p.y; cz += p.z; });
  cx /= nV; cy /= nV; cz /= nV; P.set([cx + _n.x * T * 1.6, cy + _n.y * T * 1.6, cz + _n.z * T * 1.6], nV * 3); P.set([cx - _n.x * T * 1.3, cy - _n.y * T * 1.3, cz - _n.z * T * 1.3], (2 * nV + 1) * 3);
  const g = u.palm.geometry; g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  // אמה ושרוול, ממשיכים מפרק כף היד אחורה
  _u.subVectors(hv[0], hv[9]).normalize(); u.arm.quaternion.setFromUnitVectors(Y1, _u); u.cuff.quaternion.copy(u.arm.quaternion);
  u.arm.position.copy(hv[0]).addScaledVector(_u, 0.122); u.cuff.position.copy(hv[0]).addScaledVector(_u, 0.27);
}
function updateHands(dt) {
  if (!hands) return;
  hands.tick(performance.now());
  const u = ghost.userData, on = hands.present; u.k += ((on ? 1 : 0) - u.k) * Math.min(1, dt * 10); ghost.visible = u.k > 0.05;
  if (!ghost.visible) return;
  if (on) buildHand();
  // היד ממוקמת איפה שהיד האמיתית נראית במסך, במרחק של יד מושטת. מיקום חזוי, כדי שלא תפגר
  const asp = camera.aspect, D = 0.42, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D;
  ghost.position.set(hands.px * hh * asp, hands.py * hh, -D); ghost.scale.setScalar(0.6 + u.k * 0.4);
  // שפשוף: יד שזזה מעל משהו (קרש לשיוף, החתול)
  const speed = Math.hypot(hands.vx, hands.vy);
  if (on && speed > 1.2) {
    handRay.setFromCamera(new THREE.Vector2(hands.x, hands.y), camera);
    if (look.rub && handRay.intersectObject(look.rub.obj, true)[0]) look.rub.add(Math.min(0.03, Math.abs(hands.vx) * 0.004));
    const t = pickAt(handRay); if (t && ambient.includes(t)) t.cb();
  }
}
let handsState = ''; // מוצג בשורת הבדיקה
async function initHands() {
  const facing = mobile && !onStand && !/front/.test(location.search) ? 'environment' : 'user';
  handsState = 'טוען זיהוי יד…';
  try {
    const { startHands } = await import('./hands.js');
    const h = await startHands({ facing });
    h.onPinch = handTap; h.onGrab = handTap; h.onPush = () => mot.onThrust?.(); hands = h;
    if (mobile) { renderer.setPixelRatio(1); W.sun.shadow.mapSize.set(512, 512); W.sun.shadow.map?.dispose(); W.sun.shadow.map = null; } // פחות עומס בזמן זיהוי
    toast(h.mirror ? 'היד מוכנה. מרימים אותה מול המסך' : 'היד מוכנה. מושיטים אותה אל מאחורי המכשיר');
  } catch (e) { console.warn('hands', e); hands = null; handsState = 'אין יד: ' + (e?.name || '') + ' ' + (e?.message || e); toast(e?.name === 'NotAllowedError' ? 'אין אישור למצלמה. משחקים במגע' : 'זיהוי היד לא זמין. משחקים במגע'); }
}

// ---------- פרולוג: 1999, אורי בן 12. גם הדרכה קצרה: להסתכל, לגשת, להחזיק ----------
const knock = () => noise(0.07, 700, 0.09, 1.4);
const ribNote = (() => { // מה שאבא כותב בעיפרון על הקרש. אותה שורה תחכה לאורי מתחת לספסל, 19 שנה אחר כך
  const t = canvasTex(1024, 110, x => { x.fillStyle = 'rgba(50,45,40,0.95)'; x.font = "700 62px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.fillText('1999. צלע ראשונה. אורי החזיק את הקצה.', 512, 82); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.107), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(-0.75, 0.022, 0); frame.plank.add(m); return m;
})();
async function prologue() {
  memoryLook(true); setTime('noon'); setPlace('yard'); boat.visible = false; frame.g.visible = true; W.winGlow.visible = false;
  hintDelay = 1200; // בפרולוג הרמזים מופיעים מהר: זו ההדרכה
  rig.position.set(-1.3, 1.2, -0.4); aim(new THREE.Vector3(-4, 1.1, 1.5), -0.05);
  const d = person('avner', new THREE.Vector3(0.9, 0, -2.55)); face(d, new THREE.Vector3(0.9, 0, -3.0)); d.userData.work = 1;
  let hammering = true; (async () => { while (hammering) { knock(); await sleep(650 + Math.random() * 250); } })();
  await unfade(); await sleep(1800);
  // 1. להסתכל: אבא קורא מאחור
  hammering = false; face(d, rig.position); d.userData.work = 0;
  await voice('אבא', 'אורי! בוא רגע.');
  let m = marker(new THREE.Vector3(0.9, 0, -2.55), 0.5, 2.25);
  await tapOnce(d, 0.9); unmark(m);
  // 2. לגשת: לוחצים, ואורי הולך
  await move(new THREE.Vector3(-1.55, 1.2, -3.0), 2600); aim(new THREE.Vector3(0.6, 0.95, -3.0), -0.3);
  await say(d, 'תראה. השדרה עומדת. היום מתחילים את הצלעות.');
  await say(d, 'תחזיק לי את הקצה של הקרש. אם הוא זז, הצלע יוצאת עקומה.');
  m = marker(new THREE.Vector3(-0.85, 0.75, -3.0), 0.25, 0.45);
  await tapOnce(frame.plank, 0.8); unmark(m);
  face(d, new THREE.Vector3(0.9, 0, -3.0)); d.userData.work = 1;
  // 3. להחזיק: מיני־משחק יציבות. ביד: אגרוף בלי לזוז. בטלפון: לא לזוז. במחשב: להחזיק לחוץ
  const how = hands ? 'לסגור את היד לאגרוף, ולא לזוז' : mot.has && !onStand ? 'להחזיק את הטלפון יציב, בלי לזוז' : 'ללחוץ על המסך ולהחזיק';
  const pl = frame.plank, p0 = pl.position.clone(); let prog = 0, wob = 0, said = 0, warned = 0, last = performance.now(), nextKnock = 0;
  const lines = [[0.35, 'יציב. ככה.'], [0.7, 'אתה יודע מה זה יהיה? הצד השמאלי של הסירה.']];
  await new Promise(res => {
    const tick = () => {
      const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000) * sp(); last = now;
      const steady = hands?.present ? (hands.fist && Math.hypot(hands.vx, hands.vy) < 1.5) : mot.has && !onStand ? mot.rot < 25 : look.drag;
      if (steady) { prog += dt / 10; if (now > nextKnock) { knock(); nextKnock = now + 700 / sp(); } } else { prog = Math.max(0, prog - dt * 0.05); wob = 1; }
      if (!steady && prog > 0.15 && !warned) { warned = 1; say(d, 'רגע, רגע. יציב.'); }
      wob *= 0.92; pl.position.set(p0.x, p0.y + Math.sin(now * 0.05) * 0.02 * wob, p0.z); pl.rotation.x = Math.sin(now * 0.04) * 0.05 * wob;
      if (said < lines.length && prog > lines[said][0]) { say(d, lines[said][1]); said++; }
      hintProg = prog;
      if (prog >= 1 || pend?.skip) { res(); return; }
      requestAnimationFrame(tick);
    };
    pend = { tap: () => { pend.skip = true; }, hint: how }; tick();
  });
  pend = null; hintProg = null; pl.position.copy(p0); pl.rotation.x = 0;
  hintDelay = 8000;
  // 4. אבא כותב על העץ: זה מה שאורי ימצא בלילה, 19 שנה אחר כך
  d.userData.work = 0; face(d, rig.position);
  await say(d, 'זהו. הצלע הראשונה.');
  await say(d, 'רגע. עוד דבר אחד.');
  walk(d, [new THREE.Vector3(1.0, 0, -3.5), new THREE.Vector3(0.55, 0, -3.45)], 1.2); await move(new THREE.Vector3(-0.5, 1.3, -2.25), 2000); aim(new THREE.Vector3(-0.5, 0.95, -3.0), -0.5);
  await sleep(600); face(d, new THREE.Vector3(-0.5, 0, -3.0)); d.userData.reach = 1; sfx.paper();
  await tween(2200, k => { ribNote.material.opacity = k; }); d.userData.reach = 0; await sleep(1500); face(d, rig.position);
  await say(d, 'כל דבר טוב שקורה פה, אני כותב על העץ. ככה הסירה זוכרת.');
  await say(d, 'בקיץ הבא, אתה ואני. נוריד אותה למים.');
  await sleep(800);
  await think('הייתי בטוח שהוא צודק.');
  await fade('19 שנה אחר כך · 18:30', '19 שנים בנה אבנר את הסירה. הן נגמרו ביום אחד, לפני שנגעה במים. שבועיים אחרי הלוויה, ישב אורי על המדרגות בחצר.');
  clearCast(); memoryLook(false); frame.g.visible = false; boat.visible = true;
}

// ---------- כתב יד: מה שהשחקן כותב על נייר אמיתי נחרת על האבן ----------
async function handwriting() {
  let ink = null, stream = null, video = null;
  if (hands && !hands.mirror) { video = hands.video; }
  else if (navigator.mediaDevices?.getUserMedia && mobile) {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play(); } catch (e) { stream = null; video = null; }
  }
  if (video) {
    phone.video = video; phone.mode = 'camera'; phone.raise();
    const b = await new Promise(r => { phoneTap = id => { if (id !== 'shoot' && id !== 'finger') return false; phoneTap = null; r(id); }; pend = { tap: () => { phoneTap = null; r('finger'); }, phone: true }; });
    if (b === 'shoot') { ink = captureInk(video); flash(); }
    stream?.getTracks().forEach(t => t.stop()); phone.video = null;
  }
  if (!ink) { phone.mode = 'notes'; phone.draw(); ink = await fingerPad(); }
  pend = null; phone.mode = 'talk'; phone.draw(); phone.raise();
  S.ink = ink; return ink;
}
function flash() { const f = $('fade'); f.style.background = '#fff'; f.classList.add('on', 'instant'); setTimeout(() => { f.classList.remove('instant', 'on'); setTimeout(() => (f.style.background = ''), 1300); }, 60); }
// מזהה דיו: סף אוטומטי (אוטסו) על בהירות, ושקיפות לפי כמה הקו כהה
function captureInk(v) {
  const vw = v.videoWidth, vh = v.videoHeight, k = Math.max(360 / vw, 660 / vh), visW = 360 / k, cw = visW * 0.8, ch = cw * 0.4, cx = (vw - cw) / 2, cy = (vh - ch) / 2 - 30 / k;
  const W2 = 700, H2 = Math.round(W2 * 0.4), c = document.createElement('canvas'); c.width = W2; c.height = H2; const x = c.getContext('2d'); x.drawImage(v, cx, cy, cw, ch, 0, 0, W2, H2);
  return inkFrom(c);
}
function inkFrom(c) {
  const x = c.getContext('2d'), im = x.getImageData(0, 0, c.width, c.height), d = im.data, n = d.length / 4, L = new Uint8Array(n), hist = new Array(256).fill(0);
  for (let i = 0; i < n; i++) { const l = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0; L[i] = l; hist[l]++; }
  let sum = 0; for (let i = 0; i < 256; i++) sum += i * hist[i]; let sB = 0, wB = 0, best = 0, thr = 100;
  for (let t = 0; t < 256; t++) { wB += hist[t]; if (!wB) continue; const wF = n - wB; if (!wF) break; sB += t * hist[t]; const mB = sB / wB, mF = (sum - sB) / wF, v = wB * wF * (mB - mF) * (mB - mF); if (v > best) { best = v; thr = t; } }
  let x0 = c.width, y0 = c.height, x1 = 0, y1 = 0;
  for (let i = 0; i < n; i++) { const a = Math.max(0, Math.min(255, (thr - L[i]) * 8)); d[i * 4] = 52; d[i * 4 + 1] = 48; d[i * 4 + 2] = 42; d[i * 4 + 3] = a; if (a > 60) { const px = i % c.width, py = (i / c.width) | 0; x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); } }
  x.putImageData(im, 0, 0);
  if (x1 <= x0) return null;
  const o = document.createElement('canvas'), pad = 10; o.width = x1 - x0 + pad * 2; o.height = y1 - y0 + pad * 2; o.getContext('2d').drawImage(c, x0 - pad, y0 - pad, o.width, o.height, 0, 0, o.width, o.height); return o;
}
// חלופה: כותבים באצבע (או בעכבר) על דף
function fingerPad() {
  return new Promise(res => {
    const pad = $('pad'), cv = $('pad-c'), x = cv.getContext('2d'); pad.hidden = false;
    const r = cv.getBoundingClientRect(); cv.width = r.width * 2; cv.height = r.height * 2; x.fillStyle = '#f4efe2'; x.fillRect(0, 0, cv.width, cv.height);
    x.strokeStyle = '#2b2620'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; let down = false;
    const pos = e => [(e.clientX - r.left) * 2, (e.clientY - r.top) * 2];
    cv.onpointerdown = e => { down = true; const [a, b] = pos(e); x.beginPath(); x.moveTo(a, b); };
    cv.onpointermove = e => { if (!down) return; const [a, b] = pos(e); x.lineTo(a, b); x.stroke(); };
    cv.onpointerup = cv.onpointerleave = () => (down = false);
    $('pad-clear').onclick = () => { x.fillStyle = '#f4efe2'; x.fillRect(0, 0, cv.width, cv.height); };
    const done = () => { pad.hidden = true; res(inkFrom(cv)); };
    $('pad-done').onclick = done;
    pend = { tap: () => { x.beginPath(); for (let i = 0; i < 40; i++) x.lineTo(cv.width * (0.85 - i * 0.018), cv.height * (0.5 + Math.sin(i * 1.3) * 0.15)); x.stroke(); done(); } };
  });
}

async function game() {
  await prologue();
  await opening();
  for (let i = 0; i < 2; i++) { await fade(); clearCast(); setTime(i === 0 ? 'dusk' : 'evening'); await sleep(300); await unfade(); await pickVisit(); }
  await fade('23:30 · החצר', 'כשאורי חזר לחצר, כבר היה חושך.'); clearCast();
  await night();
  await dawn();
  await meirCall();
  await cemetery();
}

// ---------- אובייקטים קטנים בחצר ----------
let momWindow;
function momSilhouette() {
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'); x.fillStyle = 'rgba(80,45,40,0.75)';
  x.beginPath(); x.arc(64, 40, 18, 0, 7); x.fill(); x.beginPath(); x.arc(64, 20, 9, 0, 7); x.fill(); x.beginPath(); x.moveTo(30, 128); x.quadraticCurveTo(36, 62, 64, 60); x.quadraticCurveTo(92, 62, 98, 128); x.fill();
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.75, 0.75), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); m.position.set(2.25, 1.55, 0.86); m.rotation.y = Math.PI; return m;
}
function makeDanaPhone() {
  const ph = new THREE.Group(); const sc = document.createElement('canvas'); sc.width = 64; sc.height = 128; const x = sc.getContext('2d'); x.fillStyle = '#1d2c44'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#fff'; x.font = '600 18px Heebo'; x.textAlign = 'center'; x.fillText('דנה', 32, 50); x.fillStyle = '#3fae6a'; x.beginPath(); x.arc(32, 98, 10, 0, 7); x.fill();
  ph.add(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.01, 0.16), new THREE.MeshBasicMaterial({ color: 0x111111 })));
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.145), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(sc) })); scr.rotation.x = -Math.PI / 2; scr.position.y = 0.006; ph.add(scr);
  const pg = glow('rgba(150,200,255,', 0.5); pg.position.y = 0.05; ph.add(pg);
  ph.position.copy(W.spots.dana); ph.rotation.y = 0.3; ph.visible = false; W.yard.add(ph); return ph;
}
let pullTarp = null;

// ---------- התחלה ----------
momWindow = momSilhouette(); momWindow.visible = false; W.yard.add(momWindow); momWindow.userData.body = { scale: { y: 1 } };
danaPhone = makeDanaPhone();
{ // החתול: אפשר ללטף אותו
  const cat = W.catTail.parent; let busyCat = false;
  ambient.push({ obj: cat, radius: 0.45, when: () => W.yard.visible, cb: async () => {
    if (busyCat) return; busyCat = true;
    if (ac) { const o = ac.createOscillator(), g = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), f = ac.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.value = 26; f.type = 'lowpass'; f.frequency.value = 220; lfo.frequency.value = 2.2; lg.gain.value = 0.03; lfo.connect(lg).connect(g.gain); g.gain.value = 0.03; o.connect(f).connect(g).connect(master); o.start(); lfo.start(); setTimeout(() => { g.gain.linearRampToValueAtTime(0, ac.currentTime + 0.4); setTimeout(() => { o.stop(); lfo.stop(); }, 500); }, 1800); }
    const b = bubble('♥', { max: 4 }); b.userData.owner = cat; b.userData.h = 0.35; b.userData.small = true; scene.add(b); addBubble(b);
    const y0 = cat.position.y; await tween(1800, (e, k) => { cat.position.y = y0 + Math.abs(Math.sin(k * Math.PI * 4)) * 0.03; }); cat.position.y = y0;
    dropBubble(b); busyCat = false;
  } });
}
setTime('dusk'); setPlace('yard'); updateLook();
$('start').onclick = async () => {
  await Promise.all(["500 40px Heebo", "700 40px 'Amatic SC'", "500 40px 'Frank Ruhl Libre'"].map(f => document.fonts.load(f, 'אבג')));
  initAudio();
  onStand = mobile && document.querySelector('input[name=hold]:checked')?.value === 'stand'; if (onStand) look.gyro = false;
  if ($('use-hands').checked) initHands(); // לא מחכים: המשחק מתחיל, והיד מצטרפת כשהיא מוכנה
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { await DeviceOrientationEvent.requestPermission(); } catch (e) { } }
  if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { try { await DeviceMotionEvent.requestPermission(); } catch (e) { } }
  $('fade').classList.add('on', 'instant'); $('intro').hidden = true; document.body.classList.add('started'); started = true;
  await sleep(50); $('fade').classList.remove('instant');
  $('cap').textContent = 'קריית ים · 1999'; $('narr').textContent = 'אבנר התחיל לבנות סירה בחצר. אורי, הבן שלו, היה בן 12.'; await sleep(4800);
  game();
};
$('again').onclick = () => location.reload();
$('use-hands').checked = mobile && !!navigator.mediaDevices?.getUserMedia;
// טאבלט: ברירת מחדל על מעמד. טלפון: ביד. במחשב אין צורך בבחירה
{ const tablet = mobile && Math.min(screen.width, screen.height) >= 600; $('hold-opt').hidden = !mobile; document.querySelector(`input[name=hold][value=${tablet ? 'stand' : 'hand'}]`).checked = true;
  const upd = () => { $('mode-note').textContent = !mobile ? 'גוררים עם העכבר כדי להסתכל סביב, ולוחצים על מה שמסומן בטבעת אור.' : document.querySelector('input[name=hold]:checked').value === 'stand' ? 'גוררים באצבע כדי להסתכל סביב. הידיים זזות מול המסך.' : 'מסתכלים סביב בסיבוב המכשיר, ומקישים על מה שמסומן בטבעת אור.'; };
  document.querySelectorAll('input[name=hold]').forEach(r => (r.onchange = upd)); upd(); }

// ---------- לולאה ----------
let frameN = 0, fpsN = 0, fpsT = performance.now();
const DEBUG = /debug/.test(location.search); if (DEBUG) { const d = document.createElement('div'); d.id = 'dbg'; d.style.cssText = 'position:fixed;top:6px;left:6px;z-index:99;background:rgba(0,0,0,.7);color:#fff;font:13px monospace;padding:4px 8px;border-radius:6px;direction:rtl'; document.body.append(d); }
const clock = new THREE.Clock(), camPos = new THREE.Vector3(), tmp = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  updateLook(); camera.getWorldPosition(camPos);
  W.sun.target.position.set(rig.position.x, 0, rig.position.z - 2); W.sun.position.copy(W.sun.target.position).add(sunDir);
  for (const k in cast) if (cast[k].visible) animatePerson(cast[k], t, dt, camPos);
  phone.update(dt, t); updateHands(dt);
  // בועות: גודל טקסט קבוע על המסך
  for (const b of bubbles) {
    const k = b.userData.small ? 0.13 : (b.userData.cam ? 0.19 : 0.17), hh = k * (b.userData.px / 173);
    if (b.userData.cam) b.scale.set(hh * b.userData.aspect, hh, 1);
    else { const o = b.userData.owner; o.getWorldPosition(tmp); b.position.set(tmp.x, tmp.y + b.userData.h, tmp.z); const dist = b.position.distanceTo(camPos); b.scale.set(hh * dist * b.userData.aspect, hh * dist, 1); }
    const target = b.userData.out ? 0 : 1; b.material.opacity += (target - b.material.opacity) * Math.min(1, dt * 8);
  }
  for (const m of markers) { const u = m.userData; u.ring.material.opacity += (u.on * 0.9 - u.ring.material.opacity) * Math.min(1, dt * 5); u.arrow.material.opacity = u.ring.material.opacity; u.arrow.position.y = u.h + Math.abs(Math.sin(t * 3)) * 0.12; u.ring.rotation.z += dt * 0.3; const d = m.position.distanceTo(camPos); u.arrow.scale.setScalar(Math.max(0.12, Math.min(0.3, d * 0.06))); }
  // ברזנט: רוח, ואז נמשך הצידה
  if (tarp.visible) {
    const tg = tarp.geometry, pa = tg.attributes.position, base = tg.userData.base;
    for (let i = 0; i < pa.count; i++) { const z = base[i * 3 + 2], x = base[i * 3], e = Math.max(0, Math.abs(z) - 0.3); pa.array[i * 3 + 1] = base[i * 3 + 1] + e * 0.06 * Math.sin(t * 2.2 + x * 3 + z * 2); }
    pa.needsUpdate = true;
  }
  if (pullTarp !== null && tarp.visible) { pullTarp += dt * 0.8; const k = pullTarp; tarp.position.set(0, 0.45 * Math.sin(Math.min(k, 1) * Math.PI), -1.6 * k * k); tarp.rotation.x = -0.9 * k; tarp.material.opacity = Math.max(0, 1 - Math.max(0, k - 0.6) * 1.5); if (k > 1.4) { tarp.visible = false; pullTarp = null; } }
  if (dust.visible) { const dp = dust.geometry.attributes.position, db = dust.userData.base; for (let i = 0; i < dp.count; i++) { dp.array[i * 3] = db[i * 3] + Math.sin(t * 0.15 + i) * 0.3; dp.array[i * 3 + 1] = db[i * 3 + 1] + Math.sin(t * 0.22 + i * 1.7) * 0.15; } dp.needsUpdate = true; }
  const f = 1 + Math.sin(t * 13) * 0.02 + Math.sin(t * 4.1) * 0.04; W.lamp.light.intensity = 4 * f * lampK; W.lamp.glow.material.opacity = 0.9 * f * lampK; W.lamp.glow.visible = lampK > 0.05;
  W.catTail.rotation.z = 1.3 + Math.sin(t * 1.3) * 0.25;
  W.laundry.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.7 + i) * 0.12; });
  if (momWindow.visible) momWindow.position.x = 2.25 + Math.sin(t * 0.4) * 0.25;
  if (beach.g.visible) waves(beach.sea, t);
  if (floatBoat) { boat.position.y = Math.sin(t * 1.3) * 0.05 + 0.05; boat.rotation.z = Math.sin(t * 0.9) * 0.04; }
  const pl = pencilBoard.userData; if (pl.glow) for (const k of pl.glow) pl[k].material.emissive.setScalar(0.12 + Math.sin(t * 3) * 0.08);
  if ((frameN = (frameN + 1) % 3) === 0) updateGaze();
  updateEdges(); updateHint(performance.now());
  if (DEBUG && (frameN === 0)) { fpsN++; const n = performance.now(); if (n - fpsT > 1000) { $('dbg').textContent = `fps ${Math.round(fpsN * 3000 / (n - fpsT))}` + (hands ? ` · ${hands.kind} · זיהוי ${hands.rate.toFixed(0)}/ש׳ · מודל ${hands.inf.toFixed(0)}ms · השהיה ${hands.lag.toFixed(0)}ms · יד ${hands.present ? 'כן' : 'לא'}` : ' · ' + (handsState || 'לחצו להתחיל')); fpsT = n; fpsN = 0; } }
  renderer.render(scene, camera);
});

// נקודות בשולי המסך שמצביעות על סימונים שלא רואים
function updateEdges() {
  const bx = $('edges'), list = markers.filter(m => m.userData.on);
  while (bx.children.length < list.length) bx.append(Object.assign(document.createElement('div'), { className: 'dot' }));
  [...bx.children].forEach((d, i) => {
    const m = list[i]; if (!m) { d.style.opacity = 0; return; }
    const v = m.position.clone().setY(m.position.y + m.userData.h * 0.6).project(camera), behind = v.z > 1; let x = v.x, y = v.y; if (behind) { x = -x; y = -y; }
    if (!behind && Math.abs(x) < 0.95 && Math.abs(y) < 0.95) { d.style.opacity = 0; return; }
    const mm = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= mm; y /= mm;
    d.style.left = ((x * 0.93 + 1) / 2 * innerWidth) + 'px'; d.style.top = ((-y * 0.88 + 1) / 2 * innerHeight) + 'px'; d.style.opacity = 0.9;
  });
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); });

// לבדיקות בלבד: next = לדלג על בועה, act = לבצע את הפעולה שמחכים לה, choose(id) = לבחור
window.__dbg = { get hands() { return hands; }, set hands(h) { hands = h; }, ghost, S, look, next: () => waitTap?.(), act: () => pend?.tap?.(), choose: id => pend?.choose?.(id), get pend() { return pend; }, phone, get rig() { return rig.position; }, cast };
// המודל נטען ברקע כבר במסך הפתיחה, כדי שהיד תהיה מוכנה כשהמשחק מתחיל
if ($('use-hands').checked) import('./hands.js').then(h => h.preloadHands()).catch(() => { });
