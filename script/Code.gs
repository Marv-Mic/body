// Body, PC version. This script lives inside one Google Sheet and can only touch that sheet.
// - You, signed in to your own Google account, open the web page and see the app.
// - Your phone talks to it with a secret key it made itself when it scanned the code on this page.
// Everyone else gets an empty page. Every function a web page could call checks isOwner_() first. Names ending in _ can't be called.

const DATA = 'Data (app only)', FOOD = 'Food log';
const KEY = /^(log|food|day|profile|weight|plan|train|home|workout|ex|note|limit):[^\n]{0,300}$/;

function isOwner_() {
  const me = Session.getEffectiveUser().getEmail();
  return !!me && Session.getActiveUser().getEmail() === me;
}
function props_() { return PropertiesService.getScriptProperties(); }
function print_(s) { return Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s))); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doGet() {
  if (!isOwner_()) return HtmlService.createHtmlOutput('<p style="font-family:sans-serif;padding:24px">Nothing to see here. If this is your page, sign in to Google with your own account and open it again.</p>');
  return HtmlService.createHtmlOutputFromFile('Page').setTitle('Body').addMetaTag('viewport', 'width=device-width,initial-scale=1');
}

// ---- called by the PC page ----
function syncPage(text) {
  if (!isOwner_()) throw new Error('Only the owner can open this.');
  return JSON.stringify(exchange_(JSON.parse(text)));
}
/** A code for the phone to scan: works once, for 10 minutes. */
function pairCode() {
  if (!isOwner_()) throw new Error('Only the owner can do this.');
  const code = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  props_().setProperty('PAIR', JSON.stringify({ p: print_(code), until: Date.now() + 600000 }));
  return 'BODY1 ' + ScriptApp.getService().getUrl() + ' ' + code;
}
function phoneState() {
  if (!isOwner_()) throw new Error('Only the owner can do this.');
  return { paired: !!props_().getProperty('PHONE'), seen: Number(props_().getProperty('SEEN') || 0) };
}
function dropPhone() {
  if (!isOwner_()) throw new Error('Only the owner can do this.');
  props_().deleteProperty('PHONE'); props_().deleteProperty('PAIR');
}

// ---- called by the phone ----
function doPost(e) {
  let r;
  try { r = JSON.parse(e.postData.contents); } catch (x) { return json_({ error: 'bad' }); }
  if (!r || !/^[0-9a-f]{64}$/.test(String(r.key))) return json_({ error: 'key' });
  if (r.action === 'pair') return json_(pair_(r));
  if (props_().getProperty('PHONE') !== print_(r.key)) return json_({ error: 'key' });
  if (r.action !== 'sync') return json_({ error: 'bad' });
  const out = exchange_(r);
  props_().setProperty('SEEN', String(Date.now()));
  return json_(out);
}
function pair_(r) {
  return locked_(() => {
    const w = JSON.parse(props_().getProperty('PAIR') || 'null');
    if (!w || Date.now() > w.until || w.p !== print_(r.code)) return { error: 'code' };
    props_().deleteProperty('PAIR');
    props_().setProperty('PHONE', print_(r.key));      // only its fingerprint; an earlier phone stops working
    return { ok: true };
  });
}
function locked_(f) {
  const l = LockService.getScriptLock();
  if (!l.tryLock(25000)) return { error: 'busy' };
  try { return f(); } finally { SpreadsheetApp.flush(); l.releaseLock(); }
}

