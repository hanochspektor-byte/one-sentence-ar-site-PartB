// דמויות low poly בפרופורציות של אנשים אמיתיים: גוף בגובה 7 ראשים, פנים עדינות, הצללה שטוחה (פאות).
// בלי קווי מתאר מצוירים ובלי עיניים גדולות: המטרה היא אנשים אמינים, לא בובות.
import * as THREE from 'three';

// חומר אחיד לכל העולם: הצללה שטוחה שמבליטה את הפאות, מט, בלי ברק
export const toon = (color, extra = {}) => new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.88, metalness: 0, ...extra });
export function outline(mesh) { return mesh; } // נשאר לתאימות: אין יותר קווי מתאר
const M = (geo, mat, pos, rot, scl) => { const m = new THREE.Mesh(geo, mat); if (pos) m.position.set(...pos); if (rot) m.rotation.set(...rot); if (scl) m.scale.set(...scl); m.castShadow = true; return m; };
const cyl = (rt, rb, h, s = 12) => new THREE.CylinderGeometry(rt, rb, h, s);
const ico = (r, d = 1) => new THREE.IcosahedronGeometry(r, d);

const SKIN = 0xd9a383;
// h: גובה ביחס ל־1.83 מ׳. אבא 1.74, אמא 1.59. העיניים של אורי המבוגר ב־1.62
const LOOK = {
  mom: { h: 0.87, skin: SKIN, shirt: 0x8f7aa6, pants: 0x6e5d80, skirt: 0x6e5d80, hair: 0x9c958c, bun: true, shoes: 0x3a302a },
  yosef: { h: 0.9, skin: 0xc99272, shirt: 0xa8996f, pants: 0x4f4840, apron: 0x6a4a30, hair: 0xd8d2c8, bald: true, cap: 0x3f4a56, mustache: true, stoop: 0.12, shoes: 0x2e2620 },
  nadav: { h: 0.97, skin: 0xc88f6a, shirt: 0xeeeae2, pants: 0x34405a, apron: 0x2a2a2a, hair: 0x241a14, curly: true, towel: true, shoes: 0x1f1f1f, stubble: true },
  dana: { h: 0.9, skin: 0xe8b996, shirt: 0x3f7472, pants: 0x2a3548, hair: 0x5a3520, pony: true, shoes: 0xd8d2c8 },
  meir: { h: 0.93, skin: 0xc28a66, shirt: 0x5c6470, pants: 0x3c3a38, apron: 0x8d8a84, hair: 0x6f6a64, cap: 0x2f3338, stubble: true, shoes: 0x2a2622 },
  // אבא (אבנר): מופיע רק בזיכרונות
  avner: { h: 0.95, skin: 0xcf9670, shirt: 0x6f8ca2, pants: 0x4f4334, apron: 0x7a5a3c, hair: 0x4f4034, mustache: true, shoes: 0x3a2e24 },
  momYoung: { h: 0.88, skin: SKIN, shirt: 0xc4796a, pants: 0xa86a5c, skirt: 0xa86a5c, hair: 0x3f2a1e, bun: true, shoes: 0x3a302a },
  danaPast: { h: 0.9, skin: 0xe8b996, shirt: 0xc9a14a, pants: 0x2a3548, hair: 0x5a3520, pony: true, shoes: 0xd8d2c8 },
  driver: { h: 0.95, skin: 0xb07e5c, shirt: 0xc8743a, pants: 0x3a3a3a, hair: 0x1f1a17, cap: 0xc8743a, shoes: 0x222222, stubble: true },
};

