/* The screens. Everything he types is saved on the phone straight away. */
{
const $ = s => document.querySelector(s), app = $('#app');
const h = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const nf = (x, d = 0) => Number(x).toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 });
const kg1 = x => Number(x).toFixed(1);
const val = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) && v >= 0 ? v : null; };
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const today = () => localDay();
const nice = (d, long) => { const n = dayNo(d) - dayNo(today()); return n === 0 ? 'Today' : n === -1 ? 'Yesterday' : new Date(dayNo(d) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: long ? 'long' : 'short' }); };
const EMPTY = () => ({ v: 1, theme: 'light', accent: 'blue', profile: null, foods: [], used: {}, log: [], weights: {}, days: {}, plans: [], train: null, workouts: [], draft: null });
const IC = {
  today: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', weight: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a6 6 0 0 1 8 0l-3 3h-2z"/>', train: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>', coach: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  code: '<path d="M4 6v12M8 6v12M11 6v12M15 6v12M17.5 6v12M20 6v12"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6V3M15 6V3"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>', fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 0-11z"/>', apple: '<path d="M12 8c-6-4-9 2-7 7 2 6 5 6 7 5 2 1 5 1 7-5 2-5-1-11-7-7zM12 8c0-3 1-4 3-5"/>', tick: '<path d="M5 12l5 5 9-10"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const icb = (a, n, lab, x = '') => `<button class="ic" data-a="${a}" aria-label="${lab}" ${x}>${ic(n)}</button>`;
const seg = (k, v, o) => `<div class="seg" role="group">${o.map(([i, t]) => `<button class="${i === v ? 'on' : ''}" aria-pressed="${i === v}" data-a="seg" data-k="${k}" data-v="${i}">${t}</button>`).join('')}</div>`;
const field = (id, lab, v, x = '') => `<label>${lab}<input id="${id}" value="${h(v ?? '')}" autocomplete="off" ${x}></label>`;
const num = (id, lab, v, x = '') => field(id, lab, v, 'inputmode="decimal" ' + x);

let S, tab = 'today', day, stack = [], F = {}, range = 90, seenDay;
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const mealNow = () => { const t = new Date().getHours(); return t < 11 ? 'Breakfast' : t < 16 ? 'Lunch' : t < 18 ? 'Snack' : 'Dinner'; };

function save() { Bridge.save(JSON.stringify(S)); }
function look() { document.documentElement.className = (S.theme === 'dark' ? 'dark ' : '') + (S.accent === 'green' ? 'green' : ''); Bridge.theme && Bridge.theme(S.theme === 'dark'); }
let toastT; function toast(t, undo) { $('#toast')?.remove(); const d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); d.remove(); save(); draw(); }; d.append(b); } document.body.append(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), undo ? 6000 : 3500); }
const open = (name, data = {}) => { stack.push({ name, data }); F = data; drawSheet(); };
const close = (n = 1) => { stack.splice(-n); F = stack.length ? stack[stack.length - 1].data : {}; draw(); };

/* ---------- drawing ---------- */
function draw() {
  if (!S.profile) { $('#nav').hidden = true; if (!stack.length) stack = [{ name: 'setup', data: F = { goal: 'lose', pace: 'normal', sex: null, activity: 'some' } }]; app.innerHTML = ''; return drawSheet(); }
  if (seenDay !== today()) { if (!day || day === seenDay) day = today(); seenDay = today(); }
  if (review(S, today())) save();
  $('#nav').hidden = false;
  $('#nav').innerHTML = '<div>' + [['today', 'Today'], ['weight', 'Weight'], ['train', 'Training'], ['coach', 'Coach']].map(([i, t]) => `<button data-a="tab" data-v="${i}" class="${i === tab ? 'on' : ''}" ${i === tab ? 'aria-current="page"' : ''} aria-label="${t}">${ic(i)}${i === tab ? t : ''}</button>`).join('') + '</div>';
  app.innerHTML = VIEW[tab](); after(app); drawSheet();
}
function drawSheet() {
  const top = stack[stack.length - 1]; let el = $('.sheet');
  if (!top) { el && el.remove(); return; }
  const same = el && el.dataset.n === top.name, y = same ? el.scrollTop : 0;
  if (!el) { el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); document.body.append(el); }
  el.dataset.n = top.name; el.innerHTML = '<div>' + SHEET[top.name](top.data) + '</div>'; el.scrollTop = y; after(el);
}
const head = (t, x = '') => `<div class="row">${icb('back', 'l', 'Back')}<h2 class="g">${t}</h2>${x}</div>`;
function after(el) { el.querySelectorAll('svg.ch').forEach(s => CHART[s.dataset.c](s)); if (el.querySelector('#rest')) tickRest(); }

const macroTile = (n, k, v, t) => `<div><small>${n}</small><b class="n">${Math.round(v)}</b><small class="n">of ${t} g</small><div class="bar"><i style="background:var(--${k});width:${Math.min(100, v / t * 100 || 0)}%"></i></div></div>`;
const tile = (i, c) => `<span class="tile ${c}">${ic(i)}</span>`;
const MEALIC = { Breakfast: ['sun', 'tc'], Lunch: ['fork', 'tf'], Dinner: ['pot', 'tp'], Snack: ['apple', 'ta'] };
function tipCard(t, more) { const s = t.src && SRC[t.src]; return `<section class="card"><h3>${h(t.t)}</h3><p>${h(t.b)}</p>${s ? `<p class="m">Based on <a href="${s[1]}" data-a="link" data-k="${t.src}" target="_blank" rel="noopener">${h(s[0])}</a></p>` : ''}${more || ''}</section>`; }

