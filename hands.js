// הידיים של השחקן, מהמצלמה: מושיטים את היד אל מאחורי הטלפון, והיא נכנסת לעולם של אורי.
// MediaPipe Hand Landmarker (מקומי, בלי שרת). רץ ב־Web Worker, על כל פריים חדש של המצלמה,
// עם מסנן One Euro: יציב כשהיד עומדת, מהיר כשהיא זזה. בין זיהוי לזיהוי המיקום נחזה לפי המהירות.
// מחזיר: מיקום על המסך, 21 נקודות תלת־ממדיות של היד (למודל היד), צד כף היד, ומחוות.

class OneEuro { // Casiez et al. 2012
  constructor(minCut = 1, beta = 0, dCut = 1) { Object.assign(this, { minCut, beta, dCut, x: null, dx: 0, t: 0 }); }
  a(cut, dt) { const r = 2 * Math.PI * cut * dt; return r / (r + 1); }
  f(x, t) {
    if (this.x === null) { this.x = x; this.t = t; return x; }
    const dt = Math.max(1e-3, (t - this.t) / 1000); this.t = t;
    const dx = (x - this.x) / dt; this.dx += (dx - this.dx) * this.a(this.dCut, dt);
    this.x += (x - this.x) * this.a(this.minCut + this.beta * Math.abs(this.dx), dt); return this.x;
  }
  reset() { this.x = null; this.dx = 0; }
}
const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y), d3 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);

async function workerDetector(cpu) {
  const w = new Worker(new URL('./hands-worker.js?v=191', import.meta.url), { type: 'module' });
  let delegate;
  try {
    delegate = await new Promise((ok, no) => { const to = setTimeout(() => no(new Error('timeout')), 60000); w.onmessage = e => { clearTimeout(to); e.data.ready ? ok(e.data.delegate) : no(new Error(e.data.error)); }; w.onerror = e => { clearTimeout(to); no(new Error(e.message || 'worker')); }; w.postMessage({ init: true, cpu }); });
  } catch (e) { w.terminate(); throw e; }
  let cb = null; const st = { inf: 0, crop: false, miss: 0 }; w.onmessage = e => { st.inf += ((e.data.inf || 0) - st.inf) * 0.2; cb?.(e.data.res); };
  return {
    kind: 'worker ' + delegate, st,
    // חיתוך: כשאין יד, מחפשים לסירוגין בכל התמונה ובריבוע שבמרכז (שם יד רחוקה נראית גדולה יותר לזיהוי). כשנמצאה, נשארים באותו חיתוך
    detect: async (video, ts) => { const W = video.width || video.videoWidth, H = video.height || video.videoHeight, sq = st.crop, s = Math.min(W, H) * 0.92, sx = sq ? (W - s) / 2 : 0, sy = sq ? (H - s) / 2 : 0, sw = sq ? s : W, sh = sq ? s : H, rw = sq ? 288 : 384; let frame; try { frame = await createImageBitmap(video, sx, sy, sw, sh, { resizeWidth: rw, resizeHeight: Math.round(rw * sh / sw), resizeQuality: 'low' }); } catch (e) { frame = await createImageBitmap(video, sx, sy, sw, sh); }
      return new Promise((r, no) => { const to = setTimeout(() => no(new Error('stuck')), 4000); cb = v => { clearTimeout(to); if (v?.L) { st.miss = 0; if (sq) v.L = v.L.map(p => ({ ...p, x: (sx + p.x * sw) / W, y: (sy + p.y * sh) / H })); } else if (++st.miss % 4 === 0) st.crop = !st.crop; r(v); }; w.postMessage({ frame, ts }, [frame]); }); },
    close: () => w.terminate(),
  };
}
async function localDetector(cpu = false) {
  const { FilesetResolver, HandLandmarker } = await import('./vendor/mediapipe/vision_bundle.mjs');
  const files = await FilesetResolver.forVisionTasks(new URL('./vendor/mediapipe/wasm', import.meta.url).href);
  const opts = d => ({ baseOptions: { modelAssetPath: new URL('./vendor/mediapipe/hand_landmarker.task', import.meta.url).href, delegate: d }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.35, minHandPresenceConfidence: 0.35, minTrackingConfidence: 0.35 });
  let lm, dg = 'GPU'; try { if (cpu) throw 0; lm = await HandLandmarker.createFromOptions(files, opts('GPU')); } catch (e) { dg = 'CPU'; lm = await HandLandmarker.createFromOptions(files, opts('CPU')); }
  const st = { inf: 0 };
  return {
    kind: 'local ' + dg, st,
    detect: async (video, ts) => { const t0 = performance.now(), r = lm.detectForVideo(video, ts); st.inf += (performance.now() - t0 - st.inf) * 0.2; return r.landmarks?.[0] ? { L: r.landmarks[0], WL: r.worldLandmarks[0], hd: r.handedness?.[0]?.[0]?.categoryName } : null; },
    close: () => lm.close(),
  };
}

