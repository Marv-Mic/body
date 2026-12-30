/* What the camera sees while he holds a pack in front of it: is this reading good enough to take by itself?
   Also the size of one piece, and counter labels that have no nutrition table. */
const PIECES = [['tortillas?|tortillen', 'tortilla'], ['wraps?|piadin[ae]', 'wrap'], ['slices?|fett[ae]|scheiben?|tranches?|rebanadas?|fatias?|sneetjes?|sneden', 'slice'], ['biscuits?|cookies?|biscott[oi]|kekse?|galletas?|koekjes?', 'biscuit'], ['bars?|barrett[ae]|riegel|barres?|barritas?', 'bar'],
  ['rolls?|panin[oi]|brotchen', 'roll'], ['burgers?|hamburgers?', 'burger'], ['sausages?|wurstel|salsicc[ei]a?', 'sausage'], ['pieces?|pezz[oi]|pz|stuck|piezas?|unidad(?:es)?|stuks?|pcs?', 'piece'], ['pots?|vasett[oi]|becher', 'pot'], ['sachets?|bustin[ae]|beutel', 'sachet'], ['bottles?|bottigli[ae]|flaschen?', 'bottle'], ['scoops?|misurin[oi]', 'scoop'], ['crackers?', 'cracker'], ['squares?|quadrett[oi]', 'square'], ['muffins?', 'muffin'], ['croissants?|cornett[oi]', 'croissant'], ['nuggets?', 'nugget'], ['fillets?|filett[oi]', 'fillet']];
const PNAME = `(${PIECES.map(p => p[0]).join('|')})`, pieceName = w => PIECES.find(p => new RegExp(`^(?:${p[0]})$`).test(w))[1], PORTION = '(?:portions?|porzion[ei]|portionen|porties?|servings?|racion(?:es)?|porcion(?:es)?)';
const GAP = '(?:[\\s(=:,.~-]|\\b(?:ca|circa|approx(?:imately)?|about|of|da|di|von|weighs|pesa|each)\\b){0,8}', okG = g => g >= 2 && g <= 750 && g !== 100;
/* What one weighs: "per tortilla (62 g)", "2 slices = 60 g", "8 x 62 g". Gives [grams, name] or null. */
function pieceIn(text, por) {
  const t = text.replace(/(\d)\s?[,.]\s?(\d)/g, '$1.$2'), one = (g, n, each) => n > 1 && !each && g / n >= 4 ? r1(g / n) : g;
  for (const m of t.matchAll(new RegExp(`(?:\\b(\\d{1,2})\\s*(?:\\w{3,12}\\s)?)?\\b${PNAME}\\b${GAP}(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\b(\\s*(?:each|ciascun|cad|je))?`, 'g'))) if (okG(+m[3]) && !/\bx\s*$/.test(t.slice(0, m.index))) return [one(+m[3], +m[1], m[4]), pieceName(m[2])];
  for (const m of t.matchAll(new RegExp(`(?<![\\d.])(\\d+(?:\\.\\d+)?)\\s*(?:g|ml)\\b(?:[\\s(=/:,-]|\\b(?:per|pro|je|each|a|an|one)\\b){1,5}(\\d{1,2})?\\s*${PNAME}\\b`, 'g'))) if (okG(+m[1]) && +m[1] >= 5) return [one(+m[1], +m[2]), pieceName(m[3])];
  const x = /(?<![\d.])(\d{1,2})\s*x\s*(\d+(?:\.\d+)?)\s*(?:g|ml)\b/.exec(t), any = new RegExp(`\\b${PNAME}\\b`).exec(t);
  if (x && okG(+x[2])) return [+x[2], any ? pieceName(any[1]) : 'piece'];
  const p = por && new RegExp(`\\b1\\s*${PORTION}\\s*(?:=|:|\\()?\\s*(\\d{1,2})?\\s*${PNAME}\\b`).exec(t); if (p) return [one(por, +p[1]), pieceName(p[2])];
  return null;
}
/* A "per tortilla" column that doesn't say what one weighs: the two columns next to each other give it away. */
function pieceByColumns(rows) {
  const name = new RegExp(`\\b(?:${PNAME}|${PORTION})\\b`), hd = rows.find(r => /100\s*(g|ml|9|q)\b/.test(r.p) && name.test(r.p)); if (!hd) return null;
  const m = name.exec(hd.p), flip = m.index < /100\s*(g|ml|9|q)\b/.exec(hd.p).index, two = l => l.length === 2 ? flip ? [l[1].v, l[0].v] : [l[0].v, l[1].v] : null;
  let kc = null; const rest = [];
  for (const r of rows) if (r !== hd) { const a = amounts(r.p), k = two(a.filter(n => n.u === 'kcal')); if (k) kc = kc || k; else if (KEYS.some(x => LABEL[x].test(r.p))) { const g = two(a.filter(n => n.u === 'g')); if (g && g[0] >= 3) rest.push(g); } }
  if (!kc || kc[0] < 20) return null;
  const q = kc[1] / kc[0], fit = rest.filter(g => Math.abs(g[1] - g[0] * q) <= 0.1 + g[0] * q * 0.06).length;
  return q > 0.03 && q < 5 && Math.abs(q - 1) > 0.02 && fit >= 2 && fit >= rest.length - 1 ? [Math.round(q * 100), m[1] ? pieceName(m[1]) : null] : null;
}
function addPiece(v, rows) {
  const p = pieceIn(rows.map(r => r.p).join(' '), v.por) || !v.por && pieceByColumns(rows);
  if (p) { v.por = p[0]; if (p[1]) v.pn = p[1]; } return v;
}
/* "8 wraps" and "496 g" on the front of the pack. */
function packPiece(lines) {
  const t = lines.map(l => plain(l.t)).join(' | '), p = pieceIn(t.replace(/\|/g, ' ')); if (p) return p;
  const n = new RegExp(`(?<![\\d.,])(\\d{1,2})\\s+(?:[a-z]+\\s+){0,2}?${PNAME}\\b`).exec(t), g = [...t.matchAll(/(?<![\d.,])(\d{2,4})\s*(?:g|ml)\b/g)].map(m => +m[1]);
  if (!n || +n[1] < 2 || !g.length) return null; const one = Math.max(...g) / n[1]; return one >= 5 && one <= 400 ? [r1(one), pieceName(n[2])] : null;
}

