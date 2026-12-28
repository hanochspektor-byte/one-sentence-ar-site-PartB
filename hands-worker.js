// זיהוי היד רץ כאן, מחוץ ל־thread הראשי, כדי שהרינדור לא ייתקע בזמן שהמודל עובד.
import { FilesetResolver, HandLandmarker } from './vendor/mediapipe/vision_bundle.mjs';

let lm = null, delegate = '';
const base = new URL('./vendor/mediapipe/', import.meta.url).href;
// ב־module worker אין importScripts, ולכן טוענים את ה־loader של ה־wasm בעצמנו, כסקריפט גלובלי
async function loader() { if (self.ModuleFactory) return; const src = await (await fetch(base + 'wasm/vision_wasm_internal.js')).text(); (0, eval)(src); }
const opts = d => ({ baseOptions: { modelAssetPath: base + 'hand_landmarker.task', delegate: d }, runningMode: 'VIDEO', numHands: 1, minHandDetectionConfidence: 0.35, minHandPresenceConfidence: 0.35, minTrackingConfidence: 0.35 });

onmessage = async ({ data: m }) => {
  if (m.init) {
    try {
      const files = await FilesetResolver.forVisionTasks(base + 'wasm');
      try { if (m.cpu) throw 0; await loader(); lm = await HandLandmarker.createFromOptions(files, opts('GPU')); delegate = 'GPU'; }
      catch (e) { await loader(); lm = await HandLandmarker.createFromOptions(files, opts('CPU')); delegate = 'CPU'; }
      postMessage({ ready: true, delegate });
    } catch (e) { postMessage({ error: String(e?.message || e) }); }
    return;
  }
  if (m.frame) {
    let res = null; const t0 = performance.now();
    try { const r = lm.detectForVideo(m.frame, m.ts); if (r.landmarks?.[0]) res = { L: r.landmarks[0], WL: r.worldLandmarks[0], hd: r.handedness?.[0]?.[0]?.categoryName }; } catch (e) { }
    m.frame.close?.();
    postMessage({ res, ts: m.ts, inf: performance.now() - t0 });
  }
};