const VIEW = {
  today() {
    const p = planFor(S, day), L = dayLog(S, day), e = totals(L), left = p.k - e.k, now = day === today(), R = 41, C = 2 * Math.PI * R;
    const tips = now ? coach(S, day) : [], fits = now && new Date().getHours() >= 15 ? whatFits(S, day) : [], w = S.weights[day], part = (S.days[day] || {}).partial;
    return `<div class="row"><div class="g"><small>${new Date(dayNo(day) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${now ? 'Today' : nice(day) === 'Yesterday' ? 'Yesterday' : 'That day'}</h1></div>${icb('day', 'l', 'Day before', 'data-v="-1"')}${icb('day', 'r', 'Day after', `data-v="1" ${now ? 'disabled style="opacity:.25"' : ''}`)}${icb('settings', 'gear', 'Settings')}</div>
    <section class="card hero row"><div class="g"><small>Calories ${left < 0 ? 'over' : 'left'}</small><div class="big n">${nf(Math.abs(left))}</div><small class="n">${nf(e.k)} eaten of ${nf(p.k)}</small></div><div class="ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="${R}" fill="none" stroke="#ffffff38" stroke-width="10"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * clamp(e.k / p.k, 0, 1)} ${C}" transform="rotate(-90 48 48)" ${e.k ? '' : 'opacity="0"'}/></svg><b class="n">${Math.round(e.k / p.k * 100)}%</b></div></section>
    <div class="mac">${macroTile('Protein', 'p', e.p, p.p)}${macroTile('Carbs', 'c', e.c, p.c)}${macroTile('Fat', 'f', e.f, p.f)}</div>
    ${tips.length ? `<button class="card row" style="width:100%" data-a="tab" data-v="coach">${tile('coach', 'ta')}<span class="g"><h3>${h(tips[0].t)}</h3><small>${h(tips[0].b.split('. ')[0])}.</small></span><span class="ic" style="width:24px">${ic('r')}</span></button>` : ''}
    <section class="card"><button class="row" style="width:100%" data-a="weigh" data-d="${day}">${tile('weight', 'tf')}<span class="g"><h3>Weight</h3><small>${w ? 'Weighed ' + (now ? 'today' : 'that day') : 'Best in the morning, before eating'}</small></span><b class="n">${w ? kg1(w) + ' kg' : 'Add'}</b></button></section>
    ${fits.length ? `<section class="card"><h3>Fits what you have left</h3>${fits.map(x => `<button class="li" data-a="food" data-id="${h(x.food.id)}" data-g="${x.g}"><span class="g">${h(x.food.n)}<small>${amount(x.food, x.g)}</small></span><span class="n">${Math.round(x.p)} g protein<small style="text-align:right">${x.k} kcal</small></span></button>`).join('')}</section>` : ''}
    ${MEALS.map(m => { const l = L.filter(x => x.meal === m); return l.length ? `<section class="card"><div class="row">${tile(...MEALIC[m])}<h3 class="g">${m}</h3><span class="m n">${nf(sum(l, x => x.k))} kcal</span></div>${l.map(x => `<button class="li" data-a="entry" data-id="${x.id}"><span class="g">${h(x.n)}<small>${x.amt ? h(x.amt) : nf(x.g) + ' g'}</small></span><span class="n">${nf(x.k)}<small style="text-align:right">${Math.round(x.p)} g protein</small></span></button>`).join('')}</section>` : ''; }).join('')}
    ${!L.length ? `<section class="card"><h3>Nothing logged ${now ? 'yet' : 'that day'}</h3><p class="m">Tap Add food and type something like "2 eggs" or "80g oats".</p></section>` : `<button class="full m" style="text-align:center" data-a="partial">${part ? 'Marked as incomplete, so the coach skips this day. Undo?' : 'Didn\'t log everything? Mark this day as incomplete'}</button>`}
    <button class="pill main fab" data-a="add">${ic('plus').replace('<svg', '<svg width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"')}Add food</button>`;
  },
  weight() {
    const t = trend(S), l = t[t.length - 1], b = burn(S, today()), n = [...t].reverse().slice(0, 8), hv = b.have;
    const wk = t.filter(x => x.d >= addDays(today(), -28)), s = slope(wk);
    return `<h1>Weight</h1><section class="card night">${l ? `<div class="row sb wrap"><div><span class="big">${kg1(l.t)}</span> kg<br><small>your real weight, with daily swings removed</small></div>${s && wk[wk.length - 1].x - wk[0].x >= 10 ? `<span class="tag">${s.b * 7 > 0 ? 'Up' : 'Down'} ${Math.abs(s.b * 7).toFixed(2)} kg a week</span>` : ''}</div>` : '<h3>Add your first weigh-in</h3><p class="m">Two or three mornings a week is enough.</p>'}
    ${t.length > 1 ? `<svg class="ch" data-c="weight" role="img" aria-label="Weight over time"></svg><div class="tip" id="tip">Line: your trend. Dots: single weigh-ins.</div>${seg('range', String(range), [['30', '1 month'], ['90', '3 months'], ['9999', 'All']])}` : ''}
    <button class="pill main full" data-a="weigh" data-d="${today()}">${S.weights[today()] ? 'Change today\'s weight' : 'Add today\'s weight'}</button></section>
    <section class="card"><h2>Daily burn</h2>${b.own != null ? `<p><span class="big">${nf(r10(b.kcal))}</span> kcal, give or take ${r10(b.pm)}</p><p>Worked out from what you ate (${nf(r10(b.eaten))} a day) and how your weight moved. The standard formula says ${nf(r10(b.guess))}.</p>` :
      `<p><span class="big">${nf(r10(b.guess))}</span> kcal</p><p>This is only the standard formula. It switches to your own number once there is enough to go on:</p>${prog('Full food days', hv.food, NEED.food)}${prog('Weigh-ins', hv.weigh, NEED.weigh)}${prog('Days between first and last weigh-in', hv.span, NEED.span)}`}</section>
    ${n.length ? `<section class="card"><h3>Latest weigh-ins</h3>${n.map(x => `<button class="li" data-a="weigh" data-d="${x.d}"><span class="g">${h(nice(x.d))}</span><b class="n">${kg1(x.kg)} kg</b></button>`).join('')}</section>` : ''}`;
  },
  train() {
    if (!S.train) { F = stack.length ? F : (S.ask = S.ask || { days: '3', kit: 'gym', level: 'some' }); return `<h1>Training</h1><section class="card"><h3>Let me build your week</h3>${trainForm(S.ask)}<button class="pill main full" data-a="mkplan">Build my plan</button></section>${otherLog()}`; }
    const R = routine(S.train), i = nextWorkout(S), w = R[i], from = addDays(today(), -6), v = volume(S, from, today()), has = S.workouts.length;
    return `<h1>Training</h1>${S.draft ? `<section class="card"><h3>${h(S.draft.name)} is still open</h3><button class="pill main full" data-a="resume">Carry on</button></section>` : `<section class="card"><small>Next workout</small><h2>${h(w.n)}</h2>${w.ex.map(e => { const t = nextLift(S, e.n, today()); return `<button class="li" data-a="exinfo" data-n="${h(e.n)}"><span class="g">${h(e.n)}<small>${e.sets} sets of ${EX[e.n].lo} to ${EX[e.n].hi}</small></span><span class="n m">${t.kg ? nf(t.kg, 1) + ' kg x ' + t.r : t.kg === 0 ? 'x ' + t.r : 'pick weight'}</span></button>`; }).join('')}<button class="pill main full" data-a="start" data-i="${i}">Start</button>
    <div class="row wrap" style="margin-top:12px">${R.map((x, j) => j === i ? '' : `<button class="pill" data-a="start" data-i="${j}">${h(x.n)}</button>`).join('')}</div></section>`}
    ${otherLog()}
    <section class="card"><div class="row sb"><h3>Sets per muscle, last 7 days</h3></div>${has ? `<p class="m" style="margin-bottom:8px">The mark is 10, a good weekly aim. Helping muscles count as half.</p>${v.map(x => `<div class="vol"><span>${x.m[0].toUpperCase() + x.m.slice(1)}</span><div class="bar"><i class="${x.sets >= 10 ? 'ok' : ''}" style="width:${Math.min(100, x.sets / 15 * 100)}%"></i><u></u></div><span class="n">${nf(x.sets, 1)}</span></div>`).join('')}` : '<p class="m">Shows up after your first workout.</p>'}</section>
    ${has ? `<section class="card"><h3>History</h3>${[...S.workouts].sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 12).map(x => `<button class="li" data-a="oldw" data-id="${x.id}"><span class="g">${h(x.name)}<small>${h(nice(x.d))}</small></span><span class="m n">${x.ex[0]?.min ? x.ex[0].min + ' min' : sum(x.ex, e => e.sets.length) + ' sets'}</span></button>`).join('')}</section>` : ''}
    <button class="pill full" data-a="trainset">Change my training plan</button>`;
  },
  coach() {
    const p = S.plans[S.plans.length - 1], tips = coach(S, today()), g = { lose: 'Lose fat', keep: 'Stay the same', build: 'Build muscle' }[p.goal], r = RATES[p.goal][S.profile.pace] * p.kg, diff = p.was == null ? 0 : p.k - p.was;
    const why = p.why === 'week' && diff ? `${diff > 0 ? 'Up' : 'Down'} ${Math.abs(diff)} kcal since last week, because of how your weight and food really went.` : p.why === 'week' ? 'No change this week. The plan is working as it should.' : 'Your starting point. I check it every 7 days and adjust it from your own data.';
    return `<h1>Coach</h1><section class="card hero"><div class="row sb"><small>${g}${r ? `, about ${Math.abs(r).toFixed(1)} kg a week` : ''}</small><button class="pill" data-a="goal">Change</button></div><p><span class="big">${nf(p.k)}</span> kcal a day</p><div class="sum" style="grid-template-columns:repeat(3,1fr)"><div><b>${p.p} g</b><small>protein</small></div><div><b>${p.c} g</b><small>carbs</small></div><div><b>${p.f} g</b><small>fat</small></div></div><p>${why}</p>${p.floored ? '<p>This is the lowest I will go, so your weight may drop a little slower than the pace you picked.</p>' : ''}<p class="m">You burn about ${nf(r10(p.burn))} kcal a day. ${p.share ? `${Math.round(p.share * 100)}% of that number comes from your own data.` : 'That is from a formula for now.'} Next check ${h(nice(addDays(p.d, 7)))}.</p></section>
    ${tips.map(t => tipCard(t)).join('')}${tips.length ? '' : '<section class="card"><h3>All on track</h3><p>Nothing to change right now. Keep logging.</p></section>'}
    <p class="m" style="padding:14px 6px">For healthy adults. Pain, illness or a medical condition is one for your doctor.</p>`;
  }
};
const prog = (n, a, b) => `<div class="mb" style="margin-top:10px"><span>${n}</span><span class="n">${Math.min(a, b)} of ${b}</span></div><div class="bar"><i class="${a >= b ? 'ok' : ''}" style="width:${Math.min(100, a / b * 100)}%"></i></div>`;
const otherLog = () => `<div class="four" style="grid-template-columns:1fr 1fr"><button class="act" data-a="free">${ic('plus')}My own workout</button><button class="act" data-a="cardio">${ic('today')}Cardio or sport</button></div>`;
const trainForm = f => `<label>Days a week</label>${seg('days', f.days, [2, 3, 4, 5].map(x => [String(x), x]))}<label>Where you train</label>${seg('kit', f.kit, [['gym', 'Gym'], ['home', 'Dumbbells'], ['body', 'No kit']])}<label>Experience</label>${seg('level', f.level, [['new', 'New to it'], ['some', 'Over 6 months']])}`;
const goalForm = f => `<label>Goal</label>${seg('goal', f.goal, [['lose', 'Lose fat'], ['keep', 'Stay the same'], ['build', 'Build muscle']])}${f.goal === 'keep' ? '' : `<label>Pace</label>${seg('pace', f.pace, f.goal === 'lose' ? [['slow', 'Easy<br><small>0.25% a week</small>'], ['normal', 'Steady<br><small>0.5% a week</small>'], ['fast', 'Fast<br><small>0.75% a week</small>']] : [['slow', 'Lean<br><small>0.1% a week</small>'], ['normal', 'Steady<br><small>0.2% a week</small>'], ['fast', 'Fast<br><small>0.3% a week</small>']])}`}
  <label>Your normal day, training included</label>${seg('activity', f.activity, [['low', 'Mostly sitting'], ['some', 'Some moving'], ['high', 'On my feet'], ['very', 'Heavy work']])}`;
