/* The guiding coach: the look he picks becomes three things that can be measured (how lean, how much muscle, shoulders against waist).
   From those it picks a phase, sets food and training for it, checks the signs that it works, and says ONE next step with the reason.
   rule: true marks a rule of thumb: sensible, but no study settled it. */
const LOOKS = {
  warrior: { n: 'Warrior', s: 'Lean and defined, athletic rather than big', bf: [10, 13], turn: 16, ffmi: [20, 22], swr: 1.5, up: ['side', 'back', 'core'], reps: '6 to 12 on big lifts, 10 to 20 on small ones' },
  greek: { n: 'Greek god', s: 'Full chest, wide shoulders, small waist', bf: [12, 16], turn: 20, ffmi: [22, 24], swr: 1.6, up: ['side', 'chest', 'back'], reps: '6 to 12 on big lifts, 10 to 20 on small ones' },
  hero: { n: 'Superhero', s: 'As much muscle as you can build, and lean. Takes years', bf: [10, 14], turn: 19, ffmi: [24, 26], swr: 1.6, up: ['side', 'back', 'quads'], reps: '6 to 12 on big lifts, 10 to 20 on small ones' },
  strong: { n: 'Strongest', s: 'The weight on the bar comes first, looks second', bf: [14, 20], turn: 24, ffmi: [22, 26], swr: null, up: ['quads', 'back', 'chest'], reps: '3 to 6 on big lifts, 6 to 12 on the rest' }
};
const PHASE = { lean: { n: 'Lean out', goal: 'lose' }, hold: { n: 'Hold steady', goal: 'keep' }, build: { n: 'Build', goal: 'build' } };
const MIRROR = [['11', 'Clear abs'], ['15', 'A hint of abs'], ['19', 'Flat, no abs'], ['24', 'Soft belly'], ['30', 'Belly sticks out']];
Object.assign(SRC, {
  navy: ['US Navy tape method', 'https://apps.dtic.mil/sti/pdfs/ADA370158.pdf'],
  ffmi: ['Kouri 1995, 157 lifters', 'https://pubmed.ncbi.nlm.nih.gov/7496846/'],
  shape: ['Xia 2025, 283 raters', 'https://doi.org/10.1016/j.paid.2025.113240'],
  offseason: ['Iraki 2019, review', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6680710'],
  gap: ['Murphy 2022, energy deficit and muscle', 'https://pubmed.ncbi.nlm.nih.gov/34623696/'],
  back: ['Halonen 2024, 10-week break', 'https://pubmed.ncbi.nlm.nih.gov/39364857/']
});
const lookOf = S => { const l = LOOKS[S.profile.aim.look]; return S.profile.sex === 'f' ? { ...l, bf: l.bf.map(v => v + 9), turn: l.turn + 9, ffmi: l.ffmi.map(v => v - 4), swr: null } : l; };
const weeksIn = (S, today) => Math.max(0, (dayNo(today) - dayNo(S.profile.aim.since)) / 7);

/* Body fat from the tape (Navy formula: waist and neck, for women hips too), or from the mirror until there is one. Good to about 4 points either way. */
function tapeFat(p, z) {
  const i = v => v / 2.54, L = Math.log10; if (!z.waist || !z.neck || z.waist - z.neck < 15 || p.sex === 'f' && !z.hips) return null;
  return clamp(p.sex === 'f' ? 163.205 * L(i(z.waist + z.hips - z.neck)) - 97.684 * L(i(p.height)) - 78.387 : 86.01 * L(i(z.waist - z.neck)) - 70.041 * L(i(p.height)) + 36.76, 4, 60);
}
function sizeAt(S, k, today) { const l = sizesOf(S, k).filter(x => x.d <= today); return l[l.length - 1]; }
function bodyNow(S, today) {
  const p = S.profile, a = p.aim, w = sizeAt(S, 'waist', today), g = k => (sizeAt(S, k, today) || {}).v, kg = currentWeight(S, today), tape = w && tapeFat(p, { waist: w.v, neck: g('neck'), hips: g('hips') });
  const m0 = a && a.mirror ? +a.mirror + (p.sex === 'f' ? 8 : 0) : null, kg0 = a && a.mkg || kg;      // no tape: the mirror, moved along with his weight, about 80% of a change being fat
  const bf = tape != null ? tape : m0 == null ? null : clamp((kg0 * m0 / 100 + 0.8 * (kg - kg0)) / kg * 100, 4, 60), sh = g('shoulders');
  return { kg, bf, pm: 4, how: tape != null ? 'tape' : bf != null ? 'mirror' : null, d: tape != null ? w.d : a && a.d, lean: bf == null ? null : kg * (1 - bf / 100), ffmi: bf == null ? null : kg * (1 - bf / 100) / (p.height / 100) ** 2, swr: sh && w ? sh / w.v : null };
}
/* Which phase fits, from how lean he is now. */
function pickPhase(S, bf) {
  const a = S.profile.aim, L = lookOf(S); if (a.first === 'lean' || a.first === 'build') return a.first;
  if (bf == null) return 'hold'; if (bf > L.turn) return 'lean';
  if (bf > L.bf[1]) return a.off === 'long' || a.years === 'new' ? 'hold' : a.look === 'warrior' ? 'lean' : 'build';
  return 'build';
}
function paceFor(S, phase, bf) { const a = S.profile.aim, f = S.profile.sex === 'f' ? 9 : 0; return phase === 'lean' ? bf > 25 + f ? 'fast' : bf > 16 + f ? 'normal' : 'slow' : phase === 'build' ? a.years === 'new' || a.off === 'long' ? 'fast' : a.years === 'vet' ? 'slow' : 'normal' : 'normal'; }
function startPhase(S, phase, today) {
  const a = S.profile.aim, b = bodyNow(S, today); Object.assign(a, { phase, since: today, kg: r1(b.kg), bf: b.bf == null ? null : r1(b.bf), later: null }); if (a.past) a.first = null; a.past = 1;
  S.profile.goal = PHASE[phase].goal; S.profile.pace = paceFor(S, phase, b.bf); review(S, today);
}
/* When a phase has done its job. Returns the next one with the reason, or null. */
function nextPhase(S, today) {
  const a = S.profile.aim, L = lookOf(S), b = bodyNow(S, today), w = weeksIn(S, today), fresh = b.how === 'tape' && dayNo(today) - dayNo(b.d) <= 21, mid = (L.bf[0] + L.bf[1]) / 2;
  if (a.phase === 'lean') {
    if (fresh && w >= 3 && b.bf <= mid) return { to: 'hold', why: `Your tape says about ${Math.round(b.bf)}% body fat, which is where you wanted to be. Two weeks at normal calories first lets your energy and training recover, then you build.` };
    if (w >= 16) return { to: 'hold', why: `You have been eating less for ${Math.floor(w)} weeks. Two weeks at normal calories makes the next stretch easier to keep up.` };
  }
  if (a.phase === 'hold') {
    const recomp = a.recomp && w < 12; if (w < 2 || recomp || !fresh && w < 3 || b.bf == null) return null; const to = pickPhase({ ...S, profile: { ...S.profile, aim: { ...a, first: null, off: 'no', years: a.years === 'new' ? 'some' : a.years } } }, b.bf);
    return { to, why: to === 'lean' ? `At about ${Math.round(b.bf)}% body fat there is still some to lose before building pays off.` : `At about ${Math.round(b.bf)}% body fat you are lean enough to build. A small surplus gives most of the muscle with little fat.` };
  }
  if (a.phase === 'build' && fresh && w >= 8 && b.bf > L.turn) return { to: 'lean', why: `You gained ${r1(Math.max(0, b.kg - a.kg))} kg and your tape now says about ${Math.round(b.bf)}% body fat. A shorter lean phase shows the muscle you built.` };
  return null;
}

/* Weekly sets for a muscle: more for the ones he wants to bring up, gentle after a long break. */
const RAMP = [0.5, 0.65, 0.8, 0.9];
const rampOf = (S, today) => { const a = S.profile.aim, w = Math.floor((dayNo(today) - dayNo(a.d)) / 7); return a.off === 'long' && w < 4 ? RAMP[w] : a.off === 'some' && w < 2 ? RAMP[w + 1] : 1; };
function setsFor(S, m, today) {
  const z = zone({ m, sets: 0, direct: 0, days: 2 }, S.train && S.train.level), a = S.profile.aim, k = rampOf(S, today), up = a.up.includes(m); if (!z) return null;
  const mid = (z.lo + z.hi) / 2, r = up ? a.phase === 'build' ? [mid, z.hi] : [z.lo, mid] : [z.mev, z.lo]; return r.map(v => Math.max(1, Math.round(v * k)));
}

/* ---------- is it working? ---------- */
const SIGN = { ok: 1, watch: 1, none: 1 };
function signals(S, today) {
  const a = S.profile.aim, ph = a.phase, plan = planFor(S, today), b = burn(S, today), out = {}, from = addDays(today, -28), rate = RATES[plan.goal][S.profile.pace] * 100;
  const put = (k, n, is, t, x = {}) => out[k] = { k, n, is, t, ...x };
  if (b.own == null) put('weight', 'Weight', 'none', `Needs ${NEED.weigh} weigh-ins and ${NEED.food} full food days over ${NEED.span} days`);
  else { const pc = b.perWeek / b.kg * 100, ok = ph === 'lean' ? pc <= rate + 0.2 && pc >= -1.05 : ph === 'build' ? pc >= 0.03 && pc <= Math.max(0.45, rate + 0.15) : Math.abs(pc) <= 0.25; put('weight', 'Weight', ok ? 'ok' : 'watch', `${b.perWeek > 0 ? '+' : ''}${b.perWeek.toFixed(2)} kg a week${rate ? `, aiming for about ${(rate * b.kg / 100).toFixed(1)}` : ', aiming to stay level'}`, { pc }); }
  const w = sizesOf(S, 'waist').filter(x => x.d <= today), z = w[w.length - 1], o = z && [...w].reverse().find(x => z.x - x.x >= 21), T = trend(S), at = x => T.filter(t => Math.abs(t.x - x) <= 10).sort((p, q) => Math.abs(p.x - x) - Math.abs(q.x - x))[0];
  if (!z) put('waist', 'Waist', 'none', 'Not measured yet'); else if (!o) put('waist', 'Waist', 'none', `${nf(z.v, 1)} cm. Measure again after ${sayDay(addDays(z.d, 21))}`);
  else { const dw = r1(z.v - o.v), p = at(o.x), q = at(z.x), dk = p && q ? q.t - p.t : null, per = dk > 0.5 ? dw / dk : null, bad = ph === 'lean' ? dw > -0.3 : ph === 'build' ? dw >= 1.5 && (per == null || per > 1.1) : dw >= 1; put('waist', 'Waist', bad ? 'watch' : 'ok', `${dw > 0 ? '+' : ''}${dw} cm in ${Math.round((z.x - o.x) / 7)} weeks${dk == null ? '' : `, weight ${dk > 0 ? '+' : ''}${r1(dk)} kg`}`, { dw, dk, old: dayNo(today) - z.x }); }
  const L = liftNames(S).slice(0, 8).map(n => { const h = liftHistory(S, n).filter(p => p.d <= today), l = h.filter(p => p.d >= addDays(today, -42)); return l.length >= 3 ? { n, up: (l[l.length - 1].t / l[0].t - 1) * 100 } : null; }).filter(Boolean).sort((p, q) => p.up - q.up);
  if (L.length < 2) put('lifts', 'Strength', 'none', 'Needs 3 sessions of at least 2 lifts'); else { const m = L[Math.floor(L.length / 2)].up; put('lifts', 'Strength', m >= (ph === 'build' ? 0.5 : -2) ? 'ok' : 'watch', `${m > 0 ? '+' : ''}${r1(m)}% on your typical lift in 6 weeks`, { m, worst: L[0] }); }
  const first = S.workouts.reduce((q, x) => x.d < q ? x.d : q, today), days = S.train ? routine(S.train).length : 0, span = Math.min(28, dayNo(today) - dayNo(first)), did = S.workouts.filter(x => x.d >= from && x.d < today).length, last = S.workouts.reduce((q, x) => x.d > q ? x.d : q, '');
  if (!S.train || !S.workouts.length || span < 7) put('train', 'Training', 'none', S.train ? 'Starts counting after your first week' : 'No plan yet'); else { const want = Math.round(days * span / 7); put('train', 'Training', did >= want * 0.75 ? 'ok' : 'watch', `${did} of ${want} planned workouts in ${Math.round(span / 7)} weeks`, { did, want, share: did / want, gap: dayNo(today) - dayNo(last), days }); }
  const D = fullDays(S, addDays(today, -14), addDays(today, -1)); if (D.length < 4) put('food', 'Protein', 'none', `${D.length} full food ${D.length === 1 ? 'day' : 'days'} in 2 weeks, needs 4`); else { const p = avg(D, d => d.p); put('food', 'Protein', p >= plan.p * 0.9 ? 'ok' : 'watch', `${Math.round(p)} g a day, target ${plan.p} g`, { p }); }
  return out;
}
const sayDay = d => new Date(dayNo(d) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });

