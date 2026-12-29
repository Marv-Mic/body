"""Joins web/ into one page. build.py phone <out> for the app, build.py preview <out> for the web preview, build.py pc <out> for the PC page."""
import base64, json, sys, pathlib
kind, out = sys.argv[1:3]; web = pathlib.Path(__file__).parent.parent / 'web'; rd = lambda n: (web / n).read_text('utf-8')
WIDE = ('desk', 'pc')      # pages that get the PC layout
css = (rd('app.css') + (rd('desk.css') if kind in WIDE else '')).replace('FONT', 'data:font/woff2;base64,' + base64.b64encode((web / 'font.woff2').read_bytes()).decode())
cloud = json.loads((web.parent / 'cloud.json').read_text())   # which Firebase project; not secret, the rules there do the locking
js = ('const CLOUD = ' + json.dumps(cloud) + ';\n' if kind == 'pc' else '') + '\n'.join(rd(n) for n in ['foods.js', 'local.js', 'nutrients.js', 'core.js', 'words.js', 'guess.js', 'scan.js', 'plan.js', 'guide.js', 'sync.js', *(['firebase-auth.js'] if kind == 'pc' else []), f'bridge-{"preview" if kind == "desk" else kind}.js', 'app.js'])
js = js.replace('/*DESK*/', rd('desk.js') if kind in WIDE else 'function DESK() { return false; } let forMeal, dfood;')      # the phone doesn't carry the PC screens
js = js.replace('/*GUIDE*/', rd('guide-ui.js') + '\n' + rd('shots.js'))
if kind == 'desk': js = js.replace('  preview: true,', '  preview: true, desk: true,', 1)
icon = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="20 20 68 68"><rect x="20" y="20" width="68" height="68" rx="16" fill="#1B5CFF"/><g fill="none" stroke="#fff" stroke-linecap="round"><circle cx="54" cy="54" r="24" stroke-width="6" stroke-opacity=".4"/><path stroke-width="6" d="M54 30a24 24 0 1 1-24 24"/><path stroke-width="4.5" d="M48 54H60M47 47V61M61 47V61M42 50.500V57.500M66 50.500V57.500"/></g></svg>'''      # the phone app's icon
tab = '<link rel="icon" type="image/svg+xml" href="data:image/svg+xml;base64,' + base64.b64encode(icon.encode()).decode() + '">'
head = {'phone': '<title>Fitness</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; font-src data:; img-src data:">',
        'pc': '<title>Fitness</title>' + tab + '<meta name="robots" content="noindex"><meta name="referrer" content="strict-origin-when-cross-origin"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' https://apis.google.com; connect-src https://firestore.googleapis.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com; frame-src https://' + ((cloud or {}).get('projectId') or 'none') + '.firebaseapp.com; style-src \'unsafe-inline\'; font-src data:; img-src data:; base-uri \'none\'; form-action \'none\'">',
        'desk': '<title>Fitness on the PC</title>' + tab + '<meta name="claude:search" content="Clickable preview of a desktop dashboard for food, weight and training, with a side menu, charts and tables. All data in it is made up. Calorie counter, macro tracker, workout log.">',
        'preview': '<title>Fitness app preview</title><meta name="claude:search" content="Clickable preview of a phone app for logging food, weight and training, with a coach that adjusts calories and macros from the logged data. Light and dark theme, all data in it is made up. Calorie counter, macro tracker, workout log.">'}[kind]
p = pathlib.Path(out); p.parent.mkdir(parents=True, exist_ok=True)
p.write_text(rd('shell.html').replace('<!--HEAD-->', head).replace('/*CSS*/', css).replace('/*JS*/', js), 'utf-8')

if kind == 'phone': (p.parent / 'cloud.json').write_text(json.dumps(cloud))
