// משפט אחד, משמעות גדולה · המשחק המלא, בגוף ראשון: השחקן הוא אורי.
// הסיפור (v40) הוא התסריט. אין מספר: דמויות מדברות בבועות, אורי חושב בבועת מחשבה,
// והטלפון שביד של אורי רוטט ועולה מול העיניים כשמישהו מתקשר, כשכותבים פתק או כשצריך לבחור.
// מסתכלים סביב בסיבוב הטלפון (גירוסקופ) או בגרירה. מקישים על מה שמסומן בטבעת אור.
import * as THREE from 'three';
import { xrReady, startXR } from './xr.js';
import { buildChest, buildCord, buildDriver, buildBottle, buildMap, CODE } from './puzzle.js';
import { yardTraces } from './traces.js';
import { loadAssets, dressNature, dressStreet, dressHome, dressTable } from './assets.js';
import { makePerson, animatePerson, bubble, loadPeople, makeProp, fill as peopleFill } from './people.js';
import { SHED, buildWorld, glow, box, canvasTex } from './world.js';
import { initWood, carve, woodU, woodCfg } from './wood.js';
import { makePhone } from './phone.js';
import { makeHand } from './handmesh.js';
import { makeRealHand } from './handcam.js';
import { makeRoomView, makeBox, makeShavings, palmPos } from './reality.js';
import { buildWorkshop, buildBeach, buildCemetery, buildTruck, waves, buildLiving, buildFrame, buildPesach, buildStars } from './places.js';
import { PHRASE, PENCIL, trait, FAREWELL } from './story.js';
import { makeJigsaw } from './jigsaw.js';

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
const FOV = mobile ? 70 : 62, camera = new THREE.PerspectiveCamera(FOV, innerWidth / innerHeight, 0.03, 200);
const rig = new THREE.Group(); rig.add(camera); scene.add(rig);
const SIT = new THREE.Vector3(-0.35, 1.24, 0.35), LOCKVIEW = new THREE.Vector3(0, 1.74, -1.15), STAND = new THREE.Vector3(0.3, 1.74, -1.8);
rig.position.copy(SIT);

woodCfg.lite = LITE && !/satin/.test(Q);
const W = buildWorld(scene);
const roomView = makeRoomView(), shav = makeShavings(); scene.add(roomView.mesh, shav.im); W.sky.renderOrder = -20;
const boat = W.boat, shed = W.shed, lockAt = new THREE.Vector3(); // shed = הסככה הנעולה
const shop = buildWorkshop(), beach = buildBeach(), cem = buildCemetery(), truck = buildTruck();
const living = buildLiving(), frame = buildFrame(), pesach = buildPesach(), stars = buildStars();
scene.add(shop.g, beach.g, cem.g, living.g, stars); frame.g.position.copy(W.boat.position); frame.g.visible = false; W.yard.add(frame.g); pesach.g.position.set(-1.0, 0, -0.6); pesach.g.visible = false; W.yard.add(pesach.g); truck.g.visible = false; truck.g.position.set(1.6, 0, -8.8); W.yard.add(truck.g);
const phone = makePhone(camera);
// צללים אמיתיים: השמש עוקבת אחרי השחקן, כך שמפת הצל קטנה וחדה
{ const s = W.sun; s.castShadow = true; s.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048); const c = s.shadow.camera; c.left = c.bottom = -12; c.right = c.top = 12; c.near = 1; c.far = 60; s.shadow.bias = -0.0006; s.shadow.normalBias = 0.03; s.shadow.radius = 3; scene.add(s.target); }
function shadowAll(root) { root.traverse(o => { if (!o.isMesh || o.material?.isMeshBasicMaterial || o.material?.isSpriteMaterial) return; const tr = o.material?.transparent && o.material.opacity < 0.9; o.receiveShadow = true; if (!tr) o.castShadow = true; }); }
initWood(LITE ? 256 : 512); carve(scene); shadowAll(scene);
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
const ringTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d'); x.lineCap = 'round'; const ring = (col, w, a0, a1, r0, al) => { x.strokeStyle = col; x.globalAlpha = al; x.lineWidth = w; x.beginPath(); for (let a = a0; a <= a1; a += 0.05) { const r = r0 + Math.sin(a * 3) * 3, px = 128 + Math.cos(a) * r, py = 128 + Math.sin(a) * r; a === a0 ? x.moveTo(px, py) : x.lineTo(px, py); } x.stroke(); };
  ring('#fff2d8', 30, 0, 6.3, 104, 0.95); ring('#2f6fb4', 19, 0.15, 6.1, 104, 1); for (let i = 0; i < 9; i++) ring(i % 2 ? '#5b95d2' : '#1f5596', 1.6, 0.3 + i * 0.13, 5.6 - i * 0.17, 97 + i * 1.8, 0.75); x.globalAlpha = 0.14; x.fillStyle = '#2f6fb4'; x.beginPath(); x.arc(128, 128, 96, 0, 7); x.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })(); // טבעת ממברשת, בכחול של אבא
const arrowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#2f6fb4'; x.strokeStyle = '#fff2d8'; x.lineWidth = 10; x.lineJoin = 'round'; x.beginPath(); x.moveTo(30, 40); x.lineTo(98, 40); x.lineTo(64, 100); x.closePath(); x.fill(); x.stroke(); return new THREE.CanvasTexture(c); })();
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
let XR = null, ROOM = false, DRAG = false; // DRAG: "אין מקום", מסתובבים רק בגרירה על המסך
const look = { yaw: Math.PI / 2, pitch: -0.05, drag: false, x: 0, y: 0, t0: 0, moved: 0, gyro: false, walked: 0, key: false };
const gy = { a: 0, b: 90, gm: 0, yaw0: null, seen: false };
addEventListener('deviceorientation', e => { if (e.alpha == null) return; gy.seen = true; gy.a = e.alpha; gy.b = e.beta; gy.gm = e.gamma; if (!DRAG) look.gyro = true; });
const eul = new THREE.Euler(), qz = new THREE.Quaternion(), q1 = new THREE.Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5)), Zax = new THREE.Vector3(0, 0, 1), Yax = new THREE.Vector3(0, 1, 0), devQ = new THREE.Quaternion();
const headingOf = q => { const f = new THREE.Vector3(0, 0, -1).applyQuaternion(q); return Math.atan2(-f.x, -f.z); };
let arLock = null; // בסצנות החדר האמיתי: המצלמה זזה בדיוק כמו המכשיר, בלי הגדלה
function updateLook() {
  if (XR?.pose) { // מעקב AR: הכיוון והמיקום מאותו מקור
    devQ.copy(XR.pose.q); if (!look.gyro || !look.xr) { look.gyro = look.xr = true; gy.yaw0 = -headingOf(devQ); }
    camera.quaternion.copy(devQ).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, gy.yaw0 + look.yaw));
    if (arLock) { if (!arLock.p && XR.pose.sure) arLock.p = XR.pose.p.clone(); if (arLock.p) camera.position.copy(XR.pose.p).sub(arLock.p).applyAxisAngle(Yax, gy.yaw0 + look.yaw); }
  } else if (look.gyro) {
    const d = THREE.MathUtils.degToRad, o = d(screen.orientation?.angle ?? window.orientation ?? 0);
    eul.set(d(gy.b), d(gy.a), -d(gy.gm), 'YXZ'); devQ.setFromEuler(eul).multiply(q1).multiply(qz.setFromAxisAngle(Zax, -o));
    if (gy.yaw0 === null) gy.yaw0 = -headingOf(devQ);
    camera.quaternion.copy(devQ).premultiply(new THREE.Quaternion().setFromAxisAngle(Yax, gy.yaw0 + look.yaw));
  } else camera.quaternion.setFromEuler(new THREE.Euler(look.pitch, look.yaw, 0, 'YXZ'));
}
const tilt = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(THREE.MathUtils.degToRad(gy.b), THREE.MathUtils.degToRad(gy.a), -THREE.MathUtils.degToRad(gy.gm), 'YXZ'));
// לכוון את המבט לנקודה (במעבר בין סצנות)
function aim(target, pitch = -0.05) { const p = rig.position, yaw = Math.atan2(-(target.x - p.x), -(target.z - p.z)); look.yaw = yaw; look.pitch = pitch; if (look.gyro) gy.yaw0 = -headingOf(devQ); }
// הקלט היחיד במשחק הוא המצלמה והיד (והמבט: סיבוב המכשיר). מגע, עכבר ומקלדת קיימים רק לבדיקות, עם ?touch
const TOUCH = /touch|nohands/.test(Q);  if (TOUCH) document.body.classList.add('test');
const ndc = (x, y) => new THREE.Vector2(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1);
// קלט אחד לאגודל: נגיעה קצרה = לגעת במה שמסתכלים עליו. החזקה = ללכת לאן שמסתכלים. גרירה = לסובב את המבט
canvas.addEventListener('pointerdown', e => { if (!TOUCH && (!DRAG || look.drag)) return; look.id = e.pointerId; look.drag = true; look.x = e.clientX; look.y = e.clientY; look.moved = 0; look.t0 = performance.now(); look.walked = 0; });
addEventListener('pointerup', e => { if (e.pointerId !== look.id) return; if (TOUCH && look.drag && look.moved < 14 && look.walked < 0.12) onTap(e.clientX, e.clientY); look.drag = false; }); // נגיעה ככפתור: רק בבדיקות
addEventListener('pointercancel', e => { if (e.pointerId === look.id) look.drag = false; });
addEventListener('pointermove', e => {
  if (!look.drag || e.pointerId !== look.id) return; const dx = e.clientX - look.x, dy = e.clientY - look.y; look.x = e.clientX; look.y = e.clientY; look.moved += Math.abs(dx) + Math.abs(dy);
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
const canWalk = () => started && !hard && !moving && (!contact || contact.free) && phone.target < 0.5 && !$('fade').classList.contains('on');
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
  const P = XR?.pose; if (!P || !P.sure || !dt || arLock) { room.ref = null; return; }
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
  const held = TOUCH && look.drag && performance.now() - look.t0 > 170 && (look.gyro || look.walked > 0 || look.moved < 14), on = (held || look.key || auto) && canWalk(); if (held || look.key || !canWalk()) auto = null;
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
function shedWalls(p) { // קירות הסככה. סגורה: נשארים בחוץ. פתוחה: נכנסים מלפנים, והסירה באמצע
  const { w, f, b } = SHED;
  if (!W.shed.visible) { push(p, 0, -4.2, 2.35, 1.25); return; }
  if (W.shed.userData.k < 0.6) { const d = [p.x + w + 0.25, w + 0.25 - p.x, f + 0.25 - p.z, p.z - (b - 0.25)]; if (Math.min(...d) > 0) { const i = d.indexOf(Math.min(...d)); if (i < 2) p.x = (i ? 1 : -1) * (w + 0.25); else p.z = i === 2 ? f + 0.25 : b - 0.25; } return; }
  if (p.z < f && p.z > b - 0.2 && Math.abs(Math.abs(p.x) - w) < 0.22) p.x = Math.sign(p.x) * (Math.abs(p.x) < w ? w - 0.22 : w + 0.22);
  if (Math.abs(p.x) < w + 0.2 && Math.abs(p.z - b) < 0.22) p.z = p.z > b ? b + 0.22 : b - 0.22;
  push(p, 0, -4.2, 1.85, 0.85); if (chest.g.visible) push(p, -1.5, -3.2, 0.65, 0.4);
}
function limit(p) {
  const C = THREE.MathUtils.clamp;
  if (place === 'yard') { p.x = C(p.x, -6.2, 5.6); p.z = C(p.z, -9.2, 0.1); shedWalls(p); }
  else if (place === 'living') { p.x = C(p.x, -2.3, 2.5); p.z = C(p.z, -2.0, 0.9); }
  else if (place === 'shop') { p.x = C(p.x, -2.6, 2.6); p.z = C(p.z, -0.5, 2.3); }
  else { const L = place === 'beach' ? 3.5 : 1.3, dx = p.x - home.x, dz = p.z - home.z, l = Math.hypot(dx, dz); if (l > L) { p.x = home.x + dx / l * L; p.z = home.z + dz / l * L; } }
  if (place === 'cem') push(p, 0, -6.2, 0.95, 1.45);
  for (const k in cast) if (cast[k].visible) push(p, cast[k].position.x, cast[k].position.z, 1.0, 1.0);
}
// ללכת לנקודה: לבד עם האגודל, או בנגיעה/יד על היעד ואז אורי הולך לבד
// לעמוד בעיגול. היעד מוצמד למקום שאפשר באמת להגיע אליו (קירות, אנשים, הסירה), אחרת אפשר לדרוך בעיגול ולא להגיע לעולם
const standAt = (pos, r, cb) => { const p = pos.clone(); p.y = rig.position.y; limit(p); let since = 0, armed = null; const iv = setInterval(() => { const d = Math.min(Math.hypot(rig.position.x - p.x, rig.position.z - p.z), Math.hypot(rig.position.x - pos.x, rig.position.z - pos.z)); armed ??= d > r; if (d > r) { armed = true; since = 0; return; } if (!armed || moving || hard) return; if ((since += 100) >= 300) { clearInterval(iv); cb(); } }, 100); return () => clearInterval(iv); };
function goTo(pos, { r = 1.0, target = null, hint = null, y = rig.position.y } = {}) {
  return new Promise(res => {
    const m = marker(pos, 0.55, 1.1); let off = null, st = null, fin = false;
    const done = () => { if (fin) return; fin = true; goal = null; off?.(); st?.(); unmark(m); if (pend === me) pend = null; ok(); res(); };
    const go = async () => { if (moving || fin) return; const a = rig.position, d = Math.hypot(pos.x - a.x, pos.z - a.z); await move(new THREE.Vector3(pos.x, y, pos.z), Math.max(500, d * 420)); done(); };
    off = onTapOn(m, go, 0.9, 1.5); Object.assign(taps[taps.length - 1], { off: new THREE.Vector3(0, 0.75, 0), when: () => !ROOM || stuck() || TOUCH }); // בחדר הולכים באמת. ההצבעה חוזרת רק למי שנתקע
    st = standAt(pos, Math.max(r, 1), done); if (Math.hypot(pos.x - rig.position.x, pos.z - rig.position.z) < r) setTimeout(done, 300);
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
let VO = {}; fetch('./vo/list.json?v=31').then(r => r.json()).then(j => { VO = j; }).catch(() => { });
const VOICE = { momYoung: 'mom', danaPast: 'dana' }, WHO = { 'מאיר': 'meir', 'דנה': 'dana', 'אמא': 'mom', 'נדב': 'nadav' }, voBuf = new Map();
const voRaw = new Map(); // כל ההקלטות יורדות ברקע מיד בהתחלה, כדי שאף משפט לא יישאר בלי קול
async function voPrefetch() { const all = Object.values(VO).map(v => v[0]); const next = async () => { while (all.length) { const f = all.shift(); if (!voRaw.has(f)) try { voRaw.set(f, await (await fetch(`./vo/${f}.mp3`)).arrayBuffer()); } catch (e) { } } }; await Promise.all([next(), next(), next()]); }
const voBytes = async f => voRaw.has(f) ? voRaw.get(f).slice(0) : (await fetch(`./vo/${f}.mp3`)).arrayBuffer();
const voLoad = f => { if (!voBuf.has(f)) { if (voBuf.size > 24) voBuf.delete(voBuf.keys().next().value); voBuf.set(f, voBytes(f).then(b => ac.decodeAudioData(b)).catch(() => { voBuf.delete(f); return null; })); } return voBuf.get(f); };
let voNow = null, voB = null; const voBus = () => { if (!voB) { voB = ac.createGain(); voB.connect(master); } return voB; }; // כל הדיבור עובר כאן, כדי שאפשר יהיה להחליש אותו
// מחזיר כמה זמן המשפט נמשך (אלפיות שנייה), או 0. obj = מאיפה הקול מגיע בחלל. tel = דרך הטלפון. inner = מחשבה
async function speak(who, text, { obj = null, tel = false, inner = false } = {}) {
  const e = VO[who + '|' + text]; if (!e) (window.__miss ||= new Set()).add(who + '|' + text); if (!e || !ac || window.__fast) return 0;
  const b = await Promise.race([voLoad(e[0]), new Promise(r => setTimeout(r, 3000, null))]); if (!b) return 0;
  try { voNow?.stop(); } catch (x) { }
  const s = ac.createBufferSource(); s.buffer = b; const g = ac.createGain(); g.gain.value = inner ? 0.95 : tel ? 1.1 : 1.35; let out = s;
  if (tel) { const h = ac.createBiquadFilter(), l = ac.createBiquadFilter(); h.type = 'highpass'; h.frequency.value = 380; l.type = 'lowpass'; l.frequency.value = 3300; out.connect(h).connect(l); out = l; }
  if (inner) { const l = ac.createBiquadFilter(); l.type = 'lowpass'; l.frequency.value = 4200; const d = ac.createDelay(); d.delayTime.value = 0.09; const dg = ac.createGain(); dg.gain.value = 0.22; out.connect(l); l.connect(d).connect(dg).connect(g); out = l; } // קול פנימי, קצת עמום
  out.connect(g);
  if (obj) { const p = ac.createStereoPanner(), v = obj.getWorldPosition(new THREE.Vector3()).applyMatrix4(camera.matrixWorldInverse); p.pan.value = THREE.MathUtils.clamp(v.x / Math.max(1, v.length()), -0.75, 0.75); g.gain.value *= THREE.MathUtils.clamp(3.2 / Math.max(1, v.length()), 0.45, 1); g.connect(p).connect(voBus()); } else g.connect(voBus());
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
// מה מרגישים בכל משפט: תחילת המשפט, והבעה מתוך MOOD שב־people.js
const FEEL = [
  ['אורי! היום', 'joy'], ['קודם כול', 'warm'], ['יופי', 'proud'], ['בוא, ת', 'warm'], ['ככה. אתה', 'proud'], ['ישר.', 'proud'], ['קצת עקום', 'joy'], ['כל דבר טוב', 'tender'], ['בקיץ הבא', 'joy'], ['אורי', 'worry'],
  ['בוא. תן יד', 'joy'], ['כשתהיה גדול', 'proud'], ['אתה לא הולך', 'ask'], ['הסירה תחכה', 'warm'], ['ששש', 'tender'], ['הוא התגייס', 'sad'], ['מישהו פה', 'surprise'], ['כשהוא יחזור', 'tender'], ['אני יוצאת רגע', 'warm'], ['מתי אתה', 'ask'], ['כשאורי יבוא', 'tender'], ['· · ·', 'sad'],
  ['נדב רוצה', 'worry'], ['החולצות של', 'sad'], ['אני לא יודעת', 'worry'], ['אף פעם', 'sad'], ['אבא אמר', 'tender'], ['הוא קנה לי', 'sad'], ['בגילי', 'surprise'], ['ככה הוא היה', 'tender'], ['הסירה מוכנה', 'gruff'], ['הוא רצה את', 'calm'], ['את הקרש', 'sad'], ['עכשיו אתה', 'proud'], ['קח. הוא', 'firm'],
  ['לפני 3', 'calm'], ['אמרתי 45', 'tender'], ['ההצעה', 'ask'], ['סגרנו. המ', 'joy'], ['קח אותה', 'warm'], ['להעמיס', 'ask'], ['לפחות', 'tender'], ['אז היא נשארת', 'warm'], ['אבא שלי היה', 'joy'], ['הוא חיכה', 'tender'], ['אל תזיז', 'joy'], ['שמונה', 'calm'], ['תעבור', 'calm'], ['יפה. זה', 'ask'], ['תראה אותך', 'proud'], ['תראה לי', 'tender'], ['ידיים טובות', 'proud'], ['לך. אני', 'tender'],
];
async function say(person, text, opt = {}) {
  for (const b of bubbles) if (b.userData.owner === person && !b.userData.small && !b.userData.out) dropBubble(b); // משפט אחד בכל רגע
  const who = VOICE[person.userData.key] || person.userData.key, parts = chunks(text);
  for (const [pi, part] of parts.entries()) {
    voNext(who, parts, pi); const dur = await speak(who, part, { obj: person }); const b = bubble(part, opt); b.userData.owner = person; b.userData.h = opt.h ?? 1.95 * (person.userData.body?.scale.y ?? 1); scene.add(b); addBubble(b);
    person.userData.talk = !opt.think; const feel = FEEL.find(([a]) => part.startsWith(a) || text.startsWith(a)); if (feel) { person.userData.mood = feel[1]; person.userData.feel = text; }
    await lineTime(dur, part);
    person.userData.talk = false; dropBubble(b); await sleep(dur ? 60 : 200);
  }
  setTimeout(() => { if (person.userData.feel === text) person.userData.mood = null; }, 2600); // ההבעה נשארת עוד רגע אחרי המשפט
}
// במצלמה: think = מחשבה של אורי, me = אורי מדבר, voice = מישהו בטלפון
async function cam(text, kind = 'think', who = '') {
  const vw = kind === 'voice' ? WHO[who] || who : kind === 'dad' ? 'avner' : 'uri', parts = chunks(text); if (kind === 'dad') who = 'אבא';
  for (const [pi, part] of parts.entries()) {
    voNext(vw, parts, pi); const dur = await speak(vw, part, { tel: kind === 'voice', inner: kind === 'think' });
    const b = bubble(part, { think: kind === 'think', who: kind === 'voice' || kind === 'dad' ? who : '' });
    const up = phone.target > 0.5, y = up ? 0.17 : kind === 'me' ? -0.3 : -0.12;
    b.position.set(0, y, -1); b.userData.cam = true; camera.add(b); addBubble(b);
    await lineTime(dur, part); dropBubble(b); await sleep(dur ? 60 : 200);
  }
}
const think = t => cam(t, 'think'), me = t => cam(t, 'me'), voice = (who, t) => cam(t, 'voice', who), dad = t => cam(t, 'dad');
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
const answerCall = async () => { await gesture(phone.at('answer'), { r: 0.24, dir: [0, 1], need: 0.3, ready: () => phone.up > 0.9, hint: ['☝️', 'לתפוס את העיגול ולהחליק למעלה'], live: k => { phone.slide = k; phone.draw(); } }); phone.slide = 0; };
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
  const live = targets(); if (live.length && !live.some(inView)) return ['↔️', DRAG ? 'לגרור על המסך לכיוון החץ' : 'להסתובב לכיוון החץ'];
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
  giveRoom(obj);
  contact = { obj, r, on: false, tick: (dt, mv, x) => { const p = tick(dt * (window.__fast || 1), mv, x); hintProg = Math.min(1, p); if (p >= 1) done(); }, idle };
  hintProg = 0; pend = { tap: () => { tick(99, 99, 0); done(); }, hint };
});
let hx = 0, hy = 0;
// מרחק ליד: מי שעומד קרוב מדי ליעד זז צעד אחורה. אחרת הדבר ממלא את המסך, והיד מתקרבת למצלמה ולא מזוהה
const ROOMY = 1.5;
function giveRoom(obj) {
  if (!obj || hard || moving || rig.position.y < 1.3) return; for (let o = obj; o; o = o.parent) if (o === camera) return; // הטלפון מוחזק ביד
  const p = obj.getWorldPosition(new THREE.Vector3()), c = camera.getWorldPosition(new THREE.Vector3()); if (c.distanceTo(p) >= ROOMY) return;
  const back = c.clone().sub(p).setY(0), h = back.length(), need = Math.sqrt(Math.max(0, ROOMY ** 2 - (c.y - p.y) ** 2)) - h; if (need < 0.05 || h < 0.05) return;
  const to = rig.position.clone().addScaledVector(back.normalize(), need); limit(to); to.y = rig.position.y; if (Math.hypot(to.x - p.x, to.z - p.z) <= h + 0.02) return; move(to, 700, false); // רק אם זה באמת מתרחק
}
// מחוות. שום דבר לא קורה רק כי היד ליד:
//  take  = לסגור את היד על הדבר.   give = לפתוח את היד מעל היעד.
//  pull  = לתפוס (אגרוף או צביטה) ולמשוך. עם יד פתוחה עובד רק משיכה ברורה ומהירה, כדי שזיהוי חלש לא יתקע
//  scrub = לקשקש הלוך ושוב. נספרות תנועות אמיתיות שמחליפות כיוון, לא רעד
const gesture = (obj, { kind = 'pull', r = 0.26, dir = null, need = 0.45, strokes = 5, live = null, hint = null, ready = null, snd = null } = {}) => new Promise(res => {
  let fin = false, at = null, k = 0, away = 0, held = 0, ex = null, sg = 0, n = 0, lx = 0, sn = 0;
  const done = () => { if (fin) return; fin = true; contact = null; hintProg = null; pend = null; live?.(1); ok(); hov.cool = performance.now() + 600; res(); };
  giveRoom(obj);
  const me = contact = { obj, r, on: false, free: true, kind, dir, step(dt, here, s) {
    const A = camera.aspect, near = here && s && (!ready || ready()) ? Math.hypot((s.x - hx) * A, s.y - hy) : 9, grip = !!hands?.grip, X = hx * A, Y = hy;
    me.near = near < r;
    if (kind === 'take' || kind === 'give') {
      const good = near < r && (kind === 'take' ? grip : !grip); held = good ? held + dt : Math.max(0, held - dt); k = near < r ? k + dt / 4 : Math.max(0, k - dt); // 4 שניות במקום: גם בלי לזהות סגירה
      me.on = near < r; hintProg = null; if (held > 0.22 || k >= 1) done(); return me.on; }
    if (kind === 'scrub') {
      if (near > r * 1.5) { away += dt; if (away > 0.6) { ex = null; me.on = false; hintProg = null; } return me.on; } away = 0; const m = Math.abs(dir?.[1]) > 0.5 ? Y : X;
      if (ex === null) { ex = lx = m; sg = 0; } const d = m - ex; if (sg === 0 ? Math.abs(d) > 0.1 : d * sg > 0) { if (!sg) sg = Math.sign(d); else ex = m; } else if (sg && -d * sg > 0.1) { sg = -sg; ex = m; n++; me.on = true; snd?.(); navigator.vibrate?.(10); }
      k += (n / strokes - k) * Math.min(1, dt * 12); if (n) live?.(Math.min(1, k)); hintProg = n ? k : null; if (n >= strokes) done(); return me.on; }
    if (!at) { if (k) { k = Math.max(0, k - dt * 1.6); live?.(k); } if (near < r) at = [X, Y]; else return false; }
    if (!here || (!grip && !me.on && near > r * 1.6)) { away += dt; if (away > 0.45) { at = null; me.on = false; hintProg = null; return false; } } else away = 0;
    if (grip && !me.grip) { at = [X, Y]; sfx.tap(); navigator.vibrate?.(18); } me.grip = grip; if (!grip) { const f = Math.min(1, dt / 0.4); at[0] += (X - at[0]) * f; at[1] += (Y - at[1]) * f; } // יד פתוחה: רק תנועה זריזה מצטברת
    const x = X - at[0], y = Y - at[1], g = dir ? x * dir[0] + y * dir[1] : Math.hypot(x, y); if (dir && g < 0) at = [X, Y]; const q = THREE.MathUtils.clamp((g - 0.05) / need, 0, 1); me.on = grip || q > 0.15; const k0 = k; k += (q - k) * Math.min(1, dt * 14);
    if (snd && (sn += Math.abs(k - k0)) > 0.25) { sn = 0; snd(); } if (me.on) live?.(k); hintProg = me.on ? k : null; if (q >= 1) done(); return me.on;
  } };
  pend = { tap: done, hint, soon: !!hint };
});
const take = (obj, o = {}) => gesture(obj, { kind: 'take', r: 0.24, hint: ['✊', 'לסגור את היד על זה'], ...o });
const give = (obj, o = {}) => gesture(obj, { kind: 'give', r: 0.26, hint: ['🖐️', 'להגיע לשם ולפתוח את היד'], ...o });
const phoneT = {}; // יעד לכל כפתור בטלפון
const phoneSpots = () => phone.spots().map(o => { const q = phoneT[o.btn] ??= { btn: o.btn, radius: 0.1, small: true, cb: () => { const f = phoneTap; if (f) f(o.btn); } }; q.obj = o; q.dwell = DWELL; q.small = o.btn !== 'answer'; return q; });
function updateTouch(dt) {
  const el = $('aim'), now = performance.now(), here = hands?.present;
  if (here) { hx = hands.px; hy = hands.py; if (!look.gyro && !(DRAG && mobile) && !moving && Math.abs(hx) > 0.8) look.yaw -= Math.sign(hx) * dt * 0.9; } // מחשב בלי חיישן סיבוב: יד בקצה המסך מסובבת
  if (contact?.free) { // מחווה: תופסים, מושכים, מקשקשים. עד שתופסים, הכול ממשיך כרגיל
    if (contact.step(dt * (window.__fast || 1), here, screenOf({ obj: contact.obj, radius: contact.r }))) { hov.t = null; hov.k = 0; el.classList.remove('on'); return; }
  } else if (contact) { // מיני־משחק
    contact.idle?.(dt * (window.__fast || 1), contact.on);
    let on = false, mv = 0, x = 0; const s = screenOf({ obj: contact.obj, radius: contact.r });
    if (here && s) { on = Math.hypot((s.x - hx) * camera.aspect, s.y - hy) < Math.max(spotR(contact) * (contact.on ? 1.6 : 1.15), Math.min(s.r, 0.55)); mv = on ? Math.hypot(hx - (contact.lx ?? hx), hy - (contact.ly ?? hy)) : 0; x = hx; contact.lx = hx; contact.ly = hy; }
    if (!on && TOUCH && look.drag) { on = true; mv = Math.max(0, look.moved - (contact.lm ?? look.moved)) / innerWidth * 2; x = look.x / innerWidth * 2 - 1; contact.lm = look.moved; } else if (!look.drag) contact.lm = undefined;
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
      const off = onTapOn(o.obj, () => done(o.id), o.radius ?? 0.7); if (o.on) taps[taps.length - 1].small = true; else if (o.off) taps[taps.length - 1].off = o.off; else if (o.bare) Object.assign(taps[taps.length - 1], { small: true, off: new THREE.Vector3(0, 0, o.id === 'film' || o.id === 'pesach' ? 0.3 : -0.3) }); if (o.obj.userData?.body && o.obj !== momWindow) taps[taps.length - 1].off = new THREE.Vector3(0, 1.15, 0);
      const floor = o.walk || (o.at && o.at.y < 0.3 && o.at), near = floor ? standAt(floor, o.obj.userData?.body && o.obj !== momWindow ? 1.45 : 1.05, () => { ok(); done(o.id); }) : null; if (o.dwell) taps[taps.length - 1].dwell = o.dwell;
      live.push(() => { unmark(m); if (lb) dropBubble(lb); off(); near?.(); });
    }
    pend = { choose: done, ids: opts.map(o => o.id), at: opts.map(o => o.at || o.walk || null), phone: onPhone };
  });
}

const choice = async (...a) => remember(await choose(...a));

// ---------- אור וזמן ביום ----------
const TIMES = {
  dusk: { bg: 0x8c6f7a, fog: 0xc99a86, hs: 0xffd9c4, hg: 0x6a4a35, hi: 1.25, sc: 0xffb070, si: 2.6, sky: 0xffffff, sun: 1, lamp: 1, win: 1.6, sp: [-10, 4, -2], rot: Math.PI },
  evening: { bg: 0x3a3f5c, fog: 0x4a4a66, hs: 0x9aa6d6, hg: 0x3a3040, hi: 0.75, sc: 0x8a90c0, si: 0.6, sky: 0x7d84b4, sun: 0, lamp: 1, win: 2.2, sp: [-10, 6, -2], rot: Math.PI },
  night: { bg: 0x0d1020, fog: 0x10142a, hs: 0x5a6aa0, hg: 0x101018, hi: 0.42, sc: 0x6070a0, si: 0.18, sky: 0x1e2440, sun: 0, lamp: 0.3, win: 2.5, sp: [-6, 10, 2], rot: Math.PI },
  dark: { bg: 0x05060c, fog: 0x06070e, hs: 0x2a3050, hg: 0x05050a, hi: 0.08, sc: 0x303860, si: 0.04, sky: 0x0b0e1a, sun: 0, lamp: 0, win: 0.6, sp: [-6, 10, 2], rot: Math.PI },
  dawn: { bg: 0xc9b4c0, fog: 0xe0c4b8, hs: 0xffe6d8, hg: 0x7a6a60, hi: 1.1, sc: 0xffd0a0, si: 1.8, sky: 0xffeeee, sun: 0, lamp: 0, win: 0.4, sp: [10, 4, 2], rot: 0 },
  noon: { bg: 0xf0dcc0, fog: 0xf2e2c8, hs: 0xfff4e4, hg: 0x8a7860, hi: 1.5, sc: 0xffe8c8, si: 2.4, sky: 0xfff0dc, sun: 0, lamp: 0, win: 0, sp: [-6, 10, 3], rot: Math.PI },
  day: { bg: 0xa9c4e0, fog: 0xcfdbe6, hs: 0xffffff, hg: 0x8a8070, hi: 1.4, sc: 0xfff0dc, si: 2.3, sky: 0xc4d8ff, sun: 0, lamp: 0, win: 0, sp: [5, 10, 3], rot: 0 },
};
// אור סביבה: כדור שמיים קטן בצבעי השעה, מאיר את העץ מכל הכיוונים. נבנה פעם אחת לכל שעה
const pmrem = new THREE.PMREMGenerator(renderer), envs = {};
function envOf(k) { if (envs[k]) return envs[k]; const T = TIMES[k], s = new THREE.Scene(), a = new THREE.Color(T.hs), g = new THREE.Color(T.hg), w = new THREE.Color(T.sc), L = Math.max(0.05, T.hi);
  const m = new THREE.ShaderMaterial({ side: THREE.BackSide, uniforms: { a: { value: a.multiplyScalar(0.75 * L) }, g: { value: g.multiplyScalar(0.6 * L) }, w: { value: w.multiplyScalar(T.si) }, d: { value: new THREE.Vector3(...T.sp).normalize() } }, vertexShader: 'varying vec3 v;void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 v;uniform vec3 a,g,w,d;void main(){vec3 n=normalize(v);float s=max(0.,dot(n,normalize(d*vec3(1.,.6,1.))));gl_FragColor=vec4(mix(g,a,smoothstep(-.25,.35,n.y))+w*(pow(s,3.)*.35+pow(s,40.)*2.2),1.);}' });
  s.add(new THREE.Mesh(new THREE.SphereGeometry(5, 24, 16), m)); return (envs[k] = pmrem.fromScene(s, 0, 0.1, 20).texture); }
let live = false, last30 = 0, timeKey = 'dusk', lampK = 1; const sunDir = new THREE.Vector3(-10, 4, -2).normalize().multiplyScalar(25);
function setTime(k) {
  const T = TIMES[k]; timeKey = k; if (!LITE) { scene.environment = envOf(k); scene.environmentIntensity = 0.55; } scene.background.set(T.bg); scene.fog.color.set(T.fog);
  { const n = k === 'night' || k === 'dark' ? 0.2 : k === 'evening' ? 0.26 : k === 'dusk' || k === 'dawn' ? 0.13 : 0.05, c = new THREE.Color(T.sc); peopleFill.value.set(c.r * 0.9 + 0.1, c.g * 0.9 + 0.1, c.b * 0.9 + 0.12, n); } W.hemi.color.set(T.hs); W.hemi.groundColor.set(T.hg); W.hemi.intensity = T.hi * (LITE ? 1.7 : 0.72); W.sun.color.set(T.sc); W.sun.intensity = T.si; sunDir.set(...T.sp).normalize().multiplyScalar(25);
  W.sky.material.color.set(T.sky); W.seaFar.material.color.set(0x6d8f8f).multiply(W.sky.material.color); W.sky.rotation.y = T.rot; W.sunS.visible = W.sunD.visible = W.shimmer.visible = !!T.sun;
  W.clouds.forEach(c => { c.material.color.set(T.sky); c.material.emissive.set(T.sky).multiplyScalar(0.42); });
  W.puddles.visible = k === 'night' || k === 'dark' || k === 'dawn'; W.seaNear.material.color.copy(W.seaFar.material.color);
  lampK = T.lamp; W.winLight.intensity = T.win; W.winGlow.visible = T.win > 0.3;
  dust.visible = k === 'dusk' || k === 'dawn' || k === 'noon';
  stars.visible = k === 'night' || k === 'dark' || k === 'evening'; stars.children[0].material.opacity = k === 'evening' ? 0.35 : 0.85;
}
function setPlace(k) { place = k; still = k === 'living'; hard = false; eyeY = 1.74; W.yard.visible = k === 'yard'; W.seaFar.visible = W.shimmer.userData.near = k !== 'beach'; if (k === 'beach') W.shimmer.visible = false; shop.g.visible = k === 'shop'; living.g.visible = k === 'living'; beach.g.visible = k === 'beach'; cem.g.visible = k === 'cem'; setSea(k === 'beach' ? 1.6 : (k === 'shop' || k === 'living') ? 0.2 : k === 'cem' ? 0.15 : 1); }

// ---------- הדמויות ----------
const cast = {};
function person(k, pos) { if (!cast[k]) { cast[k] = makePerson(k); scene.add(cast[k]); } const p = cast[k]; p.visible = true; p.userData.key = k; if (pos) p.position.copy(pos); Object.assign(p.userData, { walk: 0, talk: 0, wave: 0, work: 0, reach: 0, sit: 0, push: 0, mood: null, tilt: 0, last: null }); return p; }
function clearCast() { for (const k in cast) cast[k].visible = false; for (const b of [...bubbles]) dropBubble(b); markers.forEach(unmark); taps = []; }

// ---------- מצב הסיפור ----------
const S = { why: [], lines: [], pings: 0, notes: [], plank: null, memories: [], heardPesach: null, ink: null, met: [], mom: null, yosef: null, nadav: null, dana: null, alone: false, pencil: null, boat: null, line: null };
const has = k => S.met.includes(k);
const AT = () => ['19:00', '21:30'][S.met.length - 1];
const NAMES = { mom: 'אמא', yosef: 'יוסף', nadav: 'נדב', dana: 'דנה' };
const PLACE = { mom: 'המדרגות בחצר, עם אמא', yosef: 'הנגרייה של יוסף', nadav: 'המסעדה של נדב, על החוף', dana: 'החוף, שיחה עם דנה' };
let started = false;

// ---------- המשחק: משימה, חיפוש, התקדמות ----------
// אבא השאיר 8 משפטים בעיפרון, חבויים במקומות. כל אחד שנמצא נשמע בקולו ומוסיף צלע לסירה שבפינה. 5 פותחים שורה סודית
const DAD_LINE = 'ידיים טובות, לב פתוח, ומנורה דלוקה עד שכולם חוזרים.', DAD_NEED = 5;
const last = () => S.met[S.met.length - 1];
const NOTES = [
  { id: 'door', where: 'בבית', t: 'אורי, בן 12. עד הכתף שלי.', p: [-2.84, 1.45, -0.12], when: () => place === 'living' && living.coatOn },
  { id: 'blue', where: 'בארגז של אבא', t: 'צבעתי כחול. אורי בחר.', p: [-1.5, 0.74, -2.9], when: () => place === 'yard' && chest.open && chest.g.visible },
  { id: 'lamp', where: 'ליד המנורה', t: 'המנורה נשארת דלוקה עד שאורי חוזר.', p: [1.86, 1.5, -4.9], when: () => place === 'yard' && boat.visible && timeKey !== 'dark' && !truck.g.visible && (!shed.visible || shed.userData.k > 0.6) }, // בתוך הסככה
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
  S.notes.push(n.id); keep('notes', n.id); sfx.paper(); setTimeout(sfx.ok, 180); n.g.visible = false; drawHud(true);
  const b = bubble(n.t, {}); b.userData.owner = n.s; b.userData.h = 0.1; scene.add(b); addBubble(b); hov.cool = performance.now() + 3200;
  const d = await speak('avner', n.t, { obj: n.s }), c = S.notes.length;
  setTimeout(() => { dropBubble(b); if (c === DAD_NEED) toast('✨', 'נפתחה שורה סודית למצבה');  }, Math.max(d + 400, 2600) / (window.__fast || 1));
}
// ---------- הארגז הנעול. נפתח רק למי שסופר מה יש בחצר: מדרגות, חולצות, עציצים ----------
const chest = buildChest(); chest.g.position.set(-1.5, 0, -3.2); W.yard.add(chest.g); shadowAll(chest.g);
// שלושה חפצים אישיים: המברג (בארגז), בקבוק בירה (בסדנה), ומפת העולם (בסככה)
const driver = buildDriver(); driver.position.set(0.2, 0.555, 0.06); driver.rotation.z = Math.PI / 2; chest.g.add(driver);
const beer = buildBottle(); beer.g.position.set(-0.62, 0, -3.28); W.yard.add(beer.g); shadowAll(beer.g);
const wmap = buildMap(); wmap.g.position.set(1.62, 0, -3.35); wmap.g.rotation.y = -0.6; W.yard.add(wmap.g); shadowAll(wmap.g);
const MAPLINES = { shore: 'כאן היינו כולנו. אמא על החוף, ואתה בונה לה ארמון.', friends: 'כאן עם החברים. בירה, וצחוק, ושום דבר מעבר.', dream: 'לכאן רציתי להפליג. איתך.' };
const ALLDONE = 'כשעושים משהו, עושים אותו עד הסוף. וכמו שצריך.';
chest.lock.position.set(-1.1, 1.08, 0.1); shed.userData.doors[1].add(chest.lock); shadowAll(shed);
const DIALS = chest.dials.map((d, i) => ({ obj: d.f, radius: 0.12, dwell: 0.55, small: true, note: true, ring: true, cb: () => turnDial(i) }));
let chestT = 0, chestSaid = 0, chestHelp = 0;
const chestNear = () => place === 'yard' && shed.visible && !chest.open && started && !moving && (!contact || contact.free) && !phoneTap && !document.body.classList.contains('memory') && timeKey !== 'dark' && Math.hypot(rig.position.x - chest.lock.getWorldPosition(lockAt).x, rig.position.z - lockAt.z) < 2.7;
const nearDial = (x, y) => (chestNear() && (hands?.fingers || 0) > 1) || extras().some(d => { const q = screenOf(d); return q && Math.hypot((q.x - x) * camera.aspect, q.y - y) < (DIALS.includes(d) ? 0.45 : 0.3); }); // ליד הארגז היד לא מזמינה הליכה
async function turnDial(i) {
  auto = null; knock(); navigator.vibrate?.(18); chestT = 0; hov.cool = performance.now() + 350; if (!chest.turn(i)) return;
  await openChest();
}
async function openChest() {
  chest.open = true; sfx.ok(); noise(0.7, 420, 0.08, 1.2); navigator.vibrate?.([40, 50, 120]); hov.cool = performance.now() + 1500; noise(1.6, 260, 0.1, 0.7); await tween(1600, e => shed.userData.open(e)); tween(900, e => chest.swing(e)); toast('🔓', 'הסככה של אבא נפתחה');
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
  slot.tries++; slot.cool = now + 1400; const g = chest.lock, r0 = g.rotation.z; setTimeout(() => { noise(0.18, 180, 0.14, 1); navigator.vibrate?.([30, 40, 30, 40, 30]); tween(700, (e, k) => { g.rotation.z = r0 + Math.sin(k * 26) * 0.06 * (1 - k); }).then(() => { g.rotation.z = r0; chest.clear(slot.tries >= 2); slot.i = Math.max(0, chest.kept.indexOf(false)); }); }, 350);
}
function updateChest(dt) { if (chest.open && shed.userData.k === 1) chest.lock.visible = false; // המנעול הוסר, ולא מסתיר את המפה
  if (chestNear() && !TOUCH && hands) { chestHand(dt); if (!slot.told && chestT > 7 && !slot.i && !slot.k) { slot.told = true; toast('🖐️', 'להראות למנעול מספר, עם האצבעות', true); } }
  if (!chestNear()) return; chestT += dt * (window.__fast || 1); if (!stuck() && !pend?.chest) pendT = performance.now(); // מי שעסוק בארגז לא תקוע
  // עזרה שמתגברת: מה סופרים, ואחר כך גלגל אחרי גלגל נעצר לבד על המספר הנכון. אי אפשר להיתקע כאן
  chestHelp += dt * (window.__fast || 1); if (chestSaid < 1 && chestHelp > 30) { chestSaid = 1; toast('🔢', 'לספור בחצר: מדרגות, חולצות, עציצים', true); }
  for (const [n, at] of [[2, 70], [3, 100], [4, 130]]) if (chestSaid === n - 1 && chestHelp > at) { chestSaid = n; const k = chest.kept.indexOf(false); if (k < 0) break; chest.kept[k] = true; chest.set(k, CODE[k][1]); knock(); while (slot.i < 3 && chest.kept[slot.i]) slot.i++; if (chest.right()) openChest(); } }
const extras = () => [...NOTES.filter(noteOpen).map(n => n.tg), ...(chestNear() && TOUCH ? DIALS : [])];
function updateNotes(dt, t) {
  for (const n of NOTES) { if (!n.s) return; const inPlace = n.when(), open = noteOpen(n); n.s.visible = inPlace; n.g.visible = inPlace && !S.notes.includes(n.id); if (n.g.visible) n.g.material.opacity = 0.18 + 0.4 * Math.pow(Math.max(0, Math.sin(t * 1.6 + n.p[0])), 4); }
}
// הסירה בפינה: צלע לכל משפט שנמצא. לידה: מה עושים עכשיו
let hudEnd = 0; // מופיע כשמשהו משתנה או כשנתקעים, ונעלם
function drawHud(pop) { const n = S.notes.length; let r = ''; for (let i = 0; i < 8; i++) { const x = 20 + i * 11.5, h = 20 - Math.abs(i - 3.5) * 2.2; r += `<path d="M${x} 13 q-3 ${h / 2} 0 ${h}" class="${i < n ? 'on' : ''}"/>`; } $('hud-boat').innerHTML = `<svg viewBox="0 0 120 44"><path class="hull" d="M6 11 Q14 38 40 38 H84 Q106 38 115 9 Q60 17 6 11Z"/>${r}</svg><b>${n}/8</b>`; hudEnd = performance.now() + (pop ? 4500 : 5500); if (pop) { $('hud-boat').classList.remove('pop'); void $('hud-boat').offsetWidth; $('hud-boat').classList.add('pop'); } }
function setGoal(t) { $('hud-goal').textContent = t; if (t) drawHud(); }
async function mission(title, text) { const el = $('mission'); $('mission-t').textContent = title; $('mission-x').textContent = text; el.classList.add('on'); sfx.ok(); await tapOrTime(readMs(text)); el.classList.remove('on'); await sleep(500); }
const REMEMBER = { sail: 'אמא תזכור שהזמנת אותה לעלות', stay: 'אמא תזכור שנשארת איתה', sand: 'יוסף יזכור שנתת לקרש שעה', pocket: 'הבלוק של אבא איתך עכשיו', sold: 'נדב סומך על לחיצת היד', wait: 'נדב יחכה עד הבוקר', defend: 'דנה תזכור שהתגוננת', listen: 'דנה תזכור שהקשבת' };
// שורה אפשרית לאבן: מה ששיחה אחת לימדה על אבא. בסוף בוחרים מביניהן מה לחרוט
// השאלה שמושכת את כל הסיפור: למה הסירה לא ירדה למים? לכל אחד יש תשובה אחרת, ובכל משחק שומעים רק 2 מתוך 4
const WHYNOT = { mom: 'כי אמא לא יודעת לשחות', yosef: 'כי הוא אהב לבנות, לא לשוט', nadav: 'כי הוא שמר אותה בשבילי, אם אפול', dana: 'כי הוא חיכה שאבוא לדחוף' }, WHOSE = { mom: 'אמא', yosef: 'יוסף', nadav: 'נדב', dana: 'דנה' };
// המדף: מה שהתגלה בכל המשחקים נשמר במכשיר
const SHELF = { why: [], ends: [], notes: [], runs: 0 }; try { Object.assign(SHELF, JSON.parse(localStorage.getItem('uri-shelf') || '{}')); } catch (e) { }
const keep = (k, v) => { if (v !== undefined && !SHELF[k].includes(v)) SHELF[k].push(v); try { localStorage.setItem('uri-shelf', JSON.stringify(SHELF)); } catch (e) { } };
const gotLine = async k => { S.lines.push(k); const got = k !== 'dana' || S.dana === 'listen'; if (got) { S.why.push(k); keep('why', k); } await mission(got ? 'למה לא ירדה למים? ' + WHYNOT[k] + '.' : 'למה לא ירדה למים? דנה ידעה, ולא הקשבתי.', PHRASE[k][S[k]]); };
const remember = k => { if (REMEMBER[k]) setTimeout(() => toast('🧭', REMEMBER[k]), 600); return k; };


// הטלפון: פתק נכתב אות אחר אות
async function typeNote(text, o = {}) { const n = { text: '', draft: true, ...o }; phone.notes.push(n); for (let i = 1; i <= text.length; i++) { n.text = text.slice(0, i); if (i % 2 === 0 || i === text.length) phone.draw(); await sleep(38); } return n; }
function addNote(time, text) { phone.time = time; phone.notes.push({ text: time + '  ' + text }); phone.draw(); }

// =====================================================================
//                                התסריט
// =====================================================================
async function opening() {
  setTime('dusk'); setPlace('yard'); still = true; rig.position.set(0.05, 2.15, 0.6); aim(new THREE.Vector3(-20, 1.6, -9));
  await unfade(); await sleep(500);
  await move(new THREE.Vector3(-0.3, 1.75, 0.3), 1300); await move(SIT, 1100, false); sfx.rustle(); // יוצא מהבית ומתיישב על המדרגות
  await sleep(1500);
  vibrate(true); await sleep(900);
  phone.mode = 'call'; phone.who = 'מאיר'; phone.sub = 'חרט מצבות · שיחה נכנסת'; phone.time = '18:30'; phone.draw(); phone.raise();
  await answerCall(); vibrate(false); phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
  await voice('מאיר', 'אני חורט מחר את המצבה של אבא שלך.');
  await voice('מאיר', 'חסרה לי שורה אחת. עד 8:00 בבוקר.');
  phone.mode = 'notes'; addNote('18:30', 'שורה אחת למצבה של אבא, עד 8:00.');
  for (const d of ['אב ובעל אהוב.', 'איש משפחה.']) { // שורות שמתאימות לכולם. מוחקים
    const n = await typeNote(d, { deletable: true }); await sleep(300);
    await gesture(phone.at('draft'), { kind: 'scrub', r: 0.36, strokes: d === 'איש משפחה.' ? 4 : 5, ready: () => phone.up > 0.9, snd: () => sfx.paper(), hint: ['✍️', 'סתמי מדי. לקשקש על המשפט'], live: k => { n.scrib = k; phone.draw(); } }); n.struck = true; n.deletable = false; phone.draw(); await sleep(300);
  }
  phone.lower(); await sleep(300);
  await mission('עד 8:00 בבוקר צריך שורה לאבן. ומה כותבים, אם לא יודעים', 'למה הסירה אף פעם לא ירדה למים?'); setGoal('לגלות למה הסירה לא ירדה למים');
  const mom = person('mom', new THREE.Vector3(0.25, 0.62, 0.72));
  await walk(mom, [new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.95, 0, -1.9)], 1.3);
  face(mom, rig.position); if (!look.gyro) aim(mom.position.clone().setY(1.3));
  await say(mom, 'חיממתי לך מרק קובה. תאכל משהו.');
  await say(mom, 'נדב רוצה לקנות את הסירה. המשאית באה ב־7:00 בבוקר.');
  walk(mom, [new THREE.Vector3(1.1, 0, -0.6), new THREE.Vector3(0.85, 0.21, 0.2), new THREE.Vector3(0.55, 0.42, 0.45), new THREE.Vector3(0.25, 0.62, 0.72)], 1.2).then(() => { mom.visible = false; momWindow.visible = true; });
  if (ROOM) { still = false; await goTo(new THREE.Vector3(0.2, 0, -2.0), { r: 1.0 }); }
  else { await tapOnce(chest.lock, 2.0); await move(LOCKVIEW); still = false; }
  await chestTask();
}
// הסככה נעולה. בפנים הסירה, והארגז של אבא עם הפנס. בלעדיו אי אפשר לקרוא בלילה מה אבא כתב בתוך הסירה
async function chestTask() {
  if (!chest.open) {
    if (!look.gyro) aim(chest.lock.getWorldPosition(lockAt), -0.25);
    setGoal('לפתוח את הסככה של אבא'); await mission('הסככה של אבא', 'נעולה. הסירה בפנים, והמספרים בחצר.');
    if (!chest.open) await goTo(new THREE.Vector3(0, 0, -1.15), { r: 0.6 });
    if (!look.gyro) aim(chest.lock.getWorldPosition(lockAt), -0.3);
    await new Promise(r => { const me = pend = { tap: () => { chest.set(0, 3); chest.set(1, 4); chest.set(2, 2); openChest(); }, hint: ['🔢', 'כמה מדרגות? כמה חולצות? כמה עציצים?'], chest: true }, iv = setInterval(() => { if (chest.open) { clearInterval(iv); if (pend === me) pend = null; r(); } }, 150); });
    await sleep(1900); if (!look.gyro) aim(boat.position.clone().setY(0.6), -0.3); await sleep(2200); // הסירה מתגלה
  }
  if (S.torch) return; if (!look.gyro) aim(chest.g.position.clone().setY(0.55), -0.4);
  await take(chest.torch, { r: 0.3, hint: ['✊', 'לסגור את היד על הפנס'] }); chest.torch.removeFromParent(); S.torch = true; sfx.tap(); holdItem(chest.torch, { len: 0.24 }); torch.intensity = 5; await sleep(1500); torch.intensity = 0; dropItem();
  toast('🔦', 'הפנס של אבא. הוא יעזור בלילה');
  await sleep(900); await takeDriver();
  setGoal('המפה של אבא'); if (!look.gyro) aim(wmap.g.position.clone().setY(1.15), -0.2);
  await mission('המפה של אבא', 'סיכות אדומות. לאן הוא הלך, ועם מי.');
  const pin = await choose(wmap.pins.map(p => ({ id: p.id, obj: p.obj, bare: true, off: new THREE.Vector3(), radius: 0.07 }))); await dad(MAPLINES[pin]);
}
async function takeDriver() {
  if (S.driver) return; if (!look.gyro) aim(chest.g.position.clone().setY(0.55), -0.4);
  await take(driver, { r: 0.3, hint: ['✊', 'לקחת גם את המברג של אבא'] }); driver.removeFromParent(); S.driver = true; sfx.tap(); holdItem(driver, { len: 0.2 }); toast('🪛', 'המברג שאבא השאיר לך'); await sleep(1800); dropItem();
}

// ארבעה כיוונים בחצר: יוסף בשער הצפוני, נדב בשער לחוף, אמא בחלון, הטלפון של דנה על המדרגה
let danaPhone;
let traceG = null; let soldSign = null; const traces = () => { soldSign?.removeFromParent(); traceG = yardTraces(W, S, traceG); soldSign = traceG.userData.sign || null; if (soldSign) boat.attach(soldSign); }; // הבחירות נשארות בחצר
async function pickVisit() {
  traces(); setPlace('yard'); shed.userData.open(chest.open ? 1 : 0); rig.position.copy(STAND);
  const opts = [];
  if (!has('yosef')) { const p = person('yosef', W.spots.yosef); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'yosef', obj: p, walk: new THREE.Vector3(2.9, 0, -8.9), at: W.spots.yosef, r: 0.55, mh: 2.4, h: 2.15, t: 'יוסף?', radius: 0.9 }); }
  if (!has('nadav')) { const p = person('nadav', W.spots.nadav); face(p, rig.position); p.userData.wave = 1; opts.push({ id: 'nadav', obj: p, walk: new THREE.Vector3(-6.0, 0, -3.9), at: W.spots.nadav, r: 0.55, mh: 2.5, h: 2.3, t: 'נדב?', radius: 0.9 }); }
  if (!has('mom')) { momWindow.visible = true; opts.push({ id: 'mom', obj: momWindow, at: new THREE.Vector3(2.25, 0, 0.45), r: 0.6, mh: 2.35, h: 0.6, t: 'אמא?', radius: 0.8 }); }
  if (!has('dana')) { danaPhone.visible = true; opts.push({ id: 'dana', obj: danaPhone, walk: new THREE.Vector3(W.spots.dana.x, 0, -0.1), at: W.spots.dana.clone().setY(0.63), r: 0.25, mh: 0.4, h: 0.25, t: 'דנה?', radius: 0.4 }); }
  setGoal(S.met.length ? 'לשאול עוד אחד: למה היא לא ירדה למים?' : 'לשאול מישהו: למה היא לא ירדה למים?');
  const k = await choose(opts);
  S.met.push(k); setGoal('לגלות למה הסירה לא ירדה למים');
  await fade(AT() + ' · ' + PLACE[k]);
  clearCast(); momWindow.visible = false; danaPhone.visible = false;
  await VISIT[k]();
}