/* ---------- counter labels: no table, but a name, a weight and a price ---------- */
const BONES = { e46: .33, e51: .32, e53: .35, u05103: .32, u05098: .29, u05094: .29 };      // share that is bone, USDA
const ITAL = [[/pollo (?:allo spiedo|arrosto|intero)|pollo.*arrosto/, 'roast chicken'], [/ali(?:ette)? di pollo/, 'chicken wing'], [/cosc\w* di pollo/, 'chicken thigh'], [/cotolett\w*|pollo impanat\w*/, 'breaded chicken'], [/patate (?:al forno|arrosto)/, 'roast potatoes'], [/patat(?:e|a)\b/, 'potatoes'], [/insalata di riso/, 'rice vegetables'], [/polpett\w*/, 'meatballs'], [/costine|puntine/, 'pork ribs'], [/arista|maiale|porchetta/, 'pork'], [/tacchino/, 'turkey'], [/coniglio/, 'rabbit'], [/anatra/, 'roast duck'], [/pollo/, 'chicken'], [/salsicci\w*/, 'sausage'], [/prosciutto cotto/, 'ham'], [/riso\b/, 'rice'], [/tonno/, 'tuna'], [/salmone/, 'salmon'], [/pesce/, 'fish'], [/verdure/, 'vegetables'], [/formaggio/, 'cheese'], [/lasagn[ae]/, 'lasagne'], [/\bcon\b|\be\b/, 'and']];
const SHOPS = ['Eurospin', 'Lidl', 'PAVI', 'PAMA', 'Greens', 'Welbee\'s', 'Smart', 'Scotts', 'ValYou', 'Arkadia', 'Trolees', 'Chain Supermarkets', 'Carters'], INGR = /ingredi|zutaten|composition/;
const COUNTER = [/\bplu\b/, /€|\beur\b|unit price|total price|prezzo|\bprice\b/, /packed on|packed:|confezionat|imballat|\blot\b/, /\/\s*(?:kg|pcs|pz)\b|\bquantity\b|\btare?a?\b/];
/* The shop's own barcodes start with 2. The end can hold the weight or price, so only the start says which food it is. */
const shopCode = c => /^2\d{12}$/.test(c) ? 's' + c.slice(0, 7) : c, codeOk = c => (10 - [...c.slice(0, 12)].reduce((a, d, i) => a + d * (i % 2 ? 3 : 1), 0) % 10) % 10 === +c[12];
function readCounter(S, lines, sure) {
  const L = lines.map(l => ({ ...l, p: plain(l.t) })).sort((a, b) => a.y - b.y), all = L.map(l => l.p).join(' | ');
  if (/\d\s*(?:kcal|kj)\b/.test(all) || !sure && COUNTER.filter(r => r.test(all)).length < 2) return null;
  const stop = L.findIndex(l => INGR.test(l.p)), top = (stop > 0 ? L.slice(0, stop) : L).filter(l => (l.p.match(/[a-z]/g) || []).length >= 4 && !COUNTER.some(r => r.test(l.p)) && !/may contain|puo contenere|origin|keep |refriger|reheat|www|\btriq\b|street|ltd|\bmalta\b/.test(l.p) && !SHOPS.some(s => plain(s) === l.p.replace(/[^a-z']/g, '')));
  const clean = t => t.replace(/^[^\p{L}\d]+/u, '').replace(/\s*\d+(?:[.,]\d+)?\s*(?:kg|gr?|ml)\b.*$/i, '').trim(), F = { foods: [], log: [] };
  const names = top.map(l => { let t = clean(l.t), p = plain(t); for (const [r, w] of ITAL) p = p.replace(new RegExp(r.source, 'g'), w); return { t, h: l.h, items: t ? readMeal(F, p).items : [] }; }).filter(x => x.t).sort((a, b) => b.h - a.h);
  const best = names.find(x => x.items.length) || sure && names[0]; if (!best) return null;
  const w = L.map(l => /(?<![\d.,€])(\d+(?:[.,]\d+)?)\s*(kg|gr?)\b/.exec(l.p.replace(/(\d)\s([,.]\d)/g, '$1$2'))).filter(Boolean).map(m => +m[1].replace(',', '.') * (m[2] === 'kg' ? 1000 : 1)).find(g => g >= 30 && g <= 5000);
  const code = [...L.map(l => l.p.replace(/\s/g, '')).join('|').matchAll(/(?<!\d)2\d{12}(?!\d)/g)].map(m => m[0]).find(codeOk), shop = SHOPS.find(s => new RegExp('\\b' + plain(s)).test(all)) || '';
  const n = (s => s[0].toUpperCase() + s.slice(1).toLowerCase())(best.t), out = { n, brand: shop, w, code: code && shopCode(code) }; if (!best.items.length) return out;
  const fs = best.items.map(i => ({ f: FOODS.find(x => x.id === i.fid), g: i.g })).filter(x => x.f), T = sum(fs, x => x.g), mix = k => r1(sum(fs, x => (x.f[k] || 0) * x.g) / T);
  const bone = fs.length === 1 && BONES[fs[0].f.id] || 0, eat = w && Math.round(w * (1 - bone) / 5) * 5, whole = bone && /whole|intero|\broast chicken|pollo arrosto|spiedo|duck/.test(all) && !/half|mezzo|quarter|thigh|\bleg|wing|cosc|\bali\b/.test(plain(best.t));
  Object.assign(out, { k: Math.round(mix('k')), p: mix('p'), c: mix('c'), f: mix('f'), fib: mix('fib'), est: fs.map(x => x.f.n.toLowerCase()).join(' and ') });
  if (fs.length === 1 && fs[0].f.nu) for (const k of ['sat', 'sug', 'salt']) if (fs[0].f.nu[k] != null) out[k] = fs[0].f.nu[k];
  if (eat) { out.eat = eat; out.bone = bone; out.sz = whole ? [[Math.round(eat / 20) * 5, 'Quarter'], [Math.round(eat / 10) * 5, 'Half'], [eat, 'Whole']] : [[Math.round(eat / 2), 'Half'], [eat, 'All of it']]; }
  return out;
}

/* ---------- the front of a pack ----------
   What the words mean decides, not where they stand: a food word makes it the name, a known brand is the brand, claims like "source of calcium" are neither.
   Only when no word is known, the upper of the two biggest is taken as the brand. Always a guess to check. */
const PACKFOOD = new Set(('acqua water sauce salsa sugo stock vanilla rusks zucchero sugar sale salt farina flour mehl latte milch lait leche tonno tacchino pollo petto manzo maiale carne speck wurst wurstel salame mortadella bresaola prosciutto formaggio kase fromage queso cheese burro butter beurre panna sahne uova eier eggs pane brot pain pan bread bauletto fette biscottate cracker grissini taralli piadina piadine biscotti kekse cookies cookie frollini cornetti merendine marmellata confettura miele honig olio aceto essig vinegar riso reis arroz fagioli bohnen ceci lenticchie piselli erbsen mais corn pomodoro pomodori pelati polpa tomaten tomato patate patatine kartoffeln pommes insalata verdure gemuse spinaci funghi olive tonnetto salmone sgombro acciughe gamberi merluzzo thunfisch lachs fisch fish pesce yoghurt joghurt jogurt yogurt quark skyr budino dessert gelato eis cioccolato cioccolata schokolade chocolat caffe kaffee kakao cacao succo saft nektar bevanda drink cola lemonade arachidi mandorle noci nocciole nusse muesli cereali flakes cornflakes avena haferflocken porridge oatmeal granola farro orzo quinoa gnocchi ravioli tortellini fusilli farfalle rigatoni linguine noodles nudeln pizza lievito hefe yeast hummus seitan tofu tempeh nuggets burger bastoncini fingers bar barretta barrette riegel spread crema creme brie camembert emmental emmentaler gouda edam maasdam leerdammer provolone scamorza stracchino grana pecorino asiago fontina halloumi').split(' '));
const PACKBRANDS = 'Land|Milbona|Belbake|Golden Sun|Combino|Italiamo|Vitasia|Deluxe|Dulano|Pikok|Alesto|Snack Day|Solevita|Freeway|Crownfield|Bellarom|Freshona|Baresa|Kania|Nixe|Vemondo|Harvest Basket|Sondey|Favorina|Fin Carre|J.D. Gross|Mister Choc|Realvalle|Metzgerfrische|Ocean Sea|Trattoria Alfredo|Chef Select|Lupilu|Maribel|Tastino|Certossa|Grafschafter|Rowan Hill|Birchwood|Tre Mulini|Dolciando|Pascoli Italiani|Dal Salumiere|Blues|Amo Essere|Le Nostre Stelle|Golden Harvest|Benna|Mayor|Lamb Brand|Barilla|Mulino Bianco|Pavesi|Gran Cereale|De Cecco|Divella|Garofalo|Rummo|Voiello|Buitoni|Rana|Mutti|Cirio|Rio Mare|Mareblu|Nostromo|Galbani|Santa Lucia|Granarolo|Parmalat|Zott|Muller|Danone|Activia|Actimel|Fage|Alpro|Oatly|Arla|Lurpak|Kerrygold|President|Philadelphia|Leerdammer|Babybel|Dairylea|Cathedral City|Pilgrims Choice|Kraft|Heinz|Hellmann\'s|Calve|Knorr|Maggi|Bisto|Colman\'s|HP|Nando\'s|Old El Paso|Mission|Warburtons|Hovis|Kingsmill|Kellogg\'s|Nestle|Quaker|Weetabix|Jordans|Alpen|Dorset Cereals|Nature Valley|Cadbury|Milka|Lindt|Ferrero|Nutella|Kinder|Mars|Snickers|Twix|Bounty|Galaxy|Haribo|Oreo|McVitie\'s|Lotus|Bahlsen|Loacker|Balconi|Bauli|Twistees|Tastees|Pringles|Lay\'s|Walkers|Doritos|Tuc|Ryvita|Wasa|Coca-Cola|Pepsi|Fanta|Sprite|Kinnie|Schweppes|Lipton|San Benedetto|San Pellegrino|Red Bull|Monster|Nescafe|Lavazza|Tetley|PG Tips|Twinings|Princes|John West|Napolina|Batchelors|Uncle Ben\'s|Ben\'s Original|Tilda|Scotti|Riso Gallo|Aia|Amadori|Beretta|Rovagnati|Negroni|Citterio|Fiorucci|Birds Eye|Findus|McCain|Dr. Oetker|Buitoni|Quorn|Linda McCartney|Beyond Meat|Myprotein|Optimum Nutrition|Grenade|Skippy|Whole Earth|Pip & Nut|Meridian|Bonne Maman|Hartley\'s|Zuegg|Rigoni|Tate & Lyle|Tesco|Sainsbury\'s|Waitrose|M&S|Asda|Morrisons|Carrefour|Conad|Coop'.split('|');
const PACKTALK = /source of|\bfonte\b|free from|\bsenza\b|\bwithout\b|\bohne\b|gluten|lactose|lattosio|vegan|vegetarian|no added|added|\brich\b|\bricco\b|\bhigh\b|\blow\b|\bnew\b|\bnuov|quality|qualita|since \d|\bdal \d|product of|made in|prodotto|origin|100 ?%|recipe|ricetta|\btaste|\bgusto|\bpack\b|\bpezzi\b|\bslices\b|\bfette\b|family|serving|suggest|keep |store |\bfor \w|\bper \w|ready|cook|\bmin(?:utes|uti|s)?\b|limited|offer|promo|free$|^free/;
const isFood = w => stems(w).some(v => PACKFOOD.has(v) || BYWORD.has(v) || Object.hasOwn(HOLD, v)), bare = t => plain(t).replace(/['’.]/g, '').replace(/[^a-z0-9&]+/g, ' ').trim(), KNOWN = PACKBRANDS.map(b => [bare(b), b]).sort((a, b) => b[0].length - a[0].length);
/* lines: [{t, x, y, w, h}] from the phone's text reader. brands: the ones he has already. */
function packName(lines, brands = []) {
  const ok = l => (l.t.match(/\p{L}/gu) || []).length >= 3 && !/^\W*\d+([.,]\d+)?\s*(g|kg|ml|cl|l|%|kcal)\b/i.test(l.t) && !/www\.|\.com|best before|per 100|recycl/i.test(l.t);
  const calm = t => t === t.toUpperCase() ? t[0] + t.slice(1).toLowerCase() : t, food = t => bare(t).split(' ').some(isFood), known = t => KNOWN.some(k => k[0] === bare(t));
  const own = brands.filter(x => x && (known(x) || !food(x))).map(b => [bare(b), b]).filter(k => k[0].length > 2);      // a food word saved as a brand by mistake teaches nothing
  const brandIn = t => { const p = ' ' + bare(t) + ' '; return own.find(k => p.startsWith(` ${k[0]} `)) || KNOWN.find(k => (k[0].length > 5 || k[0].includes(' ') ? p.includes(` ${k[0]} `) : p.startsWith(` ${k[0]} `) && (p.trim() === k[0] || food(p.slice(k[0].length + 2))))); };
  const G = [];
  for (const l of lines.filter(ok).sort((a, b) => a.y - b.y)) {       // a name over two lines is one name, but a brand on its own line stays alone
    const g = G.find(g => { const p = g.l[g.l.length - 1]; return Math.abs(p.h - l.h) < 0.25 * p.h && l.y - (p.y + p.h) < 0.6 * p.h && l.y - p.y > 0.5 * p.h && Math.min(p.x + p.w, l.x + l.w) > Math.max(p.x, l.x) && !brandIn(p.t) && !brandIn(l.t); });
    if (g && g.l.length < 3) g.l.push(l); else G.push({ l: [l], y: l.y, h: l.h });
  }
  const seen = new Set(), every = G.map(g => ({ y: g.y, h: g.h, t: g.l.map(l => l.t.trim()).join(' ').replace(/\s+/g, ' ').slice(0, 60) })).sort((a, b) => b.h - a.h).filter(g => { const k = plain(g.t); return !seen.has(k) && seen.add(k); }), words = every.slice(0, 8).map(g => calm(g.t));
  const hit = every.map(g => [g, brandIn(g.t)]).find(x => x[1]); let brand = '', all = every.slice(0, 8);
  if (hit) {        // "Barilla Spaghetti" on one line: the rest of the line is the name
    const [g, k] = hit, W = g.t.split(' '), n = k[0].split(' ').length, at = W.findIndex((w, i) => bare(W.slice(i, i + n).join(' ')) === k[0]), rest = at < 0 ? '' : W.filter((w, i) => i < at || i >= at + n).join(' ');
    brand = k[1]; all = all.filter(x => x !== g); if ((rest.match(/\p{L}/gu) || []).length > 2) all.unshift({ ...g, t: rest }); all.sort((a, b) => b.h - a.h);
  }
  const talk = g => PACKTALK.test(plain(g.t)), eat = all.filter(g => food(g.t)), name = eat.find(g => !talk(g)) || eat[0];
  if (name) {
    if (!brand) { const b = all.find(g => g !== name && !food(g.t) && !talk(g) && g.h > .25 * name.h && g.t.split(' ').length < 4 && !bare(g.t).split(' ').every(w => SKIP.has(w) || DESC.test(w))); if (b) brand = calm(b.t); }
    return { n: calm(name.t), brand, words, sure: !!brand };
  }
  const l = all.filter(g => !talk(g)), [a, b] = l; if (brand) return { n: a ? calm(a.t) : '', brand, words, sure: false };
  const top = b && b.h > .4 * a.h ? a.y < b.y ? a : b : null, n = l.find(g => g !== top) || all[0];
  return { n: n ? calm(n.t) : '', brand: top ? calm(top.t) : '', words, sure: false };
}

/* ---------- taking the picture by itself ----------
   A reading only counts when separate looks agree, so one blurred frame can't slip in. */
const looker = () => ({ step: '', l: [], n: 0 });
const most = l => { const c = new Map(); for (const v of l) { const k = JSON.stringify(v); c.set(k, (c.get(k) || 0) + 1); } return JSON.parse([...c].sort((a, b) => b[1] - a[1])[0][0]); };
function glimpse(K, S, step, j) {
  if (K.step !== step) Object.assign(K, { step, l: [], n: 0 }); K.n++;
  const text = j.words.map(w => plain(w.t)).join(' '), keep = x => { K.l.push(x); if (K.l.length > 8) K.l.shift(); };
  if (step === 'front') {
    if (INGR.test(text) || j.lines.length > 24) { keep(null); return { hint: 'Turn it to the front, with the name' }; }
    const p = packName(j.lines, S.foods.map(f => f.brand)), big = Math.max(0, ...j.lines.map(l => l.h)); if (!p.n || p.n.length < 3 || big < j.h * .03) { keep(null); return { hint: 'Hold the front of the pack in the frame' }; }
    const at = j.lines.find(l => l.h === big); p.pc = packPiece(j.lines); keep({ id: plain(p.n + '|' + p.brand), x: at.x / j.w, y: at.y / j.h, p });
    const need = p.sure ? 3 : 6, a = K.l.slice(-need), ok = a.length === need && a.every(q => q && q.id === a[0].id) && Math.hypot(a[need - 1].x - a[need - 2].x, a[need - 1].y - a[need - 2].y) < .05; return ok ? { done: 1, got: a[need - 1].p } : { hint: 'Hold it still' };
  }
  const v = readLabel(j.words, j.angle || 0), names = KEYS.filter(k => LABEL[k].test(text)).length;
  if (v.k == null && names < 3) {
    const c = readCounter(S, j.lines); keep(c && c.k != null ? { c, id: c.n + c.est + c.w } : null);
    const same = c && K.l.filter(x => x && x.id === c.n + c.est + c.w); if (same && c.k != null && same.length >= 3) { const code = same.map(x => x.c.code).find(Boolean); if (code || same.length >= 6) return { done: 1, got: { ...c, code } }; }
    return { hint: c && c.k != null ? 'No nutrition table on this one. Reading the name...' : 'Point it at the nutrition table', bare: K.n > 12 };
  }
  const full = MAIN.every(k => v[k] != null), per = /100\s*(g|ml|9|q)\b/.test(text), id = MAIN.map(k => v[k]).join(); keep(full && per ? { id, v } : null);
  const same = K.l.filter(x => x && x.id === id).map(x => x.v);
  if (full && per && same.length >= (labelCheck(v).ok ? 2 : 5)) { const got = {}; for (const k of new Set(same.flatMap(o => Object.keys(o)))) if (k !== 'nu') { const l = same.map(o => o[k]).filter(x => x != null); if (l.length * 2 >= same.length) got[k] = most(l); } const nu = {}; for (const k of new Set(same.flatMap(o => Object.keys(o.nu || {})))) nu[k] = most(same.map(o => (o.nu || {})[k]).filter(x => x != null)); if (Object.keys(nu).length) got.nu = nu; return { done: 1, got }; }
  const X = j.words.flatMap(w => [w.x, w.x + w.w]), Y = j.words.map(w => w.y), hs = j.words.map(w => w.h).sort((a, b) => a - b), small = hs[hs.length >> 1] < j.h * .013 && Math.max(...X) - Math.min(...X) < j.w * .7 && Math.max(...Y) - Math.min(...Y) < j.h * .7;
  return { hint: full && !per ? 'Show the top of the table too, with "per 100 g"' : full ? 'Hold it still' : small ? 'A bit closer' : 'Get the whole table in the frame', far: small, bare: false };
}
