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
const portion = (f, g) => ({ k: Math.round(f.k * g / 100), p: r1(f.p * g / 100), c: r1(f.c * g / 100), f: r1(f.f * g / 100), fib: f.fib == null ? null : r1(f.fib * g / 100) });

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
function searchFoods(S, q) {
  const { words, g, n } = parseQuery(q), all = [...S.foods.filter(f => !f.gone), ...FOODS.filter(f => !S.foods.some(o => o.from === f.id))];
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
   words: [{t, x, y, w, h}] from the phone's text reader, angle in degrees. */
const LABEL = {
  sat: /satur|satt|ges.ttigt|gesatt|verzadigd/, fib: /fibre|fiber|fibra|fibres|ballast|vezel/, sug: /sugar|zuccher|zucker|sucre|azucar|suiker/,
  p: /protein|proteic|eiwei|eiwit/, c: /carbo|carboid|kohlenhydr|glucid|hidrato|koolhydr/, salt: /\b(salt|sale|salz|sel|sal|zout)\b/,
  f: /\b(fats?|grassi|fett|grasas|vet|lipid\w*|lipidos)\b|matieres grasses/
};
function readLabel(words, angle = 0) {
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
  let col = null;                                         // where the "per 100 g" column is
  for (const r of rows) { const m = /100\s*(g|ml)\b/.exec(r.p); if (m) { col = r.at[m.index + 1]; break; } }
  const numbers = r => [...r.p.replace(/(\d)\s*[,.]\s*(\d)/g, (m, a, b) => (a + '.' + b).padEnd(m.length)).replace(/\bo(?=[.,]\d|\s*g\b)/g, '0').matchAll(/(\d+(?:\.\d+)?)\s*(kcal|kj|%|mg|g\b)?/g)]
    .map(m => ({ v: +m[1] / (m[2] === 'mg' ? 1000 : 1), u: m[2], x: r.at[m.index] })).filter(n => n.u !== '%');
  const best = l => !l.length ? null : col == null ? l[0] : l.reduce((a, b) => Math.abs(b.x - col) < Math.abs(a.x - col) ? b : a);
  const out = {};
  let en = null;
  for (const r of rows) { const l = numbers(r).filter(n => n.u === 'kcal'); if (l.length) { en = best(l); break; } }
  if (!en) for (const r of rows) {                        // "kcal 250" with the unit in front
    if (/kcal/.test(r.p)) { const l = numbers(r).filter(n => n.u !== 'kj' && n.x > r.at[r.p.indexOf('kcal')]); if (l.length) { en = best(l); break; } }
  }
  if (en) out.k = Math.round(en.v);
  else for (const r of rows) { const l = numbers(r).filter(n => n.u === 'kj'); if (l.length) { out.k = Math.round(best(l).v / 4.184); break; } }
  for (const r of rows) for (const key in LABEL) if (LABEL[key].test(r.p)) {
    const n = best(numbers(r).filter(n => n.u !== 'kcal' && n.u !== 'kj' && n.v <= 100));
    if (n && out[key] == null) out[key] = n.v;
    break;
  }
  return out;
}
/* Do the macros add up to the calories? Catches most misread digits. */
function labelCheck(f) {
  const miss = ['k', 'p', 'c', 'f'].filter(x => f[x] == null || isNaN(f[x]));
  if (miss.length) return { ok: false, miss };
  const est = 4 * f.p + 4 * f.c + 9 * f.f + 2 * (f.fib || 0);
  if (f.p + f.c + f.f > 101) return { ok: false, est, over: true };
  return { ok: Math.abs(est - f.k) <= Math.max(25, f.k * 0.15), est: Math.round(est) };
}

/* ---------- training ---------- */
const MUSCLES = ['chest', 'back', 'shoulders', 'biceps', 'triceps', 'quads', 'hamstrings', 'glutes', 'calves', 'core'];
/* name | main muscles | helped muscles | reps low-high | kg step (0 = body weight) */
const EX = Object.fromEntries(`Barbell squat|quads glutes|hamstrings|6-10|2.5
Leg press|quads glutes|hamstrings|8-12|5
Goblet squat|quads glutes|core|8-12|2
Body-weight squat|quads glutes||12-25|0
Split squat|quads glutes|hamstrings|8-12|2
Lunge|quads glutes|hamstrings|8-12|2
Leg extension|quads||10-15|2.5
Deadlift|hamstrings glutes back|quads|5-8|2.5
Romanian deadlift|hamstrings glutes|back|8-12|2.5
Dumbbell Romanian deadlift|hamstrings glutes|back|8-12|2
Hip thrust|glutes|hamstrings|8-12|2.5
Single-leg glute bridge|glutes hamstrings||10-20|0
Leg curl|hamstrings||10-15|2.5
Sliding leg curl|hamstrings|glutes|8-15|0
Calf raise|calves||10-15|2.5
Single-leg calf raise|calves||12-25|0
Bench press|chest|triceps shoulders|6-10|2.5
Dumbbell bench press|chest|triceps shoulders|8-12|2
Incline dumbbell press|chest|shoulders triceps|8-12|2
Machine chest press|chest|triceps shoulders|8-12|2.5
Push-up|chest|triceps shoulders|8-20|0
Dip|chest triceps|shoulders|6-15|0
Cable fly|chest||10-15|2.5
Seated cable row|back|biceps|8-12|2.5
Barbell row|back|biceps|6-10|2.5
One-arm dumbbell row|back|biceps|8-12|2
Inverted row|back|biceps|8-15|0
Lat pulldown|back|biceps|8-12|2.5
Pull-up|back|biceps|5-12|0
Dumbbell pullover|back|chest|10-15|2
Face pull|shoulders|back|12-15|2.5
Overhead press|shoulders|triceps|6-10|2.5
Dumbbell shoulder press|shoulders|triceps|8-12|2
Pike push-up|shoulders|triceps|6-15|0
Lateral raise|shoulders||10-15|1
Dumbbell curl|biceps||8-12|1
Barbell curl|biceps||8-12|2.5
Cable pushdown|triceps||10-15|2.5
Overhead triceps extension|triceps||10-15|1
Close-grip push-up|triceps|chest|8-20|0
Hanging knee raise|core||8-15|0
Cable crunch|core||10-15|2.5
Dead bug|core||8-15|0`.split('\n').map(l => { const [n, m, h, r, s] = l.split('|'), [lo, hi] = r.split('-').map(Number); return [n, { n, m: m.split(' '), h: h ? h.split(' ') : [], lo, hi, step: +s }]; }));
const CARDIO = ['Walk', 'Run', 'Cycling', 'Swim', 'Rowing machine', 'Cross-trainer', 'Football', 'Padel', 'Other cardio'];
const MOVES = {
  gym:  { squat: 'Barbell squat', legs: 'Leg press', hinge: 'Romanian deadlift', ham: 'Leg curl', push: 'Bench press', push2: 'Incline dumbbell press', row: 'Seated cable row', row2: 'One-arm dumbbell row', pull: 'Lat pulldown', press: 'Dumbbell shoulder press', side: 'Lateral raise', bi: 'Dumbbell curl', tri: 'Cable pushdown', calf: 'Calf raise', core: 'Cable crunch' },
  home: { squat: 'Goblet squat', legs: 'Split squat', hinge: 'Dumbbell Romanian deadlift', ham: 'Sliding leg curl', push: 'Dumbbell bench press', push2: 'Push-up', row: 'One-arm dumbbell row', row2: 'One-arm dumbbell row', pull: 'Dumbbell pullover', press: 'Dumbbell shoulder press', side: 'Lateral raise', bi: 'Dumbbell curl', tri: 'Overhead triceps extension', calf: 'Single-leg calf raise', core: 'Dead bug' },
  body: { squat: 'Body-weight squat', legs: 'Split squat', hinge: 'Single-leg glute bridge', ham: 'Sliding leg curl', push: 'Push-up', push2: 'Close-grip push-up', row: 'Inverted row', row2: 'Inverted row', pull: 'Pull-up', press: 'Pike push-up', side: null, bi: null, tri: 'Close-grip push-up', calf: 'Single-leg calf raise', core: 'Dead bug' }
};
const SPLITS = {
  2: [['Full body A', 'squat4 push4 row4 hinge3 side3 bi2 calf3'], ['Full body B', 'legs4 push24 pull4 ham3 press3 tri2 core3']],
  3: [['Full body A', 'squat4 push4 row3 ham3 side2 core3'], ['Full body B', 'hinge4 press3 pull4 legs3 bi3 calf3'], ['Full body C', 'legs3 push24 row23 ham2 tri3 side2']],
  4: [['Upper A', 'push4 row4 press3 pull3 bi3 tri2'], ['Lower A', 'squat4 hinge3 legs2 calf4 core3'], ['Upper B', 'push24 pull4 side4 row23 tri3 bi2'], ['Lower B', 'legs4 ham4 hinge2 calf3 core3']],
  5: [['Upper', 'push3 row3 press3 pull3 side2'], ['Lower', 'squat4 hinge3 calf3 core3'], ['Push', 'push24 push3 side3 tri3'], ['Pull', 'pull4 row23 bi4 row2'], ['Legs', 'legs4 ham4 hinge2 calf3 core2']]
};
/* The week's workouts for his days, kit and experience. Beginners do one set less of each. */
function routine(T) {
  if (T.custom) return T.custom;
  return SPLITS[T.days].map(([n, s]) => ({
    n, ex: s.split(' ').map(x => { const m = /^(push2(?=\d)|row2(?=\d)|[a-z]+)(\d)$/.exec(x), e = MOVES[T.kit][m[1]]; return e && { n: e, sets: Math.max(2, +m[2] - (T.level === 'new' ? 1 : 0)) }; })
      .filter(Boolean).reduce((l, e) => { const o = l.find(q => q.n === e.n); if (o) o.sets = Math.min(5, o.sets + e.sets - 1); else l.push(e); return l; }, [])
  }));
}
const nextWorkout = S => { const R = routine(S.train), done = S.workouts.filter(w => w.plan != null); return done.length ? (done[done.length - 1].plan + 1) % R.length : 0; };
const past = (S, name) => S.workouts.filter(w => w.ex.some(e => e.n === name && e.sets && e.sets.length)).sort((a, b) => a.d < b.d ? -1 : 1).map(w => ({ d: w.d, ...w.ex.find(e => e.n === name) }));
const oneRep = s => s.kg * (1 + Math.min(s.r, 12) / 30);          // Epley, not trusted above 12 reps
const strength = (e, name) => (EX[name] || S0).step === 0 && !e.sets.some(s => s.kg) ? Math.max(...e.sets.map(s => s.r)) : Math.max(...e.sets.map(oneRep));
const S0 = { m: [], h: [], lo: 8, hi: 12, step: 2.5 };

/* What to lift next: add reps until every set is at the top of the range, then add weight. */
function nextLift(S, name, today) {
  const x = EX[name] || S0, h = past(S, name), l = h[h.length - 1];
  const say = (kg, r, why) => ({ kg, r, why });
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
/* Hard sets per muscle. A muscle that only helps counts as half a set. */
function volume(S, from, to) {
  const v = Object.fromEntries(MUSCLES.map(m => [m, 0])), days = Object.fromEntries(MUSCLES.map(m => [m, new Set()]));
  for (const w of S.workouts) if (w.d >= from && w.d <= to) for (const e of w.ex) {
    const x = EX[e.n] || e.own && { m: e.own, h: [] }; if (!x || !e.sets) continue;
    x.m.forEach(m => { v[m] += e.sets.length; days[m].add(w.d); }); x.h.forEach(m => v[m] += e.sets.length / 2);
  }
  return MUSCLES.map(m => ({ m, sets: v[m], days: days[m].size }));
}

/* ---------- the coach ----------
   Each tip: what he sees, why, and where it comes from. Nothing is said without the data for it. */
const SRC = {
  morton: ['Morton 2018, 49 studies', 'https://pubmed.ncbi.nlm.nih.gov/28698222/'],
  deficit: ['Refalo 2025, 29 studies', 'https://openrepository.aut.ac.nz/handle/10292/18694'],
  who: ['World Health Organization', 'https://www.who.int/news-room/fact-sheets/detail/healthy-diet'],
  acsm: ['American College of Sports Medicine, 2026', 'https://acsm.org/resistance-training-guidelines-update-2026/'],
  sets: ['Pelland 2024, 67 studies', 'https://sportrxiv.org/index.php/server/preprint/view/460'],
  surplus: ['Helms 2023', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10620361/']
};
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

  if (wk.length >= 4) {
    const p = avg(wk, d => d.p), k = avg(wk, d => d.k);
    if (p < plan.p * 0.85) add(goal === 'lose' ? 85 : 75, 'Protein is running low', `You averaged ${Math.round(p)} g a day this week and the target is ${plan.p} g. ${goal === 'lose' ? 'While losing weight, protein is what protects your muscle.' : 'Your muscles need it to grow back stronger.'} Adding about ${r5(plan.p - p)} g a day fixes it.`, goal === 'lose' ? 'deficit' : 'morton');
    if (k < plan.k * 0.75) add(82, 'You are eating well under your target', `About ${r10(plan.k - k)} kcal a day under. If you forgot to log some meals, mark those days as incomplete so they don't confuse the plan. If not, eat more: a bigger gap costs muscle and energy to train.`);
    const all = wk.flatMap(d => d.l), known = sum(all.filter(x => x.fib != null), x => x.k) / Math.max(1, sum(all, x => x.k));
    const fib = sum(all, x => x.fib || 0) / wk.length;
    if (known > 0.8 && fib < 22) add(45, 'More fibre would help', `You get about ${Math.round(fib)} g a day and 25 g is the minimum advised. Beans, oats, wholemeal bread, fruit and vegetables add it fastest, and they keep you full.`, 'who');
    const m4 = fullDays(S, addDays(today, -28), y), we = m4.filter(d => [0, 6].includes((dayNo(d.d) + 4) % 7)), wd = m4.filter(d => !we.includes(d));
    if (we.length >= 4 && wd.length >= 8 && avg(we, d => d.k) - avg(wd, d => d.k) > 400) add(goal === 'build' ? 20 : 60, 'Weekends undo part of the week', `You eat about ${r10(avg(we, d => d.k) - avg(wd, d => d.k))} kcal more on a Saturday or Sunday than on a weekday. That is fine if you plan for it; otherwise it slows you down.`);
  }

  if (S.train && S.workouts.length) {
    const last = S.workouts.reduce((a, w) => w.d > a ? w.d : a, ''), gap = dayNo(today) - dayNo(last), first = S.workouts.reduce((a, w) => w.d < a ? w.d : a, today);
    if (gap >= 7) add(70, `${gap} days since your last workout`, `One shorter session beats waiting for the perfect one. Two or three sets of the big exercises is enough to get going again.`, 'acsm');
    else if (dayNo(today) - dayNo(first) >= 14) {
      const v = volume(S, addDays(today, -14), y).map(x => ({ ...x, sets: x.sets / 2 })), low = v.filter(x => x.sets < 6 && x.m !== 'core' && x.m !== 'calves').sort((a, b) => a.sets - b.sets).slice(0, 3);
      if (low.length) add(55, `${low.map(x => x.m).join(', ').replace(/, ([^,]*)$/, ' and $1').replace(/^./, c => c.toUpperCase())} need more work`, `Around 10 hard sets a week per muscle is a good aim for growth. You are at ${low.map(x => `${r1(x.sets)} for ${x.m}`).join(', ')}. Add a set or two to those exercises.`, 'acsm');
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