const amount = (f, g) => f.pc && Math.abs(g / f.pc[0] - Math.round(g / f.pc[0] * 2) / 2) < 0.02 ? `${nf(g / f.pc[0], 1)} ${f.pc[1]}${g / f.pc[0] > 1 ? 's' : ''} (${nf(g)} g)` : nf(g) + ' g';

const SHEET = {
  setup: f => `<h1 style="margin-top:20px">Hello</h1><p>A few things to work out your first target. After that it learns from what you log.</p><section class="card">${goalForm(f)}<label>The formula differs for</label>${seg('sex', f.sex, [['m', 'Male'], ['f', 'Female']])}<div class="two">${num('born', 'Year of birth', f.born, 'maxlength="4" placeholder="1995"')}${num('height', 'Height in cm', f.height)}</div>${num('kg', 'Weight in kg', f.kg)}<button class="pill main full" data-a="setup">Work it out</button></section><p class="m" style="padding:0 6px">Everything stays on this phone.</p>${Bridge.preview ? '<button class="pill full" data-a="sample">Back to the sample person</button>' : ''}`,
  goal: f => head('Your goal') + `<section class="card">${goalForm(f)}<button class="pill main full" data-a="setgoal">Save</button></section>`,
  settings: () => head('Settings') + `<section class="card"><h3>Look</h3>${seg('theme', S.theme, [['light', 'Light'], ['dark', 'Dark']])}${seg('accent', S.accent, [['blue', 'Blue'], ['green', 'Green']])}</section>
    <section class="card"><h3>You</h3><div class="two">${num('born', 'Year of birth', S.profile.born)}${num('height', 'Height in cm', S.profile.height)}</div><button class="pill full" data-a="you">Save</button><button class="pill full" data-a="goal">Change goal and pace</button></section>
    <section class="card"><h3>Your data</h3><p class="m">Kept only on this phone. Save a copy now and then, so a lost phone doesn't mean lost months.</p><div class="two" style="margin-top:12px"><button class="pill" data-a="export">Save a copy</button><button class="pill" data-a="import">Load a copy</button></div></section>
    <section class="card"><h3>App</h3><p class="m">Build ${h(Bridge.build())}</p><button class="pill full" data-a="update">Check for update</button></section>
    <p class="m" style="padding:14px 6px">Fresh foods: USDA food tables. Barcodes: Open Food Facts, looked up only when you scan something new.</p>${Bridge.preview ? '<button class="pill full" data-a="empty">Try it empty, from the first screen</button>' : ''}`,
  add: f => head(f.pick ? 'Add ingredient' : 'Add food') + `<input id="q" type="search" placeholder="2 eggs, 80g oats, banana" aria-label="Search food" value="${h(f.q || '')}" autocomplete="off" style="margin-top:12px">
    <div class="four">${[['label', 'cam', 'Photo of label'], ['scan', 'code', 'Scan barcode'], f.pick ? null : ['dish', 'pot', 'New dish'], ['newfood', 'pen', 'Type it in']].filter(Boolean).map(([a, i, t]) => `<button class="act" data-a="${a}">${ic(i)}${t}</button>`).join('')}</div><div id="res">${results(f)}</div>`,
  portion: f => { const x = f.food, p = x.pc, g = grams(f), q = portion(x, g || 0), pl = planFor(S, day || today()), e = totals(dayLog(S, day || today())), left = pl ? pl.k - e.k - q.k + (f.old ? f.old.k : 0) : 0;
    return head(h(x.n)) + `<p class="m">${x.brand ? h(x.brand) + ', ' : ''}${nf(x.k)} kcal and ${nf(x.p, 1)} g protein per 100 g</p><section class="card">${p ? seg('unit', f.unit, [['g', 'Grams'], ['pc', h(p[1][0].toUpperCase() + p[1].slice(1)) + ` (${nf(p[0])} g)`]]) : ''}<input id="amt" inputmode="decimal" aria-label="Amount" value="${h(f.amt)}" style="font-size:30px;min-height:68px;text-align:center;margin-top:12px" autocomplete="off">
    <div class="row wrap" style="margin-top:10px;gap:8px">${(f.unit === 'pc' ? [1, 2, 3, 4] : [50, 100, 150, 200]).map(v => `<button class="pill g" data-a="amt" data-v="${v}">${v}</button>`).join('')}</div>
    <div id="live">${live(q, left, f)}</div>${f.pick ? '' : `<label>Meal</label>${seg('meal', f.meal, MEALS.map(m => [m, m]))}`}
    <button class="pill main full" data-a="log">${f.old ? 'Save' : f.pick ? 'Add to dish' : 'Add'}</button>${f.old ? '<button class="pill full bad" data-a="dellog">Remove</button>' : ''}</section>${S.foods.includes(x) ? '<button class="pill full" data-a="editfood">Edit this food</button>' : ''}`; },
  food: f => head(f.id ? 'Edit food' : 'New food') + `${f.note ? `<p class="m" style="padding:8px 6px 0">${h(f.note)}</p>` : ''}<section class="card">${field('n', 'Name', f.n, 'placeholder="Protein yogurt"')}${field('brand', 'Brand, if you like', f.brand)}<p style="margin-top:16px"><b>Per 100 g or 100 ml</b></p><div class="two">${num('k', 'Calories (kcal)', f.k)}${num('p', 'Protein', f.p)}${num('c', 'Carbs', f.c)}${num('f', 'Fat', f.f)}${num('fib', 'Fibre, if shown', f.fib)}${num('pc', 'One piece weighs (g)', f.pc)}</div><p id="chk">${check(f)}</p><button class="pill main full" data-a="savefood">Save</button>${f.id ? '<button class="pill full bad" data-a="delfood">Remove from my foods</button>' : ''}</section>${f.code ? `<p class="m" style="padding:0 6px">Linked to barcode ${h(f.code)}, so next time you only scan it.</p>` : ''}`,
  dish: f => { const w = sum(f.items, i => i.g), t = totals(f.items); return head('New dish') + `<section class="card">${field('dn', 'Name', f.dn, 'placeholder="Sunday bolognese"')}${f.items.map((i, j) => `<div class="li"><span class="g">${h(i.n)}<small>${nf(i.g)} g, ${i.k} kcal</small></span>${icb('rmitem', 'x', 'Remove ' + h(i.n), `data-i="${j}"`)}</div>`).join('')}<button class="pill full" data-a="additem">Add ingredient</button>
    ${f.items.length ? `<div class="two">${num('cook', 'Weight once cooked (g)', f.cook, `placeholder="${nf(w)}"`)}${num('parts', 'Portions it makes', f.parts, 'placeholder="4"')}</div><p class="m">Whole dish: ${nf(t.k)} kcal, ${Math.round(t.p)} g protein. Weigh the cooked pot, because water boils off.</p><button class="pill main full" data-a="savedish">Save dish</button>` : ''}</section>`; },
  weigh: f => head(h(nice(f.d))) + `<section class="card">${num('wkg', 'Weight in kg', f.wkg, 'style="font-size:30px;min-height:68px;text-align:center"')}<button class="pill main full" data-a="saveweigh">Save</button>${S.weights[f.d] ? '<button class="pill full bad" data-a="delweigh">Remove</button>' : ''}</section>`,
  trainset: f => head('Training plan') + `<section class="card">${trainForm(f)}<button class="pill main full" data-a="mkplan">Save</button></section>`,
  cardio: f => head('Cardio or sport') + `<section class="card"><label>What<select id="ctype">${CARDIO.map(c => `<option ${c === f.ctype ? 'selected' : ''}>${c}</option>`).join('')}</select></label><div class="two">${num('min', 'Minutes', f.min)}${num('km', 'Kilometres, if any', f.km)}</div><p class="m">This doesn't add calories to today. What you burn is already part of your daily burn, so adding it again would count it twice.</p><button class="pill main full" data-a="savecardio">Save</button></section>`,
  work: () => { const w = S.draft; return head(h(w.name), `<button class="pill main" data-a="finish">Finish</button>`) + w.ex.map((e, i) => { const x = EX[e.n] || S0; return `<section class="card"><div class="row sb"><button class="g" data-a="exinfo" data-n="${h(e.n)}"><h3>${h(e.n)}</h3></button><button class="pill" data-a="swap" data-i="${i}">Swap</button></div><p class="m">${h(e.why)}</p><div class="set m" style="font-size:13px;text-align:center"><span></span><span>kg</span><span>reps</span><span>done</span></div>${e.sets.map((s, j) => `<div class="set"><span class="m n">${j + 1}</span><input inputmode="decimal" aria-label="Set ${j + 1} weight" data-i="${i}" data-j="${j}" data-f="kg" value="${s.kg ?? ''}" placeholder="${x.step ? 'kg' : 'body'}"><input inputmode="numeric" aria-label="Set ${j + 1} reps" data-i="${i}" data-j="${j}" data-f="r" value="${s.r ?? ''}"><button class="tick ${s.ok ? 'on' : ''}" aria-pressed="${!!s.ok}" aria-label="Set ${j + 1} done" data-a="setok" data-i="${i}" data-j="${j}">${ic('tick')}</button></div>`).join('')}
    <div class="row" style="margin-top:12px;gap:8px"><button class="pill g" data-a="addset" data-i="${i}">Add set</button><button class="pill g" data-a="rmset" data-i="${i}">Remove set</button></div>${e.sets.some(s => s.ok) ? `<label>How did it feel?</label>${seg('feel' + i, e.feel, [['easy', 'Easy, 3+ left'], ['right', 'Hard, 1 or 2 left'], ['max', 'Nothing left']])}` : ''}</section>`; }).join('') + `<button class="pill full" data-a="addex">Add exercise</button><button class="pill full bad" data-a="dropw">Throw away this workout</button>${S.draft.rest ? '<div id="rest"><span id="restt"></span><button data-a="restoff"><b>Skip</b></button></div>' : ''}`; },
  pickex: f => head(f.i == null ? 'Add exercise' : 'Swap exercise') + `<input id="exq" type="search" placeholder="Search or type your own" aria-label="Search exercise" value="${h(f.exq || '')}" style="margin-top:12px" autocomplete="off"><div id="exres" class="card">${exResults(f)}</div>`,
  exinfo: f => { const x = EX[f.n] || S0, l = past(S, f.n), t = nextLift(S, f.n, today()); return head(h(f.n)) + `<section class="card">${x.m.length ? `<p class="m">Works ${x.m.join(' and ')}${x.h.length ? ', helped by ' + x.h.join(' and ') : ''}</p>` : ''}<h3 style="margin-top:8px">Next time: ${t.kg ? nf(t.kg, 1) + ' kg x ' : ''}${t.r} reps</h3><p>${h(t.why)}</p>${l.length > 1 ? `<svg class="ch" data-c="lift" role="img" aria-label="Strength over time"></svg><div class="tip" id="tip">${x.step ? 'Estimated heaviest single lift, in kg' : 'Most reps in one set'}</div>` : ''}</section>${l.length ? `<section class="card">${[...l].reverse().slice(0, 10).map(e => `<div class="li"><span class="g">${h(nice(e.d))}</span><span class="n m">${e.sets.map(s => (s.kg ? nf(s.kg, 1) + 'x' : '') + s.r).join(', ')}</span></div>`).join('')}</section>` : ''}`; },
  oldw: f => { const w = S.workouts.find(x => x.id === f.id); return head(h(w.name)) + `<p class="m" style="padding:0 6px">${h(nice(w.d, 1))}</p><section class="card">${w.ex.map(e => `<div class="li"><span class="g">${h(e.n)}</span><span class="n m">${e.min ? e.min + ' min' + (e.km ? ', ' + nf(e.km, 1) + ' km' : '') : e.sets.map(s => (s.kg ? nf(s.kg, 1) + 'x' : '') + s.r).join(', ')}</span></div>`).join('')}<button class="pill full bad" data-a="delw">Remove</button></section>`; }
};
const live = (q, left, f) => `<div class="sum"><div><b>${nf(q.k)}</b><small>kcal</small></div><div><b>${nf(q.p, 1)}</b><small>protein</small></div><div><b>${nf(q.c, 1)}</b><small>carbs</small></div><div><b>${nf(q.f, 1)}</b><small>fat</small></div></div>${f.pick ? '' : `<p class="m" style="text-align:center">${left >= 0 ? nf(left) + ' kcal left after this' : nf(-left) + ' kcal over after this'}</p>`}`;
const grams = f => { const v = val(f.amt); return v == null ? null : f.unit === 'pc' ? v * f.food.pc[0] : v; };
function results(f) {
  const r = searchFoods(S, f.q || ''), y = addDays(day || today(), -1), m = mealNow(), prev = !f.pick && !(f.q || '').trim() && !dayLog(S, day).some(x => x.meal === m) ? dayLog(S, y).filter(x => x.meal === m) : [];
  return (prev.length ? `<button class="card row" style="width:100%" data-a="again" data-m="${m}"><span class="g"><h3>Same ${m.toLowerCase()} as the day before</h3><small>${h(prev.map(x => x.n).join(', '))}</small></span><span class="n">${nf(sum(prev, x => x.k))} kcal</span></button>` : '') +
    (r.list.length ? `<section class="card">${(f.q || '').trim() ? '' : '<h3>Your usual foods</h3>'}${r.list.map(x => { const g = r.g ?? (r.n && x.pc ? r.n * x.pc[0] : null); return `<button class="li" data-a="food" data-id="${h(x.id)}" ${g ? `data-g="${g}"` : ''}><span class="g">${h(x.n)}<small>${x.brand ? h(x.brand) + ', ' : ''}${g ? amount(x, g) : 'per 100 g'}</small></span><span class="n">${g ? portion(x, g).k : x.k} kcal</span></button>`; }).join('')}</section>` : (f.q || '').trim() ? `<section class="card"><h3>Not in the list yet</h3><p class="m">Take a photo of the label or type it in once, and it stays in your list.</p></section>` : '');
}
const exResults = f => { const q = (f.exq || '').trim(), cur = f.i != null && EX[S.draft.ex[f.i].n], own = [...new Set(S.workouts.flatMap(w => w.ex.filter(e => e.sets.length).map(e => e.n)))].filter(n => !EX[n]); const l = [...Object.keys(EX), ...own].filter(n => q ? plain(n).includes(plain(q)) : !cur || EX[n] && EX[n].m[0] === cur.m[0]).filter(n => !cur || n !== cur.n);
  return l.map(n => `<button class="li" data-a="useex" data-n="${h(n)}"><span class="g">${h(n)}<small>${EX[n] ? EX[n].m.join(', ') : 'your own'}</small></span></button>`).join('') + (q && !l.some(n => plain(n) === plain(q)) ? `<button class="li" data-a="useex" data-n="${h(q)}"><span class="g">Use "${h(q)}"<small>your own exercise</small></span></button>` : ''); };
