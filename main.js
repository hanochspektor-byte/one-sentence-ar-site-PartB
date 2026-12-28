// משפט אחד, משמעות גדולה · המשחק המלא, בגוף ראשון: השחקן הוא אורי.
// הסיפור (v40) הוא התסריט. אין מספר: דמויות מדברות בבועות, אורי חושב בבועת מחשבה,
// והטלפון שביד של אורי רוטט ועולה מול העיניים כשמישהו מתקשר, כשכותבים פתק או כשצריך לבחור.
// מסתכלים סביב בסיבוב הטלפון (גירוסקופ) או בגרירה. מקישים על מה שמסומן בטבעת אור.
import * as THREE from 'three';
import { xrReady, startXR } from './xr.js';
import { buildChest, buildCord } from './puzzle.js';
import { TOKEN, yardTraces } from './traces.js';
import { loadAssets, dressNature, dressStreet, dressHome, dressTable } from './assets.js';
import { makePerson, animatePerson, bubble } from './people.js';
import { buildWorld, glow, box, canvasTex } from './world.js';
import { makePhone } from './phone.js';
import { makeHand } from './handmesh.js';
import { makeRealHand } from './handcam.js';
import { buildWorkshop, buildBeach, buildCemetery, buildTruck, waves, buildLiving, buildFrame, buildPesach, buildStars } from './places.js';
import { PHRASE, PENCIL, BOAT_PHRASE, epitaph, WHY, mirror, trait, R, FAREWELL } from './story.js';

const $ = id => document.getElementById(id);
const canvas = $('c');
const mobile = matchMedia('(pointer:coarse)').matches;
// יומן שלבים: נכתב לפני כל שלב כבד, כדי שאם המכשיר נתקע נדע בכניסה הבאה בדיוק איפה
const LOG = 'uri-last'; let prev = null; try { prev = JSON.parse(localStorage.getItem(LOG) || 'null'); } catch (e) { }
const logAt = (at, ok = 0) => { try { localStorage.setItem(LOG, JSON.stringify({ ok, at })); } catch (e) { } };
const crashed = !!prev && !prev.ok, Q = location.search;
// פרופיל קל: בטאבלט, אחרי תקלה, או ב־?lite. פחות פיקסלים, בלי צללים. ?full מבטל
const LITE = !/full/.test(Q) && (/lite/.test(Q) || crashed || (mobile && Math.min(screen.width, screen.height) >= 600));
const renderer = new THREE.WebGLRenderer({ canvas, antialias: !LITE && (!mobile || devicePixelRatio < 2.5), powerPreference: LITE ? 'low-power' : 'default' });
const maxPR = () => Math.min(devicePixelRatio, mobile ? 1.5 : 2, Math.sqrt((LITE ? 0.8e6 : mobile ? 1.5e6 : 4e6) / (innerWidth * innerHeight))); // תקרה לפי מספר הפיקסלים: מסך של טאבלט גדול פי כמה
renderer.setPixelRatio(maxPR());
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = !LITE; renderer.shadowMap.type = THREE.PCFShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(mobile ? 70 : 62, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const SIT = new THREE.Vector3(-0.35, 1.24, 0.35), STAND = new THREE.Vector3(0.3, 1.74, -1.8);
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
// אורות: מספר האורות הדולקים קבוע. כשהוא משתנה, כל החומרים נבנים מחדש והמכשיר נתקע לכמה שניות
const lampsAll = []; scene.traverse(o => { if (o.isPointLight) lampsAll.push(o); }); lampsAll.forEach(l => (l.visible = false));
const lampPool = [0, 1].map(() => { const l = new THREE.PointLight(0xffffff, 0, 6, 1.5); scene.add(l); return l; });
function updateLamps() { let i = 0; for (const l of lampsAll) { if (i > 1) break; let v = l.parent, ok = true; while (v) { if (!v.visible) { ok = false; break; } v = v.parent; } if (!ok) continue; const p = lampPool[i++]; p.color.copy(l.color); p.intensity = l.intensity; p.distance = l.distance; p.decay = l.decay; l.getWorldPosition(p.position); } for (; i < 2; i++) lampPool[i].intensity = 0; }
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
  hover: () => tone(420, 440, 0.04, 0.018), ok: () => { tone(330, 330, 0.09, 0.04, 'triangle'); setTimeout(() => tone(495, 495, 0.12, 0.035, 'triangle'), 70); },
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
// XR: מעקב AR פעיל. ROOM: השחקן בחר לזוז באמת בחדר, ואז ההליכה במשחק היא רק ההליכה שלו
let XR = null, ROOM = false;
const look = { yaw: Math.PI / 2, pitch: -0.05, drag: false, x: 0, y: 0, t0: 0, moved: 0, gyro: false, walked: 0, key: false };
const gy = { a: 0, b: 90, gm: 0, yaw0: null, seen: false };
addEventListener('deviceorientation', e => { if (e.alpha == null) return; gy.seen = true; gy.a = e.alpha; gy.b = e.beta; gy.gm = e.gamma; look.gyro = true; });
const eul = new THREE.Euler(), qz = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), Zax = new THREE.Vector3(0, 0, 1), Yax = new THREE.Vector3(0, 1, 0), devQ = new THREE.Quaternion();
const headingOf = q => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(-f.x, -f.z); };
function updateLook() {
  if (XR?.pose) { // מעקב AR: הכיוון והמיקום מאותו מקור
    devQ.copy(XR.pose.q); if (!look.gyro || !look.xr) { look.gyro = look.xr = true; gy.yaw0 = -headingOf(devQ); }
    camera.quaternion.copy(devQ).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, gy.yaw0 + look.yaw));
  } else if (look.gyro) {
    const d = THREE.MathUtils.degToRad, o = d(screen.orientation?.angle ?? window.orientation ?? 0);
    eul.set(d(gy.b), d(gy.a), -d(gy.gm), 'YXZ'); devQ.setFromEuler(eul).multiply(q1).multiply(qz.setFromAxisAngle(Zax, -o));
    if (gy.yaw0 === null) gy.yaw0 = -headingOf(devQ);
    camera.quaternion.copy(devQ).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, gy.yaw0 + look.yaw));
  } else camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
}
// לכוון את המבט לנקודה (במעבר בין סצנות)
function aim(target, pitch = -0.05) { const p = rig.position, yaw = Math.atan2(-(target.x - p.x), -(target.z - p.z)); look.yaw = yaw; look.pitch = pitch; if (look.gyro) gy.yaw0 = -headingOf(devQ); }
// הקלט היחיד במשחק הוא המצלמה והיד (והמבט: סיבוב המכשיר). מגע, עכבר ומקלדת קיימים רק לבדיקות, עם ?touch
const TOUCH = /touch|nohands/.test(Q);  if (TOUCH) document.body.classList.add('test');
const ndc = (x, y) => new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
// קלט אחד לאגודל: נגיעה קצרה = לגעת במה שמסתכלים עליו. החזקה = ללכת לאן שמסתכלים. גרירה = לסובב את המבט
canvas.addEventListener('pointerdown', e => { if (!TOUCH) return; look.drag = true; look.x = e.clientX; look.y = e.clientY; look.moved = 0; look.t0 = performance.now(); look.walked = 0; });
addEventListener('pointerup', e => { if (look.drag && look.moved < 14 && look.walked < 0.12) onTap(e.clientX, e.clientY); look.drag = false; });
addEventListener('pointercancel', () => (look.drag = false));
addEventListener('pointermove', e => {
  if (!look.drag) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
  look.yaw += dx * 0.005; if (!look.gyro) look.pitch = THREE.MathUtils.clamp(look.pitch + dy * 0.004, -1.2, 1.2);
});
const KEYS = { KeyW: 1, ArrowUp: 1 };
addEventListener('keydown', e => { if (TOUCH && KEYS[e.code]) look.key = true; }); addEventListener('keyup', e => { if (KEYS[e.code]) look.key = false; });

// ---------- הליכה חופשית ----------
// still: סצנה שיושבים או שוכבים בה. moving: התסריט מזיז את השחקן. contact: היד עסוקה במשהו
let still = false, moving = false, place = 'yard', walkV = 0, stepT = 0, goal = null;
const lastP = new THREE.Vector3(), home = new THREE.Vector3(), fwd = new THREE.Vector3(), nxt = new THREE.Vector3();
// hard: באמת אי אפשר לקום (בתוך הסירה, מול הלפטופ). בכל מקום אחר אפשר ללכת גם כשהמשחק מחכה למשהו אחר
let hard = false, eyeY = 1.74;
const canWalk = () => started && !hard && !moving && (!contact || contact.free) && phone.target < 0.5 && $('pad').hidden && !$('fade').classList.contains('on');
let auto = null; // יעד הליכה שהצביעו עליו
// צעדים אמיתיים: מי שהולך עם המכשיר בחדר, הולך גם במשחק, לכיוון שאליו הוא מסתכל.
// מד צעדים מחיישן התאוצה: שיאים בציר האנכי, בקצב של הליכה. צריך 2 צעדים רצופים, כדי שרעד של היד לא ייחשב
const steps = { g: new THREE.Vector3(), lp: 0, up: false, t: 0, run: 0, left: 0, n: 0 }, STEP_M = 1.2;
function onMotion(e) {
  const a = e.accelerationIncludingGravity; if (!a || a.x == null) return; const G = steps.g, now = e.t ?? performance.now();
  if (!G.lengthSq()) G.set(a.x, a.y, a.z); G.x += (a.x - G.x) * 0.03; G.y += (a.y - G.y) * 0.03; G.z += (a.z - G.z) * 0.03; const gl = G.length() || 9.8;
  const v = ((a.x - G.x) * G.x + (a.y - G.y) * G.y + (a.z - G.z) * G.z) / gl; steps.lp += (v - steps.lp) * 0.28; // רק התנועה למעלה ולמטה, מוחלקת
  if (!steps.up && steps.lp > 0.45) { steps.up = true; const dt = now - steps.t; if (dt < 280) return; steps.run = dt < 1300 ? steps.run + 1 : 1; steps.t = now; if (steps.run >= 2) { steps.left = Math.min(2.6, steps.left + STEP_M * GAIN * (steps.run === 2 ? 2 : 1)); steps.n++; } }
  else if (steps.up && steps.lp < 0.05) steps.up = false;
}
if (typeof DeviceMotionEvent !== 'undefined') addEventListener('devicemotion', onMotion);
function stepWalk(dt) { // צעד אמיתי הופך לתנועה חלקה
  if (XR || !started || $('fade').classList.contains('on')) { steps.left = 0; return; } if (steps.left < 0.01 || moving || hard) return;
  camera.getWorldDirection(fwd); fwd.y = 0; if (fwd.lengthSq() < 0.05) return; fwd.normalize(); const d = Math.min(steps.left, 2.4 * dt); steps.left -= d; auto = null;
  const y = rig.position.y; nxt.copy(rig.position).addScaledVector(fwd, d); limit(nxt); nxt.y = y + (eyeY - y) * Math.min(1, dt * 3); rig.position.copy(nxt); lastP.copy(rig.position); stepT += d; if (stepT > 0.75) { stepT = 0; sfx.step(); }
}
// תנועה אמיתית בחדר, לכל כיוון. עוקבים אחרי הגוף ולא אחרי המכשיר (סיבוב במקום מזיז את הטאבלט חצי מטר, אבל לא את השחקן).
// "רצועה" של כמה סנטימטרים בולעת רעד והתנדנדות. מעבר לה כל תנועה עוברת למשחק מוגדלת: צעד רגוע פי 2.5, צעד מהיר פי 3.6
const room = { ref: null, d: new THREE.Vector3(), v: 0, y0: null, c: new THREE.Vector3(), f: new THREE.Vector3(), walked: 0 }, SLACK = 0.045, ARM = 0.35; let GAIN = 1; try { GAIN = +localStorage.getItem('uri-gain') || 1; } catch (e) { }
function roomWalk(dt) {
  const P = XR?.pose; if (!P || !P.sure || !dt) { room.ref = null; return; }
  const f = room.f.set(0, 0, -1).applyQuaternion(P.q); if (Math.abs(f.y) > 0.85) f.set(0, Math.sign(-f.y), 0).applyQuaternion(P.q); f.y = 0; f.normalize();
  const c = room.c.copy(P.p).addScaledVector(f, -ARM), busy = !started || moving || hard || $('fade').classList.contains('on');
  if (!room.ref || Math.hypot(c.x - room.ref.x, c.z - room.ref.z) > 0.5) { room.ref = c.clone(); room.d.set(0, 0, 0); room.v = 0; } // התחלה, או קפיצה של המעקב
  let dx = c.x - room.ref.x, dz = c.z - room.ref.z; const l = Math.hypot(dx, dz), k = l > SLACK ? 1 - SLACK / l : 0; dx *= k; dz *= k; room.ref.x += dx; room.ref.z += dz;
  room.v += (l * k / dt - room.v) * Math.min(1, dt * 8); const g = (2.5 + 1.1 * THREE.MathUtils.smoothstep(room.v, 0.2, 0.8)) * GAIN * (contact && !contact.free ? 0.3 : 1);
  if (!busy && k) room.d.add(nxt.set(dx * g, 0, dz * g).applyAxisAngle(Yax, gy.yaw0 + look.yaw));
  // להתכופף או להתרומם: גם זה עובר למשחק. הגובה הרגיל מתעדכן לאט
  room.y0 ??= P.p.y; room.y0 += (P.p.y - room.y0) * Math.min(1, dt / 12); const dy = busy || still ? 0 : THREE.MathUtils.clamp(P.p.y - room.y0, -0.8, 0.25); camera.position.y += ((Math.abs(dy) < 0.06 ? 0 : dy) - camera.position.y) * Math.min(1, dt * 7);
  if (busy) { room.d.set(0, 0, 0); return; }
  const m = room.d.length(); if (m < 0.0005) return; const e = 1 - Math.exp(-dt / 0.07), y = rig.position.y; auto = null;
  nxt.copy(rig.position).addScaledVector(room.d, e); room.d.multiplyScalar(1 - e); limit(nxt); nxt.y = y + (eyeY - y) * Math.min(1, m * e * 2.5); rig.position.copy(nxt); lastP.copy(nxt); room.walked += m * e; stepT += m * e; if (stepT > 0.75) { stepT = 0; sfx.step(); }
}
function updateWalk(dt) {
  if (rig.position.distanceToSquared(lastP) > 1e-8) home.copy(rig.position); // התסריט הציב את השחקן במקום חדש
  const held = look.drag && performance.now() - look.t0 > 170 && (look.gyro || look.walked > 0 || look.moved < 14), on = (held || look.key || auto) && canWalk(); if (held || look.key || !canWalk()) auto = null;
  walkV += ((on ? 2.3 : 0) - walkV) * Math.min(1, dt * (on ? 7 : 14));
  if (walkV > 0.03 && canWalk()) {
    camera.getWorldDirection(fwd); if (auto) { fwd.subVectors(auto, rig.position); fwd.y = 0; if (fwd.length() < 0.15) auto = null; } fwd.y = 0; if (fwd.lengthSq() > 0.01) fwd.normalize(); const y = rig.position.y;
    nxt.copy(rig.position).addScaledVector(fwd, walkV * dt); limit(nxt); nxt.y = y + (eyeY - y) * Math.min(1, dt * 3); // מי שישב, קם
    const d = nxt.distanceTo(rig.position); if (auto && walkV > 1 && d < walkV * dt * 0.2) auto = null; rig.position.copy(nxt); look.walked += d; stepT += d; if (stepT > 0.75) { stepT = 0; sfx.step(); }
  }
  lastP.copy(rig.position); stepWalk(dt); roomWalk(dt);
  if (goal && Math.hypot(rig.position.x - goal.pos.x, rig.position.z - goal.pos.z) < goal.r) { const g = goal; goal = null; g.done(); }
}
function push(p, cx, cz, rx, rz) { const x = (p.x - cx) / rx, z = (p.z - cz) / rz, l = Math.hypot(x, z); if (l < 1 && l > 0.001) { p.x = cx + x / l * rx; p.z = cz + z / l * rz; } } // מחליקים סביב מכשולים
function limit(p) {
  const C = THREE.MathUtils.clamp;
  if (place === 'yard') { p.x = C(p.x, -6.2, 5.6); p.z = C(p.z, -9.2, 0.1); push(p, 0, -4.2, 2.35, 1.25); if (chest.g.visible) push(p, -4.4, -6.9, 1.0, 1.0); }
  else if (place === 'living') { p.x = C(p.x, -2.3, 2.5); p.z = C(p.z, -2.0, 0.9); }
  else if (place === 'shop') { p.x = C(p.x, -2.6, 2.6); p.z = C(p.z, -0.5, 2.3); }
  else { const L = place === 'beach' ? 3.5 : 1.3, dx = p.x - home.x, dz = p.z - home.z, l = Math.hypot(dx, dz); if (l > L) { p.x = home.x + dx / l * L; p.z = home.z + dz / l * L; } }
  if (place === 'cem') push(p, 0, -6.2, 0.95, 1.45);
  for (const k in cast) if (cast[k].visible) push(p, cast[k].position.x, cast[k].position.z, 1.0, 1.0);
}
// ללכת לנקודה: לבד עם האגודל, או בנגיעה/יד על היעד ואז אורי הולך לבד
function goTo(pos, { r = 1.0, target = null, hint = null, y = rig.position.y } = {}) {
  return new Promise(res => {
    const m = marker(pos, 0.55, 1.1); let off = null, fin = false;
    const done = () => { if (fin) return; fin = true; goal = null; off?.(); unmark(m); if (pend === me) pend = null; ok(); res(); };
    const go = async () => { if (moving || fin) return; const a = rig.position, d = Math.hypot(pos.x - a.x, pos.z - a.z); await move(new THREE.Vector3(pos.x, y, pos.z), Math.max(500, d * 420)); done(); };
    off = onTapOn(m, go, 0.9, 1.5); Object.assign(taps[taps.length - 1], { off: new THREE.Vector3(0, 0.75, 0), when: () => !ROOM || stuck() || TOUCH }); // בחדר הולכים באמת. ההצבעה חוזרת רק למי שנתקע goal = { pos, r, done };
    const me = pend = { tap: go, hint: hint || (ROOM ? ['👣', 'ללכת לשם, באמת'] : ['👉', 'להצביע על העיגול כדי ללכת אליו']) };
  });
}

