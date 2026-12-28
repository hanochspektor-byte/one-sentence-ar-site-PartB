// הטלפון של אורי: אובייקט תלת-ממדי ביד, שעולה מול המצלמה כשהוא רוטט. כל ה-UI של המשחק גר עליו.
import * as THREE from 'three';

const SW = 360, SH = 720;
export function makePhone(camera) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.155, 0.009), new THREE.MeshBasicMaterial({ color: 0x15161a }));
  const c = document.createElement('canvas'); c.width = SW; c.height = SH; const ctx = c.getContext('2d');
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.068, 0.146), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  screen.position.z = 0.0047; body.add(screen); g.add(body);
  // יד: אגודל וכף יד פשוטים, בגוון עור
  const skin = new THREE.MeshLambertMaterial({ color: 0xe0a982 });
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.06, 4, 10), skin); palm.position.set(0.03, -0.06, -0.035); palm.rotation.z = 0.25; g.add(palm);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), skin); thumb.position.set(0.05, -0.055, -0.004); thumb.rotation.z = 0.5; g.add(thumb);
  g.position.set(0.02, -0.5, -0.32); g.rotation.set(-0.15, 0, 0);
  camera.add(g);

  const P = {
    g, screen, up: 0, target: 0, buzz: 0, mode: 'off', buttons: [], notes: [], time: '18:30',
    raise() { this.target = 1; }, lower() { this.target = 0; },
    draw() {
      const x = ctx; x.clearRect(0, 0, SW, SH);
      const bg = x.createLinearGradient(0, 0, 0, SH); bg.addColorStop(0, '#22324d'); bg.addColorStop(1, '#141b29'); x.fillStyle = bg; x.fillRect(0, 0, SW, SH);
      x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff';
      x.font = '500 26px Heebo'; x.fillText(this.time, SW / 2, 40);
      if (this.battery != null) { const b = this.battery, low = b < 15; x.strokeStyle = low ? '#ff8a7a' : '#fff'; x.lineWidth = 2; x.strokeRect(24, 24, 34, 16); x.fillStyle = low ? '#ff6a5a' : '#fff'; x.fillRect(26, 26, 30 * b / 100, 12); x.fillRect(58, 29, 3, 6); x.font = '500 17px Heebo'; x.textAlign = 'left'; x.fillText(b + '%', 66, 38); x.textAlign = 'center'; x.fillStyle = '#fff'; }
      this.buttons = [];
      const btn = (label, y, h, col = 'rgba(255,255,255,0.14)', id) => { x.fillStyle = col; x.beginPath(); x.roundRect(26, y, SW - 52, h, 22); x.fill(); x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.font = '500 25px Heebo'; wrapCenter(x, label, SW / 2, y + h / 2, SW - 90, 32); this.buttons.push({ id, y0: y, y1: y + h }); };
      if (this.mode === 'call') {
        x.font = '600 46px Heebo'; x.fillText(this.who, SW / 2, 220); x.font = '400 22px Heebo'; x.fillStyle = '#b9c3d6'; x.fillText(this.sub || 'שיחה נכנסת', SW / 2, 262);
        const cy = 500 - 150 * (this.slide || 0); x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 6; x.lineCap = 'round'; for (let i = 0; i < 3; i++) { x.globalAlpha = (0.9 - i * 0.25) * (1 - (this.slide || 0)); x.beginPath(); x.moveTo(SW / 2 - 18, 420 - i * 24); x.lineTo(SW / 2, 404 - i * 24); x.lineTo(SW / 2 + 18, 420 - i * 24); x.stroke(); } x.globalAlpha = 1;
        x.fillStyle = '#2fa860'; x.beginPath(); x.arc(SW / 2, cy, 52, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '600 24px Heebo'; x.fillText('לענות', SW / 2, cy + 8);
        this.buttons.push({ id: 'answer', y0: 420, y1: 580 });
      } else if (this.mode === 'talk') {
        x.font = '600 40px Heebo'; x.fillText(this.who, SW / 2, 200); x.font = '400 22px Heebo'; x.fillStyle = '#9fe0b5'; x.fillText(this.sub || 'בשיחה', SW / 2, 240);
        x.fillStyle = 'rgba(159,224,181,0.7)'; for (let i = 0; i < 9; i++) { const h = 10 + Math.abs(Math.sin(i * 1.7 + (this.wave || 0))) * 50; x.fillRect(SW / 2 - 100 + i * 24, 380 - h / 2, 10, h); }
        x.fillStyle = '#c8443a'; x.beginPath(); x.arc(SW / 2, 600, 44, 0, 7); x.fill();
      } else if (this.mode === 'notes' || this.mode === 'choice') {
        // שני אזורים ברורים: מה אורי גילה (עובדות), והטיוטה למצבה (כתב יד). בבחירה: שאלה ושני כפתורים גדולים
        const facts = this.notes.filter(n => !n.draft).map(n => ({ ...n, text: n.text.replace(/^\d{1,2}:\d\d\s+/, '') })), drafts = this.notes.filter(n => n.draft);
        const head = (t, y) => { x.textAlign = 'right'; x.fillStyle = '#e9c98f'; x.font = '600 30px Heebo'; x.fillText(t, SW - 22, y); x.fillStyle = 'rgba(233,201,143,0.4)'; x.fillRect(22, y + 10, SW - 44, 2); };
        let y = 86;
        if (this.mode === 'notes') {
          head('מה גיליתי', y); y += 46;
          for (const n of facts.slice(-2)) { x.fillStyle = '#e4e8f0'; x.font = '400 31px Heebo'; for (const l of wrap(x, n.text, SW - 44)) { x.fillText(l, SW - 22, y); y += 39; } y += 10; }
          y = Math.max(y + 16, 360);
        }
        if (this.mode === 'notes' || !this.ask) {
          head('טיוטה למצבה', y); y += 54;
          for (const n of drafts.slice(-2)) {
            x.font = "700 54px 'Amatic SC', Heebo"; x.fillStyle = n.struck ? 'rgba(255,255,255,0.32)' : '#fff8e6';
            for (const l of wrap(x, n.text, SW - 90)) { x.fillText(l, SW - 22, y); if (n.struck) { const w = x.measureText(l).width; x.fillRect(SW - 22 - w, y - 16, w, 4); } y += 58; }
            if (n.scrib && this.mode === 'notes') { x.save(); x.strokeStyle = '#ffd98a'; x.lineWidth = 7; x.lineCap = x.lineJoin = 'round'; x.globalAlpha = n.struck ? 0.5 : 0.95; x.beginPath(); const N = Math.ceil(26 * n.scrib); for (let i = 0; i <= N; i++) x.lineTo(SW - 26 - i * 9.5, y - 58 + (i % 2 ? 24 : -40) + Math.sin(i * 5) * 7); x.stroke(); x.restore(); }
            this.draftY = y - 70;
            y += 8;
          }
        }
        if (this.mode === 'choice') {
          if (this.ask) { x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = '600 30px Heebo'; wrapCenter(x, this.ask, SW / 2, 105, SW - 60, 38); }
          x.textAlign = 'center'; const n = this.choices.length, h = n > 2 ? 172 : 236; let yy = SH - 14 - n * (h + 16);
          for (const ch of this.choices) {
            x.fillStyle = 'rgba(255,255,255,0.12)'; x.beginPath(); x.roundRect(20, yy, SW - 40, h, 22); x.fill(); x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.stroke();
            if (ch.sub) { x.fillStyle = '#e9c98f'; x.font = '500 25px Heebo'; x.fillText(ch.sub, SW / 2 + 34, yy + 36); }
            x.fillStyle = '#fff'; x.font = ch.sub ? `700 ${n > 2 ? 34 : 44}px 'Amatic SC', Heebo` : '500 34px Heebo'; wrapCenter(x, ch.t, SW / 2 + 34, yy + h / 2 + (ch.sub ? 14 : 0), SW - 128, ch.sub ? (n > 2 ? 35 : 44) : 42);
            this.buttons.push({ id: ch.id, y0: yy, y1: yy + h }); yy += h + 16;
          }
        }
      } else if (this.mode === 'light') { x.fillStyle = '#fffbe8'; x.fillRect(0, 0, SW, SH); }
      else if (this.mode === 'camera') {
        const v = this.video; x.fillStyle = '#000'; x.fillRect(0, 60, SW, SH - 60);
        if (v && v.videoWidth) { const k = Math.max(SW / v.videoWidth, (SH - 60) / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; x.drawImage(v, (SW - w) / 2, 60 + (SH - 60 - h) / 2, w, h); }
        const gw = SW * 0.8, gh = gw * 0.4, gx = (SW - gw) / 2, gy = 60 + (SH - 60 - gh) / 2 - 30; x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.setLineDash([10, 8]); x.strokeRect(gx, gy, gw, gh); x.setLineDash([]);
        x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 70, SW, 66); x.fillStyle = '#fff'; x.font = '500 20px Heebo'; x.fillText('כתבו את השורה ביד על דף,', SW / 2, 98); x.fillText('והכניסו אותה למסגרת', SW / 2, 124);
        x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 520, SW, 200); x.fillStyle = '#fff'; x.beginPath(); x.arc(SW / 2, 630, 40, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(SW / 2, 630, 50, 0, 7); x.stroke();
        x.font = '500 18px Heebo'; x.fillText('בלי צילום, באותיות דפוס', SW / 2, 556);
        this.buttons.push({ id: 'finger', y0: 530, y1: 572 }, { id: 'shoot', y0: 578, y1: 700 });
      }
      tex.needsUpdate = true;
    },
    // תאריך-שעה, פתק, טיוטה
    note(text, o = {}) { this.notes.push({ text, ...o }); this.draw(); },
    hit(ray) { // הקשה על המסך: איזה כפתור
      if (this.up < 0.9) return null; const h = ray.intersectObject(screen)[0]; if (!h) return null;
      const py = (1 - h.uv.y) * SH; const b = this.buttons.find(b => py >= b.y0 && py <= b.y1); return b ? b.id : 'screen';
    },
    at(k) { const o = (this._at ??= {})[k] ??= new THREE.Object3D(); screen.add(o); o.position.set(0, (0.5 - (k === 'draft' ? this.draftY || 400 : 500) / SH) * 0.146, 0.001); return o; },
    screenH(cam) { return 0.146 / 0.215 / Math.tan(cam.fov * Math.PI / 360) / 2; }, // חצי גובה המסך של הטלפון, ביחידות מסך
    // עיגולי ההצבעה של הכפתורים, בעולם. מחזיר אובייקטים שאפשר לשאול איפה הם
    spots() {
      if (this.up < 0.9) return [];
      return this.buttons.map(b => { const o = (this._sp ??= {})[b.id] ??= Object.assign(new THREE.Object3D(), { btn: b.id }); if (!o.parent) screen.add(o); const wide = this.mode === 'choice'; o.position.set(((wide ? 34 : b.id === 'del' ? 48 : b.id === 'finger' ? 40 : SW / 2) / SW - 0.5) * 0.068, (0.5 - (b.y0 + b.y1) / 2 / SH) * 0.146, 0.001); o.half = (b.y1 - b.y0) / 2; return o; });
    },
    update(dt, t) {
      this.up += (this.target - this.up) * Math.min(1, dt * 4);
      const e = this.up;
      g.position.set(0.02 - 0.02 * e, -0.5 + 0.475 * e, -0.32 + 0.105 * e);
      g.rotation.set(-0.15 + 0.12 * e, 0, (1 - e) * 0.2);
      if (this.mode === 'camera') this.draw();
      if (this.mode === 'talk') { this.wave = t * 6; if ((this._wt = (this._wt || 0) + dt) > 0.12) { this._wt = 0; this.draw(); } }
      if (this.buzz > 0) { this.buzz -= dt; const on = Math.sin(t * 9) > 0.2; g.position.x += on ? Math.sin(t * 90) * 0.003 : 0; }
      g.visible = this.up > 0.01 || this.buzz > 0;
      if (this.buzz > 0 && this.up < 0.3) g.position.y = -0.47 + (Math.sin(t * 9) > 0.2 ? Math.sin(t * 90) * 0.002 : 0);
    },
  };
  P.draw();
  return P;
}
function wrap(x, text, max) { const out = []; let line = ''; for (const w of text.split(' ')) { const t = line ? line + ' ' + w : w; if (x.measureText(t).width > max && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }
function wrapCenter(x, text, cx, cy, max, lh) { const ls = wrap(x, text, max); ls.forEach((l, i) => x.fillText(l, cx, cy + (i - (ls.length - 1) / 2) * lh + 8)); }