function check(f) {
  const v = Object.fromEntries(['k', 'p', 'c', 'f', 'fib'].map(x => [x, f[x] === '' || f[x] == null ? null : val(f[x])])), c = labelCheck(v);
  if (c.miss) return `<span class="m">Still missing: ${c.miss.map(x => ({ k: 'calories', p: 'protein', c: 'carbs', f: 'fat' })[x]).join(', ')}</span>`;
  return c.ok ? '<span class="ok">✓ The numbers add up</span>' : `<span class="bad">! ${c.over ? 'That is more than 100 g in 100 g.' : `Protein, carbs and fat make about ${c.est} kcal, not ${v.k}.`} Check them against the label.</span> <span class="m">Alcohol and sugar-free sweets can be off.</span>`;
}

/* ---------- charts ---------- */
function lineChart(svg, pts, dots, fmt) {
  const W = svg.clientWidth, H = 210, L = 38, B = 24, all = [...pts, ...dots].map(p => p.v), pad = Math.max(0.5, (Math.max(...all) - Math.min(...all)) * 0.12), lo = Math.min(...all) - pad, hi = Math.max(...all) + pad;
  const x0 = pts[0].x, x1 = Math.max(pts[pts.length - 1].x, x0 + 1), X = x => L + 6 + (x - x0) / (x1 - x0) * (W - L - 18), Y = v => 8 + (hi - v) / (hi - lo) * (H - B - 12);
  const st = [0.5, 1, 2, 5, 10, 20, 50].find(s => (hi - lo) / s <= 5) || 100, gr = []; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) gr.push(v);
  const dm = x => new Date(x * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short' });
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.innerHTML = gr.map(v => `<line x1="${L}" x2="${W}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--line)"/><text x="${L - 6}" y="${Y(v) + 4}" text-anchor="end">${nf(v, 1)}</text>`).join('') + `<text x="${L + 4}" y="${H - 4}">${dm(x0)}</text><text x="${W - 4}" y="${H - 4}" text-anchor="end">${dm(x1)}</text>` +
    dots.map(p => `<circle cx="${X(p.x)}" cy="${Y(p.v)}" r="2.5" fill="var(--mute)" opacity=".55"/>`).join('') + `<path d="M${pts.map(p => X(p.x).toFixed(1) + ' ' + Y(p.v).toFixed(1)).join('L')}" fill="none" stroke="var(--acc)" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/><g id="cur"></g>`;
  svg.onpointermove = svg.onpointerdown = ev => { const mx = ev.clientX - svg.getBoundingClientRect().left, p = pts.reduce((a, b) => Math.abs(X(b.x) - mx) < Math.abs(X(a.x) - mx) ? b : a);
    svg.querySelector('#cur').innerHTML = `<line x1="${X(p.x)}" x2="${X(p.x)}" y1="4" y2="${H - B}" stroke="var(--mute)"/><circle cx="${X(p.x)}" cy="${Y(p.v)}" r="5" fill="var(--acc)" stroke="var(--card)" stroke-width="2"/>`; svg.parentNode.querySelector('#tip').textContent = fmt(p); };
}
const CHART = {
  weight(s) { const a = trend(S), t = a.filter(w => w.d >= addDays(today(), -range)), u = t.length > 1 ? t : a; lineChart(s, u.map(w => ({ x: w.x, v: w.t, w })), u.map(w => ({ x: w.x, v: w.kg })), p => `${nice(p.w.d)}: scales ${kg1(p.w.kg)} kg, trend ${kg1(p.w.t)} kg`); },
  lift(s) { const n = F.n, l = past(S, n).map(e => ({ x: dayNo(e.d), v: strength(e, n), d: e.d })); lineChart(s, l, l, p => `${nice(p.d)}: ${nf(p.v, 1)}`); }
};
let restI; function tickRest() { clearInterval(restI); const f = () => { const e = $('#restt'); if (!e || !S.draft || !S.draft.rest) return clearInterval(restI); const s = Math.floor((Date.now() - S.draft.rest) / 1000); e.textContent = `Rest ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` + (s >= 120 ? ', ready when you are' : ''); }; f(); restI = setInterval(f, 1000); }