// ---------- זמן ----------
const sp = () => (window.__fast || 1) * 2; // קצב המשחק: תנועות והמתנות
const sleep = ms => new Promise(r => setTimeout(r, ms / sp()));
const readMs = t => (Math.max(1500, t.length * 58 + 500)) * 1.9; // זמן קריאה לא מתקצר עם הקצב
let waitTap = null;
const tapOrTime = ms => Promise.race([sleep(ms), new Promise(r => (waitTap = r))]).then(() => { waitTap = null; });

// ---------- קולות ----------
// כל משפט מוקלט מראש (vo/*.mp3, הרשימה ב־vo/list.json לפי דובר|טקסט). אין הקלטה? הבועה מוצגת לפי זמן קריאה
let VO = {}; fetch('./vo/list.json?v=18').then(r => r.json()).then(j => { VO = j; }).catch(() => { });
const VOICE = { momYoung: 'mom', danaPast: 'dana' }, WHO = { 'מאיר': 'meir', 'דנה': 'dana', 'אמא': 'mom', 'נדב': 'nadav' }, voBuf = new Map();
const voRaw = new Map(); // כל ההקלטות יורדות ברקע מיד בהתחלה, כדי שאף משפט לא יישאר בלי קול
async function voPrefetch() { const all = Object.values(VO).map(v => v[0]); const next = async () => { while (all.length) { const f = all.shift(); if (!voRaw.has(f)) try { voRaw.set(f, await (await fetch(`./vo/${f}.mp3`)).arrayBuffer()); } catch (e) { } } }; await Promise.all([next(), next(), next()]); }
const voBytes = async f => voRaw.has(f) ? voRaw.get(f).slice(0) : (await fetch(`./vo/${f}.mp3`)).arrayBuffer();
const voLoad = f => { if (!voBuf.has(f)) { if (voBuf.size > 24) voBuf.delete(voBuf.keys().next().value); voBuf.set(f, voBytes(f).then(b => ac.decodeAudioData(b)).catch(() => { voBuf.delete(f); return null; })); } return voBuf.get(f); };
let voNow = null;
// מחזיר כמה זמן המשפט נמשך (אלפיות שנייה), או 0. obj = מאיפה הקול מגיע בחלל. tel = דרך הטלפון. inner = מחשבה
async function speak(who, text, { obj = null, tel = false, inner = false } = {}) {
  const e = VO[who + '|' + text]; if (!e) (window.__miss ||= new Set()).add(who + '|' + text); if (!e || !ac || window.__fast) return 0;
  const b = await Promise.race([voLoad(e[0]), new Promise(r => setTimeout(r, 3000, null))]); if (!b) return 0;
  try { voNow?.stop(); } catch (x) { }
  const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = inner ? 0.95 : tel ? 1.1 : 1.35; let out = s;
  if (tel) { const h = ac.createBiquadFilter(), l = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 380; l.type = 'lowpass'; l.frequency.value = 3300; out.connect(h).connect(l); out = l; }
  if (inner) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 4200; const d = ac.createDelay(); d.delayTime.value = 0.09; const dg = ac.createGain(); dg.gain.value = 0.22; out.connect(l); l.connect(d).connect(dg).connect(g); out = l; } // קול פנימי, קצת עמום
  out.connect(g);
  if (obj) { const p = ac.createStereoPanner(), v = obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse); p.pan.value = THREE.MathUtils.clamp(v.x / Math.max(1, v.length()), -0.75, 0.75); g.gain.value *= THREE.MathUtils.clamp(3.2 / Math.max(1, v.length()), 0.45, 1); g.connect(p).connect(master); } else g.connect(master);
  if (seaGain) { const sg = seaGain.gain, t = ac.currentTime, v0 = sg.value; sg.setTargetAtTime(v0 * 0.55, t, 0.15); sg.setTargetAtTime(v0, t + b.duration, 0.5); } // הים נחלש כשמדברים
  s.start(); voNow = s; window.__vo?.push([who, text.slice(0, 20), +g.gain.value.toFixed(2), +b.duration.toFixed(1)]); return b.duration * 1000;
}
const voNext = (who, parts, i) => { const e = parts[i + 1] && VO[who + '|' + parts[i + 1]]; if (e && ac) voLoad(e[0]); };
const lineTime = async (dur, part) => dur ? new Promise(r => { waitTap = r; setTimeout(r, dur + 90); }).then(() => { waitTap = null; }) : tapOrTime(readMs(part));

// ---------- בועות ----------
// בעולם: מעל דמות. במצלמה: המחשבות והדיבור של אורי, וקולות מהטלפון. גודל הטקסט קבוע על המסך
const bubbles = [];
function addBubble(b) { bubbles.push(b); return b; }
function dropBubble(b) { b.userData.out = true; setTimeout(() => { b.parent?.remove(b); b.material.map?.dispose(); b.material.dispose(); const i = bubbles.indexOf(b); if (i >= 0) bubbles.splice(i, 1); }, 400); }
async function say(person, text, opt = {}) {
  for (const b of bubbles) if (b.userData.owner === person && !b.userData.small && !b.userData.out) dropBubble(b); // משפט אחד בכל רגע
  const who = VOICE[person.userData.key] || person.userData.key, parts = chunks(text);
  for (const [pi, part] of parts.entries()) {
    voNext(who, parts, pi); const dur = await speak(who, part, { obj: person }); const b = bubble(part, opt); b.userData.owner = person; b.userData.h = opt.h ?? 1.95 * (person.userData.body?.scale.y ?? 1); scene.add(b); addBubble(b);
    person.userData.talk = !opt.think;
    await lineTime(dur, part);
    person.userData.talk = false; dropBubble(b); await sleep(dur ? 60 : 200);
  }
}
// במצלמה: think = מחשבה של אורי, me = אורי מדבר, voice = מישהו בטלפון
async function cam(text, kind = 'think', who = '') {
  const vw = kind === 'voice' ? WHO[who] || who : 'uri', parts = chunks(text);
  for (const [pi, part] of parts.entries()) {
    voNext(vw, parts, pi); const dur = await speak(vw, part, { tel: kind === 'voice', inner: kind === 'think' });
    const b = bubble(part, { think: kind === 'think', who: kind === 'voice' ? who : '' });
    const up = phone.target > 0.5, y = up ? 0.17 : kind === 'me' ? -0.3 : -0.12;
    b.position.set(0, y, -1); b.userData.cam = true; camera.add(b); addBubble(b);
    await lineTime(dur, part); dropBubble(b); await sleep(dur ? 60 : 200);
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
  if (p.userData.key === 'avner') speed = Math.max(speed, 1.1) * 1.25;
  p.userData.walk = 1; let last = 0;
  for (const to of pts) {
    const from = p.position.clone(), dist = from.distanceTo(to), dur = dist / speed * 1000 / sp(), t0 = performance.now();
    p.rotation.y = Math.atan2(to.x - from.x, to.z - from.z);
    while (true) { const k = Math.min(1, (performance.now() - t0) / dur); p.position.lerpVectors(from, to, k); if (performance.now() - last > 330) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); }
  }
  p.userData.walk = 0;
}
function face(p, target) { p.rotation.y = Math.atan2(target.x - p.position.x, target.z - p.position.z); }
async function move(to, dur = 2400, steps = true) { moving = true; try { await move_(to, dur, steps); } finally { moving = false; } }
async function move_(to, dur, steps) { const from = rig.position.clone(), t0 = performance.now(); dur /= sp(); let last = 0; while (true) { const k = Math.min(1, (performance.now() - t0) / dur), e = k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; rig.position.lerpVectors(from, to, e); if (steps) rig.position.y += Math.sin(k * Math.PI * 6) * 0.015; if (steps && performance.now() - last > 420 && k < 0.95) { sfx.step(); last = performance.now(); } if (k >= 1) break; await sleep(16); } }
async function tween(dur, fn) { const t0 = performance.now(); dur /= sp(); while (true) { const k = Math.min(1, (performance.now() - t0) / dur); fn(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2, k); if (k >= 1) break; await sleep(16); } }

// ---------- מסך שחור בין סצנות ----------
async function fade(caption = '', narr = '') { const f = $('fade'); $('cap').textContent = caption; $('narr').textContent = narr; f.classList.add('on'); await sleep(700); if (caption) await sleep(500); if (narr) { await tapOrTime(narr.length * 62 + 900); } }
async function unfade() { $('fade').classList.remove('on'); await sleep(800); }

// ---------- קלט ----------
const DWELL = +(new URLSearchParams(location.search).get('dwell') || 3); // כמה שניות מצביעים על עיגול
const ray = new THREE.Raycaster(); let taps = []; // {obj, radius, cb}
function onTapOn(obj, cb, radius = 0.6, dwell = DWELL) { const t = { obj, cb, radius, dwell }; taps.push(t); return () => { taps = taps.filter(x => x !== t); }; }
function onTap(x, y) {
  if (!started) return;
  ray.setFromCamera(ndc(x, y), camera);
  const ph = phone.hit(ray); if (ph && phoneTap) { const f = phoneTap; if (f(ph) !== false) { sfx.tap(); return; } }
  if (ph) return;
  // קודם: מה שמתחת לאצבע. אחר כך: מה שבמרכז המבט (הכוונת). כך במשחק בגירוסקופ מסתכלים על משהו ומקישים איפה שנוח
  const best = pickAt(ray) || gazeT || snap(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2, 0.3);
  if (best) { ok(); best.cb(); return; }
  if (waitTap) { waitTap(); return; }
  const g = floorAt(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); if (g) { sfx.tap(); auto = g; }
}
const _c = new THREE.Vector3();
function pickAt(r) {
  let best = null, bd = 1e9;
  for (const t of [...taps, ...ambient]) { if (t.when && !t.when()) continue; t.obj.getWorldPosition(_c); const d = r.ray.distanceToPoint(_c), along = _c.clone().sub(r.ray.origin).dot(r.ray.direction); if (along > 0 && d < t.radius && along < bd) { best = t; bd = along; } }
  return best;
}
// נקודה על הרצפה שמצביעים עליה (רק כשאפשר ללכת)
const floorRay = new THREE.Raycaster(), floorV = new THREE.Vector2();
function floorAt(x, y) { if (ROOM || !canWalk() || !['yard', 'beach', 'living', 'shop', 'cem'].includes(place)) return null; floorRay.setFromCamera(floorV.set(x, y), camera); const { origin: o, direction: d } = floorRay.ray; if (d.y > -0.08) return null; const g = o.clone().addScaledVector(d, -o.y / d.y), l = Math.hypot(g.x - o.x, g.z - o.z); if (l > 7 || l < 0.7) return null; g.y = 0; limit(g); return g; }
const floorMark = marker(new THREE.Vector3(), 0.45, 0); floorMark.userData.on = 0; floorMark.userData.fixed = true;
const floorT = { obj: floorMark, radius: 0.45, dwell: 2, cb: () => { auto = floorMark.position.clone(); } };
const talkT = { obj: floorMark, radius: 0.1, dwell: 0.9, note: true, cb: () => { try { voNow?.stop(); } catch (e) { } waitTap?.(); } };
let gazeT = null; const gazeRay = new THREE.Raycaster(), CENTER = new THREE.Vector2(0, 0);
function updateGaze() { gazeRay.setFromCamera(CENTER, camera); gazeT = started ? pickAt(gazeRay) : null; if (TOUCH) $('reticle').classList.toggle('hot', !!gazeT); }
// דברים קטנים בעולם שתמיד אפשר לגעת בהם (ולא מקדמים את הסיפור)
const ambient = [];
let phoneTap = null;
const tapOnce = (obj, radius) => new Promise(r => { const fin = () => { off(); pend = null; r(); }, off = onTapOn(obj, fin, radius); pend = { tap: fin }; });
// לענות: מחליקים את העיגול הירוק למעלה, כמו בטלפון אמיתי
const answerCall = async () => { await gesture(phone.at('answer'), { r: 0.24, dir: [0, 1], need: 0.32, ready: () => phone.up > 0.9, hint: ['☝️', 'להחליק את העיגול הירוק למעלה'], live: k => { phone.slide = k; phone.draw(); } }); phone.slide = 0; };
const phoneButton = (id) => new Promise(r => { const fin = () => { phoneTap = null; pend = null; r(); }; phoneTap = b => { if (b !== id) return false; fin(); }; pend = { tap: fin, phone: true }; });
let pend = null; // הפעולה שהמשחק מחכה לה (גם לבדיקות)

// ---------- רמז: כשהשחקן לא יודע מה לעשות, שורה קצרה בתחתית המסך אומרת בדיוק מה ----------
// לחכות שהשחקן יסתכל על משהו (עם חץ שמראה לאן). בלי גירוסקופ המצלמה פונה לבד
async function lookFor(obj, pitch = -0.1) {
  const at = obj.getWorldPosition(new THREE.Vector3()); if (!look.gyro) { aim(at, pitch); return; }
  await new Promise(res => { const t0 = performance.now(), off = onTapOn(obj, () => { }, 0.01), me = pend = { tap: () => fin() }; taps[taps.length - 1].touchOnly = true; const fin = () => { clearInterval(iv); off(); if (pend === me) pend = null; res(); };
    const iv = setInterval(() => { const v = at.clone().project(camera); if ((v.z < 1 && Math.abs(v.x) < 0.75 && Math.abs(v.y) < 0.75) || performance.now() - t0 > 9000) fin(); }, 80); });
}
// בחלום (ההדרכה) מראים הכול. אחר כך העיגול מופיע כשהיד או המבט מתקרבים, או כשהשחקן תקוע
const HELP_MS = 9000, tutor = () => document.body.classList.contains('dream') || TOUCH;
const stuck = () => pend && performance.now() - pendT > HELP_MS / (window.__fast || 1);
const shown = t => { if (t.when && !t.when()) return false; if (tutor() || stuck() || t === hov.t || t._k) return true; const s = screenOf(t); return !!s && (Math.hypot(s.x * camera.aspect, s.y) < 0.4 || (hands?.present && Math.hypot((s.x - hx) * camera.aspect, s.y - hy) < 0.45)); };
let hintProg = null, pendSeen = null, pendT = 0;
const HINT_MS = 2600;
function hintText() { // [סימן, מילים]
  if (pend.phone || phoneTap) return ['👉', 'להצביע על הכפתור שבטלפון'];
  const live = targets(); if (live.length && !live.some(inView)) return ['↔️', 'להסתובב לכיוון החץ'];
  if (pend.hint) return pend.hint;
  return hands || !TOUCH ? ['👉', pend.ids?.length > 1 ? 'להצביע על עיגול ולחכות שיתמלא' : 'להצביע על העיגול ולחכות שיתמלא'] : ['👆', pend.ids?.length > 1 ? 'לגעת במה שבוחרים' : 'לגעת בטבעת'];
}
const showHint = ([i, t]) => { if ($('hint-t').textContent !== t) { $('hint-t').textContent = t; $('hint-i').textContent = i; } };
let toastT = null, toastEnd = 0; const toast = (i, t, now = false) => { toastT = [i, t, now]; toastEnd = performance.now() + 3500; };
function updateHint(now) {
  if (pend !== pendSeen) { pendSeen = pend; pendT = now; }
  const tst = now < toastEnd && (!pend || toastT[2]), show = tst || (started && pend && (now - pendT > (pend.phone ? 4500 : pend.soon ? 3500 : tutor() ? HINT_MS : HELP_MS) / (window.__fast || 1) || hintProg !== null)), el = $('hint');
  const tx = show && (tst ? toastT : hintText()), vis = show && tx[1] && !(contact?.free && contact.on) && (hintProg !== null || !bubbles.some(b => !b.userData.small && !b.userData.out)); // דבר אחד בכל רגע: לא רמז מעל דיבור
  if (vis) showHint(tx);
  $('hint-bar').style.transform = `scaleX(${hintProg ?? 0})`; $('hint-bar').style.opacity = hintProg === null ? 0 : 1;
  el.classList.toggle('on', !!vis); $('hud').classList.toggle('on', started && !!$('hud-goal').textContent && (now < hudEnd || !!stuck()) && !$('fade').classList.contains('on'));
}

