// דף הקלטה: השחקן מקליט את המשפטים, ומקבל קובץ zip אחד. שום דבר לא נשלח לשום מקום
const TRY = ['mom|אני לא יודעת לשחות. אף פעם לא למדתי.', 'yosef|הסירה מוכנה כבר 8 שנים. הוא לא רצה לשוט.', 'meir|אני חורט מחר את המצבה של אבא שלך.'];
const NAME = { avner: 'אבא', mom: 'אמא', dana: 'דנה', yosef: 'יוסף', nadav: 'נדב', meir: 'מאיר', driver: 'הנהג', danaPast: 'דנה' };
const $ = id => document.getElementById(id), recs = new Map(); // id -> {blob, key}
let db = null, active = null;
const store = mode => db.transaction('r', mode).objectStore('r');
const openDb = () => new Promise(res => { try { const q = indexedDB.open('uri-rec', 1); q.onupgradeneeded = () => q.result.createObjectStore('r'); q.onsuccess = () => { db = q.result; const c = store('readonly').openCursor(); c.onsuccess = () => { const x = c.result; if (!x) return res(); recs.set(x.key, x.value); x.continue(); }; c.onerror = res; }; q.onerror = res; } catch (e) { res(); } });
const btn = (text, fn) => { const b = document.createElement('button'); b.textContent = text; b.onclick = fn; return b; };
function card(key, id, i) {
  const [who, text] = key.split('|'), d = document.createElement('div'); d.className = 'l';
  d.innerHTML = '<b></b><div></div>'; d.firstChild.textContent = (i + 1) + '. ' + (NAME[who] || who); d.lastChild.textContent = text;
  const play = btn('לשמוע את שלי', () => new Audio(URL.createObjectURL(recs.get(id).blob)).play()); play.disabled = !recs.has(id);
  const rec = btn(recs.has(id) ? 'להקליט שוב' : 'להקליט', async () => {
    if (active) { const mine = active.id === id; active.stop(); if (mine) return; }
    let stream; try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); } catch (e) { alert('אין גישה למיקרופון. לאשר בדפדפן ולנסות שוב.'); return; }
    const m = new MediaRecorder(stream), parts = []; m.ondataavailable = e => parts.push(e.data);
    m.onstop = () => { stream.getTracks().forEach(t => t.stop()); const v = { key, blob: new Blob(parts, { type: m.mimeType }) }; recs.set(id, v); try { store('readwrite').put(v, id); } catch (e) { } rec.textContent = 'להקליט שוב'; rec.className = ''; play.disabled = false; $('save').disabled = false; };
    m.start(); rec.textContent = 'לעצור'; rec.className = 'on'; active = { id, stop: () => { active = null; m.stop(); } };
  });
  d.append(rec, play, btn('הקול במשחק', () => new Audio('vo/' + id + '.mp3').play())); return d;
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
  active?.stop(); const files = [], map = {};
  for (const [id, v] of recs) { const f = id + (v.blob.type.includes('mp4') ? '.m4a' : '.webm'); map[f] = v.key; files.push([f, new Uint8Array(await v.blob.arrayBuffer())]); }
  files.push(['lines.json', new TextEncoder().encode(JSON.stringify(map, null, 1))]);
  const a = document.createElement('a'); a.href = URL.createObjectURL(zip(files)); a.download = 'recordings.zip'; a.click();
};
(async () => {
  const [vo] = await Promise.all([fetch('vo/list.json').then(r => r.json()), openDb()]);
  const keys = location.search.includes('all') ? Object.keys(vo) : TRY;
  keys.forEach((k, i) => vo[k] && $('list').append(card(k, vo[k][0], i)));
  $('save').disabled = !recs.size;
})();