/* ---------- actions ---------- */
const start = (name, plan, ex) => { S.draft = { id: uid(), name, plan, d: today(), ex: ex.map(e => mkEx(e.n, e.sets)) }; save(); stack = []; draw(); open('work'); };
function mkEx(n, sets = 3) { const t = nextLift(S, n, today()); return { n, why: t.why, sets: Array.from({ length: sets }, () => ({ kg: t.kg, r: t.r })) }; }
function use(f) { S.used[f.id] = { t: Date.now(), c: ((S.used[f.id] || {}).c || 0) + 1 }; }
function pickFood(f, g) {
  const last = [...S.log].reverse().find(l => l.fid === f.id), pick = stack.some(s => s.name === 'dish');
  g = g || (last && last.g) || (f.pc ? f.pc[0] : 100);
  const pc = f.pc && Math.abs(g / f.pc[0] * 2 - Math.round(g / f.pc[0] * 2)) < 0.02;
  open('portion', { food: f, unit: pc ? 'pc' : 'g', amt: String(pc ? r1(g / f.pc[0]) : r1(g)), meal: mealNow(), pick });
}
const readForm = () => document.querySelectorAll('.sheet input[id],.sheet select[id]').forEach(i => F[i.id] = i.value);
const need = (c, t) => { if (!c) toast(t); return c; };

