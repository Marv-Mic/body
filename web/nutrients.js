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
  return NUT.map(d => { const w = l.filter(x => x.nu && x.nu[d.k] != null); return { ...d, v: sum(w, x => x.nu[d.k]), from: w.filter(x => x.nu[d.k]).length }; }).filter(x => x.from);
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
    const t = r.p.replace(/(\d)\s*[,.]\s*(\d)/g, (m, a, b) => (a + '.' + b).padEnd(m.length)), m = /100\s*(g|ml|9|q)\b/.exec(r.p);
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

/* What an adult needs in a day from food: EFSA's reference values, men then women. Vitamin B1 and niacin go by calories, iron by age.
   EFSA's safe sodium intake is 5 g of salt; the saturated fat ceiling (10% of calories) is the World Health Organization's. */
const DAILY = { fib: [25, 25], va: [750, 650], vc: [110, 95], vd: [15, 15], ve: [13, 11], vk: [70, 70], b2: [1.6, 1.6], b6: [1.7, 1.6], b9: [330, 330], b12: [4, 4], b5: [5, 5], bio: [40, 40],
  ca: [950, 950], fe: [11, 16], mg: [350, 300], zn: [11.7, 9.3], k: [3500, 3500], ph: [550, 550], i: [150, 150], se: [70, 70], cu: [1.6, 1.3], mn: [3, 3], mo: [65, 65] };
const FIB = { k: 'fib', n: 'Fibre', u: 'g' };
const nuLimits = { salt: () => 5, sat: k => k * 0.1 / 9 };
function nuNeed(key, S, kcal, today) {
  const w = S.profile && S.profile.sex === 'f' ? 1 : 0;
  if (key === 'b1') return kcal * 0.004184 * 0.1; if (key === 'b3') return kcal * 0.004184 * 1.6;
  if (key === 'fe' && w && +today.slice(0, 4) - S.profile.born >= 51) return 11;
  return DAILY[key] ? DAILY[key][w] : null;
}
/* Averages per day over the given days, for everything the foods list. `cover` is the share of the calories whose food lists that nutrient.
   A verdict needs that share to be high: what isn't on a label isn't zero, so the known amount is only a minimum. */
const COVER = 0.8;
function nuReport(S, days, kcal, today) {
  const n = days.length || 1, all = days.flatMap(d => d.l).map(x => ({ x, nu: { ...(nuIt(x) || {}), ...(x.fib != null ? { fib: x.fib } : {}) } })), tk = sum(all, a => a.x.k) || 1, prot = sum(all, a => a.x.p) / n;
  return [FIB, ...NUT].map(d => {
    const w = all.filter(a => a.nu[d.k] != null), known = sum(w, a => a.nu[d.k]) / n, by = {}; for (const a of w) if (a.nu[d.k]) by[a.x.n] = (by[a.x.n] || 0) + a.nu[d.k] / n;
    const v = known + (d.k === 'b3' ? prot / 6 : 0), cover = w.length ? Math.min(1, sum(w, a => a.x.k) / tk) : 0, max = nuLimits[d.k] ? nuLimits[d.k](kcal) : null, need = max ? null : nuNeed(d.k, S, kcal, today);      // the body makes niacin from protein, about 1 mg from 6 g
    const est = d.k === 'b3' ? known / (cover || 1) + prot / 6 : v / (cover || 1); let is = null;
    if (max) is = v > max * 1.1 ? 'over' : cover >= COVER ? 'ok' : 'unk';
    else if (need) is = v >= need * 0.9 ? 'ok' : cover < COVER ? 'unk' : est >= need * 0.9 ? 'ok' : est >= need * 0.7 ? 'bit' : 'low';
    return { ...d, v, cover, need, max, is, est, top: Object.entries(by).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([n, x]) => ({ n, v: x })) };
  }).filter(d => (d.k !== 'na') && (d.need || d.max || d.v));
}
const nuLow = n => { n = n.replace(/ \(.*/, ""); return n[0].toLowerCase() + n.slice(1); };
const NUDAYS = 3, nuDays = (S, today) => fullDays(S, addDays(today, -7), addDays(today, -1));
const nuWeek = (S, today) => { const d = nuDays(S, today); return d.length >= NUDAYS ? nuReport(S, d, planFor(S, today).k, today) : []; };
const nuShort = l => l.filter(d => d.is === 'low' || d.is === 'bit').sort((a, b) => a.est / a.need - b.est / b.need);
/* Foods that help with one nutrient, in a portion people really eat. Foods they already eat come first when they do the job. */
const NOTIDEA = /(^(Potato|Sweet potato|Pumpkin|Aubergine|Green beans|Flour|Sugar|Garlic|Butter|Cola|Beer|Wine|Bacon|Ham|Crisps|Croissant|Milk choc|Dark choc|Ice cream|Mayo|Coffee|Honey|Jam)(?!.*(boiled|baked)))|uncooked|(pasta|rice|Lentils|Couscous).*\bdry$/i;
function usualG(f) {
  if (f.pc) return f.pc[0]; const m = /^u(05|23|10|15|17)\d/.test(f.id);
  return /^milk|juice/i.test(f.n) ? 200 : f.f > 90 ? 14 : /chia|flax/i.test(f.n) ? 15 : /lettuce|rocket|spinach, raw|kale/i.test(f.n) ? 50 : m ? 120 : f.k >= 230 ? 30 : 100;
}
function nuIdeas(S, key, need, n = 3) {
  const val = f => key === 'fib' ? f.fib : (f.nu || {})[key], out = [];
  for (const f of [...S.foods.filter(f => !f.gone), ...FOODS.slice(0, FOODS.findIndex(f => f.id === 'u11546'))]) {      // the plain foods, not cakes and takeaways
    if (f.est || f.apx) continue; if (/^u\d/.test(f.id) && (NOTIDEA.test(f.n) || /^u(05|23|10|15|17)\d.*/.test(f.id) && /\braw\b/.test(f.n))) continue;
    const g = usualG(f), v = (val(f) || 0) * g / 100; if (v < need * 0.1) continue;
    out.push({ food: f, g, v, s: Math.min(v / need, 1) * (S.used[f.id] ? 1.6 : 1) });
  }
  const kind = f => f.n.split(/[ ,]/)[0].toLowerCase(), seen = new Set();
  return out.sort((a, b) => b.s - a.s).filter(x => !seen.has(kind(x.food)) && seen.add(kind(x.food))).slice(0, n);
}