// ---------- היד בתוך העולם ----------
// העיקרון: המשחק לא מחכה לזיהוי מושלם של מחווה. היד רק צריכה להגיע לאזור, והיא "נדבקת" לחפץ הקרוב.
// הטבעת מתחילה להתמלא מיד (תגובה מיידית), וסגירת היד רק מקצרת את הדרך. שום דבר לא נכשל ושום דבר לא נמדד בזמן.
const hov = { t: null, k: 0, x: 0, y: 0, cool: 0 };
const ok = () => { sfx.ok(); navigator.vibrate?.(28); };
const _p = new THREE.Vector3();
function screenOf(t) { t.obj.getWorldPosition(_p); if (t.off) _p.add(t.off); const d = _p.distanceTo(camPos); _p.project(camera); return _p.z < 1 ? { x: _p.x, y: _p.y, r: t.radius / (d * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) } : null; }
const spotR = t => (t.small ? 30 : 46) / (innerHeight / 2); // רדיוס העיגול שרואים, ביחידות מסך
// החפץ הקרוב ביותר על המסך, בסובלנות גדולה. x,y ב־-1..1
function snap(x, y, tol = 0.34, hand = false) {
  let best = null, bd = 1e9;
  for (const t of [...taps, ...ambient]) {
    if ((t.when && !t.when()) || (t.touchOnly && hand) || (hand && ambient.includes(t) && !hands?.point)) continue; const s = screenOf(t); if (!s || Math.abs(s.x) > 1.15 || Math.abs(s.y) > 1.15) continue;
    const d = Math.hypot((s.x - x) * camera.aspect, s.y - y) + (ambient.includes(t) ? 0.12 : 0), lim = hand ? spotR(t) * (t === hov.t ? 1.5 : 1.1) : Math.min(0.75, Math.max(tol, s.r + 0.12)); // ביד: רק כשקצה האצבע בתוך העיגול. אחרי שנכנסים, רעד קטן לא מוציא
    if (d < lim && d - (t === hov.t ? 0.04 : 0) < bd) { bd = d; best = t; t._s = { x: s.x, y: s.y }; }
  }
  return best;
}
// מגע נמשך: היד (או אצבע לחוצה) על משהו, וכל עוד היא שם המשהו קורה. { obj, tick(dt, moved, x) }
let contact = null;
const hold = (obj, tick, hint, r = 0.55, idle = null) => new Promise(res => {
  let fin = false; const done = () => { if (fin) return; fin = true; contact = null; hintProg = null; pend = null; ok(); res(); };
  contact = { obj, r, on: false, tick: (dt, mv, x) => { const p = tick(dt * (window.__fast || 1), mv, x); hintProg = Math.min(1, p); if (p >= 1) done(); }, idle };
  hintProg = 0; pend = { tap: () => { tick(99, 99, 0); done(); }, hint };
});
let hx = 0, hy = 0;
// לתפוס ולמשוך: היד מגיעה לדבר, הוא נצמד אליה, והתנועה שלה מזיזה אותו. dir = הכיוון (בלי: לכל כיוון). live(k) מזיז את הדבר עצמו
// קשקוש: scrub, המרחק שהיד עוברת הלוך ושוב. dwell = מספיק להישאר עם היד (לקחת, לתת)
const gesture = (obj, { r = 0.26, dir = null, need = 0.4, live = null, hint = null, scrub = false, dwell = 0, ready = null, snd = null } = {}) => new Promise(res => {
  let fin = false, at = null, k = 0, lost = 0, lx = 0, ly = 0, sn = 0;
  const done = () => { if (fin) return; fin = true; contact = null; hintProg = null; pend = null; live?.(1); ok(); hov.cool = performance.now() + 600; res(); };
  const me = contact = { obj, r, on: false, free: true, scrub, dir, dwell, step(dt, here, s) {
    const A = camera.aspect, near = here && s && (!ready || ready()) ? Math.hypot((s.x - hx) * A, s.y - hy) : 9;
    if (!at) { if (k && !scrub) { k = Math.max(0, k - dt * 1.5); live?.(k); } if (near < r) { at = [hx, hy]; lx = hx; ly = hy; lost = 0; me.on = true; sfx.tap(); navigator.vibrate?.(18); } else return false; }
    if (!here || (scrub && near > r * 2.2) || (dwell && near > r * 1.8)) { lost += dt; if (lost > 0.5) { at = null; me.on = false; if (dwell) k *= 0.5; hintProg = null; return false; } return true; } lost = 0;
    const mv = Math.hypot((hx - lx) * A, hy - ly); lx = hx; ly = hy; sn += mv; if (snd && sn > 0.22) { sn = 0; snd(); navigator.vibrate?.(8); }
    if (scrub) k += Math.min(mv, 0.3) / need; else if (dwell) k = hands.pinch || hands.fist ? k + dt * 3 / dwell : k + dt / dwell; else { const x = (hx - at[0]) * A, y = hy - at[1], g = dir ? x * dir[0] + y * dir[1] : Math.hypot(x, y); if (dir && g < 0) at = [hx, hy]; k += (THREE.MathUtils.clamp(g / need, 0, 1) - k) * Math.min(1, dt * 14); if (g / need >= 1) k = 1; }
    hintProg = Math.min(1, k); live?.(Math.min(1, k)); if (k >= 1) done(); return true;
  } };
  pend = { tap: done, hint, soon: !!hint };
});
const take = (obj, o = {}) => gesture(obj, { r: 0.22, dwell: 0.9, hint: ['✋', 'להושיט יד ולקחת'], ...o });
const phoneT = {}; // יעד לכל כפתור בטלפון
const phoneSpots = () => phone.spots().map(o => { const q = phoneT[o.btn] ??= { btn: o.btn, radius: 0.1, small: true, cb: () => { const f = phoneTap; if (f) f(o.btn); } }; q.obj = o; q.dwell = DWELL; q.small = o.btn !== 'answer'; return q; });
function updateTouch(dt) {
  const el = $('aim'), now = performance.now(), here = hands?.present;
  if (here) { hx = hands.px; hy = hands.py; if (!look.gyro && !moving && Math.abs(hx) > 0.8) look.yaw -= Math.sign(hx) * dt * 0.9; } // מחשב בלי חיישן סיבוב: יד בקצה המסך מסובבת
  if (contact?.free) { // מחווה: תופסים, מושכים, מקשקשים. עד שתופסים, הכול ממשיך כרגיל
    if (contact.step(dt * (window.__fast || 1), here, screenOf({ obj: contact.obj, radius: contact.r }))) { hov.t = null; hov.k = 0; el.classList.remove('on'); return; }
  } else if (contact) { // מיני־משחק
    contact.idle?.(dt * (window.__fast || 1), contact.on);
    let on = false, mv = 0, x = 0; const s = screenOf({ obj: contact.obj, radius: contact.r });
    if (here && s) { on = Math.hypot((s.x - hx) * camera.aspect, s.y - hy) < Math.max(spotR(contact) * (contact.on ? 1.6 : 1.15), Math.min(s.r, 0.55)); mv = on ? Math.hypot(hx - (contact.lx ?? hx), hy - (contact.ly ?? hy)) : 0; x = hx; contact.lx = hx; contact.ly = hy; }
    if (!on && look.drag) { on = true; mv = Math.max(0, look.moved - (contact.lm ?? look.moved)) / innerWidth * 2; x = look.x / innerWidth * 2 - 1; contact.lm = look.moved; } else if (!look.drag) contact.lm = undefined;
    if (on && !contact.on) { sfx.tap(); navigator.vibrate?.(15); } contact.on = on; if (on) contact.tick(dt, mv, x);
    hov.t = null; hov.k = 0; el.classList.remove('on'); return;
  }
  let t = null;
  if (here && started && now > hov.cool && !moving) {
    if (phoneTap && phone.target > 0.5) { // הכפתור הקרוב לגובה של האצבע, גם אם היא קצת מחוץ לטלפון
      let bd = 9; for (const q of phoneSpots()) { const s = screenOf(q); if (!s) continue; const wide = phone.mode === 'choice', hh = q.obj.half / 360 * phone.screenH(camera), d = wide ? Math.abs(s.y - hy) / hh : Math.hypot((s.x - hx) * camera.aspect, s.y - hy) / Math.max(spotR(q), Math.min(hh, 0.2)); if (wide && Math.abs(hx * camera.aspect) > 0.52) continue; if (d < (hov.t === q ? 1.3 : 1) && d < bd) { bd = d; t = q; t._s = s; } }
    }
    else t = snap(hx, hy, 0.34, true);
  }
  if (!t && here && started && now > hov.cool) { let bd = 9; for (const q of extras()) { const s = screenOf(q); if (!s) continue; const d = Math.hypot((s.x - hx) * camera.aspect, s.y - hy); if (d < spotR(q) * (hov.t === q ? 1.6 : 1.3) && d < bd) { bd = d; t = q; t._s = s; } } }
  if (!t && here && started && now > hov.cool && !moving && !phoneTap && hands.point && !nearDial(hx, hy)) { // מצביעים על הרצפה = הולכים לשם
    const g = floorAt(hx, hy - 0.22); if (g) { if (hov.t !== floorT || g.distanceTo(floorMark.position) > 0.7) { floorMark.position.copy(g); floorT._k = 0; hov.k = 0; } t = floorT; t._s = screenOf(floorT) || { x: hx, y: hy }; }
  }
  if (!t && here && started && now > hov.cool && waitTap && hands.point) for (const b of bubbles) if (!b.userData.small && !b.userData.out) { const q = b.getWorldPosition(_p).project(camera); if (q.z < 1 && Math.abs(q.x - hx) * camera.aspect < 0.42 && Math.abs(q.y - hy) < 0.15) { t = talkT; t._s = { x: q.x, y: q.y }; } } // להצביע על הבועה = להמשיך הלאה
  floorMark.userData.on = t === floorT || auto ? 1 : 0;
  for (const q of [...taps, ...Object.values(phoneT)]) if (q !== t && q._k) q._k = Math.max(0, q._k - dt * 0.35); // יציאה קצרה מהעיגול לא מאפסת
  if (t !== hov.t) { if (hov.t) hov.t._k = hov.k; hov.t = t; hov.k = t?._k || 0; if (t) { sfx.hover(); navigator.vibrate?.(10); } }
  if (t) { hov.k += dt * (window.__fast || 1) / (t.dwell ?? 0.5); el.style.left = (t._s.x + 1) / 2 * innerWidth + 'px'; el.style.top = (1 - t._s.y) / 2 * innerHeight + 'px'; el.style.setProperty('--k', Math.min(1, hov.k)); }
  el.classList.toggle('on', !!t && !taps.includes(t) && !t.btn && !t.note); // לכל השאר יש עיגול קבוע בעולם
  if (t && hov.k >= 1) fire();
}
function fire() { const t = hov.t; if (!t) return; t._k = 0; hov.t = null; hov.k = 0; hov.cool = performance.now() + 700; ok(); t.cb(); }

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
      const lb = o.bare ? null : bubble(o.t, { max: 18 }); if (lb) { lb.userData.owner = o.obj; lb.userData.h = o.h ?? 1.2; lb.userData.small = true; lb.userData.choice = o; scene.add(lb); addBubble(lb); }
      const off = onTapOn(o.obj, () => done(o.id), o.radius ?? 0.7); if (o.on) taps[taps.length - 1].small = true; else if (o.bare) Object.assign(taps[taps.length - 1], { small: true, off: new THREE.Vector3(0, 0, o.id === 'film' || o.id === 'pesach' ? 0.3 : -0.3) }); if (o.obj.userData?.body && o.obj !== momWindow) taps[taps.length - 1].off = new THREE.Vector3(0, 1.15, 0);
      const near = o.walk && setInterval(() => { if (Math.hypot(rig.position.x - o.walk.x, rig.position.z - o.walk.z) < 1.7) done(o.id); }, 150);
      live.push(() => { unmark(m); if (lb) dropBubble(lb); off(); clearInterval(near); });
    }
    pend = { choose: done, ids: opts.map(o => o.id), phone: onPhone };
  });
}

const choice = async (...a) => remember(await choose(...a));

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
let live = false, last30 = 0, timeKey = 'dusk', lampK = 1; const sunDir = new THREE.Vector3(-10, 4, -2).normalize().multiplyScalar(25);
function setTime(k) {
  const T = TIMES[k]; timeKey = k; scene.background.set(T.bg); scene.fog.color.set(T.fog);
  W.hemi.color.set(T.hs); W.hemi.groundColor.set(T.hg); W.hemi.intensity = T.hi; W.sun.color.set(T.sc); W.sun.intensity = T.si; sunDir.set(...T.sp).normalize().multiplyScalar(25);
  W.sky.material.color.set(T.sky); W.sky.rotation.y = T.rot; W.sunS.visible = W.sunD.visible = W.shimmer.visible = !!T.sun;
  W.clouds.forEach(c => { c.material.color.set(T.sky); c.position.x = Math.abs(c.position.x) * (T.rot ? -1 : 1); });
  lampK = T.lamp; W.winLight.intensity = T.win; W.winGlow.visible = T.win > 0.3;
  dust.visible = k === 'dusk' || k === 'dawn' || k === 'noon';
  stars.visible = k === 'night' || k === 'dark' || k === 'evening'; stars.children[0].material.opacity = k === 'evening' ? 0.35 : 0.85;
}
function setPlace(k) { place = k; still = k === 'living'; hard = false; eyeY = 1.74; W.yard.visible = k === 'yard'; shop.g.visible = k === 'shop'; living.g.visible = k === 'living'; beach.g.visible = k === 'beach'; cem.g.visible = k === 'cem'; setSea(k === 'beach' ? 1.6 : (k === 'shop' || k === 'living') ? 0.2 : k === 'cem' ? 0.15 : 1); }

// ---------- הדמויות ----------
const cast = {};
function person(k, pos) { if (!cast[k]) { cast[k] = makePerson(k); scene.add(cast[k]); } const p = cast[k]; p.visible = true; p.userData.key = k; if (pos) p.position.copy(pos); Object.assign(p.userData, { walk: 0, talk: 0, wave: 0, work: 0, reach: 0, sit: 0 }); return p; }
function clearCast() { for (const k in cast) cast[k].visible = false; for (const b of [...bubbles]) dropBubble(b); markers.forEach(unmark); taps = []; }

// ---------- מצב הסיפור ----------
const S = { notes: [], plank: null, memories: [], heardPesach: null, ink: null, met: [], mom: null, yosef: null, nadav: null, dana: null, alone: false, pencil: null, boat: null, line: null };
const has = k => S.met.includes(k);
const AT = () => ['19:00', '21:30'][S.met.length - 1];
const NAMES = { mom: 'אמא', yosef: 'יוסף', nadav: 'נדב', dana: 'דנה' };
const PLACE = { mom: 'המדרגות בחצר, עם אמא', yosef: 'הנגרייה של יוסף', nadav: 'המסעדה של נדב, על החוף', dana: 'החוף, שיחה עם דנה' };
const FACT = { mom: () => 'אמא לא יודעת לשחות. אבא חיכה לה.', yosef: () => 'יוסף: הסירה גמורה כבר 8 שנים.', nadav: () => 'נדב: אבא שאל על מחיר, בשבילי.' + (S.nadav === 'sold' ? ' לחצנו יד.' : ' ביקשתי זמן.'), dana: () => 'דנה: אבא חיכה שאבוא לדחוף.' };
let started = false;