// 4 שיחות. בכל אחת פעולה אחת של הידיים שמספרת מי אבא היה, וכמעט בלי דיבור
const VISIT = {
  // אמא: לוקחים מהחבל את החולצות של אבא ונותנים לה. חגורת הצלה מונחת על הכיסא
  async mom() {
    setPlace('yard'); setTime(S.met.length === 1 ? 'dusk' : 'evening'); lampK = 2.2; rig.position.set(3.2, 1.74, -3.9);
    const mom = person('mom', new THREE.Vector3(5.5, 0, -2.45)); face(mom, rig.position);
    const vest = new THREE.Group(); vest.add(makeProp('vest')); vest.position.set(6.2, 1.15, -5.3); vest.rotation.y = -Math.PI / 2 + 0.25; W.yard.add(vest);
    const col = [0x6b8fb5, 0xd9d2c0, 0x8a6a4c, 0x4f6f5a], pile = new THREE.Group(), line = col.map((c, i) => { const m = makeProp('shirt', c); m.position.set(6.3, 1.42, W.laundry[i].position.z); m.rotation.y = -Math.PI / 2; W.yard.add(m); return m; });
    W.laundry.forEach(o => (o.visible = false)); // אותן חולצות, עכשיו בגרסה שאפשר לתפוס
    pile.position.set(0, 1.05, 0.34); mom.add(pile);
    vest.visible = false; aim(new THREE.Vector3(6.3, 1.25, -3.9)); await unfade();
    await say(mom, 'החולצות של אבא. תעזור לי להוריד?'); mom.userData.reach = 3;
    const say_ = ['אני לא יודעת לשחות. אף פעם לא למדתי.', 'אבא אמר: יוצאים לים שנינו, או לא יוצאים בכלל.'];
    const shirt = async i => { const m = line[i]; await gesture(m, { r: 0.24, dir: [0, -1], need: 0.22, hint: ['✊', 'לתפוס חולצה ולמשוך למטה'], live: k => { m.position.y = 1.42 - 0.12 * k; m.rotation.z = 0.25 * k; } }); sfx.rustle(); const p0 = m.position.clone(), to = pile.getWorldPosition(new THREE.Vector3()); await tween(420, e => { m.position.lerpVectors(p0, to, e); m.scale.setScalar(1 - 0.4 * e); }); W.yard.remove(m); pile.add(box(0.34, 0.05, 0.26, new THREE.MeshLambertMaterial({ color: col[i] }), [0, i * 0.052, 0], 1.03)); sfx.paper(); };
    for (let i = 0; i < 2; i++) { await shirt(i); await say(mom, say_[i]); }
    vest.visible = true; face(mom, vest.position); await sleep(500); await say(mom, 'הוא קנה לי את זה. לפני 19 שנה.'); face(mom, rig.position);
    // לבחור במעשה: לתת לה את חגורת ההצלה, או להמשיך לקפל איתה
    const k = await choose([{ id: 'sail', obj: vest, h: 0.4, t: 'לתת לה את חגורת ההצלה', radius: 0.35 }, { id: 'stay', obj: line[2], h: 0.4, t: 'להמשיך לקפל איתה', radius: 0.35 }]);
    S.mom = remember(k);
    if (k === 'sail') { const p0 = vest.position.clone(), to = pile.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.25, 0)); sfx.rustle(); await tween(700, e => vest.position.lerpVectors(p0, to, e)); await say(mom, 'בגילי?'); face(mom, boat.position); await sleep(1300); }
    else { await shirt(2); await shirt(3); await say(mom, 'ככה הוא היה יושב איתי. עושה משהו עם הידיים, ולא אומר מילה.'); }
    await gotLine('mom'); W.yard.remove(vest, ...line); W.laundry.forEach(o => (o.visible = true)); mom.remove(pile); mom.userData.reach = 0;
  },

  // יוסף: הקרש של אבא. מוצאים ביד את המקומות המחוספסים ומשייפים
  async yosef() {
    setPlace('shop'); rig.position.copy(shop.spot);
    const y = person('yosef', shop.yosefAt); face(y, rig.position); aim(new THREE.Vector3(0.3, 1.1, -1.4), -0.3); await unfade();
    await say(y, 'הסירה מוכנה כבר 8 שנים. הוא לא רצה לשוט.');
    await say(y, 'הוא רצה את 6 עד 8 בערב. שהידיים יעבדו והראש ישתוק.');
    await say(y, 'את הקרש הזה הוא לא גמר.');
    S.yosef = await choice([
      { id: 'sand', obj: shop.plank, h: 0.12, t: 'לגמור לו את הקרש', radius: 0.45 },
      { id: 'pocket', obj: shop.block, h: 0.1, t: 'לקחת את הבלוק ולמהר', radius: 0.3 },
    ]);
    if (S.yosef === 'sand') {
      const base = new THREE.Color(0x9c7a58), smooth = new THREE.Color(0xe8c99a); shop.block.position.set(-0.1, 1.01, -1.2); y.userData.work = 0;
      const rough = [-0.42, 0.3, -0.12, 0.44, 0.08].map(x => { const r = new THREE.Mesh(new THREE.CircleGeometry(0.085, 9), new THREE.MeshStandardMaterial({ color: 0x4f3a28, roughness: 1, transparent: true, opacity: 0.85 })); r.rotation.x = -Math.PI / 2; r.position.set(x, 0.024, 0.01); shop.plank.add(r); return r; });
      for (const [i, r] of rough.entries()) { await gesture(r, { kind: 'scrub', r: 0.3, strokes: 5, snd: () => sfx.sand(), hint: ['🤚', 'לשייף הלוך ושוב'], live: k => { r.material.opacity = 0.85 * (1 - k); shop.block.position.x = THREE.MathUtils.clamp(shop.plank.position.x + r.position.x + Math.sin(k * 30) * 0.06, -0.8, 0.7); } }); shop.plank.remove(r); shop.plank.material.color.lerpColors(base, smooth, (i + 1) / 5); }
      await fade('שעה ורבע אחר כך'); await sleep(300); await unfade(); await say(y, 'עכשיו אתה מבין אותו.');
    } else {
      const b0 = shop.block.position.clone(), to = rig.position.clone().add(new THREE.Vector3(0, -1, 0)); await tween(700, k => shop.block.position.lerpVectors(b0, to, k)); shop.block.visible = false;
      await say(y, 'קח. הוא היה ממהר כמוך, עד שהתחיל לבנות.');
    }
    await gotLine('yosef');
  },

  // נדב: ללחוץ יד על העסקה, או לקחת את המפית שאבא כתב עליה
  async nadav() {
    setPlace('beach'); still = true; rig.position.copy(beach.table);
    const n = person('nadav', beach.nadavAt.clone()); face(n, rig.position); aim(beach.nadavAt.clone().setY(1.1), -0.15); await unfade();
    await say(n, 'לפני 3 שנים אבא שלך בא לפה, ושאל כמה הסירה שווה.');
    await say(n, 'אמרתי 45,000. הוא רשם על מפית. לא בשבילו. בשבילך, אם תיפול.');
    await say(n, 'ההצעה עומדת. סגרנו?'); n.userData.reach = 2; await sleep(500);
    const hand = new THREE.Object3D(); hand.position.set(0.2, 1.1, 0.45); n.add(hand);
    S.nadav = await choice([{ id: 'sold', obj: hand, h: 0.25, t: 'ללחוץ לו את היד', radius: 0.4 }, { id: 'wait', obj: beach.napkin, h: 0.1, t: 'לקחת את המפית', radius: 0.3 }]);
    if (S.nadav === 'sold') { await gesture(hand, { kind: 'scrub', r: 0.4, dir: [0, 1], strokes: 4, snd: () => sfx.tap(), hint: ['🤝', 'ללחוץ: למעלה ולמטה'] }); n.userData.reach = 0; await say(n, 'סגרנו. המשאית ב־7:00.'); }
    else { n.userData.reach = 0; beach.napkin.visible = false; sfx.paper(); await say(n, 'קח אותה. אבל תחליט עד הבוקר.'); beach.napkin.visible = true; }
    n.remove(hand); await gotLine('nadav');
  },

  // דנה: היא מספרת משהו חשוב, והעבודה לא מפסיקה לצפצף. מי שעונה לעבודה, מפספס אותה. אין שאלה ואין תפריט
  async dana() {
    setPlace('beach'); rig.position.set(9.7, beach.shore.y, 2.2); aim(new THREE.Vector3(-20, 1.4, 0), -0.14); await unfade();
    phone.mode = 'call'; phone.who = 'דנה'; phone.sub = 'מחייג…'; phone.buttons = []; phone.draw(); phone.raise(); await sleep(1800); phone.mode = 'talk'; phone.sub = 'בשיחה'; phone.draw();
    await voice('דנה', 'סיפרתי לך למה הסירה עדיין בחצר. בפסח. לא הקשבת.');
    S.pings = 0; const stop = workPings(); await sleep(900);
    await voice('דנה', 'יצאתי לאבא שלך, ושאלתי אותו מתי הוא מוריד אותה לים.');
    await sleep(900); await voice('דנה', 'הוא הסתכל עליה הרבה זמן.'); await sleep(900);
    const missed = S.pings > 0;
    if (missed) { stop(); await cam('· · ·', 'voice', 'דנה'); await sleep(500); await voice('דנה', 'ענית להם עכשיו, נכון? לא משנה.'); }
    else { await voice('דנה', 'ואז הוא אמר: כשאורי יבוא לדחוף.'); stop(); await sleep(700); await voice('דנה', 'תודה שהקשבת הפעם.'); }
    S.dana = missed ? 'defend' : 'listen'; phone.lower(); await sleep(400);
    toast(missed ? '📵' : '👂', missed ? 'ענית לעבודה, ולא שמעת מה אבא אמר' : 'לא ענית לעבודה. שמעת מה אבא אמר'); await sleep(1800);
    await gotLine('dana');
  },
};
// הודעות מהעבודה קופצות סביב הטלפון ומחלישות את הקול של דנה. הן נעלמות לבד. מצביעים עליהן רגע? עניתם
function workPings() {
  const TX = ['הלקוח מחכה!', 'אורי? זה דחוף', 'איפה הסלוגן?', 'עוד גרסה אחת?', '3 הודעות חדשות']; let i = 0, on = true; const live = new Set(), duck = () => { if (ac) voBus().gain.setTargetAtTime(Math.max(0.3, 1 - 0.28 * live.size), ac.currentTime, 0.1); };
  const add = () => { if (!on) return; const t = TX[i % TX.length], c = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.075), new THREE.MeshBasicMaterial({ transparent: true, depthTest: false, map: canvasTex(384, 144, x => { x.fillStyle = 'rgba(250,250,252,.96)'; x.beginPath(); x.roundRect(4, 4, 376, 136, 34); x.fill(); x.fillStyle = '#2f7de1'; x.beginPath(); x.arc(326, 72, 34, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '700 40px Heebo'; x.textAlign = 'center'; x.fillText('!', 326, 87); x.direction = 'rtl'; x.fillStyle = '#20242c'; x.textAlign = 'right'; x.font = '600 38px Heebo'; x.fillText(t, 276, 86); }) }));
    const w = Math.min(0.24, 0.3 * camera.aspect); c.position.set((i % 2 ? 1 : -1) * w, [0.09, -0.02, 0.13, -0.1][i % 4], -0.55); c.renderOrder = 42; i++; camera.add(c); live.add(c); duck(); tone(760, 760, 0.06, 0.03); navigator.vibrate?.(40);
    const off = onTapOn(c, () => { S.pings++; gone(); tone(520, 780, 0.12, 0.03); }, 0.09, 1.1), gone = () => { if (!live.delete(c)) return; off(); clearTimeout(to); camera.remove(c); c.material.map.dispose(); c.material.dispose(); duck(); }, to = setTimeout(gone, 4200); c.userData.gone = gone; };
  add(); const iv = setInterval(add, 1700); return () => { on = false; clearInterval(iv); for (const c of [...live]) c.userData.gone(); };
}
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
function memoryLook(on) { document.body.classList.toggle('memory', on); W.shed.visible = beer.g.visible = wmap.g.visible = !on; } // בילדות אין עדיין סככה
async function enterMemory(caption, narr = '') { await fade(caption, narr); clearCast(); torch.intensity = 0; phone.lower(); phone.g.visible = false; pencilBoard.visible = false; memoryLook(true); stars.visible = false; }
const boardX = () => camera.aspect < 0.8 ? 0.95 : 0.3; // במסך צר מתרחקים, כדי שהשורות לא ייחתכו
async function backToBoat() {
  await fade(); clearCast(); memoryLook(false); frame.g.visible = false; boat.visible = true; pesach.g.visible = false;
  setPlace('yard'); still = hard = true; setTime('dark'); rig.position.set(boardX(), 1.0, -4.2); aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  phone.g.visible = false; torch.intensity = 9; pencilBoard.visible = true;
  await unfade();
}
const MEM = {
  // יום בים. נותנים יד לאבא, והולכים איתו אל הגלים
  async sea() {
    await enterMemory('לא עבדתי. אורי רצה ים.');
    setPlace('beach'); setTime('noon'); eyeY = 1.2; rig.position.set(9.2, 1.0, 1.5); aim(new THREE.Vector3(-20, 1.0, -4), 0.02);
    const d = person('avner', new THREE.Vector3(6.9, 0, 0.7)); face(d, rig.position); d.userData.reach = 2; await unfade();
    const hand = new THREE.Object3D(); hand.position.set(0.2, 1.05, 0.45); d.add(hand);
    say(d, 'בוא. תן יד.'); await take(hand, { r: 0.32, hint: ['✊', 'לתת לאבא יד'] });
    d.userData.reach = 0; walk(d, [new THREE.Vector3(5.2, 0, 0.7)], 0.8); await move(new THREE.Vector3(5.6, 1.0, 1.4), 3400); setSea(2.2); face(d, new THREE.Vector3(-20, 0, 0.7));
    for (let i = 0; i < 2; i++) { noise(1.6, 500, 0.2, 0.5, 'lowpass'); navigator.vibrate?.(60); const y0 = rig.position.y; await tween(1100, (e, k) => { rig.position.y = y0 + Math.sin(k * Math.PI) * 0.28; }); await sleep(500); } // הגל מרים את שניכם
    face(d, rig.position); await say(d, 'כשתהיה גדול מספיק לדחוף אותה, נוריד אותה למים.'); d.remove(hand);
    S.memories.push('sea');
  },
  // ערב סרט. אמא נרדמת על אבא, ואסור לזוז. באמת
  async film() {
    await enterMemory('לא עבדתי. אמא רצתה סרט.');
    setPlace('living'); setTime('night'); stars.visible = false; W.hemi.color.set(0xffd9b0); W.hemi.intensity = 1.1; hard = true; rig.position.set(0.35, 1.12, 0.05); aim(new THREE.Vector3(-0.7, 0.9, 1.5), -0.1);
    const d = person('avner', living.momAt), mm = person('momYoung', living.dadAt); [d, mm].forEach(p => { p.userData.sit = 1; p.position.y = -0.2; face(p, new THREE.Vector3(p.position.x, 0, -3)); });
    await unfade(); await say(mm, 'אתה לא הולך לחצר הערב?'); await say(d, 'הסירה תחכה. היא יודעת לחכות.');
    const lean = k => { mm.rotation.z = -0.1 * k; mm.userData.tilt = -0.42 * k; mm.userData.mood = k > 0.6 ? 'asleep' : null; }; await tween(900, e => { lean(e); });
    mission('היא נרדמה', 'לא לזוז.'); await sleep(1200);
    await new Promise(res => { let ok_ = 0, last = performance.now(), wake = 0, q0 = camera.quaternion.clone(), d0 = tilt(), p0 = room.walked; const me = pend = { tap: () => { ok_ = 99; }, hint: ['🤫', 'להחזיק את המכשיר בלי לזוז'], soon: true };
      const iv = setInterval(() => { const n = performance.now(), dt = Math.min(0.2, (n - last) / 1000) * (window.__fast || 1); last = n; const d1 = tilt(), w = Math.max(camera.quaternion.angleTo(q0), DRAG ? d1.angleTo(d0) : 0) / Math.max(dt, 0.03); d0 = d1; const mv = Math.abs(room.walked - p0); q0.copy(camera.quaternion); p0 = room.walked; const calm = w < 0.32 && mv < 0.02;
        if (calm) { ok_ += dt; wake = Math.max(0, wake - dt); } else { wake += dt; if (wake > 0.35) { ok_ = Math.max(0, ok_ - 2); wake = -1.5; lean(0.3); tone(300, 240, 0.25, 0.02); navigator.vibrate?.(70); setTimeout(() => { lean(1); }, 700); } }
        hintProg = Math.min(1, ok_ / 8); if (ok_ >= 8) { clearInterval(iv); hintProg = null; if (pend === me) pend = null; res(); } }, 60); });
    ok(); face(d, rig.position); await say(d, 'ששש. לא זזנו.'); hard = false; mm.rotation.z = 0;
    S.memories.push('film');
  },
  // הלילה שאורי התגייס. אבא עובד בחושך, ואפשר להדליק לו אור
  async army() {
    await enterMemory('אורי התגייס. עבדתי עד 1:00.');
    setPlace('yard'); setTime('night'); lampK = 0; boat.visible = true; rig.position.set(0.3, 1.74, -1.9); aim(new THREE.Vector3(1.0, 1.3, -4), -0.1);
    const d = person('avner', new THREE.Vector3(-0.9, 0, -2.6)); face(d, boat.position); d.userData.work = 1; const cord = buildCord(); cord.g.position.set(1.25, 1.38, -5); W.yard.add(cord.g); await unfade();
    await say(d, 'הוא התגייס היום. הבית שקט מדי.'); d.userData.work = 0;
    await gesture(cord.knob, { r: 0.26, dir: [0, -1], need: 0.2, hint: ['💡', 'להדליק לו אור'], live: k => { cord.g.position.y = 1.38 - 0.12 * k; } });
    knock(); lampK = 1.6; cord.gl.visible = false; await sleep(700); face(d, new THREE.Vector3(1.25, 0, -5)); await sleep(500); await say(d, 'מישהו פה?'); face(d, boat.position); d.userData.work = 1;
    await say(d, 'כשהוא יחזור, נוריד אותך למים.'); W.yard.remove(cord.g);
    S.memories.push('army');
  },
  // פסח שעבר. המיילים מצפצפים, ודנה מדברת עם אבא מאחור. מי שמרים את הראש, שומע
  async pesach() {
    await enterMemory('פסח. דנה שאלה מתי. אמרתי לה.');
    setPlace('yard'); setTime('dusk'); boat.visible = true; pesach.g.visible = true;
    still = hard = true; rig.position.copy(pesach.seat).add(pesach.g.position); aim(pesach.lap.getWorldPosition(new THREE.Vector3()), -0.5);
    const dn = person('danaPast', new THREE.Vector3(-0.2, 0, 0.5)), d = person('avner', new THREE.Vector3(1.1, 0, -3.4)); face(dn, rig.position); face(d, boat.position); d.userData.work = 1; await unfade();
    let n = 3; const ping = setInterval(() => { n++; pesach.drawMail(n, ['דחוף: הסלוגן למזרנים', 'הלקוח מחכה', 'עוד גרסה?', 'אתה זמין?'][n % 4]); tone(660, 660, 0.05, 0.012); }, 2600 / sp());
    await say(dn, 'אני יוצאת רגע לאבא שלך.'); await walk(dn, [new THREE.Vector3(0.6, 0, -2.4)], 0.9); face(dn, d.position); d.userData.work = 0; face(d, dn.position);
    await say(dn, 'מתי אתה מוריד אותה למים?'); await sleep(1400);
    const lap = pesach.lap.getWorldPosition(new THREE.Vector3()), f = new THREE.Vector3(); camera.getWorldDirection(f); S.heardPesach = f.dot(lap.sub(camPos).normalize()) <= 0.86;
    if (S.heardPesach) await say(d, 'כשאורי יבוא לדחוף.'); else await say(d, '· · ·'); clearInterval(ping);
    toast(S.heardPesach ? '👂' : '💻', S.heardPesach ? 'הרמת את הראש, ושמעת' : 'הסתכלת במסך, ולא שמעת'); await sleep(1800);
    S.memories.push('pesach');
  },
};

