// משפט אחד, משמעות גדולה · המשחק המלא, בגוף ראשון: השחקן הוא אורי.
// הסיפור (v40) הוא התסריט. אין מספר: דמויות מדברות בבועות, אורי חושב בבועת מחשבה,
// והטלפון שביד של אורי רוטט ועולה מול העיניים כשמישהו מתקשר, כשכותבים פתק או כשצריך לבחור.
// מסתכלים סביב בסיבוב הטלפון (גירוסקופ) או בגרירה. מקישים על מה שמסומן בטבעת אור.
import * as THREE from 'three';
import { makePerson, animatePerson, bubble } from './people.js';
import { buildWorld, glow, box, canvasTex } from './world.js';
import { makePhone } from './phone.js';
import { buildWorkshop, buildBeach, buildCemetery, buildTruck, waves } from './places.js';
import { PHRASE, PENCIL, BOAT_PHRASE, epitaph, WHY, mirror, trait } from './story.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const mobile = matchMedia('(pointer:coarse)').matches;
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile || devicePixelRatio < 2.5 });
renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.1;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 70 : 62, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const SIT = new THREE.Vector3(-0.35, 1.12, 0.35), STAND = new THREE.Vector3(0.3, 1.62, -1.8);
rig.position.copy(SIT);

