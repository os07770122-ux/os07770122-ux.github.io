const SHEET_ID = '1_JWa2AVHhqGFaHhjuOB1mtykw6U__qkiv9-5XqxaNb8';
const SHEET_NAME = 'ردود النموذج 1';
const CSV_URL = 'https://docs.google.com/spreadsheets/d/' + SHEET_ID + '/gviz/tq?tqx=out:csv&sheet=' + encodeURIComponent(SHEET_NAME);
const APPROVED = ['معتمد', 'منشور', 'موافق', 'تم الاعتماد'];
function parseCSV(text) {
  const rows = []; let row = []; let cell = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
    else if (c !== '\r') cell += c;
  }
  if (cell.length || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const hashId = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); };
const norm = (s) => (s || '').replace(/[\u0640\u200e\u200f]/g, '').replace(/\s+/g, ' ').trim();
function photosOf(cell) { if (!cell) return []; return cell.split(/[\s,;\n]+/).map((x) => x.trim()).filter((x) => /^https?:\/\//i.test(x)).slice(0, 5); }
function licenseOf(raw, desc) { if (raw) return raw; const m = desc.match(/الرخصة:\s*([^\n—|]+)/); return m ? norm(m[1]) : ''; }
function json(body) { return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=60', 'access-control-allow-origin': '*' } }); }
export default async () => {
  try {
    const res = await fetch(CSV_URL);
    if (!res.ok) throw new Error('sheet ' + res.status);
    const rows = parseCSV(await res.text());
    if (!rows.length) return json({ count: 0, items: [] });
    const header = rows[0].map(norm);
    const idx = {};
    header.forEach((h, i) => { idx[h] = i; });
    const at = (names) => { for (const n of names) { for (const h of Object.keys(idx)) { if (h === n || h.indexOf(n) === 0) return idx[h]; } } return undefined; };
    const c = { ts: at(['طابع زمني']), kind: at(['نوع العقار']), size: at(['المساحة']), gov: at(['المحافظة']), district: at(['المنطقة']), price: at(['السعر المطلوب']), desc: at(['وصف قصير']), phone: at(['رقم الموبايل']), photos: at(['صور العقار']), status: at(['الحالة']), units: at(['الوحدات المتوقعة']), license: at(['حالة الرخصة', 'الرخصة']) };
    const get = (row, i) => (i === undefined || row[i] === undefined ? '' : norm(row[i]));
    const items = [];
    for (let r = 1; r < rows.length; r++) {
      const row = rows[r];
      if (!row || !row.length) continue;
      const status = get(row, c.status);
      if (!APPROVED.some((w) => status.indexOf(w) > -1)) continue;
      const kind = get(row, c.kind), district = get(row, c.district);
      if (!kind && !district) continue;
      const desc = get(row, c.desc), ts = get(row, c.ts), phone = get(row, c.phone);
      items.push({ id: hashId(ts + '|' + phone + '|' + district + '|' + kind), kind, size: get(row, c.size), gov: get(row, c.gov), district, price: get(row, c.price), desc, license: licenseOf(get(row, c.license), desc), units: get(row, c.units), photos: photosOf(c.photos === undefined ? '' : row[c.photos]), date: ts.split(' ')[0] || '' });
    }
    return json({ count: items.length, items: items.reverse() });
  } catch (e) { return json({ count: 0, items: [], error: String(e.message || e) }); }
};
