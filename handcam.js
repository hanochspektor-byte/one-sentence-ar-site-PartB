// היד האמיתית של השחקן, חתוכה מתמונת המצלמה ומונחת בתוך העולם של אורי.
// התמונה עצמה חיה (בלי לחכות לזיהוי). הזיהוי נותן רק אזור רחב סביב היד, וצבע העור מחדד את הקצוות.
import * as THREE from 'three';

const BONES = [[0, 1, 2, 3, 4], [0, 5, 6, 7, 8], [0, 9, 10, 11, 12], [0, 13, 14, 15, 16], [0, 17, 18, 19, 20], [5, 9, 13, 17]];
const AMP = 1.35, SIZE = 0.78; // תנועה קטנה מגיעה לכל המסך; היד מעט קטנה יותר, שלא תסתיר

export function makeRealHand() {
  let amp = AMP, size = SIZE, raw = false; // raw: בחדר האמיתי. היד במקומה המדויק, בלי הגדלה ובלי שרוול
  const cv = document.createElement('canvas'); cv.width = cv.height = 192; const x = cv.getContext('2d');
  const sm = document.createElement('canvas'); sm.width = 64; sm.height = 64; const sx = sm.getContext('2d', { willReadFrequently: true });
  const U = { map: { value: null }, mask: { value: null }, off: { value: new THREE.Vector2() }, halfS: { value: new THREE.Vector2(1, 1) }, shift: { value: new THREE.Vector2() }, skin: { value: new THREE.Vector3(0.6, 0.42, 0.58) }, tint: { value: new THREE.Color(1, 1, 1) }, k: { value: 0 }, raw: { value: 0 }, px: { value: new THREE.Vector2(1 / 640, 1 / 480) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: U, transparent: true, side: THREE.DoubleSide, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'uniform vec2 off,halfS;varying vec2 v;void main(){v=uv*2.-.5;gl_Position=vec4(off+position.xy*halfS,0.,1.);}',
    fragmentShader: `uniform sampler2D map,mask;uniform vec2 shift,px;uniform vec3 skin,tint;uniform float k,raw;varying vec2 v;
      vec3 ycc(vec3 c){return vec3(dot(c,vec3(.299,.587,.114)),dot(c,vec3(-.169,-.331,.5))+.5,dot(c,vec3(.5,-.419,-.081))+.5);}
      void main(){
        vec4 m=texture2D(mask,(v-shift+.5)*.5); if(m.r+m.g<.03)discard;
        float inside=step(0.,v.x)*step(v.x,1.)*step(0.,v.y)*step(v.y,1.);
        vec3 c=texture2D(map,v).rgb*.4+(texture2D(map,v+px*vec2(1.5,0.)).rgb+texture2D(map,v-px*vec2(1.5,0.)).rgb+texture2D(map,v+px*vec2(0.,1.5)).rgb+texture2D(map,v-px*vec2(0.,1.5)).rgb)*.15;
        vec3 y=ycc(c); float d=length(vec3((y.x-skin.x)*.12,y.yz-skin.yz));
        float sat=length(skin.yz-.5), cs=dot(y.yz-.5,normalize(skin.yz-.5+1e-4))/max(sat,.02); // כמה מהגוון של העור יש בפיקסל: רקע לבן או אפור = 0
        float tol=mix(.05,.12,smoothstep(.35,.95,m.r)), hue=smoothstep(.22,.48,cs);
        float a=(1.-smoothstep(tol*.7,tol*1.25,d))*mix(hue,1.,smoothstep(.07,.03,sat))*smoothstep(.08,.4,m.r)*inside;
        vec3 h=c*clamp(.56/max(skin.x,.05),.7,1.8); h=h/(1.+max(vec3(0.),h-.7)*.5); h=mix(vec3(dot(h,vec3(.33))),h,1.15);
        float s=smoothstep(.35,.65,m.g); float r=m.b*2.-1.; vec3 cloth=vec3(.40,.46,.54)*(.62+.45*sqrt(max(0.,1.-r*r)));
        vec3 o=mix(h,cloth,s)*tint*mix(.82,1.,max(a,s)); a=max(a,s)*k; if(a<.01)discard; gl_FragColor=vec4(raw>.5?texture2D(map,v).rgb:min(o,1.),a);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); mesh.frustumCulled = false; mesh.renderOrder = 45; mesh.visible = false;
  mesh.castShadow = false; const maskT = new THREE.CanvasTexture(cv); maskT.generateMipmaps = false; maskT.minFilter = THREE.LinearFilter; U.mask.value = maskT;
  let seen = -1, sampT = 0, ex = 1, ey = 1;
  const fit = (video, aspect) => { const va = (video.videoWidth || 4) / (video.videoHeight || 3); ex = Math.max(1, va / aspect); ey = Math.max(1, aspect / va); return va; };
  // מנקודה בתמונת המצלמה (0..1) למסך (-1..1). c = מרכז היד
  const map = (H, u, v, cu = H.cu, cv_ = H.cv) => { const m = H.mirror ? -1 : 1, C = [(2 * cu - 1) * ex * m, (1 - 2 * cv_) * ey], P = [(2 * u - 1) * ex * m, (1 - 2 * v) * ey]; return [C[0] * (amp - size) + P[0] * size, C[1] * (amp - size) + P[1] * size]; };
  function drawMask(L, va) {
    const w = Math.round(176 * Math.max(1, va)), h = Math.round(176 * Math.max(1, 1 / va)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; maskT.dispose(); }
    const P = L.map(p => [(p.x + 0.5) * w / 2, (p.y + 0.5) * h / 2]), dist = (a, b) => Math.hypot(P[a][0] - P[b][0], P[a][1] - P[b][1]);
    const s = Math.max(dist(0, 9), dist(5, 17) * 1.25, dist(0, 5), 4); x.globalCompositeOperation = 'source-over'; x.fillStyle = '#000'; x.fillRect(0, 0, w, h); x.lineCap = x.lineJoin = 'round';
    for (const [col, lw, pw] of [['#600', 0.42, 0.5], ['#f00', 0.2, 0.3]]) {
      x.strokeStyle = x.fillStyle = col; x.lineWidth = lw * s;
      for (const b of BONES) { x.beginPath(); b.forEach((i, j) => (j ? x.lineTo(...P[i]) : x.moveTo(...P[i]))); x.stroke(); }
      x.lineWidth = pw * s; x.beginPath(); [0, 1, 5, 9, 13, 17].forEach((i, j) => (j ? x.lineTo(...P[i]) : x.moveTo(...P[i]))); x.closePath(); x.fill(); x.stroke();
      const dx0 = (P[0][0] - P[9][0]) / s, dy0 = (P[0][1] - P[9][1]) / s; x.lineWidth = (lw === 0.2 ? 0.5 : 0.75) * s; x.beginPath(); x.moveTo(...P[0]); x.lineTo(P[0][0] + dx0 * s * 0.7, P[0][1] + dy0 * s * 0.7); x.stroke();
    }
    if (raw) { maskT.needsUpdate = true; return; }
    // השרוול של אורי: מכסה את האמה, כך שהבגד של השחקן לא נכנס למשחק
    let dx = P[0][0] - (P[5][0] + P[17][0]) / 2, dy = P[0][1] - (P[5][1] + P[17][1]) / 2; const l = Math.hypot(dx, dy) || 1; if (l < s * 0.35) { dy += s * 0.5; } const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const q = (t, r) => [P[0][0] + dx * s * t - dy * s * r, P[0][1] + dy * s * t + dx * s * r], g = x.createLinearGradient(...q(1, -0.55), ...q(1, 0.55)); g.addColorStop(0, '#00ff00'); g.addColorStop(1, '#00ffff');
    x.globalCompositeOperation = 'lighter'; x.fillStyle = g; x.beginPath(); x.moveTo(...q(0.32, -0.38)); x.lineTo(...q(0.32, 0.38)); x.lineTo(...q(7, 0.85)); x.lineTo(...q(7, -0.85)); x.closePath(); x.fill();
    maskT.needsUpdate = true;
  }
  function sample(video, L) { // צבע העור של השחקן, באור שבו הוא נמצא עכשיו
    sx.drawImage(video, 0, 0, 64, 64); const d = sx.getImageData(0, 0, 64, 64).data, pts = [[0, 9], [5, 17], [9, 9], [13, 0], [5, 0], [17, 0], [9, 13]]; const out = [];
    for (const [a, b] of pts) { const px = Math.max(0, Math.min(63, (L[a].x + L[b].x) * 32 | 0)), py = Math.max(0, Math.min(63, (L[a].y + L[b].y) * 32 | 0)), i = (py * 64 + px) * 4, q = 255 * (video.gain || 1), r = d[i] / q, g = d[i + 1] / q, bl = d[i + 2] / q; out.push([0.299 * r + 0.587 * g + 0.114 * bl, -0.169 * r - 0.331 * g + 0.5 * bl + 0.5, 0.5 * r - 0.419 * g - 0.081 * bl + 0.5]); }
    const med = k => out.map(o => o[k]).sort((a, b) => a - b)[3]; return new THREE.Vector3(med(0), med(1), med(2));
  }
  function update(H, aspect, now, dt, pull) {
    const on = H.present && H.L; U.k.value += ((on ? 1 : 0) - U.k.value) * Math.min(1, dt * 14); mesh.visible = U.k.value > 0.02 && !!H.L; if (!mesh.visible) return;
    if (!U.map.value) { let t = H.video.tex; if (!t) { t = new THREE.VideoTexture(H.video); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; } U.map.value = t; U.px.value.set(1 / (H.video.videoWidth || 640), 1 / (H.video.videoHeight || 480)); }
    const va = fit(H.video, aspect);
    if (on && H._n !== seen) { seen = H._n; drawMask(H.L, va); if (now - sampT > 300) { const c = sample(H.video, H.L); U.skin.value.lerp(c, sampT ? 0.35 : 1); sampT = now; } }
    U.shift.value.set((H.pu - H.cu), -(H.pv - H.cv));
    const o = map(H, 0.5, 0.5, H.pu, H.pv); U.off.value.set(o[0] + pull[0], o[1] + pull[1]); U.halfS.value.set(2 * ex * size * (H.mirror ? -1 : 1), 2 * ey * size);
  }
  return { mesh, update, map, fit, setRaw(on) { raw = on; U.raw.value = on ? 1 : 0; amp = on ? 1 : AMP; size = on ? 1 : SIZE; }, reset() { U.map.value = null; mesh.visible = false; U.k.value = 0; }, tint: U.tint.value };
}