export function makePerson(k) {
  const L = LOOK[k];
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); body.scale.setScalar(L.h);
  // דמויות בהצללה חלקה (העולם נשאר עם פאות), כדי שפנים וידיים ייראו רכים
  const S = { flatShading: false }, shirt = toon(L.shirt, S), pants = toon(L.pants, S), skin = toon(L.skin, S), hair = toon(L.hair), shoe = toon(L.shoes, S);
  // רגליים: ירך על ציר במותן, שוק על ציר בברך, נעל מעוגלת
  const knees = [];
  const legs = [0.09, -0.09].map(x => {
    const hip = new THREE.Group(); hip.position.set(x, 0.9, 0);
    hip.add(M(cyl(0.088, 0.07, 0.44), pants, [0, -0.22, 0]));
    hip.add(M(ico(0.07, 3), pants, [0, -0.44, 0], null, [1, 0.9, 1]));
    const knee = new THREE.Group(); knee.position.y = -0.44; hip.add(knee); knees.push(knee);
    knee.add(M(cyl(0.068, 0.052, 0.4), pants, [0, -0.2, 0]));
    knee.add(M(ico(0.065, 3), shoe, [0, -0.43, 0.05], null, [0.85, 0.55, 1.75]));
    body.add(hip); return hip;
  });
  body.add(M(cyl(0.16, 0.15, 0.2), pants, [0, 0.95, 0], null, [1, 1, 0.7]));
  if (L.skirt) body.add(M(cyl(0.16, 0.27, 0.6, 14), toon(L.skirt, S), [0, 0.68, 0], null, [1, 1, 0.8]));
  // גו: חזה, מותן, כתפיים מעוגלות
  body.add(M(cyl(0.19, 0.16, 0.36), shirt, [0, 1.2, 0], null, [1, 1, 0.72]));
  body.add(M(cyl(0.21, 0.19, 0.2), shirt, [0, 1.46, 0], null, [1, 1, 0.74]));
  body.add(M(ico(0.2, 3), shirt, [0, 1.52, 0], null, [1.08, 0.36, 0.72]));
  if (L.apron) body.add(M(new THREE.BoxGeometry(0.3, 0.62, 0.015, 1, 3), toon(L.apron), [0, 1.05, 0.125]));
  if (L.towel) body.add(M(new THREE.BoxGeometry(0.09, 0.025, 0.28), toon(0xb84a3a), [-0.17, 1.58, 0]));
  // ידיים: כתף, מרפק, כף יד עם אצבעות ואגודל
  const elbows = [];
  const arms = [0.225, -0.225].map((x, i) => {
    const sh = new THREE.Group(); sh.position.set(x, 1.5, 0);
    sh.add(M(ico(0.058, 3), shirt, [0, -0.01, 0]));
    sh.add(M(cyl(0.054, 0.045, 0.3), shirt, [0, -0.15, 0]));
    const el = new THREE.Group(); el.position.y = -0.3; sh.add(el); elbows.push(el);
    const fore = L.apron || L.shirt === 0xeeeae2 ? skin : shirt;
    el.add(M(ico(0.045, 3), fore, [0, 0, 0]));
    el.add(M(cyl(0.043, 0.033, 0.26), fore, [0, -0.13, 0]));
    const hand = new THREE.Group(); hand.position.y = -0.27; el.add(hand);
    hand.add(M(new THREE.BoxGeometry(0.06, 0.07, 0.026), skin, [0, -0.035, 0]));
    for (let f = 0; f < 4; f++) hand.add(M(cyl(0.0075, 0.0065, 0.055 - Math.abs(f - 1.4) * 0.006, 6), skin, [(f - 1.5) * 0.0145 * (i ? -1 : 1), -0.093, 0.004], [0.25, 0, 0]));
    hand.add(M(cyl(0.009, 0.007, 0.045, 6), skin, [0.026 * (i ? 1 : -1), -0.04, 0.016], [0.5, 0, (i ? -1 : 1) * 0.6]));
    sh.rotation.set(-0.06, 0, i ? -0.05 : 0.05); el.rotation.x = -0.14; body.add(sh); return sh;
  });
  body.add(M(cyl(0.045, 0.052, 0.1), skin, [0, 1.6, 0]));
  // ראש: פאות עדינות, אף, גבות, פה דק
  const head = new THREE.Group(); head.position.set(0, 1.71, 0); body.add(head);
  head.add(M(ico(0.105, 3), skin, [0, 0, 0], null, [0.88, 1.12, 0.98]));
  head.add(M(ico(0.07, 3), skin, [0, -0.06, 0.03], null, [1, 0.8, 1])); // לסת
  const dark = new THREE.MeshBasicMaterial({ color: 0x2a1f1a });
  [0.034, -0.034].forEach(x => { head.add(M(new THREE.SphereGeometry(0.011, 6, 4), dark, [x, 0.015, 0.088], null, [1, 0.8, 0.5])); head.add(M(new THREE.BoxGeometry(0.036, 0.008, 0.01), hair, [x, 0.04, 0.092], [0, 0, x > 0 ? -0.12 : 0.12])); head.add(M(ico(0.022, 0), skin, [x * 2.85, 0, -0.005], null, [0.5, 1, 0.8])); });
  head.add(M(new THREE.ConeGeometry(0.017, 0.045, 4), skin, [0, -0.008, 0.105], [Math.PI / 2, 0, 0]));
  const mouth = M(new THREE.BoxGeometry(0.036, 0.006, 0.01), new THREE.MeshBasicMaterial({ color: 0x7a3e36 }), [0, -0.05, 0.094]); head.add(mouth);
  if (L.stubble) head.add(M(ico(0.075, 3), toon(0x3a2e28, { transparent: true, opacity: 0.22, flatShading: false }), [0, -0.055, 0.025], null, [1, 0.75, 1]));
  // שיער
  if (L.bald) head.add(M(new THREE.TorusGeometry(0.092, 0.025, 4, 10, Math.PI * 1.3), hair, [0, 0.0, -0.01], [Math.PI / 2, 0, Math.PI * 0.85]));
  else head.add(M(new THREE.SphereGeometry(0.112, 14, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), hair, [0, 0.012, -0.012], [-0.28, 0, 0], [0.92, 1.1, 1.02]));
  if (L.bun) head.add(M(ico(0.045, 0), hair, [0, 0.07, -0.11]));
  if (L.curly) for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; head.add(M(ico(0.042, 0), hair, [Math.cos(a) * 0.075, 0.085 + Math.sin(i * 2) * 0.012, Math.sin(a) * 0.075 - 0.02])); }
  if (L.pony) head.add(M(cyl(0.03, 0.018, 0.2, 5), hair, [0, -0.04, -0.13], [0.35, 0, 0]));
  if (L.cap) { head.add(M(cyl(0.1, 0.108, 0.06, 9), toon(L.cap), [0, 0.085, -0.005])); head.add(M(new THREE.BoxGeometry(0.11, 0.012, 0.08), toon(L.cap), [0, 0.06, 0.11])); }
  if (L.mustache) head.add(M(new THREE.BoxGeometry(0.06, 0.016, 0.02), hair, [0, -0.032, 0.098]));
  if (L.stoop) { body.rotation.x = L.stoop; head.rotation.x = -L.stoop; }
  // צל רך מתחת לרגליים (בנוסף לצל האמיתי)
  const sh = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.18, depthWrite: false })); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.006; root.add(sh);
  root.userData = { body, legs, arms, knees, elbows, head, mouth, walk: 0, talk: 0, wave: 0, phase: Math.random() * 6 };
  return root;
}

