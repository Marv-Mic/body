"""Builds web/foods.js from the USDA SR28 tables (public domain).
Usage: python3 -I make_foods.py <folder with ABBREV.txt and FOOD_DES.txt> <foods.txt> <out.js>
Carbs are stored without fibre, the way European labels print them."""
import json, sys
src, lst, out = sys.argv[1:4]
row = lambda l: [x.strip('~') for x in l.rstrip('\r\n').split('^')]
rows = lambda n: (row(l) for l in open(f'{src}/{n}', encoding='latin-1'))
ids = {}
for r in rows('FOOD_DES.txt'): ids.setdefault(r[2].lower(), r[0])
ab = {r[0]: r for r in rows('ABBREV.txt')}
num = lambda s: float(s) if s else 0.0
res, bad = [], []
for l in open(lst, encoding='utf-8'):
    name, alias, desc, piece = l.rstrip('\n').split('|')
    i = ids.get(desc.lower())
    if not i or i not in ab:
        w = desc.lower().replace(',', '').split()
        c = sorted(ids, key=lambda d: (-sum(x in d for x in w), len(d)))[:4]
        bad.append((name, c)); continue
    r = ab[i]
    f = {'id': 'u' + i, 'n': name, 'k': round(num(r[3])), 'p': num(r[4]), 'f': num(r[5]),
         'c': round(max(0, num(r[7]) - num(r[8])), 1), 'fib': num(r[8])}
    if alias: f['a'] = alias
    if piece: g, u = piece.split(' ', 1); f['pc'] = [float(g), u]
    f['p'], f['f'] = round(f['p'], 1), round(f['f'], 1)
    if name == 'Cherry tomatoes': f['id'] += 'c'
    res.append(f)
for b in bad: print(b)
print(len(res), 'foods')
open(out, 'w', encoding='utf-8').write('const FOODS=[\n' + ',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in res) + '\n];\n')