// ---------- המשחק: משימה, חיפוש, התקדמות ----------
// אבא השאיר 8 משפטים בעיפרון, חבויים במקומות. כל אחד שנמצא נשמע בקולו ומוסיף צלע לסירה שבפינה. 5 פותחים שורה סודית
const DAD_LINE = 'ידיים טובות, לב פתוח, ומנורה דלוקה עד שכולם חוזרים.', DAD_NEED = 5;
const last = () => S.met[S.met.length - 1];
const NOTES = [
  { id: 'door', where: 'בבית', t: 'אורי, בן 12. עד הכתף שלי.', p: [-2.84, 1.45, -0.12], when: () => place === 'living' && living.coatOn },
  { id: 'blue', where: 'בארגז הנעול', t: 'צבעתי כחול. אורי בחר.', p: [-4.12, 0.72, -6.62], when: () => place === 'yard' && chest.open && chest.g.visible },
  { id: 'lamp', where: 'ליד המנורה', t: 'המנורה נשארת דלוקה עד שאורי חוזר.', p: [1.86, 1.5, -4.9], when: () => place === 'yard' && boat.visible && timeKey !== 'dark' && !truck.g.visible },
  { id: 'quiet', where: 'אצל אמא', t: 'לא להעיר אותה. עובדים בשקט.', p: [1.6, 0.8, -0.62], when: () => place === 'yard' && last() === 'mom' && !S.alone },
  { id: 'beer', where: 'בנגרייה', t: 'חייב ליוסף בירה.', p: [1.45, 1.2, -2.84], when: () => place === 'shop' },
  { id: 'money', where: 'במסעדה', t: 'אם אורי צריך כסף, למכור.', p: [10.42, 1.5, 0.7], when: () => place === 'beach' && last() === 'nadav' && !S.alone },
  { id: 'shore', where: 'על החוף', t: 'מכאן דוחפים. אני מאחור, אורי מקדימה.', p: [4.9, 0.62, -0.1], when: () => place === 'beach' && last() === 'dana' && !S.alone },
  { id: 'hands', where: 'בתוך הסירה, בלילה', t: 'לאורי יש ידיים טובות. לא אמרתי לו.', p: [-0.62, 0.86, -4.86], when: () => timeKey === 'dark' && pencilBoard.visible },
];
const noteTex = t => canvasTex(512, 176, x => { x.fillStyle = '#c99b6a'; x.beginPath(); x.roundRect(4, 4, 504, 168, 14); x.fill(); x.strokeStyle = 'rgba(90,55,30,.5)'; x.lineWidth = 3; for (let i = 0; i < 6; i++) { x.beginPath(); x.moveTo(8, 20 + i * 27); x.bezierCurveTo(170, 8 + i * 29, 340, 34 + i * 25, 504, 18 + i * 27); x.globalAlpha = 0.35; x.stroke(); } x.globalAlpha = 1; x.fillStyle = '#2e2924'; x.font = "700 62px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; const w = t.split(' '), k = Math.ceil(w.length / 2); if (x.measureText(t).width < 470) x.fillText(t, 256, 108); else { x.fillText(w.slice(0, k).join(' '), 256, 78); x.fillText(w.slice(k).join(' '), 256, 142); } });
function setupNotes() { for (const n of NOTES) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex(n.t), transparent: true })); s.scale.set(0.34, 0.117, 1); s.position.set(...n.p); s.visible = false; scene.add(s); const g = glow('rgba(255,214,130,', 0.5); g.visible = false; g.position.copy(s.position); scene.add(g); Object.assign(n, { s, g, tg: { obj: s, radius: 0.2, dwell: Math.min(1.5, DWELL), small: true, note: n, cb: () => foundNote(n) } }); } }
const noteOpen = n => !S.notes.includes(n.id) && n.s && n.when() && pend && !pend.phone && !contact && !phoneTap && !moving;
async function foundNote(n) {
  S.notes.push(n.id); sfx.paper(); setTimeout(sfx.ok, 180); n.g.visible = false; drawHud(true);
  const b = bubble(n.t, {}); b.userData.owner = n.s; b.userData.h = 0.1; scene.add(b); addBubble(b); hov.cool = performance.now() + 3200;
  const d = await speak('avner', n.t, { obj: n.s }), c = S.notes.length;
  setTimeout(() => { dropBubble(b); if (c === DAD_NEED) toast('✨', 'נפתחה שורה סודית למצבה');  }, Math.max(d + 400, 2600) / (window.__fast || 1));
}
let noteT = 0;
// ---------- הארגז הנעול. נפתח רק למי שסופר מה יש בחצר: מדרגות, חולצות, עציצים ----------
const chest = buildChest(); chest.g.position.set(-4.4, 0, -6.9); chest.g.rotation.y = 0.75; W.yard.add(chest.g); shadowAll(chest.g);
const DIALS = chest.dials.map((d, i) => ({ obj: d.f, radius: 0.12, dwell: 0.55, small: true, note: true, ring: true, cb: () => turnDial(i) }));
let chestT = 0, chestSaid = false;
const chestNear = () => place === 'yard' && chest.g.visible && !chest.open && started && !moving && (!contact || contact.free) && !phoneTap && !document.body.classList.contains('memory') && timeKey !== 'dark' && Math.hypot(rig.position.x - chest.g.position.x, rig.position.z - chest.g.position.z) < 2.7;
const nearDial = (x, y) => (chestNear() && (hands?.fingers || 0) > 1) || extras().some(d => { const q = screenOf(d); return q && Math.hypot((q.x - x) * camera.aspect, q.y - y) < (DIALS.includes(d) ? 0.45 : 0.3); }); // ליד הארגז היד לא מזמינה הליכה
async function turnDial(i) {
  auto = null; knock(); navigator.vibrate?.(18); chestT = 0; hov.cool = performance.now() + 350; if (!chest.turn(i)) return;
  await openChest();
}
async function openChest() {
  chest.open = true; sfx.ok(); noise(0.7, 420, 0.08, 1.2); navigator.vibrate?.([40, 50, 120]); hov.cool = performance.now() + 1500; await tween(1500, e => chest.swing(e)); toast('🔓', 'הארגז של אבא נפתח');
}
// מספר באצבעות: מסתכלים על הארגז, מראים מספר, מחזיקים רגע, והוא ננעל בגלגל שמואר. אחרי השלישי הארגז נבדק
const slot = { i: 0, n: 0, k: 0, cool: 0, tries: 0, rest: null };
function chestHand(dt) {
  const now = performance.now(), s = screenOf({ obj: DIALS[1].obj, radius: 0.3 }), here = hands?.present && s && Math.abs(s.x) < 0.75 && Math.abs(s.y) < 0.85, n = here ? hands.fingers || 0 : 0;
  chest.focus(slot.i, here ? n : 0, slot.k, now / 1000); if (now < slot.cool) { slot.k = 0; return; }
  if (slot.rest !== null) { if (n !== slot.rest) slot.rest = null; else if (now < slot.cool + 1100) { slot.k = 0; return; } else slot.rest = null; } // אותה יד לא נספרת פעמיים ברצף
  if (!n) { slot.k = Math.max(0, slot.k - dt * 2); slot.n = 0; return; } if (n !== slot.n) { slot.n = n; slot.k = 0; } slot.k += dt / 0.9; if (slot.k < 1) return;
  slot.k = 0; slot.rest = n; slot.cool = now + 500; chest.set(slot.i, n); knock(); navigator.vibrate?.(25); chestT = 0; slot.i++; while (slot.i < 3 && chest.kept[slot.i]) slot.i++;
  if (slot.i < 3) return; if (chest.right()) { openChest(); return; }
  slot.tries++; slot.cool = now + 1400; const g = chest.g, r0 = g.rotation.y; setTimeout(() => { noise(0.18, 180, 0.14, 1); navigator.vibrate?.([30, 40, 30, 40, 30]); tween(700, (e, k) => { g.rotation.y = r0 + Math.sin(k * 26) * 0.03 * (1 - k); }).then(() => { g.rotation.y = r0; chest.clear(slot.tries >= 2); slot.i = Math.max(0, chest.kept.indexOf(false)); }); }, 350);
}
function updateChest(dt) { if (chestNear() && !TOUCH && hands) { chestHand(dt); if (!slot.told && chestT > 7 && !slot.i && !slot.k) { slot.told = true; toast('🖐️', 'להראות לארגז מספר, עם האצבעות', true); } }
  if (!chestNear()) return; chestT += dt; if (!stuck()) pendT = performance.now(); // מי שעסוק בארגז לא תקוע
  if (!chestSaid && chestT > 25 && !waitTap) { chestSaid = true; think('אבא תמיד אמר לספור לפני שחותכים.'); } }
const extras = () => [...NOTES.filter(noteOpen).map(n => n.tg), ...(chestNear() && TOUCH ? DIALS : [])];
function updateNotes(dt, t) {
  let any = null; for (const n of NOTES) { if (!n.s) return; const inPlace = n.when(), open = noteOpen(n); n.s.visible = inPlace; n.g.visible = inPlace && !S.notes.includes(n.id); if (n.g.visible) n.g.material.opacity = 0.18 + 0.4 * Math.pow(Math.max(0, Math.sin(t * 1.6 + n.p[0])), 4); if (open) any = n; }
  if (any && (noteT += dt) > 5) { noteT = 0; pencilSound(any.s); } // רמז בצליל: עיפרון על עץ, מהכיוון שבו המשפט מתחבא
}
function pencilSound(obj) { if (!ac) return; const v = obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse), p = ac.createStereoPanner(); p.pan.value = THREE.MathUtils.clamp(v.x / Math.max(0.5, v.length()), -1, 1); p.connect(master); for (let i = 0; i < 4; i++) { const n = Math.floor(ac.sampleRate * 0.11), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let j = 0; j < n; j++) d[j] = (Math.random() * 2 - 1) * Math.sin(j / n * Math.PI); const s = ac.createBufferSource(); s.buffer = b; const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2100 + (i % 2) * 500; f.Q.value = 1.4; const g = ac.createGain(); g.gain.value = 0.07; s.connect(f).connect(g).connect(p); s.start(ac.currentTime + i * 0.15); } }
// הסירה בפינה: צלע לכל משפט שנמצא. לידה: מה עושים עכשיו
let hudEnd = 0; // מופיע כשמשהו משתנה או כשנתקעים, ונעלם
function drawHud(pop) { const n = S.notes.length; let r = ''; for (let i = 0; i < 8; i++) { const x = 20 + i * 11.5, h = 20 - Math.abs(i - 3.5) * 2.2; r += `<path d="M${x} 13 q-3 ${h / 2} 0 ${h}" class="${i < n ? 'on' : ''}"/>`; } $('hud-boat').innerHTML = `<svg viewBox="0 0 120 44"><path class="hull" d="M6 11 Q14 38 40 38 H84 Q106 38 115 9 Q60 17 6 11Z"/>${r}</svg><b>${n}/8</b>`; hudEnd = performance.now() + (pop ? 4500 : 5500); if (pop) { $('hud-boat').classList.remove('pop'); void $('hud-boat').offsetWidth; $('hud-boat').classList.add('pop'); } }
function setGoal(t) { $('hud-goal').textContent = t; if (t) drawHud(); }
async function mission(title, text) { const el = $('mission'); $('mission-t').textContent = title; $('mission-x').textContent = text; el.classList.add('on'); sfx.ok(); await tapOrTime(readMs(text)); el.classList.remove('on'); await sleep(500); }
const REMEMBER = { sail: 'אמא תזכור שהזמנת אותה לעלות', stay: 'אמא תזכור שנשארת איתה', sand: 'יוסף יזכור שנתת לקרש שעה', pocket: 'הבלוק של אבא איתך עכשיו', sold: 'נדב סומך על לחיצת היד', wait: 'נדב יחכה עד הבוקר', defend: 'דנה תזכור שהתגוננת', listen: 'דנה תזכור שהקשבת' };
const remember = k => { if (REMEMBER[k]) setTimeout(() => toast('🧭', REMEMBER[k]), 600); return k; };
const lineOf = () => S.line === 'dad' ? DAD_LINE : epitaph(S, S.line);

// הטלפון: פתק נכתב אות אחר אות
async function typeNote(text, o = {}) { const n = { text: '', draft: true, ...o }; phone.notes.push(n); for (let i = 1; i <= text.length; i++) { n.text = text.slice(0, i); if (i % 2 === 0 || i === text.length) phone.draw(); await sleep(38); } return n; }
function addNote(time, text) { phone.time = time; phone.notes.push({ text: time + '  ' + text }); phone.draw(); }

// =====================================================================
//                                התסריט
// =====================================================================
// הברזנט: תופסים את הקצה ומושכים. הבד זז עם היד
const tarpAt = k => { tarp.position.set(0, 0.45 * Math.sin(Math.min(k, 1) * Math.PI), -1.6 * k * k); tarp.rotation.x = -0.9 * k; tarp.material.opacity = Math.max(0, 1 - Math.max(0, k - 0.6) * 1.5); };
async function pullOff() { const e = new THREE.Object3D(); e.position.set(0.4, 0.85, 0.72); boat.add(e); await gesture(e, { r: 0.3, need: 0.5, hint: ['✊', 'לתפוס את הברזנט ולמשוך'], snd: () => sfx.rustle(), live: k => tarpAt(k * 0.55) }); boat.remove(e); sfx.rustle(); pullTarp = 0.55; }
async function opening() {
  setTime('dusk'); setPlace('yard'); still = true; rig.position.set(0.05, 2.15, 0.6); aim(new THREE.Vector3(-20, 1.6, -9));
  await unfade(); await sleep(700);
  await move(new THREE.Vector3(-0.3, 1.75, 0.3), 1300); await move(SIT, 1100, false); sfx.rustle(); // יוצא מהבית ומתיישב על המדרגות
  await sleep(2600); // רגע להסתכל סביב. ים, שקיעה, חתול
  // הטלפון רוטט בכיס, ואז עולה מהיד
  vibrate(true); await sleep(1500);
  phone.mode = 'call'; phone.who = 'מאיר'; phone.sub = 'חרט מצבות · שיחה נכנסת'; phone.time = '18:30'; phone.draw(); phone.raise();
  await answerCall();
  vibrate(false); phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
  await voice('מאיר', 'גילוי המצבה בעוד כשבוע, ואני חורט מחר.');
  await voice('מאיר', 'אמא שלך אמרה שאת השורה אתה מביא. עד מחר ב־8:00 בבוקר, בסדר?');
  await me('בסדר.');
  phone.mode = 'notes'; addNote('18:30', 'מאיר: שורה למצבה של אבא, עד 8:00.');
  await think('שורה אחת. אני כותב סלוגנים למחייתי. כמה קשה זה יכול להיות?');
  for (const d of ['אב ובעל אהוב.', 'איש משפחה.']) {
    const n = await typeNote(d, { deletable: true });
    await sleep(500); await gesture(phone.at('draft'), { r: 0.34, need: 2.4, scrub: true, ready: () => phone.up > 0.9, snd: () => sfx.paper(), hint: ['✍️', 'לקשקש על המשפט עם האצבע'], live: k => { n.scrib = k; phone.draw(); } }); n.struck = true; n.deletable = false; phone.draw(); await sleep(400);
  }
  await think('כל משפט מתאים לאלף אנשים. אף אחד מהם לא בנה סירה 19 שנה.');
  phone.lower(); await sleep(500);
  await mission('המשימה', 'עד 8:00 בבוקר: שורה אחת, שמתאימה רק לאבא.'); setGoal('למצוא מי אבא היה');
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
  if (ROOM) { still = false; await goTo(new THREE.Vector3(0.2, 0, -2.1), { r: 0.9 }); unmark(m); }
  else { await tapOnce(boat.userData.hull, 2.0); unmark(m); await move(STAND); still = false; }
  m = marker(boat.position.clone().add(new THREE.Vector3(0.4, 0, 0.75)), 0.4, 1.05);
  await pullOff(); unmark(m);
  await sleep(1500);
  await think('רק 4 אנשים אולי יודעים למה היא עדיין פה. עד הבוקר אספיק לדבר רק עם 2 מהם.');
}