// מצבים: נשימה, הליכה, דיבור, נפנוף, עבודה בידיים, הושטת יד, ישיבה
export function animatePerson(p, t, dt, lookAt) {
  const u = p.userData, e = Math.min(1, dt * 8), to = (o, k, v) => { o.rotation[k] += (v - o.rotation[k]) * e; };
  u.body.position.y = Math.sin(t * 1.6 + u.phase) * 0.004 + (u.walk ? Math.abs(Math.sin(t * 7)) * 0.02 : 0);
  const ph = t * 7, sw = u.walk ? Math.sin(ph) * 0.42 : 0;
  // הליכה: הברך מתכופפת כשהרגל חוזרת אחורה, הידיים מתנדנדות עם מרפק רפוי
  u.legs[0].rotation.x = sw; u.legs[1].rotation.x = -sw;
  u.knees[0].rotation.x = u.walk ? Math.max(0, Math.sin(ph + 1.2)) * 0.75 : 0; u.knees[1].rotation.x = u.walk ? Math.max(0, -Math.sin(ph + 1.2)) * 0.75 : 0;
  let ax = [-sw * 0.6, sw * 0.6], ex = [-0.14 - Math.max(0, sw) * 0.4, -0.14 - Math.max(0, -sw) * 0.4];
  if (u.sit) { u.legs[0].rotation.x = u.legs[1].rotation.x = -1.45; u.knees[0].rotation.x = u.knees[1].rotation.x = 1.45; ax = [-0.2, -0.2]; ex = [-0.75, -0.75]; }
  if (u.work) { const k = Math.sin(t * 5) * 0.18; ax = [-0.55 + k, -0.55 - k]; ex = [-1.0, -1.0]; }
  if (u.reach) { ax[1] = -1.2; ex[1] = -0.15; }
  u.arms[0].rotation.x = u.walk ? ax[0] : u.arms[0].rotation.x + (ax[0] - u.arms[0].rotation.x) * e;
  u.arms[1].rotation.x = u.walk ? ax[1] : u.arms[1].rotation.x + (ax[1] - u.arms[1].rotation.x) * e;
  to(u.elbows[0], 'x', ex[0]);
  if (u.wave) { u.arms[1].rotation.z = -2.5 + Math.sin(t * 6) * 0.25; u.elbows[1].rotation.x = -0.35; } else { to(u.arms[1], 'z', -0.05); to(u.elbows[1], 'x', ex[1]); }
  u.mouth.scale.y = u.talk ? 1 + Math.abs(Math.sin(t * 13)) * 2.5 : 1;
  if (u.talk && !u.walk && !u.work && !u.wave) { u.arms[0].rotation.x += Math.sin(t * 2.3 + u.phase) * 0.004; u.elbows[0].rotation.x += Math.sin(t * 3.1) * 0.01; }
  if (lookAt) { const q = p.worldToLocal(lookAt.clone()); const yaw = THREE.MathUtils.clamp(Math.atan2(q.x, q.z), -0.9, 0.9); u.head.rotation.y += (yaw - u.head.rotation.y) * Math.min(1, dt * 3); u.head.rotation.z = Math.sin(t * 0.5 + u.phase) * 0.03; }
}

