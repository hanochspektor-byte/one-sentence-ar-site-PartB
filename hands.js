// הידיים של השחקן, מהמצלמה: מושיטים את היד אל מאחורי הטלפון, והיא נכנסת לעולם של אורי.
// MediaPipe Hand Landmarker (מקומי, בלי שרת). מחזיר מיקום על המסך ומחוות: צביטה, אגרוף, כף פתוחה, תנועה.
import { FilesetResolver, HandLandmarker } from './vendor/mediapipe/vision_bundle.mjs';

const d2 = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

export async function startHands({ facing = 'environment', video = null } = {}) {
  if (!video) {
    const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: facing, width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
    video = document.createElement('video'); video.playsInline = true; video.muted = true; video.srcObject = stream; await video.play();
  }
  const files = await FilesetResolver.forVisionTasks(new URL('./vendor/mediapipe/wasm', import.meta.url).href);
  let lm;
  const opts = d => ({ baseOptions: { modelAssetPath: new URL('./vendor/mediapipe/hand_landmarker.task', import.meta.url).href, delegate: d }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.5, minTrackingConfidence: 0.4 });
  try { lm = await HandLandmarker.createFromOptions(files, opts('GPU')); } catch (e) { lm = await HandLandmarker.createFromOptions(files, opts('CPU')); }
  const mirror = facing === 'user';
  const H = {
    video, mirror, present: false, x: 0, y: 0, size: 0, open: 0, pinch: false, fist: false, vx: 0, vy: 0, vs: 0, lost: 0,
    onPinch: null, onGrab: null, onPush: null,
    _t: 0, _vt: -1, _hist: [],
    // לקרוא מכל פריים. הזיהוי עצמו רץ בערך 15 פעמים בשנייה
    tick(now) {
      if (now - this._t < 66 || video.readyState < 2 || video.currentTime === this._vt) return;
      this._t = now; this._vt = video.currentTime;
      let r; try { r = lm.detectForVideo(video, now); } catch (e) { return; }
      const L = r.landmarks?.[0];
      if (!L) { if (this.present && ++this.lost > 3) { this.present = false; this.pinch = this.fist = false; } return; }
      this.lost = 0;
      const w = L[0], palm = d2(w, L[9]) || 0.001;
      const ext = [[8, 6], [12, 10], [16, 14], [20, 18]].filter(([t, p]) => d2(L[t], w) > d2(L[p], w) * 1.12).length;
      const pinch = d2(L[4], L[8]) < palm * 0.32, fist = ext === 0 && !pinch;
      // מרכז היד (בין פרק כף היד לבסיס האצבע האמצעית), ממופה לקואורדינטות מסך -1..1, עם הגברה כדי להגיע לשוליים
      const cx = (L[0].x + L[9].x) / 2, cy = (L[0].y + L[9].y) / 2;
      const nx = Math.max(-1, Math.min(1, (mirror ? 0.5 - cx : cx - 0.5) * 2.6)), ny = Math.max(-1, Math.min(1, (0.5 - cy) * 2.6));
      const dt = 0.066, k = this.present ? 0.55 : 1;
      this.vx = (nx - this.x) / dt; this.vy = (ny - this.y) / dt; this.vs = (palm - this.size) / dt;
      this.x += (nx - this.x) * k; this.y += (ny - this.y) * k; this.size += (palm - this.size) * k; this.open = ext;
      // דחיפה: כף פתוחה שמתרחקת מהמצלמה מהר (היד קטנה). במצלמה קדמית: מתקרבת
      this._hist.push({ t: now, s: palm }); while (this._hist.length && now - this._hist[0].t > 350) this._hist.shift();
      const s0 = this._hist[0]?.s || palm, ds = (palm - s0) / s0;
      if (ext >= 3 && this.present && (mirror ? ds > 0.22 : ds < -0.2) && now - (this._push || 0) > 700) { this._push = now; this._hist = []; this.onPush?.(); }
      if (pinch && !this.pinch && this.present) this.onPinch?.(this.x, this.y);
      if (fist && !this.fist && this.present) this.onGrab?.(this.x, this.y);
      this.pinch = pinch; this.fist = fist; this.present = true;
    },
    stop() { video.srcObject?.getTracks().forEach(t => t.stop()); lm.close(); },
  };
  return H;
}