// פאזל הזיכרון (jigsaw.js). התמונה היא צילום אמיתי של הסצנה שנכנסים אליה, מצולמת ברגע אחד מתוך העולם
const SNAP = { sea: ['noon', 'beach', [9.0, 1.35, 2.6], [4.6, 1.0, 0.2], [['avner', [6.4, 0, 0.9], 0.6]]], film: ['night', 'living', [-0.7, 1.15, -0.35], [-0.7, 0.9, 1.6], [['avner', [-0.95, -0.2, 1.5], Math.PI, 1], ['momYoung', [-0.45, -0.2, 1.5], Math.PI, 1]]], army: ['night', 'yard', [-0.4, 1.5, -1.0], [0.3, 0.95, -4.2], [['avner', [-0.75, 0, -3.0], 0.75]]], pesach: ['dusk', 'yard', [-0.7, 1.55, 0.1], [0.75, 1.0, -3.2], [['avner', [0.15, 0, -3.0], 0.75], ['danaPast', [1.15, 0, -2.3], -2.2]]] };
let snapRT = null; const snapCam = new THREE.PerspectiveCamera(50, 1.6, 0.05, 200);
function snapshot(k) {
  const [t, pl, a, b, who] = SNAP[k], o = { place, timeKey, still, hard, eyeY, lampK, ti: torch.intensity, pb: pencilBoard.visible, tv: shed.visible, pv: pesach.g.visible, fog: scene.fog.far }; snapRT ??= new THREE.WebGLRenderTarget(768, 480, { type: THREE.HalfFloatType, samples: LITE ? 0 : 4 });
  camera.visible = false; torch.intensity = 0; pencilBoard.visible = false; shed.visible = false; pesach.g.visible = k === 'pesach'; setTime(t); setPlace(pl); const mk = markers.map(m => [m, m.visible]); mk.forEach(([m]) => (m.visible = false)); const nv = NOTES.map(n => [n.s.visible, n.g.visible]); NOTES.forEach(n => { n.s.visible = n.g.visible = false; });
  if (pl === 'living') { W.hemi.color.set(0xffd9b0); W.hemi.intensity = 1.1; } if (k === 'army') { lampK = 2.4; W.hemi.intensity = 2.6; W.hemi.color.set(0x8a96c8); } W.lamp.light.intensity = 4 * lampK;
  const P = who.map(([n, q, ry, sit]) => { const p = person(n, new THREE.Vector3(...q)); p.rotation.y = ry; p.userData.sit = sit || 0; for (let i = 0; i < 12; i++) animatePerson(p, 1, 0.1, new THREE.Vector3(...a)); return p; });
  snapCam.position.set(...a); snapCam.lookAt(...b); snapCam.updateMatrixWorld(); W.sun.target.position.set(a[0], 0, a[2] - 2); W.sun.position.copy(W.sun.target.position).add(sunDir); scene.updateMatrixWorld(); updateLamps();
  const rt = renderer.getRenderTarget(), dv = dust.visible; dust.visible = false; renderer.setRenderTarget(snapRT); renderer.render(scene, snapCam); renderer.setRenderTarget(rt);
  P.forEach(p => { p.visible = false; p.userData.sit = 0; }); camera.visible = true; setTime(o.timeKey); setPlace(o.place); dust.visible = dv; still = o.still; hard = o.hard; eyeY = o.eyeY; lampK = o.lampK; torch.intensity = o.ti; pencilBoard.visible = o.pb; shed.visible = o.tv; pesach.g.visible = o.pv; mk.forEach(([m, v]) => (m.visible = v)); NOTES.forEach((n, i) => { [n.s.visible, n.g.visible] = nv[i]; });
  return snapRT.texture;
}
async function jigsaw(k) {
  const J = makeJigsaw(snapshot(k)), f = new THREE.Vector3(), ang = () => { camera.getWorldDirection(f); return [Math.atan2(-f.x, -f.z), Math.asin(THREE.MathUtils.clamp(f.y, -1, 1))]; }, w = Math.min(1, camera.aspect * 0.95), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
  J.g.scale.setScalar(0.001); J.g.position.set(0, 0.02, -0.92); J.g.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.fog = false; }); }); camera.add(J.g); const lamp = torch.intensity; tween(500, e => { torch.intensity = lamp * (1 - e); }); pencilBoard.visible = false; const board = scene.children.length;
  const a0 = ang(), n = S.memories.length, goal_ = [a0[0] + (n % 2 ? -0.62 : 0.62), THREE.MathUtils.clamp(a0[1] + (n % 2 ? 0.1 : -0.06), -0.5, 0.3)]; tween(900, e => J.g.scale.setScalar(Math.max(0.001, w * e))); sfx.paper();
  let ease = 0, near = 0, step = 0, skip = false; const t0 = performance.now(); let last = t0;
  await new Promise(res => { const me = pend = { align: true, goal: goal_, tap: () => { skip = true; }, hint: ['🧩', DRAG ? 'לגרור לאט על המסך, עד שהתמונה מתחברת' : 'לסובב לאט את המכשיר, עד שהתמונה מתחברת'], soon: true };
    const tick = () => { const now = performance.now(), dt = Math.min(0.1, (now - last) / 1000); last = now; const a = ang(), T = (now - t0) / 1000, tol = 0.1 + Math.max(0, T - 14) * 0.012; // ככל שעובר זמן, מספיק להתקרב
      let x = wrap(a[0] - goal_[0]), y = (a[1] - goal_[1]) * 0.8; const l = Math.hypot(x, y); near = l < tol || skip ? near + dt : Math.max(0, near - dt * 2); ease += ((l < tol * 1.4 ? 1 : 0) - ease) * Math.min(1, dt * 5); J.set(x * (1 - ease * 0.8), y * (1 - ease * 0.8), T);
      const q = Math.floor(Math.max(0, 0.7 - l) * 10); if (q > step) knock(); step = q; if (near > 0.35) { if (pend === me) pend = null; res([x * 0.2, y * 0.2]); } else requestAnimationFrame(tick); }; tick(); }).then(async ([x, y]) => { await tween(260, e => J.set(x * (1 - e), y * (1 - e))); });
  J.set(0, 0); ok(); navigator.vibrate?.([20, 30, 60]); await sleep(1100); fade(); await tween(900, e => { J.g.position.z = -0.92 + 0.5 * e; }); camera.remove(J.g); J.dispose(); // נכנסים לתוך התמונה
}
async function night() {
  traces(); setTime('night'); setPlace('yard'); rig.position.copy(STAND); phone.time = '23:30'; if (!S.torch) { chest.open = true; chest.swing(1); chest.torch.removeFromParent(); S.torch = true; }
  shed.userData.open(1); aim(new THREE.Vector3(0.6, 1.2, -5), -0.05); await unfade();
  // חשוך. המנורה כבויה. מי שמוצא את החוט שלה, מדליק
  lampK = 0; const cord = buildCord(); cord.g.position.set(1.25, 1.38, -5); W.yard.add(cord.g); setGoal('חשוך מדי');
  await gesture(cord.knob, { r: 0.26, dir: [0, -1], need: 0.2, hint: ['💡', 'לתפוס את החוט של המנורה ולמשוך למטה'], live: k => { cord.g.position.y = 1.38 - 0.12 * k; } });
  sfx.tap(); await sleep(60); knock(); tween(200, e => (cord.g.position.y = 1.26 + 0.12 * e)); lampK = 1.35; cord.gl.visible = false; navigator.vibrate?.(35); await sleep(700);
  { setGoal('רגע אחד, לבד'); if (!look.gyro) aim(beer.g.position.clone().setY(0.5), -0.4);
    await take(beer.b, { r: 0.28, hint: ['✊', 'בירה אחת של אבא. לקחת'] }); beer.b.removeFromParent(); sfx.tap(); holdItem(beer.b, { len: 0.27 }); setSea(1.6, 2);
    await mission('בירה אחת', 'בלי לחשוב, ובלי לדבר. רק הים.'); await sleep(2600); await dad('משש עד שמונה. בירה אחת, בלי לדבר.'); dropItem(); beer.b.position.copy(beer.home); beer.b.rotation.set(0, 0, 0); beer.g.add(beer.b); }
  setGoal('לחפש בסירה מה אבא השאיר'); if (!look.gyro) aim(boat.position.clone().setY(0.8), -0.2);
  { const go = tapOnce(boat.userData.hull, 1.0); pend.hint = ['👉', 'להצביע על הסירה, ולהיכנס']; await go; } still = hard = true; await move(new THREE.Vector3(boardX(), 1.0, -4.2), 2200);
  setTime('dark'); S.alone = true; aim(new THREE.Vector3(-3, 0.6, -4.2), -0.25);
  phone.g.visible = false; torch.intensity = 9; pencilBoard.visible = true; sfx.tap(); if (hands) toast('🔦', 'היד מכוונת את הפנס של אבא'); await sleep(1200);
  const L = pencilBoard.userData, LBL = { sea: 'ים', film: 'סרט', army: 'גיוס', pesach: 'פסח' };
  for (let i = 0; i < 2; i++) { // מאירים שורה שאבא כתב, ונכנסים לזיכרון
    const left = ['sea', 'film', 'army', 'pesach'].filter(k => !S.memories.includes(k)); setGoal(i ? 'להאיר עוד שורה' : 'להאיר שורה שאבא כתב');
    setTimeout(() => { if (stuck()) L.glow = left; }, HELP_MS + 100); L.glow = null;
    const k = await choose(left.map(id => ({ id, obj: L[id], bare: true, t: LBL[id], radius: 0.09, dwell: 1.8 }))); L.glow = null; L[k].material.emissive.set(0x3a3020);
    await jigsaw(k); await MEM[k](); await backToBoat();
  }
  await lastScrew();
  S.pencil = S.memories.find(k => k === 'sea' || k === 'film') || 'sea';
  for (let i = 0; i < 4; i++) { torch.intensity = i % 2 ? 9 : 1; await sleep(140); } torch.intensity = 0; await sleep(500);
  await mission('שורה לאבן', PENCIL[S.pencil]); pencilBoard.visible = false;
}

