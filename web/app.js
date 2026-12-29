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
const EMPTY = () => ({ v: 1, theme: 'light', accent: 'blue', profile: null, foods: [], used: {}, log: [], weights: {}, days: {}, plans: [], train: null, workouts: [], draft: null, notes: {}, exs: {}, place: 'gym', home: null, limits: {}, plates: [] });
const IC = {
  today: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', weight: '<rect x="3" y="4" width="18" height="16" rx="4"/><path d="M8 9a6 6 0 0 1 8 0l-3 3h-2z"/>', train: '<path d="M3 9v6M6 6v12M18 6v12M21 9v6M6 12h12"/>', coach: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2"/>', l: '<path d="M15 5l-7 7 7 7"/>', r: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  code: '<path d="M4 6v12M8 6v12M11 6v12M15 6v12M17.5 6v12M20 6v12"/>', cam: '<path d="M4 8h4l2-3h4l2 3h4v11H4z"/><circle cx="12" cy="13" r="3.5"/>', pot: '<path d="M4 10h16v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4zM2 10h20M9 6V3M15 6V3"/>', up: '<path d="M6 15l6-6 6 6"/>', down: '<path d="M6 9l6 6 6-6"/>', minus: '<path d="M5 12h14"/>', pen: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', sun: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.4M18.4 5.6L17 7M7 17l-1.4 1.4"/>', fork: '<path d="M7 3v18M4 3v5a3 3 0 0 0 6 0V3M17 21v-7M17 14c-3 0-3-11 0-11z"/>', apple: '<path d="M12 8c-6-4-9 2-7 7 2 6 5 6 7 5 2 1 5 1 7-5 2-5-1-11-7-7zM12 8c0-3 1-4 3-5"/>', tick: '<path d="M5 12l5 5 9-10"/>'
};
const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const icb = (a, n, lab, x = '') => `<button class="ic" data-a="${a}" aria-label="${lab}" ${x}>${ic(n)}</button>`;
const seg = (k, v, o) => `<div class="seg" role="group">${o.map(([i, t]) => `<button class="${i === v ? 'on' : ''}" aria-pressed="${i === v}" data-a="seg" data-k="${k}" data-v="${i}">${t}</button>`).join('')}</div>`;
const field = (id, lab, v, x = '') => `<label>${lab}<input id="${id}" value="${h(v ?? '')}" autocomplete="off" ${x}></label>`;
const num = (id, lab, v, x = '') => field(id, lab, v, 'inputmode="decimal" ' + x);

let S, tab = 'today', day, stack = [], F = {}, range = 90, seenDay;
const MEALS = ['Breakfast', 'Lunch', 'Dinner', 'Snack'];
const mealNow = () => { const t = new Date().getHours(); return t < 11 ? 'Breakfast' : t < 16 ? 'Lunch' : t < 18 ? 'Snack' : 'Dinner'; };

function save() { Bridge.save(JSON.stringify(S)); glance(); later(); }
let glanced; function glance() { const j = JSON.stringify(widgetData(S, today())); if (j !== glanced && Bridge.widget) Bridge.widget(glanced = j); }

/* ---------- phone and PC ---------- */
const SERR = { offline: 'No internet, so it waits', signin: 'Sign in with Google again', account: 'This Google account isn\'t allowed in. Sign out and use your own.', limit: 'Today\'s free limit is used up, it goes on tomorrow', busy: 'Google is busy, trying again soon', cloud: 'Something in the cloud changed, tell Claude', google: 'Signing in didn\'t work. Try again.' };
let M = freshSync(), syncT, going = false, again = false, checked = false, pull = false, ready = !Bridge.pc;
const marks = () => Bridge.syncSave(JSON.stringify(M)), dirty = () => Object.values(M.b).some(b => !b[2]);
function later(ms = 700) { if (!Bridge.syncOn()) return; clearTimeout(syncT); syncT = setTimeout(syncNow, ms); }
async function syncNow() {
  if (!Bridge.syncOn()) return; stamp(S, M, Date.now()); marks(); if (going) { again = true; return; }
  const m = M, sent = unsent(S, M); going = true; again = false; syncSay();
  try {
    const r = await exchange((op, b) => Bridge.cloud(op, b), Bridge.account().path, { at: M.at, changes: sent, known: checked ? 0 : bucketCount(M) });
    if (m !== M) return;      // signed out or loaded a copy meanwhile: this answer is about something else
    checked = true; delete M.err;
    if (r.resend) { Object.values(M.b).forEach(b => { b[2] = 0; }); M.at = 0; again = true; return; }
    M.last = Date.now(); for (const c of sent) if (M.b[c.k][1] === c.t) M.b[c.k][2] = 1;
    if (stack.length && ready && stack[0].name !== 'setup') { if (r.changes.some(c => isNews(M, c))) pull = true; else M.at = r.at; return; }      // never change things under an open screen
    pull = false; const blank = !S.profile, first = !ready; stamp(S, M, Date.now()); const n = merge(S, M, r.changes); M.at = r.at; ready = true; Object.assign(EX, S.exs);
    if (blank && S.profile) { stack = []; if (!Bridge.pc) toast('Welcome back, everything is here again'); }
    if (Bridge.pc || blank) { S.used = {}; S.log.forEach((l, i) => { if (l.fid) S.used[l.fid] = { t: dayNo(l.d) * 864e5 + i, c: ((S.used[l.fid] || {}).c || 0) + 1 }; }); }
    if (n) Bridge.save(JSON.stringify(S)); if (n || first) { draw(); glance(); }
  } catch (e) { if (m === M) { M.err = e.why || 'cloud'; if (!e.why) console.log(e); if (!ready) draw(); } }
  finally { going = false; if (m === M) marks(); syncSay(); if (again || m !== M) later(50); else if (!M.err && dirty()) later(); }
}
const syncText = () => going ? 'Syncing...' : M.err ? SERR[M.err] : dirty() ? 'Not sent yet' : M.last ? `In step, ${new Date(M.last).toLocaleString('en-GB', { weekday: 'short', hour: '2-digit', minute: '2-digit' })}` : 'Not synced yet';
function syncSay() { document.querySelectorAll('.sy').forEach(e => { e.textContent = syncText(); }); }
function look() { document.documentElement.className = (S.theme === 'dark' ? 'dark ' : '') + (S.accent === 'green' ? 'green' : ''); if (Bridge.pc) Bridge.looks({ theme: S.theme, accent: S.accent }); Bridge.theme && Bridge.theme(S.theme === 'dark'); }
/* Update: null, 'check', a percentage, or 'install' once it's all downloaded. */
let upd = null;
const updView = () => upd == null ? '<button class="pill full" data-a="update">Check for update</button>' : `<div class="mb" style="margin-top:14px"><b>${upd === 'check' ? 'Checking for an update' : upd === 'install' ? 'Downloaded, starting the install' : 'Downloading the update'}</b><span class="n">${typeof upd === 'number' ? upd + '%' : ''}</span></div><div class="bar load ${typeof upd === 'number' && upd ? '' : 'wait'}" role="progressbar" aria-label="Update" ${typeof upd === 'number' ? `aria-valuenow="${upd}"` : ''}><i style="width:${typeof upd === 'number' && upd ? upd : 35}%"></i></div>${typeof upd === 'number' ? '<p class="m">Keep the app open. Android then asks you to install it.</p>' : ''}`;
function updSet(v) { upd = v; const e = $('#upd'); if (e) e.innerHTML = updView(); }
let toastT; function toast(t, undo) { $('#toast')?.remove(); const d = document.createElement('div'); d.id = 'toast'; d.setAttribute('role', 'status'); d.textContent = t; if (undo) { const b = document.createElement('button'); b.textContent = 'Undo'; b.onclick = () => { undo(); d.remove(); save(); draw(); }; d.append(b); } document.body.append(d); clearTimeout(toastT); toastT = setTimeout(() => d.remove(), undo ? 6000 : 3500); }
const open = (name, data = {}) => { stack.push({ name, data }); F = data; drawSheet(); };
const close = (n = 1) => { stack.splice(-n); F = stack.length ? stack[stack.length - 1].data : {}; draw(); };

