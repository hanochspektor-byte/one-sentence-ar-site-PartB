// דף הקלטה: השחקן מקליט את המשפטים, ומקבל קובץ zip אחד. שום דבר לא נשלח לשום מקום
const NAME = { avner: 'אבא', mom: 'אמא', dana: 'דנה', yosef: 'יוסף', nadav: 'נדב', meir: 'מאיר', driver: 'הנהג', danaPast: 'דנה' }; // recs: לפי טקסט המשפט, כדי שלא יאבד כשקול במשחק מתחלף
const $ = id => document.getElementById(id), recs = new Map(); // id -> {blob, key}
let db = null, active = null;
const store = mode => db.transaction('r', mode).objectStore('r');
const openDb = () => new Promise(res => { try { const q = indexedDB.open('uri-rec2', 1); q.onupgradeneeded = () => q.result.createObjectStore('r'); q.onsuccess = () => { db = q.result; const c = store('readonly').openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return res(); recs.set(x.key, x.value); x.continue(); }; c.onerror = res; }; q.onerror = res; } catch (e) { res(); } });
const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; return b; };
const ORDER = ['avner', 'mom', 'yosef', 'nadav', 'dana', 'meir', 'driver'];
let good = new Set(); try { good = new Set(JSON.parse(localStorage.getItem('uri-good') || '[]')); } catch (e) { }
let keys = [];
const saveGood = () => { try { localStorage.setItem('uri-good', JSON.stringify([...good])); } catch (e) { } };
function count() { // "נשאר" = לא הוקלט ולא סומן כטוב
  const rec = keys.filter(k => recs.has(k) && !good.has(k)).length, ok = keys.filter(k => good.has(k)).length;
  $('count').textContent = `הוקלטו ${rec} · טובים ${ok} · נשארו ${keys.length - rec - ok} מתוך ${keys.length}`; $('save').disabled = !rec && !ok;
}
function card(key, id, i) {
  const [who, text] = key.split('|'), d = document.createElement('div'); d.className = 'l';
  d.innerHTML = '<b></b><div></div>'; d.firstChild.textContent = (i + 1) + '. ' + (NAME[who] || who); d.lastChild.textContent = text;
  const mark = () => { d.classList.toggle('good', good.has(key)); d.classList.toggle('has', recs.has(key) && !good.has(key)); count(); };
  const play = btn('לשמוע את שלי', () => new Audio(URL.createObjectURL(recs.get(key).blob)).play()); play.disabled = !recs.has(key);
  const lab = document.createElement('label'), ok = document.createElement('input'); ok.type = 'checkbox'; ok.checked = good.has(key); lab.append(ok, ' הקול במשחק טוב, לא צריך להקליט');
  const rec = btn(recs.has(key) ? 'להקליט שוב' : 'להקליט', async () => {
    if (active) { const mine = active.key === key; active.stop(); if (mine) return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { alert('אין גישה למיקרופון. לאשר בדפדפן ולנסות שוב.'); return; }
    const m = new MediaRecorder(stream), parts = []; m.ondataavailable = e => parts.push(e.data);
    m.onstop = () => { stream.getTracks().forEach(t => t.stop()); const v = { key, blob: new Blob(parts, { type: m.mimeType }) }; recs.set(key, v); try { store('readwrite').put(v, key); } catch (e) { } rec.textContent = 'להקליט שוב'; rec.className = ''; play.disabled = false; ok.checked = false; good.delete(key); saveGood(); mark(); };
    m.start(); d.classList.add('now'); rec.textContent = 'לעצור'; rec.className = 'on'; active = { key, stop: () => { active = null; m.stop(); } };
  });
  ok.onchange = () => { ok.checked ? good.add(key) : good.delete(key); d.classList.remove('now'); saveGood(); mark(); };
  d.append(rec, play, btn('הקול במשחק', () => new Audio('vo/' + id + '.mp3').play()), lab); mark(); return d;
}
// zip בלי דחיסה: מספיק כדי לארוז כמה קבצים לאחד
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n >>> 0; });
const crc = a => { let c = ~0; for (const x of a) c = CRC[(c ^ x) & 255] ^ (c >>> 8); return ~c >>> 0; };
const bytes = (...f) => { const o = []; for (const [v, n] of f) for (let i = 0; i < n; i++) o.push((v >>> (8 * i)) & 255); return new Uint8Array(o); };
function zip(files) {
  const out = [], dir = []; let at = 0;
  for (const [name, data] of files) { const n = new TextEncoder().encode(name), head = [[20, 2], [0x800, 2], [0, 2], [0, 4], [crc(data), 4], [data.length, 4], [data.length, 4], [n.length, 2], [0, 2]];
    const local = bytes([0x04034b50, 4], ...head); dir.push(bytes([0x02014b50, 4], [20, 2], ...head, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), n); out.push(local, n, data); at += local.length + n.length + data.length; }
  const size = dir.reduce((s, x) => s + x.length, 0);
  return new Blob([...out, ...dir, bytes([0x06054b50, 4], [0, 4], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], { type: 'application/zip' });
}
$('save').onclick = async () => {
  active?.stop(); await new Promise(r => setTimeout(r, 300)); const files = [], map = {};
  for (const [i, key] of keys.entries()) { const v = recs.get(key); if (!v || good.has(key)) continue; const f = String(i + 1).padStart(2, '0') + '-' + key.split('|')[0] + (v.blob.type.includes('mp4') ? '.m4a' : '.webm'); map[f] = key; files.push([f, new Uint8Array(await v.blob.arrayBuffer())]); }
  const text = o => new TextEncoder().encode(JSON.stringify(o, null, 1)); files.push(['lines.json', text(map)], ['good.json', text(keys.filter(k => good.has(k)))]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(zip(files)); a.download = 'recordings.zip'; a.click();
};
$('left').onchange = e => { document.querySelectorAll('.l.now').forEach(x => x.classList.remove('now')); $('list').classList.toggle('left', e.target.checked); };
(async () => {
  const [vo] = await Promise.all([fetch('vo/list.json', { cache: 'no-cache' }).then(r => r.json()), openDb()]);
  keys = ORDER.flatMap(w => Object.keys(vo).filter(k => k.startsWith(w + '|')));
  keys.push(...Object.keys(vo).filter(k => !keys.includes(k)));
  let who = ''; keys.forEach((k, i) => { const w = NAME[k.split('|')[0]] || k.split('|')[0]; if (w !== who) { who = w; const h = document.createElement('h3'); h.textContent = w; $('list').append(h); } $('list').append(card(k, vo[k][0], i)); });
  count(); navigator.storage?.persist?.();
})();