// בורג אחד נשאר רופף. מהדקים אותו עם המברג שאבא השאיר, ומשלימים את הסירה
async function lastScrew() {
  const sc = new THREE.Group(), steel = new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.6, roughness: 0.35 });
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.034, 0.034, 0.016, 18), steel); head.rotation.x = Math.PI / 2; sc.add(head, box(0.05, 0.008, 0.006, new THREE.MeshBasicMaterial({ color: 0x3a2a18 }), [0, 0, 0.009]));
  sc.position.set(0.45, 0.27, 0.05); pencilBoard.add(sc); torch.intensity = 9; setGoal('בורג אחד נשאר רופף'); const mk = marker(sc.getWorldPosition(new THREE.Vector3()), 0.09, 0.12);
  driver.removeFromParent(); holdItem(driver, { len: 0.2 });
  await gesture(sc, { kind: 'scrub', r: 0.34, strokes: 4, snd: () => sfx.tap(), hint: ['🪛', 'להדק את הבורג האחרון. הלוך ושוב'], live: k => { sc.rotation.z = k * 9; sc.position.z = 0.05 - 0.038 * k; } });
  unmark(mk); S.screw = true; knock(); navigator.vibrate?.([30, 40, 80]); await sleep(500); dropItem(); await dad(ALLDONE);
}

