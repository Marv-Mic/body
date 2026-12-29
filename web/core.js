/* The brain: no screen code in here, so it can be tested on its own. */
const KCAL_PER_KG = 7700;
const r5 = x => Math.round(x / 5) * 5, r10 = x => Math.round(x / 10) * 10, r1 = x => Math.round(x * 10) / 10;
const sum = (a, f) => a.reduce((t, x) => t + (f ? f(x) : x), 0);
const avg = (a, f) => a.length ? sum(a, f) / a.length : 0;
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));

/* ---------- dates: 'YYYY-MM-DD' in local time ---------- */
const dayNo = d => { const [y, m, n] = d.split('-').map(Number); return Date.UTC(y, m - 1, n) / 864e5; };
const dayStr = n => new Date(n * 864e5).toISOString().slice(0, 10);
const addDays = (d, n) => dayStr(dayNo(d) + n);
const localDay = (t = new Date()) => `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`;

/* ---------- food totals ---------- */
const dayLog = (S, d) => S.log.filter(x => x.d === d);
const totals = l => ({ k: sum(l, x => x.k), p: sum(l, x => x.p), c: sum(l, x => x.c), f: sum(l, x => x.f) });
const portion = (f, g) => ({ k: Math.round(f.k * g / 100), p: r1(f.p * g / 100), c: r1(f.c * g / 100), f: r1(f.f * g / 100), fib: f.fib == null ? null : r1(f.fib * g / 100), ...(f.nu && !/^u\d/.test(f.id) ? { nu: nuScale(f.nu, g / 100) } : {}) });

/* ---------- weight ---------- */
const weighIns = (S, from, to) => Object.keys(S.weights).filter(d => (!from || d >= from) && (!to || d <= to)).sort().map(d => ({ d, x: dayNo(d), kg: S.weights[d] }));
/* Smoothed weight. A gap in weigh-ins counts as that many days of smoothing. */
function trend(S) {
  let t = null, last = 0;
  return weighIns(S).map(w => {
    t = t == null ? w.kg : t + (1 - Math.pow(0.88, Math.max(1, w.x - last))) * (w.kg - t);
    last = w.x; return { ...w, t };
  });
}
/* Straight-line fit: kg per day, and how sure we are of it. */
function slope(ws) {
  const n = ws.length; if (n < 3) return null;
  const mx = avg(ws, w => w.x), my = avg(ws, w => w.kg), sxx = sum(ws, w => (w.x - mx) ** 2);
  if (!sxx) return null;
  const b = sum(ws, w => (w.x - mx) * (w.kg - my)) / sxx;
  const sd = Math.sqrt(sum(ws, w => (w.kg - my - b * (w.x - mx)) ** 2) / (n - 2));
  return { b, se: Math.max(sd, 0.4) / Math.sqrt(sxx), end: my + b * (ws[n - 1].x - mx) };
}
function currentWeight(S, today) {
  const t = trend(S).filter(w => !today || w.d <= today);
  return t.length ? t[t.length - 1].t : S.profile.startKg;
}

/* ---------- calories burned per day ---------- */
const ACTIVITY = { low: 1.4, some: 1.55, high: 1.7, very: 1.85 };
/* Mifflin-St Jeor resting burn */
const resting = (p, kg, today) => 10 * kg + 6.25 * p.height - 5 * (+today.slice(0, 4) - p.born) + (p.sex === 'm' ? 5 : -161);
const WINDOW = 28, NEED = { food: 7, weigh: 4, span: 10 };

/* Starts from the formula, then moves to what his own food and weight show.
   Each is weighted by how certain it is, so thin data barely moves it. */
function burn(S, today) {
  const p = S.profile, kg = currentWeight(S, today), rest = resting(p, kg, today), guess = rest * ACTIVITY[p.activity];
  const from = addDays(today, -WINDOW), to = addDays(today, -1);
  const days = {};
  for (const l of S.log) if (l.d >= from && l.d <= to) days[l.d] = (days[l.d] || 0) + l.k;
  const full = Object.keys(days).filter(d => days[d] >= rest * 0.5 && !(S.days[d] || {}).partial);
  const first = full.sort()[0];
  const ws = weighIns(S, first ? addDays(first, -2) : from, today), span = ws.length ? ws[ws.length - 1].x - ws[0].x : 0;
  const have = { food: full.length, weigh: ws.length, span };
  const out = { guess, rest, kg, have, own: null, kcal: guess, pm: 300, share: 0 };
  if (have.food < NEED.food || have.weigh < NEED.weigh || span < NEED.span) return out;
  const eaten = avg(full, d => days[d]), s = slope(ws);
  const sd = Math.sqrt(avg(full, d => (days[d] - eaten) ** 2));
  const missing = 1 - Math.min(1, full.length / Math.max(span, 1));
  const se = Math.hypot(KCAL_PER_KG * s.se, sd / Math.sqrt(full.length), eaten * 0.15 * missing, 60);
  const w = 300 ** 2 / (300 ** 2 + se ** 2);
  out.own = eaten - s.b * KCAL_PER_KG; out.eaten = eaten; out.perWeek = s.b * 7; out.share = w;
  out.kcal = clamp(w * out.own + (1 - w) * guess, rest * 1.1, rest * 2.6);
  out.pm = Math.sqrt(1 / (1 / 300 ** 2 + 1 / se ** 2));
  return out;
}

/* ---------- targets ---------- */
/* Share of body weight per week */
const RATES = { lose: { slow: -0.0025, normal: -0.005, fast: -0.0075 }, keep: { slow: 0, normal: 0, fast: 0 }, build: { slow: 0.001, normal: 0.002, fast: 0.003 } };
const PROTEIN = { lose: 2.0, keep: 1.6, build: 1.8 };
const bmi = (p, kg) => kg / (p.height / 100) ** 2;
function goalOf(S, kg) { return S.profile.goal === 'lose' && bmi(S.profile, kg) < 18.5 ? 'keep' : S.profile.goal; }

function targets(S, today) {
  const p = S.profile, b = burn(S, today), goal = goalOf(S, b.kg), rate = RATES[goal][p.pace];
  const want = b.kcal + rate * b.kg * KCAL_PER_KG / 7;
  const floor = Math.max(p.sex === 'm' ? 1500 : 1200, b.kcal * 0.75);
  return { ...macros(p, b.kg, goal, r10(Math.max(want, goal === 'lose' ? floor : 0))), burn: Math.round(b.kcal), pm: Math.round(b.pm), share: b.share, goal, floored: goal === 'lose' && want < floor };
}
function macros(p, kg, goal, kcal) {
  const ref = Math.min(kg, 27 * (p.height / 100) ** 2);   // very heavy people don't need protein for all of it
  const pr = r5(Math.min((p.protein || PROTEIN[goal]) * ref, kcal * 0.4 / 4));
  const fat = r5(Math.max(kcal * 0.28 / 9, 0.6 * ref));
  return { k: kcal, p: pr, f: fat, c: Math.max(0, r5((kcal - pr * 4 - fat * 9) / 4)) };
}
/* Weekly check: at most 200 kcal of change a week, unless he changed the goal himself. */
const planKey = p => [p.goal, p.pace, p.activity, p.sex, p.born, p.height, p.protein || ''].join();
function review(S, today) {
  if (!S.profile) return null;
  const last = S.plans[S.plans.length - 1], key = planKey(S.profile);
  if (last && last.key === key && dayNo(today) - dayNo(last.d) < 7) return null;
  const t = targets(S, today), kg = currentWeight(S, today);
  let k = t.k, why = 'start';
  if (last && last.key === key) {
    k = last.k + clamp(t.k - last.k, -200, 200); why = 'week';
    if (Math.abs(k - last.k) < 30) k = last.k;
  } else if (last) why = 'changed';
  const plan = { d: today, key, why, was: last ? last.k : null, burn: t.burn, pm: t.pm, share: r1(t.share), kg: r1(kg), goal: t.goal, floored: t.floored, ...macros(S.profile, kg, t.goal, r10(k)) };
  if (last && last.d === today) S.plans.pop();
  S.plans.push(plan);
  return plan;
}
const planFor = (S, d) => [...S.plans].reverse().find(p => p.d <= d) || S.plans[0];

