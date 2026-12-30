/* Keeps the phone, the PC and the copy in the cloud the same. Every entry is one record with its own id and the time it was last changed.
   The newest change to a record wins, a deletion is remembered as a change, and sending the same thing twice changes nothing. */
const SYNC = { log: ['log', 'id'], food: ['foods', 'id'], day: ['days'], profile: ['profile', 1], weight: ['weights'], plan: ['plans', 'd'],
  train: ['train', 1], home: ['home', 1], workout: ['workouts', 'id'], ex: ['exs'], note: ['notes'], limit: ['limits'],
  meal: ['meals', 'id'], size: ['sizes'], word: ['words'], ticket: ['tickets', 'id'] };
const freshSync = () => ({ at: 0, seen: false, max: 1, b: {}, last: 0 });   // b: key -> [fingerprint, changed at, sent?]
const print = s => { let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } a = Math.imul(a ^ a >>> 16, 2246822507) ^ Math.imul(b ^ b >>> 13, 3266489909); b = Math.imul(b ^ b >>> 16, 2246822507) ^ Math.imul(a ^ a >>> 13, 3266489909); return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36); };
const kindOf = k => k.slice(0, k.indexOf(':'));

function records(S) {
  const m = new Map();
  for (const [k, [f, id]] of Object.entries(SYNC)) {
    if (id === 1) { if (S[f]) m.set(k + ':', JSON.stringify(S[f])); }
    else if (id) (S[f] || []).forEach(x => m.set(`${k}:${x[id]}`, JSON.stringify(x)));
    else for (const i in S[f] || {}) m.set(`${k}:${i}`, JSON.stringify(S[f][i]));
  }
  return m;
}
/* Notes what changed on this device since the last look. */
function stamp(S, M, now) {
  const cur = records(S), live = Object.keys(M.b).filter(k => M.b[k][0]), gone = live.filter(k => !cur.has(k));
  // Half of everything vanishing at once is a lost file, not a person deleting: start over and fetch it back.
  if (gone.length > 30 && gone.length > live.length / 2) { Object.assign(M, freshSync()); return stamp(S, M, now); }
  let t = 0; const T = () => t || (t = M.max = Math.max(now, M.max + 1));
  for (const [k, v] of cur) { const p = print(v), b = M.b[k]; if (!b || b[0] !== p) M.b[k] = [p, M.seen ? T() : 1, 0]; }
  for (const k of gone) M.b[k] = ['', T(), 0];
  M.seen = true;
}
function unsent(S, M) { const cur = records(S); return Object.keys(M.b).filter(k => !M.b[k][2]).map(k => ({ k, t: M.b[k][1], v: cur.get(k) ?? null })); }
const isNews = (M, c) => { const b = M.b[c.k]; return Object.hasOwn(SYNC, kindOf(c.k)) && (!b || c.t > b[1] || c.t === b[1] && b[0] !== (c.v == null ? '' : print(c.v))); };
function putRecord(S, k, v) {
  const kind = kindOf(k), id = k.slice(kind.length + 1), [f, by] = SYNC[kind], o = v == null ? null : JSON.parse(v);
  if (by === 1) S[f] = o;
  else if (by) { S[f] = S[f] || []; const i = S[f].findIndex(x => x[by] === id); if (!o) { if (i >= 0) S[f].splice(i, 1); } else if (o[by] !== id) return; else if (i >= 0) S[f][i] = o; else S[f].push(o); }
  else { S[f] = S[f] || {}; if (!o) delete S[f][id]; else S[f][id] = o; }
}
/* Takes in what the other side changed. On a tie the cloud is right, so a freshly set up phone can't overwrite older data. Returns how many records are different now. */
function merge(S, M, list) {
  const cur = records(S), kinds = new Set(); let n = 0;
  for (const { k, t, v } of list) {
    const kind = kindOf(k); if (!Object.hasOwn(SYNC, kind) || k.includes('__proto__') || !(t > 0)) continue;
    M.max = Math.max(M.max, t); const b = M.b[k], mine = cur.get(k) ?? '', theirs = v ?? '';
    if (b && t < b[1]) continue;
    if (theirs !== mine) { putRecord(S, k, v); n++; kinds.add(kind); }
    M.b[k] = [theirs && print(theirs), t, 1];
  }
  const by = (a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0;
  if (kinds.has('plan')) S.plans.sort(by); if (kinds.has('workout')) S.workouts.sort((a, b) => by(a, b) || (a.id < b.id ? -1 : 1)); if (kinds.has('log')) S.log.sort(by);
  return n;
}

/* ---------- the copy in Firebase (Firestore) ----------
   Records are packed together, about a day of food per document, so a year is a few hundred documents and stays far inside the free plan.
   A document is only written if nobody changed it since we read it, so two devices saving at once can't undo each other.
   (Google keeps real transactions over this web address for servers; a signed-in person gets a 403.) */
const bucketOf = k => { const kind = kindOf(k), id = k.slice(kind.length + 1), n = { log: 3, food: 3, workout: 2, weight: 4, day: 4, plan: 4 }[kind]; return n ? `${kind}-${id.slice(0, n).replace(/[^\w]/g, '_')}` : kind; };
const bucketCount = M => new Set(Object.keys(M.b).filter(k => M.b[k][2]).map(bucketOf)).size;
class CloudError extends Error { constructor(why) { super(why); this.why = why; } }
async function exchange(http, path, { at, changes, known }) {
  const ask = async (op, body) => {
    const r = await http(op, body); if (r.status === 200) return r.body;
    throw new CloudError(r.status === 0 ? 'offline' : r.status === 401 ? 'signin' : r.status === 403 ? 'account' : r.status === 409 || op === 'commit' && (r.status === 400 || r.status === 404) ? 'again' : r.status === 429 ? 'limit' : r.status >= 500 ? 'busy' : 'cloud');
  };
  const unpack = d => { try { const o = JSON.parse(d.fields.r.stringValue); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } };
  const by = new Map(); for (const c of changes) { const b = bucketOf(c.k); by.has(b) ? by.get(b).push(c) : by.set(b, [c]); }
  // A cloud with less in it than we already sent has been emptied: send everything again instead of believing it.
  if (known) { const c = await ask('runAggregationQuery', { structuredAggregationQuery: { structuredQuery: { from: [{ collectionId: 'body' }] }, aggregations: [{ alias: 'n', count: {} }] } }); if (Number(c[0].result.aggregateFields.n.integerValue) < known) return { resend: true }; }
  const names = [...by.keys()];
  for (let i = 0; i < names.length; i += 50) for (let go = 0; ; go++) try {
    const part = names.slice(i, i + 50);
    const have = new Map((await ask('batchGet', { documents: part.map(b => `${path}/body/${b}`) })).filter(x => x.found).map(x => [x.found.name.split('/').pop(), { o: unpack(x.found), at: x.found.updateTime }]));
    const writes = [];
    for (const b of part) { const was = have.get(b), o = new Map(Object.entries(was ? was.o : {})); let n = 0; for (const c of by.get(b)) { const old = o.get(c.k); if (!old || c.t > old[0]) { o.set(c.k, [c.t, c.v]); n++; } }
      if (n) writes.push({ update: { name: `${path}/body/${b}`, fields: { r: { stringValue: JSON.stringify(Object.fromEntries(o)) } } }, updateTransforms: [{ fieldPath: 'u', setToServerValue: 'REQUEST_TIME' }], currentDocument: was ? { updateTime: was.at } : { exists: false } }); }
    if (writes.length) await ask('commit', { writes }); break;
  } catch (e) { if (e.why !== 'again' || go > 3) throw e.why === 'again' ? new CloudError('busy') : e; await new Promise(r => setTimeout(r, 200 * (go + 1) + Math.random() * 300)); }
  // Ask from two minutes before the last answer, so a save that was still on its way then isn't missed. Seeing a record twice is harmless.
  const from = at ? { where: { fieldFilter: { field: { fieldPath: 'u' }, op: 'GREATER_THAN', value: { timestampValue: new Date(at - 120000).toISOString() } } } } : {};
  const docs = (await ask('runQuery', { structuredQuery: { from: [{ collectionId: 'body' }], ...from } })).filter(x => x.document).map(x => x.document), out = []; let last = at;
  for (const d of docs) { last = Math.max(last, Date.parse(d.fields.u.timestampValue) || 0); for (const [k, x] of Object.entries(unpack(d))) if (Array.isArray(x)) out.push({ k, t: x[0], v: x[1] }); }
  return { at: last, changes: out };
}