// ---------- שחר ----------
// מה שבחרת בלילה נראה בבוקר. אמא לובשת את חגורת ההצלה, או מחזיקה את החולצה הכחולה של אבא.
// מי שנשארת איתו, בא: יוסף אם שייפת איתו, נדב אם לקחת את המפית, דנה אם הקשבת לה
function morningMom(m) {
  const u = m.userData; u.gift ??= {}; const on = (k, make) => { u.gift[k] ??= make(); u.gift[k].visible = true; }; for (const k in u.gift) u.gift[k].visible = false; if (!S.mom) return;
  if (S.mom === 'sail') on('vest', () => { const v = makeProp('vest'); v.position.set(0, -0.005, 0.135); v.scale.set(0.98, 0.98, 0.9); u.B.chest.add(v); return v; });
  else { on('shirt', () => { const v = makeProp('shirt', 0x2f6fb4); v.rotation.set(-Math.PI / 2 + 0.12, 0, 0); v.scale.set(0.62, 0.62, 1.3); v.position.set(0, 1.08, 0.36); u.body.add(v); return v; }); u.reach = 3; }
}
const CAME = () => [S.yosef === 'sand' && 'yosef', S.nadav === 'wait' && 'nadav', S.dana === 'listen' && 'dana'].filter(Boolean);
const andList = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' ו' + a[a.length - 1];
async function dawn() {
  await fade('6:50 · המשאית');
  clearCast(); setTime('dawn'); setPlace('yard'); rig.position.copy(STAND); phone.time = '6:50'; setGoal('להחליט מה יקרה לסירה'); phone.lower();
  shed.userData.open(1); truck.g.visible = true; truck.g.position.set(1.6, 0, -8.8);
  const mom = person('mom', new THREE.Vector3(1.5, 0, -1.0)); face(mom, boat.position); morningMom(mom);
  const drv = person('driver', new THREE.Vector3(2.7, 0, -1.9)); face(drv, rig.position);
  for (const k of CAME()) face(person(k, { dana: new THREE.Vector3(-1.2, 0, -1.2), yosef: new THREE.Vector3(-2.9, 0, -6.1), nadav: new THREE.Vector3(3.3, 0, -5.2) }[k]), boat.position);
  sfx.engine(true); aim(drv.position.clone().setY(1.2), -0.05); await unfade(); await sleep(400); sfx.engine(false);
  await say(drv, 'להעמיס אותה? לאן בדיוק?');
  const gate = new THREE.Object3D(); gate.position.set(-6.6, 1.6, -4.2); W.yard.add(gate);
  S.boat = await choose([
    { id: 'sold', obj: truck.g, at: new THREE.Vector3(1.6, 0, -7.0), r: 0.6, mh: 2.4, h: 2.4, t: 'למסעדה של נדב', radius: 1.6 },
    { id: 'yard', obj: boat.userData.hull, h: 1.3, t: 'היא נשארת', radius: 1.4 },
    { id: 'sea', obj: gate, at: new THREE.Vector3(-5.8, 0, -4.2), r: 0.6, mh: 2.2, h: 0.4, t: 'לים!', radius: 1.2 },
  ]); W.yard.remove(gate);
  await FATE[S.boat](mom, drv);
}
const k1 = k => k === 'dana' ? ' באה' : ' בא';
const FATE = {
  // המנוף עוקב אחרי היד: מרימים, והסירה באוויר בפעם הראשונה בחייה
  async sold(mom, drv) {
    sfx.engine(true); const from = boat.position.clone(), top = new THREE.Vector3(0.6, 2.6, -6.0), bed = new THREE.Vector3(1.4, 0.65, -8.8), h = new THREE.Object3D(); h.position.set(0, 0.8, -3.4); W.yard.add(h); if (!look.gyro) aim(new THREE.Vector3(0.2, 1.4, -5), 0);
    await gesture(h, { r: 0.4, dir: [0, 1], need: 0.6, hint: ['✋', 'להרים את היד. המנוף עוקב אחריה'], live: k => { boat.position.lerpVectors(from, top, k); boat.rotation.z = Math.sin(k * 9) * 0.03; truck.crane.rotation.z = 0.5 + k * 0.3; } }); W.yard.remove(h); boat.rotation.z = 0;
    face(mom, boat.position); await say(mom, 'לפחות הייתה באוויר.');
    await tween(2000, k => { boat.position.lerpVectors(top, bed, k); truck.crane.rotation.z = 0.8 - k * 0.3; }); drv.visible = false;
    const t0 = truck.g.position.clone(); W.yard.attach(boat); truck.g.attach(boat); await tween(3000, k => truck.g.position.set(t0.x + k * 18, 0, t0.z)); sfx.engine(false);
  },
  // מכסים אותה בחזרה, ביד
  async yard(mom, drv) {
    walk(drv, [new THREE.Vector3(2.9, 0, -7.6)], 1.4).then(() => { drv.visible = false; sfx.engine(true); tween(3000, k => truck.g.position.x = 1.6 + k * 18).then(() => sfx.engine(false)); });
    if (!look.gyro) aim(new THREE.Vector3(1.2, 1.0, SHED.f), -0.15);
    await gesture(shed.userData.handle, { r: 0.32, dir: [-1, 0], need: 0.4, hint: ['✊', 'לתפוס את הידית ולסגור את הסככה'], snd: () => sfx.rustle(), live: k => shed.userData.open(1 - k) }); shed.userData.open(0); knock();
    face(mom, rig.position); await say(mom, 'אז היא נשארת. גם אנחנו.');
  },
  // לדחוף לים, עם הגלים
  async sea(mom, drv) {
    await say(drv, 'אבא שלי היה דייג בעכו. עלה.');
    await fade('7:10 · החוף'); setGoal(''); clearCast(); setTime('dawn'); setPlace('beach');
    beach.g.attach(boat); boat.position.set(7.4, 0, 1.5); boat.rotation.set(0, 0, 0); rig.position.set(9.6, 1.74, 2.4); aim(boat.position.clone().setY(0.5), -0.25);
    const m2 = person('mom', new THREE.Vector3(8.8, 0, 3.8)); face(m2, boat.position); morningMom(m2);
    const NM = { yosef: 'יוסף', nadav: 'נדב', dana: 'דנה' }, came = CAME(), AT = { dana: [0.95, 0.52], yosef: [-0.35, 0.42], nadav: [1.0, 2.5] }, crew = came.map(k => { const q = person(k, new THREE.Vector3(boat.position.x + AT[k][0], 0, AT[k][1])); q.rotation.y = -Math.PI / 2 + (AT[k][1] < 1.5 ? 0.35 : -0.35); return q; });
    await unfade(); if (came.length) toast('🤝', andList(came.map(k => NM[k])) + (came.length > 1 ? ' באו לדחוף איתך' : k1(came[0]) + ' לדחוף איתך')); await say(m2, 'הוא חיכה שתבוא לדחוף.'); crew.forEach(q => { q.userData.push = 1; q.userData.mood = 'firm'; });
    const x0 = boat.position.x, PUSH = ['🌊', 'לדחוף את הסירה עם הגל']; let prog = 0, v = 0, snd = 0, wt = 0, wave = false;
    await hold(boat.userData.hull, (dt, mv) => { if (dt > 50) { boat.position.x = x0 - 4.2; return 1; } v += ((wave ? 0.24 + 0.05 * crew.length + Math.min(mv, 0.1) : 0.02) - v) * 0.15; prog += v * dt; snd += dt; if (snd > 0.55) { snd = 0; noise(0.4, 400, 0.08, 0.6); navigator.vibrate?.(18); } boat.position.x = x0 - 4.2 * Math.min(1, prog); rig.position.x = boat.position.x + 2.2; crew.forEach((q, i) => { q.position.x = boat.position.x + AT[came[i]][0]; q.userData.walk = wave && v > 0.12 ? 1 : 0; }); return prog; }, PUSH, 1.6, dt => { wt += Math.min(dt, 0.2); const w = wt % 4 > 1.9; if (w !== wave) { wave = w; if (w) { noise(1.6, 500, 0.16, 0.5, 'lowpass'); navigator.vibrate?.(40); } } boat.position.y += ((wave ? 0.09 : 0) - boat.position.y) * 0.1; });
    floatBoat = true; setSea(2); crew.forEach(q => { q.userData.push = q.userData.walk = 0; q.userData.mood = 'joy'; q.userData.wave = 1; }); m2.userData.reach = 0; if (m2.userData.gift?.shirt) m2.userData.gift.shirt.visible = false;
    if (S.mom === 'sail') { await walk(m2, [new THREE.Vector3(4.0, -0.3, 2.4)], 1.0); m2.parent.remove(m2); boat.add(m2); m2.position.set(-1.0, 0.35, 0); m2.rotation.y = Math.PI / 2; await say(m2, 'אל תזיז. אני עולה.'); }
    await sleep(2200);
  },
};
let floatBoat = false;

// ---------- 8:00, האבן ----------
// 3 שורות בעיפרון על האבן: אחת מכל שיחה, ואחת ממה שאבא כתב בסירה. בוחרים אחת בידיים, ומאיר חורט אותה
const stoneLines = () => [...S.met.map(k => ({ id: k, t: PHRASE[k][S[k]] })), { id: 'pencil', t: PENCIL[S.pencil] || PENCIL.sea }, ...(S.screw ? [{ id: 'way', t: 'כל מה שעשה, עשה עד הסוף' }] : []), ...(S.notes.length >= DAD_NEED ? [{ id: 'dad', t: DAD_LINE }] : [])];
async function stone() {
  await fade('8:00 · בית העלמין'); $('hud').classList.remove('on'); setGoal(''); phone.lower();
  clearCast(); setTime('day'); setPlace('cem'); still = true; rig.position.copy(cem.spot); floatBoat = false;
  const L = stoneLines(); cem.engrave.step = L.length > 4 ? 134 : 158; cem.engrave.ribs = S.notes.length; cem.engrave.rows = L.map(o => ({ t: o.t, a: 0.72 })); cem.engrave('');
  const meir = person('meir', new THREE.Vector3(1.25, 0, -6.5)); face(meir, rig.position); meir.userData.reach = 1;
  const mom = person('mom', new THREE.Vector3(-1.25, 0, -5.7)); face(mom, cem.stoneAt); if (mom.userData.gift) for (const k in mom.userData.gift) mom.userData.gift[k].visible = false; mom.userData.mood = 'sad';
  for (const k of CAME()) face(person(k, { dana: new THREE.Vector3(-1.5, 0, -6.9), yosef: new THREE.Vector3(1.75, 0, -7.8), nadav: new THREE.Vector3(-1.9, 0, -8.0) }[k]), cem.stoneAt);
  const give_ = new THREE.Group(); give_.position.set(0.72, 1.02, -5.75); pencil.rotation.set(0, 0, 0.9); give_.add(pencil); give_.scale.setScalar(1.6); cem.g.add(give_);
  aim(new THREE.Vector3(0.6, 1.2, -6.2), -0.15); await unfade();
  await say(meir, 'שמונה בדיוק. מה לחרוט?');
  await take(give_, { hint: ['✊', 'לקחת את העיפרון'] }); cem.g.remove(give_); pencil.rotation.set(0, 0, 0); holdItem(pencil, { len: 0.137 }); meir.userData.reach = 0; sfx.paper();
  await say(meir, 'תעבור בעיפרון על השורה שלו. אני אחרוט.');
  if (!look.gyro) aim(new THREE.Vector3(0, 0.4, -6.1), -0.86);
  const objs = L.map((o, i) => { const p = new THREE.Object3D(); p.position.set(0, 0.42, cem.engrave.rowZ(i)); cem.g.add(p); return p; });
  S.line = await choose(L.map((o, i) => ({ id: o.id, obj: objs[i], bare: true, off: new THREE.Vector3(0.43, 0, 0), t: o.t, radius: 0.1 })));
  const n = L.findIndex(o => o.id === S.line), rows = cem.engrave.rows; S.text = L[n].t;
  await tween(500, e => { rows.forEach((r, i) => { if (i !== n) r.a = 0.72 - 0.58 * e; }); cem.engrave(''); });
  await gesture(objs[n], { kind: 'scrub', r: 0.42, strokes: 6, snd: () => sfx.paper(), hint: ['✍️', 'לעבור על השורה בעיפרון, הלוך ושוב'], live: k => { rows[n].a = 0.72 + 0.28 * k; cem.engrave(''); } });
  dropItem(); await tween(700, e => { rows.forEach((r, i) => { if (i !== n) r.a = 0.14 * (1 - e); }); cem.engrave(''); });
  meir.userData.work = 1; sfx.chisel(); const y0 = cem.engrave.rowY(n); await tween(4200, k => { rows[n].a = 1 - k; cem.engrave(S.text, k, y0); }); cem.engrave.rows = []; await tween(900, e => cem.engrave(S.text, 1, y0 + (400 - y0) * e)); meir.userData.work = 0; await sleep(1200);
  await say(meir, 'יפה. זה עליו, או עליך?'); await sleep(1800);
  // אבן קטנה על המצבה, כמו שנהוג
  const pt = new THREE.Object3D(); pt.position.set(0, 0.43, -5.68); cem.g.add(pt); const mk = marker(pt.position.clone(), 0.1, 0.12), st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.045, 0), new THREE.MeshStandardMaterial({ color: 0xd9cdb8, roughness: 0.9, flatShading: true })); st.scale.y = 0.6; holdItem(st);
  await give(pt, { hint: ['🪨', 'להניח את האבן ולפתוח את היד'] }); unmark(mk); dropItem(); st.position.copy(pt.position); st.rotation.set(0, 0, 0); cem.g.add(st); knock(); navigator.vibrate?.(30); await tween(400, e => { st.position.y = 0.43 + 0.25 * (1 - e) * (1 - e); });
  await sleep(1500);
}