// ארבעה כיוונים בחצר: יוסף בשער הצפוני, נדב בשער לחוף, אמא בחלון, הטלפון של דנה על המדרגה
let danaPhone;
let traceG = null; let soldSign = null; const traces = () => { soldSign?.removeFromParent(); traceG = yardTraces(W, S, traceG); soldSign = traceG.userData.sign || null; if (soldSign) tarp.attach(soldSign); }; // הבחירות נשארות בחצר
async function pickVisit() {
  traces(); setPlace('yard'); rig.position.copy(STAND);
  const opts = [];
  if (!has('yosef')) { const p = person('yosef', W.spots.yosef); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'yosef', obj: p, walk: new THREE.Vector3(2.9, 0, -8.9), at: W.spots.yosef, r: 0.55, mh: 2.4, h: 2.15, t: 'יוסף?', radius: 0.9 }); }
  if (!has('nadav')) { const p = person('nadav', W.spots.nadav); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'nadav', obj: p, walk: new THREE.Vector3(-6.0, 0, -3.9), at: W.spots.nadav, r: 0.55, mh: 2.5, h: 2.3, t: 'נדב?', radius: 0.9 }); }
  if (!has('mom')) { momWindow.visible = true; opts.push({ id: 'mom', obj: momWindow, at: new THREE.Vector3(2.25, 0, 0.45), r: 0.6, mh: 2.35, h: 0.6, t: 'אמא?', radius: 0.8 }); }
  if (!has('dana')) { danaPhone.visible = true; opts.push({ id: 'dana', obj: danaPhone, at: W.spots.dana.clone().setY(0.63), r: 0.25, mh: 0.4, h: 0.25, t: 'דנה?', radius: 0.4 }); }
  setGoal(S.met.length ? 'לבחור עם מי לדבר. שיחה אחרונה' : 'לבחור עם מי לדבר. נשארו 2 שיחות');
  const k = await choose(opts);
  S.met.push(k); setGoal('למצוא מי אבא היה');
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
    await sleep(700);
    await say(mom, 'אני לא יודעת לשחות.');
    await me('אני יודע. אבל איך זה קשור לסירה?');
    await say(mom, 'כבר בקיץ הראשון אבא אמר לי: ״אנחנו יוצאים שנינו או לא יוצאים בכלל. נחכה שתלמדי לשחות.״');
    await say(mom, '3 פעמים נרשמתי לקורס שחייה, ו־3 פעמים לא הלכתי.');
    await say(mom, 'בשבת בבוקר שמעתי את הפטיש בחצר וידעתי איפה הוא. מבחינתי זה היה בית, אורי.');
    await me('וזה לא?');
    await say(mom, 'בית זה משהו שמישהו מחליט כל שבת לא לצאת ממנו, כי הוא אוהב להיות בו.');
    face(mom, new THREE.Vector3(3, 0, -1)); await sleep(800);
    await say(mom, 'אולי יצרתי לאבא חסך.');
    S.mom = await choice([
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
    S.yosef = await choice([
      { id: 'sand', obj: shop.plank, at: shop.plank.position.clone().setY(0.92), r: 0.35, mh: 0.3, h: 0.12, t: 'ללטש את הקרש עד הסוף, גם אם זה ייקח שעה', radius: 0.45 },
      { id: 'pocket', obj: shop.block, at: shop.block.position.clone().setY(0.93), r: 0.18, mh: 0.25, h: 0.1, t: 'אין זמן. הבלוק לכיס', radius: 0.3 },
    ]);
    if (S.yosef === 'sand') {
      // מיני-משחק: הבלוק צמוד ליד, וכל תנועה מחליקה עוד קצת את הקרש
      const m = marker(shop.plank.position.clone().setY(0.92), 0.4, 0.3), base = new THREE.Color(0x9c7a58), smooth = new THREE.Color(0xe8c99a); let prog = 0, snd = 0;
      shop.block.position.set(-0.1, 1.01, -1.2);
const rough = [-0.42, 0.3, -0.12, 0.44, 0.08].map(x => { const r = new THREE.Mesh(new THREE.CircleGeometry(0.085, 9), new THREE.MeshStandardMaterial({ color: 0x4f3a28, roughness: 1, transparent: true, opacity: 0.85 })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.024, 0.01); shop.plank.add(r); return r; });
      for (const [i, r] of rough.entries()) { let p = 0; await hold(r, (dt, mv, x) => { if (mv > 50) return 1; p += Math.min(mv, 0.25) * 0.55 + Math.min(dt, 0.1) * 0.12; snd += mv; if (snd > 0.3) { snd = 0; sfx.sand(); navigator.vibrate?.(8); } r.material.opacity = 0.85 * (1 - Math.min(1, p)); shop.block.position.x += (THREE.MathUtils.clamp(shop.plank.position.x + r.position.x + Math.sin(p * 40) * 0.05, -0.8, 0.7) - shop.block.position.x) * 0.4; return p; }, ['🤚', 'יש פה עוד משהו מחוספס'], 0.12); shop.plank.remove(r); shop.plank.material.color.lerpColors(base, smooth, (i + 1) / 5); }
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
    setPlace('beach'); still = true; rig.position.copy(beach.table);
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
    S.nadav = await choice([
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
    setPlace('beach'); rig.position.set(9.7, beach.shore.y, 2.2); aim(new THREE.Vector3(-20, 1.4, 0), -0.14);
    await unfade(); await sleep(500);
    await goTo(new THREE.Vector3(6.6, 0, 1.3), { r: 0.6 });
    await think('דנה הייתה איתי 3 ימים בשבעה. אחר כך אמרתי לה שאני מסתדר.');
    phone.mode = 'call'; phone.who = 'דנה'; phone.sub = 'מחייג…'; phone.buttons = []; phone.draw(); phone.raise();
    await sleep(2600);
    phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
    await me('מאיר התקשר. אני צריך שורה למצבה, ואף אחד לא מבין למה הסירה עדיין בחצר.');
    await sleep(1400); // שקט בצד השני
    if (has('mom')) { await me('אמא לא יודעת לשחות.'); await voice('דנה', 'אני יודעת. אמא שלך סיפרה לי בפסח.'); }
    if (has('nadav')) { await me('אבא שאל את נדב כמה שווה הסירה.'); await voice('דנה', 'אז אבא שלך כן חשב על כסף. בשבילך.'); }
    await voice('דנה', 'אתה רציני? אני סיפרתי לך למה הסירה בחצר.');
    await me('מה סיפרת לי?');
    await voice('דנה', 'בפסח. יצאתי לאבא שלך לחצר כשענית למיילים. שאלתי מתי הוא מוריד את הסירה למים.');
    await voice('דנה', 'והוא אמר, כאילו זה הדבר הכי פשוט בעולם: ״כשאורי יבוא לדחוף.״');
    await voice('דנה', 'אמרתי לך את זה באוטו, בדרך חזרה. אתה אמרת ״אהה״.');
    await think('עבדתי אז על סלוגן למזרנים. את מה שהיא אמרה לא זכרתי בכלל.');
    await voice('דנה', 'וככה זה גם איתי. אתה אוהב אותי, אני יודעת. אבל כשאני מדברת, הראש שלך במקום אחר.');
    S.dana = await choice(Object.assign([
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
// טקסטורה שנבנית לפני שהגופנים נטענו: מציירים שוב כשכתב היד מוכן
const inkTex = (w, h, draw) => { const t = canvasTex(w, h, draw); document.fonts.load("700 40px 'Amatic SC'", 'אבג').then(() => { const x = t.image.getContext('2d'); x.clearRect(0, 0, w, h); draw(x, w, h); t.needsUpdate = true; }).catch(() => { }); return t; };
const pencilBoard = (() => { // צד הספסל, מכוסה בעיפרון של אבא. 4 שורות הן דלתות לזיכרונות
  const base = ['3.4.06 צלעות 3 ו־4.', 'דבק לא תפס, לחזור.', '1999. צלע ראשונה. אורי החזיק את הקצה.'];
  const t = inkTex(1024, 640, (x) => {
    x.fillStyle = '#c9a171'; x.fillRect(0, 0, 1024, 640); for (let i = 0; i < 40; i++) { x.strokeStyle = `rgba(120,80,40,${Math.random() * 0.15})`; x.beginPath(); x.moveTo(0, Math.random() * 640); x.bezierCurveTo(300, Math.random() * 640, 700, Math.random() * 640, 1024, Math.random() * 640); x.stroke(); }
    x.fillStyle = 'rgba(55,50,45,0.85)'; x.font = "700 42px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'right';
    base.forEach((l, i) => { x.save(); x.translate(900 - (i % 2) * 30, 52 + i * 50); x.rotate(-0.02 + Math.random() * 0.03); x.fillText(l, 0, 0); x.restore(); });
    x.save(); x.translate(700, 622); x.fillText('לשייף שוב צד שמאל', 0, 0); x.restore();
  });
  const g = new THREE.Group(), m = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.69), new THREE.MeshLambertMaterial({ map: t })); g.add(m);
  const line = (text, y, xo = 0) => { const tt = inkTex(512, 64, (x) => { x.fillStyle = 'rgba(55,50,45,0.95)'; x.font = "700 58px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.fillText(text, 256, 50, 500); }); const p = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.07), new THREE.MeshLambertMaterial({ map: tt, transparent: true, emissive: 0x000000 })); p.position.set(-0.05 + xo, y, 0.002); g.add(p); return p; };
  g.userData.sea = line('לא עבדתי. אורי רצה ים.', 0.06, 0.1); g.userData.film = line('לא עבדתי. אמא רצתה סרט.', -0.03, -0.06);
  g.userData.army = line('אורי התגייס. עבדתי עד 1:00.', -0.12, 0.08); g.userData.pesach = line('פסח. דנה שאלה מתי. אמרתי לה.', -0.21, 0);
  g.position.set(-0.75, 0.72, -4.2); g.rotation.y = Math.PI / 2; g.visible = false; W.yard.add(g); return g;
})();

// ---------- זיכרונות: נכנסים אליהם מהשורות בעיפרון ----------
function memoryLook(on) { document.body.classList.toggle('memory', on); }
async function enterMemory(caption, narr = '') { await fade(caption, narr); clearCast(); torch.intensity = 0; phone.lower(); phone.g.visible = false; pencilBoard.visible = false; memoryLook(true); stars.visible = false; }
const boardX = () => camera.aspect < 0.8 ? 0.95 : 0.3; // במסך צר מתרחקים, כדי שהשורות לא ייחתכו
async function backToBoat() {
  await fade(); clearCast(); memoryLook(false); frame.g.visible = false; boat.visible = true; tarp.visible = false; pesach.g.visible = false;
  setPlace('yard'); still = hard = true; setTime('dark'); rig.position.set(boardX(), 1.0, -4.2); aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  phone.mode = 'light'; phone.draw(); phone.raise(); phone.target = 0.35; torch.intensity = 9; pencilBoard.visible = true;
  await unfade();
}
const MEM = {
  // יום בים, אורי בן 8
  async sea() {
    await enterMemory('לא עבדתי. אורי רצה ים.', 'אורי היה בן 8. שבת בבוקר.');
    setPlace('beach'); setTime('noon'); eyeY = 1.2; rig.position.set(9.2, 1.0, 1.5); aim(new THREE.Vector3(-20, 1.0, -4), 0.02);
    const d = person('avner', new THREE.Vector3(6.9, 0, 0.7)); face(d, new THREE.Vector3(-20, 0, 0.3));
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
    setPlace('yard'); setTime('night'); lampK = 1.6; boat.visible = true; tarp.visible = false; rig.position.set(-2.4, 1.74, -1.4); aim(boat.position.clone().setY(0.8), -0.15);
    const d = person('avner', new THREE.Vector3(0.9, 0, -3.3)); face(d, boat.position); d.userData.work = 1;
    await unfade(); await sleep(1500);
    await think('אני לא באמת פה. זה הלילה שהתגייסתי. אני בבסיס, 200 קילומטר מכאן.');
    await say(d, 'הוא התגייס היום. הבית שקט מדי.');
    await sleep(1000);
    const k = await choose([{ id: 'touch', obj: d, at: d.position.clone(), r: 0.5, mh: 2.3, h: 2.1, t: 'להתקרב אליו', radius: 0.9 }]);
    await move(new THREE.Vector3(-0.4, 1.74, -2.4), 2200);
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
    still = hard = true; rig.position.copy(pesach.seat).add(pesach.g.position); aim(pesach.lap.getWorldPosition(new THREE.Vector3()), -0.5);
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
  traces(); setTime('night'); setPlace('yard'); rig.position.copy(STAND); phone.time = '23:30';
  pullTarp = null; tarp.visible = true; tarp.position.set(0, 0, 0); tarp.rotation.set(0, 0, 0); tarp.material.opacity = 1;
  const note = new THREE.Mesh(new THREE.PlaneGeometry(0.14, 0.18), new THREE.MeshBasicMaterial({ color: 0xf4efe2 })); note.rotation.x = -Math.PI / 2; note.position.set(0.45, 0.645, 0.5); W.yard.add(note);
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 14), new THREE.MeshLambertMaterial({ color: 0xdfe8ee, transparent: true, opacity: 0.8 })); jar.position.set(0.5, 0.7, 0.53); W.yard.add(jar);
  aim(new THREE.Vector3(0.45, 0.8, 0.5), -0.35); await unfade();
  // חשוך. המנורה כבויה. מי שמוצא את החוט שלה, מדליק
  lampK = 0; const cord = buildCord(); cord.g.position.set(1.25, 1.38, -5); W.yard.add(cord.g); setGoal('חשוך מדי');
  await think('אף אחד לא הדליק הערב את המנורה.'); await gesture(cord.knob, { r: 0.24, dir: [0, -1], need: 0.24, live: k => { cord.g.position.y = 1.38 - 0.12 * k; } });
  sfx.tap(); await sleep(60); knock(); tween(200, e => (cord.g.position.y = 1.26 + 0.12 * e)); lampK = 1.35; cord.gl.visible = false; navigator.vibrate?.(35); await sleep(900);
  setGoal('לחפש בסירה מה אבא השאיר'); await think('על המדרגה חיכה פתק מאמא.');
  let m = marker(note.position.clone().setY(0.64), 0.2, 0.3); await take(note); unmark(m);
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
  await pullOff(); unmark(m);
  still = hard = true; await move(new THREE.Vector3(boardX(), 1.0, -4.2), 2600);
  setTime('dark'); S.alone = true; phone.time = '01:00'; phone.battery = 31;
  aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  await think('שכבתי על קרקעית הסירה, כמו שהיה אסור לי כשהייתי ילד.');
  phone.mode = 'light'; phone.draw(); phone.raise(); torch.intensity = 9; pencilBoard.visible = true; sfx.tap();
  phone.g.visible = true; await sleep(800); phone.target = 0.35; // הטלפון יורד קצת, הפנס מאיר קדימה
  await think('בפנס של הטלפון ראיתי את הצד של ספסל הירכתיים. מכוסה במילים בעיפרון.');
  await think('אבא לא כתב מימיו כרטיס ברכה ארוך מ־3 מילים. וכאן היו 19 שנים.');
  await think('״צלע ראשונה. אורי החזיק את הקצה.״ את זה זכרתי.');
  if (hands) toast('🔦', 'היד מכוונת את הפנס');
  await think('הסוללה על 31%. מספיק לעוד 2 זיכרונות.');
  const L = pencilBoard.userData, LBL = { sea: 'יום בים', film: 'ערב סרט', army: 'הלילה שהתגייסתי', pesach: 'פסח שעבר' };
  for (let i = 0; i < 2; i++) {
    const left = ['sea', 'film', 'army', 'pesach'].filter(k => !S.memories.includes(k));
    setTimeout(() => { if (stuck()) L.glow = left; }, HELP_MS + 100); L.glow = null;
    const k = await choose(left.map(id => ({ id, obj: L[id], bare: true, t: LBL[id], radius: 0.09 })));
    L.glow = null; L[k].material.emissive.set(0x3a3020);
    await MEM[k]();
    phone.battery -= 12; await backToBoat();
  }
  // הפנס מהבהב: הסוללה נגמרת
  await think('7%. לפני שכיביתי את הפנס חזרתי אל שורה אחת.');
  L.glow = ['sea', 'film'];
  S.pencil = await choose(['sea', 'film'].map(id => ({ id, obj: L[id], bare: true, t: id === 'sea' ? 'אורי רצה ים' : 'אמא רצתה סרט', radius: 0.09 })));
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
  clearCast(); setTime('dawn'); setPlace('yard'); rig.position.copy(STAND); phone.time = '6:50'; setGoal('להחליט מה יקרה לסירה');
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
    rig.position.set(9.6, 1.74, 2.4); aim(boat.position.clone().setY(0.5), -0.25);
    const d2 = person('driver', new THREE.Vector3(9.2, 0, 0.2)); face(d2, boat.position);
    let m2 = null; if (S.mom) { m2 = person('mom', new THREE.Vector3(8.8, 0, 3.8)); face(m2, boat.position); }
    let dn = null; if (S.dana === 'listen') { dn = person('dana', new THREE.Vector3(8.4, 0, 0.1)); face(dn, boat.position); }
    await unfade();
    await think('600 מטר. המכולת, בית הספר, הרמזור. 7 דקות הליכה, שאבא לא עשה איתה 19 שנה.');
    if (dn) await say(dn, 'תדחוף.'); else await think('אף אחד לא היה צריך להגיד לי.');
    // מיני-משחק: לדחוף לים. כל עוד היד על הסירה היא זזה, ותנועה מוסיפה כוח
    const m = marker(boat.position.clone().add(new THREE.Vector3(1.9, 0, 0)), 0.5, 1.0), x0 = boat.position.x, PUSH = ['🌊', '']; let prog = 0, v = 0, snd = 0, wt = 0, wave = false;
    await hold(boat.userData.hull, (dt, mv) => { if (dt > 50) { boat.position.x = x0 - 4.2; return 1; } v += ((wave ? 0.27 + Math.min(mv, 0.1) : 0.02) - v) * 0.15; prog += v * dt; snd += dt; if (snd > 0.55) { snd = 0; noise(0.4, 400, 0.08, 0.6); navigator.vibrate?.(18); } boat.position.x = x0 - 4.2 * Math.min(1, prog); m.position.x = boat.position.x + 1.9; rig.position.x = boat.position.x + 2.2; if (dn) dn.position.x = boat.position.x + 1.2; return prog; }, PUSH, 1.6, dt => { wt += Math.min(dt, 0.2); const w = wt % 4 > 1.9; if (w !== wave) { wave = w; if (wt > 13) PUSH[1] = 'הים דוחף יחד איתך'; if (w) { noise(1.6, 500, 0.16, 0.5, 'lowpass'); navigator.vibrate?.(40); } } boat.position.y += ((wave ? 0.09 : 0) - boat.position.y) * 0.1; });
    unmark(m); floatBoat = true;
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
  phone.time = '8:00'; setGoal('לבחור את השורה'); await sleep(1500);
  vibrate(true); await sleep(1200);
  phone.mode = 'call'; phone.who = 'מאיר'; phone.sub = 'חרט מצבות · שיחה נכנסת'; phone.draw(); phone.raise();
  await answerCall(); vibrate(false);
  phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
  if (S.boat === 'sea') await think('המכנסיים שלי עוד נטפו.');
  await voice('מאיר', 'נו. מה לכתוב?');
  await think('פתחתי את הפתקים.');
  phone.mode = 'notes'; phone.draw(); await sleep(1500);
  S.line = await choose(Object.assign([{ id: 'heard', t: epitaph(S, 'heard'), sub: 'ממה ששמעתי מהם' }, { id: 'did', t: epitaph(S, 'did'), sub: 'ממה שמצאתי בעצמי' }, ...(S.notes.length >= DAD_NEED ? [{ id: 'dad', t: DAD_LINE, sub: '✨ מהמשפטים של אבא' }] : [])], { ask: 'איזו שורה לחרוט על האבן?' }), true);
  phone.mode = 'talk'; phone.draw();
  await me(lineOf());
  await voice('מאיר', S.line === 'heard' ? 'זה ארוך. אקטין את האותיות.' : 'טוב.');
  await voice('מאיר', 'תשלח לי את זה בכתב היד שלך. אני חורט בדיוק כמו שכתוב, כל קו.');
  await think(mobile ? 'לקחתי דף ועט.' : 'כתבתי את השורה ביד.');
  await handwriting();
  await voice('מאיר', 'קיבלתי.');
  sfx.chisel();
  await sleep(1500); phone.lower();
}

// ---------- הפרידה: אותו חלום, אבל הפעם אורי מבוגר ----------
const ICON = { mom: '👵', yosef: '🪚', nadav: '🍽️', dana: '📱' };
const SUM = { doing: 'כמו אבא: לא משאיר אף אחד מאחור.', caution: 'כמו אבא: דואג לכולם לפני עצמו.', presence: 'כמו אבא: פשוט נשאר.' };
async function farewell() {
  await fade('באותו לילה', 'אורי חלם שוב. הפעם הוא כבר לא היה בן 12.');
  clearCast(); memoryLook(true); setTime('dusk'); setPlace('yard'); chest.g.visible = false; if (traceG) traceG.visible = false; truck.g.visible = false; tarp.visible = false; floatBoat = false; W.yard.attach(boat); boat.visible = true; boat.position.set(0, 0, -4.2); boat.rotation.set(0, 0, 0); phone.lower();
  const d = person('avner', new THREE.Vector3(0.5, 0, -2.3)); rig.position.set(-1.7, 1.66, -1.0); face(d, rig.position); aim(new THREE.Vector3(0.5, 1.5, -2.3), -0.06); still = true;
  await unfade(); await sleep(1200);
  await say(d, 'תראה אותך. עברת לי את הכתף.');
  await me(FAREWELL.ask);
  await say(d, FAREWELL.answer);
  await say(d, FAREWELL.boat[S.boat]);
  await say(d, FAREWELL.trait[trait(S)]);
  await say(d, S.notes.length >= DAD_NEED ? 'ומצאת את מה שכתבתי.' : 'יש עוד כמה מילים על העץ. אין מה למהר.');
  // כף אל כף: אותה בקשה מהפתיחה, והפעם גם אבא מושיט יד
  await say(d, 'תראה לי את הידיים.');
  d.userData.reach = 1; await move(new THREE.Vector3(-0.95, 1.66, -1.45), 1500); if (!look.gyro) aim(new THREE.Vector3(0.3, 1.25, -2.2), -0.3);
  const palm = new THREE.Object3D(); palm.position.set(-0.2, 1.2, 0.5); d.add(palm); const pa = palm.getWorldPosition(new THREE.Vector3()), hm = marker(pa.clone().setY(pa.y - 0.2), 0.16, 0.35);
  await take(palm, { dwell: 1.6, hint: ['🤝', 'להושיט לאבא יד'] }); unmark(hm); d.remove(palm); sfx.ok(); navigator.vibrate?.([40, 60, 120]); d.userData.reach = 0;
  await say(d, 'ידיים טובות.'); await sleep(900);
  await say(d, 'לך. אני אשאיר את המנורה דלוקה.');
  const ex = renderer.toneMappingExposure; await tween(3200, e => { renderer.toneMappingExposure = ex + e * 9; }); await sleep(300); await fade(); renderer.toneMappingExposure = ex; clearCast(); memoryLook(false); still = false;
}

// ---------- שבוע אחר כך ----------
async function cemetery() {
  $('hud').classList.remove('on'); await fade('שבוע אחר כך · בית העלמין', 'כעבור שבוע חשפו את המצבה.');
  clearCast(); setTime('day'); setPlace('cem'); rig.position.copy(cem.spot); floatBoat = false;
  const line = lineOf(); cem.engrave.ribs = S.notes.length; cem.engrave('');
  const around = [['mom', [-1.3, 0, -4.6]], ...(S.dana === 'defend' ? [] : [['dana', [1.4, 0, -4.4]]]), ...(has('yosef') ? [['yosef', [-1.8, 0, -7.6]]] : []), ...(has('nadav') ? [['nadav', [1.9, 0, -7.8]]] : [])];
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
  const MEMO = { sea: 'לפעמים אני עוד שומע אותו: ״כשתהיה גדול מספיק לדחוף אותה.״', film: 'אני חושב על ערב הסרט. הוא לא זז עד הסוף.', army: '״כשהוא יחזור, נוריד אותך. מבטיח.״ חזרתי. הוא חיכה.', pesach: S.heardPesach ? 'בפסח הבא אשב בחצר. בלי מסך.' : 'גם בזיכרון לא שמעתי אותו. אבל אני יודע מה הוא אמר.' };
  P.yosef ??= 'שעה אחת לקרש שלא היה שלי. יוסף שמר אותו לי.';
  // המסע על האבן: חפץ לכל בחירה ולכל זיכרון. מצביעים עליהם בכל סדר, ונזכרים
  await think('השארתי לו כמה דברים מהלילה ההוא.');
  const items = [...S.met.map(k => ({ id: S[k], say: P[k] })), ...S.memories.map(k => ({ id: k, say: MEMO[k] }))].map((o, i) => { const g = TOKEN[o.id](); g.scale.setScalar(1.45); g.position.set(i % 2 ? 0.27 : -0.27, 0.41, i < 2 ? -5.88 : -5.48); g.rotation.y = i % 2 ? -0.25 : 0.25; g.visible = false; cem.g.add(g); return { ...o, obj: g }; });
  for (const o of items) { o.obj.visible = true; const s0 = o.obj.scale.x; tween(500, e => o.obj.scale.setScalar(s0 * (0.4 + 0.6 * e))); sfx.tap(); await sleep(350); }
  if (!look.gyro) aim(new THREE.Vector3(0, 0, -5.6), -0.86);
  const left = new Set(items); while (left.size) { const id = await choose([...left].map(o => ({ id: o.id, obj: o.obj, bare: true, on: true, t: '', radius: 0.1 }))); const o = [...left].find(x => x.id === id); left.delete(o); sfx.ok(); const y0 = o.obj.position.y; tween(700, e => { o.obj.position.y = y0 + Math.sin(e * Math.PI) * 0.12; o.obj.rotation.y += 0.05; }); await think(o.say); }
  // אבן קטנה על המצבה, כמו שנהוג
  await think('ואבן אחת, ממני.');
  { const pt = new THREE.Object3D(); pt.position.set(0, 0.43, -5.68); cem.g.add(pt); const mk = marker(pt.position.clone(), 0.1, 0.12); await take(pt, { hint: ['🪨', 'להניח אבן'] }); unmark(mk); const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.9, flatShading: true })); st.scale.y = 0.6; st.position.copy(pt.position); cem.g.add(st); knock(); navigator.vibrate?.(30); await tween(400, e => { st.position.y = 0.43 + 0.25 * (1 - e) * (1 - e); }); }
  await sleep(800);
  await sleep(1200); await farewell();
  $('outro-title').textContent = line;
  if (S.ink) { const im = $('outro-ink'); im.src = S.ink.toDataURL(); im.hidden = false; }
$('outro-body').textContent = 'השורה הייתה על אבא. הדרך הייתה שלך:';
  $('outro-journey').innerHTML = [...S.met.map(k => [ICON[k], R[k][S[k]]]), ['✏️', R.pencil[S.pencil]], ['⛵', R.boat[S.boat]]].map(([i, t]) => `<li><i>${i}</i>${t}</li>`).join('') + `<li class="sum">${SUM[trait(S)]}</li>`;
  { const miss = NOTES.filter(n => !S.notes.includes(n.id)); $('outro-stats').innerHTML = `<b>✏️ ${S.notes.length} מתוך 8 משפטים של אבא</b><span>📏 הקרש ישר ב־${S.plank ?? 100}%</span>` + (miss.length ? `<span>עוד מחכים: ${miss.map(n => n.where).join(', ')}</span>` : '<span>מצאת את כולם</span>'); }
  $('outro').hidden = false; $('fade').classList.remove('on');
}

// ---------- הידיים במצלמה ----------
let hands = null;
const hand3 = makeHand(), ghost = hand3.g; camera.add(ghost); ghost.userData.k = 0;
const held = new THREE.Group(); held.visible = false; camera.add(held); // מה שאורי מחזיק
const REAL = !/hand=3d/.test(location.search), real = makeRealHand(), pull = [0, 0]; scene.add(real.mesh);
function updateRealHand(dt) {
  const now = performance.now(), on = !!hands?.present; if (!hands) return; hands.tick(now); real.fit(hands.video, camera.aspect);
  const s = hov.t?._s, k = s && hov.t !== floorT ? 0.5 * Math.min(1, 0.3 + hov.k) : 0, kd = Math.min(1, dt * 10); // נמשכת בעדינות אל העיגול
  pull[0] += ((s ? (s.x - hands.px) * k : 0) - pull[0]) * kd; pull[1] += ((s ? (s.y - hands.py) * k : 0) - pull[1]) * kd;
  real.update(hands, camera.aspect, now, dt, pull);
  if (held.visible) { const D = 0.42, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D, a = on && real.map(hands, (hands.L[4].x + hands.L[8].x) / 2, (hands.L[4].y + hands.L[8].y) / 2); if (a) held.position.set((a[0] + pull[0]) * hh * camera.aspect, (a[1] + pull[1]) * hh, -D); else held.position.lerp(_c.set(0.1 * Math.min(1, camera.aspect * 1.5), -0.17, -0.45), kd); }
  if (torch.intensity > 0) { const tx = on ? hands.px * 0.55 * camera.aspect : 0, ty = on ? hands.py * 0.55 : 0.1; torchT.position.x += (tx - torchT.position.x) * kd; torchT.position.y += (ty - torchT.position.y) * kd; }
}
const HAND_TINT = { dusk: [1.04, 0.9, 0.78], evening: [0.66, 0.68, 0.84], night: [0.5, 0.52, 0.66], dark: [0.62, 0.55, 0.46], dawn: [1.02, 0.94, 0.9], noon: [1.05, 0.98, 0.88], day: [1, 1, 1] };
function updateHands(dt) {
  if (REAL && hands) { ghost.visible = false; updateRealHand(dt); return; }
  const u = ghost.userData, on = !!hands?.present; if (hands) hands.tick(performance.now());
  const kd = Math.min(1, dt * 12); u.k += ((on ? 1 : 0) - u.k) * kd; ghost.visible = u.k > 0.05;
  const asp = camera.aspect, D = 0.42, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D;
  if (on) {
    hand3.update(hands.pts, hands.palmSign);
    // נדבקת לחפץ: ככל שהטבעת מתמלאת, היד נמשכת אליו
    const s = hov.t?._s, k = s ? 0.35 + 0.3 * Math.min(1, hov.k) : 0; u.m = (u.m ?? 0) + (k - (u.m ?? 0)) * kd; if (s) { u.sx = s.x; u.sy = s.y - 0.13; } // מעט מתחת, כדי לא להסתיר את מה שבוחרים
    const x = THREE.MathUtils.lerp(hands.px, u.sx ?? hands.px, u.m), y = THREE.MathUtils.lerp(hands.py, u.sy ?? hands.py, u.m);
    ghost.position.set(x * hh * asp, y * hh - 0.03, -D); ghost.scale.setScalar(0.6 + u.k * 0.4);
  }
  if (held.visible) { // ביד, או בפינה כשאין יד במצלמה
    if (on) held.position.copy(_c.set(...hands.pts[8]).add(_c2.set(...hands.pts[4])).multiplyScalar(0.5)).add(ghost.position); else held.position.lerp(_c.set(0.1 * Math.min(1, asp * 1.5), -0.17, -0.45), kd);
  }
  if (torch.intensity > 0) { const tx = on ? hands.px * 0.55 * asp : 0, ty = on ? hands.py * 0.55 : 0.1; torchT.position.x += (tx - torchT.position.x) * kd; torchT.position.y += (ty - torchT.position.y) * kd; } // בלילה היד מכוונת את הפנס
}
const _c2 = new THREE.Vector3();
let wantHands = false, handsState = ''; // מוצג בשורת הבדיקה
// מעקב AR תופס את המצלמה לעצמו, ולכן תמונת היד מגיעה ממנו. אם הדפדפן לא נותן אותה, מנסים מצלמה רגילה, ואם גם זה לא: מוותרים על ה־AR, כי בלי יד אין משחק
async function xrVideo() { if (!XR) return null; if (XR.hasCam) for (let i = 0; i < 60 && XR; i++) { if (XR.cam?.readyState >= 2) return XR.cam; await new Promise(r => setTimeout(r, 100)); } return null; }
async function enterRoom() { // נקרא ישר מהלחיצה
  try {
    const x = await startXR(renderer, { zoom: Math.min(1, maxPR() / devicePixelRatio), onFrame: loop, onEnd: () => { XR = null; document.body.classList.remove('xr'); look.xr = false; look.gyro = gy.seen; camera.position.y = 0; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); renderer.setSize(innerWidth, innerHeight); renderer.setPixelRatio(PR); renderer.setAnimationLoop(loop); if (hands?.xr) { try { hands.stop(); } catch (e) { } hands = null; real.reset(); if (wantHands) initHands(); } } });
    renderer.setAnimationLoop(null); XR = x; x.pr0 = PR; renderer.setPixelRatio(0.1); document.body.classList.add('xr'); return true;
  } catch (e) { console.warn('xr', e); xrWhy = e?.name + ' ' + e?.message; return false; }
}
let xrWhy = '';
async function initHands() {
  const facing = mobile ? 'environment' : 'user';
  handsState = 'טוען זיהוי יד…';
  try {
    const { startHands } = await import('./hands.js');
    let video = await xrVideo(), h; if (video) { h = await startHands({ facing: 'environment', video }); h.xr = true; }
    else try { h = await startHands({ facing }); } catch (e) { if (!XR) throw e; XR.stop(); await new Promise(r => setTimeout(r, 900)); h = await startHands({ facing }); }
    h.onPinch = () => { if (hov.k > 0.3) fire(); }; if (REAL) h.map = real.map; hands = h; handsState = 'מוכן';
  } catch (e) { console.warn('hands', e); hands = null; handsState = 'אין יד: ' + (e?.name || '') + ' ' + (e?.message || e); toast('📷', 'המשחק צריך את המצלמה. לאשר גישה ולרענן את הדף'); }
}

// ---------- פרולוג: 1999, אורי בן 12. גם הדרכה קצרה: להסתכל, לגשת, להחזיק ----------
const knock = () => noise(0.07, 700, 0.09, 1.4);
const ribNote = (() => { // מה שאבא כותב בעיפרון על הקרש. אותה שורה תחכה לאורי מתחת לספסל, 19 שנה אחר כך
  const t = canvasTex(1024, 110, x => { x.fillStyle = 'rgba(50,45,40,0.95)'; x.font = "700 62px 'Amatic SC', Heebo"; x.direction = 'rtl'; x.textAlign = 'center'; x.fillText('1999. צלע ראשונה. אורי החזיק את הקצה.', 512, 82); });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.107), new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.set(-0.7, 0.022, 0); frame.plank.add(m); return m;
})();
// עיפרון הנגרים של אבא: הדבר הראשון שאורי מחזיק במשחק, והדבר שאבא כותב בו 19 שנה
const pencil = (() => { const g = new THREE.Group(), mk = (geo, c, y) => { const o = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: c, roughness: 0.7, flatShading: true })); o.position.y = y; g.add(o); }; mk(new THREE.CylinderGeometry(0.0085, 0.0085, 0.15, 6), 0xc8402f, 0); mk(new THREE.ConeGeometry(0.0085, 0.028, 6), 0xe2bd8a, 0.089); mk(new THREE.ConeGeometry(0.003, 0.01, 6), 0x2a2622, 0.1); mk(new THREE.CylinderGeometry(0.0087, 0.0087, 0.012, 6), 0xe8dcc8, -0.08); g.rotation.z = 0.7; g.scale.setScalar(0.72); return g; })();
async function showHands(d) { // אבא: "תראה לי את הידיים". כאן השחקן לומד שהיד האמיתית שלו בתוך המשחק
  if (!wantHands) return false;
  let skip = false; const t0 = performance.now(); let seen = 0, last = t0;
  await new Promise(res => {
    const me = pend = { tap: () => { skip = true; }, hint: ['⏳', 'רגע, מכינים את היד'] };
    waitTap = null;
    const tick = () => { const n = performance.now(); if (handsState.startsWith('אין')) me.hint = ['📷', 'המשחק צריך את המצלמה. לאשר גישה ולרענן את הדף']; if (hands) me.hint = ['✋', 'להרים את היד הפנויה מאחורי המכשיר']; if (hands?.present) { seen += n - last; } last = n; hintProg = hands ? Math.min(1, seen / 700) : null;
      if (seen > 700 || skip || (TOUCH && handsState.startsWith('אין'))) { hintProg = null; pend = null; waitTap = null; res(); } else setTimeout(tick, 30); };
    tick();
  });
  return seen > 700;
}
async function prologue() {
  memoryLook(true); setTime('noon'); setPlace('yard'); chest.g.visible = false; boat.visible = false; frame.g.visible = true; W.winGlow.visible = false; ribNote.material.opacity = 0;
  const KID = eyeY = 1.56, DAD = new THREE.Vector3(0.5, 0, -2.3); // אורי בן 12, אבא מולו ובגובה טבעי
  rig.position.set(-3.1, KID, -0.7); aim(new THREE.Vector3(0.3, 1.3, -2.5), -0.06);
  const d = person('avner', DAD); face(d, new THREE.Vector3(0.5, 0, -3.0)); d.userData.work = 1;
  let hammering = true; (async () => { while (hammering) { knock(); await sleep(800); } })();
  still = true; await unfade(); await sleep(900);
  hammering = false; d.userData.work = 0; face(d, rig.position);
  await say(d, 'אורי! היום מתחילים לבנות.');
  // 1. הידיים
  await say(d, 'קודם כול, תראה לי את הידיים.');
  const seen = await showHands(d);
  if (seen) { ok(); d.userData.wave = 1; await say(d, 'יופי. בסירה עובדים רק עם הידיים.'); d.userData.wave = 0; } else await say(d, 'יופי. מתחילים.');
  // 2. ללכת
  still = false; say(d, 'בוא, תתקרב.');
  await goTo(new THREE.Vector3(-1.15, 0, -2.0), { r: 0.75, target: d, y: KID });
  still = true; face(d, rig.position);
  await move(new THREE.Vector3(-1.15, KID, -2.0), 500, false);
  if (!look.gyro) aim(new THREE.Vector3(0.5, 1.25, -2.4), -0.12);
  // 3. לקחת
  d.userData.reach = 1; const give = new THREE.Group(); give.position.set(-0.1, 1.17, -2.15); give.add(pencil); W.yard.add(give); sfx.paper();
  say(d, 'תחזיק לי את העיפרון.');
  await take(give, { hint: ['✋', 'להושיט יד ולקחת את העיפרון'] });
  held.add(pencil); held.visible = true; W.yard.remove(give); d.userData.reach = 0;
  // 4. להחזיק: כל עוד היד על הקרש, אבא דופק
  await say(d, 'ועכשיו את הקרש. שלא יזוז.');
  await walk(d, [new THREE.Vector3(0.75, 0, -2.4)], 1.2); face(d, new THREE.Vector3(0.75, 0, -3.0)); d.userData.work = 1;
  if (!look.gyro) aim(new THREE.Vector3(-0.3, 0.95, -3.0), -0.32);
  const grip = new THREE.Object3D(); grip.position.set(-0.9, 0.02, 0); frame.plank.add(grip);
  const pm = marker(new THREE.Vector3(-0.7, 0.97, -3.0), 0.18, 0.3); let prog = 0, k = 0, said = 0;
  let kt = 0, tot = 0, good = 0;
  await hold(grip, dt => { prog += Math.min(dt, 99) / 6.5; k += dt; if (k > 0.62) { k = 0; knock(); navigator.vibrate?.(12); frame.plank.position.y = 0.944; setTimeout(() => (frame.plank.position.y = 0.95), 70); } if (!said && prog > 0.4) { said = 1; say(d, 'ככה. אתה יודע מה זה יהיה? צד שמאל של הסירה.'); } return prog; }, ['✋', 'הקרש זז. להישאר עם היד על העיגול'], 0.12,
    (dt, on) => { if (dt > 5) return; if (on || kt) { kt += dt; tot += dt; if (on) good += dt; } grip.position.x = -0.9 + 0.42 * Math.sin(kt * 0.75) * Math.min(1, kt / 2); pm.position.x = grip.position.x + 0.2; frame.plank.rotation.z += ((on ? 0 : 0.035 * Math.sin(kt * 5)) - frame.plank.rotation.z) * Math.min(1, dt * 6); });
  frame.plank.rotation.z = 0; S.plank = tot ? Math.round(100 * good / tot) : 100;
  unmark(pm); frame.plank.position.y = 0.95; d.userData.work = 0;
  // 5. להחזיר את העיפרון. אבא כותב: זה מה שאורי ימצא בלילה, 19 שנה אחר כך
  await walk(d, [new THREE.Vector3(0.45, 0, -2.4)], 1.1); face(d, rig.position); d.userData.reach = 1;
  toast('📏', `הקרש ישר ב־${S.plank}%`); await say(d, S.plank >= 80 ? 'ישר.' : 'קצת עקום. גם אני התחלתי ככה.');
  await say(d, 'הצלע הראשונה. תן לי רגע את העיפרון.');
  if (!look.gyro) aim(new THREE.Vector3(0.4, 1.2, -2.4), -0.12);
  const palm = new THREE.Object3D(); palm.position.set(-0.2, 1.2, 0.5); d.add(palm); const hm = marker(d.position.clone().setY(0.98).add(new THREE.Vector3(-0.5, 0, 0.1)), 0.16, 0.35);
  await take(palm, { hint: ['🤲', 'לתת לאבא את העיפרון'] }); unmark(hm); held.visible = false; held.remove(pencil); d.remove(palm); d.userData.reach = 0;
  await walk(d, [new THREE.Vector3(1.0, 0, -2.4), new THREE.Vector3(1.75, 0, -2.9), new THREE.Vector3(1.0, 0, -3.5), new THREE.Vector3(0.35, 0, -3.5)], 2.2); face(d, new THREE.Vector3(-0.3, 0, -2.9));
  d.userData.reach = 1; await move(new THREE.Vector3(-0.55, KID, -2.25), 1300); await lookFor(ribNote, -0.5); sfx.paper();
  await tween(1800, e => { ribNote.material.opacity = e; }); d.userData.reach = 0; await sleep(1800); face(d, rig.position);
  if (!look.gyro) aim(new THREE.Vector3(0.1, 1.3, -3.5), -0.2);
  await say(d, 'כל דבר טוב שקורה פה, אני כותב על העץ.');
  await say(d, 'בקיץ הבא נוריד אותה למים. אתה ואני.');
  // החלום מתמוסס באור
  await say(d, 'אורי?'); const ex = renderer.toneMappingExposure; tween(2600, e => { renderer.toneMappingExposure = ex + e * 9; }); say(d, 'אורי.'); await sleep(2600);
  await lids(0, 900); renderer.toneMappingExposure = ex;
  clearCast(); memoryLook(false); document.body.classList.remove('dream'); frame.g.visible = false; boat.visible = true; chest.g.visible = true; still = false;
}

