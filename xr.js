// מיקום אמיתי בחדר: מעקב ה־AR של המכשיר (WebXR, על בסיס ARCore) נותן לכל פריים איפה המכשיר ולאן הוא מסתכל, בסנטימטרים.
// המשחק עצמו מצויר כרגיל, עם המצלמה שלו: מה־AR לוקחים רק את התנועה, ואת תמונת המצלמה בשביל היד.
import * as THREE from 'three';

let ok = null;
export const xrReady = () => (ok ??= (async () => { try { return !!navigator.xr && await navigator.xr.isSessionSupported('immersive-ar'); } catch (e) { return false; } })());

// חייב לרוץ ישר מתוך הלחיצה על הכפתור. zoom = כמה פיקסלים לצייר ביחס למסך
export async function startXR(renderer, { zoom = 0.6, onFrame, onEnd }) {
  const gl = renderer.getContext();
  const session = await navigator.xr.requestSession('immersive-ar', { optionalFeatures: ['local', 'dom-overlay', 'camera-access'], domOverlay: { root: document.body } });
  const has = f => !session.enabledFeatures || [...session.enabledFeatures].includes(f); if (!has('dom-overlay')) { await session.end(); throw new Error('no dom-overlay'); } // בלי שכבת הדף אין כתוביות
  let layer, ref, binding = null;
  try {
    await gl.makeXRCompatible?.();
    const full = XRWebGLLayer.getNativeFramebufferScaleFactor?.(session) || 1;
    layer = new XRWebGLLayer(session, gl, { antialias: false, alpha: true, depth: true, stencil: false, framebufferScaleFactor: full * zoom });
    session.updateRenderState({ baseLayer: layer, depthNear: 0.03, depthFar: 200 }); ref = await session.requestReferenceSpace('local');
  } catch (e) { session.end().catch(() => { }); throw e; }
  const rt = new THREE.WebGLRenderTarget(layer.framebufferWidth, layer.framebufferHeight, { format: THREE.RGBAFormat, type: THREE.UnsignedByteType, colorSpace: renderer.outputColorSpace, stencilBuffer: false });
  rt.isXRRenderTarget = true; renderer.setRenderTargetFramebuffer(rt, layer.framebuffer);
  try { binding = new XRWebGLBinding(session, gl); } catch (e) { }

  const X = { session, pose: null, seen: 0, scale: 1, cam: null, hasCam: !!binding?.getCameraImage && has('camera-access'),
    aspect: () => rt.viewport.z / Math.max(1, rt.viewport.w),
    begin() { renderer.setRenderTarget(rt); },
    end() { gl.colorMask(false, false, false, true); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); gl.colorMask(true, true, true, true); renderer.resetState(); renderer.setRenderTarget(null); }, // אטום: שהחדר האמיתי לא יציץ מתחת לציור
    stop: () => session.end().catch(() => { }) };

  // תמונת המצלמה: כטקסטורה (ליד שעל המסך) וכקנבס קטן (לזיהוי היד). הקנבס מתחזה לווידאו, כך ששאר הקוד לא משתנה
  const cam = document.createElement('canvas'), cx = cam.getContext('2d', { willReadFrequently: true }); cam.width = 320; cam.height = 240; Object.assign(cam, { videoWidth: 640, videoHeight: 480, readyState: 0, currentTime: 0, big: false, tex: new THREE.ExternalTexture(null) });
  cam.tex.colorSpace = THREE.NoColorSpace; cam.tex.minFilter = cam.tex.magFilter = THREE.LinearFilter; cam.tex.generateMipmaps = false;
  const small = new THREE.WebGLRenderTarget(320, 240, { depthBuffer: false }), qs = new THREE.Scene(), qc = new THREE.Camera();
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms: { t: { value: cam.tex }, g: { value: 1 } }, depthTest: false, depthWrite: false, toneMapped: false, vertexShader: 'varying vec2 v;void main(){v=vec2(uv.x,1.-uv.y);gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'uniform sampler2D t;varying vec2 v;uniform float g;void main(){gl_FragColor=vec4(min(texture2D(t,v).rgb*g,1.),1.);}' })); quad.frustumCulled = false; qs.add(quad);
  let busy = false, last = 0, buf = null;
  function grab(now) { // קריאה אסינכרונית: לא עוצרת את הציור
    if (busy || now - last < 38) return; last = now; busy = true;
    const w = cam.big ? Math.min(1280, cam.videoWidth) : 448, h = Math.max(1, Math.round(w * cam.videoHeight / cam.videoWidth)); if (small.width !== w || small.height !== h) { small.setSize(w, h); buf = null; } buf ??= new Uint8Array(w * h * 4);
    renderer.setRenderTarget(small); renderer.render(qs, qc); renderer.setRenderTarget(null); const b = buf;
    renderer.readRenderTargetPixelsAsync(small, 0, 0, w, h, b).then(() => { if (cam.width !== w || cam.height !== h) { cam.width = w; cam.height = h; } { let m = 0, c = 0; for (let i = 0; i < b.length; i += 1604) { m += b[i] * 0.3 + b[i + 1] * 0.59 + b[i + 2] * 0.11; c++; } const G = quad.material.uniforms.g; m = m / c / 255 / G.value; G.value += (Math.max(1, Math.min(2.6, 0.42 / Math.max(m, 0.05))) - G.value) * 0.15; cam.gain = G.value; } // חדר חשוך: מבהירים לזיהוי
      cx.putImageData(new ImageData(new Uint8ClampedArray(b.buffer.slice(0)), w, h), 0, 0); cam.currentTime++; cam.readyState = 4; }).catch(() => { }).finally(() => { busy = false; });
  }

  let live = true;
  const tick = (now, frame) => {
    if (!live) return; session.requestAnimationFrame(tick);
    const vp = frame.getViewerPose(ref), view = vp?.views[0]; let camOn = false;
    if (view) {
      const p = vp.transform.position, q = vp.transform.orientation; X.pose ??= { p: new THREE.Vector3(), q: new THREE.Quaternion() }; X.pose.p.set(p.x, p.y, p.z); X.pose.q.set(q.x, q.y, q.z, q.w); X.pose.sure = !vp.emulatedPosition; X.seen = now; X.fov = 2 * Math.atan(1 / view.projectionMatrix[5]) * 180 / Math.PI;
      try { view.requestViewportScale?.(X.scale); } catch (e) { }
      const v = layer.getViewport(view); if (v?.width) { rt.viewport.set(v.x, v.y, v.width, v.height); rt.scissor.set(v.x, v.y, v.width, v.height); }
      if (X.hasCam && view.camera) { const t = binding.getCameraImage(view.camera); if (t) { cam.tex.sourceTexture = t; cam.videoWidth = view.camera.width; cam.videoHeight = view.camera.height; X.cam = cam; camOn = true; } }
    } else if (X.pose) X.pose.sure = false;
    if (camOn) grab(now);
    onFrame();
  };
  session.addEventListener('end', () => { live = false; X.pose = null; small.dispose(); onEnd(); });
  session.requestAnimationFrame(tick);
  return X;
}
