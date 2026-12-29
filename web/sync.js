/* Keeps the phone and the PC the same. Every entry is one record with its own id and the time it was last changed.
   The newest change to a record wins, a deletion is remembered as a change, and sending the same thing twice changes nothing. */
const SYNC = {
  food: { log: ['log', 'id'], food: ['foods', 'id'], day: ['days'] },
  body: { profile: ['profile', 1], weight: ['weights'], plan: ['plans', 'd'] },
  train: { train: ['train', 1], home: ['home', 1], workout: ['workouts', 'id'], ex: ['exs'], note: ['notes'], limit: ['limits'] }
};
const freshSync = what => ({ rev: 0, epoch: '', what: what || Object.keys(SYNC), seen: [], max: 1, b: {}, last: 0 });   // b: key -> [fingerprint, changed at, sent?]
const print = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const kindOf = k => k.slice(0, k.indexOf(':'));
const groupOf = k => Object.keys(SYNC).find(g => Object.hasOwn(SYNC[g], kindOf(k)));

function records(S, what) {
  const m = new Map();
  for (const g of what) for (const [k, [f, id]] of Object.entries(SYNC[g])) {
    if (id === 1) { if (S[f]) m.set(k + ':', JSON.stringify(S[f])); }
    else if (id) S[f].forEach(x => m.set(`${k}:${x[id]}`, JSON.stringify(x)));
    else for (const i in S[f] || {}) m.set(`${k}:${i}`, JSON.stringify(S[f][i]));
  }
  for (const k of m.keys()) if (k.length > 300 || m.get(k).length > 40000) m.delete(k);      // the sheet can't hold these
  return m;
}
/* Notes what changed on this device since the last look. */
function stamp(S, M, now) {
  const cur = records(S, M.what), live = Object.keys(M.b).filter(k => M.b[k][0] && M.what.includes(groupOf(k))), gone = live.filter(k => !cur.has(k));
  // Half of everything vanishing at once is a lost file, not a person deleting: start over and fetch it back.
  if (gone.length > 30 && gone.length > live.length / 2) { Object.assign(M, freshSync(M.what)); return stamp(S, M, now); }
  let t = 0; const T = () => t || (t = M.max = Math.max(now, M.max + 1));
  for (const [k, v] of cur) { const p = print(v), b = M.b[k]; if (!b || b[0] !== p) M.b[k] = [p, M.seen.includes(groupOf(k)) ? T() : b ? b[1] : 1, 0]; }
  for (const k of gone) M.b[k] = ['', T(), 0];
  M.seen = [...M.what];
}
function unsent(S, M) { const cur = records(S, M.what); return Object.keys(M.b).filter(k => !M.b[k][2] && M.what.includes(groupOf(k))).map(k => ({ k, t: M.b[k][1], v: cur.get(k) ?? null })); }
function putRecord(S, k, v) {
  const kind = kindOf(k), id = k.slice(kind.length + 1), [f, by] = SYNC[groupOf(k)][kind], o = v == null ? null : JSON.parse(v);
  if (by === 1) S[f] = o;
  else if (by) { const i = S[f].findIndex(x => x[by] === id); if (!o) { if (i >= 0) S[f].splice(i, 1); } else if (o[by] !== id) return; else if (i >= 0) S[f][i] = o; else S[f].push(o); }
  else if (!o) delete S[f][id]; else S[f][id] = o;
}
/* Takes in what the other side changed. On a tie the sheet is right, so a freshly set up phone can't overwrite older data. Returns how many records are different now. */
function merge(S, M, list) {
  const cur = records(S, M.what), sorted = new Set(); let n = 0;
  for (const { k, t, v } of list) {
    const g = groupOf(k); M.max = Math.max(M.max, t); if (!g || !M.what.includes(g) || k.includes('__proto__')) continue;
    const b = M.b[k], mine = cur.get(k) ?? '', theirs = v ?? '';
    if (b && t < b[1]) continue;
    if (theirs !== mine) { putRecord(S, k, v); n++; sorted.add(kindOf(k)); }
    M.b[k] = [theirs && print(theirs), t, 1];
  }
  const by = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
  if (sorted.has('plan')) S.plans.sort(by); if (sorted.has('workout')) S.workouts.sort((a, b) => by(a, b) || (a.id < b.id ? -1 : 1)); if (sorted.has('log')) S.log.sort(by);
  return n;
}