// ---------- להתעורר: המסך הוא העפעפיים של אורי ----------
let lidK = 1; // 1 = פקוחות, 0 = עצומות
function setLids(k) { lidK = k; const el = $('lids'); el.style.setProperty('--o', k); el.style.visibility = k > 0.995 ? 'hidden' : 'visible'; canvas.style.filter = k > 0.995 ? '' : `blur(${((1 - k) * 9).toFixed(1)}px)`; }
async function lids(to, dur) { const a = lidK; await tween(dur, e => setLids(a + (to - a) * e)); setLids(to); }
async function wake() {
  setTime('dusk'); setPlace('living'); still = true; living.morning(true);
  rig.position.set(0.3, 0.72, 1.45); aim(new THREE.Vector3(0.1, 1.2, -3), 0.35); // שוכב על הספה
  const give = new THREE.Group(); give.position.set(0.05, 0.47, 0.55); pencil.rotation.set(Math.PI / 2, 0, 0.9); give.add(pencil); give.scale.setScalar(2); living.g.add(give);
  await sleep(1300); // חושך. רק הים
  await lids(0.22, 1100); await sleep(350); await lids(0, 300); await sleep(700);
  await lids(0.5, 900); await sleep(300); await lids(0.04, 240); await sleep(260); await lids(1, 1300);
  await think('שוב החלום הזה.');
  await move(new THREE.Vector3(0.3, 1.05, 1.5), 1500, false); if (!look.gyro) aim(new THREE.Vector3(0.05, 0.6, 0.2), -0.42);
  // העיפרון מהחלום מונח על השולחן
  await take(give); sfx.paper(); living.g.remove(give); pencil.rotation.set(0, 0, 0.7); held.add(pencil); held.visible = true;
  await think('העיפרון של אבא. אבא מת לפני שבועיים.');
  held.visible = false; held.remove(pencil);
  // לקום, ולצאת
  await move(new THREE.Vector3(0.9, 1.74, 0.6), 1500); if (!look.gyro) aim(living.door.getWorldPosition(new THREE.Vector3()), -0.08);
  const off = living.photo && onTapOn(living.photo, async () => { off(); await think('הייתי בן 12 כשהתחלנו. אני בן 31.'); }, 0.4);
  await new Promise(r => { const fin = () => { stop(); if (pend === me) pend = null; r(); }, stop = onTapOn(living.door, fin, 0.5), me = pend = { tap: fin, hint: ['🚪', 'להצביע על הדלת ולצאת החוצה'] }; });
  off?.();
  await move(new THREE.Vector3(-1.9, 1.74, -0.7), 2200); noise(0.5, 260, 0.09, 0.8);
  await fade('18:30', 'אבנר בנה בחצר סירה, 19 שנה. היא אף פעם לא נגעה במים.');
  living.morning(false);
}