const ACT = {
  tab: d => { tab = d.v; draw(); scrollTo(0, 0); }, back: () => { readForm(); close(); }, settings: () => open('settings'),
  day: d => { const n = addDays(day, +d.v); if (n <= today()) { day = n; draw(); } },
  link: (d, e) => { if (Bridge.link) { e.preventDefault(); Bridge.link(SRC[d.k][1]); } },
  seg(d) {
    const k = d.k, v = d.v; readForm();
    if (k === 'theme' || k === 'accent') { S[k] = v; look(); save(); } else if (k === 'range') { range = +v; return draw(); }
    else if (k.startsWith('feel')) { S.draft.ex[+k.slice(4)].feel = v; save(); }
    else if (!stack.length) { S.ask[k] = v; return draw(); }
    else if (k === 'unit') { const g = grams(F) || 0; F.unit = v; F.amt = String(v === 'pc' ? r1(g / F.food.pc[0]) : Math.round(g)); } else F[k] = v;
    drawSheet();
  },
  setup() {
    readForm(); const born = val(F.born), ht = val(F.height), kg = val(F.kg), y = new Date().getFullYear();
    if (!need(F.sex, 'Pick male or female, the formula needs it') || !need(born > y - 100 && born <= y - 18, 'Check the year of birth. This app is for adults.') || !need(ht >= 120 && ht <= 230, 'Check your height, in cm') || !need(kg >= 35 && kg <= 300, 'Check your weight, in kg')) return;
    S.profile = { goal: F.goal, pace: F.pace, activity: F.activity, sex: F.sex, born, height: ht, startKg: kg }; S.weights[today()] = kg; stack = []; save(); tab = 'today'; draw();
  },
  goal: () => open('goal', { goal: S.profile.goal, pace: S.profile.pace, activity: S.profile.activity }),
  setgoal() { Object.assign(S.profile, { goal: F.goal, pace: F.pace, activity: F.activity }); review(S, today()); save(); stack = []; tab = 'coach'; draw(); if (F.goal !== goalOf(S, currentWeight(S, today()))) toast('Your weight is already low for your height, so the plan keeps you steady'); },
  you() { readForm(); const b = val(F.born), t = val(F.height); if (!need(b > 1920 && b <= new Date().getFullYear() - 18 && t >= 120 && t <= 230, 'Check the year and height')) return; S.profile.born = b; S.profile.height = t; save(); close(); toast('Saved'); },
  add: () => { open('add', { q: '' }); }, food: d => pickFood(findFood(S, d.id), d.g && +d.g),
  amt: d => { F.amt = d.v; drawSheet(); },
  log() {
    readForm(); const g = grams(F); if (!need(g > 0 && g <= 5000, 'Enter how much')) return;
    const f = F.food, q = { n: f.n, fid: f.id, g: r1(g), amt: amount(f, g), ...portion(f, g) };
    if (F.pick) { const i = stack.findIndex(s => s.name === 'dish'); stack[i].data.items.push(q); use(f); save(); return close(stack.length - 1 - i); }
    if (F.old) Object.assign(F.old, q, { meal: F.meal }); else { S.log.push({ id: uid(), d: day, meal: F.meal, ...q }); use(f); }
    save(); stack = []; draw(); toast(F.old ? 'Saved' : `${f.n} added`);
  },
  entry: d => { const l = S.log.find(x => x.id === d.id), f = findFood(S, l.fid) || { id: l.fid, n: l.n, k: l.k / l.g * 100, p: l.p / l.g * 100, c: l.c / l.g * 100, f: l.f / l.g * 100, fib: l.fib == null ? null : l.fib / l.g * 100 }; pickFood(f, l.g); F.old = l; F.meal = l.meal; F.pick = false; drawSheet(); },
  dellog() { const l = F.old, i = S.log.indexOf(l); S.log.splice(i, 1); save(); stack = []; draw(); toast('Removed', () => S.log.splice(i, 0, l)); },
  again(d) { const l = dayLog(S, addDays(day, -1)).filter(x => x.meal === d.m).map(x => ({ ...x, id: uid(), d: day })); S.log.push(...l); save(); stack = []; draw(); toast(`${d.m} copied`, () => S.log = S.log.filter(x => !l.includes(x))); },
  partial() { const x = S.days[day] = S.days[day] || {}; x.partial = !x.partial; save(); draw(); },
  newfood: () => open('food', { n: F.q || '' }),
  scan: () => Bridge.scan(), label: () => { readForm(); Bridge.label(); },
  savefood() {
    readForm(); const v = {}; for (const x of ['k', 'p', 'c', 'f']) { v[x] = val(F[x]); if (!need(v[x] != null, 'Fill in calories, protein, carbs and fat')) return; }
    if (!need(F.n.trim(), 'Give it a name') || !need(v.k <= 905 && v.p + v.c + v.f <= 101, 'Those numbers are too high for 100 g')) return;
    const f = { id: F.id || 'm' + uid(), n: F.n.trim(), brand: (F.brand || '').trim(), ...v, fib: F.fib === '' || F.fib == null ? null : val(F.fib) }; const pc = val(F.pc); if (pc) f.pc = [pc, 'piece']; if (F.code) f.code = F.code; if (F.src) f.src = F.src;
    const i = S.foods.findIndex(x => x.id === f.id); if (i >= 0) { if (f.pc && S.foods[i].pc) f.pc[1] = S.foods[i].pc[1]; S.foods[i] = f; } else S.foods.push(f);
    save(); const was = i >= 0; stack = stack.filter(s => s.name !== 'food' && s.name !== 'portion'); if (was) { F = stack.length ? stack[stack.length - 1].data : {}; draw(); toast('Saved. Days already logged stay as they were.'); } else pickFood(f);
  },
  editfood() { const f = F.food; open('food', { ...f, pc: f.pc ? f.pc[0] : '' }); },
  delfood() { const f = S.foods.find(x => x.id === F.id); f.gone = true; save(); stack = []; draw(); toast('Removed', () => { delete f.gone; }); },
  dish: () => open('dish', { items: [] }), additem: () => { readForm(); open('add', { q: '', pick: true }); }, rmitem: d => { readForm(); F.items.splice(+d.i, 1); drawSheet(); },
  savedish() { readForm(); if (!need((F.dn || '').trim(), 'Give the dish a name')) return; const t = totals(F.items), w = val(F.cook) || sum(F.items, i => i.g), n = val(F.parts), per = x => r1(x / w * 100), known = F.items.every(i => i.fib != null);
    if (!need(per(t.p) + per(t.c) + per(t.f) <= 101, 'The cooked weight is too low for these ingredients')) return;
    const f = { id: 'm' + uid(), n: F.dn.trim(), brand: 'My dish', k: Math.round(t.k / w * 100), p: per(t.p), c: per(t.c), f: per(t.f), fib: known ? per(sum(F.items, i => i.fib)) : null }; if (n > 0) f.pc = [r1(w / n), 'portion']; S.foods.push(f); save(); stack = stack.filter(s => s.name === 'add'); pickFood(f); },
  weigh: d => open('weigh', { d: d.d, wkg: S.weights[d.d] || '' }),
  saveweigh() { readForm(); const k = val(F.wkg), t = trend(S), l = t[t.length - 1]; if (!need(k >= 35 && k <= 300, 'Enter your weight in kg')) return; if (l && Math.abs(k - l.t) > 5 && !F.sure) { F.sure = 1; return toast(`That is ${Math.abs(k - l.t).toFixed(1)} kg away from your trend. Tap Save again if it's right.`); } S.weights[F.d] = r1(k); save(); close(); toast('Weight saved'); },
  delweigh() { const d = F.d, k = S.weights[d]; delete S.weights[d]; save(); close(); toast('Removed', () => S.weights[d] = k); },
  mkplan() { const f = stack.length ? F : S.ask; S.train = { days: +f.days, kit: f.kit, level: f.level }; delete S.ask; save(); stack = []; draw(); }, trainset: () => open('trainset', { days: String(S.train.days), kit: S.train.kit, level: S.train.level }),
  start: d => { const w = routine(S.train)[+d.i]; start(w.n, +d.i, w.ex); }, free: () => S.draft ? open('work') : start('My workout', null, []), resume: () => open('work'),
  setok(d) { const e = S.draft.ex[+d.i], s = e.sets[+d.j], x = EX[e.n] || S0; if (!s.ok) { if (!need(s.r > 0, 'Enter the reps')) return; if (!need(s.kg != null || !x.step, 'Enter the weight, or 0')) return; s.kg = s.kg || 0; S.draft.rest = Date.now(); const n = e.sets[+d.j + 1]; if (n && !n.ok && n.kg == null) n.kg = s.kg; } s.ok = !s.ok; save(); drawSheet(); },
  addset: d => { const e = S.draft.ex[+d.i], l = e.sets[e.sets.length - 1] || {}; e.sets.push({ kg: l.kg, r: l.r }); save(); drawSheet(); }, rmset: d => { const e = S.draft.ex[+d.i]; e.sets.pop(); if (!e.sets.length) S.draft.ex.splice(+d.i, 1); save(); drawSheet(); },
  restoff: () => { S.draft.rest = 0; drawSheet(); }, addex: () => open('pickex', {}), swap: d => open('pickex', { i: +d.i }),
  useex(d) { const e = mkEx(d.n, F.i != null ? S.draft.ex[F.i].sets.length : 3); if (F.i != null) S.draft.ex[F.i] = e; else S.draft.ex.push(e); save(); close(); },
  finish() { const w = S.draft, ex = w.ex.map(e => ({ n: e.n, feel: e.feel, sets: e.sets.filter(s => s.ok).map(s => ({ kg: s.kg, r: s.r })) })).filter(e => e.sets.length); if (!need(ex.length, 'Tick the sets you did first')) return; const o = { id: w.id, d: w.d, name: w.name, plan: w.plan, ex }; S.workouts.push(o); S.draft = null; save(); stack = []; tab = 'train'; draw(); toast(`Saved: ${sum(ex, e => e.sets.length)} sets`); },
  dropw() { const w = S.draft; S.draft = null; save(); stack = []; draw(); toast('Workout thrown away', () => S.draft = w); },
  cardio: () => open('cardio', { ctype: 'Walk' }), savecardio() { readForm(); const m = val(F.min); if (!need(m > 0, 'Enter the minutes')) return; S.workouts.push({ id: uid(), d: today(), name: F.ctype, plan: null, ex: [{ n: F.ctype, min: m, km: val(F.km), sets: [] }] }); save(); close(); toast('Saved'); },
  exinfo: d => open('exinfo', { n: d.n }), oldw: d => open('oldw', { id: d.id }), delw() { const i = S.workouts.findIndex(w => w.id === F.id), w = S.workouts[i]; S.workouts.splice(i, 1); save(); close(); toast('Removed', () => S.workouts.splice(i, 0, w)); },
  export: () => Bridge.export(JSON.stringify(S)), import: () => Bridge.import(), update: () => { toast('Checking...'); Bridge.update(); },
  empty: () => { const o = S; S = EMPTY(); S.theme = o.theme; S.accent = o.accent; stack = []; F = {}; draw(); }, sample: () => { stack = []; App.load(Bridge.load()); }
};

