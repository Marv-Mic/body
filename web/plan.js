/* The trainer. One model of a training week, used for everything: build() searches for the week that scores best, improve() searches from the week he has,
   and advice() only calls something a problem when improve() can really solve it. What is left is a trade-off of his time, days or kit, and is said as one.
   That is why a plan it builds always passes its own check.
   Growth per weekly set follows the tiers in Pelland 2025 (4 sets for a first clear gain, then 6, 8.5 and 10.75 more for each next one), helping sets count half,
   and more than about 11 sets for a muscle in one workout add nothing that could be measured (Remmert 2025). Weekly limits are zone() in core.js. */
const { weekFor, advice, wishes, aimSets, wayOut, whyEx, WHYWEEK, styleOf, hear, heard, planFrom, TIMES, GOALS, facts, dose, infoOf, pairOk } = (() => {
Object.assign(SRC, {
  session: ['Remmert 2025, sets per workout', 'https://sportrxiv.org/index.php/server/preprint/view/537'],
  rest: ['Singer 2024, rest between sets', 'https://www.frontiersin.org/articles/10.3389/fspor.2024.1429789/full'],
  time: ['Iversen 2021, training with little time', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC8449772'],
  superset: ['Supersets, review of 19 studies', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12011898/'],
  calf: ['Kinoshita 2023, standing or seated calf raise', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10753835'],
  squat: ['Kubo 2019, what squats grow', 'https://www.strongerbyscience.com/research-spotlight-squat-depth/'],
  fail: ['Robinson 2024, 55 studies', 'https://www.fau.edu/newsdesk/articles/muscle-growth-strength-study']
});
/* pattern | part of the muscle | how much a set wears him out | how hard to learn | how good a set of it is | exercises */
const INFO = {};
`squat|vasti|1.3|2|1|Barbell squat
squat|vasti|1.1|2|.8|Front squat
squat|vasti|.9|0|1|Leg press,Hack squat
squat|vasti|.7|0|.8|Goblet squat
squat|vasti|.3|0|.5|Body-weight squat
lunge|vasti|.8|1|.95|Bulgarian split squat
lunge|vasti|.7|1|.9|Split squat,Lunge
lunge|vasti|.7|0|.8|Step-up
ext|rectus|.4|0|1|Leg extension
hinge|hip|1.7|2|.95|Deadlift
hinge|hip|1.5|2|.85|Sumo deadlift
hinge|hip|1.1|1|1|Romanian deadlift
hinge|hip|.9|1|.95|Dumbbell Romanian deadlift
hinge|hip|.6|0|.85|Back extension
glute|glute|.7|0|1|Hip thrust
glute|glute|.3|0|.6|Single-leg glute bridge
glute|glute|.3|0|.7|Hip abduction
legcurl|knee|.4|0|1|Leg curl
legcurl|knee|.4|1|.8|Sliding leg curl
calf|gastro|.3|0|1|Calf raise
calf|gastro|.3|0|.85|Single-leg calf raise
calf|soleus|.3|0|.6|Seated calf raise
push|mid|.9|1|1|Bench press
push|mid|.8|0|1|Dumbbell bench press
push|mid|.7|0|.97|Machine chest press
push|mid|.5|0|.75|Push-up
push|mid|.8|1|.9|Dip
incline|upper|.9|1|1|Incline bench press
incline|upper|.8|0|1|Incline dumbbell press
fly|mid|.4|0|.95|Cable fly,Pec deck
row|mid|.7|0|1|Seated cable row,Chest-supported row
row|mid|1|1|.95|Barbell row
row|mid|.7|0|.95|One-arm dumbbell row,T-bar row
row|mid|.5|0|.75|Inverted row
row|mid|.4|0|.6|Table row
pull|lats|.7|0|1|Lat pulldown
pull|lats|.8|2|1|Pull-up,Chin-up
pull|lats|.5|0|.7|Dumbbell pullover
rear|rear|.3|0|1|Face pull,Rear delt fly
rear|rear|.3|0|.5|Reverse snow angel
press|front|.9|1|1|Overhead press
press|front|.8|0|1|Dumbbell shoulder press,Machine shoulder press
press|front|.8|0|.9|Arnold press
press|front|.5|1|.7|Pike push-up
side|side|.3|0|1|Lateral raise,Cable lateral raise
bi|curl|.3|0|1|Dumbbell curl,Barbell curl,Cable curl,Preacher curl
bi|hammer|.3|0|.95|Hammer curl
tri|long|.3|0|1|Overhead triceps extension
tri|short|.3|0|.95|Cable pushdown,Skull crusher
tri|short|.4|0|.7|Close-grip push-up
core|core|.3|0|1|Cable crunch,Hanging knee raise
core|core|.3|1|.95|Ab wheel
core|core|.2|0|.6|Dead bug
no|no|.5|2|.3|Shrug,Kettlebell swing`.split('\n').forEach(l => { const [pat, part, tire, skill, q, ns] = l.split('|'); ns.split(',').forEach(n => INFO[n] = { pat, part, tire: +tire, skill: +skill, q: +q }); });
const PATOF = { chest: 'push', back: 'row', front: 'press', side: 'side', rear: 'rear', biceps: 'bi', triceps: 'tri', quads: 'squat', hamstrings: 'legcurl', glutes: 'glute', calves: 'calf', core: 'core' };
const infoOf = n => INFO[n] || (INFO[n] = { pat: PATOF[(EX[n] || S0).m[0]] || 'no', part: 'own', tire: (EX[n] || S0).m.length > 1 ? .7 : .4, skill: 0, q: .9, own: 1 });
const HEAVY = { squat: 1, push: 1, hinge: 1, press: .6, incline: .4, row: .3, pull: .3 };      // lifts where getting stronger is a goal of its own
const LOADED = /^(Barbell squat|Front squat|Bench press|Incline bench|Deadlift|Sumo|Romanian|Overhead press|Barbell row|Pull-up|Chin-up)/;
const WORTH = { chest: 1, back: 1.2, quads: 1, hamstrings: .9, glutes: .5, side: .8, rear: .5, front: .3, biceps: .7, triceps: .7, calves: .5, core: .45 };
const PUSH = ['chest', 'front', 'side', 'triceps'], PULL = ['back', 'rear', 'biceps'], LEGS = ['quads', 'hamstrings', 'glutes', 'calves'], UPPER = [...PUSH, ...PULL];
/* Kinds of workout: the muscles it may train, and the movements it starts from. */
const KIND = {
  full: { n: 'Full body', m: MUSCLES, seed: [['squat', 'push', 'row'], ['hinge', 'incline', 'pull'], ['squat', 'push', 'pull']] },
  upper: { n: 'Upper', m: [...UPPER, 'core'], seed: [['push', 'row'], ['incline', 'pull'], ['press', 'row']] }, lower: { n: 'Lower', m: [...LEGS, 'core'], seed: [['squat', 'legcurl'], ['hinge', 'squat'], ['squat', 'legcurl']] },
  push: { n: 'Push', m: [...PUSH, 'core'], seed: [['push', 'press'], ['incline', 'press']] }, pull: { n: 'Pull', m: [...PULL, 'core'], seed: [['pull', 'row'], ['row', 'pull']] }, legs: { n: 'Legs', m: [...LEGS, 'core'], seed: [['squat', 'hinge'], ['hinge', 'squat']] }
};
const F_ = 'full', U_ = 'upper', L_ = 'lower', PPL = ['push', 'pull', 'legs'];
const WEEKS = { 1: [[F_]], 2: [[F_, F_], [U_, L_]], 3: [[F_, F_, F_], [U_, L_, F_], PPL], 4: [[U_, L_, U_, L_], [...PPL, F_]], 5: [[U_, L_, ...PPL], [U_, L_, U_, L_, F_]], 6: [[...PPL, ...PPL], [U_, L_, U_, L_, U_, L_]] };
const styleOf = w => w.every(k => k === F_) ? 'full' : w.every(k => PPL.includes(k)) ? 'ppl' : w.every(k => k === U_ || k === L_) ? 'ul' : 'mix';
const TIMES = [30, 45, 60, 70, 90], GOALS = [['size', 'Bigger'], ['strong', 'Stronger'], ['both', 'Both']];

/* What the week has to fit: his kit, time, goal, wishes. */
function wishes(S, T = S.train) {
  const a = (S.profile || {}).aim, all = Object.keys(KIT), base = T.kit === 'body' ? [] : T.kit === 'home' ? S.home || ['db', 'bench'] : null, less = T.lack || [];
  const have = less.length ? (base || all).filter(k => !less.includes(k)) : base, up = (T.up || a && a.up || []).filter(m => LAND[m]), level = T.level === 'new' ? 'new' : 'some';
  const C = { have, up, level, back: !!T.back, goal: T.goal || (a && a.look === 'strong' ? 'strong' : 'both'), mins: +T.mins || 60, days: +T.days || 3, style: T.style || (T.back && (+T.days || 3) <= 3 ? 'full' : null), no: T.no || [], must: (T.must || []).filter(n => EX[n]), skip: T.skip || [], less: T.less || [], build: !!a && a.phase === 'build', ss: T.ss !== false && (level !== 'new' || !!T.back), pace: PACE, known: {} };
  for (const w of S.workouts.slice(-40)) for (const e of w.ex) C.known[e.n] = (C.known[e.n] || 0) + 1;
  C.z = Object.fromEntries(MUSCLES.filter(m => LAND[m]).map(m => [m, [1, 2, 3, 4, 5].map(d => zone({ m, sets: 0, direct: 0, days: d }, level))])); C.aim = Object.fromEntries(Object.keys(C.z).map(m => [m, C.less.includes(m) ? [C.z[m][1].mev, C.z[m][1].mev + 1] : aimSets(m, C)]));
  C.cards = {}; C.tab = MUSCLES.map(m => C.skip.includes(m) ? null : { k: WORTH[m] * (up.includes(m) ? 1.4 : C.less.includes(m) ? .5 : 1), z: C.z[m], aim: C.aim[m], up: up.includes(m) });
  C.base = BASE.filter(g => !C.skip.some(m => g.some(p => PATOF[m] === p)));
  C.key = JSON.stringify([C.have, C.up, C.level, C.goal, C.mins, C.days, C.style, C.no, C.must, C.skip, C.less, C.build, C.back, C.ss, C.pace, LIMITS, Object.keys(C.known).sort()]); return C;
}
/* The weekly sets to aim for: from enough to grow up to the best range, and inside the best range for what he wants to bring up. */
function aimSets(m, { level, up, build }) {
  const z = zone({ m, sets: 0, direct: 0, days: 2 }, level); if (!z) return null; const mid = Math.round((z.lo + z.hi) / 2);
  return up.includes(m) ? build ? [Math.min(z.lo, 12), z.hi] : [Math.min(z.lo, 10), mid] : [z.mev, z.lo];
}
const usable = (n, C) => canDo(n, C.have) && !C.no.includes(n);
function pool(C) {      // of each kind only his best few, those he already does first
  if (C.pool) return C.pool; const g = {}, own = n => C.must.includes(n) ? 9 : (C.known[n] ? .1 : 0) + (C.cards[n] || card(n, C)).q + (C.goal === 'strong' && LOADED.test(n) ? .1 : 0);
  for (const n in EX) { const i = infoOf(n); if (usable(n, C) && i.pat !== 'no' && EX[n].m.length && !C.skip.includes(EX[n].m[0]) && !(C.level === 'new' && !C.back && i.skill > 1)) { const k = i.pat + i.part; (g[k] = g[k] || []).push(n); } }
  return C.pool = Object.values(g).flatMap(l => l.map((n, i) => [n, own(n) - i / 1e4]).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0]));
}
/* Reps and rest. Heavy lifts go lower when strength counts; short sessions rest less on the small ones. */
function dose(n, C) {
  const x0 = EX[n] || S0, x = x0.step && C.have && !(NEEDS[n] || []).length && !C.have.includes('db') && !C.have.includes('bar') ? { ...x0, lo: 10, hi: 20 } : x0, big = LOADED.test(n) && !/row|Romanian/i.test(n) && C.level !== 'new' && x.step, r = !big || C.goal === 'size' ? {} : C.goal === 'strong' ? { lo: 3, hi: 6 } : { lo: 5, hi: 8 }, lo = r.lo || x.lo, hi = r.hi || x.hi;
  return { lo, hi, rest: big && C.goal === 'strong' ? 180 : C.mins <= 45 && !(big && C.goal !== 'size') ? x.m.length + x.h.length > 1 && !smallOne(n) ? 90 : 60 : smallOne(n) ? 75 : restFor(n, lo) };
}
const TIER = [[4, 1 / 4], [10, 1 / 6], [18, 1 / 8.5], [29, 1 / 10.75], [99, 1 / 12.5]];
const gain = s => { let g = 0, a = 0; for (const [b, k] of TIER) { if (s <= a) break; g += (Math.min(s, b) - a) * k; a = b; } return g; };

/* Supersets: two small exercises for different muscles back to back, then one rest. It saves about a third of the time for the same gains, as long as they don't share a muscle.
   Big lifts always get their own rest, and in a gym a pair holds at most one machine or station. */
const station = n => (NEEDS[n] || []).filter(k => k !== 'db' && k !== 'bench'), smallOne = n => EX[n] && EX[n].m.length === 1 && infoOf(n).tire <= .4 && !LOADED.test(n) && !['row', 'push', 'no', 'squat', 'hinge'].includes(infoOf(n).pat);
const CLASSIC = [['side', 'rear'], ['bi', 'tri'], ['ext', 'legcurl']];
function pairOk(a, b) {
  if (a === b || !smallOne(a) || !smallOne(b) || station(a).length && station(b).length) return false; const x = [...EX[a].m, ...EX[a].h]; return ![...EX[b].m, ...EX[b].h].some(m => x.includes(m));
}
const LIKES = {}, like = (a, b) => LIKES[a + '|' + b] ??= !pairOk(a, b) ? 0 : (CLASSIC.some(c => c.includes(infoOf(a).pat) && c.includes(infoOf(b).pat) && infoOf(a).pat !== infoOf(b).pat) ? 3 : 1) + (station(a).length || station(b).length ? 0 : .5);
/* The best pairs in a workout, two at most, whatever order it is in. */
function mates(w) {
  const l = w.ex.filter(e => smallOne(e.n)).sort((a, b) => a.n < b.n ? -1 : 1), all = [], out = []; if (l.length < 2) return out;
  for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) { const v = like(l[i].n, l[j].n), t = v && saved(l[i], l[j]); if (t > 0) all.push([l[i], l[j], v + t / 1000, t]); }
  all.sort((a, b) => b[2] - a[2]); for (const p of all) if (out.length < 2 && !out.some(q => q.includes(p[0]) || q.includes(p[1]))) out.push(p); return out;
}
/* Puts each pair next to each other. The second one moves up, unless that would put it before a big lift. */
function link(w) {
  w.ex.forEach(e => delete e.ss); const L = w.ex;
  for (const p of mates(w)) { let [a, b] = p; if (L.indexOf(a) > L.indexOf(b)) [a, b] = [b, a]; const i = L.indexOf(a), k = L.indexOf(b), big = L.slice(i + 1, k).some(e => !smallOne(e.n)); if (big) { L.splice(i, 1); L.splice(L.indexOf(b), 0, a); } else { L.splice(k, 1); L.splice(i + 1, 0, b); } a.ss = b.n; }
  return w;
}

/* How good a week is for him, higher is better. Breaking a limit costs more than any set can bring in. A workout is boiled down first (day), then the week is added up (total),
   so trying a change to one workout doesn't mean counting the others again. */
const NM = MUSCLES.length, MI = Object.fromEntries(MUSCLES.map((m, i) => [m, i])), PARTS = {};
function card(n, C) {      // an exercise for him, worked out once
  const x = EX[n] || S0, i = infoOf(n), loads = !C.have || C.have.includes('db') || C.have.includes('bar'), solo = !x.step && loads && ['squat', 'push', 'press', 'glute', 'calf', 'tri'].includes(i.pat) && n !== 'Dip', big = LOADED.test(n);
  return C.cards[n] = { m: x.m.map(m => MI[m]), h: x.h.map(m => MI[m]), q: Math.min(1, i.q + (C.known[n] ? .04 : 0)) * (solo ? .4 : 1), tire: i.tire, pat: i.pat, part: PARTS[i.part] || (PARTS[i.part] = 1 << Object.keys(PARTS).length), heavy: HEAVY[i.pat] ? (big ? 1 : .6) : 0, big, dead: n === 'Deadlift' || n === 'Sumo deadlift', squat: n === 'Barbell squat' || n === 'Front squat', max: big && C.goal === 'strong' ? 5 : 4, ok: usable(n, C) };
}
function day(w, C) {
  const inn = new Float64Array(NM), dir = new Float64Array(NM), parts = new Int32Array(NM), lifts = {}, names = [], pats = {}, per = new Int8Array(NM); let v = 0, tire = 0, sets = 0, dead = 0, squat = 0;
  for (const e of w.ex) {
    const c = C.cards[e.n] || card(e.n, C), k = e.sets * c.q; names.push(e.n);
    for (const m of c.m) { inn[m] += k; dir[m] += e.sets; if (e.sets > 1) parts[m] |= c.part; } for (const m of c.h) inn[m] += k / 2;
    if (c.m.length) { const p = per[c.m[0]]++, up = C.tab[c.m[0]] && C.tab[c.m[0]].up && c.m.length + c.h.length === 1; if (p) v -= p === 1 ? up ? 0 : .1 : .4; if (pats[c.pat]) v -= up ? .1 : .35; } v -= .08; pats[c.pat] = 1; tire += e.sets * c.tire; sets += e.sets; if (c.heavy) lifts[c.pat] = (lifts[c.pat] || 0) + Math.min(e.sets, 3) * c.heavy;
    if (e.sets > c.max) v -= .25 * (e.sets - c.max); if (!c.ok) v -= 2; v += .5 * (c.q - 1); if (c.dead) dead = 1; if (c.squat) squat = 1;
  }
  let t = exact(w); if (C.ss) for (const p of mates(w)) { t -= p[3] * PACE / 60; v -= .05 * Math.abs(p[0].sets - p[1].sets); } v -= t * .008; if (t > C.mins) v -= 2 + .5 * (t - C.mins); if (tire > 13) v -= .08 * (tire - 13); if (sets > 24) v -= .08 * (sets - 24); if (w.ex.length > 7) v -= .2 * (w.ex.length - 7); if (dead && squat) v -= .15; if (w.ex.length < 3) v -= .7 * (3 - w.ex.length);
  for (let m = 0; m < NM; m++) if (dir[m] > SESSION_MAX) v -= .6 * (dir[m] - SESSION_MAX);
  return { inn, dir, parts, lifts, names, v, t, pats };
}
const BASE = [['squat', 'lunge'], ['hinge', 'legcurl'], ['push', 'incline'], ['row', 'pull']], BIGP = { size: .05, both: .3, strong: .8 };      // the movements every good week has
function total(D, C) {
  let v = 0; const n = D.length, seen = {};
  for (const d of D) { v += d.v; for (const x of d.names) { const c = C.cards[x], k = seen[x] = (seen[x] || 0) + 1; if (k > 1) v -= c.dead ? C.goal === 'strong' && k === 2 ? .1 : .8 : c.big && c.heavy === 1 && k === 2 ? C.goal === 'size' ? .08 : 0 : .1 * k; } }
  for (let m = 0; m < NM; m++) {
    const T = C.tab[m]; if (!T) continue; let e = 0, d = 0, days = 0, parts = 0; for (let i = 0; i < n; i++) { const q = D[i]; e += Math.min(q.inn[m], 11); if (q.dir[m]) { d += q.dir[m]; days++; } parts |= q.parts[m]; if (n > 3 && i && q.inn[m] > 4 && D[i - 1].inn[m] > 4) v -= .06; }
    const k = T.k; if (!T.z) { v += k * gain(Math.min(e, 8)); continue; } const z = T.z[Math.min(Math.max(days, 1), 5) - 1], enough = Math.max(d, e);
    v += k * gain(Math.min(e, T.up ? Math.max(T.aim[1], e - d + T.aim[0]) : T.aim[1])); if (z.mev) { v += k * .5 * Math.min(1, enough / z.mev); if (enough >= z.mev) v += .3 * k; }
    if (T.up) { v += k * .6 * Math.min(1, d / T.aim[0]); if (d >= T.aim[0]) v += .15; } if (d > z.mrv) v -= .6 * (d - z.mrv); if (d > z.hi) v -= .1 * (d - z.hi); if (parts & (parts - 1)) v += .22 * k;
  }
  const L = {}; for (const d of D) for (const p in d.lifts) L[p] = (L[p] || 0) + d.lifts[p]; const s = BIGP[C.goal]; for (const p in L) v += s * HEAVY[p] * (Math.min(L[p], 2) + .44 * clamp(L[p] - 2, 0, 3) + .1 * clamp(L[p] - 5, 0, 4));
  for (const g of C.base) if (D.some(d => g.some(p => d.pats[p]))) v += 2.3; if (D.some(d => d.pats.row) && D.some(d => d.pats.pull)) v += .4;
  return v;
}
const rate = (R, C) => total(R.map(w => day(w, C)), C);

const copyWeek = R => R.map(w => ({ ...w, ex: w.ex.map(e => ({ ...e })) }));
const fresh = (n, sets, C) => ({ n, sets, ...dose(n, C) });
/* What each workout may train. In a week he made himself it follows from what is in there, and a muscle with no home may go anywhere. */
function rooms(R) {
  const l = R.map(w => { if (KIND[w.k]) return new Set(KIND[w.k].m); const h = new Set(w.ex.flatMap(e => (EX[e.n] || S0).m.slice(0, 1))), any = g => g.some(m => h.has(m)); return new Set(!any(LEGS) && any(UPPER) ? !any(PULL) ? KIND.push.m : !any(PUSH) ? KIND.pull.m : KIND.upper.m : any(LEGS) && !any(UPPER) ? KIND.lower.m : MUSCLES); });
  for (const m of MUSCLES) if (!l.some(s => s.has(m))) l.forEach(s => s.add(m)); return l;
}
/* Climbs from a week to a better one, one change at a time, always the best one, until no change is worth it. */
function climb(R, C, least, big, short = []) {
  R = copyWeek(R); if (C.ss) R.forEach(w => w.ex.forEach(e => delete e.ss)); const P = pool(C), room = rooms(R), keep = n => C.must.includes(n), D = R.map(w => day(w, C)), max = n => (C.cards[n] || card(n, C)).max, near = (a, b) => big && C.cards[a].ok && infoOf(a).pat === infoOf(b).pat && !(short.length && infoOf(a).own); let now = total(D, C); if (!R.some(w => w.k)) for (const m of short) room.forEach(s => s.add(m));      // his own week: what it lacks may go anywhere
  for (let turn = 0; turn < 150; turn++) {
    let best = least, act = null, at = 0;
    R.forEach((w, i) => {
      const L = w.ex, was = D[i], go = (cost, fn) => { D[i] = day(w, C); const v = total(D, C) - now - cost; if (v > best) { best = v; act = fn; at = i; } }, opt = P.filter(n => room[i].has(EX[n].m[0]) && !L.some(e => e.n === n)), full = was.t > C.mins - 5;
      if (!full) for (const n of opt) { const f = fresh(n, 2, C); L.push(f); go(big, () => L.push(fresh(n, 2, C))); f.sets = 3; go(big, () => L.push(fresh(n, 3, C))); L.pop(); }
      L.forEach(e => { if (e.sets < max(e.n)) { e.sets++; go(0, () => e.sets++); e.sets--; } });
      if (full || act == null || best < .08) L.forEach((e, j) => {      // rebuilding is only worth trying when simply adding no longer brings much
        if (e.sets > 2) { e.sets--; go(0, () => e.sets--); if (full) { for (const f of L) if (f !== e && f.sets < max(f.n)) { f.sets++; go(0, () => { e.sets--; f.sets++; }); f.sets--; } } e.sets++; }
        if (keep(e.n)) return; const m0 = (EX[e.n] || S0).m[0], pat = infoOf(e.n).pat, only = was.t <= C.mins && C.base.find(g => g.includes(pat) && sum(R, q => q.ex.filter(x => g.includes(infoOf(x.n).pat)).length) === 1);      // the last exercise of a basic movement stays
        if (!only) { L.splice(j, 1); go(big * 1.5, () => L.splice(j, 1)); L.splice(j, 0, e); }
        for (const n of opt) { if (near(e.n, n) || only && !only.includes(infoOf(n).pat)) continue; const k0 = clamp(e.sets, 2, 4), f = fresh(n, k0, C); L[j] = f; go(big * 1.5, () => { L[j] = fresh(n, k0, C); }); if (full && k0 > 2) { f.sets = 2; go(big * 1.5, () => { L[j] = fresh(n, 2, C); }); f.sets = k0; } if (full && EX[n].m[0] !== m0) { const g = L.reduce((p, q) => q !== f && q.sets > 2 && (!p || q.sets > p.sets) ? q : p, null); if (g) { g.sets--; go(big * 1.5, () => { L[j] = fresh(n, k0, C); g.sets--; }); g.sets++; } } if (k0 !== 3 && EX[n].m[0] !== m0) { f.sets = 3; go(big * 1.5, () => { L[j] = fresh(n, 3, C); }); } L[j] = e; }
      });
      D[i] = was;
    });
    if (!act) break; act(); D[at] = day(R[at], C); now = total(D, C);
  }
  return R;
}
/* Heavy lifts first while he is fresh, then the muscles to bring up, small ones after, abs last. A workout starts with its own main lift. */
function inOrder(w, C, lead) {
  const at = e => { const i = infoOf(e.n), x = EX[e.n] || S0, up = x.m.some(m => C.up.includes(m)); return i.pat === 'core' ? 90 : HEAVY[i.pat] || i.pat === 'lunge' || i.pat === 'glute' && i.tire > .5 ? 20 - i.tire * 5 - (LOADED.test(e.n) && C.goal !== 'size' ? 4 : 0) - (lead && i.pat === lead ? 20 : 0) - (up ? 1.5 : 0) : 50 - (up ? 8 : 0) - (['ext', 'legcurl', 'fly'].includes(i.pat) ? 5 : 0) + (i.pat === 'calf' ? 6 : 0); };
  const l = [...w.ex].sort((a, b) => at(a) - at(b)), out = [];      // the same muscle twice in a row only when there is nothing else at that point
  while (l.length) { const last = out[out.length - 1], m = last && (EX[last.n] || S0).m[0]; let k = l.findIndex(e => (EX[e.n] || S0).m[0] !== m); if (k < 0 || at(l[k]) - at(l[0]) > 9) k = 0; out.push(l.splice(k, 1)[0]); }
  w.ex = out; return w;
}
const BUILT = {};
/* Tries each way to split the week, fills it, and keeps the best. */
function build(S, T = S.train) {
  const C = wishes(S, T); if (BUILT[C.key]) return copyWeek(BUILT[C.key]);
  const weeks = WEEKS[clamp(C.days, 1, 6)], pick = weeks.filter(w => styleOf(w) === C.style), P = pool(C); let best = null, top = -1e9;
  for (const week of pick.length ? pick : weeks) {
    const seen = {}, R = week.map(k => { const i = seen[k] = (seen[k] ?? -1) + 1, L = 'ABC'[i]; return { n: KIND[k].n + (week.filter(q => q === k).length > 1 ? ' ' + L : ''), k, ex: [], i }; });
    for (const n of C.must) { const w = R.filter(w => KIND[w.k].m.includes(EX[n].m[0]) || LEGS.includes(EX[n].m[0]) && w.k === 'full').sort((a, b) => a.ex.length - b.ex.length)[0] || R[0]; w.ex.push(fresh(n, 3, C)); }
    for (const w of R) for (const p of KIND[w.k].seed[w.i % KIND[w.k].seed.length]) {
      if (w.ex.some(e => infoOf(e.n).pat === p)) continue; let c = null, cv = -1e9;
      for (const n of P) if (infoOf(n).pat === p && !w.ex.some(e => e.n === n)) { w.ex.push(fresh(n, 2, C)); const v = rate(R, C); w.ex.pop(); if (v > cv) { cv = v; c = n; } } if (c) w.ex.push(fresh(c, 2, C));
    }
    const full = climb(R, C, .012, 0), v = rate(full, C) - (styleOf(week) === 'mix' ? .4 : 0); if (v > top) { top = v; best = full; }
  }
  best.forEach(w => { const s = KIND[w.k].seed; inOrder(w, C, s[w.i % s.length][0]); if (C.ss) link(w); delete w.i; }); return copyWeek(BUILT[C.key] = best);
}

/* The plain facts about a week that fall short of his own limits. */
function facts(R, C) {
  const out = [], v = planVolume(R).map(x => ({ ...x, z: zone(x, C.level) })).filter(x => x.z && !C.skip.includes(x.m)), add = (k, id, t, x = {}) => out.push({ k, id: k + id, t, ...x });
  R.forEach((w, i) => { const t = exact(w); if (t > C.mins + 4) add('long', i, `${w.n} takes about ${Math.round(t / 5) * 5} minutes and you have ${C.mins}.`); for (const e of w.ex) if (EX[e.n] && !canDo(e.n, C.have)) add('kit', i + e.n, `${e.n} needs kit you don't have.`); else if (C.no.includes(e.n)) add('no', i + e.n, `${e.n} is on your list of things to leave out.`);
    w.ex.forEach((e, j) => { const y = EX[e.n] || S0; if (LOADED.test(e.n) && infoOf(e.n).tire >= .9 && w.ex.slice(0, j).some(q => infoOf(q.n).tire < .5 && (EX[q.n] || S0).m.some(m => y.m.includes(m)))) add('order', i + e.n, `${e.n} comes after a smaller exercise for the same muscle in ${w.n}. You lift most when the big one goes first.`); }); });
  for (const x of v) {
    const m = mname(x.m), many = /s$/.test(m), up = C.up.includes(x.m), a = C.aim[x.m], z = x.z;
    if (z.is === 'over') add('over', x.m, `${Mname(x.m)}: ${x.direct} sets a week, and ${z.own ? 'your limit is' : 'most people recover from about'} ${z.mrv}.`, { m: x.m });
    else if (x.most > SESSION_MAX) add('session', x.m, `${Mname(x.m)}: ${x.most} sets in one workout. After about 11 the rest does next to nothing.`, { m: x.m });
    else if (z.is === 'low') add('low', x.m, x.sets ? `${Mname(x.m)} ${many ? 'get' : 'gets'} ${nf(x.sets, 1)} ${x.sets === 1 ? 'set' : 'sets'} a week, and growing takes about ${z.mev}.` : `Nothing trains your ${m}.`, { m: x.m });
    else if (up && x.direct < a[0]) add('focus', x.m, `You want to bring up your ${m}, and ${many ? 'they get' : 'it gets'} ${x.direct} ${x.direct === 1 ? 'set' : 'sets'} a week. ${a[0]} to ${a[1]} is best for that.`, { m: x.m });
  }
  return out;
}
/* New big lifts go before the small ones, the rest of his order stays as it was. */
function settle(w, was) { const big = e => HEAVY[infoOf(e.n).pat] || infoOf(e.n).pat === 'lunge'; for (const e of w.ex.filter(e => big(e) && !was.ex.some(q => q.n === e.n))) { const i = w.ex.indexOf(e), k = w.ex.findIndex(q => !big(q)); if (k >= 0 && k < i) { w.ex.splice(i, 1); w.ex.splice(k, 0, e); } } }
const SAID = {}, lineup = R => JSON.stringify(R.map(w => [w.n, w.k, w.ex.map(e => [e.n, e.sets, e.lo, e.hi, e.rest, e.ss])]));
/* The check of a week: issues are what the coach can fix (with the fixed week), trades are what his time, days or kit rule out. */
function advice(S, R = routine(S.train)) {
  const C = wishes(S), key = C.key + lineup(R); if (SAID[key]) return SAID[key]; const F = facts(R, C); if (!F.length || !R.some(w => w.ex.length)) return SAID[key] = { issues: [], trades: [], fix: null, C, empty: !R.some(w => w.ex.length) };
  let N = climb(R, C, .02, .08, F.filter(f => f.k === 'low').map(f => f.m)); N.forEach((w, i) => settle(w, R[i])); if (F.some(f => f.k === 'order')) N.forEach((w, i) => { if (F.some(f => f.id.startsWith('order' + i))) inOrder(w, C); });
  if (C.ss) N = N.map((w, i) => { const bare = q => q.ex.map(e => [e.n, e.sets, e.lo, e.hi].join()).join('|'); return bare(w) !== bare(R[i]) || F.some(f => f.id === 'long' + i) ? link(w) : copyWeek([R[i]])[0]; });
  const left = new Set(facts(N, C).map(f => f.id)), issues = F.filter(f => !left.has(f.id)), bad = facts(N, C).some(f => !['low', 'focus'].includes(f.k) && !F.some(g => g.id === f.id)); const real = issues.length && !bad;
  return SAID[key] = { issues: real ? issues : [], trades: real ? facts(N, C) : F, fix: real ? { R: N, changes: changes(R, N) } : null, C };
}
/* What is different between two versions of a week, in words. */
function changes(A, B) {
  return A.flatMap((w, i) => {
    const o = w.ex, n = B[i].ex, gone = o.filter(e => !n.some(q => q.n === e.n)), come = n.filter(e => !o.some(q => q.n === e.n)), out = [];
    for (const g of gone) { const k = come.findIndex(c => (EX[c.n] || S0).m[0] === (EX[g.n] || S0).m[0]); if (k >= 0) { const c = come.splice(k, 1)[0]; out.push(`${c.n} instead of ${g.n.toLowerCase()}, ${c.sets} sets`); } else out.push(`Take out ${g.n.toLowerCase()}`); }
    for (const c of come) out.push(`Add ${c.n.toLowerCase()}, ${c.sets} sets`); for (const e of n) { const q = o.find(q => q.n === e.n); if (q && q.sets !== e.sets) out.push(`${e.n}: ${e.sets} sets instead of ${q.sets}`); }
    if (!gone.length && n.filter(e => o.some(q => q.n === e.n)).map(e => e.n).join() !== o.map(e => e.n).join()) out.push('Heavy lifts moved to the front');
    n.forEach((e, j) => { if (linked(n, j) && !o.some((q, k) => linked(o, k) && [q.n, q.ss].sort().join() === [e.n, e.ss].sort().join())) out.push(`${e.n} and ${e.ss.toLowerCase()} as a superset, to save time`); });
    return out.length ? [{ n: w.n, l: out, was: minutes(w), now: minutes(B[i]) }] : [];
  });
}
/* What would solve a trade-off, found by really building that week. */
function wayOut(S, T, trades) {
  const C = wishes(S, T), l = trades.filter(f => f.m); if (!l.length) return null; const none = l.filter(f => !pool(C).some(n => EX[n].m.includes(f.m))), rest = l.filter(f => !none.includes(f)); if (!rest.length) return { none };
  const n = (x) => { const T2 = { ...T, ...x }; delete T2.custom; return facts(build(S, T2), wishes(S, T2)).filter(f => rest.some(r => r.m === f.m)).length; }, longer = TIMES.find(t => t > C.mins), opt = [];
  if (longer) opt.push([n({ mins: longer }), `${longer} minutes instead of ${C.mins}`]); if (C.days < 6) opt.push([n({ days: C.days + 1 }), `${C.days + 1} days instead of ${C.days}`]);
  opt.sort((a, b) => a[0] - b[0]); return { none, by: opt.length && opt[0][0] < rest.length ? opt[0][1] : null, all: opt.length && !opt[0][0] };
}
const WHYWEEK = { full: 'Full body each time, so every muscle is trained on every visit and a missed day costs little', ul: 'Upper and lower body take turns, so each gets two days off in between and still two turns a week', ppl: 'Push, pull and legs, so each workout has room for more exercises per muscle', mix: 'A mix, so every muscle still gets about two turns a week' };
/* Why an exercise is in there. */
function whyEx(n, k, C) {
  const i = infoOf(n), x = EX[n] || S0, up = x.m.find(m => C.up.includes(m)); if (C.must.includes(n)) return 'you asked for it';
  if (!k && HEAVY[i.pat]) return 'main lift, first while you\'re fresh'; if (up) return `extra for your ${mname(up)}`;
  return { ext: 'the front of the thigh that squats miss', legcurl: 'squats don\'t grow hamstrings', hinge: 'hamstrings and glutes', calf: i.part === 'gastro' ? 'standing works the big calf muscle' : '', incline: 'upper chest', pull: 'back width', row: 'back thickness', tri: i.part === 'long' ? 'long head, which pressing misses' : '', side: 'shoulder width', rear: 'back of the shoulder' }[i.pat] || '';
}

/* ---------- what he writes ----------
   "I love deadlifts but I hate lunges and my shoulder hurts, want bigger arms": pulled apart into wishes, no AI. */
const LIFTWORDS = [['front squats?', 'Front squat'], ['(?:bulgarians?|split squats?)', 'Bulgarian split squat|Split squat'], ['hack squats?', 'Hack squat'], ['goblets?(?: squats?)?', 'Goblet squat'], ['squats?|squatting', 'Barbell squat|Leg press|Hack squat|Goblet squat|Body-weight squat', /squat/i], ['leg press(?:es)?', 'Leg press'], ['lunges?', 'Lunge', /^(Lunge|Split squat|Bulgarian|Step-up)/], ['step ?ups?', 'Step-up'], ['leg extensions?', 'Leg extension'],
  ['(?:rdls?|romanian(?: deadlifts?)?)', 'Romanian deadlift|Dumbbell Romanian deadlift'], ['sumo(?: deadlifts?)?', 'Sumo deadlift'], ['dead ?lifts?|deadlifting', 'Deadlift|Romanian deadlift|Dumbbell Romanian deadlift', /^(Deadlift|Sumo)/], ['hip thrusts?', 'Hip thrust'], ['(?:leg|hamstring) curls?', 'Leg curl|Sliding leg curl'], ['calf raises?', 'Calf raise|Single-leg calf raise', /calf raise/i],
  ['incline(?: bench| press| dumbbell)*', 'Incline dumbbell press|Incline bench press', /^Incline/], ['dumbbell (?:bench|press)(?: press)?', 'Dumbbell bench press'], ['bench(?:ing)?(?: press(?:es)?)?', 'Bench press|Dumbbell bench press', /bench press/i], ['push ?ups?|press ?ups?', 'Push-up', /push-up/i], ['dips?', 'Dip'], ['(?:rear|reverse)(?: delts?)? (?:fl(?:y|ies|yes)|raises?)', 'Rear delt fly'], ['fl(?:y|ies|yes)', 'Cable fly|Pec deck', /fly|Pec/],
  ['(?:overhead|shoulder|military) press(?:es)?|ohp', 'Overhead press|Dumbbell shoulder press', /(Overhead press|shoulder press|Arnold)/], ['(?:lat(?:eral)?|side) raises?', 'Lateral raise', /lateral raise/i], ['face pulls?', 'Face pull'], ['pull ?ups?', 'Pull-up'], ['chin ?ups?', 'Chin-up'], ['(?:lat )?pull ?downs?', 'Lat pulldown'], ['(?:barbell|bent ?over) rows?', 'Barbell row'], ['rows?|rowing', 'Seated cable row|Chest-supported row|One-arm dumbbell row|Barbell row|Table row', / row$/],
  ['hammer curls?', 'Hammer curl'], ['(?:bicep |biceps |barbell |dumbbell )?curls?', 'Dumbbell curl|Barbell curl', /^(Dumbbell|Barbell|Cable|Hammer|Preacher) curl/], ['skull ?crushers?', 'Skull crusher'], ['push ?downs?', 'Cable pushdown'], ['ab wheel', 'Ab wheel']].map(([r, l, f]) => [new RegExp(`\\b(?:${r})\\b`), l.split('|'), f]);
const BODYWORDS = [['rear delts?', ['rear']], ['(?:side delts?|shoulders?|delts?)', ['side']], ['front delts?', ['front']], ['chest|pecs?', ['chest']], ['back|lats?', ['back']], ['arms?', ['biceps', 'triceps']], ['biceps?', ['biceps']], ['triceps?', ['triceps']], ['legs?|thighs?', ['quads', 'hamstrings']], ['quads?', ['quads']], ['hamstrings?|hams?', ['hamstrings']], ['glutes?|bum|butt', ['glutes']], ['calf|calves', ['calves']], ['abs?|core|six ?pack|stomach', ['core']]].map(([r, m]) => [new RegExp(`\\b(?:${r})\\b`), m]);
const KITWORDS = [['barbells?', 'bar'], ['(?:squat )?rack', 'rack'], ['bench', 'bench'], ['dumbbells?', 'db'], ['pull ?up bar', 'pull'], ['dip bars?', 'dip'], ['cables?(?: machine)?', 'cable'], ['kettlebells?', 'kb'], ['ab wheel', 'wheel'], ['leg press(?: machine)?', 'legpress'], ['leg (?:curl|extension)(?: machine)?', 'legs'], ['machines?', 'machine']].map(([r, k]) => [new RegExp(`\\b(?:${r})\\b`), k]);
const SORE = { shoulder: [/^(Overhead press|Dumbbell shoulder|Machine shoulder|Dip$|Bench press|Incline bench|Pike|Dumbbell pullover|Arnold)/, 'shoulder'], knee: [/^(Lunge|Leg extension|Split squat|Bulgarian|Step-up|Front squat|Hack)/, 'knee'], back: [/^(Deadlift|Sumo|Barbell row|Barbell squat|Front squat|Romanian|Dumbbell Romanian|Overhead press|T-bar|Kettlebell)/, 'lower back'], elbow: [/^(Skull|Overhead triceps|Chin-up|Close-grip|Barbell curl|Dip$)/, 'elbow'], wrist: [/^(Barbell curl|Front squat|Push-up|Close-grip|Bench press)/, 'wrist'] };
function hear(text) {
  const o = { must: [], no: [], up: [], skip: [], less: [], lack: [], sore: [], said: [], mins: null, days: null, goal: null, style: null, ss: null }, add = (k, l) => l.forEach(x => { if (!o[k].includes(x)) o[k].push(x); }); let s = ' ' + plain(text || '').replace(/[’']/g, '').replace(/-/g, ' ').replace(/\s+/g, ' ') + ' ';
  const num = { one: 1, two: 2, twice: 2, three: 3, four: 4, five: 5, six: 6 }, N = x => num[x] || +x; let m;
  if (m = /\b(\d{2,3}) ?(?:minutes?|mins?)\b/.exec(s)) o.mins = clamp(+m[1], 20, 120); else if (/\bhour and a half\b/.test(s)) o.mins = 90; else if (/\b(?:an|one|1) hour\b/.test(s)) o.mins = 60; else if (/\bhalf an hour\b/.test(s)) o.mins = 30;
  if (m = /\b(\d|one|two|three|four|five|six) (?:days?|times|workouts?|sessions?)\b|\b(twice)\b/.exec(s)) o.days = clamp(N(m[1] || m[2]), 1, 6);
  if (/\bfull body\b/.test(s)) o.style = 'full'; else if (/\bupper(?: and)? lower\b/.test(s)) o.style = 'ul'; else if (/\bpush(?: and)? pull\b|\bppl\b/.test(s)) o.style = 'ppl'; s = s.replace(/\bfull body\b|\bupper(?: and)? lower(?: body)?\b|\bpush(?: and)? pull(?: and)?(?: legs?)?\b/g, ' ');
  if (/\bsuper ?sets?\b|\bsupersett\w*/.test(s)) { o.ss = !/\b(no|not|dont|hate|avoid|without|skip|never)\b[^.,;]{0,25}\bsuper ?set/.test(s); s = s.replace(/\b(?:(?:no|avoid|without|skip) )?super ?set(?:s|ted|ting)?\b/g, ' '); }
  const str = /\b(stronger|strength)\b/.test(s), size = /\b(bigger|size|muscles?|mass|hypertrophy)\b/.test(s); if (str || size) o.goal = str && size ? 'both' : str ? 'strong' : /\b(bigger|more|grow)\b[^.,]*\b(chest|back|arms?|legs?|shoulders?|biceps?|triceps?|glutes?|calves|quads?|abs)\b/.test(s) ? null : 'size';
  const parts = s.split(/[.,;!?\n]| but | because | also | except | (?=(?:and )?(?:i|id|im) (?:really |also |just |still )?(?:want|love|like|hate|dont|do not|cant|cannot|need|enjoy|prefer|have|am|would))| (?=(?:and )?my (?:\w+ ){1,2}(?:hurts?|is|are|feels?|gets?))| and (?=(?:no|not|dont|avoid|skip|more|bigger|without|keep|want|focus|less|please)\b)/);
  for (let c of parts) {
    const pain = /\b(hurts?|sore|pain|painful|injur\w*|bad|dodgy|aches?|aching|problems?|issues?)\b/.test(c), neg = pain || /\b(no|not|dont|hate|avoid|without|cant|cannot|never|skip|except|dislike|less|remove|leave out)\b/.test(c), lacks = /\b(dont have|do not have|no access|havent got|without|have no|theres no|no)\b/.test(c) && !/\b(like|do|want)\b/.test(c.replace(/\bdo not have\b/, '')), more = /\b(bigger|more|grow|bring up|focus|weak|lagging|behind|wider|priority|improve|build|better|want)\b/.test(c);
    if (pain) { const j = Object.keys(SORE).filter(k => new RegExp(`\\b${k}s?\\b`).test(c)); if (j.length) { add('sore', j.map(k => SORE[k][1])); j.forEach(k => add('no', Object.keys(EX).filter(n => SORE[k][0].test(n)))); continue; } }
    if (lacks) { let hit = 0; for (const [r, k] of KITWORDS) if (r.test(c) && !(k === 'bench' && /press/.test(c)) && !(['legpress', 'legs'].includes(k) && !/have|machine|access/.test(c)) && !(k === 'machine' && hit)) { if (k === 'bar' && /\b(row|curl)/.test(c)) continue; add('lack', [k]); c = c.replace(r, ' '); hit = 1; } if (hit) continue; }
    for (const [r, l, f] of LIFTWORDS) { let g = 0; while (r.test(c) && g++ < 3) { const word = r.exec(c)[0]; c = c.replace(r, ' '); if (neg) add('said', [word]); if (neg) add('no', f ? Object.keys(EX).filter(n => f.test(n)) : l); else add('must', [l.join('|')]); } }
    for (const [r, ms] of BODYWORDS) if (r.test(c)) { c = c.replace(r, ' '); if (/\b(less|not (?:too|so|that) (?:much|many)|a bit of|minimal|just a little)\b/.test(c)) add('less', ms); else if (neg && !/\b(weak|lagging|behind)\b/.test(c)) add('skip', ms); else if (more || /\b(weak|lagging|behind)\b/.test(c)) add('up', ms.filter(m => LAND[m])); }
  }
  o.up = o.up.slice(0, 3); o.skip = o.skip.filter(m => !o.up.includes(m)); return o;
}
/* What he wrote, in the app's own words, so he sees what was understood. */
function heard(o) {
  const l = [], names = k => o[k].map(x => x.split('|')[0].toLowerCase()), few = a => a.length > 4 ? listOf(a.slice(0, 3)) + ` and ${a.length - 3} more` : listOf(a);
  if (o.must.length) l.push(`Keep ${few(names('must'))}`); if (o.sore.length) l.push(`Go easy on your ${listOf(o.sore)}`); if (o.said.length) l.push(`Leave out ${few(o.said)}`);
  if (o.up.length) l.push(`More for ${listOf(o.up.map(mname))}`); if (o.skip.length) l.push(`Nothing for ${listOf(o.skip.map(mname))}`); if (o.less.length) l.push(`Less for ${listOf(o.less.map(mname))}`); if (o.lack.length) l.push(`Without: ${listOf(o.lack.map(k => KIT[k].toLowerCase()))}`);
  if (o.mins) l.push(`${o.mins} minutes at most`); if (o.days) l.push(`${o.days} days a week`); if (o.goal) l.push({ both: 'Size and strength', size: 'Size first', strong: 'Strength first' }[o.goal]); if (o.ss != null) l.push(o.ss ? 'Supersets where they fit' : 'No supersets'); if (o.style) l.push({ full: 'Full body', ul: 'Upper and lower', ppl: 'Push, pull, legs' }[o.style]); return l;
}
/* The form and his words together. His words win. */
function planFrom(S, f) {
  const o = hear(f.note), T = { days: o.days || +f.days, mins: o.mins || +f.mins, kit: f.kit, level: f.level === 'some' ? 'some' : 'new', ...(f.level === 'back' ? { back: 1 } : {}), goal: o.goal || f.goal, up: o.up.length ? o.up : [...(f.up || [])], note: f.note || '' }; for (const k of ['no', 'skip', 'less', 'lack']) if (o[k].length) T[k] = o[k]; if (o.style) T.style = o.style; if (o.ss === false) T.ss = false;
  const S2 = f.kit === 'home' ? { ...S, home: f.have } : S, C = wishes(S2, T); T.must = o.must.map(l => l.split('|').find(n => usable(n, C))).filter(Boolean); if (!T.must.length) delete T.must; return T;
}
return { weekFor: build, advice, wishes, aimSets, wayOut, whyEx, WHYWEEK, styleOf, hear, heard, planFrom, TIMES, GOALS, facts, dose, infoOf, pairOk };
})();