// ---------- כתב יד: מה שהשחקן כותב על נייר אמיתי נחרת על האבן ----------
async function handwriting() {
  let ink = null, stream = null, video = null;
  if (hands && !hands.mirror) { video = hands.video; }
  else if (navigator.mediaDevices?.getUserMedia && mobile) {
    try { stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1280 } }, audio: false }); video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play(); } catch (e) { stream = null; video = null; }
  }
  if (video) {
    phone.video = video; if (hands?.xr) video.big = true; phone.mode = 'camera'; phone.raise();
    const b = await new Promise(r => { phoneTap = id => { if (id !== 'shoot' && id !== 'finger') return false; phoneTap = null; r(id); }; pend = { tap: () => { phoneTap = null; r('finger'); }, phone: true }; });
    if (b === 'shoot') { ink = captureInk(video); flash(); }
    stream?.getTracks().forEach(t => t.stop()); phone.video = null; if (hands?.xr) video.big = false;
  }
  if (!ink && TOUCH) { phone.mode = 'notes'; phone.draw(); ink = await fingerPad(); } // בלי צילום: מאיר חורט באותיות דפוס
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

// הפרקים לפי הסדר. ?scene=שם מתחיל מפרק מסוים (לבדיקות, מתוך התפריט של ?debug)
async function visitDay(i) { await fade(); clearCast(); setTime(i === 0 ? 'dusk' : 'evening'); await sleep(300); await unfade(); await pickVisit(); }
const talk = k => async () => { S.met = S.met.filter(x => x !== k); S.met.push(k); clearCast(); await VISIT[k](); };
const CHAPTERS = [
  ['dream', 'החלום', prologue], ['wake', 'הבית', wake], ['steps', 'המדרגות והטלפון', opening],
  ['yard', 'החצר: בחירה ראשונה', () => visitDay(0)], ['yard2', 'החצר: בחירה שנייה', () => visitDay(1)],
  ['night', 'הלילה והסירה', async () => { await fade('23:30 · החצר', 'כשאורי חזר לחצר, כבר היה חושך.'); clearCast(); await night(); }],
  ['dawn', 'השחר והמשאית', dawn], ['call', 'השיחה עם מאיר', meirCall], ['cem', 'המצבה והפרידה', cemetery],
];
const EXTRA = [['mom', 'אמא', talk('mom')], ['yosef', 'יוסף', talk('yosef')], ['nadav', 'נדב', talk('nadav')], ['dana', 'דנה', talk('dana')]];
async function game() {
  const id = new URLSearchParams(Q).get('scene'); let i = Math.max(0, CHAPTERS.findIndex(c => c[0] === id)); const x = EXTRA.find(c => c[0] === id);
  if (window.__jump) { await window.__jump(VISIT, dawn, cemetery, night); i = 1; }
  if (x) { setGoal('למצוא מי אבא היה'); await x[2](); i = 4; }
  if (i > 4) { // בחירות לדוגמה למי שמדלג
    const D = { mom: 'sail', dana: 'listen', yosef: 'sand' }; for (const k of ['mom', 'dana', 'yosef']) if (S.met.length < 2 && !S.met.includes(k)) { S.met.push(k); S[k] = D[k]; } S.plank ??= 85;
    if (i > 5) { S.memories = ['sea', 'film']; S.pencil = 'sea'; S.notes.push('door', 'lamp', 'blue'); } if (i > 6) { S.boat = 'sea'; }  if (i > 7) S.line = 'did';
  }
  if (i > 2 || x) { tarp.visible = false; setGoal('למצוא מי אבא היה'); }
  if (i || x) { document.body.classList.remove('dream'); frame.g.visible = false; boat.visible = true; }
  for (const c of CHAPTERS.slice(i)) { logAt('פרק: ' + c[1]); await c[2](); }
}
// לבדיקות בלבד (?debug): כפתור דילוג ותפריט פרקים. לחיצה = לדלג על המשפט או השלב. החזקה = הרצה מהירה
if (/debug/.test(Q)) {
  const bar = document.createElement('div'); bar.id = 'skip'; bar.innerHTML = '<button id="sk-next">⏭ דלג</button><button id="sk-menu">☰ פרקים</button><button id="sk-gain"></button><div id="sk-list" hidden></div>'; document.body.append(bar);
  const go = id => { const u = new URL(location.href); u.searchParams.set('scene', id); if (!u.searchParams.has('debug')) u.searchParams.set('debug', ''); location.href = u; };
  for (const [id, name] of [...CHAPTERS.slice(0, 4), ...EXTRA, ...CHAPTERS.slice(5)]) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => go(id); $('sk-list').append(b); }
  const gl = () => { $('sk-gain').textContent = `👣 רגישות ${GAIN.toFixed(1)}`; }; gl(); $('sk-gain').onclick = () => { GAIN = GAIN >= 1.95 ? 0.6 : +(GAIN + 0.2).toFixed(1); try { localStorage.setItem('uri-gain', GAIN); } catch (e) { } gl(); };
  $('sk-menu').onclick = () => { $('sk-list').hidden = !$('sk-list').hidden; };
  let hold = null, fast = false; const n = $('sk-next'), one = () => { try { voNow?.stop(); } catch (e) { } if (waitTap) waitTap(); else pend?.tap?.(); };
  n.onpointerdown = e => { e.preventDefault(); one(); hold = setTimeout(() => { fast = true; window.__fast = 8; n.classList.add('on'); hold = setInterval(one, 180); }, 450); };
  const up = () => { clearTimeout(hold); clearInterval(hold); if (fast) { fast = false; window.__fast = 0; n.classList.remove('on'); } }; n.onpointerup = n.onpointerleave = n.onpointercancel = up; n.oncontextmenu = e => e.preventDefault();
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
document.fonts.load("700 40px 'Amatic SC'", 'אבג').catch(() => { }).then(setupNotes);
setTime('dusk'); setPlace('yard'); updateLook();
if (crashed) { $('crash').hidden = false; $('crash').textContent = 'הפעם הקודמת נעצרה כאן: ' + prev.at + ' · עכשיו במצב קל'; }
logAt('מסך הפתיחה', 1);
const mark = ok => { try { if (started && live) localStorage.setItem(LOG, JSON.stringify({ ok, at: `${place} · ${timeKey} · ${$('cap').textContent} · ${Math.round(performance.now() / 1000)} שנ׳ · ${renderer.info.memory.textures} טקסטורות · ${PR.toFixed(2)}` })); } catch (e) { } };
setInterval(() => mark(0), 2000); addEventListener('pagehide', () => mark(1));
canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); mark(0); $('fade').classList.add('on'); $('cap').textContent = 'הגרפיקה נעצרה. טוענים מחדש…'; setTimeout(() => location.reload(), 2500); });
const assetsReady = loadAssets([...(crashed ? [] : ['nature']), 'home', 'table', 'street']).then(() => { if (started) return; const o = { yard: W.yard, beach: beach.g, cem: cem.g, living: living.g, shop: shop.g, boatClear: (x, z) => !(Math.abs(x) < 2.6 && Math.abs(z + 4.2) < 1.4) && !(Math.abs(x) < 0.6 && z > -4) && !(x < -1.6 && x > -4 && Math.abs(z + 5.2) < 1) }; if (!crashed) dressNature(o, LITE); dressStreet(o); dressHome(o); dressTable(o); }).catch(e => console.warn('assets', e.message));
xrReady();
$('start').onclick = () => begin(false); $('start-room').onclick = () => begin(true);
async function begin(withRoom) {
  ROOM = withRoom; const xr = ROOM && !TOUCH && !/noxr/.test(Q) && navigator.xr ? enterRoom() : null; // ישר מהלחיצה: הדפדפן דורש את זה
  await Promise.all(["500 40px Heebo", "700 40px 'Amatic SC'", "500 40px 'Frank Ruhl Libre'"].map(f => document.fonts.load(f, 'אבג')));
  initAudio(); if (xr) { $('start').disabled = $('start-room').disabled = true; $('start-room').textContent = 'רגע…'; await xr; }
  if (!XR && mobile) document.documentElement.requestFullscreen?.().catch(() => { }); navigator.wakeLock?.request('screen').catch(() => { });
  // מדורג: קודם מסך שחור, אחר כך הגרפיקה, ורק כשהיא יציבה המצלמה וזיהוי היד
  $('start').disabled = $('start-room').disabled = true; $(ROOM ? 'start-room' : 'start').textContent = 'רגע…'; logAt('בונה גרפיקה'); await sleep(120);
  // הנכסים המוכנים. אם הרשת איטית, המשחק מתחיל עם העולם הפשוט ולא מחכה
  logAt('טוען נכסים'); await Promise.race([assetsReady, sleep(12000)]);
  await renderer.compileAsync(scene, camera).catch(() => { }); logAt('ציור ראשון');
  wantHands = !!navigator.mediaDevices?.getUserMedia && !/nohands/.test(location.search);
  if (typeof DeviceOrientationEvent !== 'undefined' && DeviceOrientationEvent.requestPermission) { try { await DeviceOrientationEvent.requestPermission(); } catch (e) { } }
  if (typeof DeviceMotionEvent !== 'undefined' && DeviceMotionEvent.requestPermission) { try { await DeviceMotionEvent.requestPermission(); } catch (e) { } }
  $('fade').classList.add('on', 'instant'); $('intro').hidden = true; document.body.classList.add('started'); started = true; live = true; last30 = 0;
  if (wantHands) setTimeout(() => { logAt('מצלמה וזיהוי יד'); initHands(); }, 1500); // אחרי שהציור התייצב. המשחק לא מחכה ליד
  await sleep(50); $('fade').classList.remove('instant');
  document.body.classList.add('dream'); $('cap').textContent = ''; $('narr').textContent = 'אורי חלם שהוא שוב בן 12.'; voPrefetch(); if (!/scene=/.test(Q) || /scene=dream/.test(Q)) await sleep(3400);
  game();
}
$('again').onclick = () => location.reload();