const W = buildWorld(scene);
const boat = W.boat, tarp = boat.userData.tarp;
const shop = buildWorkshop(), beach = buildBeach(), cem = buildCemetery(), truck = buildTruck();
scene.add(shop.g, beach.g, cem.g); truck.g.visible = false; truck.g.position.set(1.6, 0, -8.8); W.yard.add(truck.g);
const phone = makePhone(camera);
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
addEventListener('deviceorientation', e => { if (e.alpha == null) return; gy.a = e.alpha; gy.b = e.beta; gy.gm = e.gamma; look.gyro = true; });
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
    const y = kind === 'me' ? -0.3 : kind === 'voice' ? 0.04 : (phone.target ? 0.06 : -0.12);
    b.position.set(kind === 'voice' ? 0.08 : 0, y, -1); b.userData.cam = true; camera.add(b); addBubble(b);
    await tapOrTime(readMs(part)); dropBubble(b); await sleep(250);
  }
}
const think = t => cam(t, 'think'), me = t => cam(t, 'me'), voice = (who, t) => cam(t, 'voice', who);
// פיצול טקסט ארוך לבועות קצרות, לפי משפטים
function chunks(text, max = 78) {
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
async function fade(caption = '') { const f = $('fade'); $('cap').textContent = caption; f.classList.add('on'); await sleep(1300); if (caption) await sleep(1600); }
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
const tapOnce = (obj, radius) => new Promise(r => { const off = onTapOn(obj, () => { off(); r(); }, radius); pend = { tap: () => { off(); r(); } }; });
const phoneButton = (id) => new Promise(r => { phoneTap = b => { if (b !== id) return false; phoneTap = null; r(); }; pend = { tap: () => { phoneTap = null; r(); } }; });
let pend = null; // לבדיקות: הפעולה שהמשחק מחכה לה

// בחירה בעולם: לכל אפשרות סימן + תווית קטנה. או בחירה על מסך הטלפון
function choose(opts, onPhone = false) {
  return new Promise(res => {
    const live = [];
    const done = id => { live.forEach(f => f()); phoneTap = null; pend = null; if (onPhone) { phone.mode = 'notes'; phone.draw(); } res(id); };
    if (onPhone) {
      phone.choices = opts.map(o => ({ t: o.t, id: o.id })); phone.mode = 'choice'; phone.draw(); phone.raise();
      phoneTap = b => { if (!opts.some(o => o.id === b)) return false; done(b); };
    } else for (const o of opts) {
      const m = o.at ? marker(o.at, o.r ?? 0.5, o.mh ?? 1.2) : null;
      const lb = bubble(o.t, { max: 18 }); lb.userData.owner = o.obj; lb.userData.h = o.h ?? 1.2; lb.userData.small = true; scene.add(lb); addBubble(lb);
      const off = onTapOn(o.obj, () => done(o.id), o.radius ?? 0.7);
      live.push(() => { unmark(m); dropBubble(lb); off(); });
    }
    pend = { choose: done, ids: opts.map(o => o.id) };
  });
}

// ---------- אור וזמן ביום ----------
const TIMES = {
  dusk: { bg: 0x8c6f7a, fog: 0xc99a86, hs: 0xffd9c4, hg: 0x6a4a35, hi: 1.25, sc: 0xffb070, si: 2.6, sky: 0xffffff, sun: 1, lamp: 1, win: 1.6, sp: [-10, 4, -2], rot: Math.PI },
  evening: { bg: 0x3a3f5c, fog: 0x4a4a66, hs: 0x9aa6d6, hg: 0x3a3040, hi: 0.75, sc: 0x8a90c0, si: 0.6, sky: 0x7d84b4, sun: 0, lamp: 1, win: 2.2, sp: [-10, 6, -2], rot: Math.PI },
  night: { bg: 0x0d1020, fog: 0x10142a, hs: 0x5a6aa0, hg: 0x101018, hi: 0.3, sc: 0x6070a0, si: 0.18, sky: 0x1e2440, sun: 0, lamp: 0.3, win: 2.5, sp: [-6, 10, 2], rot: Math.PI },
  dark: { bg: 0x05060c, fog: 0x06070e, hs: 0x2a3050, hg: 0x05050a, hi: 0.08, sc: 0x303860, si: 0.04, sky: 0x0b0e1a, sun: 0, lamp: 0, win: 0.6, sp: [-6, 10, 2], rot: Math.PI },
  dawn: { bg: 0xc9b4c0, fog: 0xe0c4b8, hs: 0xffe6d8, hg: 0x7a6a60, hi: 1.1, sc: 0xffd0a0, si: 1.8, sky: 0xffeeee, sun: 0, lamp: 0, win: 0.4, sp: [10, 4, 2], rot: 0 },
  day: { bg: 0xa9c4e0, fog: 0xcfdbe6, hs: 0xffffff, hg: 0x8a8070, hi: 1.4, sc: 0xfff0dc, si: 2.3, sky: 0xc4d8ff, sun: 0, lamp: 0, win: 0, sp: [5, 10, 3], rot: 0 },
};
let lampK = 1;
function setTime(k) {
  const T = TIMES[k]; scene.background.set(T.bg); scene.fog.color.set(T.fog);
  W.hemi.color.set(T.hs); W.hemi.groundColor.set(T.hg); W.hemi.intensity = T.hi; W.sun.color.set(T.sc); W.sun.intensity = T.si; W.sun.position.set(...T.sp);
  W.sky.material.color.set(T.sky); W.sky.rotation.y = T.rot; W.sunS.visible = W.sunD.visible = W.shimmer.visible = !!T.sun;
  W.clouds.forEach(c => { c.material.color.set(T.sky); c.position.x = Math.abs(c.position.x) * (T.rot ? -1 : 1); });
  lampK = T.lamp; W.winLight.intensity = T.win; W.winGlow.visible = T.win > 0.3;
  dust.visible = k === 'dusk' || k === 'dawn';
}
function setPlace(k) { W.yard.visible = k === 'yard'; shop.g.visible = k === 'shop'; beach.g.visible = k === 'beach'; cem.g.visible = k === 'cem'; setSea(k === 'beach' ? 1.6 : k === 'shop' ? 0.25 : k === 'cem' ? 0.15 : 1); }

// ---------- הדמויות ----------
const cast = {};
function person(k, pos) { if (!cast[k]) { cast[k] = makePerson(k); scene.add(cast[k]); } const p = cast[k]; p.visible = true; if (pos) p.position.copy(pos); Object.assign(p.userData, { walk: 0, talk: 0, wave: 0, work: 0, reach: 0 }); return p; }
function clearCast() { for (const k in cast) cast[k].visible = false; for (const b of [...bubbles]) dropBubble(b); markers.forEach(unmark); taps = []; }

// ---------- מצב הסיפור ----------
const S = { met: [], mom: null, yosef: null, nadav: null, dana: null, alone: false, pencil: null, boat: null, line: null };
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
  await think('הים 600 מטר מכאן. אבא בנה מאחוריי סירה 19 שנה, והיא אף פעם לא נגעה במים.');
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
  await think('כל משפט מתאים לאלף אנשים. אף אחד מהם לא בנה סירה 19 שנה והשאיר אותה על 4 בלוקים בחצר.');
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
  await think('אם הייתי באמת מכיר את אבא, הייתי יודע למה אדם בונה סירה 19 שנה ולא מוריד אותה לים.');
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
  await fade(AT() + ' · ' + PLACE[k]);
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
        pend = { tap: () => add(1) };
      });
      unmark(m);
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
    await think('דנה הייתה איתי 3 ימים בשבעה. אחר כך אמרתי לה לחזור לתל אביב, שאני מסתדר.');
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
    await think('אני זוכר את הנסיעה, ואת הסלוגן לרשת מזרנים שעבדתי עליו: ״הלילה שלך מתחיל כאן.״ את מה שהיא אמרה לא זכרתי בכלל.');
    await voice('דנה', 'וככה זה גם איתי. אתה אוהב אותי, אני יודעת. אבל כשאני מדברת, הראש שלך במקום אחר.');
    S.dana = await choose([
      { id: 'defend', t: '״הייתי באמצע משהו. איך יכולתי לדעת שזה חשוב?״' },
      { id: 'listen', t: '״לא שמעתי אותך. תגידי לי עוד פעם, לאט.״' },
    ], true);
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
      await think('בכיתי. פעם ראשונה מאז הלוויה. היא לא אמרה שום דבר מנחם. היא רק נשארה על הקו.');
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
const pencilBoard = (() => { // צד הספסל, מכוסה בעיפרון של אבא
  const lines = ['3.4.06 צלעות 3 ו־4.', 'דבק לא תפס, לחזור.', 'אורי החזיק את הקצה. 20 דקות. שיא.', 'אורי התגייס. עבדתי עד 1:00.', 'החלפתי קרש בירכתיים.', 'לשייף שוב צד שמאל'];
  const t = canvasTex(1024, 640, (x) => {
    x.fillStyle = '#c9a171'; x.fillRect(0, 0, 1024, 640); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(120,80,40,${Math.random() * 0.15})`; x.beginPath(); x.moveTo(0, Math.random() * 640); x.bezierCurveTo(300, Math.random() * 640, 700, Math.random() * 640, 1024, Math.random() * 640); x.stroke(); }
    x.fillStyle = 'rgba(55,50,45,0.85)'; x.font = "700 46px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'right';
    lines.forEach((l, i) => { x.save(); x.translate(980 - (i % 2) * 30, 70 + i * 100 + (i > 2 ? 0 : 0)); x.rotate(-0.02 + Math.random() * 0.03); x.fillText(l, 0, 0); x.restore(); });
  });
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.69), new THREE.MeshLambertMaterial({ map: t })); g.add(m);
  const line = (text, y) => { const tt = canvasTex(512, 64, (x) => { x.fillStyle = 'rgba(55,50,45,0.95)'; x.font = "700 44px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.fillText(text, 256, 46); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.07), new THREE.MeshLambertMaterial({ map: tt, transparent: true, emissive: 0x000000 })); p.position.set(-0.25, y, 0.002); g.add(p); return p; };
  g.userData.sea = line('לא עבדתי. אורי רצה ים.', 0.06); g.userData.film = line('לא עבדתי. אמא רצתה סרט.', -0.04);
  g.position.set(-0.75, 0.62, -4.2); g.rotation.y = Math.PI / 2; g.visible = false; W.yard.add(g); return g;
})();

async function night() {
  setTime('night'); setPlace('yard'); rig.position.copy(STAND); phone.time = '23:30';
  pullTarp = null; tarp.visible = true; tarp.position.set(0, 0, 0); tarp.rotation.set(0, 0, 0); tarp.material.opacity = 1;
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0xf4efe2 })); note.rotation.x = -Math.PI / 2; note.position.set(0.45, 0.645, 0.5); W.yard.add(note);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14), new THREE.MeshLambertMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.8 })); jar.position.set(0.5, 0.7, 0.53); W.yard.add(jar);
  aim(new THREE.Vector3(0.45, 0.8, 0.5), -0.35); await unfade();
  await think('כשחזרתי כבר היה חושך. על המדרגה חיכה פתק מאמא, מתחת לצנצנת הסוכר.');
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
  setTime('dark'); S.alone = true; phone.time = '01:00';
  aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  await think('שכבתי על קרקעית הסירה, כמו שהיה אסור לי כשהייתי ילד.');
  phone.mode = 'light'; phone.draw(); phone.raise(); torch.intensity = 9; pencilBoard.visible = true; sfx.tap();
  phone.g.visible = true; await sleep(800); phone.target = 0.35; // הטלפון יורד קצת, הפנס מאיר קדימה
  await think('בפנס של הטלפון ראיתי את הצד של ספסל הירכתיים. מכוסה במילים בעיפרון.');
  await think('אבא לא כתב מימיו כרטיס ברכה ארוך מ־3 מילים. וכאן היו 19 שנים.');
  await think('חיפשתי את עצמי, והתביישתי שאני מחפש.');
  await think('השורה האחרונה, מלפני 6 שבועות: ״לשייף שוב צד שמאל״. בלי נקודה.');
  await think('לפני שכיביתי את הפנס חזרתי אל שורה אחת.');
  const L = pencilBoard.userData; L.glow = 1;
  S.pencil = await choose([{ id: 'sea', obj: L.sea, h: 0.05, t: '·', radius: 0.08 }, { id: 'film', obj: L.film, h: -0.12, t: '·', radius: 0.08 }].map(o => ({ ...o, t: o.id === 'sea' ? 'אורי רצה ים' : 'אמא רצתה סרט' })));
  L.glow = 0; L[S.pencil].material.emissive.set(0x5a4a30);
  await think(S.pencil === 'sea' ? 'את היום ההוא לא זכרתי. אבא זכר, ורשם אותו כאן, בין הצלעות לדבק.' : 'אבא, שעבד גם בלילות, עצר בשביל סרט, ורשם את זה כמו עוד שלב בבנייה.');
  phone.mode = 'notes'; phone.raise(); await sleep(600);
  addNote('01:00', 'מתחת לספסל: 19 שנים בעיפרון.'); await typeNote(PENCIL[S.pencil] + '.'); await sleep(1200);
  phone.lower(); torch.intensity = 0; await sleep(600);
  await think('כיביתי את הפנס ונשארתי לשכב.');
  pencilBoard.visible = false;
}

// ---------- שחר ----------
async function dawn() {
  await fade('6:50 · 600 מטר מהים');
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
    await think('שנה שלמה שבה אמא לא תצטרך לדאוג לחשבונות. זה לא דבר קטן, ואני לא מתבייש בזה.');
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
    await fade('7:10 · החוף');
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
      const off = onTapOn(boat.userData.hull, push, 2.2);
      pend = { tap: () => { boat.position.x = 3.2; off(); res(); } };
    });
    unmark(m); floatBoat = true;
    setSea(2);
    if (S.mom === 'sail') {
      await walk(m2, [new THREE.Vector3(4.0, -0.3, 2.4)], 0.6); face(m2, boat.position);
      await say(m2, 'אל תזיז את הסירה. אני עולה.');
      m2.position.copy(boat.position).add(new THREE.Vector3(-0.9, 0.35, 0)); m2.parent.remove(m2); boat.add(m2); m2.position.set(-1.0, 0.35, 0); m2.rotation.y = Math.PI / 2;
      await think('היא ישבה על ספסל הירכתיים, בים שגובהו חצי מטר, לבנה מפחד, ולא ירדה.');
    } else if (S.mom === 'stay') { await think('אמא עמדה על החול, איפה שיבש. כשהסירה נגעה במים היא הרימה יד אל הפה, והשאירה אותה שם.'); }
    else await think('אמא נשארה על המדרגה בחצר. כשפנינו בפינה ראיתי אותה עוד עומדת שם, קטנה, בחלוק.');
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
  S.line = await choose([{ id: 'heard', t: epitaph(S, 'heard') }, { id: 'did', t: epitaph(S, 'did') }], true);
  phone.mode = 'talk'; phone.draw();
  await me(epitaph(S, S.line));
  await voice('מאיר', S.line === 'heard' ? 'זה ארוך. אקטין את האותיות.' : 'טוב.');
  sfx.chisel();
  await sleep(1500); phone.lower();
}

// ---------- שבוע אחר כך ----------
async function cemetery() {
  await fade('שבוע אחר כך · בית העלמין');
  clearCast(); setTime('day'); setPlace('cem'); rig.position.copy(cem.spot); floatBoat = false;
  const line = epitaph(S, S.line); cem.engrave('');
  const around = [['mom', [-1.3, 0, -4.6]], ['dana', [1.4, 0, -4.4]], ...(has('yosef') ? [['yosef', [-1.8, 0, -7.6]]] : []), ...(has('nadav') ? [['nadav', [1.9, 0, -7.8]]] : [])];
  for (const [k, p] of around) { const c = person(k, new THREE.Vector3(...p)); face(c, cem.stoneAt); }
  aim(cem.stoneAt.clone(), -0.8); await unfade();
  await sleep(1200); sfx.chisel();
  await tween(3500, k => cem.engrave(line, k));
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
  await sleep(800);
  const where = { sold: 'כעבור חודש נשארתי במסעדה של נדב עד אחרי הסגירה, ונכנסתי לסירה שעל המעמד, מול הים.', yard: 'בשבת הראשונה אחרי הגילוי נכנסתי לסירה שבחצר.', sea: 'בשבת הראשונה אחרי הגילוי ירדתי למעגן הקטן ונכנסתי לסירה.' }[S.boat];
  const last = { doing: 'שייפתי את צד שמאל עד שהיד כאבה. אחר כך כתבתי את התאריך, ומתחתיו: ״צד שמאל. נעשה.״', caution: 'כתבתי את התאריך, ומתחתיו: ״אמא בסדר. אל תדאג.״', presence: 'שייפתי קצת עם הבלוק של אבא, ואז כתבתי את התאריך, ומתחתיו: ״בוצע.״' }[trait(S)];
  await fade();
  $('outro-title').textContent = line;
  $('outro-body').textContent = where + ' מתחת לספסל, אחרי ״לשייף שוב צד שמאל״, עדיין נשאר מקום ריק. ' + last;
  $('outro').hidden = false; $('fade').classList.remove('on');
}

async function game() {
  await opening();
  for (let i = 0; i < 2; i++) { await fade(); clearCast(); setTime(i === 0 ? 'dusk' : 'evening'); await sleep(300); await unfade(); await pickVisit(); }
  await fade('23:30 · החצר'); clearCast();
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
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { await DeviceOrientationEvent.requestPermission(); } catch (e) { } }
  $('fade').classList.add('on', 'instant'); $('intro').hidden = true; document.body.classList.add('started'); started = true;
  await sleep(50); $('fade').classList.remove('instant');
  $('cap').textContent = 'קריית ים · 18:30'; await sleep(2600);
  game();
};
$('again').onclick = () => location.reload();
$('mode-note').textContent = mobile ? 'מסתכלים סביב בסיבוב הטלפון, ומקישים על מה שמסומן בטבעת אור.' : 'גוררים עם העכבר כדי להסתכל סביב, ולוחצים על מה שמסומן בטבעת אור.';

// ---------- לולאה ----------
let frameN = 0;
const clock = new THREE.Clock(), camPos = new THREE.Vector3(), tmp = new THREE.Vector3();
renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  updateLook(); camera.getWorldPosition(camPos);
  for (const k in cast) if (cast[k].visible) animatePerson(cast[k], t, dt, camPos);
  phone.update(dt, t);
  // בועות: גודל טקסט קבוע על המסך
  for (const b of bubbles) {
    const k = b.userData.small ? 0.11 : 0.155, hh = k * (b.userData.px / 173);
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
  const pl = pencilBoard.userData; if (pl.glow) for (const k of ['sea', 'film']) pl[k].material.emissive.setScalar(0.12 + Math.sin(t * 3) * 0.08);
  if ((frameN = (frameN + 1) % 3) === 0) updateGaze();
  updateEdges();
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
window.__dbg = { S, look, next: () => waitTap?.(), act: () => pend?.tap?.(), choose: id => pend?.choose?.(id), get pend() { return pend; }, phone, get rig() { return rig.position; }, cast };