/* ---------- drawing ---------- */
function draw() {
  LIMITS = S.limits; if (pull && !stack.length) later(50);
  if (!ready) { document.body.classList.remove('desk'); $('#nav').hidden = true; app.innerHTML = `<div class="gate"><h1>Fitness</h1>` + (!Bridge.known() ? '<p>Opening...</p>' : !Bridge.syncOn() ? '<p>Your food, weight and training, the same as on your phone.</p><button class="pill main" style="margin-top:14px" data-a="signin">Sign in with Google</button>' : `<p class="sy">${h(syncText())}</p>${M.err ? '<div class="row" style="margin-top:14px"><button class="pill main" data-a="syncnow">Try again</button><button class="pill" data-a="signout">Sign out</button></div>' : ''}`) + '</div>'; return; }
  if (!S.profile && !Bridge.pc) { $('#nav').hidden = true; if (!stack.length) stack = [{ name: 'setup', data: F = { goal: 'lose', pace: 'normal', sex: null, activity: 'some' } }]; app.innerHTML = ''; return drawSheet(); }
  if (seenDay !== today()) { if (!day || day === seenDay) day = today(); seenDay = today(); }
  if (review(S, today())) save();
  if (DESK()) { if (!stack.length) F = {}; drawDesk(); return drawSheet(); } document.body.classList.remove('desk'); if (tab === 'foods') tab = 'today';
  $('#nav').hidden = false;
  $('#nav').innerHTML = '<div>' + [['today', 'Today'], ['weight', 'Weight'], ['train', 'Training'], ['coach', 'Coach']].filter(([i]) => S.profile ? S.train || !Bridge.pc || i !== 'train' : i === 'today' || i === 'train' && S.train).map(([i, t]) => `<button data-a="tab" data-v="${i}" class="${i === tab ? 'on' : ''}" ${i === tab ? 'aria-current="page"' : ''} aria-label="${t}">${ic(i)}${i === tab ? t : ''}</button>`).join('') + '</div>';
  app.innerHTML = VIEW[tab](); after(app); drawSheet();
}
function drawSheet() {
  const top = stack[stack.length - 1]; let el = $('.sheet');
  if (Bridge.awake) Bridge.awake(!!top && top.name === 'work');
  if (!top) { el && el.remove(); return; }
  const same = el && el.dataset.n === top.name, y = same ? el.scrollTop : 0;
  if (!el) { el = document.createElement('div'); el.className = 'sheet'; el.setAttribute('role', 'dialog'); document.body.append(el); }
  const box = same && el.firstChild ? el.firstChild.scrollTop : 0; el.dataset.n = top.name; el.innerHTML = '<div>' + SHEET[top.name](top.data) + '</div>'; el.scrollTop = y; el.firstChild.scrollTop = box; after(el); el.querySelector('#exchips .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
}
const head = (t, x = '') => `<div class="row">${DESK() && stack.length < 2 ? icb('back', 'x', 'Close') : icb('back', 'l', 'Back')}<h2 class="g">${t}</h2>${x}</div>`;
function after(el) { el.querySelectorAll('svg.ch').forEach(s => CHART[s.dataset.c](s)); if (el.querySelector('#rest')) tickRest(); }

const macroTile = (n, k, v, t) => `<div><small>${n}</small><b class="n">${Math.round(v)}</b><small class="n">of ${t} g</small><div class="bar"><i style="background:var(--${k});width:${Math.min(100, v / t * 100 || 0)}%"></i></div></div>`;
const tile = (i, c) => `<span class="tile ${c}">${ic(i)}</span>`;
const MEALIC = { Breakfast: ['sun', 'tc'], Lunch: ['fork', 'tf'], Dinner: ['pot', 'tp'], Snack: ['apple', 'ta'] };
function tipCard(t, more) { const s = t.src && SRC[t.src]; return `<section class="card"><h3>${h(t.t)}</h3><p>${h(t.b)}</p>${s ? `<p class="m">Based on <a href="${s[1]}" data-a="link" data-k="${t.src}" target="_blank" rel="noopener">${h(s[0])}</a></p>` : ''}${more || ''}</section>`; }

const VIEW = {
  today() {
    const full = !!S.profile, p = full ? planFor(S, day) : { k: 1 }, L = dayLog(S, day), e = totals(L), left = p.k - e.k, now = day === today(), R = 41, C = 2 * Math.PI * R;
    const tips = now && full ? coach(S, day) : [], fits = now && full && new Date().getHours() >= 15 ? whatFits(S, day) : [], w = S.weights[day], part = (S.days[day] || {}).partial;
    return `<div class="row"><div class="g"><small>${new Date(dayNo(day) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long' })}</small><h1>${now ? 'Today' : nice(day) === 'Yesterday' ? 'Yesterday' : 'That day'}</h1></div>${icb('day', 'l', 'Day before', 'data-v="-1"')}${icb('day', 'r', 'Day after', `data-v="1" ${now ? 'disabled style="opacity:.25"' : ''}`)}${icb('settings', 'gear', 'Settings')}</div>
    ${Bridge.pc ? `<p class="m sy">${h(syncText())}</p>` : ''}
    ${!full ? `<section class="card hero"><small>Calories eaten</small><div class="big n">${nf(e.k)}</div><small class="n">${Math.round(e.p)} g protein, ${Math.round(e.c)} g carbs, ${Math.round(e.f)} g fat</small></section>` : `<section class="card hero row"><div class="g"><small>Calories ${left < 0 ? 'over' : 'left'}</small><div class="big n">${nf(Math.abs(left))}</div><small class="n">${nf(e.k)} eaten of ${nf(p.k)}</small></div><div class="ring"><svg viewBox="0 0 96 96" aria-hidden="true"><circle cx="48" cy="48" r="${R}" fill="none" stroke="#ffffff38" stroke-width="10"/><circle cx="48" cy="48" r="${R}" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round" stroke-dasharray="${C * clamp(e.k / p.k, 0, 1)} ${C}" transform="rotate(-90 48 48)" ${e.k ? '' : 'opacity="0"'}/></svg><b class="n">${Math.round(e.k / p.k * 100)}%</b></div></section>
    <div class="mac">${macroTile('Protein', 'p', e.p, p.p)}${macroTile('Carbs', 'c', e.c, p.c)}${macroTile('Fat', 'f', e.f, p.f)}</div>`}
    ${tips.length ? `<button class="card row" style="width:100%" data-a="tab" data-v="coach">${tile('coach', 'ta')}<span class="g"><h3>${h(tips[0].t)}</h3><small>${h(tips[0].b.split('. ')[0])}.</small></span><span class="ic" style="width:24px">${ic('r')}</span></button>` : ''}
    ${!full ? '' : `<section class="card"><button class="row" style="width:100%" data-a="weigh" data-d="${day}">${tile('weight', 'tf')}<span class="g"><h3>Weight</h3><small>${w ? 'Weighed ' + (now ? 'today' : 'that day') : 'Best in the morning, before eating'}</small></span><b class="n">${w ? kg1(w) + ' kg' : 'Add'}</b></button></section>`}
    ${fits.length ? `<section class="card"><h3>Fits what you have left</h3>${fits.map(x => `<button class="li" data-a="food" data-id="${h(x.food.id)}" data-g="${x.g}"><span class="g">${h(x.food.n)}<small>${amount(x.food, x.g)}</small></span><span class="n">${Math.round(x.p)} g protein<small style="text-align:right">${x.k} kcal</small></span></button>`).join('')}</section>` : ''}
    ${S.plates.filter(x => now || x.d === day).map(plateCard).join('')}
    ${MEALS.map(m => { const l = L.filter(x => x.meal === m); return l.length ? `<section class="card"><div class="row">${tile(...MEALIC[m])}<h3 class="g">${m}</h3><span class="m n">${nf(sum(l, x => x.k))} kcal</span></div>${l.map(x => `<button class="li" data-a="entry" data-id="${h(x.id)}"><span class="g">${h(x.n)}<small>${x.amt ? h(x.amt) : nf(x.g) + ' g'}${x.est ? ', photo estimate' : ''}</small></span><span class="n">${nf(x.k)}<small style="text-align:right">${Math.round(x.p)} g protein</small></span></button>`).join('')}</section>` : ''; }).join('')}
    ${nuCard(L)}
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
    if (!S.train) { F = stack.length ? F : (S.ask = S.ask || { days: '3', kit: 'gym', level: 'some' }); return `<h1>Training</h1><section class="card"><h3>Let me build your week</h3>${trainForm(S.ask)}<button class="pill main full" data-a="mkplan">Build my plan</button><button class="pill full" data-a="blank">I'll build it myself</button></section>${otherLog()}`; }
    const R = routine(S.train), i = nextWorkout(S), w = R[i], from = addDays(today(), -6), v = volume(S, from, today()), has = S.workouts.length;
    return `<h1>Training</h1>${S.draft ? `<section class="card"><h3>${h(S.draft.name)} is still open</h3><button class="pill main full" data-a="resume">Carry on</button></section>` : `<section class="card"><div class="row"><div class="g"><small>Next workout, about ${minutes(w)} min</small><h2>${h(w.n)}</h2></div><button class="pill" data-a="bld" data-i="${i}">Edit</button></div>${placeSeg()}${atPlace(S, w.ex).map(e => { const t = nextLift(S, e.n, today(), e); return `<button class="li" data-a="exinfo" data-n="${h(e.n)}"><span class="g">${h(e.n)}<small>${e.sets} sets of ${rg(e).lo} to ${rg(e).hi}${e.from ? ', instead of ' + h(e.from.toLowerCase()) : e.miss ? ', no kit for this here' : ''}</small></span><span class="n m">${t.kg ? nf(t.kg, 1) + ' kg x ' + t.r : t.kg === 0 ? 'x ' + t.r : 'pick weight'}</span></button>`; }).join('')}<button class="pill main full" data-a="start" data-i="${i}">Start</button>
    <div class="row wrap" style="margin-top:12px">${R.map((x, j) => j === i ? '' : `<button class="pill" data-a="start" data-i="${j}">${h(x.n)}</button>`).join('')}</div></section>`}
    ${otherLog()}
    <section class="card"><div class="row sb"><h3>Sets per muscle, last 7 days</h3></div>${has ? `${volKey}${volBars(v)}` : '<p class="m">Shows up after your first workout.</p>'}</section>
    ${has ? `<section class="card"><h3>History</h3>${[...S.workouts].sort((a, b) => a.d < b.d ? 1 : -1).slice(0, 12).map(x => `<button class="li" data-a="oldw" data-id="${x.id}"><span class="g">${h(x.name)}<small>${h(nice(x.d))}</small></span><span class="m n">${x.ex[0]?.min ? x.ex[0].min + ' min' : sum(x.ex, e => e.sets.length) + ' sets'}</span></button>`).join('')}</section>` : ''}
    <button class="pill full" data-a="plan">My plan and workouts</button>`;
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
const rg = e => { const x = EX[e.n] || S0; return { lo: e.lo || x.lo, hi: e.hi || x.hi }; };
const step = (a, x, v, lab, tail = '') => `<div class="stp">${icb(a, 'minus', 'Less ' + lab, x + ' data-v="-1"')}${v}${icb(a, 'plus', 'More ' + lab, x + ' data-v="1"')}</div>${tail}`;
const setTxt = s => (s.kg ? nf(s.kg, 2) + ' kg x ' : '') + s.r;
const mmss = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
/* Bar per muscle: the shaded band is the range where most people grow best, the bar turns red past what they recover from. */
const volBars = (v, only) => v.map(x => ({ ...x, z: zone(x, S.train && S.train.level) })).filter(x => x.z && (!only || only.includes(x.m))).map(x => { const top = Math.max(x.z.mrv, x.z.hi) * 1.15, c = { over: 'over', high: 'high', best: 'ok', ok: 'mid' }[x.z.is] || ''; return `<button class="vol" data-a="limit" data-m="${x.m}" data-days="${x.days}"><div class="mb"><span>${Mname(x.m)}</span><span class="n"><b>${nf(x.direct, 1)}</b> <span class="m">of ${x.z.lo === x.z.hi ? x.z.lo : x.z.lo + '-' + x.z.hi}</span></span></div><div class="bar"><u style="left:${x.z.lo / top * 100}%;width:${Math.max(2, (x.z.hi - x.z.lo) / top * 100)}%"></u><i class="${c}" style="width:${Math.min(100, x.direct / top * 100)}%"></i></div><small class="${x.z.is === 'over' ? 'bad' : x.z.is === 'best' ? 'ok' : ''}">${x.z.say}${x.sets > x.direct ? `, plus ${nf((x.sets - x.direct) * 2)} helping sets` : ''}${x.z.own ? ', your own range' : ''}</small></button>`; }).join('');
const volKey = '<p class="m">Hard sets aimed at each muscle. The shaded part is where most people grow best (MAV). Red means more than most people recover from (MRV), which rises when you train a muscle on more days. Tap a muscle to set your own range.</p>';
const placeSeg = () => `<label>Training at</label>${seg('place', S.place, [['home', 'My home gym'], ['gym', 'Another gym']])}${S.place === 'home' ? `<button class="m" style="min-height:44px;text-decoration:underline" data-a="homekit">What my home gym has</button>` : ''}`;
const amount = (f, g) => f.pc && Math.abs(g / f.pc[0] - Math.round(g / f.pc[0] * 2) / 2) < 0.02 ? `${nf(g / f.pc[0], 1)} ${f.pc[1]}${g / f.pc[0] > 1 ? 's' : ''} (${nf(g)} g)` : nf(g) + ' g';

/* ---------- photo of a plate ---------- */
const sending = new Set(), pics = {};
const PERR = { offline: 'No internet right now. The photo waits on your phone and goes out when you open the app with internet.', key: 'Google didn\'t accept the key. Check it in Settings.', credit: 'The Gemini credit is used up. Top it up, then try again.', limit: 'Google\'s limit is reached for now. Try again later.', busy: 'Google is busy. Try again in a few minutes.', unclear: 'It couldn\'t make sense of this photo. Try again, or log it by hand.', app: 'Google changed something, so the app needs an update.' };
const sizeOf = i => portion(i.x, i.g), plateSum = p => totals(p.items.map(sizeOf));
const plateCard = p => `<button class="card row" style="width:100%" data-a="openplate" data-id="${h(p.id)}">${tile('cam', 'ta')}<span class="g"><h3>Photo of your ${h(p.meal.toLowerCase())}${p.d === day ? '' : ', ' + h(nice(p.d).toLowerCase())}</h3><small>${sending.has(p.id) ? 'Estimating...' : p.st === 'ok' ? `About ${nf(plateSum(p).k)} kcal. Check it to add it.` : p.st === 'wait' && p.err === 'offline' ? 'Waiting for internet, not counted yet' : 'Not counted yet'}</small></span><span class="ic" style="width:24px">${ic('r')}</span></button>`;
const plateTotal = p => { const t = plateSum(p); return `<div class="big n" style="margin-top:14px">${nf(t.k)}<small style="letter-spacing:0;font-weight:500"> kcal, roughly</small></div><small class="n">${Math.round(t.p)} g protein, ${Math.round(t.c)} g carbs, ${Math.round(t.f)} g fat</small>`; };
const picOf = p => { const u = pics[p.id] ??= Bridge.plateImage(p.id); return u.startsWith('data:image/') ? `<img src="${h(u)}" alt="Your photo" class="pic">` : ''; };
function sendPlate(p) { if (sending.has(p.id)) return; p.st = 'wait'; delete p.err; sending.add(p.id); save(); Bridge.plateSend(p.id, p.note || '', FOODS.map(f => f.n)); }
function dropPlate(p) { S.plates = S.plates.filter(x => x !== p); delete pics[p.id]; Bridge.plateDrop(p.id); }
const retryPlates = () => S.plates.filter(p => p.st === 'wait' && (!p.err || p.err === 'offline')).forEach(sendPlate);

const SHEET = {
  plateinfo: () => { const on = Bridge.plateOn(); return head('Photo of a plate') + `<section class="card"><h3>${Bridge.preview ? 'Preview, nothing is sent' : on ? 'Switched on' : 'Switched off'}</h3><p>Take a picture of your food and get a list with estimated grams. You correct it, then it counts.</p><p><b>How good is it?</b> A rough guess. In a 2025 test, the better AI models were off by about a third on average, and too low on big plates. A label or a kitchen scale is always better.</p>
    <p><b>What gets sent?</b> Only the photo, your note about it and this app's list of food names, to Google's Gemini. Not your weight, your log or your name. Place and time are taken out of the photo.</p><p><b>What does it cost?</b> Roughly 1 to 2 cents a photo, from credit you buy at Google. It needs your own key, which stays locked on this phone.</p>
    <button class="pill ${on ? '' : 'main'} full" data-a="platekey">${on ? 'Change the key' : 'Put in my key'}</button>${on ? '<button class="pill full bad" data-a="plateoff">Switch off and forget the key</button>' : ''}</section>`; },
  syncinfo: () => { const on = Bridge.syncOn(); return head('PC version') + (!Bridge.cloudReady() ? '<section class="card"><h3>Not ready yet</h3><p>This still has to be set up on the PC once. Until then, everything works on your phone only.</p></section>' : `<section class="card"><h3>${on ? 'Connected' : 'Off'}</h3>${on ? `<p>${h(Bridge.account().email)}</p><p class="m sy">${h(syncText())}</p>` : '<p>Add things on your PC or your phone, and they show up on both.</p>'}
    <p><b>Where does it go?</b> Your phone keeps everything. A second copy of your food, weight and training goes to your own Firebase, on Google's servers, locked to your Google account.</p><p><b>When?</b> While the app is open and there's internet. Without internet it waits, nothing gets lost.</p>
    ${on ? '<button class="pill main full" data-a="syncnow">Sync now</button><button class="pill full bad" data-a="signout">Sign out</button>' : '<button class="pill main full" data-a="signin">Sign in with Google</button>'}</section>`); },
  more: () => { const L = dayLog(S, day), t = nuTotals(L), n = L.filter(nuIt).length; return head('Vitamins and more') + `<section class="card">${nuList(t)}</section><p class="m" style="padding:0 6px">A nutrient only counts where it is known, from the label or from the food tables for fresh foods: ${n} of your ${L.length} ${L.length === 1 ? 'food' : 'foods'} that day have some. So a low number can also mean it isn\'t on a label. ${NUNOTE}</p>`; },
  widgets: () => { const g = widgetData(S, today()), left = g.k - g.ek, m = (n, k) => `<div><small>${n}</small><b class="n">${g['e' + k]} of ${g[k]} g</b><div class="bar"><i style="background:var(--${k});width:${Math.min(100, g['e' + k] / g[k] * 100 || 0)}%"></i></div></div>`, plus = `<span class="wp">${ic('plus')}</span>`, put = (k, t) => `<button class="pill full" data-a="pin" data-v="${k}">${t}</button>`, w = g.live ? [g.live, 'In progress, tap to continue'] : !g.w ? ['Training', 'Tap to set up your plan'] : g.last === g.d ? ['Done for today', 'Next: ' + g.w.n] : [g.w.n, `Next up: ${g.w.ex} exercises, ${g.w.sets} sets`];
    return head('Widgets') + `<section class="card"><h3>Calories left</h3><div class="wall"><div class="wd"><div class="row"><div class="g"><div class="n wb">${nf(Math.abs(left))}</div><small>kcal ${left < 0 ? 'over' : 'left'}</small></div>${plus}</div><div class="wm">${m('Protein', 'p')}${m('Carbs', 'c')}${m('Fat', 'f')}</div></div></div><p class="m">Tap + to add food. Make it smaller and it shows calories and protein only.</p>${put('today', 'Put on home screen')}</section>
    <section class="card"><h3>Next workout</h3><div class="wall"><div class="wd row"><span class="wp">${ic('train')}</span><div class="g"><b>${h(w[0])}</b><small style="display:block">${h(w[1])}</small></div></div></div><p class="m">Tap it to open your training.</p>${put('train', 'Put on home screen')}</section>
    <section class="card"><h3>Add food</h3><div class="wall" style="display:grid;place-items:center">${plus}</div><p class="m">One round button, straight to Add food.</p>${put('add', 'Put on home screen')}</section>
    <p class="m" style="padding:14px 6px">Anyone who can see your unlocked home screen can read these.</p>`; },
  plate: f => { const p = f.p, busy = sending.has(p.id), meal = `<label>Meal</label>${seg('meal', p.meal, MEALS.map(m => [m, m]))}`;
    return head('Your plate', icb('rmplate', 'x', 'Delete this photo')) + picOf(p) + (busy ? '<section class="card"><h3>Estimating...</h3><p class="m">This can take up to a minute. You can go back, it carries on.</p></section>' : p.st !== 'ok' ?
      `<section class="card">${p.err ? `<p>${h(PERR[p.err] || PERR.unclear)}</p>` : ''}${field('pnote', 'Anything the photo doesn\'t show?', p.note, 'maxlength="300" placeholder="Fried in butter, big plate, half eaten"')}${meal}<button class="pill main full" data-a="sendplate">${p.err ? 'Try again' : 'Estimate it'}</button></section>` :
      `<section class="card"><p class="m">A rough guess from your photo, often too low on big plates. Fix what's wrong, oil and sauce matter most.</p><div id="ptot">${plateTotal(p)}</div>
      <div class="row wrap" style="gap:8px;margin:12px 0"><button class="pill g" data-a="scale" data-v="0.8">All smaller</button><button class="pill g" data-a="scale" data-v="1.25">All bigger</button></div>
      ${p.items.map((i, j) => `<div class="li"><span class="g">${h(i.n)}<small><span id="pk${j}">${nf(sizeOf(i).k)}</span> kcal${i.hid ? ', not visible, a guess' : ''}</small></span><input class="gr" inputmode="decimal" data-pg="${j}" value="${nf(i.g).replace(/,/g, '')}" aria-label="Grams of ${h(i.n)}"><span class="m">g</span>${icb('rmplateitem', 'x', 'Remove ' + h(i.n), `data-i="${j}"`)}</div>`).join('') || '<p>No food found in this photo. Add it by hand, or delete the photo.</p>'}
      <div class="row wrap" style="gap:8px;margin-top:12px"><button class="pill g" data-a="fat" data-id="u04053" data-g="14">+ 1 tbsp oil</button><button class="pill g" data-a="additem">Add a food</button></div>${meal}${p.items.length ? '<button class="pill main full" data-a="saveplate">Looks right, add it</button>' : ''}</section>`); },
  setup: f => `<h1 style="margin-top:20px">Hello</h1><p>A few things to work out your first target. After that it learns from what you log.</p><section class="card">${goalForm(f)}<label>The formula differs for</label>${seg('sex', f.sex, [['m', 'Male'], ['f', 'Female']])}<div class="two">${num('born', 'Year of birth', f.born, 'maxlength="4" placeholder="1995"')}${num('height', 'Height in cm', f.height)}</div>${num('kg', 'Weight in kg', f.kg)}<button class="pill main full" data-a="setup">Work it out</button></section><p class="m" style="padding:0 6px">Everything stays on this phone.</p>${Bridge.preview || !Bridge.cloudReady() ? '' : Bridge.syncOn() ? `<p class="m sy" style="text-align:center">${h(syncText())}</p>` : '<button class="pill full" data-a="signin">Used Fitness before? Sign in with Google</button>'}`,
  goal: f => head('Your goal') + `<section class="card">${goalForm(f)}<button class="pill main full" data-a="setgoal">Save</button></section>`,
  settings: () => head('Settings') + `<section class="card"><h3>Look</h3>${seg('theme', S.theme, [['light', 'Light'], ['dark', 'Dark']])}${seg('accent', S.accent, [['blue', 'Blue'], ['green', 'Green']])}</section>
    ${Bridge.pc ? `<section class="card"><h3>Your account</h3><p>${h(Bridge.account().email)}</p><div class="two" style="margin-top:12px"><button class="pill" data-a="export">Save a copy</button><button class="pill" data-a="signout">Sign out</button></div></section>` : ''}${S.profile ? `<section class="card"><h3>You</h3><div class="two">${num('born', 'Year of birth', S.profile.born)}${num('height', 'Height in cm', S.profile.height)}</div><button class="pill full" data-a="you">Save</button><button class="pill full" data-a="goal">Change goal and pace</button></section>` : ''}${Bridge.pc ? '' : `
    <section class="card"><button class="row" style="width:100%" data-a="syncinfo"><span class="g"><h3>PC version</h3><small class="${Bridge.syncOn() ? 'sy' : ''}">${Bridge.syncOn() ? h(syncText()) : 'Off'}</small></span><span class="ic" style="width:24px">${ic('r')}</span></button></section>
    <section class="card"><h3>Your data</h3><p class="m">${Bridge.syncOn() ? 'Kept on this phone, with a second copy in your own Firebase.' : 'Kept only on this phone.'} Save a copy now and then, so a lost phone doesn't mean lost months.</p><div class="two" style="margin-top:12px"><button class="pill" data-a="export">Save a copy</button><button class="pill" data-a="import">Load a copy</button></div></section>
    <section class="card"><button class="row" style="width:100%" data-a="widgets"><span class="g"><h3>Widgets</h3><small>For your home screen</small></span><span class="ic" style="width:24px">${ic('r')}</span></button></section>
    <section class="card"><button class="row" style="width:100%" data-a="plateinfo"><span class="g"><h3>Photo of a plate</h3><small>${Bridge.preview ? 'Off until you put in a key' : Bridge.plateOn() ? 'On' : 'Off'}</small></span><span class="ic" style="width:24px">${ic('r')}</span></button></section>
    <section class="card"><h3>App</h3><p class="m">Build ${h(Bridge.build())}</p><div id="upd" aria-live="polite">${updView()}</div></section>`}
    <p class="m" style="padding:14px 6px">Fresh foods: USDA food tables. Barcodes: Open Food Facts, looked up only when you scan something new.</p>${Bridge.preview ? '<button class="pill full" data-a="empty">Try it empty, from the first screen</button>' : ''}`,
  add: f => head(f.pick ? 'Add ingredient' : 'Add food') + `<input id="q" type="search" placeholder="2 eggs, 80g oats, banana" aria-label="Search food" value="${h(f.q || '')}" autocomplete="off" style="margin-top:12px">
    <div class="four">${[(Bridge.pc || Bridge.desk) ? null : ['guide', 'cam', 'New food by photo'], (Bridge.pc || Bridge.desk) ? null : ['scan', 'code', 'Scan barcode'], f.pick ? null : ['dish', 'pot', 'New dish'], ['newfood', 'pen', 'Type it in']].filter(Boolean).map(([a, i, t]) => `<button class="act" data-a="${a}">${ic(i)}${t}</button>`).join('')}</div>${f.pick || !Bridge.plateOn() ? '' : `<button class="card row" style="width:100%" data-a="plate">${tile('cam', 'ta')}<span class="g"><h3>Photo of your plate</h3><small>Rough estimate that you correct</small></span><span class="ic" style="width:24px">${ic('r')}</span></button>`}<div id="res">${results(f)}</div>`,
  portion: f => { const x = f.food, p = x.pc, g = grams(f), q = portion(x, g || 0), pl = planFor(S, day || today()), e = totals(dayLog(S, day || today())), left = pl ? pl.k - e.k - q.k + (f.old ? f.old.k : 0) : 0;
    return head(h(x.n)) + `<p class="m">${x.brand ? h(x.brand) + ', ' : ''}${nf(x.k)} kcal and ${nf(x.p, 1)} g protein per 100 g</p>${!f.old && stale(x) ? `<section class="card"><h3>Time to check the label again</h3><p class="m">You last checked it on ${new Date(dayNo(x.chk) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' })}. Makers change their recipes now and then.</p><div class="two" style="margin-top:12px">${Bridge.label ? '<button class="pill main" data-a="labelfix">New photo</button>' : '<button class="pill main" data-a="editfood">Check the numbers</button>'}<button class="pill" data-a="same">Still the same</button></div></section>` : ''}<section class="card">${p ? seg('unit', f.unit, [['g', 'Grams'], ['pc', h(p[1][0].toUpperCase() + p[1].slice(1)) + ` (${nf(p[0])} g)`]]) : ''}<input id="amt" inputmode="decimal" aria-label="Amount" value="${h(f.amt)}" style="font-size:30px;min-height:68px;text-align:center;margin-top:12px" autocomplete="off">
    <div class="row wrap" style="margin-top:10px;gap:8px">${(f.unit === 'pc' ? [1, 2, 3, 4] : [50, 100, 150, 200]).map(v => `<button class="pill g" data-a="amt" data-v="${v}">${v}</button>`).join('')}</div>
    <div id="live">${live(q, left, f)}</div>${f.pick ? '' : `<label>Meal</label>${seg('meal', f.meal, MEALS.map(m => [m, m]))}`}
    <button class="pill main full" data-a="log">${f.old ? 'Save' : f.pick ? 'Add to dish' : 'Add'}</button>${f.old ? '<button class="pill full bad" data-a="dellog">Remove</button>' : ''}</section>${x.nu ? `<details class="card" id="nub">${nuIn(x, g || 0)}</details>` : ''}${S.foods.includes(x) ? (Bridge.label ? '<button class="pill full" data-a="labelfix">Numbers wrong? Photo of label</button>' : '') + '<button class="pill full" data-a="editfood">Edit this food</button>' : ''}`; },
  guide: f => { const row = (a, i, t, done, sub) => `<button class="li" data-a="${a}" ${f.busy ? 'disabled' : ''}>${tile(i, done ? 'ta' : 'tc')}<span class="g">${t}<small>${h(done || sub)}</small></span><span class="n ${done ? 'ok' : 'm'}">${done ? '✓' : ''}</span></button>`, v = f.v;
    return head('New food by photo') + `${f.code && !v ? '<p class="m" style="padding:8px 6px 0">You don\'t have this barcode yet. Two photos and it\'s yours, next time you only scan it.</p>' : ''}<section class="card">${row('gshot', 'cam', '1. Nutrition label', v && `${v.k ?? '?'} kcal, ${v.p ?? '?'} g protein`, 'Fill the photo with the table')}${row('gfront', 'cam', '2. Front of the pack', f.pack && (f.pack.brand + ' ' + f.pack.n).trim(), 'For the name and brand')}${row('gcode', 'code', '3. Barcode', f.code, 'So next time you only scan it')}</section>
    ${f.busy ? '<p class="m" style="text-align:center">Looking it up...</p>' : `<button class="pill main full" data-a="${!v ? 'gshot' : !f.pack ? 'gfront' : f.code ? 'gdone' : 'gcode'}">${!v ? 'Start' : !f.pack ? 'Next: front of the pack' : f.code ? 'Next' : 'Next: barcode'}</button>${f.code && !v ? '<button class="pill full" data-a="online">Look it up in the public list instead</button>' : ''}${v ? '<button class="pill full" data-a="gdone">Skip the rest</button>' : ''}`}`; },
  food: f => head(f.id ? 'Edit food' : 'New food') + `${f.note ? `<p class="m" style="padding:8px 6px 0">${h(f.note)}</p>` : ''}${Bridge.label ? `<button class="pill full" data-a="label">${val(f.k) == null ? 'Photo of label' : 'Numbers wrong? Photo of label'}</button>` : ''}<section class="card">${field('n', 'Name', f.n, 'placeholder="Protein yogurt"')}${field('brand', 'Brand, if you like', f.brand)}${f.words && f.words.length ? `<p class="m" style="margin-top:12px">Read from the pack. Tap one to use it as the ${f.wf === 'brand' ? 'brand' : 'name'}.</p><div class="row wrap" style="gap:8px;margin-top:8px"><button class="chip" data-a="swapname">Swap name and brand</button>${f.words.map(w => `<button class="chip" data-a="word" data-v="${h(w)}">${h(w)}</button>`).join('')}</div>` : ''}<p style="margin-top:16px"><b>Per 100 g or 100 ml</b></p><div class="two">${num('k', 'Calories (kcal)', f.k)}${num('p', 'Protein', f.p)}${num('c', 'Carbs', f.c)}${num('f', 'Fat', f.f)}${num('fib', 'Fibre, if shown', f.fib)}${num('pc', 'One piece or portion (g)', f.pc)}</div>${nuForm(f)}<p id="chk">${check(f)}</p>${f.guide ? num('eat', 'How much did you have? (g or ml)', f.eat, 'placeholder="Empty: only save it"') + (f.pcn && val(f.pc) ? `<div class="row wrap" style="gap:8px;margin-top:8px"><button class="chip" data-a="por" data-v="1">1 portion (${nf(val(f.pc))} g)</button><button class="chip" data-a="por" data-v="2">2 portions</button></div>` : '') + `<label>Meal</label>${seg('meal', f.meal, MEALS.map(m => [m, m]))}` : ''}<button class="pill main full" data-a="savefood">${f.guide ? 'Save and add' : 'Save'}</button>${f.id ? '<button class="pill full bad" data-a="delfood">Remove from my foods</button>' : ''}</section>${f.code ? `<p class="m" style="padding:0 6px">Linked to barcode ${h(f.code)}, so next time you only scan it.</p>` : ''}`,
  dish: f => { const w = sum(f.items, i => i.g), t = totals(f.items); return head('New dish') + `<section class="card">${field('dn', 'Name', f.dn, 'placeholder="Sunday bolognese"')}${f.items.map((i, j) => `<div class="li"><span class="g">${h(i.n)}<small>${nf(i.g)} g, ${i.k} kcal</small></span>${icb('rmitem', 'x', 'Remove ' + h(i.n), `data-i="${j}"`)}</div>`).join('')}<button class="pill full" data-a="additem">Add ingredient</button>
    ${f.items.length ? `<div class="two">${num('cook', 'Weight once cooked (g)', f.cook, `placeholder="${nf(w)}"`)}${num('parts', 'Portions it makes', f.parts, 'placeholder="4"')}</div><p class="m">Whole dish: ${nf(t.k)} kcal, ${Math.round(t.p)} g protein. Weigh the cooked pot, because water boils off.</p><button class="pill main full" data-a="savedish">Save dish</button>` : ''}</section>`; },
  weigh: f => head(h(nice(f.d))) + `<section class="card">${num('wkg', 'Weight in kg', f.wkg, 'style="font-size:30px;min-height:68px;text-align:center"')}<button class="pill main full" data-a="saveweigh">Save</button>${S.weights[f.d] ? '<button class="pill full bad" data-a="delweigh">Remove</button>' : ''}</section>`,
  trainset: f => head('Training plan') + `<section class="card">${trainForm(f)}<button class="pill main full" data-a="mkplan">Save</button></section>`,
  cardio: f => head('Cardio or sport') + `<section class="card"><label>What<select id="ctype">${CARDIO.map(c => `<option ${c === f.ctype ? 'selected' : ''}>${c}</option>`).join('')}</select></label><div class="two">${num('min', 'Minutes', f.min)}${num('km', 'Kilometres, if any', f.km)}</div><p class="m">This doesn't add calories to today. What you burn is already part of your daily burn, so adding it again would count it twice.</p><button class="pill main full" data-a="savecardio">Save</button></section>`,
  work() {
    const w = S.draft, top = head(h(w.name), `<button class="pill ${w.ex.length && w.ex.every(e => e.sets.every(s => s.ok)) ? 'main' : ''}" data-a="finish">Finish</button>`);
    if (!w.ex.length) return top + '<section class="card"><h3>Start with your first exercise</h3><button class="pill main full" data-a="addex">Add exercise</button><button class="pill full bad" data-a="dropw">Cancel</button></section>';
    const i = w.cur = clamp(w.cur || 0, 0, w.ex.length - 1), e = w.ex[i], x = EX[e.n] || S0, open1 = e.sets.findIndex(s => !s.ok), j = e.sel ?? (open1 < 0 ? null : open1), s = j == null ? null : e.sets[j], id = `data-i="${i}" data-j="${j}"`;
    const pl = s && BARBELL.test(e.n) && s.kg > 20 ? plates(s.kg) : null, wu = !e.sets.some(s => s.ok) && e.sets[0].kg ? warmup(e.n, e.sets[0].kg) : [], nx = w.ex.findIndex((q, k) => k !== i && q.sets.some(s => !s.ok) && k > i), nxt = nx < 0 ? w.ex.findIndex((q, k) => k !== i && q.sets.some(s => !s.ok)) : nx;
    return top + `<div class="chips" id="exchips">${w.ex.map((q, k) => { const n = q.sets.filter(s => s.ok).length; return `<button class="chip ${k === i ? 'on' : ''}" data-a="cur" data-i="${k}" ${k === i ? 'aria-current="true"' : ''}>${n === q.sets.length ? '✓ ' : ''}${h(q.n)}${n && n < q.sets.length ? ` ${n}/${q.sets.length}` : ''}</button>`; }).join('')}<button class="chip" data-a="addex">+ Add</button></div>
    <section class="card night"><div class="row"><button class="g" data-a="exinfo" data-n="${h(e.n)}"><h2>${h(e.n)}</h2><small>${s ? `Set ${j + 1} of ${e.sets.length}, aim for ${rg(e).lo} to ${rg(e).hi} reps` : 'All sets done'}</small></button><button class="pill" data-a="swap" data-i="${i}">Swap</button></div>
    ${s ? `<div class="two" style="margin-top:16px;gap:12px"><div><small>${x.step ? 'Weight, kg' : 'Added weight, kg'}</small>${step('stepset', id + ' data-f="kg"', `<input inputmode="decimal" aria-label="Weight in kg" ${id} data-f="kg" value="${s.kg ?? ''}" placeholder="0">`, 'weight')}</div><div><small>Reps</small>${step('stepset', id + ' data-f="r"', `<input inputmode="numeric" aria-label="Reps" ${id} data-f="r" value="${s.r ?? ''}">`, 'reps')}</div></div>
      <p class="m" id="plates">${plateTxt(e.n, s.kg)}</p><button class="pill main full" style="min-height:62px;font-size:18px" data-a="setok" ${id}>${s.ok ? 'Save change' : 'Set done'}</button>${s.ok ? `<button class="pill full" data-a="setundo" ${id}>Not done after all</button>` : ''}` :
      `<label>How did it feel?</label>${seg('feel' + i, e.feel, [['easy', 'Easy, 3+ left'], ['right', 'Hard, 1 or 2 left'], ['max', 'Nothing left']])}${nxt >= 0 ? `<button class="pill main full" style="min-height:62px;font-size:18px" data-a="cur" data-i="${nxt}">Next: ${h(w.ex[nxt].n)}</button>` : '<button class="pill main full" style="min-height:62px;font-size:18px" data-a="finish">Finish workout</button>'}`}</section>
    ${w.rest ? '<div id="rest"><span id="restt"></span><span class="row" style="gap:18px"><button data-a="rest30"><b>+30 s</b></button><button data-a="restoff"><b>Skip</b></button></span></div>' : ''}
    <section class="card"><p class="m" style="margin:0 0 6px">${h(e.why)}</p>${wu.length ? `<div class="li"><span class="g">Warm up first<small>${wu.map(setTxt).join(', then ')}</small></span></div>` : ''}${e.sets.map((q, k) => `<button class="li ${k === j ? 'cur' : ''}" data-a="sel" data-i="${i}" data-j="${k}"><span class="g">Set ${k + 1}${e.last && e.last[k] ? `<small>Last time ${setTxt(e.last[k])}</small>` : ''}</span><b class="n ${q.ok ? '' : 'm'}">${q.kg == null ? 'pick weight' : setTxt(q)}</b><span class="tick ${q.ok ? 'on' : ''}">${ic('tick')}</span></button>`).join('')}
    <div class="row" style="margin-top:12px;gap:8px"><button class="pill g" data-a="addset" data-i="${i}">Add set</button><button class="pill g" data-a="rmset" data-i="${i}">Remove set</button></div>
    <label>Note for this exercise<input id="exnote" value="${h((S.notes || {})[e.n] || '')}" placeholder="Seat on 4, narrow grip" autocomplete="off"></label></section>
    <div class="four" style="grid-template-columns:repeat(3,1fr)"><button class="act" data-a="mvex" data-v="-1" ${i ? '' : 'disabled style="opacity:.35"'}>${ic('up')}Do earlier</button><button class="act" data-a="mvex" data-v="1" ${i < w.ex.length - 1 ? '' : 'disabled style="opacity:.35"'}>${ic('down')}Do later</button><button class="act" data-a="rmex">${ic('x')}Remove exercise</button></div>
    <button class="pill full bad" data-a="dropw">${w.edit ? 'Cancel changes' : 'Throw away this workout'}</button>`;
  },
  done: f => { const w = f.w; return `<h1 style="margin-top:20px">Well done</h1><section class="card hero"><small>${h(w.name)}</small><div class="sum" style="grid-template-columns:repeat(3,1fr)"><div><b>${sum(w.ex, e => e.sets.length)}</b><small>sets</small></div><div><b>${w.mins || '-'}</b><small>minutes</small></div><div><b>${nf(sum(w.ex, e => sum(e.sets, s => s.kg * s.r)))}</b><small>kg lifted in total</small></div></div></section>
    ${f.best.length ? `<section class="card"><h3>New bests</h3>${f.best.map(b => `<div class="li"><span class="g">${h(b.n)}</span><b class="n ok">${h(b.t)}</b></div>`).join('')}</section>` : ''}<section class="card"><h3>Next time</h3>${w.ex.map(e => { const t = nextLift(S, e.n, today(), e); return `<div class="li"><span class="g">${h(e.n)}<small>${h(t.why)}</small></span><b class="n">${t.kg ? nf(t.kg, 1) + ' kg x ' : ''}${t.r}</b></div>`; }).join('')}</section>${f.left ? `<p class="m" style="padding:10px 6px 0">${f.left} ${f.left === 1 ? 'set was' : 'sets were'} not ticked, so not saved.</p>` : ''}<button class="pill main full" data-a="back">Done</button>`; },
  plan() { const R = routine(S.train), adv = planAdvice(R, S.train.level); return head('My plan') + R.map((w, i) => `<section class="card"><div class="row"><button class="g" data-a="bld" data-i="${i}"><h3>${h(w.n)}</h3><small>${w.ex.length ? `${w.ex.length} exercises, about ${minutes(w)} min` : 'Empty'}</small></button>${i ? icb('mvw', 'up', 'Move up', `data-i="${i}" data-v="-1"`) : ''}${i < R.length - 1 ? icb('mvw', 'down', 'Move down', `data-i="${i}" data-v="1"`) : ''}<button class="pill" data-a="bld" data-i="${i}">Edit</button></div></section>`).join('') + `<button class="pill full" data-a="addw">Add a workout</button>
    <section class="card"><h3>What the coach thinks</h3>${adv.length ? adv.map(a => `<p>${h(a)}</p>`).join('') : '<p class="ok">✓ Every muscle gets enough, and none gets too much</p>'}${adv.some(a => /^(Nothing|Too little)/.test(a)) ? '<button class="pill main full" data-a="fill">Fill the gaps for me</button>' : ''}</section>
    <section class="card"><h3>Your week, muscle by muscle</h3>${volKey}${volBars(planVolume(R))}<p class="m">Limits from <a href="${SRC.rp[1]}" data-a="link" data-k="rp" target="_blank" rel="noopener">RP Strength</a>. They are averages, so your own results come first.</p></section><button class="pill full" data-a="trainset">Let the coach build it again</button>`; },
  bld: f => { const R = routine(S.train), w = R[f.i]; return head('Edit workout') + `<section class="card">${field('wn', 'Name', w.n)}<p class="m">${w.ex.length} exercises, about ${minutes(w)} min</p></section>${w.ex.map((e, k) => { const r = rg(e), d = `data-k="${k}"`; return `<section class="card"><div class="row"><div class="g"><h3>${h(e.n)}</h3><small>${(EX[e.n] || S0).m.map(mname).join(', ')}</small></div>${k ? icb('bmv', 'up', 'Move up', d + ' data-v="-1"') : ''}${k < w.ex.length - 1 ? icb('bmv', 'down', 'Move down', d + ' data-v="1"') : ''}${icb('brm', 'x', 'Remove ' + h(e.n), d)}</div>
      <div class="bg"><div><small>Sets</small>${step('bset', d + ' data-f="sets"', `<b class="n">${e.sets}</b>`, 'sets')}</div><div><small>Reps, from</small>${step('bset', d + ' data-f="lo"', `<b class="n">${r.lo}</b>`, 'reps')}</div><div><small>Reps, to</small>${step('bset', d + ' data-f="hi"', `<b class="n">${r.hi}</b>`, 'top reps')}</div><div><small>Rest</small>${step('bset', d + ' data-f="rest"', `<b class="n">${mmss(e.rest || restFor(e.n, r.lo))}</b>`, 'rest')}</div></div></section>`; }).join('')}
    <button class="pill main full" data-a="addex">Add exercises</button>${w.ex.length ? `<section class="card"><h3>These muscles over your whole week</h3>${volBars(planVolume(R), w.ex.flatMap(e => (EX[e.n] || S0).m))}</section>` : ''}<div class="two" style="margin-top:14px"><button class="pill" data-a="dupw">Duplicate</button><button class="pill bad" data-a="delwk">Delete workout</button></div>`; },
  pickex: f => head(f.swap ? 'Swap exercise' : 'Add exercises') + `<input id="exq" type="search" placeholder="Search or type your own" aria-label="Search exercise" value="${h(f.exq || '')}" style="margin-top:12px" autocomplete="off"><div class="chips">${['all', ...MUSCLES].map(m => `<button class="chip ${m === (f.mus || 'all') ? 'on' : ''}" data-a="mus" data-v="${m}">${m === 'all' ? 'All' : Mname(m) + (f.to === 'bld' ? ' ' + nf(pickVol(f).find(x => x.m === m).direct) : '')}</button>`).join('')}</div>${f.to === 'bld' && f.mus && f.mus !== 'all' ? `<section class="card">${volBars(pickVol(f), [f.mus])}</section>` : ''}<div id="exres" class="card">${exResults(f)}</div>${f.sel && f.sel.length ? `<div class="stick"><button class="pill main full" data-a="addsel">Add ${f.sel.length} ${f.sel.length === 1 ? 'exercise' : 'exercises'}</button></div>` : ''}`,
  limit: f => head(Mname(f.m)) + `<section class="card"><p class="m" style="margin:0">Weekly sets that work for you. ${S.limits[f.m] ? 'This is your own range.' : 'These are the averages for now.'}</p>${[['lo', 'Best range, from'], ['hi', 'Best range, to'], ['max', 'Too much above']].map(([k, t]) => `<div style="margin-top:14px"><small>${t}</small>${step('lim', `data-f="${k}"`, `<b class="n">${f[k]}</b>`, t.toLowerCase())}</div>`).join('')}<button class="pill main full" data-a="savelim">Save</button>${S.limits[f.m] ? '<button class="pill full" data-a="resetlim">Back to the averages</button>' : ''}</section><p class="m" style="padding:10px 6px">Growing and recovering well? Add a set or two. Always sore, or getting weaker? Take some off.</p>`,
  homekit: f => head('My home gym') + `<p class="m" style="padding:6px">Tick what you have. Exercises you can't do at home get swapped for the closest one that trains the same muscle.</p><section class="card">${Object.keys(KIT).map(k => `<button class="li" aria-pressed="${f.have.includes(k)}" data-a="kit" data-v="${k}"><span class="g">${KIT[k]}</span><span class="tick ${f.have.includes(k) ? 'on' : ''}">${ic('tick')}</span></button>`).join('')}<button class="pill main full" data-a="savekit">Save</button></section>`,
  newex: f => head('Your own exercise') + `<section class="card">${field('xn', 'Name', f.xn)}<label>Main muscles, so the coach can count it</label><div class="row wrap" style="gap:8px;margin-top:6px">${MUSCLES.map(m => `<button class="chip ${f.m.includes(m) ? 'on' : ''}" aria-pressed="${f.m.includes(m)}" data-a="xm" data-v="${m}">${Mname(m)}</button>`).join('')}</div><label>Weight goes up by</label>${seg('xs', f.xs, [['0', 'Body only'], ['1', '1 kg'], ['2', '2 kg'], ['2.5', '2.5 kg'], ['5', '5 kg']])}<button class="pill main full" data-a="savex">Save</button></section>`,
  exinfo: f => { const x = EX[f.n] || S0, l = past(S, f.n), t = nextLift(S, f.n, today(), S.draft && S.draft.ex.find(e => e.n === f.n)); return head(h(f.n)) + `<section class="card">${x.m.length ? `<p class="m">Works ${listOf(x.m.map(mname))}${x.h.length ? ', helped by ' + listOf(x.h.map(mname)) : ''}</p>` : ''}<h3 style="margin-top:8px">Next time: ${t.kg ? nf(t.kg, 1) + ' kg x ' : ''}${t.r} reps</h3><p>${h(t.why)}</p>${l.length > 1 ? `<svg class="ch" data-c="lift" role="img" aria-label="Strength over time"></svg><div class="tip" id="tip">${x.step ? 'Estimated heaviest single lift, in kg' : 'Most reps in one set'}</div>` : ''}</section>${l.length ? `<section class="card">${[...l].reverse().slice(0, 10).map(e => `<div class="li"><span class="g">${h(nice(e.d))}</span><span class="n m">${e.sets.map(s => (s.kg ? nf(s.kg, 1) + 'x' : '') + s.r).join(', ')}</span></div>`).join('')}</section>` : ''}`; },
  oldw: f => { const w = S.workouts.find(x => x.id === f.id); return head(h(w.name)) + `<p class="m" style="padding:0 6px">${h(nice(w.d, 1))}</p><section class="card">${w.ex.map(e => `<div class="li"><span class="g">${h(e.n)}</span><span class="n m" style="white-space:normal">${e.min ? e.min + ' min' + (e.km ? ', ' + nf(e.km, 1) + ' km' : '') : e.sets.map(s => (s.kg ? nf(s.kg, 1) + 'x' : '') + s.r).join(', ')}</span></div>`).join('')}${w.ex[0].min ? '' : '<button class="pill full" data-a="editw">Edit</button>'}<button class="pill full bad" data-a="delw">Remove</button></section>`; }
};
const live = (q, left, f) => `<div class="sum"><div><b>${nf(q.k)}</b><small>kcal</small></div><div><b>${nf(q.p, 1)}</b><small>protein</small></div><div><b>${nf(q.c, 1)}</b><small>carbs</small></div><div><b>${nf(q.f, 1)}</b><small>fat</small></div></div>${f.pick || !S.profile ? '' : `<p class="m" style="text-align:center">${left >= 0 ? nf(left) + ' kcal left after this' : nf(-left) + ' kcal over after this'}</p>`}`;
const grams = f => { const v = val(f.amt); return v == null ? null : f.unit === 'pc' ? v * f.food.pc[0] : v; };
function results(f) {
  const r = searchFoods(S, f.q || ''), y = addDays(day || today(), -1), m = mealNow(), prev = !f.pick && !(f.q || '').trim() && !dayLog(S, day).some(x => x.meal === m) ? dayLog(S, y).filter(x => x.meal === m) : [];
  return (prev.length ? `<button class="card row" style="width:100%" data-a="again" data-m="${m}"><span class="g"><h3>Same ${m.toLowerCase()} as the day before</h3><small>${h(prev.map(x => x.n).join(', '))}</small></span><span class="n">${nf(sum(prev, x => x.k))} kcal</span></button>` : '') +
    (r.list.length ? `<section class="card">${(f.q || '').trim() ? '' : '<h3>Your usual foods</h3>'}${r.list.map(x => { const g = r.g ?? (r.n && x.pc ? r.n * x.pc[0] : null); return `<button class="li" data-a="food" data-id="${h(x.id)}" ${g ? `data-g="${g}"` : ''}><span class="g">${h(x.n)}<small>${x.brand ? h(x.brand) + ', ' : ''}${g ? amount(x, g) : 'per 100 g'}</small></span><span class="n">${g ? portion(x, g).k : x.k} kcal</span></button>`; }).join('')}</section>` : (f.q || '').trim() ? `<section class="card"><h3>Not in the list yet</h3><p class="m">${Bridge.pc ? 'Type' : 'Take a photo of the label or type'} it in once, and it stays in your list.</p></section>` : '');
}
/* The week as it would be with the ticked exercises added at 3 sets each. */
const pickVol = f => { const R = routine(S.train), i = stack[stack.length - 2]?.data.i ?? 0; return planVolume(R.map((w, k) => k === i ? { ...w, ex: [...w.ex, ...(f.sel || []).map(n => ({ n, sets: 3 }))] } : w)); };
const exResults = f => { const q = plain((f.exq || '').trim()), mu = f.mus && f.mus !== 'all' ? f.mus : null, score = n => S.workouts.filter(w => w.ex.some(e => e.n === n)).length;
  const have = S.place === 'home' ? S.home : null, l = Object.keys(EX).filter(n => canDo(n, f.to === 'work' ? have : null) && (!q || q.split(' ').every(w => plain(n).includes(w))) && (!mu || EX[n].m.includes(mu)) && n !== f.swap).map(n => [n, score(n) + (mu && EX[n].m[0] === mu ? 0.5 : 0)]).sort((a, b) => b[1] - a[1]).map(x => x[0]);
  return l.map(n => { const on = f.sel && f.sel.includes(n); return `<button class="li" data-a="useex" data-n="${h(n)}" ${f.sel ? `aria-pressed="${on}"` : ''}><span class="g">${h(n)}<small>${EX[n].m.map(mname).join(', ')}${S.home && !canDo(n, S.home) ? ', not at home' : ''}</small></span>${f.sel ? `<span class="tick ${on ? 'on' : ''}">${ic('tick')}</span>` : ''}</button>`; }).join('') + (q && !l.some(n => plain(n) === q) ? `<button class="li" data-a="newex"><span class="g">Create "${h(f.exq.trim())}"<small>your own exercise</small></span>${ic('plus').replace('<svg', '<svg width="24" height="24" fill="none" stroke="var(--acc)" stroke-width="2"')}</button>` : '') || '<p class="m">Nothing here yet.</p>'; };
const plateTxt = (n, kg) => { if (!BARBELL.test(n) || !kg) return ''; if (kg === 20) return 'Just the 20 kg bar'; const p = plates(kg); return p ? `20 kg bar, each side: ${p.map(x => nf(x, 2)).join(' + ')}` : kg < 20 ? '' : 'Can\'t be loaded exactly on a 20 kg bar'; };
function check(f) {
  const v = Object.fromEntries(['k', 'p', 'c', 'f', 'fib'].map(x => [x, f[x] === '' || f[x] == null ? null : val(f[x])])), c = labelCheck(v);
  if (c.miss) return `<span class="m">Still missing: ${c.miss.map(x => ({ k: 'calories', p: 'protein', c: 'carbs', f: 'fat' })[x]).join(', ')}</span>`;
  return c.ok ? '<span class="ok">✓ The numbers add up</span>' : `<span class="bad">! ${c.over ? 'That is more than 100 g in 100 g.' : `Protein, carbs and fat make about ${c.est} kcal, not ${v.k}.`} Check them against the label.</span> <span class="m">Alcohol and sugar-free sweets can be off.</span>`;
}

/* ---------- charts ---------- */
function lineChart(svg, pts, dots, fmt) {
  const W = svg.clientWidth, H = svg.clientHeight || 210, L = 38, B = 24, all = [...pts, ...dots].map(p => p.v), pad = Math.max(0.5, (Math.max(...all) - Math.min(...all)) * 0.12), lo = Math.min(...all) - pad, hi = Math.max(...all) + pad;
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
let restI, buzzed;
function tickRest() {
  clearInterval(restI);
  const f = () => { const e = $('#restt'); if (!e || !S.draft || !S.draft.rest) return clearInterval(restI); const s = Math.ceil((S.draft.rest - Date.now()) / 1000); e.textContent = s > 0 ? 'Rest ' + mmss(s) : 'Ready for the next set'; $('#rest').classList.toggle('go', s <= 0);
    if (s <= 0 && buzzed !== S.draft.rest) { if (s > -3 && navigator.vibrate) navigator.vibrate([200, 120, 200]); buzzed = S.draft.rest; } };
  f(); restI = setInterval(f, 500);
}

/* ---------- actions ---------- */
const start = (name, plan, ex) => { S.draft = { id: uid(), name, plan, d: today(), t0: Date.now(), cur: 0, ex: ex.map(mkEx) }; save(); stack = []; draw(); open('work'); };
function mkEx(e) { const t = nextLift(S, e.n, today(), e), l = past(S, e.n).pop(); return { n: e.n, ...rg(e), rest: e.rest || restFor(e.n, rg(e).lo), why: (e.from ? `Instead of ${e.from.toLowerCase()} here. ` : '') + t.why, last: l ? l.sets : null, sets: Array.from({ length: e.sets || 3 }, () => ({ kg: t.kg, r: t.r })) }; }
/* First change to a coach-made plan turns it into his own copy. */
function mine() { if (!S.train.custom) S.train.custom = routine(S.train).map(w => ({ n: w.n, ex: w.ex.map(e => ({ ...e })) })); return S.train.custom; }
const move = (l, i, d) => { const j = i + d; if (j >= 0 && j < l.length) [l[i], l[j]] = [l[j], l[i]]; return clamp(j, 0, l.length - 1); };
const target = () => stack.some(s => s.name === 'work') ? 'work' : 'bld';
const stale = f => S.foods.includes(f) && f.chk && f.brand !== 'My dish' && dayNo(today()) - dayNo(f.chk) >= 365;      // recipes change, so a label is good for a year
function use(f) { if (S.foods.includes(f) && !f.chk) f.chk = today(); S.used[f.id] = { t: Date.now(), c: ((S.used[f.id] || {}).c || 0) + 1 }; }
function pickFood(f, g) {
  const last = [...S.log].reverse().find(l => l.fid === f.id), pick = stack.some(s => s.name === 'dish' || s.name === 'plate');
  g = g || (last && last.g) || (f.pc ? f.pc[0] : 100);
  const pc = f.pc && Math.abs(g / f.pc[0] * 2 - Math.round(g / f.pc[0] * 2)) < 0.02;
  open('portion', { food: f, unit: pc ? 'pc' : 'g', amt: String(pc ? r1(g / f.pc[0]) : r1(g)), meal: forMeal && stack.some(s => s.name === 'add') ? forMeal : mealNow(), pick });
}
const nuKeys = f => NUT.filter(d => (f['nu_' + d.k] ?? (f.nu || {})[d.k]) != null);
const nuForm = f => { const l = nuKeys(f), rest = NUT.filter(d => !l.includes(d)); return `${l.length ? `<p style="margin-top:16px"><b>Also on the label</b></p><div class="two">${l.map(d => num('nu_' + d.k, `${d.n} (${d.u})`, f['nu_' + d.k] ?? f.nu[d.k])).join('')}</div>` : ''}<label>Vitamins, minerals and more<select id="nuadd"><option value="">Add one by hand</option>${rest.map(d => `<option value="${d.k}">${d.n} (${d.u})</option>`).join('')}</select></label>`; };
const nuList = l => `<div class="nu">${l.map(d => `<div class="nul"><span>${d.n}${d.from ? `<small>from ${d.from} ${d.from === 1 ? 'food' : 'foods'}</small>` : ''}</span><b class="n">${nuFmt(d.v)} ${d.u}</b><span class="n m">${d.ref ? Math.round(d.v / d.ref * 100) + '%' : ''}</span></div>`).join('')}</div>`;
const nuIn = (x, g) => `<summary><b>${/^u\d/.test(x.id) ? 'Vitamins, minerals and more' : 'Everything on the label'}</b><small>${Object.keys(x.nu).length} more, for ${nf(g)} g</small></summary>${nuList(NUT.filter(d => x.nu[d.k] != null).map(d => ({ ...d, v: x.nu[d.k] * g / 100 })))}<p class="m">${NUNOTE}</p>`;
const NUNOTE = 'The % is the EU daily reference for an adult. For saturated fat, sugars and salt it is a ceiling, for the rest something to reach.';
const nuCard = L => { const t = nuTotals(L); return t.length ? `<button class="card row" style="width:100%" data-a="more">${tile('apple', 'tf')}<span class="g"><h3>Vitamins, minerals and more</h3><small>${t.length} listed, from ${L.filter(nuIt).length} of ${L.length} ${L.length === 1 ? 'food' : 'foods'}</small></span><span class="ic" style="width:24px">${ic('r')}</span></button>` : ''; };
const readForm = () => document.querySelectorAll('.sheet input[id],.sheet select[id]').forEach(i => F[i.id] = i.value);
const READ = 'Read from your photo. Check each number against the label before you save.', readNote = v => v.fixed ? `The photo lost a comma, so I set ${v.fixed.map(x => ({ p: 'protein to ' + v.p, c: 'carbs to ' + v.c, f: 'fat to ' + v.f })[x]).join(' and ')} to match the calories. Check it against the label.` : labelCheck(v).ok || labelCheck(v).miss ? READ : 'These numbers don\'t add up, so at least one was probably misread. Compare them with the label, or take the photo again.';
/* The photos are done: fill in the food. Numbers always come from the label, the name from the online list if it has one, else from the pack. */
function guided(p, old) {
  const g = F, k = g.pack || { n: '', brand: '', words: [] }, name = p && p.product_name, v = g.v || {};
  if (!g.v) { g.busy = false; drawSheet(); return toast('First the nutrition label'); }
  stack.pop(); open('food', { ...(old ? { id: old.id, pc: old.pc ? old.pc[0] : '' } : {}), ...(v.por && !(old && old.pc) ? { pc: v.por, pcn: 'portion' } : {}), n: name || k.n || g.q, brand: name ? (p.brands || '').split(',')[0] : k.brand, words: k.words, code: g.code, k: v.k, p: v.p, c: v.c, f: v.f, fib: v.fib, nu: nuOf(v), lab: true, guide: !g.pick, meal: mealNow(), note: readNote(v) + (old ? ' You already had this barcode, so saving updates it.' : name ? ' The name comes from the online list.' : k.n ? ' The name is a guess from the pack.' : '') });
}
const need = (c, t) => { if (!c) toast(t); return c; };

const ACT = {
  tab: d => { tab = d.v; dfood = ''; draw(); scrollTo(0, 0); }, back: () => { readForm(); close(); }, settings: () => open('settings'),
  day: d => { const n = addDays(day, +d.v); if (n <= today()) { day = n; draw(); } },
  link: (d, e) => { if (Bridge.link) { e.preventDefault(); Bridge.link(SRC[d.k][1]); } },
  seg(d) {
    const k = d.k, v = d.v; readForm();
    if (k === 'theme' || k === 'accent') { S[k] = v; look(); save(); } else if (k === 'place') { if (v === 'home' && !S.home) return open('homekit', { have: ['db', 'bench'] }); S.place = v; save(); return draw(); } else if (k === 'range') { range = +v; return draw(); }
    else if (k.startsWith('feel')) { S.draft.ex[+k.slice(4)].feel = v; save(); }
    else if (F.p && k === 'meal') { F.p.meal = v; F.p.note = F.pnote ?? F.p.note; save(); }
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
  add: d => { forMeal = d && d.m; open('add', { q: '' }); }, food: d => pickFood(findFood(S, d.id), d.g && +d.g),
  amt: d => { F.amt = d.v; drawSheet(); },
  log() {
    readForm(); const g = grams(F); if (!need(g > 0 && g <= 5000, 'Enter how much')) return;
    const f = F.food, q = { n: f.n, fid: f.id, g: r1(g), amt: amount(f, g), ...portion(f, g) };
    if (F.pick) { const i = stack.findIndex(s => s.name === 'dish' || s.name === 'plate'), to = stack[i].data; (to.p || to).items.push(to.p ? { n: f.n, fid: f.id, g: r1(g), x: { k: f.k, p: f.p, c: f.c, f: f.f, fib: f.fib } } : q); use(f); save(); return close(stack.length - 1 - i); }
    if (F.old) delete F.old.nu; if (F.old) Object.assign(F.old, q, { meal: F.meal }); else { S.log.push({ id: uid(), d: day, meal: F.meal, ...q }); use(f); }
    save(); stack = []; draw(); toast(F.old ? 'Saved' : `${f.n} added`);
  },
  entry: d => { const l = S.log.find(x => x.id === d.id), f = findFood(S, l.fid) || { id: l.fid, n: l.n, k: l.k / l.g * 100, p: l.p / l.g * 100, c: l.c / l.g * 100, f: l.f / l.g * 100, fib: l.fib == null ? null : l.fib / l.g * 100, ...(l.nu ? { nu: nuScale(l.nu, 100 / l.g) } : {}) }; pickFood(f, l.g); F.old = l; F.meal = l.meal; F.pick = false; drawSheet(); },
  dellog() { const l = F.old, i = S.log.indexOf(l); S.log.splice(i, 1); save(); stack = []; draw(); toast('Removed', () => S.log.splice(i, 0, l)); },
  again(d) { const l = dayLog(S, addDays(day, -1)).filter(x => x.meal === d.m).map(x => ({ ...x, id: uid(), d: day })); S.log.push(...l); save(); stack = []; draw(); toast(`${d.m} copied`, () => S.log = S.log.filter(x => !l.includes(x))); },
  partial() { const x = S.days[day] = S.days[day] || {}; x.partial = !x.partial; save(); draw(); },
  newfood: () => open('food', { n: F.q || '' }),
  scan: () => Bridge.scan(), label: () => { readForm(); Bridge.label(); },
  guide: () => { const q = F.q; open('guide', { q: q || '', pick: F.pick }); },
  gshot: () => Bridge.label(), gfront: () => Bridge.front(), gcode: () => Bridge.scan(true), gdone: () => guided(),
  labelfix() { ACT.editfood(); Bridge.label(); },
  word(d) { readForm(); F[F.wf || 'n'] = d.v; drawSheet(); }, swapname() { readForm(); [F.n, F.brand] = [F.brand || '', F.n || '']; drawSheet(); },
  savefood() {
    readForm(); const v = {}; for (const x of ['k', 'p', 'c', 'f']) { v[x] = val(F[x]); if (!need(v[x] != null, 'Fill in calories, protein, carbs and fat')) return; }
    if (!need(F.n.trim(), 'Give it a name') || !need(v.k <= 905 && v.p + v.c + v.f <= 101, 'Those numbers are too high for 100 g')) return;
    const f = { id: F.id || 'm' + uid(), n: F.n.trim(), brand: (F.brand || '').trim(), ...v, fib: F.fib === '' || F.fib == null ? null : val(F.fib) }; const nu = {}; for (const d of nuKeys(F)) { const x = val(F['nu_' + d.k] ?? F.nu[d.k]); if (x != null && x * GRAMS[d.u] <= 100) nu[d.k] = x; } if (Object.keys(nu).length) f.nu = nu; const pc = val(F.pc); if (pc) f.pc = [pc, F.pcn || 'piece']; if (F.code) f.code = F.code; if (F.src) f.src = F.src;
    const o = S.foods.find(x => x.id === f.id); f.chk = o && o.chk && !F.lab && ['k', 'p', 'c', 'f'].every(x => o[x] === f[x]) ? o.chk : today();
    const i = S.foods.findIndex(x => x.id === f.id); if (i >= 0) { if (f.pc && S.foods[i].pc && !F.pcn) f.pc[1] = S.foods[i].pc[1]; S.foods[i] = f; } else S.foods.push(f);
    const was = i >= 0, eat = F.guide ? val(F.eat) : null, meal = F.meal, por = was && !F.guide && stack.find(s => s.name === 'portion'); if (!need(eat == null || eat > 0 && eat <= 5000, 'Check how much you had')) return;
    let fixed = 0; if (was) S.log.forEach(l => { if (l.fid === f.id && l.d === today()) { delete l.nu; Object.assign(l, { n: f.n }, portion(f, l.g)); fixed++; } });      // wrong numbers logged today are put right, history stays
    const said = 'Saved' + (fixed ? ', and today\'s entries are corrected' : '');
    if (eat) { S.log.push({ id: uid(), d: day, meal, n: f.n, fid: f.id, g: r1(eat), amt: amount(f, eat), ...portion(f, eat) }); use(f); save(); stack = []; draw(); return toast(`${f.n} saved and added to ${meal}`); }
    save(); if (por) { por.data.food = f; if (!f.pc && por.data.unit === 'pc') { por.data.amt = ''; por.data.unit = 'g'; } stack = stack.slice(0, stack.indexOf(por) + 1); F = por.data; draw(); return toast(said); }
    stack = stack.filter(s => !['food', 'portion', 'guide'].includes(s.name)); if (was && !F.guide) { F = stack.length ? stack[stack.length - 1].data : {}; draw(); toast(said); } else pickFood(f);
  },
  same() { F.food.chk = today(); save(); drawSheet(); toast('Good for another year'); },
  online() { F.online = F.busy = true; drawSheet(); Bridge.lookup(F.code); },
  editfood() { const f = F.food; open('food', { ...f, pc: f.pc ? f.pc[0] : '' }); },
  delfood() { const f = S.foods.find(x => x.id === F.id); f.gone = true; save(); stack = []; draw(); toast('Removed', () => { delete f.gone; }); },
  dish: () => open('dish', { items: [] }), additem: () => { readForm(); open('add', { q: '', pick: true }); }, rmitem: d => { readForm(); F.items.splice(+d.i, 1); drawSheet(); },
  savedish() { readForm(); if (!need((F.dn || '').trim(), 'Give the dish a name')) return; const t = totals(F.items), w = val(F.cook) || sum(F.items, i => i.g), n = val(F.parts), per = x => r1(x / w * 100), known = F.items.every(i => i.fib != null);
    if (!need(per(t.p) + per(t.c) + per(t.f) <= 101, 'The cooked weight is too low for these ingredients')) return;
    const f = { id: 'm' + uid(), n: F.dn.trim(), brand: 'My dish', k: Math.round(t.k / w * 100), p: per(t.p), c: per(t.c), f: per(t.f), fib: known ? per(sum(F.items, i => i.fib)) : null }; { const t = nuTotals(F.items).filter(d => d.from === F.items.length); if (t.length) f.nu = Object.fromEntries(t.map(d => [d.k, r3(d.v / w * 100)])); } if (n > 0) f.pc = [r1(w / n), 'portion']; S.foods.push(f); save(); stack = stack.filter(s => s.name === 'add'); pickFood(f); },
  por(d) { readForm(); F.eat = String(r1(val(F.pc) * d.v)); drawSheet(); }, more: () => open('more'), syncinfo: () => open('syncinfo'), signin: () => Bridge.signIn(), syncnow: () => { delete M.err; syncNow(); if (!ready) draw(); },
  signout() { Bridge.signOut(); clearTimeout(syncT); M = freshSync(); checked = false; marks(); if (Bridge.pc) return; drawSheet(); toast('Signed out. Your phone keeps everything.'); },
  widgets: () => open('widgets'), pin: d => Bridge.pin(d.v),
  plateinfo: () => open('plateinfo'), platekey: () => Bridge.plateKey(), plateoff: () => { Bridge.plateOff(); draw(); toast('Switched off, the key is gone'); },
  plate: () => Bridge.plateOn() ? Bridge.plate() : open('plateinfo'),
  openplate: d => open('plate', { p: S.plates.find(p => p.id === d.id) }),
  sendplate() { readForm(); const p = F.p; p.note = (F.pnote || '').trim(); sendPlate(p); drawSheet(); },
  rmplate() { const p = F.p; dropPlate(p); save(); stack = []; draw(); toast('Photo deleted'); },
  rmplateitem: d => { F.p.items.splice(+d.i, 1); save(); drawSheet(); },
  scale: d => { F.p.items.forEach(i => i.g = Math.max(1, Math.round(i.g * d.v))); save(); drawSheet(); },
  fat: d => { const f = findFood(S, d.id), o = F.p.items.find(i => i.fid === d.id); if (o) { o.g = r1(o.g + +d.g); delete o.hid; } else F.p.items.push({ n: f.n, fid: f.id, g: +d.g, x: { k: f.k, p: f.p, c: f.c, f: f.f, fib: f.fib } }); save(); drawSheet(); },
  saveplate() { const p = F.p, l = p.items.filter(i => i.g > 0); if (!need(l.length, 'Nothing to add')) return; const t = plateSum(p);
    S.log.push(...l.map(i => ({ id: uid(), d: p.d, meal: p.meal, n: i.n, ...(i.fid ? { fid: i.fid } : {}), g: i.g, est: true, ...sizeOf(i) }))); dropPlate(p); save(); stack = []; draw(); toast(`${nf(t.k)} kcal added to ${p.meal.toLowerCase()}`); },
  weigh: d => open('weigh', { d: d.d, wkg: S.weights[d.d] || '' }),
  saveweigh() { readForm(); const k = val(F.wkg), t = trend(S), l = t[t.length - 1]; if (!need(k >= 35 && k <= 300, 'Enter your weight in kg')) return; if (l && Math.abs(k - l.t) > 5 && !F.sure) { F.sure = 1; return toast(`That is ${Math.abs(k - l.t).toFixed(1)} kg away from your trend. Tap Save again if it's right.`); } S.weights[F.d] = r1(k); save(); close(); toast('Weight saved'); },
  delweigh() { const d = F.d, k = S.weights[d]; delete S.weights[d]; save(); close(); toast('Removed', () => S.weights[d] = k); },
  mkplan() { const f = stack.length ? F : S.ask, old = S.train; S.train = { days: +f.days, kit: f.kit, level: f.level }; delete S.ask; save(); stack = []; draw(); if (old && old.custom) toast('New plan made', () => { S.train = old; }); },
  trainset: () => open('trainset', { days: String(clamp(S.train.days || 3, 2, 5)), kit: S.train.kit || 'gym', level: S.train.level || 'some' }),
  blank() { const f = S.ask; S.train = { days: +f.days, kit: f.kit, level: f.level, custom: [{ n: 'Workout A', ex: [] }] }; delete S.ask; save(); draw(); open('plan'); open('bld', { i: 0 }); },
  limit(d) { const z = zone({ m: d.m, sets: 0, direct: 0, days: +d.days }, S.train && S.train.level); open('limit', { m: d.m, lo: z.lo, hi: z.hi, max: z.mrv }); },
  lim(d) { const k = d.f; F[k] = clamp(F[k] + +d.v, 1, 60); if (k === 'lo') F.hi = Math.max(F.hi, F.lo); if (k === 'max') F.hi = Math.min(F.hi, F.max); F.lo = Math.min(F.lo, F.hi); F.max = Math.max(F.max, F.hi); drawSheet(); },
  savelim() { S.limits[F.m] = { lo: F.lo, hi: F.hi, max: F.max }; save(); close(); toast('Range saved'); }, resetlim() { delete S.limits[F.m]; save(); close(); toast('Back to the averages'); },
  homekit: () => open('homekit', { have: [...(S.home || [])] }), kit(d) { const k = F.have.indexOf(d.v); k < 0 ? F.have.push(d.v) : F.have.splice(k, 1); drawSheet(); }, savekit() { S.home = F.have; S.place = 'home'; save(); close(); },
  fill() { const l = mine(), was = JSON.stringify(l), a = fillGaps(S, l); save(); drawSheet(); toast(a.length ? `Added: ${a.join(', ')}` : 'Nothing to add', a.length ? () => { S.train.custom = JSON.parse(was); } : null); },
  plan: () => open('plan'), bld: d => open('bld', { i: +d.i }), mvw(d) { move(mine(), +d.i, +d.v); save(); drawSheet(); },
  addw() { const l = mine(); l.push({ n: 'Workout ' + String.fromCharCode(65 + l.length % 26), ex: [] }); save(); open('bld', { i: l.length - 1 }); },
  dupw() { const l = mine(), w = l[F.i]; l.splice(F.i + 1, 0, { n: w.n + ' copy', ex: w.ex.map(e => ({ ...e })) }); save(); close(); toast('Copied'); },
  delwk() { const l = mine(), i = F.i; if (!need(l.length > 1, 'Keep at least one workout')) return; const w = l.splice(i, 1)[0]; save(); close(); toast('Workout deleted', () => l.splice(i, 0, w)); },
  bmv(d) { move(mine()[F.i].ex, +d.k, +d.v); save(); drawSheet(); }, brm(d) { const l = mine()[F.i].ex, e = l.splice(+d.k, 1)[0]; save(); drawSheet(); toast(`${e.n} removed`, () => l.splice(+d.k, 0, e)); },
  bset(d) { const e = mine()[F.i].ex[+d.k], v = +d.v, worst = () => planVolume(S.train.custom).map(x => ({ ...x, z: zone(x, S.train.level) })).filter(x => x.z && x.z.is === 'over' && (EX[e.n] || S0).m.includes(x.m)), had = worst().length; Object.assign(e, rg(e)); if (d.f === 'sets') e.sets = clamp(e.sets + v, 1, 10); else if (d.f === 'rest') e.rest = clamp((e.rest || restFor(e.n, e.lo)) + v * 15, 15, 600); else { e[d.f] = clamp(e[d.f] + v, 1, 50); if (e.lo > e.hi) e[d.f === 'lo' ? 'hi' : 'lo'] = e[d.f]; } save(); drawSheet(); const o = worst()[0]; if (d.f === 'sets' && v > 0 && o && !had) toast(`${Mname(o.m)} is now at ${o.direct} sets a week. ${o.z.own ? 'Your limit is' : 'Most people recover from at most'} ${o.z.mrv}.`); },
  start: d => { const w = routine(S.train)[+d.i]; if (need(w.ex.length, 'Add exercises to it first')) start(w.n, +d.i, atPlace(S, w.ex)); }, free: () => S.draft ? open('work') : start('My workout', null, []), resume: () => open('work'),
  cur(d) { S.draft.cur = +d.i; delete S.draft.ex[+d.i].sel; save(); drawSheet(); $('.sheet').scrollTop = 0; }, sel(d) { S.draft.ex[+d.i].sel = +d.j; drawSheet(); $('.sheet').scrollTop = 0; },
  stepset(d) { const e = S.draft.ex[+d.i], s = e.sets[+d.j], x = EX[e.n] || S0; if (d.f === 'r') s.r = clamp((s.r || 0) + +d.v, 0, 200); else s.kg = Math.max(0, Math.round(((s.kg || 0) + d.v * (x.step || 2.5)) * 100) / 100); save(); drawSheet(); },
  setok(d) {
    const e = S.draft.ex[+d.i], j = +d.j, s = e.sets[j], x = EX[e.n] || S0, was = s.ok;
    if (!need(s.r > 0, 'Enter the reps') || !need(s.kg != null || !x.step, 'Enter the weight, or 0')) return;
    s.kg = s.kg || 0; s.ok = true; delete e.sel;
    if (!was) {
      for (const n of e.sets.slice(j + 1)) if (!n.ok) n.kg = s.kg;                 // the rest of the sets follow what he really used
      if (!S.draft.edit) S.draft.rest = Date.now() + e.rest * 1000;
      const old = past(S, e.n).filter(p => p.d < S.draft.d); if (old.length && !S.draft.edit && strength({ sets: [s] }, e.n) > Math.max(...old.map(p => strength(p, e.n)), ...e.sets.filter(q => q.ok && q !== s).map(q => strength({ sets: [q] }, e.n))) * 1.001) toast(`New best: ${setTxt(s)}`);
    }
    save(); drawSheet(); $('.sheet').scrollTop = 0;
  },
  setundo(d) { const e = S.draft.ex[+d.i]; e.sets[+d.j].ok = false; delete e.sel; save(); drawSheet(); },
  addset: d => { const e = S.draft.ex[+d.i], l = e.sets[e.sets.length - 1]; e.sets.push({ kg: l.kg, r: l.r }); save(); drawSheet(); },
  rmset: d => { const e = S.draft.ex[+d.i]; if (!need(e.sets.length > 1, 'To drop it completely, use Remove exercise')) return; const s = e.sets.pop(); delete e.sel; save(); drawSheet(); if (s.ok) toast('Set removed', () => e.sets.push(s)); },
  mvex(d) { S.draft.cur = move(S.draft.ex, S.draft.cur, +d.v); save(); drawSheet(); }, rmex() { const l = S.draft.ex, i = S.draft.cur, e = l.splice(i, 1)[0]; save(); drawSheet(); toast(`${e.n} removed`, () => l.splice(i, 0, e)); },
  restoff: () => { S.draft.rest = 0; save(); drawSheet(); }, rest30: () => { S.draft.rest = Math.max(S.draft.rest, Date.now()) + 30000; save(); tickRest(); },
  addex: () => { readForm(); open('pickex', { sel: [], to: target() }); }, swap: d => { const n = S.draft.ex[+d.i].n; open('pickex', { swap: n, i: +d.i, mus: (EX[n] || S0).m[0], to: 'work' }); }, mus: d => { F.mus = d.v; drawSheet(); },
  useex(d) { if (F.sel) { const k = F.sel.indexOf(d.n); k < 0 ? F.sel.push(d.n) : F.sel.splice(k, 1); return drawSheet(); } S.draft.ex[F.i] = mkEx({ n: d.n, sets: S.draft.ex[F.i].sets.length }); save(); close(); },
  addsel() { const l = F.sel, to = F.to; if (to === 'work') { S.draft.cur = S.draft.ex.length; l.forEach(n => S.draft.ex.push(mkEx({ n }))); } else { const w = mine()[stack[stack.length - 2].data.i]; l.forEach(n => w.ex.push({ n, sets: 3, lo: EX[n].lo, hi: EX[n].hi })); } save(); close(); },
  newex: () => open('newex', { xn: F.exq.trim(), m: [], xs: '2.5' }), xm(d) { readForm(); const k = F.m.indexOf(d.v); k < 0 ? F.m.push(d.v) : F.m.splice(k, 1); drawSheet(); },
  savex() { readForm(); const n = F.xn.trim(); if (!need(n, 'Give it a name') || !need(F.m.length, 'Pick at least one muscle') || !need(!Object.hasOwn(EX, n) && !['__proto__', 'constructor'].includes(n), 'That name is taken')) return; S.exs[n] = { n, m: F.m, h: [], lo: 8, hi: 12, step: +F.xs }; EX[n] = S.exs[n]; save(); close(); F.exq = ''; F.mus = 'all'; ACT.useex({ n }); },
  finish() {
    const w = S.draft, ex = w.ex.map(e => ({ n: e.n, lo: e.lo, hi: e.hi, feel: e.feel, sets: e.sets.filter(s => s.ok).map(s => ({ kg: s.kg, r: s.r })) })).filter(e => e.sets.length); if (!need(ex.length, 'Do at least one set first')) return;
    const o = { id: w.id, d: w.d, name: w.name, plan: w.plan, ex, mins: w.edit ? w.mins : Math.max(1, Math.round((Date.now() - w.t0) / 60000)) }, left = sum(w.ex, e => e.sets.filter(s => !s.ok).length), best = [];
    if (!w.edit) for (const e of ex) { const old = past(S, e.n); if (!old.length) continue; const a = Math.max(...old.map(p => strength(p, e.n))), b = strength(e, e.n); if (b > a * 1.001) best.push({ n: e.n, t: setTxt(e.sets.reduce((p, q) => strength({ sets: [q] }, e.n) > strength({ sets: [p] }, e.n) ? q : p)) }); }
    const i = S.workouts.findIndex(x => x.id === w.id); if (i >= 0) S.workouts[i] = o; else S.workouts.push(o); S.draft = null; save(); stack = []; tab = 'train'; draw(); if (w.edit) toast('Saved'); else open('done', { w: o, best, left });
  },
  editw() { if (!need(!S.draft, 'Finish the open workout first')) return; const w = S.workouts.find(x => x.id === F.id); S.draft = { ...w, edit: true, cur: 0, ex: w.ex.map(e => ({ ...e, ...rg(e), rest: restFor(e.n), why: 'Tap a set to change it.', sets: e.sets.map(s => ({ ...s, ok: true })) })) }; save(); stack = []; draw(); open('work'); },
  dropw() { const w = S.draft; S.draft = null; save(); stack = []; draw(); toast(w.edit ? 'Changes cancelled' : 'Workout thrown away', w.edit ? null : () => S.draft = w); },
  cardio: () => open('cardio', { ctype: 'Walk' }), savecardio() { readForm(); const m = val(F.min); if (!need(m > 0, 'Enter the minutes')) return; S.workouts.push({ id: uid(), d: today(), name: F.ctype, plan: null, ex: [{ n: F.ctype, min: m, km: val(F.km), sets: [] }] }); save(); close(); toast('Saved'); },
  exinfo: d => open('exinfo', { n: d.n }), oldw: d => open('oldw', { id: d.id }), delw() { const i = S.workouts.findIndex(w => w.id === F.id), w = S.workouts[i]; S.workouts.splice(i, 1); save(); close(); toast('Removed', () => S.workouts.splice(i, 0, w)); },
  export: () => Bridge.export(JSON.stringify({ ...S, plates: S.plates.filter(p => p.st === 'ok') })), import: () => Bridge.import(), update: () => { if (upd != null) return; updSet('check'); Bridge.update(); },
  empty: () => { const o = S; S = EMPTY(); S.theme = o.theme; S.accent = o.accent; stack = []; F = {}; draw(); }, sample: () => { stack = []; App.load(Bridge.load()); }
};

/* ---------- from the phone ---------- */
const App = {
  load(s) { let lost = !s; try { S = { ...EMPTY(), ...(s ? JSON.parse(s) : {}) }; } catch (e) { S = EMPTY(); lost = true; } try { M = { ...freshSync(), ...JSON.parse(Bridge.syncLoad() || '{}') }; } catch (e) { M = freshSync(); } if (lost) M = freshSync(); if (Bridge.pc) Object.assign(S, Bridge.looks()); Object.assign(EX, S.exs); LIMITS = S.limits; look(); draw(); glance(); Bridge.platesKeep(S.plates.map(p => p.id)); if (S.profile) retryPlates(); later(50); },
  front(j) { const t = stack[stack.length - 1]; if (!t || t.name !== 'guide') return; const p = packName(JSON.parse(j).lines || [], S.foods.map(f => f.brand)); if (!p.words.length) return toast('Couldn\'t read any words there. Try closer, or skip it.');
    F.pack = p; drawSheet(); if (!F.code) Bridge.scan(true); else if (F.v) guided(); },
  label(j) { const r = JSON.parse(j); if (r.error) return toast(r.error); const v = readLabel(r.words, r.angle || 0), t = stack[stack.length - 1];
    if (v.k == null && v.p == null && v.c == null) return toast('Couldn\'t read a nutrition table there. Get closer, fill the photo with the table and avoid glare.');
    if (t && t.name === 'guide') { F.v = v; drawSheet(); if (!F.pack) Bridge.front(); return; }
    if (t && t.name === 'food') for (const k in F) if (k.startsWith('nu_')) delete F[k];
    const f = { ...(t && t.name === 'food' ? F : { n: F.q || '', code: S.pending }), k: v.k, p: v.p, c: v.c, f: v.f, fib: v.fib, nu: nuOf(v), ...(v.por && !(t && t.name === 'food' && val(F.pc)) ? { pc: v.por, pcn: 'portion' } : {}), src: undefined, lab: true, note: readNote(v) }; delete S.pending; if (t && t.name === 'food') stack.pop(); open('food', f); },
  scanned(code) { code = String(code).replace(/\D/g, ''); if (!code) return; const f = S.foods.find(x => x.code === code && !x.gone), t = stack[stack.length - 1];
    if (t && t.name === 'guide') { F.code = code; if (f) return guided({ product_name: f.n, brands: f.brand }, f); if (F.pack) return guided(); F.busy = true; drawSheet(); return Bridge.lookup(code); }
    if (f) return pickFood(f); ACT.guide(); F.code = code; drawSheet(); },
  product(j) { const r = JSON.parse(j), code = r.code, p = r.product, t = stack[stack.length - 1]; if (t && t.name === 'guide' && !F.online) { if (F.busy && F.code === code) guided(p); return; }
    const n = p && p.nutriments || {}, g = k => n[k + '_100g'] == null || n[k + '_100g'] === '' ? null : r1(+n[k + '_100g']);
    const k = g('energy-kcal') ?? (g('energy') == null ? null : Math.round(g('energy') / 4.184)); delete S.pending;
    if (t && t.name === 'guide') { if (!F.busy || F.code !== code) return; F.busy = F.online = false; if (!p || k == null) { drawSheet(); return toast(r.offline ? 'No internet, so take the photos instead' : 'Not in the public list, so take the photos instead'); } stack.pop(); }
    if (p && k != null) return open('food', { n: p.product_name || '', brand: (p.brands || '').split(',')[0], code, k: Math.round(k), p: g('proteins'), c: g('carbohydrates'), f: g('fat'), fib: g('fiber'), nu: nuOff(n), src: 'off', note: 'Found online, where anyone can add products. Compare it with the label once, then it\'s yours.' });
    open('food', { code, n: '', note: r.offline ? 'No connection, so I couldn\'t look it up. Take a photo of the label or type it in, and the barcode will be remembered.' : 'Not in the online list. Take a photo of the label or type it in, and the barcode will be remembered.' }); },
  go(w) { if (!S.profile) return; if (stack.some(s => ['food', 'guide', 'portion', 'dish', 'plate'].includes(s.name))) return toast('Finish or close this first'); const was = stack.some(s => s.name === 'work'); if (was && w === 'train') return; stack = []; F = {}; day = today(); tab = w === 'train' ? 'train' : 'today'; draw(); scrollTo(0, 0); if (w === 'add') ACT.add(); },
  answer(j) { const r = JSON.parse(j), ok = Bridge.waits.get(r.n); Bridge.waits.delete(r.n); let body = null; try { body = JSON.parse(r.body || 'null'); } catch (e) { r.status = 500; } if (ok) ok({ status: r.status, body }); },
  signed(j) { const r = JSON.parse(j); if (r.error) return toast(SERR[r.error] || SERR.google); if (!r.ok) return draw(); M = freshSync(); checked = false; marks(); if (ready) { drawSheet(); toast('Signed in'); } else draw(); syncNow(); },
  plated(id) { const p = { id, d: day || today(), meal: mealNow(), st: 'new', items: [] }; S.plates.push(p); save(); stack = []; draw(); open('plate', { p }); },
  plateReady() { draw(); toast('Ready. Tap Add food, then Photo of your plate.'); },
  plateDone(j) { const r = JSON.parse(j), p = S.plates.find(x => x.id === r.id); sending.delete(r.id); if (!p) return; if (r.error === 'gone') { dropPlate(p); save(); if (F.p === p) stack = []; draw(); return toast('That photo is no longer on this phone'); }
    if (r.error) p.err = r.error; else { p.st = 'ok'; p.items = plateItems(r.items); } save(); const top = stack[stack.length - 1]; if (!top || F.p === p) draw(); if (F.p !== p && !r.error) toast('Your plate estimate is ready on Today'); },
  imported(s) { try { const o = JSON.parse(s); if (o.v !== 1 || !Array.isArray(o.log) || !o.weights) throw 0; const old = S; S = { ...EMPTY(), ...o }; M = freshSync(); checked = false; Object.assign(EX, S.exs); LIMITS = S.limits; look(); save(); stack = []; draw(); toast(Bridge.syncOn() ? 'Copy loaded, now combining it with the PC' : 'Copy loaded', () => { S = old; M = freshSync(); checked = false; look(); }); } catch (e) { toast('That file isn\'t a copy from this app'); } },
  toast, updating(t) { if (/^\d+$/.test(t)) return updSet(+t >= 100 ? 'install' : +t); updSet(null); toast(t); },
  back() { if (stack.length && S.profile) { readForm(); close(); return true; } if (tab !== 'today') { tab = 'today'; draw(); return true; } return false; }, resume() { if (upd === 'install') updSet(null); later(50); if (S && S.profile) retryPlates(); if (S && !stack.length) draw(); }, state: () => S
};
window.App = App;
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset, e); });
document.addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'nuadd') { if (t.value) { const k = t.value; readForm(); F['nu_' + k] = ''; drawSheet(); $('#nu_' + k).focus(); } }
  else if (t.id === 'q') { F.q = t.value; $('#res').innerHTML = results(F); }
  else if (t.id === 'exq') { F.exq = t.value; $('#exres').innerHTML = exResults(F); }
  else if (t.id === 'amt') { F.amt = t.value; const g = grams(F) || 0, q = portion(F.food, g), pl = planFor(S, day), l = (pl ? pl.k : 0) - totals(dayLog(S, day)).k - q.k + (F.old ? F.old.k : 0); $('#live').innerHTML = live(q, l, F); if ($('#nub')) $('#nub').innerHTML = nuIn(F.food, g); }
  else if (t.dataset.pg) { const i = F.p.items[+t.dataset.pg]; i.g = clamp(val(t.value) || 0, 0, 5000); $('#pk' + t.dataset.pg).textContent = nf(sizeOf(i).k); $('#ptot').innerHTML = plateTotal(F.p); save(); }
  else if (t.dataset.f) { const s = S.draft.ex[+t.dataset.i].sets[+t.dataset.j]; s[t.dataset.f] = val(t.value); save(); if (t.dataset.f === 'kg') $('#plates').textContent = plateTxt(S.draft.ex[+t.dataset.i].n, val(t.value)); }
  else if (t.id === 'exnote') { S.notes[S.draft.ex[S.draft.cur].n] = t.value; save(); }
  else if (t.id === 'wn') { mine()[F.i].n = t.value.trim() || 'Workout'; save(); }
  else if (stack.length && stack[stack.length - 1].name === 'food') { readForm(); $('#chk').innerHTML = check(F); }
});
document.addEventListener('focusin', e => { if (F.words && /^(n|brand)$/.test(e.target.id) && F.wf !== e.target.id) F.wf = e.target.id; if (e.target.matches('input[data-f],input[data-pg],#amt')) e.target.select(); });
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'amt') ACT.log(); if (e.key === 'Escape' && stack.length && S.profile) close(); });
setInterval(() => { if (!document.hidden && !going && S) later(0); }, Bridge.pc ? 20000 : 60000);
if (Bridge.pc) { addEventListener('beforeunload', e => { if (Bridge.syncOn() && dirty()) e.preventDefault(); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) later(50); }); }
/*DESK*/
let wide = DESK();
addEventListener('resize', () => { if (S && wide !== DESK()) { wide = DESK(); draw(); } document.querySelectorAll('svg.ch').forEach(s => CHART[s.dataset.c](s)); });
App.load(Bridge.load());
}