// ---------- לולאה ----------
let frameN = 0, fpsN = 0, fpsT = performance.now();
const DEBUG = /debug/.test(location.search); if (DEBUG) { const d = document.createElement('div'); d.id = 'dbg'; d.style.cssText = 'position:fixed;top:6px;left:6px;z-index:99;background:rgba(0,0,0,.7);color:#fff;font:13px monospace;padding:4px 8px;border-radius:6px;direction:rtl'; document.body.append(d); }
const clock = new THREE.Clock(), camPos = new THREE.Vector3(), tmp = new THREE.Vector3(), _q = new THREE.Vector3();
renderer.setAnimationLoop(loop);
function loop() {
  if (!live) return; // מסך הפתיחה מסתיר הכול: לא מציירים כלום
  if (LITE && !XR) { const n = performance.now(); if (n - last30 < 30) return; last30 = n; } // 30 פריימים יציבים
  const dt = Math.min(clock.getDelta(), 0.05), t = clock.elapsedTime;
  real.tint.setRGB(...HAND_TINT[timeKey]); updateLook(); camera.updateMatrixWorld(); rig.updateMatrixWorld(); camera.getWorldPosition(camPos);
  W.sun.target.position.set(rig.position.x, 0, rig.position.z - 2); W.sun.position.copy(W.sun.target.position).add(sunDir);
  for (const k in cast) if (cast[k].visible) animatePerson(cast[k], t, dt, camPos);
  phone.update(dt, t); updateWalk(dt); updateHands(dt); updateTouch(dt);
  // בועות: גודל טקסט קבוע על המסך
  const placed = [];
  for (const b of bubbles) {
    if (b.userData.choice) b.visible = tutor() || stuck() || hov.t?.obj === b.userData.owner || shown({ obj: b.userData.owner, radius: 0.1 }); // האפשרות נחשפת כשמתקרבים אליה
    const k = b.userData.small ? 0.13 : (b.userData.cam ? 0.19 : 0.17), hh = k * (b.userData.px / 173);
    if (b.userData.cam) { const f = Math.min(1, 1.84 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect / (hh * b.userData.aspect)); b.scale.set(hh * f * b.userData.aspect, hh * f, 1); }
    else { const o = b.userData.owner; o.getWorldPosition(tmp); b.position.set(tmp.x, tmp.y + b.userData.h, tmp.z); const dist = b.position.distanceTo(camPos); 
      // בועה לא נחתכת בשולי המסך. דמות שלא רואים: הבועה נצמדת לצד שבו היא נמצאת
      const hF = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)), fit = Math.min(1, 1.84 * hF * camera.aspect / (hh * b.userData.aspect)), bw = hh * fit * b.userData.aspect / (2 * hF * camera.aspect), bh = hh * fit / (2 * hF);
      _q.copy(b.position).applyMatrix4(camera.matrixWorldInverse); const back = _q.z > -0.1, dz = Math.max(0.6, -_q.z), nx0 = _q.x / (dz * hF * camera.aspect), ny0 = _q.y / (dz * hF);
      if (!b.userData.small || !back) { const mxx = Math.max(0, 0.96 - bw), nx1 = back ? Math.sign(_q.x || 1) * mxx : THREE.MathUtils.clamp(nx0, -mxx, mxx), ny2 = THREE.MathUtils.clamp(back ? 0.2 : ny0, -0.7, 0.93 - bh * 2); let ny1 = ny2;
        if (b.userData.small) { for (const q of placed) if (Math.abs(q.x - nx1) < q.w + bw && Math.abs(q.y - ny1) < bh * 2.1) ny1 = q.y + bh * 2.15; placed.push({ x: nx1, y: ny1, w: bw }); } // תוויות לא עולות זו על זו
        if (!b.userData.small || Math.abs(nx0) < 1.05) b.position.set(nx1 * dz * hF * camera.aspect, ny1 * dz * hF, -dz).applyMatrix4(camera.matrixWorld); }
      const D2 = Math.max(0.6, b.position.distanceTo(camPos)); b.scale.set(hh * fit * D2 * b.userData.aspect, hh * fit * D2, 1); }
    const target = b.userData.out ? 0 : 1; b.material.opacity += (target - b.material.opacity) * Math.min(1, dt * 8);
  }
  for (const m of markers) { const u = m.userData; u.ring.material.opacity += (u.on * 0.9 - u.ring.material.opacity) * Math.min(1, dt * 5); u.arrow.material.opacity = 0; u.arrow.position.y = u.h + Math.abs(Math.sin(t * 3)) * 0.12; u.ring.rotation.z += dt * 0.3; const d = m.position.distanceTo(camPos); u.arrow.scale.setScalar(Math.max(0.12, Math.min(0.3, d * 0.06))); }
  // ברזנט: רוח, ואז נמשך הצידה
  if (tarp.visible) {
    const tg = tarp.geometry, pa = tg.attributes.position, base = tg.userData.base;
    for (let i = 0; i < pa.count; i++) { const z = base[i * 3 + 2], x = base[i * 3], e = Math.max(0, Math.abs(z) - 0.3); pa.array[i * 3 + 1] = base[i * 3 + 1] + e * 0.06 * Math.sin(t * 2.2 + x * 3 + z * 2); }
    pa.needsUpdate = true;
  }
  if (pullTarp !== null && tarp.visible) { pullTarp += dt * 0.8; const k = pullTarp; tarpAt(k); if (k > 1.4) { tarp.visible = false; pullTarp = null; } }
  if (dust.visible) { const dp = dust.geometry.attributes.position, db = dust.userData.base; for (let i = 0; i < dp.count; i++) { dp.array[i * 3] = db[i * 3] + Math.sin(t * 0.15 + i) * 0.3; dp.array[i * 3 + 1] = db[i * 3 + 1] + Math.sin(t * 0.22 + i * 1.7) * 0.15; } dp.needsUpdate = true; }
  const f = 1 + Math.sin(t * 13) * 0.02 + Math.sin(t * 4.1) * 0.04; W.lamp.light.intensity = 4 * f * lampK; W.lamp.glow.material.opacity = 0.9 * f * lampK; W.lamp.glow.visible = lampK > 0.05;
  W.catTail.rotation.z = 1.3 + Math.sin(t * 1.3) * 0.25;
  W.laundry.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.7 + i) * 0.12; });
  if (momWindow.visible) momWindow.position.x = 2.25 + Math.sin(t * 0.4) * 0.25;
  if (beach.g.visible) waves(beach.sea, t);
  if (floatBoat) { boat.position.y = Math.sin(t * 1.3) * 0.05 + 0.05; boat.rotation.z = Math.sin(t * 0.9) * 0.04; }
  const pl = pencilBoard.userData; if (pl.glow) for (const k of pl.glow) pl[k].material.emissive.setScalar(0.12 + Math.sin(t * 3) * 0.08);
  if ((frameN = (frameN + 1) % 3) === 0) updateGaze();
  updateNotes(dt, t); updateChest(dt); updateSpots(); updateEdges(); updateHint(performance.now()); adapt(performance.now());
  if (DEBUG && (frameN === 0)) { fpsN++; const n = performance.now(); if (n - fpsT > 1000) { $('dbg').textContent = `fps ${Math.round(fpsN * 3000 / (n - fpsT))} · רזולוציה ${PR.toFixed(2)} · ציורים ${renderer.info.render.calls}` + (hands ? ` · ${hands.kind} · זיהוי ${hands.rate.toFixed(0)}/ש׳ · מודל ${hands.inf.toFixed(0)}ms · השהיה ${hands.lag.toFixed(0)}ms · יד ${hands.present ? 'כן' : 'לא'}` : ' · ' + (handsState || 'לחצו להתחיל')) + (ROOM ? ` · חדר: ${XR ? (XR.pose?.sure ? 'מעקב AR' : 'AR מחפש') + ' ' + room.walked.toFixed(1) + 'מ׳' : 'מד צעדים ' + steps.n + ' ' + xrWhy}` : ''); fpsT = n; fpsN = 0; } }
  updateLamps(); if (!XR) { renderer.render(scene, camera); return; }
  const a = XR.aspect(); if (a > 0.1 && Math.abs(a - camera.aspect) > 0.01) { camera.aspect = a; camera.updateProjectionMatrix(); }
  XR.begin(); renderer.render(scene, camera); XR.end();
}

// איכות מסתגלת: אם הציור לא עומד בקצב, מורידים רזולוציה, כי תגובה מהירה חשובה יותר מחדות. צללים מתעדכנים בכל פריים שלישי
renderer.shadowMap.autoUpdate = false; let adN = 0, adT = performance.now(), PR = renderer.getPixelRatio(); 
function adapt(n) {
  renderer.shadowMap.needsUpdate = frameN === 0; adN++; if (n - adT < 1500) return; if (n - adT > 4000) { adT = n; adN = 0; return; } const f = adN * 1000 / (n - adT); adN = 0; adT = n;
  const to = f < (LITE ? 24 : 48) ? Math.max(LITE ? 0.6 : 0.75, PR * 0.85) : PR; // רק למטה: כל שינוי מקצה זיכרון מחדש, ועלייה וירידה חוזרות מעמיסות על המכשיר
  if (Math.abs(to - PR) > 0.03) { PR = to; if (XR) XR.scale = Math.max(0.5, PR / XR.pr0); else renderer.setPixelRatio(PR); }
}
// משפט חבוי: העיגול מופיע רק כשהאצבע או המבט קרובים
const noteNear = n => { const s = screenOf(n.tg); return !!s && (Math.hypot(s.x * camera.aspect, s.y) < 0.3 || (hands?.present && Math.hypot((s.x - hx) * camera.aspect, s.y - hy) < 0.3)); };
// העיגולים: אחד על כל דבר שאפשר לגעת בו, תמיד גלויים
function updateSpots() {
  let low = false; const bx = $('spots'), list = !started || moving ? [] : contact && !contact.free ? [{ obj: contact.obj, radius: 0.3, k: hintProg || 0, hot: contact.on }] : phoneTap ? phoneSpots() : [...(contact && !(contact.on && (contact.scrub || contact.dir || !contact.dwell)) ? [contact.spot ??= { obj: contact.obj, radius: contact.r }].map(t => Object.assign(t, { k: hintProg || 0, hot: contact.on })) : []), ...taps.filter(t => !t.touchOnly && t.radius > 0.05), ...NOTES.filter(n => noteOpen(n) && noteNear(n)).map(n => n.tg), ...(chestNear() && TOUCH ? DIALS : [])].filter(shown);
  while (bx.children.length < list.length) bx.append(document.createElement('i'));
  [...bx.children].forEach((d, i) => { const t = list[i], s = t && screenOf(t); if (!s || Math.abs(s.x) > 1.05 || Math.abs(s.y) > 1.05) { d.classList.remove('on', 'hot'); return; }
    const hot = t.hot ?? hov.t === t; if (s.y < -0.62 && Math.abs(s.x) < 0.8) low = true; d.style.left = (s.x + 1) / 2 * innerWidth + 'px'; d.style.top = (1 - s.y) / 2 * innerHeight + 'px'; d.style.setProperty('--k', t.k ?? (hot ? Math.min(1, hov.k) : t._k || 0)); d.classList.add('on'); d.classList.toggle('hot', !!hot); d.classList.toggle('small', !!t.small); d.classList.toggle('ring', !!t.ring); });
  $('hint').classList.toggle('up', low); // הרמז לא מסתיר עיגול שנמצא בתחתית המסך
}
// נקודות בשולי המסך שמצביעות על סימונים שלא רואים
const inView = v => v.z < 1 && Math.abs(v.x) < 0.95 && Math.abs(v.y) < 0.95;
const targets = () => (contact ? [contact] : taps).map(t => { const v = t.obj.getWorldPosition(new THREE.Vector3()); if (t.off) v.add(t.off); return v.project(camera); });
function updateEdges() {
  const bx = $('edges'), list = pend && !pend.phone && (tutor() || stuck()) ? targets().filter(v => !inView(v)) : [];
  while (bx.children.length < list.length) bx.append(Object.assign(document.createElement('div'), { className: 'dot' }));
  [...bx.children].forEach((d, i) => {
    const v = list[i]; if (!v) { d.style.opacity = 0; return; }
    let x = v.x, y = v.y; if (v.z > 1) { x = -x || 0.01; y = 0; } // מאחור: פשוט להסתובב ימינה או שמאלה
    const mm = Math.max(Math.abs(x), Math.abs(y)) || 1; x /= mm; y /= mm; const side = Math.abs(x) > 0.9; y = THREE.MathUtils.clamp(y + (side ? i * 0.22 : 0), -0.6, 0.85); x *= 1 - 70 / innerWidth;
    d.style.left = (x + 1) / 2 * innerWidth + 'px'; d.style.top = (1 - y) / 2 * innerHeight + 'px'; d.style.opacity = 1; d.style.transform = `rotate(${side ? (x > 0 ? 0 : 180) : (y > 0 ? -90 : 90)}deg)`;
  });
}
addEventListener('resize', () => { camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); if (XR) return; PR = Math.min(PR, maxPR()); renderer.setPixelRatio(PR); renderer.setSize(innerWidth, innerHeight); });

// לבדיקות בלבד: next = לדלג על בועה, act = לבצע את הפעולה שמחכים לה, choose(id) = לבחור
window.__dbg = { get XR() { return XR; }, get ROOM() { return ROOM; }, room, slot, steps, get dials() { return DIALS.map(d => { const q = screenOf(d); return q && [q.x, q.y]; }); }, chest, extras: () => extras().length, onMotion, traces: () => traces(), view: (t, pl, a, b) => { document.body.classList.remove('dream'); $('fade').classList.remove('on'); setTime(t); setPlace(pl); rig.position.set(...a); aim(new THREE.Vector3(...b), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))); }, openNotes: () => NOTES.filter(noteOpen).map(n => { const q = screenOf(n.tg); return { id: n.id, p: n.s.getWorldPosition(new THREE.Vector3()).toArray(), s: q && [q.x, q.y] }; }), aimAt: a => aim(new THREE.Vector3(...a)),  phoneAt: (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), camera); return phone.hit(r); }, get wantPhone() { return !!phoneTap; },  get hands() { return hands; }, set hands(h) { hands = h; }, ghost, get hold() { return contact; }, camera, held, hov, renderer, get still() { return still; }, S, look, next: () => waitTap?.(), act: () => pend?.tap?.(), choose: id => pend?.choose?.(id), get pend() { return pend; }, phone, get rig() { return rig.position; }, cast };