/** Takes in changes, hands back everything that changed since the caller's last visit. The newest change to a record wins. */
function exchange_(r) {
  const list = Array.isArray(r.changes) ? r.changes : [], soon = Date.now() + 600000;
  for (const c of list) {
    if (!c || !KEY.test(c.k) || !(c.v === null || typeof c.v === 'string' && c.v.length < 45000) || !Number.isFinite(c.t)) return { error: 'bad' };
    if (c.t > soon) return { error: 'clock' };
    if (c.v !== null) try { JSON.parse(c.v); } catch (x) { return { error: 'bad' }; }
  }
  return locked_(() => {
    const sh = data_(), want = Number(props_().getProperty('COUNT') || 0);
    let rev = Number(props_().getProperty('REV') || 0), epoch = props_().getProperty('EPOCH');
    const since = r.epoch === epoch ? Number(r.since) || 0 : 0;
    const n = sh.getLastRow() - 1, all = n > 0 ? sh.getRange(2, 1, n, 4).getValues().map(x => [String(x[0]), Number(x[1]), Number(x[2]), String(x[3])]) : [];
    const rows = all.filter(x => KEY.test(x[0]) && x[1] > 0 && x[2] > 0 && whole_(x[3]));
    // The number must never fall behind the rows, even if a run was cut off halfway.
    rows.forEach(x => { if (x[1] > rev) rev = x[1]; });
    // Someone emptied, cut or damaged this tab by hand. Never read that as "deleted": a new name for the tab makes the phone send everything again.
    if (rows.length < want || rows.length < all.length) {
      epoch = Utilities.getUuid();
      props_().setProperties({ EPOCH: epoch, REV: String(rev), COUNT: String(rows.length) });
      sh.clearContents(); room_(sh, rows.length + 1);
      sh.getRange(1, 1, rows.length + 1, 4).setValues([HEAD].concat(rows));
      return { ok: true, epoch: epoch, rev: rev, changes: rows.map(out_) };      // the caller sees the new name and answers with all it has
    }
    const at = new Map(rows.map((x, i) => [x[0], i])), touched = new Set();
    for (const c of list) {
      const text = c.v === null ? '-' : 'j' + c.v, i = at.get(c.k), old = i === undefined ? null : rows[i];
      if (old && (c.t < old[2] || c.t === old[2])) continue;
      if (old) { old[1] = ++rev; old[2] = c.t; old[3] = text; touched.add(i); } else { at.set(c.k, rows.length); touched.add(rows.length); rows.push([c.k, ++rev, c.t, text]); }
    }
    if (touched.size) { props_().setProperty('REV', String(rev)); room_(sh, rows.length + 1); }
    if (touched.size > 12) sh.getRange(2, 1, rows.length, 4).setValues(rows);
    else touched.forEach(i => sh.getRange(i + 2, 1, 1, 4).setValues([rows[i]]));
    props_().setProperty('COUNT', String(rows.length));
    if ([...touched].some(i => rows[i][0].startsWith('log:'))) foodTab_(rows);
    return { ok: true, epoch: epoch, rev: rev, changes: rows.filter(x => x[1] > since).map(out_) };
  });
}
const HEAD = ['Record', 'Number', 'Changed at', 'Content'];
function out_(x) { return { k: x[0], t: x[2], v: x[3] === '-' ? null : x[3].slice(1) }; }
function whole_(s) { if (s === '-') return true; if (s[0] !== 'j') return false; try { JSON.parse(s.slice(1)); return true; } catch (x) { return false; } }
function data_() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(DATA);
  if (sh) return sh;
  sh = ss.insertSheet(DATA);
  sh.getRange(1, 1, 1, 4).setValues([HEAD]);
  sh.getRange('A:A').setNumberFormat('@'); sh.getRange('D:D').setNumberFormat('@');
  sh.setFrozenRows(1); sh.hideSheet();
  props_().setProperties({ EPOCH: Utilities.getUuid(), REV: '0', COUNT: '0' });
  return sh;
}
function room_(sh, n) { const have = sh.getMaxRows(); if (have < n) sh.insertRowsAfter(have, n - have + 500); }
/** The readable list. It's a copy: change food in the app or on the page, not here. */
function foodTab_(rows) {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), sh = ss.getSheetByName(FOOD) || ss.insertSheet(FOOD, 0);
  const meals = ['Breakfast', 'Lunch', 'Dinner', 'Snack'], safe = s => /^[=+\-@\t']/.test(s = String(s == null ? '' : s)) ? ' ' + s : s;   // never let a food name run as a formula
  const l = rows.filter(x => x[0].startsWith('log:') && x[3] !== '-').map(x => JSON.parse(x[3].slice(1))).sort((a, b) => a.d < b.d ? 1 : a.d > b.d ? -1 : meals.indexOf(a.meal) - meals.indexOf(b.meal));
  const num = v => typeof v === 'number' ? v : '';
  sh.clearContents(); room_(sh, l.length + 1);
  sh.getRange(1, 1, l.length + 1, 9).setValues([['Date', 'Meal', 'Food', 'Grams', 'kcal', 'Protein', 'Carbs', 'Fat', 'A copy. Change food in the app or on the PC page.']].concat(l.map(x => [safe(x.d), safe(x.meal), safe(x.n), num(x.g), num(x.k), num(x.p), num(x.c), num(x.f), ''])));
  sh.setFrozenRows(1);
}