// טעינת המודל (כ־20MB) מתחילה כבר במסך הפתיחה, ברקע. ברירת המחדל: worker על המעבד הרגיל,
// כי המעבד הגרפי עסוק בציור המשחק, ושני הדברים יחד מעכבים זה את זה. ?gpu ו־?local להשוואה
let ready = null;
export function preloadHands() {
  const q = location.search;
  ready ??= (/local/.test(q) ? localDetector(false) : workerDetector(!/gpu/.test(q)).catch(e => { console.warn('hands worker', e); return localDetector(true); }));
  ready.catch(() => { ready = null; });
  return ready;
}

export async function startHands({ facing = 'environment', video = null } = {}) {
  if (!video) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } }, audio: false });
    video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play();
  }
  const det = await preloadHands();
  const mirror = facing === 'user';
  const fx = new OneEuro(2.2, 3), fy = new OneEuro(2.2, 3), fs = new OneEuro(1.0, 2);
  const fp = Array.from({ length: 63 }, () => new OneEuro(2.5, 25));
  const fl = Array.from({ length: 42 }, () => new OneEuro(3, 60)), fu = new OneEuro(3, 60), fv = new OneEuro(3, 60);
  const H = {
    L: null, cu: 0.5, cv: 0.5, pu: 0.5, pv: 0.5, vu: 0, vv: 0, point: false, map: null, _st: 0, // נקודות בתמונה, מרכז היד, מרכז חזוי
    video, mirror, kind: det.kind, present: false, x: 0, y: 0, px: 0, py: 0, size: 0, open: 0, pinch: false, fist: false, vx: 0, vy: 0, lost: 0,
    inf: 0, pts: Array.from({ length: 21 }, () => [0, 0, 0]), palmSign: 1, rate: 0, lag: 0,
    onPinch: null, onGrab: null, onPush: null,
    fingers: 0, grip: false, _gh: [], _fh: [], _busy: false, _vt: -1, _last: 0, _hist: [], _n: 0, _t0: performance.now(),
    // לקרוא מכל פריים של הרינדור: שולח פריים חדש לזיהוי כשהקודם גמר, ומחשב מיקום חזוי
    tick(now) {
      const k = Math.min(0.09, (now - this._last + this.lag * 0.6) / 1000); // מפצים על ההשהיה הנמדדת
      this.px = Math.max(-1.1, Math.min(1.1, this.x + this.vx * k)); this.py = Math.max(-1.1, Math.min(1.1, this.y + this.vy * k));
      const kc = Math.min(0.08, (now - this._last + this.lag * 0.8) / 1000); this.pu = this.cu + this.vu * kc; this.pv = this.cv + this.vv * kc;
      if (now - this._st < 38) return; // עד כ־25 זיהויים בשנייה: מספיק ליד, ולא מחמם את המכשיר
      if (this._busy || video.readyState < 2 || video.currentTime === this._vt) return;
      if (det.kind === 'local' && now - this._last < 40) return; // בלי worker: לא לחנוק את הרינדור
      this._busy = true; this._st = now; this._vt = video.currentTime; const ts = now;
      det.detect(video, ts).then(r => this._take(r, ts)).catch(() => { }).finally(() => { this._busy = false; });
    },
    _take(r, ts) {
      const now = performance.now(); this.lag += (now - ts - this.lag) * 0.2; this.inf = det.st.inf; this._n++; this.rate = this._n / ((now - this._t0) / 1000);
      if (!r) { if (this.present && now - this._last > 420) { this.present = false; this.pinch = this.fist = false; this.fingers = 0; this._fh = []; this.grip = false; this._gh = []; this.vx = this.vy = 0; [fx, fy, fs, fu, fv, ...fp, ...fl].forEach(f => f.reset()); } return; }
      const { L, WL } = r; this.lost = 0;
      // צורת היד בתלת־ממד (מטרים, סביב מרכז היד), במערכת של המצלמה ב־three: x ימינה, y למעלה, z אל המצלמה
      const sx = mirror ? -1 : 1;
      WL.forEach((p, i) => { const o = this.pts[i]; o[0] = fp[i * 3].f(p.x * sx, ts); o[1] = fp[i * 3 + 1].f(-p.y, ts); o[2] = fp[i * 3 + 2].f(-p.z, ts); });
      // איזה צד של כף היד פונה אלינו: לפי יד ימין/שמאל (נבדק מול תמונות של ידיים אמיתיות)
      this.palmSign = (r.hd === 'Right' ? 1 : -1) * sx;
      const palm = d3(WL[0], WL[9]) || 0.001;
      const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([t, p]) => d3(WL[t], WL[0]) > d3(WL[p], WL[0]) * 1.1).length;
      const pd = d3(WL[4], WL[8]) / palm, pinch = this.pinch ? pd < 0.45 : pd < 0.3, fist = ext === 0 && !pinch;
      const cx = (L[0].x + L[9].x) / 2, cy = (L[0].y + L[9].y) / 2;
      this.L = L.map((p, i) => ({ x: fl[i * 2].f(p.x, ts), y: fl[i * 2 + 1].f(p.y, ts) }));
      this.cu = fu.f(cx, ts); this.cv = fv.f(cy, ts); this.vu = fu.dx; this.vv = fv.dx;
      const up = (t, p, m) => d3(WL[t], WL[0]) > d3(WL[p], WL[0]) * m; this.point = up(8, 6, 1.1) && [[12, 10], [16, 14], [20, 18]].filter(([t, p]) => up(t, p, 1.05)).length <= 1; // אצבע מורה
      this._gh.push(pinch || fist ? 1 : 0); if (this._gh.length > 5) this._gh.shift(); { const c = this._gh.reduce((a, b) => a + b, 0); this.grip = this.grip ? c >= 2 : c >= 3; } // יד סגורה או צובטת, יציב
      // כמה אצבעות זקופות (0 עד 5), יציב: רוב מתוך הזיהויים האחרונים. אגודל: ישר, ורחוק מכף היד
      const seg = (a, b) => [WL[b].x - WL[a].x, WL[b].y - WL[a].y, WL[b].z - WL[a].z], s1 = seg(2, 3), s2 = seg(3, 4), cos = (s1[0] * s2[0] + s1[1] * s2[1] + s1[2] * s2[2]) / ((Math.hypot(...s1) * Math.hypot(...s2)) || 1);
      const thumb = cos > 0.75 && d3(WL[4], WL[17]) > d3(WL[3], WL[17]) * 1.06 && d3(WL[4], WL[5]) > palm * 0.5; this._fh.push(ext + (thumb ? 1 : 0)); if (this._fh.length > 9) this._fh.shift();
      const cnt = [0, 0, 0, 0, 0, 0]; this._fh.forEach(v => cnt[v]++); const top = cnt.indexOf(Math.max(...cnt)); if (cnt[top] >= 5) this.fingers = top;
      if (this.map) { const q = this.map(this, this.L[8].x, this.L[8].y), c = (v) => Math.max(-1, Math.min(1, v)); this.x = fx.f(c(q[0]), ts); this.y = fy.f(c(q[1]), ts); }
      const nx = Math.max(-1, Math.min(1, (mirror ? 0.5 - cx : cx - 0.5) * 2.4)), ny = Math.max(-1, Math.min(1, (0.5 - cy) * 2.4));
      const img = d2(L[0], L[9]);
      if (!this.map) { this.x = fx.f(nx, ts); this.y = fy.f(ny, ts); } this.size = fs.f(img, ts); this.vx = fx.dx; this.vy = fy.dx; this._last = now; this.open = ext;
      // דחיפה: כף פתוחה שמתרחקת מהמצלמה מהר (היד קטנה). במצלמה קדמית: מתקרבת
      this._hist.push({ t: ts, s: img }); while (this._hist.length && ts - this._hist[0].t > 350) this._hist.shift();
      const s0 = this._hist[0]?.s || img, ds = (img - s0) / s0;
      if (ext >= 3 && this.present && (mirror ? ds > 0.22 : ds < -0.2) && ts - (this._push || 0) > 700) { this._push = ts; this._hist = []; this.onPush?.(); }
      if (pinch && !this.pinch && this.present) this.onPinch?.(this.x, this.y);
      if (fist && !this.fist && this.present) this.onGrab?.(this.x, this.y);
      this.pinch = pinch; this.fist = fist; this.present = true;
    },
    stop() { video.srcObject?.getTracks().forEach(t => t.stop()); det.close(); },
  };
  return H;
}