// ---------- הפרידה: החלום מההתחלה, והפעם אורי מבוגר ----------
const SUM = { doing: 'כמו אבא: לא השארת אף אחד מאחור.', caution: 'כמו אבא: דאגת לכולם לפני עצמך.', presence: 'כמו אבא: פשוט נשארת.' };
async function farewell() {
  await fade('באותו לילה');
  clearCast(); memoryLook(true); setTime('dusk'); setPlace('yard'); chest.g.visible = false; if (traceG) traceG.visible = false; truck.g.visible = false; floatBoat = false; W.yard.attach(boat); boat.visible = true; boat.position.set(0, 0, -4.2); boat.rotation.set(0, 0, 0); phone.lower();
  const d = person('avner', new THREE.Vector3(0.5, 0, -2.3)); rig.position.set(-0.95, 1.66, -1.45); face(d, rig.position); aim(new THREE.Vector3(0.5, 1.5, -2.3), -0.06); still = true;
  await unfade(); await sleep(1000);
  await say(d, 'תראה אותך. עברת לי את הכתף.');
  await say(d, FAREWELL.boat[S.boat] || FAREWELL.boat.yard);
  // אותה בקשה מהפתיחה, והפעם גם אבא מושיט יד
  await say(d, 'תראה לי את הידיים.');
  d.userData.reach = 1; if (!look.gyro) aim(new THREE.Vector3(0.3, 1.25, -2.2), -0.3);
  const palm = new THREE.Object3D(); palm.position.set(-0.2, 1.2, 0.5); d.add(palm); const pa = palm.getWorldPosition(new THREE.Vector3()), hm = marker(pa.clone().setY(pa.y - 0.2), 0.16, 0.35);
  await take(palm, { r: 0.3, hint: ['🤝', 'לתת לאבא יד'] }); unmark(hm); d.remove(palm); navigator.vibrate?.([40, 60, 120]); d.userData.reach = 0;
  await say(d, 'ידיים טובות.'); await sleep(900);
  // סוגרים את המעגל: בפתיחה אבא ביקש "תחזיק לי את העיפרון". עכשיו הוא נותן אותו
  { const item = new THREE.Group(); item.position.set(-0.165, 1.125, 0.47); pencil.position.set(0, 0, 0); pencil.rotation.set(Math.PI / 2, 0, 0.15); item.add(pencil); item.scale.setScalar(1.25); d.add(item); d.userData.reach = 1; d.userData.mood = 'tender'; sfx.paper(); await sleep(700);
    await take(item, { r: 0.3, hint: ['✏️', 'לקחת מאבא את העיפרון'] }); d.remove(item); pencil.rotation.set(0, 0, 0); holdItem(pencil, { len: 0.137 }); navigator.vibrate?.([30, 50, 90]); d.userData.reach = 0; d.userData.mood = null; toast('✏️', 'העיפרון של אבא נשאר אצלך'); await sleep(1500); }
  if (S.screw) await say(d, 'ראיתי שהידקת את האחרון.');
  await say(d, 'רצית להגיד לי משהו.');
  { setGoal('מה לא הספקת להגיד לו?'); const at = [[0.22, 1.5, -2.78], [0.55, 0.92, -2.3], [0.8, 1.5, -1.82]].map(v => { const o = new THREE.Object3D(); o.position.set(...v); W.yard.add(o); return o; });
    const k = await choose(Object.keys(SAID).map((id, i) => ({ id, obj: at[i], h: 0.1, t: SAID[id][0], radius: 0.16 }))); at.forEach(o => W.yard.remove(o)); setGoal(''); S.said = k; await me(SAID[k][0] + '.'); await say(d, SAID[k][1]); }
  await say(d, 'לך. אני אשאיר את המנורה דלוקה.');
  const ex = renderer.toneMappingExposure; await tween(3200, e => { renderer.toneMappingExposure = ex + e * 9; }); await sleep(300); await fade(); dropItem(); renderer.toneMappingExposure = ex; clearCast(); memoryLook(false); still = false;
}
const SAID = { thanks: ['תודה', 'אין על מה. תמשיך ככה, עד הסוף.'], sorry: ['סליחה שלא הקשבתי', 'שמעת עכשיו. זה מספיק.'], miss: ['אני מתגעגע', 'גם אני. תשתה פעם בירה בשבילי, בשקט.'] };
const ENDS = { sold: 'מול הים, במסעדה', yard: 'נשארה בחצר', sea: 'ירדה למים' };
// מה גילית ומה עוד מחכה. מה שלא נשמע עדיין מופיע כסימן שאלה
function shelfHTML(run) {
  const tag = (on, who, t) => `<li class="${on ? 'on' : ''}"><b>${who}</b>${on ? t : '?'}</li>`, W_ = Object.keys(WHYNOT), miss = W_.filter(k => !SHELF.why.includes(k)).length;
  return `<p class="q">למה הסירה לא ירדה למים?</p><ul>${W_.map(k => tag((run ? S.why : SHELF.why).includes(k) || SHELF.why.includes(k), WHOSE[k], WHYNOT[k])).join('')}</ul><p class="q">סופים: ${Object.keys(ENDS).map(k => SHELF.ends.includes(k) ? ENDS[k] : '?').join(' · ')}</p><p class="q">משפטים של אבא על העץ: ${SHELF.notes.length} מתוך 8</p>${run && miss ? `<p class="more">${miss === 1 ? 'נשארה סיבה אחת שלא שמעת.' : `נשארו ${miss} סיבות שלא שמעת.`} שני אנשים אחרים יספרו משהו אחר.</p>` : ''}`;
}
async function finale() {
  await stone(); await farewell(); outro(await palmScene());
}
function outro(palm) { document.body.classList.toggle('palm', !!palm);
  $('outro-title').textContent = S.text; $('outro-body').textContent = SUM[trait(S)] + (S.said ? ` ואמרת לו: ״${SAID[S.said][0]}״.` : '');
  SHELF.runs++; keep('ends', S.boat); $('outro-stats').innerHTML = shelfHTML(true);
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
  real.update(hands, camera.aspect, now, dt, pull); if (real.hide) real.mesh.visible = false;
  holdUpdate(on, kd);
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
  holdUpdate(on, kd);
  if (torch.intensity > 0) { const tx = on ? hands.px * 0.55 * asp : 0, ty = on ? hands.py * 0.55 : 0.1; torchT.position.x += (tx - torchT.position.x) * kd; torchT.position.y += (ty - torchT.position.y) * kd; } // בלילה היד מכוונת את הפנס
}
const _c2 = new THREE.Vector3();
// חפץ ביד: מונח בין האגודל לאצבע ונשען על הקימור שביניהן, מאחורי האצבעות (היד מצוירת מעליו). בלי יד במצלמה הוא נעלם איתה, ולא נשאר באוויר
let holding = null; const grab3 = { a: 0, k: 0 };
function holdItem(o, { len = 0, z = 0 } = {}) { held.clear(); holding = o ? { o, len, z } : null; held.visible = false; grab3.k = 0; if (!o) return; o.position.set(0, 0, 0); o.rotation.set(0, 0, z); held.add(o); o.traverse(m => { if (m.isMesh) { m.renderOrder = 44; m.material.depthTest = !REAL; } }); }
function dropItem() { const o = holding?.o; o?.traverse(m => { if (m.isMesh) { m.renderOrder = 0; m.material.depthTest = true; } }); held.clear(); held.visible = false; holding = null; return o; }
function holdUpdate(on, kd) {
  if (!holding) return; if (!on || !hands.L) { held.visible = false; grab3.k = 0; return; }
  const D = 0.42, hh = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * D, L = hands.L, P = i => { const a = real.map(hands, L[i].x, L[i].y); return [(a[0] + pull[0]) * hh * camera.aspect, (a[1] + pull[1]) * hh]; }, mid = (a, b) => { const p = P(a), q = P(b); return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; };
  const tip = mid(4, 8), web = mid(2, 5), w = P(0), m9 = P(9), palm = Math.hypot(m9[0] - w[0], m9[1] - w[1]); let dx = tip[0] - web[0], dy = tip[1] - web[1]; const l = Math.hypot(dx, dy); if (l < palm * 0.12) { dx = m9[0] - w[0]; dy = m9[1] - w[1]; } const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
  const a = Math.atan2(dy, dx) - Math.PI / 2, f = grab3.k ? kd : 1; let da = a - grab3.a; da = Math.atan2(Math.sin(da), Math.cos(da)); grab3.a += da * Math.min(1, f * 1.6); grab3.k = 1; const s = holding.len ? palm * 1.75 / holding.len : palm / 0.09, back = holding.len ? palm * 0.42 : 0;
  held.rotation.z = grab3.a; held.scale.setScalar(s); held.position.set(tip[0] - dx * back, tip[1] - dy * back, -D); held.visible = true;
}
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
// ---------- הקופסה של אבא: העולם יוצא מתוך החדר האמיתי של השחקן ----------
const FAR = new Set(); // מה שמחוץ לגדר: לא נכנס לקופסה
function realRoom(on) { // on = רואים את החדר של השחקן. הגודל והזווית של המצלמה האמיתית, כדי שהקופסה תשב בו במקום
  document.body.classList.toggle('real', on); real.setRaw(on); arLock = on ? { p: null } : null; if (!on) { camera.position.set(0, 0, 0); camera.fov = FOV; } else if (XR?.fov) camera.fov = XR.fov; camera.updateProjectionMatrix();
  roomView.U.k.value = on ? 1 : 0; roomView.mesh.visible = on; for (const o of [W.sky, W.seaFar, ...W.clouds]) o.visible = !on; if (on) W.sunS.visible = W.sunD.visible = W.shimmer.visible = false;
}
const camFeed = () => XR?.cam || hands?.video || null;
async function boxScene() {
  memoryLook(false); document.body.classList.remove('dream'); setTime('noon'); setPlace('yard'); chest.g.visible = false; boat.visible = false; shed.visible = false; frame.g.visible = true; W.winGlow.visible = false; ribNote.material.opacity = 0; dust.visible = false; still = hard = true;
  const KID = 1.56, S0 = 1 / 30, C = new THREE.Vector3(0, 0, -4.35), Y = W.yard; rig.position.set(-3.1, KID, -0.7); aim(new THREE.Vector3(0.3, 1.3, -2.5), -0.5);
  if (!FAR.size) { const b = new THREE.Box3(); Y.children.forEach(o => { if (o.isLight || !o.visible) return; b.setFromObject(o); if (b.max.x > 7.2 || b.min.x < -7.2 || b.min.z < -10.6 || b.max.y > 4.2) FAR.add(o); }); }
  FAR.forEach(o => (o.visible = false));
  const d = person('avner', new THREE.Vector3(0.5, 0, -2.3)); face(d, new THREE.Vector3(0.5, 0, -3.0)); d.userData.work = 1; Y.add(d);
  const dir = new THREE.Vector3(3.4, 0, -1.8).normalize(), B = rig.position.clone().addScaledVector(dir, 1.2).setY(KID - (look.gyro || XR ? 0.53 : 0.87)), F = B.clone().addScaledVector(C, -S0).divideScalar(1 - S0), box = makeBox(); shadowAll(box); scene.add(box);
  let lift = 0; const size = s => { Y.scale.setScalar(s); Y.position.copy(F).multiplyScalar(1 - s); box.scale.setScalar(s / S0); box.position.copy(Y.position).addScaledVector(C, s); Y.position.y += lift; }; size(S0); Y.visible = false; const { lid, knob, glow } = box.userData;
  realRoom(true); $('narr').textContent = 'על השולחן נשארה קופסה של אבא.';
  for (let i = 0; i < 90 && wantHands && !camFeed() && !handsState.startsWith('אין'); i++) await sleep(300); // המצלמה נדלקת
  await sleep(1400); let open = 0, knocks = true; (async () => { while (knocks) { for (let i = 0; i < 3 && knocks; i++) { knock(); box.rotation.z = open > 0.1 ? 0 : 0.012; setTimeout(() => (box.rotation.z = 0), 70); await sleep(700); } await sleep(1300); } })(); // מישהו דופק בפנים
  await unfade(); await sleep(1600);
  if (wantHands && !hands) pend = { tap: () => { }, hint: ['⏳', 'רגע, מכינים את היד'] }; for (let i = 0; i < 200 && wantHands && !hands && !handsState.startsWith('אין'); i++) await sleep(300);
  await gesture(knob, { kind: 'pull', dir: [0, 1], need: 0.36, r: 0.3, hint: ['✊', 'מישהו דופק בפנים. לתפוס את החבל הכחול ולהרים'], live: k => { open = k; Y.visible = k > 0.03; lid.rotation.z = -k * 1.95; glow.material.opacity = Math.sin(Math.min(1, k * 1.2) * Math.PI) * 0.75; roomView.U.warm.value = k * 0.8; } });
  lid.rotation.z = -1.95; Y.visible = true; shav.burst(B.clone().setY(B.y + 0.12)); noise(1.1, 900, 0.09, 0.5); navigator.vibrate?.([30, 40, 90]); hov.cool = performance.now() + 9e4;
  tween(2600, e => { lift = 0.13 * e; size(S0); }); await sleep(4200); knocks = false; // החצר עולה מתוך הקופסה, כמו תיבת נגינה
  d.userData.work = 0; face(d, new THREE.Vector3(-3.1, 0, -0.7)); await sleep(1700); // אבא מפסיק לדפוק, ומרים את הראש אלינו
  // העולם גדל עד שאנחנו בתוכו
  setSea(1.2, 3); noise(3.4, 420, 0.14, 0.4); let far = false; shav.burst(B.clone().setY(B.y + 0.1), 0.4, 2.2); await tween(5200, e => { const s = S0 * Math.pow(1 / S0, e); lift = 0.13 * (1 - e); size(s); const q = THREE.MathUtils.smoothstep(e, 0.55, 0.95); roomView.U.k.value = 1 - q; if (e > 0.5 && !far) { far = true; for (const o of [W.sky, W.seaFar, ...W.clouds]) o.visible = true; } if (e > 0.6) FAR.forEach(o => (o.visible = true)); if (e > 0.8) box.visible = false; if (XR) { camera.fov = THREE.MathUtils.lerp(XR.fov || FOV, FOV, q); camera.updateProjectionMatrix(); } });
  size(1); Y.position.set(0, 0, 0); scene.remove(box); scene.add(d); realRoom(false); FAR.forEach(o => (o.visible = true)); dust.visible = true; hard = false; hov.cool = 0; document.body.classList.add('dream'); memoryLook(true); boxed = true;
}
let boxed = false, stage = '';
// הסוף: חזרה לחדר. הסירה הקטנה יוצאת מהקופסה, ונוחתת על כף היד של השחקן
async function palmScene() {
  if (!camFeed()) return false; clearCast(); W.yard.visible = true; scene.attach(boat); for (const p of [W.yard, shop.g, beach.g, cem.g, living.g, stars]) p.visible = false; dust.visible = false; setTime('dusk'); place = 'room'; still = hard = true; memoryLook(false); document.body.classList.remove('dream'); phone.g.visible = false;
  rig.position.set(-3.1, 1.56, -0.7); aim(new THREE.Vector3(0.3, 1.3, -2.5), -0.35); const dir = new THREE.Vector3(3.4, 0, -1.8).normalize(), B = rig.position.clone().addScaledVector(dir, 1.2).setY(look.gyro || XR ? 0.96 : 0.69), box = makeBox(); box.userData.lid.rotation.z = -1.95; box.position.copy(B); scene.add(box); shadowAll(box);
  const K = 0.062, home = B.clone().setY(B.y + 0.03), at = home.clone(), q = new THREE.Vector3(); boat.visible = true; floatBoat = false; boat.scale.setScalar(K); boat.position.copy(at); boat.rotation.set(0, -0.85, 0); boat.children.forEach((c, i) => (c.visible = i === 0)); real.hide = true; stage = 'palm'; realRoom(true); roomView.U.warm.value = 0.55; setSea(0.4, 2);
  await unfade(); await sleep(1500); const rise = B.clone().setY(B.y + 0.27); await tween(2600, e => boat.position.lerpVectors(home, rise, e)); at.copy(rise); const by = box.position.y; tween(1500, e => { box.position.y = by - 0.9 * e * e; box.scale.setScalar(Math.max(0.001, 1 - e * 0.6)); if (e === 1) scene.remove(box); }); // הקופסה מפנה את המקום ליד
  let held = 0, t0 = performance.now(), last = t0, skip = false, landed = false; const me = pend = { tap: () => { skip = true; }, hint: ['🖐️', 'לפתוח את כף היד מול המצלמה'] };
  await new Promise(res => { const tick = () => { const n = performance.now(), dt = Math.min(0.1, (n - last) / 1000), f = palmPos(hands, camera, q); last = n; if (f) { camera.localToWorld(f); f.y += 0.012; at.lerp(f, 1 - Math.exp(-dt * (landed ? 14 : 4))); if (at.distanceTo(f) < 0.05) { held += dt; if (!landed && held > 0.25) { landed = true; pend = null; ok(); navigator.vibrate?.([30, 50, 90]); setSea(1.6, 2); shav.burst(at.clone(), 0.05, 0.7, 0.35); } } } else at.lerp(rise, 1 - Math.exp(-dt * 1.5));
    const tt = n / 1000; boat.position.copy(at); boat.position.y += Math.sin(tt * 1.4) * 0.004; boat.rotation.z = Math.sin(tt * 1.1) * 0.07; boat.rotation.x = Math.sin(tt * 0.8) * 0.05; if (landed && held > 7 || skip || n - t0 > 45000) { pend = null; res(); } else requestAnimationFrame(tick); }; tick(); });
  return landed;
}
async function prologue() {
  if (!boxed && !/nobox/.test(Q)) await boxScene();
  memoryLook(true); setTime('noon'); setPlace('yard'); chest.g.visible = false; boat.visible = false; frame.g.visible = true; W.winGlow.visible = false; ribNote.material.opacity = 0;
  const KID = eyeY = 1.56, DAD = new THREE.Vector3(0.5, 0, -2.3); // אורי בן 12, אבא מולו ובגובה טבעי
  rig.position.set(-3.1, KID, -0.7); aim(new THREE.Vector3(0.3, 1.3, -2.5), -0.06);
  const d = person('avner', DAD); face(d, new THREE.Vector3(0.5, 0, -3.0)); d.userData.work = 1;
  let hammering = !boxed; (async () => { while (hammering) { knock(); await sleep(800); } })();
  still = true; await unfade(); await sleep(boxed ? 200 : 900);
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
  d.userData.reach = 1; const item = new THREE.Group(); item.position.set(-0.1, 1.17, -2.15); item.add(pencil); W.yard.add(item); sfx.paper();
  say(d, 'תחזיק לי את העיפרון.');
  await take(item, { hint: ['✊', 'להושיט יד ולסגור אותה על העיפרון'] });
  W.yard.remove(item); holdItem(pencil, { len: 0.137 }); d.userData.reach = 0;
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
  await say(d, ALLDONE);
  await say(d, 'הצלע הראשונה. תן לי רגע את העיפרון.');
  if (!look.gyro) aim(new THREE.Vector3(0.4, 1.2, -2.4), -0.12);
  const palm = new THREE.Object3D(); palm.position.set(-0.2, 1.2, 0.5); d.add(palm); const hm = marker(d.position.clone().setY(0.98).add(new THREE.Vector3(-0.5, 0, 0.1)), 0.16, 0.35);
  await give(palm, { hint: ['🖐️', 'להגיע ליד של אבא ולפתוח את היד'] }); unmark(hm); dropItem(); d.remove(palm); d.userData.reach = 0;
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
  const item = new THREE.Group(); item.position.set(0.05, 0.47, 0.55); pencil.rotation.set(Math.PI / 2, 0, 0.9); item.add(pencil); item.scale.setScalar(2); living.g.add(item);
  await sleep(1300); // חושך. רק הים
  await lids(0.22, 1100); await sleep(350); await lids(0, 300); await sleep(700);
  await lids(0.5, 900); await sleep(300); await lids(0.04, 240); await sleep(260); await lids(1, 1300);
  await move(new THREE.Vector3(0.3, 1.05, 1.5), 1500, false); if (!look.gyro) aim(new THREE.Vector3(0.05, 0.6, 0.2), -0.42);
  // העיפרון מהחלום מונח על השולחן
  await take(item); sfx.paper(); living.g.remove(item); pencil.rotation.set(0, 0, 0); holdItem(pencil, { len: 0.137 }); await sleep(2200); dropItem();
  // לקום, ולצאת
  await move(new THREE.Vector3(0.9, 1.74, 0.6), 1500); if (!look.gyro) aim(living.door.getWorldPosition(new THREE.Vector3()), -0.08);
  await new Promise(r => { const fin = () => { stop(); if (pend === me) pend = null; r(); }, stop = onTapOn(living.door, fin, 0.5), me = pend = { tap: fin, hint: ['🚪', 'להצביע על הדלת ולצאת החוצה'] }; });
  await move(new THREE.Vector3(-1.9, 1.74, -0.7), 2200); noise(0.5, 260, 0.09, 0.8);
  await fade('18:30', 'אבא מת לפני שבועיים. הסירה שבנה עדיין בחצר.');
  living.morning(false);
}

