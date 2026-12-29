/* What the camera sees while he holds a pack in front of it: is this reading good enough to take by itself?
   Also the size of one piece, and counter labels that have no nutrition table. */
const PIECES = [['tortillas?|tortillen', 'tortilla'], ['wraps?|piadin[ae]', 'wrap'], ['slices?|fett[ae]|scheiben?|tranches?|rebanadas?|fatias?|sneetjes?|sneden', 'slice'], ['biscuits?|cookies?|biscott[oi]|kekse?|galletas?|koekjes?', 'biscuit'], ['bars?|barrett[ae]|riegel|barres?|barritas?', 'bar'],
  ['rolls?|panin[oi]|brotchen', 'roll'], ['burgers?|hamburgers?', 'burger'], ['sausages?|wurstel|salsicc[ei]a?', 'sausage'], ['pieces?|pezz[oi]|pz|stuck|piezas?|unidad(?:es)?|stuks?|pcs?', 'piece'], ['pots?|vasett[oi]|becher', 'pot'], ['sachets?|bustin[ae]|beutel', 'sachet'], ['bottles?|bottigli[ae]|flaschen?', 'bottle'], ['scoops?|misurin[oi]', 'scoop'], ['crackers?', 'cracker'], ['squares?|quadrett[oi]', 'square'], ['muffins?', 'muffin'], ['croissants?|cornett[oi]', 'croissant'], ['nuggets?', 'nugget'], ['fillets?|filett[oi]', 'fillet']];
const PNAME = `(${PIECES.map(p => p[0]).join('|')})`, pieceName = w => PIECES.find(p => new RegExp(`^(?:${p[0]})$`).test(w))[1], PORTION = '(?:portions?|porzion[ei]|portionen|porties?|servings?|racion(?:es)?|porcion(?:es)?)';
const GAP = '(?:[\\s(=:,.~-]|\\b(?:ca|circa|approx(?:imately)?|about|of|da|di|von|weighs|pesa|each)\\b){0,8}', okG = g => g >= 2 && g <= 750 && g !== 100;
/* What one weighs: "per tortilla (62 g)", "2 slices = 60 g", "8 x 62 g". Gives [grams, name] or null. */
function pieceIn(text, por) {
  const t = text.replace(/(\d)\s?[,.]\s?(\d)/g, '$1.$2'), one = (g, n, each) => n > 1 && !each && g / n >= 4 ? r1(g / n) : g;
  for (const m of t.matchAll(new RegExp(`(?:\\b(\\d{1,2})\\s*(?:\\w{3,12}\\s)?)?\\b${PNAME}\\b${GAP}(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\b(\\s*(?:each|ciascun|cad|je))?`, 'g'))) if (okG(+m[3]) && !/\bx\s*$/.test(t.slice(0, m.index))) return [one(+m[3], +m[1], m[4]), pieceName(m[2])];
  for (const m of t.matchAll(new RegExp(`(?<![\\d.])(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\b(?:[\\s(=/:,-]|\\b(?:per|pro|je|each|a|an|one)\\b){1,5}(\\d{1,2})?\\s*${PNAME}\\b`, 'g'))) if (okG(+m[1]) && +m[1] >= 5) return [one(+m[1], +m[2]), pieceName(m[3])];
  const x = /(?<![\d.])(\d{1,2})\s*x\s*(\d+(?:\.\d+)?)\s*(?:g|ml)\b/.exec(t), any = new RegExp(`\\b${PNAME}\\b`).exec(t);
  if (x && okG(+x[2])) return [+x[2], any ? pieceName(any[1]) : 'piece'];
  const p = por && new RegExp(`\\b1\\s*${PORTION}\\s*(?:=|:|\\()?\\s*(\\d{1,2})?\\s*${PNAME}\\b`).exec(t); if (p) return [one(por, +p[1]), pieceName(p[2])];
  return null;
}
/* A "per tortilla" column that doesn't say what one weighs: the two columns next to each other give it away. */
function pieceByColumns(rows) {
  const name = new RegExp(`\\b(?:${PNAME}|${PORTION})\\b`), hd = rows.find(r => /100\s*(g|ml|9|q)\b/.test(r.p) && name.test(r.p)); if (!hd) return null;
  const m = name.exec(hd.p), flip = m.index < /100\s*(g|ml|9|q)\b/.exec(hd.p).index, two = l => l.length === 2 ? flip ? [l[1].v, l[0].v] : [l[0].v, l[1].v] : null;
  let kc = null; const rest = [];
  for (const r of rows) if (r !== hd) { const a = amounts(r.p), k = two(a.filter(n => n.u === 'kcal')); if (k) kc = kc || k; else if (KEYS.some(x => LABEL[x].test(r.p))) { const g = two(a.filter(n => n.u === 'g')); if (g && g[0] >= 3) rest.push(g); } }
  if (!kc || kc[0] < 20) return null;
  const q = kc[1] / kc[0], fit = rest.filter(g => Math.abs(g[1] - g[0] * q) <= 0.1 + g[0] * q * 0.06).length;
  return q > 0.03 && q < 5 && Math.abs(q - 1) > 0.02 && fit >= 2 && fit >= rest.length - 1 ? [Math.round(q * 100), m[1] ? pieceName(m[1]) : null] : null;
}
function addPiece(v, rows) {
  const p = pieceIn(rows.map(r => r.p).join(' '), v.por) || !v.por && pieceByColumns(rows);
  if (p) { v.por = p[0]; if (p[1]) v.pn = p[1]; } return v;
}
/* "8 wraps" and "496 g" on the front of the pack. */
function packPiece(lines) {
  const t = lines.map(l => plain(l.t)).join(' | '), p = pieceIn(t.replace(/\|/g, ' ')); if (p) return p;
  const n = new RegExp(`(?<![\\d.,])(\\d{1,2})\\s+(?:[a-z]+\\s+){0,2}?${PNAME}\\b`).exec(t), g = [...t.matchAll(/(?<![\d.,])(\d{2,4})\s*(?:g|ml)\b/g)].map(m => +m[1]);
  if (!n || +n[1] < 2 || !g.length) return null; const one = Math.max(...g) / n[1]; return one >= 5 && one <= 400 ? [r1(one), pieceName(n[2])] : null;
}

