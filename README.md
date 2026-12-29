# Fitness (app ID and repo: body)
Food, weight and training log for Android, with a coach that learns the real daily burn from the logged data. The phone keeps a full copy and works offline; signing in with Google keeps a second copy in the owner's own Firebase, shared with the PC page.

- `web/`: the screens and the brain (`core.js`). `tools/build.py` joins them into one page for the app or for the preview.
- `android/`: the shell around it: storage, label photo, barcode, updates.
- `tools/test.js`: tests for the calculations. Run `node tools/test.js`.
- `tools/make_foods.py`: builds `web/foods.js` from USDA SR28 (public domain).
- Barcode data: Open Food Facts (ODbL). Font: Plus Jakarta Sans (OFL, see FONT-LICENSE.txt).
- Plate photos: Google Gemini, off until a key is put in on the phone (`Plate.kt`, `Vault.kt`). The key is encrypted on the phone and never belongs in this repo.
- PC version and sync: `web/sync.js` (merging, newest change wins), `Cloud.kt` (sign-in on the phone), `web/bridge-pc.js` (the PC page, published with GitHub Pages). `cloud.json` names the Firebase project; it holds no secrets. `firestore.rules` does the locking: only the owner's Google account gets in. The real email goes only into the rules in the Firebase console, never in this repo. `web/firebase-auth.js` is the Firebase JS sign-in library 13.5.1 (Apache-2.0).
- `tools/test-sync.js`: sync tests against a pretend Firestore, or against Google's emulator (rules included) when `FIRESTORE_EMULATOR_HOST` is set.
- Widgets: `Widgets.kt`, fed by `widgetData` in `web/core.js`.
