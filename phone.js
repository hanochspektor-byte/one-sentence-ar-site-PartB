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
  const palm = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.06, 4, 10), skin); palm.position.set(0.035, -0.05, -0.012); palm.rotation.z = 0.25; g.add(palm);
  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.011, 0.04, 4, 8), skin); thumb.position.set(0.04, -0.01, 0.008); thumb.rotation.z = 0.7; g.add(thumb);
  g.position.set(0.02, -0.5, -0.32); g.rotation.set(-0.15, 0, 0);
  camera.add(g);

  const P = {
    g, screen, up: 0, target: 0, buzz: 0, mode: 'off', buttons: [], notes: [], time: '18:30',
    raise() { this.target = 1; }, lower() { this.target = 0; },
    draw() {
      const x = ctx; x.clearRect(0, 0, SW, SH);
      const bg = x.createLinearGradient(0, 0, 0, SH); bg.addColorStop(0, '#22324d'); bg.addColorStop(1, '#141b29'); x.fillStyle = bg; x.fillRect(0, 0, SW, SH);
      x.direction = 'rtl'; x.textAlign = 'center'; x.fillStyle = '#fff';
      x.font = '500 22px Heebo'; x.fillText(this.time, SW / 2, 38);
      if (this.battery != null) { const b = this.battery, low = b < 15; x.strokeStyle = low ? '#ff8a7a' : '#fff'; x.lineWidth = 2; x.strokeRect(24, 24, 34, 16); x.fillStyle = low ? '#ff6a5a' : '#fff'; x.fillRect(26, 26, 30 * b / 100, 12); x.fillRect(58, 29, 3, 6); x.font = '500 17px Heebo'; x.textAlign = 'left'; x.fillText(b + '%', 66, 38); x.textAlign = 'center'; x.fillStyle = '#fff'; }
      this.buttons = [];
      const btn = (label, y, h, col = 'rgba(255,255,255,0.14)', id) => { x.fillStyle = col; x.beginPath(); x.roundRect(26, y, SW - 52, h, 22); x.fill(); x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.stroke(); x.fillStyle = '#fff'; x.font = '500 25px Heebo'; wrapCenter(x, label, SW / 2, y + h / 2, SW - 90, 32); this.buttons.push({ id, y0: y, y1: y + h }); };
      if (this.mode === 'call') {
        x.font = '600 46px Heebo'; x.fillText(this.who, SW / 2, 220); x.font = '400 22px Heebo'; x.fillStyle = '#b9c3d6'; x.fillText(this.sub || 'שיחה נכנסת', SW / 2, 262);
        x.fillStyle = '#2fa860'; x.beginPath(); x.arc(SW / 2, 560, 52, 0, 7); x.fill(); x.fillStyle = '#fff'; x.font = '600 24px Heebo'; x.fillText('לענות', SW / 2, 568);
        this.buttons.push({ id: 'answer', y0: 480, y1: 640 });
      } else if (this.mode === 'talk') {
        x.font = '600 40px Heebo'; x.fillText(this.who, SW / 2, 200); x.font = '400 22px Heebo'; x.fillStyle = '#9fe0b5'; x.fillText(this.sub || 'בשיחה', SW / 2, 240);
        x.fillStyle = 'rgba(159,224,181,0.7)'; for (let i = 0; i < 9; i++) { const h = 10 + Math.abs(Math.sin(i * 1.7 + (this.wave || 0))) * 50; x.fillRect(SW / 2 - 100 + i * 24, 380 - h / 2, 10, h); }
        x.fillStyle = '#c8443a'; x.beginPath(); x.arc(SW / 2, 600, 44, 0, 7); x.fill();
      } else if (this.mode === 'notes' || this.mode === 'choice') {
        x.textAlign = 'right'; x.font = '600 26px Heebo'; x.fillText('הפתקים של אורי', SW - 24, 84);
        let y = 120;
        const list = this.notes.slice(this.mode === 'choice' ? -2 : -6);
        for (const n of list) {
          x.font = n.draft ? "700 30px 'Amatic SC', Heebo" : '400 20px Heebo'; x.fillStyle = n.struck ? 'rgba(255,255,255,0.35)' : '#f2efe8';
          const lines = wrap(x, n.text, SW - 60); for (const l of lines) { x.fillText(l, SW - 24, y); if (n.struck) { const w = x.measureText(l).width; x.fillRect(SW - 24 - w, y - 8, w, 2.5); } y += n.draft ? 34 : 27; }
          if (n.draft && !n.struck && this.mode === 'notes' && n.deletable) { x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.beginPath(); x.arc(46, y - 44, 22, 0, 7); x.stroke(); x.fillStyle = '#fff4d6'; x.textAlign = 'center'; x.font = '600 24px Heebo'; x.fillText('✕', 46, y - 36); x.textAlign = 'right'; this.buttons.push({ id: 'del', y0: y - 80, y1: y - 6 }); }
          y += 12;
        }
        if (this.mode === 'choice') { x.textAlign = 'center'; let yy = SH - 40 - this.choices.length * 128; for (const ch of this.choices) { btn(ch.t, yy, 112, 'rgba(255,255,255,0.12)', ch.id); yy += 128; } }
      } else if (this.mode === 'light') { x.fillStyle = '#fffbe8'; x.fillRect(0, 0, SW, SH); }
      else if (this.mode === 'camera') {
        const v = this.video; x.fillStyle = '#000'; x.fillRect(0, 60, SW, SH - 60);
        if (v && v.videoWidth) { const k = Math.max(SW / v.videoWidth, (SH - 60) / v.videoHeight), w = v.videoWidth * k, h = v.videoHeight * k; x.drawImage(v, (SW - w) / 2, 60 + (SH - 60 - h) / 2, w, h); }
        const gw = SW * 0.8, gh = gw * 0.4, gx = (SW - gw) / 2, gy = 60 + (SH - 60 - gh) / 2 - 30; x.strokeStyle = '#fff4d6'; x.lineWidth = 3; x.setLineDash([10, 8]); x.strokeRect(gx, gy, gw, gh); x.setLineDash([]);
        x.fillStyle = 'rgba(0,0,0,0.55)'; x.fillRect(0, 70, SW, 66); x.fillStyle = '#fff'; x.font = '500 20px Heebo'; x.fillText('כתבו את השורה ביד על דף,', SW / 2, 98); x.fillText('והכניסו אותה למסגרת', SW / 2, 124);
        x.fillStyle = 'rgba(0,0,0,0.5)'; x.fillRect(0, 520, SW, 200); x.fillStyle = '#fff'; x.beginPath(); x.arc(SW / 2, 630, 40, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 4; x.beginPath(); x.arc(SW / 2, 630, 50, 0, 7); x.stroke();
        x.font = '500 18px Heebo'; x.fillText('או: לכתוב באצבע', SW / 2, 556);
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
    update(dt, t) {
      this.up += (this.target - this.up) * Math.min(1, dt * 4);
      const e = this.up;
      g.position.set(0.02 - 0.02 * e, -0.5 + 0.43 * e, -0.32 + 0.02 * e);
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