// הפרקים לפי הסדר. ?scene=שם מתחיל מפרק מסוים (לבדיקות, מתוך התפריט של ?debug)
async function visitDay(i) { await fade(); clearCast(); setTime(i === 0 ? 'dusk' : 'evening'); await sleep(300); await unfade(); await pickVisit(); }
const talk = k => async () => { S.met = S.met.filter(x => x !== k); S.met.push(k); clearCast(); await VISIT[k](); };
const CHAPTERS = [
  ['dream', 'החלום', prologue], ['wake', 'הבית', wake], ['steps', 'המדרגות והטלפון', opening],
  ['yard', 'החצר: בחירה ראשונה', () => visitDay(0)], ['yard2', 'החצר: בחירה שנייה', () => visitDay(1)],
  ['night', 'הלילה והסירה', async () => { await fade('23:30 · החצר', 'ירד גשם. החצר מריחה כמו פעם.'); clearCast(); await night(); }],
  ['dawn', 'השחר והמשאית', dawn], ['cem', 'האבן והפרידה', finale],
];
const EXTRA = [['mom', 'אמא', talk('mom')], ['yosef', 'יוסף', talk('yosef')], ['nadav', 'נדב', talk('nadav')], ['dana', 'דנה', talk('dana')]];
async function game() { if (/[?&]gal/.test(Q)) { document.body.className = 'started'; return; }
  const id = new URLSearchParams(Q).get('scene'); let i = Math.max(0, CHAPTERS.findIndex(c => c[0] === id)); const x = EXTRA.find(c => c[0] === id);
  if (window.__jump) { await window.__jump(VISIT, dawn, finale, night); i = 1; }
  if (x || i > 2) { shed.userData.open(1); chest.open = true; chest.swing(1); } // מי שמדלג: הסככה כבר פתוחה
  if (x) { setGoal('לגלות למה הסירה לא ירדה למים'); await x[2](); i = 4; }
  if (i > 4) { // בחירות לדוגמה למי שמדלג
    const D = { mom: 'sail', dana: 'listen', yosef: 'sand' }; for (const k of ['mom', 'dana', 'yosef']) if (S.met.length < 2 && !S.met.includes(k)) { S.met.push(k); S[k] = D[k]; } S.plank ??= 85;
    if (i > 5) { S.memories = ['sea', 'film']; S.pencil = 'sea'; S.notes.push('door', 'lamp', 'blue'); } if (i > 6) { S.boat = 'sea'; }
  }
  if (i > 2 || x) { setGoal('לגלות למה הסירה לא ירדה למים'); }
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
const peopleReady = loadPeople('./assets/people.glb?v=31').then(() => true, e => { console.error('people', e); return false; });
const assetsReady = loadAssets(['home', 'table', 'street']).then(() => { if (started) return; const o = { yard: W.yard, beach: beach.g, cem: cem.g, living: living.g, shop: shop.g, boatClear: (x, z) => !(Math.abs(x) < 2.6 && Math.abs(z + 4.2) < 1.4) && !(Math.abs(x) < 0.6 && z > -4) && !(x < -1.6 && x > -4 && Math.abs(z + 5.2) < 1) }; if (!crashed) dressNature(o, LITE); dressStreet(o); dressHome(o); dressTable(o); }).catch(e => console.warn('assets', e.message));
xrReady();
$('start').onclick = () => begin(false); $('start-room').onclick = () => begin(true);
async function begin(withRoom) {
  ROOM = withRoom; DRAG = !ROOM; if (DRAG) look.gyro = false; const xr = ROOM && !TOUCH && !/noxr/.test(Q) && navigator.xr ? enterRoom() : null; // ישר מהלחיצה: הדפדפן דורש את זה
  await Promise.all(["500 40px Heebo", "700 40px 'Amatic SC'", "500 40px 'Frank Ruhl Libre'"].map(f => document.fonts.load(f, 'אבג')));
  initAudio(); if (xr) { $('start').disabled = $('start-room').disabled = true; $('start-room').textContent = 'רגע…'; await xr; }
  if (!XR && mobile) document.documentElement.requestFullscreen?.().catch(() => { }); navigator.wakeLock?.request('screen').catch(() => { });
  // מדורג: קודם מסך שחור, אחר כך הגרפיקה, ורק כשהיא יציבה המצלמה וזיהוי היד
  $('start').disabled = $('start-room').disabled = true; $(ROOM ? 'start-room' : 'start').textContent = 'רגע…'; logAt('בונה גרפיקה'); await sleep(120);
  // הנכסים המוכנים. אם הרשת איטית, המשחק מתחיל עם העולם הפשוט ולא מחכה
  logAt('טוען נכסים'); await Promise.race([assetsReady, sleep(12000)]); if (!await peopleReady) try { await loadPeople('./assets/people.glb?v=31'); } catch (e) { $('start').textContent = $('start-room').textContent = 'אין חיבור. לרענן את הדף'; return; }
  person('avner', new THREE.Vector3(0, 0, -40)); // כדי שהחומר של הדמויות ייבנה עכשיו ולא באמצע סצנה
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
if (SHELF.runs || SHELF.why.length) { $('shelf').innerHTML = shelfHTML(); $('shelf').hidden = false; }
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
  phone.update(dt, t); updateWalk(dt); updateHands(dt); updateTouch(dt); shav.tick(dt); if (roomView.mesh.visible && !roomView.update(camFeed(), camera.aspect, !!hands?.mirror && !XR)) roomView.U.k.value *= 1;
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
      if (!b.userData.small || !back) { const mxx = Math.max(0, 0.96 - bw); let nx1 = back ? Math.sign(_q.x || 1) * mxx : THREE.MathUtils.clamp(nx0, -mxx, mxx), ny2 = THREE.MathUtils.clamp(back ? 0.2 : ny0, -0.7, 0.93 - bh * 2); let ny1 = ny2; if (!b.userData.small && !back && ny0 - ny2 > 0.12 && camera.aspect > 1) { // אין מקום מעל הראש: הבועה זזה הצידה, ולא מכסה את הפנים
          const sd = b.userData.sd ??= nx0 > 0.1 ? -1 : 1, off = bw + 0.24 / (dz * hF * camera.aspect); nx1 = THREE.MathUtils.clamp(nx0 + sd * off * Math.min(1, (ny0 - ny2) / 0.3), -mxx, mxx); }
        if (b.userData.small) { for (const q of placed) if (Math.abs(q.x - nx1) < q.w + bw && Math.abs(q.y - ny1) < bh * 2.1) ny1 = q.y + bh * 2.15; placed.push({ x: nx1, y: ny1, w: bw }); } // תוויות לא עולות זו על זו
        if (!b.userData.small || Math.abs(nx0) < 1.05) b.position.set(nx1 * dz * hF * camera.aspect, ny1 * dz * hF, -dz).applyMatrix4(camera.matrixWorld); }
      const D2 = Math.max(0.6, b.position.distanceTo(camPos)); b.scale.set(hh * fit * D2 * b.userData.aspect, hh * fit * D2, 1); }
    const target = b.userData.out ? 0 : 1; b.material.opacity += (target - b.material.opacity) * Math.min(1, dt * 8);
  }
  for (const m of markers) { const u = m.userData; u.ring.material.opacity += (u.on * 0.9 - u.ring.material.opacity) * Math.min(1, dt * 5); u.arrow.material.opacity = 0; u.arrow.position.y = u.h + Math.abs(Math.sin(t * 3)) * 0.12; u.ring.rotation.z += dt * 0.3; const d = m.position.distanceTo(camPos); u.arrow.scale.setScalar(Math.max(0.12, Math.min(0.3, d * 0.06))); }
  if (dust.visible) { const dp = dust.geometry.attributes.position, db = dust.userData.base; for (let i = 0; i < dp.count; i++) { dp.array[i * 3] = db[i * 3] + Math.sin(t * 0.15 + i) * 0.3; dp.array[i * 3 + 1] = db[i * 3 + 1] + Math.sin(t * 0.22 + i * 1.7) * 0.15; } dp.needsUpdate = true; }
  const f = 1 + Math.sin(t * 13) * 0.02 + Math.sin(t * 4.1) * 0.04; W.lamp.light.intensity = 4 * f * lampK; W.lamp.glow.material.opacity = 0.9 * f * lampK; W.lamp.glow.visible = lampK > 0.05;
  W.catTail.rotation.z = 1.3 + Math.sin(t * 1.3) * 0.25;
  W.laundry.forEach((s, i) => { s.rotation.x = Math.sin(t * 1.7 + i) * 0.05; });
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
  let low = false; const bx = $('spots'), list = !started || moving ? [] : contact && !contact.free ? [{ obj: contact.obj, radius: 0.3, k: hintProg || 0, hot: contact.on }] : phoneTap ? phoneSpots() : [...(contact && !(contact.on && !['take', 'give'].includes(contact.kind)) ? [contact.spot ??= { obj: contact.obj, radius: contact.r }].map(t => Object.assign(t, { k: hintProg || 0, hot: contact.on })) : []), ...taps.filter(t => !t.touchOnly && t.radius > 0.05), ...NOTES.filter(n => noteOpen(n) && noteNear(n)).map(n => n.tg), ...(chestNear() && TOUCH ? DIALS : [])].filter(shown);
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
setInterval(() => { const t = performance.now() / 1000; W.foam.position.x = -15.5 + Math.sin(t * 0.7) * 0.5; W.steam.forEach((s, i) => { const k = (t * 0.45 + i / 3) % 1; s.position.set(Math.sin(t * 2 + i) * 0.03, 0.2 + k * 0.32, 0); s.material.opacity = 0.32 * (1 - k); }); }, 70);
window.__dbg = { outro, uiDemo: () => { const m = cast.mom; say(m, 'הוא קנה לי את זה. לפני 19 שנה.'); setGoal('לשאול מישהו: למה היא לא ירדה למים?'); $('mission-t').textContent = 'למה לא ירדה למים? כי אמא לא יודעת לשחות.'; $('mission-x').textContent = PHRASE.mom.sail; setTimeout(() => $('mission').classList.add('on'), 100); onTapOn(boat.userData.hull, () => { }, 0.6); marker(new THREE.Vector3(-1, 0, -2.6), 0.55, 1.1); }, scene, shed, chest, jigsaw, snapshot, get look() { return look; }, markers, goTo, palmScene, boxScene, gal: (t, pl, a, b, c) => { document.body.classList.remove('dream'); $('fade').classList.remove('on'); clearCast(); setTime(t); setPlace(pl); phone.g.visible = false; truck.g.visible = t === 'dawn'; rig.position.set(...a); aim(new THREE.Vector3(...b), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))); for (const [k, q, s] of c) { const P = person(k, new THREE.Vector3(...q)); face(P, rig.position); if (s) { P.userData.sit = 1; P.position.y = -0.2; } } }, get XR() { return XR; }, get ROOM() { return ROOM; }, room, slot, steps, get dials() { return DIALS.map(d => { const q = screenOf(d); return q && [q.x, q.y]; }); }, chest, extras: () => extras().length, onMotion, traces: () => traces(), view: (t, pl, a, b) => { document.body.classList.remove('dream'); $('fade').classList.remove('on'); setTime(t); setPlace(pl); rig.position.set(...a); aim(new THREE.Vector3(...b), Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2]))); }, openNotes: () => NOTES.filter(noteOpen).map(n => { const q = screenOf(n.tg); return { id: n.id, p: n.s.getWorldPosition(new THREE.Vector3()).toArray(), s: q && [q.x, q.y] }; }), aimAt: a => aim(new THREE.Vector3(...a)),  phoneAt: (x, y) => { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), camera); return phone.hit(r); }, get wantPhone() { return !!phoneTap; },  get hands() { return hands; }, set hands(h) { hands = h; }, ghost, get hold() { return contact; }, get holding() { return !!holding; }, limit: p => limit(p), camera, held, hov, renderer, get still() { return still; }, S, look, next: () => waitTap?.(), act: () => pend?.tap?.(), choose: id => pend?.choose?.(id), get pend() { return pend; }, phone, get rig() { return rig.position; }, cast };