/* ---------- food search: "2 eggs", "80g oats" ---------- */
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ħ/g, 'h');
function parseQuery(q) {
  let g = null, n = null, t = ' ' + plain(q) + ' ';
  t = t.replace(/\s(\d+(?:[.,]\d+)?)\s*(g|gr|grams?|ml|kg)\s/, (_, a, u) => { g = parseFloat(a.replace(',', '.')) * (u === 'kg' ? 1000 : 1); return ' '; });
  if (g == null) t = t.replace(/\s(\d+(?:[.,]\d+)?)(?:\s*x)?\s/, (_, a) => { n = parseFloat(a.replace(',', '.')); return ' '; });
  return { words: t.split(/[^a-z0-9%]+/).filter(w => w && !['of', 'a', 'the', 'and'].includes(w)), g, n };
}
/* His usual foods: what he had most often in the last four weeks, and at this meal first of all. */
function usualFoods(S, l, meal, t) {
  const from = addDays(t, -28), n = {}; for (const x of S.log) if (x.fid && x.d > from && x.d <= t) n[x.fid] = (n[x.fid] || 0) + (x.meal === meal ? 3 : 1);
  return l.sort((a, b) => (n[b.id] || 0) - (n[a.id] || 0) || S.used[b.id].t - S.used[a.id].t);
}
function searchFoods(S, q, meal, t) {
  const { words, g, n } = parseQuery(q), all = [...S.foods.filter(f => !f.gone), ...FOODS.filter(f => !S.foods.some(o => o.from === f.id))];
  if (!words.length && meal) return { g, n, list: usualFoods(S, all.filter(f => S.used[f.id]), meal, t).slice(0, 25) };
  if (!words.length) return { g, n, list: all.filter(f => S.used[f.id]).sort((a, b) => S.used[b.id].t - S.used[a.id].t).slice(0, 25) };
  const scored = [];
  for (const [i, f] of all.entries()) {
    const name = plain(f.n), hay = name + ' ' + plain((f.brand || '') + ' ' + (f.a || '')), parts = hay.split(/[^a-z0-9%]+/);
    let s = 0, ok = true;
    for (let w of words) {
      const v = [w, w.replace(/ies$/, 'y'), w.replace(/es$/, ''), w.replace(/s$/, '')];
      if (v.some(x => parts.includes(x))) s += 3; else if (v.some(x => parts.some(y => y.startsWith(x)))) s += 2; else { ok = false; break; }
      if (v.some(x => name.startsWith(x))) s += 2;
    }
    if (ok) scored.push([s + Math.min(3, (S.used[f.id] || { c: 0 }).c) - i / 1000, f]);
  }
  return { g, n, list: scored.sort((a, b) => b[0] - a[0]).slice(0, 30).map(x => x[1]) };
}

/* ---------- reading a nutrition label ----------
   words: [{t, x, y, w, h}] from the phone's text reader, angle in degrees.
   On a round or leaning pack the values sit higher or lower than their names, so it tries a range of
   slopes and keeps the reading that is complete and adds up. */
