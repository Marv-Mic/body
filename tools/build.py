"""Joins web/ into one page. build.py phone <out> for the app, build.py preview <out> for the web preview, build.py pc <out> for the PC page (Apps Script)."""
import base64, sys, pathlib
kind, out = sys.argv[1:3]; web = pathlib.Path(__file__).parent.parent / 'web'; rd = lambda n: (web / n).read_text('utf-8')
css = rd('app.css').replace('FONT', 'data:font/woff2;base64,' + base64.b64encode((web / 'font.woff2').read_bytes()).decode())
js = '\n'.join(rd(n) for n in ['foods.js', 'core.js', 'sync.js', *(['qr.js'] if kind == 'pc' else []), f'bridge-{kind}.js', 'app.js'])
head = {'phone': '<title>Body</title><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; font-src data:; img-src data:">',
        'pc': '<title>Body</title><base target="_top">',
        'preview': '<title>Body app preview</title><meta name="claude:search" content="Clickable preview of a phone app for logging food, weight and training, with a coach that adjusts calories and macros from the logged data. Light and dark theme, all data in it is made up. Calorie counter, macro tracker, workout log.">'}[kind]
p = pathlib.Path(out); p.parent.mkdir(parents=True, exist_ok=True)
p.write_text(rd('shell.html').replace('<!--HEAD-->', head).replace('/*CSS*/', css).replace('/*JS*/', js), 'utf-8')
