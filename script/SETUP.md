# PC page, one-time setup
1. New Google Sheet called "Body". Extensions > Apps Script.
2. Paste `Code.gs`; add an HTML file named `Page` with the output of `python3 tools/build.py pc Page.html`; show and replace `appsscript.json`.
3. Deploy > New deployment > Web app. Execute as: me. Access: anyone (the phone isn't signed in; the script itself refuses everyone without the key, and shows the page only to the owner).
4. Open the /exec address on the PC, tap Connect phone, and scan the code from the app: Settings > PC version.

Updates: Manage deployments > edit > New version, so the address stays the same.
If Google refuses the sheet with the `spreadsheets.currentonly` permission, use `spreadsheets` instead (untested as of 28 Dec 2026).