/* ---------- from the phone ---------- */
const App = {
  load(s) { try { S = { ...EMPTY(), ...(s ? JSON.parse(s) : {}) }; } catch (e) { S = EMPTY(); } look(); draw(); },
  label(j) { const r = JSON.parse(j); if (r.error) return toast(r.error); const v = readLabel(r.words, r.angle || 0), t = stack[stack.length - 1];
    if (v.k == null && v.p == null && v.c == null) return toast('Couldn\'t read a nutrition table there. Get closer, fill the photo with the table and avoid glare.');
    const f = { n: F.n || F.q || '', brand: F.brand, code: F.code || S.pending, k: v.k, p: v.p, c: v.c, f: v.f, fib: v.fib, note: 'Read from your photo. Check each number against the label before you save.' }; delete S.pending; if (t && t.name === 'food') stack.pop(); open('food', f); },
  scanned(code) { code = String(code).replace(/\D/g, ''); if (!code) return; const f = S.foods.find(x => x.code === code && !x.gone); if (f) return pickFood(f); S.pending = code; toast('New barcode, looking it up...'); Bridge.lookup(code); },
  product(j) { const r = JSON.parse(j), code = r.code, p = r.product, n = p && p.nutriments || {}, g = k => n[k + '_100g'] == null || n[k + '_100g'] === '' ? null : r1(+n[k + '_100g']);
    const k = g('energy-kcal') ?? (g('energy') == null ? null : Math.round(g('energy') / 4.184)); delete S.pending;
    if (p && k != null) return open('food', { n: p.product_name || '', brand: (p.brands || '').split(',')[0], code, k: Math.round(k), p: g('proteins'), c: g('carbohydrates'), f: g('fat'), fib: g('fiber'), src: 'off', note: 'Found online, where anyone can add products. Compare it with the label once, then it\'s yours.' });
    open('food', { code, n: '', note: r.offline ? 'No connection, so I couldn\'t look it up. Take a photo of the label or type it in, and the barcode will be remembered.' : 'Not in the online list. Take a photo of the label or type it in, and the barcode will be remembered.' }); $('.sheet > div').insertAdjacentHTML('beforeend', '<button class="pill main full" data-a="label">Photo of label</button>'); },
  imported(s) { try { const o = JSON.parse(s); if (o.v !== 1 || !Array.isArray(o.log) || !o.weights) throw 0; const old = S; S = { ...EMPTY(), ...o }; look(); save(); stack = []; draw(); toast('Copy loaded', () => { S = old; look(); }); } catch (e) { toast('That file isn\'t a copy from this app'); } },
  toast, back() { if (stack.length && S.profile) { readForm(); close(); return true; } if (tab !== 'today') { tab = 'today'; draw(); return true; } return false; }, resume() { if (S && !stack.length) draw(); }, state: () => S
};
window.App = App;
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset, e); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'q') { F.q = t.value; $('#res').innerHTML = results(F); }
  else if (t.id === 'exq') { F.exq = t.value; $('#exres').innerHTML = exResults(F); }
  else if (t.id === 'amt') { F.amt = t.value; const g = grams(F) || 0, q = portion(F.food, g), pl = planFor(S, day), l = pl.k - totals(dayLog(S, day)).k - q.k + (F.old ? F.old.k : 0); $('#live').innerHTML = live(q, l, F); }
  else if (t.dataset.f) { const s = S.draft.ex[+t.dataset.i].sets[+t.dataset.j]; s[t.dataset.f] = val(t.value); save(); }
  else if (stack.length && stack[stack.length - 1].name === 'food') { readForm(); $('#chk').innerHTML = check(F); }
});
document.addEventListener('focusin', e => { if (e.target.id === 'amt' || e.target.dataset.f) e.target.select(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'amt') ACT.log(); if (e.key === 'Escape' && stack.length && S.profile) close(); });
addEventListener('resize', () => { document.querySelectorAll('svg.ch').forEach(s => CHART[s.dataset.c](s)); });
App.load(Bridge.load());
}