const LABEL = {       // English, Italian, German, French, Spanish, Portuguese, Dutch, Nordic, Polish, Czech, Slovak, Slovenian, Croatian, Hungarian, Romanian; accents are gone by now
  sat: /(?<!un|in)satur|(?<!un|mono|poly)satt|ges.ttigt|gesatt|verzadigd|nasycen|nasyten|zasicen|nasicen|telitett|m[aæ]tt(?:e|a)[dt]|tyydytty|acid\w*\s+(?:gras|gord)|fatty acid|fettsaur|vetzur|fedtsyr|kwasy|kyselin|kiselin|kislin|zsirsav/,
  fib: /fibre|fiber|fibra|fibres|ballast|vezel|vlaknin|vlakna|b[lł]onnik|\brost|kuitu/, sug: /sugar|zuccher|zucker|sucre|azucar|acucar|suiker|suk{1,2}er|socker|sokeri|cukr|cukier|secer|sladkor|zaharur/,
  p: /protein|proteic|proteiin|eiwei|eiwit|bia[lł]k|bi[e]?lkovin|bjelancev|beljakov|feherje/, c: /carbo|carboid|kohlenhydr|glucid|h[iy]drat|koolhydr|weglowodan|sacharid/, salt: /\b(salt|sale|salz|sel|sal|zout|sol|sul|sare|suola)\b|\bso\b(?=\s*[<\d])/,
  f: /\b(fats?|grassi|fett|grasas|vet|vetten|lipid\w*|lipidos|fedt|rasva|tuky|masti|zsir|grasimi)\b|matieres grasses|t[lł]uszcz|mascob/
};
const KEYS = Object.keys(LABEL), MAIN = ['k', 'p', 'c', 'f'], NOTSAT = /mono|pol[iy]|omega|einfach|mehrfach|insat|ungesatt|onverz/;
const calsOf = v => 4 * v.p + 4 * v.c + 9 * v.f + 2 * (v.fib || 0);
/* The amounts in a line. The g is easily taken for a 9: "0 g" becomes 09, "5 g" becomes 59. Those carry the other reading as alt. */
const amounts = p => [...p.replace(/(\d)\s*[,.]\s*(\d)/g, (m, a, b) => (a + '.' + b).padEnd(m.length)).replace(/\bo(?=[.,]\d|\s*[g9q]\b)/g, '0').replace(/(\d ?)q\b/g, '$1g').matchAll(/(\d+(?:\.\d+)?)( 9(?![\d.]|\s*(?:g|mg|%|k)))?\s*(kcal|kj|kg|%|mg|g\b)?/g)].map(m => {
  const n = m[1], u = m[3], cut = m[2] ? n : !u && /\d\.?9$/.test(n) ? n.slice(0, -1).replace(/\.$/, '') : null, sure = cut != null && (/^0\d/.test(n) || cut === '100');      // no label prints 09 or 1009
  return { v: +(sure ? cut : n) / (u === 'mg' ? 1000 : 1), u, i: m.index, alt: cut != null && !sure ? +cut : null, sure };
}).filter(n => n.u !== '%' && n.u !== 'kg');
const grammes = l => l.filter(n => n.u !== 'kcal' && n.u !== 'kj').map(n => n.v > 100 && n.alt != null ? { ...n, v: n.alt, alt: null, sure: true } : n).filter(n => n.v <= 100);      // 129 g in 100 g can only be 12 g
/* Which of the two readings: what fits the calories, then what the rest of the label looks like. */
function nines(out, alt, plainRows) {
  const ks = Object.keys(alt); if (!ks.length) return out;
  let best = out, top = Infinity;
  for (let m = 0; m < 1 << ks.length; m++) {
    const t = { ...out }; ks.forEach((k, i) => { if (m >> i & 1) t[k] = alt[k]; });
    const full = MAIN.every(k => t[k] != null), sum = (t.p || 0) + (t.c || 0) + (t.f || 0) + (t.fib || 0) + (t.salt || 0), off = full ? Math.abs(calsOf(t) - t.k) / Math.max(t.k, 20) : 0, n = ks.filter((k, i) => m >> i & 1).length;
    const s = 100 * Math.max(0, off - 0.03) + (sum > 101 ? 50 : 0) + (t.sat > t.f ? 50 : 0) + (t.sug > t.c ? 50 : 0) + (plainRows ? n : ks.length - n);
    if (s < top) { top = s; best = t; }
  }
  return best;
}
/* Small packs print the table as one running sentence, or a name over two lines. This follows the words in reading order. */
function readRunning(rows, k) {
  const t = rows.map(r => r.p).join(' '), key = new RegExp(KEYS.map(x => `(?<${x}>${LABEL[x].source})`).join('|'), 'g'), names = [...t.matchAll(key)].map(m => ({ i: m.index, e: m.index + m[0].length, k: NOTSAT.test(t.slice(Math.max(0, m.index - 6), m.index + m[0].length + 12)) ? 'x' : KEYS.find(x => m.groups[x] != null) }));
  const hd = [...t.matchAll(/100\s*(g|ml|9|q)\b/g)].map(m => m.index + m[0].length), from = hd.length && names.some(n => n.i > hd[0]) ? hd[0] : 0, out = { k }, alt = {}; let on = [], got = [];
  const put = () => { const w = on.filter(x => out[x] == null); on = []; if (w.length && got.length) { if (w.length === 1) set(w[0], got[0]); else if (w.length === got.length) w.forEach((x, i) => set(x, got[i])); } got = []; }, set = (x, n) => { out[x] = n.v; if (n.alt != null) alt[x] = n.alt; };
  for (const q of [...names, ...grammes(amounts(t)).filter(n => !names.some(o => n.i >= o.i && n.i < o.e))].filter(q => q.i >= from).sort((a, b) => a.i - b.i)) {
    if (q.k) { if (got.length) put(); if (!on.includes(q.k)) on.push(q.k); } else if (on.length) got.push(q);
  }
  put(); delete out.x; return nines(out, alt, false);
}
function readLabel(words, angle = 0) {
  let best = null, top = -Infinity, rows = null, flat = null;
  for (let i = 0; i <= 24; i++) {
    const d = (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.5, [v, rs] = readRows(words, angle + d), all = ['k', 'p', 'c', 'f'].every(x => v[x] != null);
    flat = flat || rs; const off = all ? Math.abs(4 * v.p + 4 * v.c + 9 * v.f + 2 * (v.fib || 0) - v.k) / Math.max(v.k, 20) : 0;
    const s = 10 * ['k', 'p', 'c', 'f'].filter(x => v[x] != null).length + ['sat', 'sug', 'fib', 'salt'].filter(x => v[x] != null).length + 0.5 * Object.keys(v.nu || {}).length - Math.min(8, off * 25) - (v.sat > v.f ? 4 : 0) - (v.sug > v.c ? 4 : 0) - Math.abs(d) * 0.1;
    if (s > top) { top = s; best = v; rows = rs; }
  }
  if (best.k != null) for (const q of [rows, flat]) { const v = readRunning(q, best.k), n = o => KEYS.filter(x => o[x] != null).length; if (labelCheck(v).ok && (!labelCheck(best).ok || n(v) > n(best) && ['p', 'c', 'f'].every(x => v[x] === best[x]))) best = { ...best, ...v }; }
  // "Contains negligible amounts of fat, protein and salt": those are zeros. And when what is listed already makes up all the calories, so is what isn't listed.
  const all = rows.map(r => r.p).join(' '), no = /trascurabil|negligible|insignific|unerheblich|geringfugig|geringe mengen|negligeable|despreciable|te verwaarlozen|znikom|zanedbatel|zanemariv|elhanyagolhat|neglijabil/.exec(all);
  if (no) { const t = all.slice(Math.max(0, no.index - 160), no.index + 200); for (const x of ['f', 'sat', 'sug', 'p', 'salt', 'c', 'fib']) if (best[x] == null && LABEL[x].test(t)) best[x] = 0; }
  const miss = ['p', 'c', 'f'].filter(x => best[x] == null);
  if (best.k > 20 && miss.length && miss.length < 3 && Math.abs(calsOf({ ...best, p: best.p || 0, c: best.c || 0, f: best.f || 0 }) - best.k) <= Math.max(3, best.k * 0.03)) { miss.forEach(x => best[x] = 0); best.zero = miss; }
  return comma(addPiece(best, rows));
}
/* A comma the reader missed (49 for 4,9) is put back when exactly one way of doing that matches the calories. */
function comma(v) {
  if (!v || ['k', 'p', 'c', 'f'].some(x => v[x] == null) || labelCheck(v).ok) return v;
  const fits = [];
  for (let m = 1; m < 8; m++) {
    const t = { ...v }, ks = ['p', 'c', 'f'].filter((x, i) => m >> i & 1);
    if (ks.some(x => v[x] < 10 || v[x] % 1)) continue;
    ks.forEach(x => t[x] = v[x] / 10); if (Math.abs(4 * t.p + 4 * t.c + 9 * t.f + 2 * (t.fib || 0) - t.k) <= Math.max(3, t.k * 0.04)) fits.push([t, ks]);
  }
  if (fits.length !== 1) return v;
  const [t] = fits[0]; for (const [a, b] of [['sug', 'c'], ['sat', 'f']]) if (t[a] > t[b]) t[a] /= 10;
  return { ...t, fixed: fits[0][1] };
}
function readRows(words, angle) {
  const a = -angle * Math.PI / 180, W = words.map(w => {
    const x = w.x + w.w / 2, y = w.y + w.h / 2;
    return { t: w.t, h: w.h, w: w.w, x: x * Math.cos(a) - y * Math.sin(a), y: x * Math.sin(a) + y * Math.cos(a) };
  }).sort((p, q) => p.y - q.y);
  const rows = [];
  for (const w of W) {
    const r = rows.find(r => Math.abs(r.y - w.y) < 0.55 * Math.min(r.h, w.h));
    if (r) { r.w.push(w); r.y = avg(r.w, q => q.y); } else rows.push({ y: w.y, h: w.h, w: [w] });
  }
  rows.sort((p, q) => p.y - q.y);
  for (const r of rows) {
    r.w.sort((p, q) => p.x - q.x); r.t = ''; r.at = [];
    for (const w of r.w) { for (let i = 0; i <= w.t.length; i++) r.at.push(w.x + (i / w.t.length - 0.5) * w.w); r.t += w.t + ' '; }
    r.p = plain(r.t).length === r.t.length ? plain(r.t) : r.t.toLowerCase();
  }
  let col = null, first = null;                                         // where the "per 100 g" column is
  for (const r of rows) { const m = /100\s*(g|ml|9|q)\b/.exec(r.p); if (m && !KEYS.some(k => { const q = LABEL[k].exec(r.p); return q && q.index < m.index; })) { col = r.at[m.index + 1]; first = r; break; } }
  const numbers = r => amounts(r.p).map(n => ({ ...n, x: r.at[n.i] }));
  const best = l => !l.length ? null : col == null ? l[0] : l.reduce((a, b) => Math.abs(b.x - col) < Math.abs(a.x - col) ? b : a);
  // The values stand in columns. Only the one under "per 100 g" counts, never the portion next to it.
  const X = rows.filter(r => r !== first).flatMap(r => numbers(r).filter(n => n.u === 'g' || n.sure || n.alt != null)).map(n => n.x).sort((a, b) => a - b), gap = 3 * (avg(W, w => w.h) || 1), cols = [];
  for (const x of X) { const c = cols[cols.length - 1]; if (c && x - c[c.length - 1] < gap) c.push(x); else cols.push([x]); }
  const mine = col == null || !cols.length ? null : cols.reduce((a, b) => Math.abs(avg(b, x => x) - col) < Math.abs(avg(a, x => x) - col) ? b : a);
  const under = l => mine ? l.filter(n => n.x > mine[0] - gap && n.x < mine[mine.length - 1] + gap) : l;
  const out = {};
  let en = null;
  for (const r of rows) { const l = numbers(r).filter(n => n.u === 'kcal'); if (l.length) { en = best(l); break; } }
  if (!en) for (const r of rows) {                        // "kcal 250" with the unit in front
    if (/kcal/.test(r.p)) { const l = numbers(r).filter(n => n.u !== 'kj' && n.x > r.at[r.p.indexOf('kcal')]); if (l.length) { en = best(l); const o = numbers(r).find(n => en.v / n.v > 3.9 && en.v / n.v < 4.5); if (o) en = o; break; } }
  }
  if (en) out.k = Math.round(en.v);
  else for (const r of rows) { const l = numbers(r).filter(n => n.u === 'kj'); if (l.length) { out.k = Math.round(best(l).v / 4.184); break; } }
  const top = first ? rows.indexOf(first) : 0, alt = {}, seen = [];                  // the pack's own name ("Zucchero 1 kg") stands above the table
  for (const r of [...rows.slice(top), ...rows.slice(0, top)]) for (const key in LABEL) if (LABEL[key].test(r.p) && !/mono|pol[iy]|omega|einfach|mehrfach/.test(r.p)) {
    const n = best(grammes(under(numbers(r))));
    if (n && out[key] == null) { out[key] = n.v; if (n.alt != null) alt[key] = n.alt; else if (!n.sure) seen.push(n.u); }
    break;
  }
  for (const r of rows) {                                 // "1 portion = 45 g", "Per serving (30 g)", "Per 30 g serving", or a second column "Per 30 g"
    const t = r.p.replace(/(\d)[,.](\d)/g, '$1.$2'), W = '(?:portion|porzion|portie|serving|racion|porcion)', m = [...t.matchAll(new RegExp(W + '[^\\d%]{0,14}(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\b', 'g')), ...t.matchAll(new RegExp('(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\s*' + W, 'g')), ...(/100\s*(g|ml|9|q)\b/.test(t) ? t.matchAll(/\b(?:per|pro|je|por)\s*(\d+(?:\.\d+)?)\s*(?:g|ml)\b/g) : [])].map(m => +m[1]).find(v => v >= 2 && v <= 750 && v !== 100);
    if (m) { out.por = m; break; }
  }
  const res = nines(out, alt, seen.length > 0 && !seen.some(u => u)), nu = readMore(rows, gap); if (Object.keys(nu).length) res.nu = nu;
  return [res, rows];
}
/* Name and brand from the front of a pack: big print wins, the upper of the two biggest is usually the brand. Always a guess to check.
   lines: [{t, x, y, w, h}] from the phone's text reader. */
function packName(lines, brands = []) {
  const ok = l => (l.t.match(/\p{L}/gu) || []).length >= 3 && !/^\W*\d+([.,]\d+)?\s*(g|kg|ml|cl|l|%|kcal)\b/i.test(l.t) && !/www\.|\.com|best before|per 100|recycl/i.test(l.t);
  const G = [];
  for (const l of lines.filter(ok).sort((a, b) => a.y - b.y)) {       // a name over two lines is one name
    const g = G.find(g => { const p = g.l[g.l.length - 1]; return Math.abs(p.h - l.h) < 0.25 * p.h && l.y - (p.y + p.h) < 0.6 * p.h && l.y - p.y > 0.5 * p.h && Math.min(p.x + p.w, l.x + l.w) > Math.max(p.x, l.x); });
    if (g && g.l.length < 3) g.l.push(l); else G.push({ l: [l], y: l.y, h: l.h });
  }
  const seen = new Set(), all = G.map(g => ({ y: g.y, h: g.h, t: g.l.map(l => l.t.trim()).join(' ').replace(/\s+/g, ' ').slice(0, 60) })).sort((a, b) => b.h - a.h)
    .filter(g => { const k = plain(g.t); return !seen.has(k) && seen.add(k); }).slice(0, 8);
  const calm = t => t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t, [a, b] = all;
  let brand = all.find(g => brands.some(x => x && plain(x) === plain(g.t)));
  if (!brand && b && b.h > 0.4 * a.h) brand = a.y < b.y ? a : b;
  const n = all.find(g => g !== brand);
  return { n: n ? calm(n.t) : '', brand: brand ? calm(brand.t) : '', words: all.map(g => calm(g.t)) };
}
/* Do the macros add up to the calories? Catches most misread digits. */
function labelCheck(f) {
  const miss = ['k', 'p', 'c', 'f'].filter(x => f[x] == null || isNaN(f[x]));
  if (miss.length) return { ok: false, miss };
  const est = 4 * f.p + 4 * f.c + 9 * f.f + 2 * (f.fib || 0);
  if (f.p + f.c + f.f + (f.fib || 0) + (f.salt || 0) > 101) return { ok: false, est, over: 'Together that is more than 100 g in 100 g.' };
  if (f.sug > f.c + 0.5 || f.sat > f.f + 0.5) return { ok: false, est, over: f.sug > f.c + 0.5 ? 'There can\'t be more sugar than carbs.' : 'There can\'t be more saturated fat than fat.' };
  return { ok: Math.abs(est - f.k) <= Math.max(10, f.k * 0.1), est: Math.round(est) };
}

/* ---------- training ---------- */
const MUSCLES = ['chest', 'back', 'front', 'side', 'rear', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
const MNAME = { front: 'front delts', side: 'side delts', rear: 'rear delts', core: 'abs' };
const mname = m => MNAME[m] || m, Mname = m => mname(m).replace(/^./, c => c.toUpperCase());
/* Weekly hard sets per muscle, counting only exercises that train it directly.
   mev: the least that still builds muscle. mav: the range where most people grow best.
   mrv: the most people recover from when the muscle is trained 1, 2, 3, 4 or 5+ days a week.
   mev and mrv are from the RP Strength help pages (Dec 2026); one day a week is capped by their 12 sets a session.
   mav is the weekly range commonly published for the same system. Front delts have none: pressing covers them. */
const LAND = {
  chest: { mev: 6, mav: [12, 20], mrv: [12, 20, 25, 30, 35] }, back: { mev: 10, mav: [14, 22], mrv: [12, 20, 25, 30, 35] },
  side: { mev: 8, mav: [16, 22], mrv: [12, 25, 30, 35, 40] }, rear: { mev: 6, mav: [12, 18], mrv: [12, 18, 25, 30, 35] },
  biceps: { mev: 8, mav: [14, 20], mrv: [12, 20, 25, 30, 35] }, triceps: { mev: 6, mav: [10, 14], mrv: [12, 16, 20, 25, 30] },
  quads: { mev: 8, mav: [12, 18], mrv: [12, 18, 22, 26, 30] }, hamstrings: { mev: 4, mav: [10, 16], mrv: [10, 12, 16, 18, 18] },
  glutes: { mev: 0, mav: [4, 12], mrv: [12, 12, 18, 25, 30] }, calves: { mev: 8, mav: [8, 16], mrv: [12, 16, 20, 25, 30] }, core: { mev: 0, mav: [10, 16], mrv: [12, 25, 25, 25, 25] }
};
const SESSION_MAX = 12;
/* His own ranges, muscle by muscle: { chest: { lo, hi, max } }. They replace the averages above. */
let LIMITS = {};
/* Where a muscle's week stands. New lifters grow on less, so their range starts and ends lower. */
function zone(x, level) {
  const l = LAND[x.m], own = LIMITS[x.m]; if (!l) return null;
  let mrv = l.mrv[x.days < 2 && x.direct > l.mrv[0] ? 0 : clamp(x.days, 2, 5) - 1], fresh = level === 'new', mev = own ? Math.min(l.mev, own.lo) : fresh ? Math.round(l.mev / 2) : l.mev, lo = own ? own.lo : Math.min(fresh ? Math.max(mev, 4) : l.mav[0], mrv), hi = own ? own.hi : Math.min(fresh ? l.mav[0] : l.mav[1], mrv);
  if (own) mrv = own.max;
  const d = x.direct, is = d > mrv ? 'over' : d > hi ? 'high' : d >= lo ? 'best' : Math.max(d, x.sets) >= mev && x.sets > 0 ? 'ok' : mev ? 'low' : 'none';
  return { mev, lo, hi, mrv, is, own: !!own, say: { over: 'too much', high: 'high', best: 'best range', ok: 'enough to grow', low: 'too little', none: 'optional' }[is] };
}
/* name | main muscles | helped muscles | reps low-high | kg step (0 = body weight) */
const EX = Object.fromEntries(`Barbell squat|quads|glutes hamstrings|6-10|2.5
Leg press|quads|glutes hamstrings|8-12|5
Goblet squat|quads|glutes core|8-12|2
Body-weight squat|quads|glutes|12-25|0
Split squat|quads|glutes hamstrings|8-12|2
Lunge|quads|glutes hamstrings|8-12|2
Leg extension|quads||10-15|2.5
Deadlift|hamstrings back|glutes quads|5-8|2.5
Romanian deadlift|hamstrings|glutes back|8-12|2.5
Dumbbell Romanian deadlift|hamstrings|glutes back|8-12|2
Hip thrust|glutes|hamstrings|8-12|2.5
Single-leg glute bridge|glutes hamstrings||10-20|0
Leg curl|hamstrings||10-15|2.5
Sliding leg curl|hamstrings|glutes|8-15|0
Calf raise|calves||10-15|2.5
Single-leg calf raise|calves||12-25|0
Bench press|chest|triceps front|6-10|2.5
Dumbbell bench press|chest|triceps front|8-12|2
Incline dumbbell press|chest|front triceps|8-12|2
Machine chest press|chest|triceps front|8-12|2.5
Push-up|chest|triceps front|8-20|0
Dip|chest triceps|front|6-15|0
Cable fly|chest||10-15|2.5
Seated cable row|back|biceps rear|8-12|2.5
Barbell row|back|biceps rear|6-10|2.5
One-arm dumbbell row|back|biceps rear|8-12|2
Inverted row|back|biceps rear|8-15|0
Lat pulldown|back|biceps|8-12|2.5
Pull-up|back|biceps|5-12|0
Dumbbell pullover|back|chest|10-15|2
Face pull|rear|back|12-15|2.5
Overhead press|front|side triceps|6-10|2.5
Dumbbell shoulder press|front|side triceps|8-12|2
Pike push-up|front|side triceps|6-15|0
Lateral raise|side||10-15|1
Dumbbell curl|biceps||8-12|1
Barbell curl|biceps||8-12|2.5
Cable pushdown|triceps||10-15|2.5
Overhead triceps extension|triceps||10-15|1
Close-grip push-up|triceps|chest|8-20|0
Hanging knee raise|core||8-15|0
Cable crunch|core||10-15|2.5
Dead bug|core||8-15|0
Front squat|quads|glutes core|6-10|2.5
Hack squat|quads|glutes|8-12|5
Bulgarian split squat|quads|glutes hamstrings|8-12|2
Step-up|quads|glutes hamstrings|8-12|2
Sumo deadlift|glutes hamstrings|quads back|5-8|2.5
Back extension|hamstrings|glutes back|10-15|2.5
Kettlebell swing|glutes hamstrings|back|10-20|4
Hip abduction|glutes||10-20|2.5
Seated calf raise|calves||10-15|2.5
Incline bench press|chest|front triceps|6-10|2.5
Pec deck|chest||10-15|2.5
T-bar row|back|biceps rear|8-12|2.5
Chest-supported row|back|biceps rear|8-12|2
Chin-up|back biceps||5-12|0
Shrug|back||10-15|2.5
Machine shoulder press|front|side triceps|8-12|2.5
Arnold press|front|side triceps|8-12|2
Rear delt fly|rear|back|12-15|1
Cable lateral raise|side||10-15|1
Hammer curl|biceps||8-12|1
Preacher curl|biceps||8-12|2.5
Cable curl|biceps||10-15|2.5
Skull crusher|triceps||8-12|2.5
Ab wheel|core||6-15|0`.split('\n').map(l => { const [n, m, h, r, s] = l.split('|'), [lo, hi] = r.split('-').map(Number); return [n, { n, m: m.split(' '), h: h ? h.split(' ') : [], lo, hi, step: +s }]; }));
const CARDIO = ['Walk', 'Run', 'Cycling', 'Swim', 'Rowing machine', 'Cross-trainer', 'Football', 'Padel', 'Other cardio'];
/* What each exercise needs. Not listed = no kit. */
const KIT = { bar: 'Barbell and plates', rack: 'Squat rack', bench: 'Bench', db: 'Dumbbells', pull: 'Pull-up bar', dip: 'Dip bars', cable: 'Cable machine', kb: 'Kettlebell', wheel: 'Ab wheel', legpress: 'Leg press or hack squat', legs: 'Leg curl and extension', machine: 'Other machines' };
const NEEDS = {};
for (const [k, l] of Object.entries({
  'bar rack': 'Barbell squat|Front squat', 'bar bench rack': 'Bench press|Incline bench press', bar: 'Deadlift|Sumo deadlift|Romanian deadlift|Overhead press|Barbell row|Barbell curl|Shrug|Inverted row', 'bar bench': 'Hip thrust|Skull crusher',
  db: 'Goblet squat|Dumbbell Romanian deadlift|One-arm dumbbell row|Dumbbell shoulder press|Arnold press|Lateral raise|Dumbbell curl|Hammer curl|Overhead triceps extension|Rear delt fly', 'db bench': 'Dumbbell bench press|Incline dumbbell press|Dumbbell pullover|Chest-supported row', bench: 'Bulgarian split squat|Step-up',
  pull: 'Pull-up|Chin-up|Hanging knee raise', dip: 'Dip', cable: 'Cable fly|Seated cable row|Lat pulldown|Face pull|Cable pushdown|Cable crunch|Cable curl|Cable lateral raise', kb: 'Kettlebell swing', wheel: 'Ab wheel', legpress: 'Leg press|Hack squat', legs: 'Leg extension|Leg curl', machine: 'Machine chest press|Machine shoulder press|Pec deck|T-bar row|Hip abduction|Seated calf raise|Back extension|Preacher curl'
})) l.split('|').forEach(n => NEEDS[n] = k.split(' '));
const canDo = (n, have) => !have || (NEEDS[n] || []).every(k => have.includes(k));
/* The closest exercise for the same muscle with the kit at hand. */
function swapFor(S, n, have, taken = []) {
  const x = EX[n] || S0, all = [...x.m, ...x.h];
  const score = c => { const y = EX[c]; return 3 * y.m.filter(m => x.m.includes(m)).length - y.m.filter(m => !all.includes(m)).length + y.h.filter(m => x.h.includes(m)).length - Math.abs(y.lo - x.lo) / 4 + (past(S, c).length ? 1 : 0) + (y.step ? 0.5 : 0); };
  return Object.keys(EX).filter(c => c !== n && !taken.includes(c) && EX[c].m[0] === x.m[0] && canDo(c, have)).sort((a, b) => score(b) - score(a))[0] || null;
}
/* A workout as it can be done where he is today. */
function atPlace(S, ex) {
  const have = S.place === 'home' ? S.home : null, taken = ex.filter(e => canDo(e.n, have)).map(e => e.n);
  return ex.map(e => { if (canDo(e.n, have)) return e; const n = swapFor(S, e.n, have, taken); if (!n) return { ...e, miss: true }; taken.push(n); return { n, sets: e.sets, rest: e.rest, from: e.n }; });
}
const MOVES = {
  gym:  { squat: 'Barbell squat', legs: 'Leg press', hinge: 'Romanian deadlift', ham: 'Leg curl', push: 'Bench press', push2: 'Incline dumbbell press', row: 'Seated cable row', row2: 'One-arm dumbbell row', pull: 'Lat pulldown', press: 'Dumbbell shoulder press', side: 'Lateral raise', bi: 'Dumbbell curl', tri: 'Cable pushdown', calf: 'Calf raise', core: 'Cable crunch' },
  home: { squat: 'Goblet squat', legs: 'Split squat', hinge: 'Dumbbell Romanian deadlift', ham: 'Sliding leg curl', push: 'Dumbbell bench press', push2: 'Push-up', row: 'One-arm dumbbell row', row2: 'One-arm dumbbell row', pull: 'Dumbbell pullover', press: 'Dumbbell shoulder press', side: 'Lateral raise', bi: 'Dumbbell curl', tri: 'Overhead triceps extension', calf: 'Single-leg calf raise', core: 'Dead bug' },
  body: { squat: 'Body-weight squat', legs: 'Split squat', hinge: 'Single-leg glute bridge', ham: 'Sliding leg curl', push: 'Push-up', push2: 'Close-grip push-up', row: 'Inverted row', row2: 'Inverted row', pull: 'Pull-up', press: 'Pike push-up', side: null, bi: null, tri: 'Close-grip push-up', calf: 'Single-leg calf raise', core: 'Dead bug' }
};
const SPLITS = {
  2: [['Full body A', 'squat4 push4 row4 hinge3 side3 bi3 calf3'], ['Full body B', 'legs4 push24 pull4 ham3 press3 tri2 core3']],
  3: [['Full body A', 'squat4 push4 row3 ham3 side2 core3'], ['Full body B', 'hinge4 press3 pull4 legs3 bi3 calf3'], ['Full body C', 'legs3 push24 row23 ham2 tri3 side2']],
  4: [['Upper A', 'push4 row4 press3 pull3 bi3 tri2'], ['Lower A', 'squat4 hinge3 legs2 calf4 core3'], ['Upper B', 'push24 pull4 side4 row23 tri3 bi2'], ['Lower B', 'legs4 ham4 hinge2 calf3 core3']],
  5: [['Upper', 'push3 row3 press3 pull3 side2'], ['Lower', 'squat4 hinge3 calf3 core3'], ['Push', 'push24 push3 side3 tri3'], ['Pull', 'pull4 row23 bi4 row2'], ['Legs', 'legs4 ham4 hinge2 calf3 core2']]
};
const PLANS = {};
/* The week's workouts for his days, kit and experience. Beginners do one set less of each. */
function routine(T) {
  if (T.custom) return T.custom;
  const key = [T.days, T.kit, T.level, JSON.stringify(LIMITS)].join(); if (PLANS[key]) return PLANS[key];
  const R = SPLITS[T.days].map(([n, s]) => ({
    n, ex: s.split(' ').map(x => { const m = /^(push2(?=\d)|row2(?=\d)|[a-z]+)(\d)$/.exec(x), e = MOVES[T.kit][m[1]]; return e && { n: e, sets: Math.max(2, +m[2] - (T.level === 'new' ? 1 : 0)) }; })
      .filter(Boolean).reduce((l, e) => { const o = l.find(q => q.n === e.n); if (o) o.sets = Math.min(5, o.sets + e.sets - 1); else l.push(e); return l; }, [])
  }));
  const home = { gym: null, home: ['db', 'bench'], body: [] }[T.kit];
  fillGaps({ workouts: [], train: T, home, place: home ? 'home' : 'gym' }, R, 70);
  return PLANS[key] = R;
}
const nextWorkout = S => { const R = routine(S.train), at = S.workouts.findIndex(w => w.id && w.id === S.train.after), done = S.workouts.slice(at + 1).filter(w => w.plan != null);      // a new plan starts at its first workout
  return done.length ? (done[done.length - 1].plan + 1) % R.length : 0; };
const past = (S, name) => S.workouts.filter(w => w.ex.some(e => e.n === name && e.sets && e.sets.length)).sort((a, b) => a.d < b.d ? -1 : 1).map(w => ({ d: w.d, ...w.ex.find(e => e.n === name) }));
const oneRep = s => s.kg * (1 + Math.min(s.r, 12) / 30);          // Epley, not trusted above 12 reps
const strength = (e, name) => (EX[name] || S0).step === 0 && !e.sets.some(s => s.kg) ? Math.max(...e.sets.map(s => s.r)) : Math.max(...e.sets.map(oneRep));
const S0 = { m: [], h: [], lo: 8, hi: 12, step: 2.5 };

const BARBELL = /^(Barbell|Front squat|Deadlift|Sumo|Romanian|Hip thrust|Bench press|Incline bench|Overhead press)/;
const KG_PLATES = [25, 20, 15, 10, 5, 2.5, 1.25];
/* Plates for each side of a 20 kg bar, or null if it can't be loaded exactly. */
function plates(kg) {
  let left = (kg - 20) / 2; if (left < 0) return null;
  const out = []; for (const p of KG_PLATES) while (left >= p - 1e-9) { out.push(p); left -= p; }
  return left > 0.01 ? null : out;
}
/* Two lighter sets before a heavy one. Not counted as work. */
const warmup = (name, kg) => (EX[name] || S0).step && kg >= 30 ? [[0.5, 8], [0.75, 4]].map(([f, r]) => ({ kg: BARBELL.test(name) ? Math.max(20, Math.round(kg * f / 2.5) * 2.5) : Math.round(kg * f / 2) * 2, r })) : [];
/* Longer rest for heavy exercises that use a lot of muscle. */
const restFor = (name, lo) => { const x = EX[name] || S0, big = x.m.length + x.h.length > 1; return big ? (lo || x.lo) <= 8 ? 150 : 120 : 75; };
const planVolume = R => volume({ workouts: R.map((w, i) => ({ d: dayStr(20000 + i), ex: w.ex.map(e => ({ n: e.n, sets: Array(e.sets) })) })) }, dayStr(20000), dayStr(20000 + R.length));
const minutes = w => Math.round(sum(w.ex, e => e.sets * (45 + (e.rest || restFor(e.n, e.lo))) + 60) / 300) * 5;
const listOf = l => l.join(', ').replace(/, ([^,]*)$/, ' and $1');
/* What the coach thinks of a week he built himself. */
function planAdvice(R, level) {
  const v = planVolume(R).map(x => ({ ...x, z: zone(x, level) })).filter(x => x.z), out = [], say = (l, f) => { if (l.length) out.push(f(listOf(l.map(x => mname(x.m))), l)); };
  say(v.filter(x => x.z.is === 'over'), (n, l) => `Too much for ${n}: ${l.map(x => `${x.direct} sets, and ${x.z.own ? 'your limit is' : 'most people recover from at most'} ${x.z.mrv}`).join('; ')}. Take some off${l.some(x => x.days < 2) ? ' or spread them over two days' : ''}.`);
  say(v.filter(x => x.most > SESSION_MAX && x.z.is !== 'over'), n => `Over ${SESSION_MAX} sets for ${n} in one workout. The last ones do little, so move some to another day.`);
  say(v.filter(x => x.z.is === 'low' && !x.direct), n => `Nothing aimed at ${n} yet.`);
  say(v.filter(x => x.z.is === 'low' && x.direct), (n, l) => `Too little for ${n} to grow: ${l.map(x => `${x.sets} of at least ${x.z.mev}`).join(', ')}.`);
  if (R.length > 1) say(v.filter(x => x.z.mev && x.direct >= x.z.mev && x.days === 1 && x.sets - x.direct < 2), n => `You train ${n} on one day only. Splitting it over two is the usual advice.`);
  const long = R.filter(w => minutes(w) > 90); if (long.length) out.push(`${listOf(long.map(w => w.n))} would take over 90 minutes.`);
  return out;
}
/* Adds exercises until every muscle gets at least enough to grow. Returns the names it added. */
function fillGaps(S, R, cap = 999) {
  const have = S.home && S.place === 'home' ? S.home : null, added = [], skip = [];
  for (let i = 0; i < 40; i++) {
    const v = planVolume(R), gap = v.map(x => ({ ...x, z: zone(x, S.train.level) })).filter(x => x.z && x.z.is === 'low' && !skip.includes(x.m)).sort((a, b) => a.sets / a.z.mev - b.sets / b.z.mev)[0]; if (!gap) break;
    const need = Math.ceil(gap.z.mev - gap.sets), inW = w => sum(w.ex, e => (EX[e.n] || S0).m.includes(gap.m) ? e.sets : 0);
    const w = R.filter(w => minutes(w) < cap).sort((a, b) => (inW(a) ? 1 : 0) - (inW(b) ? 1 : 0) || minutes(a) - minutes(b))[0]; if (!w) break; const used = w.ex.map(e => e.n), more = w.ex.find(e => (EX[e.n] || S0).m[0] === gap.m);
    const c = Object.keys(EX).filter(n => EX[n].m[0] === gap.m && !used.includes(n) && canDo(n, have)).sort((a, b) => (past(S, b).length ? 1 : 0) - (past(S, a).length ? 1 : 0) || EX[a].m.length - EX[b].m.length)[0];
    if (more && more.sets < 5) { const n = Math.min(5 - more.sets, need); more.sets += n; if (!added.includes(more.n)) added.push(more.n); }
    else if (c) { w.ex.push({ n: c, sets: clamp(need, 2, 4), lo: EX[c].lo, hi: EX[c].hi }); added.push(c); } else skip.push(gap.m);
  }
  return added;
}

/* What to lift next: add reps until every set is at the top of the range, then add weight. */
function nextLift(S, name, today, range) {
  const x = { ...(EX[name] || S0), ...(range && range.lo ? { lo: range.lo, hi: range.hi } : {}) }, h = past(S, name), l = h[h.length - 1];
  const say = (kg, r, why) => ({ kg, r, why });
  const told = !l && x.step && ((S.profile || {}).aim || {}).now || {};      // what he said he lifts now
  if (told[name]) { const m = told[name], k = Math.floor(oneMax(m) / (1 + (x.lo + 3) / 30) / x.step) * x.step; if (k > 0) return say(k, x.lo, `From the ${m.kg} kg x ${m.r} you told me, with a few reps to spare.`); }
  if (!l) return say(x.step ? null : 0, x.lo, x.step ? `First time: pick a weight you could lift about ${x.hi + 2} times.` : `First time: stop about 2 short of your limit.`);
  const kg = Math.max(...l.sets.map(s => s.kg)), top = l.sets.filter(s => s.kg === kg), low = Math.min(...top.map(s => s.r)), step = x.step || 2.5;
  const round = v => Math.max(0, Math.round(v / step) * step);
  if (dayNo(today) - dayNo(l.d) > 21) return say(x.step ? round(kg * 0.9) : kg, x.lo, 'You had a break of over 3 weeks, so start about 10% lighter.');
  if (low >= x.hi) {
    if (!x.step && !kg) return say(0, x.hi, `You reached ${x.hi} on every set. Slow each rep down, or add some weight.`);
    return say(round(kg + step * (l.feel === 'easy' ? 2 : 1)), x.lo, l.feel === 'easy' ? `Every set hit ${x.hi} and felt easy, so go up two steps.` : `Every set hit ${x.hi}, so add ${step} kg.`);
  }
  if (low < x.lo && kg) {
    const b = h[h.length - 2], bk = b && Math.max(...b.sets.map(s => s.kg));
    if (b && bk === kg && Math.min(...b.sets.filter(s => s.kg === kg).map(s => s.r)) < x.lo) return say(round(kg * 0.9), x.lo + 1, `Under ${x.lo} reps twice in a row. Drop about 10% and build back up.`);
    return say(kg, x.lo, `Same weight, aim for ${x.lo} on every set.`);
  }
  return say(kg, Math.min(x.hi, low + 1), 'Same weight, one more rep than last time.');
}
/* The few numbers the home screen widgets need. */
/* The weight he most likely has on a day: his last seven weigh-ins, carried on at the speed of the last six weeks.
   In simulated weigh-ins this was closer than the last number, and than the trend line, which runs behind while he loses weight. */
function expectKg(S, d) {
  const l = weighIns(S).filter(w => w.d < d), z = l[l.length - 1]; if (!z) return r1(S.profile.startKg);
  const r = l.slice(-7).filter(w => z.x - w.x <= 14), far = l.filter(w => z.x - w.x <= 42), s = far.length >= 6 && slope(far.map(w => ({ ...w, t: w.kg })));
  return r1(avg(r, w => w.kg) + (s ? clamp(s.b, -0.12, 0.12) * Math.min(14, dayNo(d) - avg(r, w => w.x)) : 0));
}
function widgetData(S, t) {
  if (!S.profile || !S.plans.length) return {};
  const p = planFor(S, t), e = totals(dayLog(S, t)), R = S.train ? routine(S.train) : [], w = R.length && R[nextWorkout(S)], l = S.workouts[S.workouts.length - 1];
  const wd = Object.keys(S.weights).filter(d => d <= t).sort().pop() || '';
  return { d: t, wd, wk: wd && S.weights[wd].toFixed(1), k: p.k, p: p.p, c: p.c, f: p.f, ek: Math.round(e.k), ep: Math.round(e.p), ec: Math.round(e.c), ef: Math.round(e.f), w: w && w.ex.length ? { n: w.n, ex: w.ex.length, sets: sum(w.ex, x => x.sets) } : null, live: S.draft ? S.draft.name : '', last: l ? l.d : '', green: S.accent === 'green' };
}
/* Hard sets per muscle. sets: a muscle that only helps counts as half. direct: only exercises aimed at it, which is how the weekly limits count. */
function volume(S, from, to) {
  const zero = () => Object.fromEntries(MUSCLES.map(m => [m, 0])), v = zero(), direct = zero(), day = Object.fromEntries(MUSCLES.map(m => [m, {}]));
  for (const w of S.workouts) if (w.d >= from && w.d <= to) for (const e of w.ex) {
    const x = EX[e.n] || e.own && { m: e.own, h: [] }; if (!x || !e.sets) continue;
    x.m.forEach(m => { v[m] += e.sets.length; direct[m] += e.sets.length; day[m][w.d] = (day[m][w.d] || 0) + e.sets.length; }); x.h.forEach(m => v[m] += e.sets.length / 2);
  }
  return MUSCLES.map(m => ({ m, sets: v[m], direct: direct[m], days: Object.keys(day[m]).length, most: Math.max(0, ...Object.values(day[m])) }));
}

/* ---------- the coach ----------
   Each tip: what he sees, why, and where it comes from. Nothing is said without the data for it. */
const SRC = {
  morton: ['Morton 2018, 49 studies', 'https://pubmed.ncbi.nlm.nih.gov/28698222/'],
  deficit: ['Refalo 2025, 29 studies', 'https://openrepository.aut.ac.nz/handle/10292/18694'],
  efsa: ['European Food Safety Authority', 'https://www.efsa.europa.eu/en/topics/topic/dietary-reference-values'],
  who: ['World Health Organization', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
  acsm: ['American College of Sports Medicine, 2026', 'https://acsm.org/resistance-training-guidelines-update-2026/'],
  sets: ['Pelland 2024, 67 studies', 'https://sportrxiv.org/index.php/server/preprint/view/460'],
  rp: ['RP Strength volume guides', 'https://help.rpstrength.com/hc/en-us/articles/32433153518359-Chest'],
  surplus: ['Helms 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10620361/']
};
/* The AI's answer, made safe: known foods use the app's own numbers, everything else has to add up. */
function plateItems(l) {
  const n = (v, hi) => clamp(+v || 0, 0, hi);
  return (Array.isArray(l) ? l : []).slice(0, 20).map(i => {
    const name = String(i.name || '').trim().slice(0, 60), g = Math.round(n(i.grams, 2000)), f = FOODS.find(x => x.n === i.match);
    if (!name || !g) return null;
    let x = f && { k: f.k, p: f.p, c: f.c, f: f.f, fib: f.fib };
    if (!x) {
      let p = n(i.protein, 100), c = n(i.carbs, 100), t = n(i.fat, 100); const all = p + c + t; if (all > 100) [p, c, t] = [p, c, t].map(v => v / all * 100);
      const est = p * 4 + c * 4 + t * 9, k = n(i.kcal, 900);      // more than the macros explain can be alcohol or fibre, less can't be right
      x = { k: Math.round(k < est * 0.85 ? est : k), p: r1(p), c: r1(c), f: r1(t), fib: null };
    }
    return { n: f ? f.n : name, ...(f ? { fid: f.id } : {}), g, x, ...(i.seen === false ? { hid: true } : {}) };
  }).filter(Boolean);
}
function fullDays(S, from, to) {
  const m = {};
  for (const l of S.log) if (l.d >= from && l.d <= to) (m[l.d] = m[l.d] || []).push(l);
  const low = S.plans.length ? S.plans[S.plans.length - 1].burn * 0.35 : 800;
  return Object.keys(m).filter(d => !(S.days[d] || {}).partial && sum(m[d], x => x.k) >= low).map(d => ({ d, l: m[d], ...totals(m[d]) }));
}
/* Foods that fill what's left of the protein without going over the calories; his own usual foods first. */
function whatFits(S, today) {
  const t = planFor(S, today), e = totals(dayLog(S, today)), p = t.p - e.p, k = t.k - e.k;
  if (p < 12 || k < 80) return [];
  const own = Object.keys(S.used).map(id => findFood(S, id)).filter(Boolean), std = ['u01256', 'u15119', 'u05064', 'u01123', 'u01015'].map(id => findFood(S, id)).filter(Boolean);
  const seen = new Set(), out = [];
  for (const f of [...own.sort((a, b) => S.used[b.id].c - S.used[a.id].c), ...std]) {
    if (seen.has(f.id) || f.p < 8 || f.p * 4 / f.k < 0.3) continue; seen.add(f.id);
    let g = Math.min(p / f.p * 100, k / f.k * 100, 250); if (f.pc) g = Math.max(1, Math.min(4, Math.floor(g / f.pc[0]))) * f.pc[0]; else g = Math.floor(g / 10) * 10;
    const q = portion(f, g); if (q.p >= 10 && q.k <= k + 20) out.push({ food: f, g, k: q.k, p: q.p });
    if (out.length === 3) break;
  }
  return out;
}
const findFood = (S, id) => S.foods.find(f => f.id === id && !f.gone) || FOODS.find(f => f.id === id);

const listAnd = l => l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l[l.length - 1] : l.join('');
function coach(S, today) {
  const tips = [], add = (p, t, b, src) => tips.push({ p, t, b, src }), plan = planFor(S, today), y = addDays(today, -1);
  const b = burn(S, today), wk = fullDays(S, addDays(today, -7), y), goal = plan.goal;
  const pct = b.perWeek != null ? b.perWeek / b.kg * 100 : null;

  if (b.own == null) {
    const n = [], h = b.have;
    if (h.food < NEED.food) n.push(`${NEED.food - h.food} more full food ${NEED.food - h.food === 1 ? 'day' : 'days'}`);
    if (h.weigh < NEED.weigh) n.push(`${NEED.weigh - h.weigh} more weigh-${NEED.weigh - h.weigh === 1 ? 'in' : 'ins'}`);
    if (!n.length) n.push(`weigh-ins at least ${NEED.span} days apart`);
    add(50, 'Still getting to know you', `I need ${n.join(' and ')} before I can work out what your body really burns. Until then your target comes from a standard formula, which can easily be a few hundred calories off.`);
  } else if (goal === 'lose' && pct < -1.05) add(95, 'You are losing weight too fast', `About ${Math.abs(r1(b.perWeek))} kg a week, which is ${Math.abs(r1(pct))}% of your weight. Above about 1% a week you risk losing muscle too. Eat up to your full target; the plan also moves up by itself.`);
  else if (goal === 'build' && pct > 0.55) add(80, 'You are gaining faster than muscle can grow', `About ${r1(b.perWeek)} kg a week. Faster gain mostly adds fat, so the plan will ease your calories down.`, 'surplus');

  const est = wk.flatMap(d => d.l).filter(l => l.est || l.parts), share = sum(est, l => l.k) / (sum(wk, d => d.k) || 1);
  if (wk.length >= 4 && share > 0.4) add(55, 'A lot of this week is guessed', `About ${Math.round(share * 100)}% of your calories. Guesses are often too low on big plates, so weigh your biggest or fattiest foods when you can. It makes everything I tell you more accurate.`);
  if (wk.length >= 4) {
    const p = avg(wk, d => d.p), k = avg(wk, d => d.k);
    if (p < plan.p * 0.85) add(goal === 'lose' ? 85 : 75, 'Protein is running low', `You averaged ${Math.round(p)} g a day this week and the target is ${plan.p} g. ${goal === 'lose' ? 'While losing weight, protein is what protects your muscle.' : 'Your muscles need it to grow back stronger.'} Adding about ${r5(plan.p - p)} g a day fixes it.`, goal === 'lose' ? 'deficit' : 'morton');
    if (k < plan.k * 0.75) add(82, 'You are eating well under your target', `About ${r10(plan.k - k)} kcal a day under. If you forgot to log some meals, mark those days as incomplete so they don't confuse the plan. If not, eat more: a bigger gap costs muscle and energy to train.`);
    const all = wk.flatMap(d => d.l), known = sum(all.filter(x => x.fib != null), x => x.k) / Math.max(1, sum(all, x => x.k));
    const fib = sum(all, x => x.fib || 0) / wk.length;
    const lack = nuShort(nuWeek(S, today)).filter(d => d.is === 'low' && !['fib', 'vd'].includes(d.k)).slice(0, 3);
    if (lack.length) { const d = lack[0], i = nuIdeas(S, d.k, d.need); add(44, `Low in ${listAnd(lack.map(d => nuLow(d.n)))}`, `Your food gave you about ${nuFmt(d.v)} ${d.u} of ${nuLow(d.n)} a day and ${nuFmt(d.need)} is advised.${i.length ? ` Good sources: ${listAnd(i.map(x => x.food.n.split(',')[0].toLowerCase()))}.` : ''} The Macros page has the rest.`, 'efsa'); }
    if (known > 0.8 && fib < 22) add(45, 'More fibre would help', `You get about ${Math.round(fib)} g a day and 25 g is the minimum advised. Beans, oats, wholemeal bread, fruit and vegetables add it fastest, and they keep you full.`, 'who');
    const m4 = fullDays(S, addDays(today, -28), y), we = m4.filter(d => [0, 6].includes((dayNo(d.d) + 4) % 7)), wd = m4.filter(d => !we.includes(d));
    if (we.length >= 4 && wd.length >= 8 && avg(we, d => d.k) - avg(wd, d => d.k) > 400) add(goal === 'build' ? 20 : 60, 'Weekends undo part of the week', `You eat about ${r10(avg(we, d => d.k) - avg(wd, d => d.k))} kcal more on a Saturday or Sunday than on a weekday. That is fine if you plan for it; otherwise it slows you down.`);
  }

  if (S.train && S.workouts.length) {
    const last = S.workouts.reduce((a, w) => w.d > a ? w.d : a, ''), gap = dayNo(today) - dayNo(last), first = S.workouts.reduce((a, w) => w.d < a ? w.d : a, today);
    if (gap >= 7) add(70, `${gap} days since your last workout`, `One shorter session beats waiting for the perfect one. Two or three sets of the big exercises is enough to get going again.`, 'acsm');
    else if (dayNo(today) - dayNo(first) >= 14) {
      const v = volume(S, addDays(today, -14), y).map(x => ({ ...x, sets: x.sets / 2, direct: x.direct / 2, days: Math.round(x.days / 2) })).map(x => ({ ...x, z: zone(x, S.train.level) })).filter(x => x.z);
      const over = v.filter(x => x.z.is === 'over'), low = v.filter(x => x.z.is === 'low').sort((a, b) => a.sets / a.z.mev - b.sets / b.z.mev).slice(0, 3);
      if (over.length) add(72, `Too many sets for ${listOf(over.map(x => mname(x.m)))}`, `${over.map(x => `${r1(x.direct)} a week for ${mname(x.m)}, and ${x.z.own ? 'your limit is' : 'most people recover from about'} ${x.z.mrv}`).join('; ')}. Doing less will probably work better${goal === 'lose' ? ', even more so while eating less' : ''}.`, 'rp');
      if (low.length) add(55, `${listOf(low.map(x => mname(x.m))).replace(/^./, c => c.toUpperCase())} need more work`, `Over the last two weeks you did ${low.map(x => `${r1(x.sets)} of at least ${x.z.mev} sets a week for ${mname(x.m)}`).join(', ')}. In My plan, "Fill the gaps" can add them for you.`, 'rp');
    }
    const names = [...new Set(S.workouts.filter(w => w.d >= addDays(today, -28)).flatMap(w => w.ex.filter(e => e.sets && e.sets.length).map(e => e.n)))];
    let up = null, stuck = null, down = 0;
    for (const n of names) {
      const h = past(S, n).map(e => ({ d: e.d, v: strength(e, n) })); if (h.length < 3) continue;
      const z = h[h.length - 1], before = Math.max(...h.slice(0, -1).map(q => q.v));
      if (z.v > before * 1.001 && z.d >= addDays(today, -7) && (!up || z.v / before > up.r)) up = { n, r: z.v / before };
      if (h.length >= 5 && Math.max(...h.slice(-4).map(q => q.v)) <= Math.max(...h.slice(0, -4).map(q => q.v)) * 1.001) stuck = stuck || n;
      if (h.length >= 4 && (h[h.length - 1].v + h[h.length - 2].v) / 2 < Math.max(...h.slice(0, -2).map(q => q.v)) * 0.95) down++;
    }
    if (down >= 3) add(88, 'Your strength is dropping', `${down} exercises are down by 5% or more. ${goal === 'lose' ? 'Holding your strength is the best sign that you keep your muscle, so choose a slower pace in your plan' : 'Take one lighter week'} and check your sleep.`);
    else if (stuck) add(58, `${stuck} has stopped moving`, `No progress in your last 4 sessions. ${goal === 'lose' ? 'Holding steady while losing weight is still a win. ' : ''}Try one more set of it each week, or do it first while you are fresh.`, 'sets');
    if (up) add(40, `New best on ${up.n.toLowerCase()}`, `Up ${r1((up.r - 1) * 100)}% on your previous best. Keep doing what you are doing.`);
  }
  return tips.sort((a, b) => b.p - a.p);
}

/* ---------- saved meals ---------- */
const nf = (x, d = 0) => Number(x).toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const sized = (f, one) => one && f.pc ? { ...f, pc: [one, ...f.pc.slice(1)] } : f;      // estimates are logged with what one of his really weighs
const amount = (f, g) => f.pc && Math.abs(g / f.pc[0] - Math.round(g / f.pc[0] * 2) / 2) < 0.02 ? `${nf(g / f.pc[0], 1)} ${g / f.pc[0] > 1 ? f.pc[2] || f.pc[1] + 's' : f.pc[1]} (${nf(g)} g)` : nf(g) + ' g';
/* A saved meal as entries to log. Foods still in the list use today's numbers, so a corrected label counts here too. */
const mealItems = (S, m) => m.items.map(i => { const f = i.fid && findFood(S, i.fid); return f ? { n: f.n, fid: f.id, g: i.g, ...(i.one ? { one: i.one } : {}), amt: amount(sized(f, i.one), i.g), ...portion(f, i.g) } : { ...i }; });
const mealItem = l => { const { id, d, meal, ...x } = l; return x; };
const sameMeal = (a, b) => a.length === b.length && a.every(x => b.some(y => (x.fid || x.n) === (y.fid || y.n) && Math.abs(x.g - y.g) < 1));
function findMeals(S, q) { const w = plain(q || '').trim(); return S.meals.filter(m => !w || plain(m.n + ' ' + m.items.map(i => i.n).join(' ')).includes(w)).sort((a, b) => (b.t || 0) - (a.t || 0)); }

/* ---------- body measurements, in cm ---------- */
const SPOTS = [['waist', 'Waist', 'At the belly button, relaxed, after breathing out'], ['chest', 'Chest', 'Around the nipples, arms down'], ['shoulders', 'Shoulders', 'Around the widest part, arms down'], ['arm', 'Upper arm', 'Flexed, at the thickest part'], ['forearm', 'Forearm', 'At the thickest part'], ['neck', 'Neck', 'Just under the Adam\'s apple'], ['hips', 'Hips', 'Around the widest part'], ['thigh', 'Thigh', 'Halfway up, standing relaxed'], ['calf', 'Calf', 'At the thickest part']];
const sizesOf = (S, k) => Object.keys(S.sizes).filter(d => S.sizes[d][k] != null).sort().map(d => ({ d, x: dayNo(d), v: S.sizes[d][k] }));
/* The tape and the scales together say more than either alone. Needs four weeks between the two measurements. */
function sizeNote(S) {
  const w = sizesOf(S, 'waist'), b = w[w.length - 1], a = [...w].reverse().find(x => b && b.x - x.x >= 28); if (!a) return '';
  const T = trend(S), at = x => T.filter(t => Math.abs(t.x - x) <= 10).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0], p = at(a.x), q = at(b.x), dw = r1(b.v - a.v); if (!p || !q) return '';
  const dk = q.t - p.t, wks = Math.round((b.x - a.x) / 7), up = ['arm', 'chest', 'thigh', 'shoulders'].some(k => { const l = sizesOf(S, k), z = l.find(x => x.d === b.d), y = l.find(x => x.d === a.d); return z && y && z.v - y.v >= 0.5; });
  if (dw <= -1.5 && Math.abs(dk) < 1) return `Your waist is down ${-dw} cm in ${wks} weeks at about the same weight. That usually means less fat and more muscle, even though the scales don't show it.`;
  if (dw <= -1.5 && dk < 0) return `Your waist is down ${-dw} cm in ${wks} weeks${up ? ' while your arms, chest or legs grew' : ''}, so the weight you're losing is mostly coming from the right place.`;
  if (dk >= 1 && Math.abs(dw) < 1) return `You gained ${r1(dk)} kg in ${wks} weeks and your waist stayed about the same. That is how good muscle gain looks.`;
  if (dk >= 1 && dw / dk > 1.2) return `Your waist grew ${dw} cm with ${r1(dk)} kg gained in ${wks} weeks, so a good part of it is fat. A smaller surplus builds muscle nearly as fast.`;
  return '';
}

/* ---------- strength over time ---------- */
/* The estimated max of a session is its best set. Sets of up to 10 reps are used when there are any, because the formula gets loose above that. */
function bestSet(sets) { const l = sets.filter(s => s.kg && s.r), low = l.filter(s => s.r <= 10); return (low.length ? low : l).reduce((a, b) => !a || oneMax(b) > oneMax(a) ? b : a, null); }
const oneMax = s => s.r === 1 ? s.kg : oneRep(s);      // one rep is the max itself, no formula needed
/* Every session's estimate, a slower line through them, and the moments a new best was set. */
function liftHistory(S, name) {
  let t = null, last = 0, best = 0;
  return past(S, name).map(e => ({ d: e.d, x: dayNo(e.d), s: bestSet(e.sets) })).filter(p => p.s).map(p => {
    const v = oneMax(p.s); t = t == null ? v : t + (1 - Math.exp(-Math.max(2, p.x - last) / 14)) * (v - t); last = p.x;
    const pb = v > best + 0.05; if (pb) best = v; return { ...p, v, t, pb };
  });
}
function liftStats(S, name, today) {
  const l = liftHistory(S, name); if (!l.length) return null;
  const z = l[l.length - 1], near = l.filter(p => p.x > z.x - 28), now = Math.max(...near.map(p => p.v)), best = l.reduce((a, b) => b.v > a.v ? b : a), top = l.reduce((a, b) => b.s.kg > a.s.kg || b.s.kg === a.s.kg && b.s.r > a.s.r ? b : a);
  const from = [...l].reverse().find(p => p.x <= dayNo(today) - 90) || l[0];
  return { l, now, best, top, from, up: z.x - from.x >= 14 ? Math.round((z.t / from.t - 1) * 1000) / 10 : null, old: dayNo(today) - z.x > 28 };
}
/* The lifts with weight on them, the big ones (several muscles) first, then the most trained. */
const liftNames = S => { const n = {}; for (const w of S.workouts) for (const e of w.ex) if (e.sets && e.sets.some(s => s.kg && s.r)) n[e.n] = (n[e.n] || 0) + 1; return Object.keys(n).sort((a, b) => ((EX[b] || S0).h.length > 0) - ((EX[a] || S0).h.length > 0) || n[b] - n[a]); };
const repMax = (max, r) => r === 1 ? max : max / (1 + r / 30);
