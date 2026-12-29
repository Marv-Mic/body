/* Progress photos. The pictures are kept by the phone side only: never in S, so they can't reach the sync, the saved copy or the PC page. */
const POSES = [['front', 'Front'], ['side', 'Side'], ['back', 'Back']], shotSeen = new Map();
const shotData = () => { let o; try { o = JSON.parse(Bridge.shots()); } catch (e) { return null; }      // the PC has none; and trouble with photos never stops the rest
   return { later: o.later, l: o.all.map(n => ({ n, d: n.slice(0, 10), p: n.slice(11) })) }; };
const shotPic = (n, small) => { const k = n + (small ? '.s' : ''); if (!shotSeen.has(k)) { if (!small) for (const x of [...shotSeen.keys()].filter(x => !x.endsWith('.s')).slice(0, -1)) shotSeen.delete(x); shotSeen.set(k, Bridge.shotImage(n, !!small)); } return shotSeen.get(k); };
const fullDay = d => new Date(dayNo(d) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' });
const shotGap = (a, b) => { const n = dayNo(b) - dayNo(a), m = Math.round(n / 30.44), c = (v, t) => `${v} ${t}${v === 1 ? '' : 's'}`; return n < 14 ? c(n, 'day') : n < 60 ? c(Math.round(n / 7), 'week') : m < 24 ? c(m, 'month') : c(r1(m / 12), 'year'); };
/** What he weighed around that day, if he did. */
const shotKg = d => { const l = Object.keys(S.weights).filter(x => Math.abs(dayNo(x) - dayNo(d)) <= 7).sort((a, b) => Math.abs(dayNo(a) - dayNo(d)) - Math.abs(dayNo(b) - dayNo(d))); return l.length ? S.weights[l[0]] : null; };
/** Twice a year is enough. Says nothing until he has taken a first one. */
const shotDue = (o, now) => !!o && o.l.length > 0 && dayNo(now) - dayNo(o.l[o.l.length - 1].d) >= 182 && !(o.later > now);

function shotCard() {
  const o = shotData(); if (!o) return ''; const l = o.l[o.l.length - 1];
  return `<section class="card"><button class="row" style="width:100%" data-a="shots">${tile('cam', 'ta')}<span class="g"><h3>Progress photos</h3><small>${l ? 'Last taken ' + (l.d === today() ? 'today' : l.d === addDays(today(), -1) ? 'yesterday' : fullDay(l.d)) : 'Only on this phone'}</small></span><span class="ic" style="width:24px">${ic('r')}</span></button></section>`;
}
function shotNudge() {
  const o = shotData(); if (!shotDue(o, today())) return '';
  return `<section class="card"><h3>Time for new progress photos</h3><p class="m">The last ones are ${shotGap(o.l[o.l.length - 1].d, today())} old.</p><div class="two" style="margin-top:12px"><button class="pill main" data-a="shoot">Take them</button><button class="pill" data-a="shotlater">Not now</button></div></section>`;
}
Object.assign(SHEET, {
  shots: f => {
    const { l } = shotData(), days = [...new Set(l.map(x => x.d))].reverse(), can = POSES.filter(([p]) => l.filter(x => x.p === p).length > 1); let cmp = '';
    if (can.length) {
      if (!can.some(([p]) => p === f.p)) f.p = can[0][0]; const L = l.filter(x => x.p === f.p), has = n => L.some(x => x.n === n);
      if (!has(f.a)) f.a = L[0].n; if (!has(f.b)) f.b = L[L.length - 1].n;
      const side = (k, t) => { const x = L.find(q => q.n === f[k]), w = shotKg(x.d); return `<div><img src="${shotPic(x.n)}" alt="${t}, ${fullDay(x.d)}"><select data-shot="${k}" aria-label="${t}">${L.map(q => `<option value="${q.n}" ${q === x ? 'selected' : ''}>${new Date(dayNo(q.d) * 864e5).toLocaleDateString('en-GB', { timeZone: 'UTC', day: 'numeric', month: 'short', year: '2-digit' })}</option>`).join('')}</select>${w ? `<small>${kg1(w)} kg</small>` : ''}</div>`; }, a = f.a.slice(0, 10), b = f.b.slice(0, 10);
      cmp = `<section class="card"><h3>Compare</h3>${can.length > 1 ? `<div style="margin-top:10px">${seg('p', f.p, can)}</div>` : ''}<div class="vs">${side('a', 'Before')}${side('b', 'After')}</div>${a !== b ? `<p class="m" style="text-align:center;margin-bottom:0">${shotGap(a < b ? a : b, a < b ? b : a)} apart</p>` : ''}</section>`;
    }
    return head('Progress photos') + `<section class="card"><button class="pill main full" style="margin-top:0" data-a="shoot">${l.some(x => x.d === today()) ? 'Take today\'s again' : l.length ? 'Take new ones' : 'Take the first ones'}</button><p class="m" style="margin-bottom:0">${l.length ? 'Same place, light and clothes as last time make them easiest to compare.' : 'Front, side and back, with a timer. Put the phone down somewhere at waist height. Next time your last photo shows faintly on top, so you stand the same way.'} They stay on this phone only, so if the phone is lost they are gone.</p></section>${cmp}`
      + days.map(d => `<section class="card"><h3>${fullDay(d)}</h3><div class="shs">${POSES.map(([p, n]) => { const x = l.find(q => q.d === d && q.p === p); return x ? `<button data-a="shot" data-n="${x.n}"><img src="${shotPic(x.n, true)}" alt="${n}, ${fullDay(d)}"><small>${n}</small></button>` : ''; }).join('')}</div></section>`).join('');
  },
  shot: f => head(`${POSES.find(([p]) => p === f.n.slice(11))[1]}<small>${fullDay(f.n.slice(0, 10))}</small>`) + `<img class="shot" src="${shotPic(f.n)}" alt=""><button class="full m" style="text-align:center;margin-top:10px" data-a="shotdel">Delete this photo</button>`
});
Object.assign(ACT, {
  shots: () => open('shots'), shot: d => open('shot', { n: d.n }),
  shoot: () => { if (!stack.some(s => s.name === 'shots')) open('shots'); Bridge.shoot(); },
  shotlater: () => { Bridge.shotLater(addDays(today(), 30)); draw(); toast('I\'ll ask again in a month'); },
  shotdel: () => { Bridge.shotDrop(F.n); shotSeen.clear(); close(); toast('Deleted', () => Bridge.shotBack()); }
});
document.addEventListener('change', e => { const k = e.target.dataset && e.target.dataset.shot; if (k) { F[k] = e.target.value; drawSheet(); } });