// בועה: דיבור או מחשבה. טקסט גדול וברור, רקע נייר בהיר, מסגרת עדינה
export function bubble(text, { think = false, max = 20, who = '' } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const fs = 50, font = `${think ? 400 : 500} ${fs}px Heebo, sans-serif`; ctx.font = font;
  const words = text.split(' '), lines = []; let line = '';
  for (const w of words) { const tt = line ? line + ' ' + w : w; if (tt.length > max && line) { lines.push(line); line = w; } else line = tt; }
  lines.push(line);
  const tw = Math.max(...lines.map(l => ctx.measureText(l).width));
  const nameH = who ? 40 : 0; ctx.font = '600 32px Heebo, sans-serif'; const ww = who ? ctx.measureText(who).width : 0;
  const W = Math.ceil(Math.max(tw, ww) + 76), H = Math.ceil(lines.length * fs * 1.28 + 48 + nameH), tail = think ? 34 : 30;
  c.width = W + 24; c.height = H + tail + 24;
  ctx.translate(12, 12);
  ctx.shadowColor = 'rgba(0,0,0,0.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 3;
  ctx.fillStyle = think ? 'rgba(250,248,243,0.96)' : '#fbf9f4'; ctx.strokeStyle = 'rgba(70,58,50,0.35)'; ctx.lineWidth = 2.5; ctx.lineJoin = 'round';
  if (think) {
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, Math.min(H / 2, 46)); ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke();
    [[W / 2, H + 12, 9], [W / 2 - 12, H + 28, 5]].forEach(([x, y, r]) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); });
  } else {
    ctx.beginPath(); ctx.roundRect(0, 0, W, H, 26); ctx.moveTo(W / 2 - 16, H - 1); ctx.lineTo(W / 2, H + tail - 4); ctx.lineTo(W / 2 + 16, H - 1);
    ctx.fill(); ctx.shadowColor = 'transparent'; ctx.stroke(); ctx.fillRect(W / 2 - 14, H - 5, 28, 6);
  }
  ctx.direction = 'rtl'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (who) { ctx.fillStyle = '#7a6656'; ctx.font = '600 32px Heebo, sans-serif'; ctx.fillText(who, W / 2, 40); }
  ctx.fillStyle = think ? '#3a3a44' : '#221a16'; ctx.font = font;
  lines.forEach((l, i) => ctx.fillText(l, W / 2, 24 + nameH + fs * 1.28 * (i + 0.5)));
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false, transparent: true, opacity: 0 }));
  s.center.set(0.5, 0); s.renderOrder = 50;
  s.userData.aspect = c.width / c.height; s.userData.px = c.height;
  return s;
}
