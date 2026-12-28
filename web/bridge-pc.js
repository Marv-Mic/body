/* The page in Google Apps Script. Nothing is kept in the browser: everything comes from and goes to his own sheet. */
const Bridge = (() => {
  const run = (ok, bad) => google.script.run.withSuccessHandler(ok).withFailureHandler(bad || (() => App.toast('No connection to Google. Try again.')));
  return { pc: true, load: () => '', save() {}, build: () => 'PC', plateOn: () => false, plateDrop() {}, platesKeep() {}, link: u => window.open(u, '_blank', 'noopener'),
    syncOn: () => true, syncLoad: () => '', syncSave() {}, sync: t => { const n = JSON.parse(t).n, say = r => App.synced(JSON.stringify({ ...JSON.parse(r), n })); run(say, () => say('{"error":"offline"}')).syncPage(t); },
    pairCode: () => run(t => App.paircode(t)).pairCode(), phoneState: () => run(r => App.phone(r)).phoneState(), dropPhone: () => run(() => App.phone({ paired: false })).dropPhone() };
})();
