# Body
Food, weight and training log for Android, with a coach that learns the real daily burn from the logged data. All data stays on the phone.

- `web/`: the screens and the brain (`core.js`). `tools/build.py` joins them into one page for the app or for the preview.
- `android/`: the shell around it: storage, label photo, barcode, updates.
- `tools/test.js`: tests for the calculations. Run `node tools/test.js`.
- `tools/make_foods.py`: builds `web/foods.js` from USDA SR28 (public domain).
- Barcode data: Open Food Facts (ODbL). Font: Plus Jakarta Sans (OFL, see FONT-LICENSE.txt).
- Plate photos: Google Gemini, off until a key is put in on the phone (`Plate.kt`, `Vault.kt`). The key is encrypted on the phone and never belongs in this repo.
- PC version: `script/` (Apps Script inside his own Google Sheet, see `script/SETUP.md`), `web/sync.js` (merging) and `Sync.kt` (phone side). Off until the phone scans the code on the PC page. QR code: qrcode-generator (MIT).
- Widgets: `Widgets.kt`, fed by `widgetData` in `web/core.js`.
