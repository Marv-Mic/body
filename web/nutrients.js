/* Everything else a label can list. Amounts are per 100 g, in the unit given here.
   ref: the EU daily reference (Regulation 1169/2011, Annex XIII); for saturates, sugars and salt it is a ceiling, for the rest something to reach. */
const NUT = [
  ['sat', 'Saturated fat', 'g', 20, null, 'saturated-fat', 1], ['mono', 'Monounsaturated fat', 'g', 0, /mono\s*-?\s*(un)?(in)?satur|monoinsatur|einfach unges/, 'monounsaturated-fat'], ['poly', 'Polyunsaturated fat', 'g', 0, /pol[iy]\s*-?\s*(un)?(in)?satur|mehrfach unges/, 'polyunsaturated-fat'],
  ['o3', 'Omega-3', 'g', 0, /omega\s*-?\s*3/, 'omega-3-fat'], ['sug', 'Sugars', 'g', 90, null, 'sugars', 1], ['polyol', 'Polyols', 'g', 0, /polyol|poli?oli\b|polialcol|mehrwertige alkohole/, 'polyols'], ['starch', 'Starch', 'g', 0, /\bstarch|\bamido|\bamidon|\bstarke\b|almidon/, 'starch'],
  ['salt', 'Salt', 'g', 6, null, 'salt', 1], ['na', 'Sodium', 'mg', 0, /\bsodium|\bsodio|\bnatrium/, 'sodium'],
  ['va', 'Vitamin A', 'µg', 800, /vit\w*\.?\s*a\b/, 'vitamin-a'], ['vd', 'Vitamin D', 'µg', 5, /vit\w*\.?\s*d\s*[23]?\b/, 'vitamin-d'], ['ve', 'Vitamin E', 'mg', 12, /vit\w*\.?\s*e\b(?!\s*\w+\s*:)/, 'vitamin-e'], ['vk', 'Vitamin K', 'µg', 75, /vit\w*\.?\s*k\s*[12]?\b/, 'vitamin-k'], ['vc', 'Vitamin C', 'mg', 80, /vit\w*\.?\s*c\b/, 'vitamin-c'],
  ['b12', 'Vitamin B12', 'µg', 2.5, /\bb\s*-?\s*[1il]2\b|vit\w*\.?\s*8\s*12\b|cobalamin/, 'vitamin-b12'], ['b6', 'Vitamin B6', 'mg', 1.4, /\bb\s*-?\s*6\b|vit\w*\.?\s*8\s*6\b|p[yi]ridoxin/, 'vitamin-b6'], ['b1', 'Thiamin (B1)', 'mg', 1.1, /thiamin|tiamin|\bb\s*-?\s*[1il]\b/, 'vitamin-b1'], ['b2', 'Riboflavin (B2)', 'mg', 1.4, /riboflavin|\bb\s*-?\s*2\b/, 'vitamin-b2'], ['b3', 'Niacin (B3)', 'mg', 16, /niacin|\bb\s*-?\s*3\b|vit\w*\.?\s*pp\b/, 'vitamin-pp'],
  ['b5', 'Pantothenic acid (B5)', 'mg', 6, /pantot|\bb\s*-?\s*5\b/, 'pantothenic-acid'], ['b9', 'Folic acid (B9)', 'µg', 200, /folic|folat|folsaur|foliq|foliumzuur|\bb\s*-?\s*9\b/, 'vitamin-b9'], ['bio', 'Biotin', 'µg', 50, /biotin|\bb\s*-?\s*[78]\b/, 'biotin'],
  ['ca', 'Calcium', 'mg', 800, /calcium|calcio|kalzium/, 'calcium'], ['fe', 'Iron', 'mg', 14, /\biron\b|\bferro\b|\beisen\b|\bfer\b|hierro|\bijzer\b/, 'iron'], ['mg', 'Magnesium', 'mg', 375, /magnes/, 'magnesium'], ['zn', 'Zinc', 'mg', 10, /\bzinc|\bzink/, 'zinc'], ['k', 'Potassium', 'mg', 2000, /potass|\bkalium/, 'potassium'], ['ph', 'Phosphorus', 'mg', 700, /phosph|fosfor|\bphosphor/, 'phosphorus'],
  ['i', 'Iodine', 'µg', 150, /\biod|\bjod|\byodo/, 'iodine'], ['se', 'Selenium', 'µg', 55, /seleni|selen\b/, 'selenium'], ['cu', 'Copper', 'mg', 1, /\bcopper|\brame\b|\bkupfer|\bcuivre|\bcobre|\bkoper/, 'copper'], ['mn', 'Manganese', 'mg', 2, /mangan(?!es\w*ium)/, 'manganese'], ['cr', 'Chromium', 'µg', 40, /\bchrom|\bcromo/, 'chromium'], ['mo', 'Molybdenum', 'µg', 50, /mol[iy]bd/, 'molybdenum'],
  ['cl', 'Chloride', 'mg', 800, /chlorid|cloruro|chlorure/, 'chloride'], ['fl', 'Fluoride', 'mg', 3.5, /fluor/, 'fluoride'], ['caf', 'Caffeine', 'mg', 0, /caffein|\bcoffein|\bkoffein|cafeina|cafeine/, 'caffeine']
].map(([k, n, u, ref, re, off, max]) => ({ k, n, u, ref, re, off, max: !!max }));
const NU = Object.fromEntries(NUT.map(x => [x.k, x])), GRAMS = { g: 1, mg: 1e-3, 'µg': 1e-6 };
const r3 = v => +v.toPrecision(4), nuFmt = v => v >= 100 ? nfNu(v, 0) : v >= 10 ? nfNu(v, 1) : nfNu(v, 2), nfNu = (v, d) => v.toLocaleString('en-GB', { maximumFractionDigits: d });
const nuScale = (nu, m) => { const o = {}; for (const k in nu) if (NU[k]) o[k] = +(nu[k] * m).toPrecision(4); return o; };
/* A day's totals. Each nutrient also says how many of the foods list it, because a missing number isn't zero. */
/* Built-in foods keep theirs in the food list, not in every logged entry, so older days have them too. */
const nuIt = x => x.nu || (FRESH[x.fid] ? nuScale(FRESH[x.fid].nu, x.g / 100) : null);
const FRESH = Object.fromEntries(FOODS.filter(f => f.nu).map(f => [f.id, f]));
function nuTotals(l) {
  l = l.map(x => ({ nu: nuIt(x) }));
  return NUT.map(d => { const w = l.filter(x => x.nu && x.nu[d.k] != null); return { ...d, v: sum(w, x => x.nu[d.k]), from: w.length }; }).filter(x => x.from);
}
/* The unit or a comma is easily misread (µg as mg). The % of the daily reference next to it settles it. */
function nuFix(d, grams, pct) {
  const v = grams / GRAMS[d.u], near = x => Math.abs(x / d.ref * 100 - pct) <= Math.max(1.5, pct * 0.1);
  if (!d.ref || d.max) return v;
  if (pct) { if (near(v)) return v; for (const m of [1e-3, 1e3, 0.1]) if (near(v * m)) return v * m; }
  return v > d.ref * 50 ? (v / 1000 > d.ref * 50 ? null : v / 1000) : v;
}
/* Vitamins, minerals and the finer fats and carbs, from the rows readRows made. */
function readMore(rows, gap) {
  const out = {}, S = []; let s = { col: null, X: [], rows: [] }; S.push(s);
  const UNIT = '(mg|mcg|[µμupyh]g|g)(?![a-z])', real = u => u === 'g' || u === 'mg' ? u : 'µg';
  for (const r of rows) {
    const t = r.p.replace(/(\d)\s*[,.]\s*(\d)/g, (m, a, b) => (a + '.' + b).padEnd(m.length)), m = /100\s*(g|ml)\b/.exec(r.p);
    if (m) S.push(s = { col: r.at[m.index + 1], X: [], rows: [] });
    const am = [...t.matchAll(new RegExp('(?<![a-z\\d.])(\\d+(?:\\.\\d+)?)\\s*' + UNIT, 'g'))].map(q => ({ i: q.index, v: +q[1], u: real(q[2]), x: r.at[q.index] })), pc = [...t.matchAll(/(\d+(?:\.\d+)?)\s*%/g)].map(q => ({ i: q.index, v: +q[1], x: r.at[q.index] }));
    const at = NUT.filter(d => d.re).map(d => ({ d, m: d.re.exec(t) })).filter(q => q.m).map(q => ({ d: q.d, i: q.m.index, e: q.m.index + q.m[0].length })).sort((a, b) => a.i - b.i)
      .filter((q, i, l) => !l.slice(0, i).some(o => o.d === q.d || !/\d/.test(t.slice(o.e, q.i)) && !am.some(n => n.i >= o.e && n.i < q.i)));      // "Thiamin (B1)" is one name
    s.rows.push({ t, r, am, pc, at }); if (!m) s.X.push(...am.map(n => n.x));
  }
  for (const s of S) {
    const cols = []; for (const x of s.X.sort((a, b) => a - b)) { const c = cols[cols.length - 1]; if (c && x - c[c.length - 1] < gap) c.push(x); else cols.push([x]); }
    const mine = s.col == null || !cols.length ? null : cols.reduce((a, b) => Math.abs(avg(b, x => x) - s.col) < Math.abs(avg(a, x => x) - s.col) ? b : a);
    for (const { t, r, am, pc, at } of s.rows) at.forEach((q, i) => {
      if (out[q.d.k] != null) return;
      const end = at[i + 1] ? at[i + 1].i : t.length, mineOnly = at.length === 1 && mine;
      let l = am.filter(n => n.i >= q.e && n.i < end);
      if (!l.length) { const u = new RegExp('\\(\\s*' + UNIT + '\\s*\\)').exec(t.slice(q.e, end)); if (u) l = [...t.slice(0, end).matchAll(/(?<![a-z\d.])(\d+(?:\.\d+)?)(?![\d.]*\s*%)/g)].filter(n => n.index >= q.e + u.index + u[0].length).map(n => ({ i: n.index, v: +n[1], u: real(u[1]), x: r.at[n.index] })); }
      if (mineOnly) l = l.filter(n => n.x > mine[0] - gap && n.x < mine[mine.length - 1] + gap);
      if (!l.length) return;
      const n = s.col == null || !mineOnly ? l[0] : l.reduce((a, b) => Math.abs(b.x - s.col) < Math.abs(a.x - s.col) ? b : a), p = pc.find(p => p.i > n.i && p.i < end);
      const v = nuFix(q.d, n.v * GRAMS[n.u], p && p.v); if (v != null && v * GRAMS[q.d.u] <= 100) out[q.d.k] = r3(v);
    });
  }
  return out;
}
/* What a reading knows beyond the main numbers. */
const nuOf = v => { const o = { ...(v.nu || {}) }; for (const k of ['sat', 'sug', 'salt']) if (v[k] != null) o[k] = v[k]; return o; };
const nuOff = n => { const o = {}; for (const d of NUT) { const v = n[d.off + '_100g']; if (v != null && v !== '' && isFinite(v)) o[d.k] = r3(+v / GRAMS[d.u]); } return o; };
