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
COL = dict(sat=44, mono=45, poly=46, sug=9, va=33, vd=41, ve=40, vk=43, vc=20, b12=31, b6=25, b1=21, b2=22, b3=23, b5=24, b9=26, ca=10, fe=11, mg=12, zn=16, k=14, ph=13, se=19, cu=17, mn=18)
def more(r, desc):
    """Vitamins, minerals and the finer fats. What American makers add by law and European ones don't is left out."""
    skip = {'vd'} if 'added vitamin D' in desc else set()
    if 'added vitamin A' in desc: skip.add('va')
    if desc.startswith(('Bread, white', 'Bread, french', 'Croissants')): skip |= {'fe', 'b1', 'b2', 'b3', 'b9'}
    d = {k: float(f'{num(r[c]):.3g}') for k, c in COL.items() if r[c] and k not in skip}
    if r[15]: d['salt'] = float(f'{num(r[15]) * 2.5 / 1000:.2g}')
    return {k: int(v) if v == int(v) else v for k, v in d.items()}      # a real zero stays, so "none" and "not known" can be told apart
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
    f['nu'] = more(r, desc)
    if name == 'Cherry tomatoes': f['id'] += 'c'
    res.append(f)
for b in bad: print(b)
print(len(res), 'foods')
open(out, 'w', encoding='utf-8').write('const FOODS=[\n' + ',\n'.join(json.dumps(f, ensure_ascii=False, separators=(',', ':')) for f in res) + '\n];\n')