/* ---------- counter labels: no table, but a name, a weight and a price ---------- */
const BONES = { e46: .33, e51: .32, e53: .35, u05103: .32, u05098: .29, u05094: .29 };      // share that is bone, USDA
const ITAL = [[/pollo (?:allo spiedo|arrosto|intero)|pollo.*arrosto/, 'roast chicken'], [/ali(?:ette)? di pollo/, 'chicken wing'], [/cosc\w* di pollo/, 'chicken thigh'], [/cotolett\w*|pollo impanat\w*/, 'breaded chicken'], [/patate (?:al forno|arrosto)/, 'roast potatoes'], [/patat(?:e|a)\b/, 'potatoes'], [/insalata di riso/, 'rice vegetables'], [/polpett\w*/, 'meatballs'], [/costine|puntine/, 'pork ribs'], [/arista|maiale|porchetta/, 'pork'], [/tacchino/, 'turkey'], [/coniglio/, 'rabbit'], [/anatra/, 'roast duck'], [/pollo/, 'chicken'], [/salsicci\w*/, 'sausage'], [/prosciutto cotto/, 'ham'], [/riso\b/, 'rice'], [/tonno/, 'tuna'], [/salmone/, 'salmon'], [/pesce/, 'fish'], [/verdure/, 'vegetables'], [/formaggio/, 'cheese'], [/lasagn[ae]/, 'lasagne'], [/\bcon\b|\be\b/, 'and']];
const SHOPS = ['Eurospin', 'Lidl', 'PAVI', 'PAMA', 'Greens', 'Welbee\'s', 'Smart', 'Scotts', 'ValYou', 'Arkadia', 'Trolees', 'Chain Supermarkets', 'Carters'], INGR = /ingredi|zutaten|composition/;
const COUNTER = [/\bplu\b/, /€|\beur\b|unit price|total price|prezzo|\bprice\b/, /packed on|packed:|confezionat|imballat|\blot\b/, /\/\s*(?:kg|pcs|pz)\b|\bquantity\b|\btare?a?\b/];
/* The shop's own barcodes start with 2. The end can hold the weight or price, so only the start says which food it is. */
const shopCode = c => /^2\d{12}$/.test(c) ? 's' + c.slice(0, 7) : c, codeOk = c => (10 - [...c.slice(0, 12)].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10) % 10 === +c[12];
function readCounter(S, lines, sure) {
  const L = lines.map(l => ({ ...l, p: plain(l.t) })).sort((a, b) => a.y - b.y), all = L.map(l => l.p).join(' | ');
  if (/\d\s*(?:kcal|kj)\b/.test(all) || !sure && COUNTER.filter(r => r.test(all)).length < 2) return null;
  const stop = L.findIndex(l => INGR.test(l.p)), top = (stop > 0 ? L.slice(0, stop) : L).filter(l => (l.p.match(/[a-z]/g) || []).length >= 4 && !COUNTER.some(r => r.test(l.p)) && !/may contain|puo contenere|origin|keep |refriger|reheat|www|\btriq\b|street|ltd|\bmalta\b/.test(l.p) && !SHOPS.some(s => plain(s) === l.p.replace(/[^a-z']/g, '')));
  const clean = t => t.replace(/^[^\p{L}\d]+/u, '').replace(/\s*\d+(?:[.,]\d+)?\s*(?:kg|gr?|ml)\b.*$/i, '').trim(), F = { foods: [], log: [] };
  const names = top.map(l => { let t = clean(l.t), p = plain(t); for (const [r, w] of ITAL) p = p.replace(new RegExp(r.source, 'g'), w); return { t, h: l.h, items: t ? readMeal(F, p).items : [] }; }).filter(x => x.t).sort((a, b) => b.h - a.h);
  const best = names.find(x => x.items.length) || sure && names[0]; if (!best) return null;
  const w = L.map(l => /(?<![\d.,€])(\d+(?:[.,]\d+)?)\s*(kg|gr?)\b/.exec(l.p.replace(/(\d)\s([,.]\d)/g, '$1$2'))).filter(Boolean).map(m => +m[1].replace(',', '.') * (m[2] === 'kg' ? 1000 : 1)).find(g => g >= 30 && g <= 5000);
  const code = [...L.map(l => l.p.replace(/\s/g, '')).join('|').matchAll(/(?<!\d)2\d{12}(?!\d)/g)].map(m => m[0]).find(codeOk), shop = SHOPS.find(s => new RegExp('\\b' + plain(s)).test(all)) || '';
  const n = (s => s[0].toUpperCase() + s.slice(1).toLowerCase())(best.t), out = { n, brand: shop, w, code: code && shopCode(code) }; if (!best.items.length) return out;
  const fs = best.items.map(i => ({ f: FOODS.find(x => x.id === i.fid), g: i.g })).filter(x => x.f), T = sum(fs, x => x.g), mix = k => r1(sum(fs, x => (x.f[k] || 0) * x.g) / T);
  const bone = fs.length === 1 && BONES[fs[0].f.id] || 0, eat = w && Math.round(w * (1 - bone) / 5) * 5, whole = bone && /whole|intero|\broast chicken|pollo arrosto|spiedo|duck/.test(all) && !/half|mezzo|quarter|thigh|\bleg|wing|cosc|\bali\b/.test(plain(best.t));
  Object.assign(out, { k: Math.round(mix('k')), p: mix('p'), c: mix('c'), f: mix('f'), fib: mix('fib'), est: fs.map(x => x.f.n.toLowerCase()).join(' and ') });
  if (fs.length === 1 && fs[0].f.nu) for (const k of ['sat', 'sug', 'salt']) if (fs[0].f.nu[k] != null) out[k] = fs[0].f.nu[k];
  if (eat) { out.eat = eat; out.bone = bone; out.sz = whole ? [[Math.round(eat / 20) * 5, 'Quarter'], [Math.round(eat / 10) * 5, 'Half'], [eat, 'Whole']] : [[Math.round(eat / 2), 'Half'], [eat, 'All of it']]; }
  return out;
}

/* ---------- taking the picture by itself ----------
   A reading only counts when separate looks agree, so one blurred frame can't slip in. */
const looker = () => ({ step: '', l: [], n: 0 });
const most = l => { const c = new Map(); for (const v of l) { const k = JSON.stringify(v); c.set(k, (c.get(k) || 0) + 1); } return JSON.parse([...c].sort((a, b) => b[1] - a[1])[0][0]); };
function glimpse(K, S, step, j) {
  if (K.step !== step) Object.assign(K, { step, l: [], n: 0 }); K.n++;
  const text = j.words.map(w => plain(w.t)).join(' '), keep = x => { K.l.push(x); if (K.l.length > 8) K.l.shift(); };
  if (step === 'front') {
    if (INGR.test(text) || j.lines.length > 24) { keep(null); return { hint: 'Turn it to the front, with the name' }; }
    const p = packName(j.lines, S.foods.map(f => f.brand)), big = Math.max(0, ...j.lines.map(l => l.h)); if (!p.n || p.n.length < 3 || big < j.h * .03) { keep(null); return { hint: 'Hold the front of the pack in the frame' }; }
    const at = j.lines.find(l => l.h === big); p.pc = packPiece(j.lines); keep({ id: plain(p.n + '|' + p.brand), x: at.x / j.w, y: at.y / j.h, p });
    const a = K.l.slice(-3), ok = a.length === 3 && a.every(q => q && q.id === a[0].id) && Math.hypot(a[2].x - a[1].x, a[2].y - a[1].y) < .05; return ok ? { done: 1, got: a[2].p } : { hint: 'Hold it still' };
  }
  const v = readLabel(j.words, j.angle || 0), names = KEYS.filter(k => LABEL[k].test(text)).length;
  if (v.k == null && names < 3) {
    const c = readCounter(S, j.lines); keep(c && c.k != null ? { c, id: c.n + c.est + c.w } : null);
    const same = c && K.l.filter(x => x && x.id === c.n + c.est + c.w); if (same && c.k != null && same.length >= 3) { const code = same.map(x => x.c.code).find(Boolean); if (code || same.length >= 6) return { done: 1, got: { ...c, code } }; }
    return { hint: c && c.k != null ? 'No nutrition table on this one. Reading the name...' : 'Point it at the nutrition table', bare: K.n > 12 };
  }
  const full = MAIN.every(k => v[k] != null), per = /100\s*(g|ml|9|q)\b/.test(text), id = MAIN.map(k => v[k]).join(); keep(full && per ? { id, v } : null);
  const same = K.l.filter(x => x && x.id === id).map(x => x.v);
  if (full && per && same.length >= (labelCheck(v).ok ? 2 : 5)) { const got = {}; for (const k of new Set(same.flatMap(o => Object.keys(o)))) if (k !== 'nu') { const l = same.map(o => o[k]).filter(x => x != null); if (l.length * 2 >= same.length) got[k] = most(l); } const nu = {}; for (const k of new Set(same.flatMap(o => Object.keys(o.nu || {})))) nu[k] = most(same.map(o => (o.nu || {})[k]).filter(x => x != null)); if (Object.keys(nu).length) got.nu = nu; return { done: 1, got }; }
  const X = j.words.flatMap(w => [w.x, w.x + w.w]), Y = j.words.map(w => w.y), hs = j.words.map(w => w.h).sort((a, b) => a - b), small = hs[hs.length >> 1] < j.h * .013 && Math.max(...X) - Math.min(...X) < j.w * .7 && Math.max(...Y) - Math.min(...Y) < j.h * .7;
  return { hint: full && !per ? 'Show the top of the table too, with "per 100 g"' : full ? 'Hold it still' : small ? 'A bit closer' : 'Get the whole table in the frame', far: small, bare: false };
}