/* The one thing to do now. The first that applies wins: safety, then missing facts, then habits, then fine-tuning. */
function* steps(S, today) {
  const a = S.profile.aim, L = lookOf(S), s = signals(S, today), b = bodyNow(S, today), plan = planFor(S, today), ph = a.phase, step = (k, t, why, act, x = {}) => ({ k, t, why, act, ...x }), slower = { fast: 'normal', normal: 'slow' }[S.profile.pace], w = weeksIn(S, today);
  if (ph === 'lean' && bmi(S.profile, b.kg) < 19) yield step('thin', 'Stop leaning out', 'Your weight is already low for your height. Losing more would mostly cost muscle.', ['Switch to building', 'phase', 'build']);
  if (ph === 'lean' && s.weight.pc < -1.05) yield step('fast', 'Eat up to your full target', `You are losing ${Math.abs(r1(s.weight.pc))}% of your weight a week. Above about 1% you risk losing muscle too.`, slower && ['Slow it down', 'gpace', slower], { src: 'gap' });
  if (S.train && a.off !== 'no' && !S.workouts.some(x => x.d >= a.d)) yield step('first', 'Do your first session back', `I start you with ${a.off === 'long' ? 'half' : 'about two thirds of'} the sets in your plan. Pick weights that feel easy. Muscle you had before comes back much faster than it took to build, so there is no need to rush and get sore.`, ['Open training', 'tab', 'train'], { src: 'back' });
  if (b.bf == null || b.how === 'mirror') { if (b.bf == null || dayNo(today) - dayNo(a.d) < 14) yield step('tape', 'Measure your waist and neck', 'The scales can\'t tell fat from muscle, the tape can. Two minutes now makes everything after this more accurate.', ['Measure now', 'size', today], { src: 'navy', later: 1 }); }
  if (S.train && s.train.gap >= 10) { const r = s.train.gap > 21; yield step('back', 'Do one short session', `Your last one was ${s.train.gap} days ago. ${r ? 'Your weights start about 10% lighter by themselves, and what you lost comes back faster than it took to build.' : 'You have lost next to nothing yet. Two sets of the big lifts is enough to get going.'}`, ['Open training', 'tab', 'train'], { src: 'back' }); }
  if (S.train && s.train.is === 'watch' && s.train.share < 0.65 && s.train.want >= 6) { const real = Math.max(2, Math.round(s.train.did / s.train.want * s.train.days)); if (real < s.train.days) yield step('days', `Switch to ${real} workouts a week`, `Your plan has ${s.train.days} and you managed about ${real}. ${real} full sessions you really do beat ${s.train.days} you half do, and every muscle still gets its turn.`, ['Change my plan', 'plan', ''], { src: 'acsm', later: 1 }); }
  if (ph === 'lean' && s.lifts.is === 'watch' && slower) yield step('drop', 'Lose weight a bit slower', `Your typical lift is down ${Math.abs(r1(s.lifts.m))}% in 6 weeks. Holding your strength is the best sign you're losing fat and not muscle.`, ['Slow it down', 'gpace', slower], { src: 'gap', later: 1 });
  if (ph === 'build' && s.waist.is === 'watch' && s.waist.dk > 0 && (slower || b.bf > L.bf[1])) yield step('waist', 'Eat a little less', `Your waist grew ${s.waist.dw} cm while you gained ${r1(s.waist.dk)} kg, so a good part of it is fat. Muscle won't come faster from more food.`, slower ? ['Lower my calories', 'gpace', slower] : ['Lean out instead', 'phase', 'lean'], { src: 'surplus', later: 1 });
  const n = nextPhase(S, today); if (n) yield step('phase', n.to === ph ? 'Carry on' : `Time to ${PHASE[n.to].n.toLowerCase()}`, n.why, [`Start: ${PHASE[n.to].n.toLowerCase()}`, 'phase', n.to], { rule: true, later: 1 });
  if (s.food.is === 'none' && w >= 1) yield step('log', 'Log four full days of food', 'Without them I\'m guessing your calories from a formula, and that can be a few hundred off.', ['Add food', 'tab', 'today'], { later: 1 });
  if (s.food.is === 'watch') yield step('protein', `Eat ${r5(plan.p - s.food.p)} g more protein a day`, `You average ${Math.round(s.food.p)} g and ${plan.p} g suits this phase. ${ph === 'lean' ? 'It protects your muscle while you eat less.' : 'It is what new muscle is made from.'}`, ['See what fits', 'tab', 'macros'], { src: ph === 'lean' ? 'deficit' : 'morton', later: 1 });
  if (s.weight.is === 'watch' && w >= 3) { const lo = ph === 'lean'; if (ph !== 'hold') yield step('stuck', lo ? 'Give it one honest week' : s.weight.pc < 0.03 ? 'Eat your full target every day' : 'Ease off the extra food', lo ? `Your weight moved ${s.weight.t.split(',')[0]}. Log everything for 7 days, oils and drinks too. If it still doesn't move, your target goes down by itself at the next check.` : s.weight.pc < 0.03 ? 'Your weight isn\'t going up, and muscle grows better with a small surplus. Your target rises by itself at the next check.' : `You gain ${r1(b.kg * s.weight.pc / 100)} kg a week. Faster than this mostly adds fat, so your target comes down at the next check.`, ['Open today', 'tab', 'today'], { src: lo ? 'gap' : 'surplus', later: 1 }); }
  if (S.train && rampOf(S, today) === 1 && !(a.added && dayNo(today) - dayNo(a.added) < 14)) {
    const R = routine(S.train), v = planVolume(R), l = a.up.map(m => ({ m, has: v.find(x => x.m === m).direct, t: setsFor(S, m, today) })).filter(x => x.t && x.has < x.t[0]).sort((p, q) => p.has / p.t[0] - q.has / q.t[0])[0];
    if (l) {
      const add = Math.min(4, l.t[0] - l.has), T = JSON.parse(JSON.stringify({ ...S.train, custom: R })), got = addSets({ ...S, train: T }, l.m, add), v2 = planVolume(T.custom), now = v2.find(x => x.m === l.m).direct - l.has, less = v.filter(x => x.m !== l.m && (v2.find(q => q.m === x.m) || { direct: 0 }).direct < x.direct).map(x => mname(x.m));
      if (now >= 1) yield step('sets', `Add ${now} ${now === 1 ? 'set' : 'sets'} for ${mname(l.m)}`, `You want to bring them up. Your plan has ${l.has} sets a week, and ${l.t[0]} to ${l.t[1]} is where muscles you focus on grow best.${less.length ? ` To keep your sessions short, ${listAnd(less)} ${less.length > 1 ? 'give' : /s$/.test(less[0]) ? 'give' : 'gives'} up a little and still ${less.length > 1 || /s$/.test(less[0]) ? 'get' : 'gets'} enough.` : ' A few at a time, so you can recover.'}`, ['Change my plan', 'addsets', l.m + ':' + add], { src: 'sets', later: 1 });
      else if (S.train.days < 5 && s.train.share >= 0.85) yield step('day', `Train ${S.train.days + 1} days a week`, `Your sessions are full and ${mname(l.m)} still ${/s$/.test(mname(l.m)) ? 'get' : 'gets'} ${l.has} sets instead of ${l.t[0]}. One more day fits them in. If you can't, stay as you are, it still works, only slower.`, ['Change my plan', 'plan', ''], { rule: true, later: 1 });
    }
  }
  if (b.how === 'mirror') yield step('tape', 'Measure your waist and neck', 'I\'m still going by what you saw in the mirror. Two minutes with a tape makes this much more accurate.', ['Measure now', 'size', today], { src: 'navy', later: 1 });
  if (s.waist.old >= 28) yield step('again', 'Measure your waist again', 'It has been four weeks. The tape shows whether the plan does what it should.', ['Measure now', 'size', today], { later: 1 });
  if (b.bf != null && b.bf <= L.bf[1] && b.ffmi >= L.ffmi[0] && a.look !== 'hero' && a.look !== 'strong') yield step('there', `You've got the ${L.n} look`, 'Lean enough and enough muscle for your height. You can stay here, or go for more size.', ['Pick what\'s next', 'aim', ''], { rule: true, later: 1 });
  yield step('go', 'Keep going', ph === 'lean' ? 'Weight and strength are doing what they should. Nothing to change.' : ph === 'build' ? 'You are growing at a good speed. Try to add a rep or a little weight each session.' : 'Eat around your target and push your training.', null);
}
const nextStep = (S, today) => { const L = S.profile.aim.later || {}; for (const x of steps(S, today)) if (!(x.later && L[x.k] > today)) return x; };
/* How long this phase may take, as a range, because the tape isn't exact. */
function phaseWeeks(S, today) {
  const a = S.profile.aim, L = lookOf(S), b = bodyNow(S, today), rate = Math.abs(RATES[PHASE[a.phase].goal][S.profile.pace]); if (a.phase === 'hold') return a.recomp ? [12, 12] : [2, 2]; if (b.bf == null || a.bf == null) return null;
  if (a.phase === 'build') return [16, 32];
  const lean = a.kg * (1 - a.bf / 100), go = f => Math.max(0, a.kg - lean / (1 - f / 100)) / (a.kg * rate), m = (L.bf[0] + L.bf[1]) / 2, w = go(m); return [Math.max(4, Math.round(w * 0.8)), Math.max(6, Math.round(w * 1.3))];
}
/* A session stays around an hour and a quarter at most. */
const LONGEST = 80, roomFor = (d, m) => minutes(d) <= LONGEST - 6 && sum(d.ex, e => (EX[e.n] || S0).m.includes(m) ? e.sets : 0) < SESSION_MAX;
/* Puts extra sets for one muscle in his plan: on an exercise that has room, or a new one on the day that lacks it. */
function addSets(S, m, n) {
  const R = S.train.custom || (S.train.custom = JSON.parse(JSON.stringify(routine(S.train)))), have = S.home && S.place === 'home' ? S.home : null, out = [], up = S.profile.aim.up;
  const inW = (w, m) => sum(w.ex, e => (EX[e.n] || S0).m.includes(m) ? e.sets : 0), all = m => sum(R, w => inW(w, m)), floor = q => (zone({ m: q, sets: 0, direct: 0, days: 2 }, S.train.level) || { mev: 0 }).mev;
  const give = w => {      // one set less for something that has plenty, never for a muscle he wants to bring up
    const c = w.ex.filter(e => e.sets > 2 && (EX[e.n] || S0).m.length && (EX[e.n] || S0).m.every(q => !up.includes(q) && all(q) > Math.max(4, floor(q)))).sort((p, q) => all(EX[q.n].m[0]) - all(EX[p.n].m[0]))[0]; if (c) c.sets--; return !!c;
  };
  while (n > 0) {
    const days = R.filter(w => inW(w, m) < SESSION_MAX).sort((p, q) => inW(p, m) - inW(q, m) || minutes(p) - minutes(q));
    let w = days.find(w => roomFor(w, m)); if (!w) w = days.find(w => give(w)); if (!w) break;
    let e = w.ex.find(e => (EX[e.n] || S0).m[0] === m && e.sets < 5), k = 1;
    if (e) e.sets++; else { const used = w.ex.map(e => e.n), known = x => R.some(d => d.ex.some(e => e.n === x)) ? 1 : 0, c = Object.keys(EX).filter(x => EX[x].m[0] === m && !used.includes(x) && canDo(x, have)).sort((p, q) => known(q) - known(p) || EX[p].m.length - EX[q].m.length)[0]; if (!c) break; k = 2; e = { n: c, sets: 2, lo: EX[c].lo, hi: EX[c].hi }; w.ex.push(e); }
    n -= k; if (!out.includes(e.n)) out.push(e.n);
  }
  return out;
}
/* What the Today page shows: his next step, or the ordinary tips when there is nothing to change. */
const lead = (S, d) => { const n = S.profile.aim && nextStep(S, d); return n && n.k !== 'go' ? [{ t: n.t, b: n.why }] : coach(S, d); };
