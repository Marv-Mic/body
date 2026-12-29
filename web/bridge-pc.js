/* The PC page. Signs in with Google and talks straight to his own Firebase. Nothing but the sign-in and the colours is kept in the browser. */
const Bridge = (() => {
  const auth = FB.initializeAuth(FB.initializeApp({ apiKey: CLOUD.apiKey, authDomain: CLOUD.projectId + '.firebaseapp.com', projectId: CLOUD.projectId }), { persistence: FB.indexedDBLocalPersistence, popupRedirectResolver: FB.browserPopupRedirectResolver });
  const base = `projects/${CLOUD.projectId}/databases/(default)/documents`; let user = null, known = false;
  FB.onAuthStateChanged(auth, u => { const was = user; user = u; known = true; if (was && !u) return location.reload(); App.signed(u ? '{"ok":true}' : '{}'); });
  return { pc: true, looks(set) { try { if (set) return localStorage.setItem('fitness-look', JSON.stringify(set)); const l = JSON.parse(localStorage.getItem('fitness-look')) || {}; return { theme: l.theme === 'dark' ? 'dark' : 'light', accent: l.accent === 'green' ? 'green' : 'blue' }; } catch (e) { return {}; } }, load: () => '', save() {}, build: () => 'PC', plateOn: () => false, plateDrop() {}, platesKeep() {}, link: u => window.open(u, '_blank', 'noopener'),
    export: t => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'application/json' })); a.download = `fitness-${localDay()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9000); },
    cloudReady: () => true, known: () => known, syncOn: () => !!user, account: () => ({ email: user.email, path: `${base}/users/${user.uid}` }), syncLoad: () => '', syncSave() {},
    signIn: () => FB.signInWithPopup(auth, new FB.GoogleAuthProvider()).catch(e => { if (!/popup-closed|cancelled/.test(e.code)) App.signed('{"error":"google"}'); }), signOut: () => FB.signOut(auth),
    async cloud(op, body) {
      try {
        const token = await user.getIdToken(), at = /^run/.test(op) ? `${base}/users/${user.uid}` : base;
        const r = await fetch(`https://firestore.googleapis.com/v1/${at}:${op}`, { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        return { status: r.status, body: r.ok ? await r.json() : null };
      } catch (e) { return { status: /user-token-expired|user-disabled|invalid-user-token/.test(e.code) ? 401 : 0 }; }
    } };
})();
