/* A rough description in, a good guess out: "a wrap with some chicken, a bit of couscous and two spoons of mayo".
   All on the phone, with a word list instead of an AI. What it doesn't know it asks about.
   Per food: the words for it, the food, a normal amount inside a wrap or sandwich, a normal amount on a plate, grams in a spoon. */
const PARTS = [
  ['chicken|chicken breast|grilled chicken|tigiega', 'u05064', 90, 150], ['chicken thigh|chicken leg|drumstick', 'u05098', 90, 150], ['chicken wing', 'u05103', 90, 150], ['roast chicken|whole chicken|rotisserie chicken|spit chicken', 'e46', 90, 170], ['lasagne|lasagna|lazanja', 'e48', 350, 350], ['pork rib|spare rib|rib', 'e51', 120, 200], ['duck|roast duck|papra', 'e53', 90, 150],
  ['breaded chicken|fried chicken|chicken nugget|nugget|schnitzel|chicken strip|crispy chicken|chicken goujon|chicken cutlet', 'e30', 90, 150], ['turkey|turkey breast', 'u05220', 60, 150],
  ['beef mince|minced beef|minced meat|mince|mincemeat|ground beef|patty|beef patty|kapuljat|meatball', 'e28', 90, 150], ['steak|beef|sirloin|beef strip', 'u23610', 90, 180], ['pork|pulled pork|pork chop|pork loin', 'u10027', 90, 150], ['lamb', 'u17014', 90, 150], ['rabbit|fenek', 'u17179', 90, 180],
  ['kebab meat|doner|shawarma|gyros|kebab', 'e31', 120, 150], ['bacon|pancetta', 'u10862', 20, 25], ['ham|prosciutto|perzut', 'u10149', 40, 50], ['salami|pepperoni|salame', 'e33', 25, 30], ['sausage|pork sausage|hot dog sausage|frankfurter', 'u07064', 65, 130], ['maltese sausage|zalzett|zalzetta', 'e11', 70, 140],
  ['salmon|smoked salmon', 'u15237', 60, 140], ['tuna|canned tuna|tinned tuna', 'u15121', 60, 100], ['tuna in oil', 'u15119', 60, 100], ['prawn|shrimp', 'u15271', 60, 100], ['fish|white fish|cod|lampuki|hake|sea bass|sea bream', 'e29', 100, 160], ['sardine', 'u15088', 60, 90],
  ['egg|boiled egg', 'u01129', 50, 100, 0, 50], ['fried egg', 'u01128', 92, 92, 0, 46], ['scrambled egg|scrambled', 'u01132', 100, 100, 0, 50], ['omelette|omelet', 'u01130', 100, 100, 0, 50],
  ['cheese|cheddar|grated cheese|cheese slice', 'u01009', 25, 30, 7], ['mozzarella', 'u01026', 40, 60], ['parmesan|grana', 'u01033', 10, 10, 5], ['feta', 'u01019', 30, 40], ['cream cheese|philadelphia|soft cheese', 'u01017', 25, 30, 15], ['ricotta|irkotta', 'u01036', 40, 60, 20], ['goat cheese', 'u01159', 30, 40], ['edam|gouda', 'u01018', 25, 30], ['cottage cheese', 'u01015', 50, 100, 20], ['gbejna|gbejniet', 'e20', 50, 70, 0, 70],
  ['couscous|cous cous|cuscus', 'u20029', 60, 180, 15], ['rice|white rice', 'u20445', 80, 200, 15], ['brown rice|basmati', 'u20037', 80, 200, 15], ['pasta|spaghetti|penne|macaroni|ghagin', 'u20421', 100, 250, 15], ['quinoa', 'u20137', 60, 180, 15], ['bulgur|bulghur', 'e37', 60, 180, 15], ['noodle', 'e36', 80, 230, 15],
  ['potato|boiled potato|patata', 'u11367', 80, 200, 20], ['baked potato|jacket potato', 'u11674', 150, 200], ['roast potato|potato wedge|wedge', 'e35', 80, 200], ['mash|mashed potato|mashed potatoes', 'e34', 80, 200, 30], ['chip|fry|french fry|fries', 'u21138', 100, 140], ['sweet potato', 'u11508', 80, 180], ['crisp', 'u19411', 15, 30],
  ['wrap|tortilla|burrito|tortilla wrap|fajita|taco', 'e26', 62, 62, 0, 62], ['bread|white bread|slice of bread|toast', 'u18069', 58, 58, 0, 29], ['wholemeal bread|brown bread|wholewheat bread|wholemeal toast|brown toast', 'u18075', 64, 64, 0, 32], ['baguette|panini|ciabatta|bread roll|roll|sourdough', 'u18029', 90, 90], ['pita|pitta', 'u18413', 60, 60, 0, 60], ['burger bun|bun|brioche|bread burger bun|bread bun|hamburger bun', 'e27', 55, 55, 0, 55], ['ftira|hobza', 'e06', 130, 130, 0, 130], ['maltese bread|hobz tal-malti|hobz', 'e07', 90, 90, 0, 45], ['croissant', 'u18239', 57, 57, 0, 57],
  ['bean|kidney bean|black bean', 'u16145', 40, 120, 15], ['chickpea', 'u16358', 40, 120, 15], ['lentil', 'u16070', 50, 150, 15], ['hummus|houmous', 'u16158', 30, 40, 15], ['falafel', 'e32', 68, 85, 0, 17], ['tofu', 'u16426', 80, 120], ['bigilla', 'e22', 40, 60, 15],
  ['lettuce|salad leaf|iceberg|greens', 'u11252', 20, 50], ['rocket|arugula|rucola', 'u11959', 15, 30], ['spinach', 'u11457', 20, 60], ['tomato|tadam', 'u11529', 40, 100], ['cherry tomato', 'u11529c', 40, 85, 0, 17], ['cucumber', 'u11205', 30, 80], ['onion|red onion', 'u11282', 15, 30], ['pepper|bell pepper|red pepper', 'u11821', 30, 70], ['green pepper', 'u11333', 30, 70], ['mushroom', 'u11260', 30, 80], ['carrot', 'u11124', 25, 60], ['sweetcorn|corn|sweet corn', 'u11172', 25, 60, 15],
  ['avocado|guacamole', 'u09037', 50, 70, 15], ['olive', 'u09193', 15, 25], ['broccoli', 'u11091', 40, 120], ['courgette|zucchini', 'u11477', 40, 100], ['aubergine|eggplant', 'u11209', 40, 100], ['cabbage', 'u11109', 30, 60], ['coleslaw|cole slaw|slaw', 'e50', 40, 100, 20], ['beetroot', 'u11080', 30, 60], ['pea', 'u11312', 30, 80, 15], ['green bean', 'u11052', 40, 100], ['vegetable|veg|veggie|veggies|mixed vegetable|roasted vegetable', 'e38', 40, 120, 15],
  ['mayo|mayonnaise|garlic mayo|garlic sauce|aioli', 'u04025', 14, 14, 14], ['light mayo|light mayonnaise|mayo light', 'e42', 15, 15, 15], ['ketchup', 'e40', 15, 15, 15], ['bbq sauce|barbecue sauce|bbq|barbecue', 'e41', 17, 17, 17], ['mustard', 'e45', 7, 7, 15], ['pesto', 'e43', 15, 30, 15], ['tomato sauce|pasta sauce|passata|zalza', 'e39', 30, 120, 15], ['tzatziki|yogurt sauce|yoghurt sauce', 'e44', 30, 40, 20], ['tomato paste|kunserva', 'u11546', 15, 15, 15],
  ['oil|olive oil', 'u04053', 10, 10, 14], ['sunflower oil|vegetable oil', 'u04506', 10, 10, 14], ['butter|margarine', 'u01001', 8, 10, 14], ['yogurt|yoghurt|greek yogurt|greek yoghurt', 'u01256', 30, 150, 20], ['peanut butter', 'u16398', 16, 20, 16], ['jam', 'u19297', 20, 20, 20], ['honey', 'u19296', 10, 15, 21], ['sugar', 'u19335', 8, 8, 12],
  ['milk', 'u01079', 100, 200, 15], ['oat|porridge', 'u08120', 50, 50, 10], ['apple', 'u09003', 182, 182, 0, 182], ['banana', 'u09040', 118, 118, 0, 118], ['orange', 'u09200', 131, 131, 0, 131], ['strawberry', 'u09316', 60, 120, 0, 12], ['blueberry', 'u09050', 40, 80, 10], ['raisin', 'u09298', 15, 30, 10], ['almond', 'u12061', 15, 30], ['walnut', 'u12155', 15, 30], ['cashew', 'u12087', 15, 30], ['peanut', 'u16390', 15, 30], 
  ['pastizz|pastizzi|ricotta pastizz|ricotta pastizzi|cheese pastizz|cheese pastizzi|pastizzi tal irkotta', 'e01', 80, 80, 0, 80], ['pea pastizz|pea pastizzi|peas pastizzi|pastizzi tal pizelli', 'e02', 80, 80, 0, 80], ['qassata|qassatat|ricotta qassata', 'e03', 150, 150, 0, 150], ['pea qassata|pea qassatat', 'e04', 150, 150, 0, 150], ['sausage roll', 'e10', 30, 60, 0, 30], ['imqarrun|baked macaroni|macaroni il forn|imqarrun il forn', 'e15', 350, 350], ['ross il forn|baked rice', 'e16', 350, 350], ['timpana', 'e17', 300, 300], ['arancina|arancini', 'e18', 120, 120, 0, 120], ['imqaret|maqrut', 'e19', 40, 40, 0, 40], ['rabbit stew|stuffat tal fenek', 'e24', 300, 300], ['galletti', 'e23', 20, 30], ['coffee|black coffee|espresso', 'u14209', 200, 200], ['nut|mixed nut', 'u12061', 15, 30], ['whey|protein powder|protein shake', 'u14066', 30, 30, 0, 30],
  ['breadcrumb|bread crumb|panko|crumb', 'e54', 10, 15, 7], ['curry sauce|curry|tikka masala|korma|masala sauce', 'e55', 30, 150, 15], ['gravy|stew|casserole', 'e56', 30, 100, 15], ['pancake|crepe', 'e57', 80, 80, 0, 40], ['flour', 'u20481', 10, 15, 8], ['pumpkin|butternut|butternut squash|squash', 'u11422', 40, 120], ['celery', 'u11143', 20, 40], ['cauliflower', 'u11135', 40, 120], ['kale', 'u11233', 20, 60], ['artichoke', 'u11008', 40, 100], ['asparagus', 'u11011', 40, 90], ['broad bean|fava bean', 'u16053', 40, 120, 15], ['octopus|qarnit', 'u15166', 80, 150], ['squid|calamari', 'u15175', 80, 150], ['swordfish', 'u15110', 100, 160], ['mackerel', 'u15046', 60, 120],
  ['pear', 'u09252', 178, 178, 0, 178], ['peach', 'u09236', 150, 150, 0, 150], ['nectarine', 'u09191', 142, 142, 0, 142], ['mandarin|clementine|tangerine', 'u09218', 88, 88, 0, 88], ['kiwi', 'u09148', 69, 69, 0, 69], ['grape', 'u09132', 50, 100, 0, 5], ['raspberry', 'u09302', 40, 80, 10], ['mango', 'u09176', 60, 150], ['pineapple', 'u09266', 40, 120], ['watermelon', 'u09326', 150, 250], ['melon', 'u09181', 100, 180], ['date', 'u09421', 24, 48, 0, 24], ['hazelnut', 'u12120', 15, 30], ['pistachio', 'u12151', 15, 30], ['chia seed|chia', 'u12006', 10, 15, 10], ['dark chocolate', 'u19904', 20, 25], ['chocolate|milk chocolate', 'u19120', 20, 25], ['ice cream', 'u19095', 60, 130, 60], ['popcorn', 'u19034', 20, 30],
  ['garlic|garlic clove|clove', 'u11215', 3, 5, 5, 3], ['soup|minestra|soppa|vegetable soup', 'e25', 300, 350], ['orange juice|juice|apple juice', 'u09206', 200, 200], ['cola|coke|pepsi', 'u14148', 330, 330], ['beer|cisk', 'u14003', 330, 330], ['red wine|wine', 'u14096', 150, 150], ['white wine', 'u14106', 150, 150], ['pizza|pizza slice|slice of pizza', 'u21299', 107, 320, 0, 107], ...MOREPARTS
].map(([w, id, inn, plate, spoon, one]) => ({ w: w.split('|'), id, inn, plate, spoon, one }));
/* Dishes that are named by what holds them. */
const HOLD = { sandwich: ['bread', 'bread'], toastie: ['bread', 'bread'], burger: ['burger bun', 'patty'], hamburger: ['burger bun', 'patty'], cheeseburger: ['burger bun', 'patty', 'cheese'], 'hot dog': ['burger bun', 'sausage'], hotdog: ['burger bun', 'sausage'], salad: ['lettuce', 'tomato', 'cucumber'], 'garlic bread': ['baguette', 'butter'], 'potato salad': ['potato', 'mayo'], 'pasta salad': ['pasta', 'mayo'], 'egg mayo': ['egg', 'mayo'], 'tuna mayo': ['tuna', 'mayo'], 'veggie burger': ['burger bun', 'falafel'], 'fish burger': ['burger bun', 'fish'], 'fish and chip': ['fish', 'chip'] };
for (const [k, v] of Object.entries(MOREHOLD)) for (const w of k.split('|')) HOLD[w] = v;
const BOXED = /sandwich|toastie|burger|hot ?dog|^blt|croque|grilled cheese|toasted cheese|on toast|pounder|cheesesteak|cheese steak|mcchicken|zinger|filet|fillet o|wrap|fajita|burrito$|mayo$/, bit = w => { const [n, g] = w.split(':'); return { p: (lookWord(n) || {}).part, n, g: +g || 0 }; };
const CASE = ['e26', 'u18069', 'u18075', 'u18029', 'u18413', 'e27', 'e06', 'e07'], ASK = [['Mayo or creamy sauce', 'u04025', ['u04025', 'e42', 'e44', 'e43', 'e41', 'e40', 'u16158']], ['Oil', 'u04053', ['u04053', 'u04506']], ['Cheese', 'u01009', ['u01009', 'u01026', 'u01033', 'u01019', 'u01017', 'u01036', 'u01159', 'u01018', 'e20', 'e21']], ['Butter', 'u01001', ['u01001']]];
const NUMS = { half: .5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, couple: 2, quarter: .25 };
const LESS = /^(little|bit|small|few|light|thin|touch|dash|drizzle|pinch|sprinkle|tiny|less|mini|splash|hint)$/, MORE = /^(lot|lots|loads|big|large|plenty|heaps|thick|double|extra|loaded|huge|generous|much|tons|full)$/;
const CUPS = /^(cup|mug|glass|bottle|can|tin|pint|shot|jug|carton)$/;
const UNIT = { mug: 300, glass: 250, bottle: 500, can: 330, tin: 330, pint: 568, shot: 30, jug: 1000, carton: 200, pot: 150, tub: 150, bag: 0, packet: 0, pack: 0, sachet: 10, bar: 45, square: 10, dollop: 20, knob: 10, sip: 20, spoon: 15, spoonful: 15, tablespoon: 15, tbsp: 15, tbs: 15, teaspoon: 5, tsp: 5, handful: 30, cup: 200, palm: 120, fist: 150, ladle: 120, scoop: 60, spoonfull: 15 }, PIECE = /^(piece|slice|rasher|x)s?$/;
const SKIP = new Set('a an the and with some of my homemade home made grilled boiled roasted roast cooked baked steamed toasted chopped sliced shredded grated diced melted raw inside in it its it\'s is on top i im i\'m had have having ate eat eating eaten think about maybe roughly probably like also has there there\'s was are this that fresh leftover leftovers hot cold warm spicy seasoned herbs herb spice spices salt paprika cumin oregano parsley basil coriander mint lemon lime vinegar chilli chili for lunch dinner breakfast snack today just around bowl plate dish meal mixed plain normal regular size sized medium amount put filled stuffed then plus to so um uh erm okay ok or more kind sort got from you know me we by some amount half-ish what looks look see can at least not too very really quite pretty side served bed over each approximately approx here contains contain containing contained which who used using use includes include including consisting consists made make making any that\'s and\'or if but so-called while where what\'s these those they they\'re them one\'s estimate guess say said drank drink drinking drizzled spread topped covered sprinkled wrapped freshly lightly finely fully total altogether together extra-virgin side starter main course tasty nice wheat corn-flour turmeric ginger cinnamon nutmeg thyme rosemary sage dill chives cayenne sumac zaatar masala garam tandoori spiced flavour flavoured flavor flavored seasoning curried stock coated coating crust crusted crumbed breaded breading battered rolled dusted dipped tossed glazed outside insides filling fillings shaped formed currently called named oven airfryer fryer air baking kitchen mum nanna myself recipe leftover healthy vegan vegetarian thing things stuff also mostly mainly based blend blended really actually basically diced cubed cube cubes chunk chunks strip strips fillet fillets minced crushed pieces lean pulled marinated smoked tea water black tal ta bil il fil tas tat taz ghall ma mal'.split(' ').concat(TALK)), skipped = w => SKIP.has(w) || stems(w).some(x => SKIP.has(x));
/* Words that together name one food: the animal and what was made of it. "Beef kebab meat" is kebab, "chicken kebab" is chicken. */
const ANIMAL = { u23610: 'beef', u10027: 'pork', u17014: 'lamb', u05064: 'chicken', u05098: 'chicken', u05220: 'turkey', u17179: 'rabbit' }, FORM = ['e31', 'e28', 'u07064', 'e11', 'e30'], CURED = ['u10862', 'u10149', 'e33'], RED = ['beef', 'lamb', 'pork'];
function oneFood(a, b) {      // two hits next to each other: the part they make together, or nothing
  const A = a.part && a.part.id, B = b.part && b.part.id; if (!A || !B) return null;
  const an = ANIMAL[A], bn = ANIMAL[B], mix = (n, id) => n && (FORM.includes(id) ? (RED.includes(n) || ['u07064', 'e11', 'e30'].includes(id) ? id : n === 'chicken' ? 'u05098' : 'u05220') : CURED.includes(id) && !RED.includes(n) ? id : null);
  if (sortOf(A) === 'cheese' && b.said === 'cheese') return A;      // parmesan cheese
  if (an && bn && an === bn) return an === 'chicken' ? 'u05098' : A;
  if (FORM.includes(A) && FORM.includes(B)) return B;
  if (bn && a.said === 'steak') return B;
  if (['u15121', 'u15237', 'u15127'].includes(A) && b.said === 'steak') return A;
  if (an && !bn) return mix(an, B); if (bn && !an && ['e31', 'e28'].includes(A)) return mix(bn, A); return null;
}
/* "A little bit of onion, carrot and garlic": the amount counts for the whole list, as long as it's the same sort of food. */
const sortOf = id => /^u11(?!3(52|67)|674|50[78]|172)/.test(id) || id === 'e38' ? 'veg' : /^(u01(009|026|033|019|036|159|018)|e20)$/.test(id) ? 'cheese' : /^(u04|e4[0-5]$)/.test(id) ? 'sauce' : /^(u05|u10|u17|u23|u15|u07|e30|e31|e28|e29|e33)/.test(id) ? 'meat' : '';
const HEADS = /^(sauce|soup|dressing|dip|cake|pie|gravy|juice|bar|biscuit|biscuits|drink)$/;
const stems = w => [...new Set([w, w.replace(/ies$/, 'y'), w.replace(/oes$/, 'o'), w.replace(/(ch|sh|s|x)es$/, '$1'), w.replace(/s$/, ''), w.replace(/ves$/, 'f')])];
const single = t => t.split(' ').map(w => { const l = stems(w); return l[l.length > 1 ? 1 : 0]; }).join(' ');
const BYWORD = new Map(); for (const p of PARTS) for (const w of p.w) BYWORD.set(plain(w).replace(/-/g, ' '), p);
for (const w in HOLD) if (w.includes('-')) HOLD[w.replace(/-/g, ' ')] = HOLD[w];
const JOINED = [...BYWORD.keys(), ...Object.keys(HOLD)].filter(w => / (and|with) /.test(w)).sort((a, b) => b.length - a.length), joinRe = new RegExp(`\\b(?:${JOINED.join('|')})(?:e?s)?\\b`, 'g');
const VOCAB = [...new Set([...BYWORD.keys(), ...Object.keys(HOLD)].flatMap(w => w.split(' ')))].filter(w => w.length > 4);
const lookWord = t => { for (const v of [t, ...(t.includes(' ') ? [t.replace(/\S+$/, w => stems(w).at(-1)), single(t)] : stems(t))]) { if (Object.hasOwn(HOLD, v)) return { hold: HOLD[v] }; if (BYWORD.has(v)) return { part: BYWORD.get(v) }; } return null; };
/* One letter wrong, missing, extra or swapped: "chiken", "mayonaise". */
function near(a, b) { if (Math.abs(a.length - b.length) > 1 || a[0] !== b[0]) return false; let i = 0; while (i < a.length && a[i] === b[i]) i++; const x = a.slice(i), y = b.slice(i); return x.slice(1) === y || x === y.slice(1) || x.slice(1) === y.slice(1) || x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2); }
const DESC = /^(fresh|sliced|slice|breast|fillet|light|plain|white|wholemeal|wheat|large|small|mini|medium|grated|cooked|grilled|natural|organic|low|fat|free|semi|skimmed|skim|whole|full|classic|original|extra|virgin|soft|style|protein|high|the|with|of|in|de|di|\d+%?|)$/;
/* His own food for this word, if the name says nothing else: "Tortilla wraps" for wrap, but never "Chicken noodle soup" for chicken. */
function ownFood(S, p) {
  const ok = new Set(p.w.flatMap(w => plain(w).split(' ')).flatMap(stems)), wt = FOODS.find(f => f.id === p.id);
  return S.foods.filter(f => !f.gone && f.brand !== 'My dish' && !/\b(raw|dry|uncooked)\b/.test(plain(f.n)) && !(/cooked/.test(wt.n) && f.k > wt.k * 1.9)).filter(f => { const l = plain(f.n).split(/[^a-z0-9%]+/).filter(w => !DESC.test(w)); return l.length && l.every(w => stems(w).some(v => ok.has(v))); }).sort((a, b) => ((S.used[b.id] || {}).c || 0) - ((S.used[a.id] || {}).c || 0))[0];
}
const near5 = g => g >= 30 ? Math.round(g / 5) * 5 : Math.max(1, Math.round(g));
const sizesFor = (g, fixed) => fixed ? [near5(g * .75), near5(g), near5(g * 1.35)] : [near5(g * .6), near5(g), near5(g * 1.6)];

/* What one of them weighs, when he counts them. */
const EACH = { kfc: 90, 'chicken fillet': 130, 'chicken breast': 150, 'chicken thigh': 85, drumstick: 60, 'chicken leg': 110, 'pork chop': 130, 'lamb chop': 60, 'king prawn': 12, 'boiled egg': 50, 'chicken tender': 40, scallop: 15, artichoke: 100, aubergine: 250, courgetti: 150, 'sweet potato': 130, 'baked potato': 200, 'jacket potato': 200, 'new potato': 40, 'baby potato': 40, 'baby carrot': 10, radish: 5, gherkin: 30, pickle: 30, 'spring onion': 15, beetroot: 80, 'fish fillet': 130, sardine: 20, mussel: 5, clam: 5, 'onion ring': 10, pretzel: 5, nacho: 5, 'pork rib': 60, rib: 60, steak: 180, 'mixed berry': 5, patty: 90, 'beef patty': 90, 'fish finger': 28, nugget: 17, 'chicken nugget': 17, meatball: 30, 'chicken wing': 35, 'chicken strip': 35, 'chicken goujon': 35, sausage: 65, 'pork sausage': 65, onion: 110, 'red onion': 110, tomato: 123, carrot: 61, pepper: 119, 'bell pepper': 119, 'red pepper': 119, 'green pepper': 119, avocado: 136, potato: 150, 'boiled potato': 150, 'roast potato': 50, 'potato wedge': 25, wedge: 25, courgette: 196, cucumber: 300, mushroom: 18, olive: 4, prawn: 8, shrimp: 8, almond: 1.2, walnut: 4, date: 24, crisp: 2 };
const eachOf = said => { const l = said.split(' '), w = l.pop(); for (const v of stems(w)) { const k = [...l, v].join(' '); if (Object.hasOwn(EACH, k)) return EACH[k]; } return 0; };
/* "A hundred and fifty grams", "one and a half wraps", "1/2 an avocado" as numbers. */
const TENS = { ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }, ONES = 'one two three four five six seven eight nine'.split(' ');
function digits(t) {
  const n = w => w == null ? 0 : TENS[w] || ONES.indexOf(w) + 1, T = Object.keys(TENS).join('|'), O = ONES.join('|');
  return t.replace(new RegExp(`\\b(?:(?:(a|${O}) )?hundred)(?:(?: and)? (${T})?(?:[ -]?(${O}))?)?\\b(?= )`, 'g'), (m, h, a, b) => ` ${(!h || h === 'a' ? 1 : n(h)) * 100 + n(a) + n(b)} `)
    .replace(new RegExp(`\\b(${T})(?:[ -](${O}))?\\b`, 'g'), (m, a, b) => ` ${n(a) + n(b)} `)
    .replace(new RegExp(`\\b(\\d+|${O}) and a half\\b`, 'g'), (m, a) => ` ${(+a || n(a)) + .5} `).replace(/(^|\s)1\/2\b/g, ' half ').replace(/(^|\s)1\/4\b/g, ' quarter ').replace(/\b(?:to|pan|deep)[ -]fry\b/g, ' fried ');
}
/* Things named by their shape: "chickpea and sweet potato patties". What they are made of stands around the word, and only a plain patty is beef. Grams of a normal one. */
const SHAPE = { patty: 60, pattie: 60, burger: 100, fritter: 45, croquette: 35, cutlet: 80, rissole: 60, ball: 25, meatball: 30, bite: 20, kofta: 40, pulpetta: 40, pulpetti: 40, polpetta: 40, polpette: 40, cake: 60, fishcake: 70, finger: 28, stick: 25, nugget: 17 };
const FISHY = /^(u15|e29)/, PULSE = /^(u16(145|358|070|053|426)|e32|u20137|u20445|u20029|e37)/, TUBER = /^(u113(52|67)|u11674|u1150[78]|e3[45]|u11422)/;
const canFill = p => p && (PULSE.test(p.id) || TUBER.test(p.id) || FISHY.test(p.id) || ['veg', 'cheese', 'meat'].includes(sortOf(p.id)) || ['u11172', 'u01129', 'e55', 'u08120', 'u20481'].includes(p.id) || p.id === 'e54');
const isVeg = p => p && canFill(p) && sortOf(p.id) !== 'meat' && !['e55', 'e54', 'u01129', 'u20481'].includes(p.id), MADEOF = /\b(?:(?:made|filled|stuffed|loaded|packed)(?: up| out)?(?: of| with| from)|(?:the )?(?:insides?|fillings?|centres?|middle)(?: of (?:them|it))?(?: is| are| has| have| was| were)?(?: made)?(?: up| out)?(?: of| with| from)?|consisting of|contain(?:s|ing)?|which (?:has|have)|that (?:has|have))\b/g;
/* A word that means nothing for the count but has letters missing: "coved" for covered. */
const typoOf = w => w.length > 4 && [...SKIP].some(s => { if (s.length < 6 || s[0] !== w[0] || s.at(-1) !== w.at(-1) || s.length - w.length > 2 || s.length < w.length) return false; if (s.length === w.length) return near(w, s); let i = 0; for (const c of s) if (c === w[i]) i++; return i === w.length; });
/* This part's share of all the pieces together, when he changes how many or how big. */
function portionOf(it, W, k = 1) { const rd = g => g >= 10 ? Math.round(g) : Math.max(.5, r1(g)); it.z = [.6, 1, 1.6].map(m => rd(it.sh * W * m)); it.g = it.z[k]; }
/* The rough sort a food belongs to, to see what a dish already has in it. */
const catOf = id => FISHY.test(id) ? 'meat' : ['u01129', 'u01128', 'u01130', 'u01131', 'u01132', 'u01124', 'u01125'].includes(id) ? 'egg' : ['u20421', 'e36', 'u20134', 'u20115'].includes(id) ? 'pasta' : ['u20445', 'u20037', 'u20055', 'u20089'].includes(id) ? 'rice' : TUBER.test(id) && id !== 'u11422' ? 'potato' : PULSE.test(id) ? 'pulse' : id === 'e54' ? 'crumb' : /^u12/.test(id) ? 'nut' : id === 'u19120' || id === 'u19904' || id === 'u19087' || id === 'u19125' || id === 'u14181' ? 'choc' : ['u19335', 'u19296', 'u19297', 'u19353', 'u19074', BYWORD.get('caramel sauce').id].includes(id) ? 'sweet' : /^u010(50|53|54|56)$/.test(id) ? 'cream' : ['e39', 'e43', 'u11546', 'e56', BYWORD.get('cream sauce').id, BYWORD.get('bechamel').id].includes(id) ? 'sauce' : ['u01017', 'u01006', 'u01004', 'u01040', 'u01035', 'u01048', BYWORD.get('mascarpone').id, BYWORD.get('halloumi').id].includes(id) ? 'cheese' : /^u09/.test(id) && id !== 'u09037' && id !== 'u09193' && id !== 'u09206' || [BYWORD.get('berry').id, BYWORD.get('fruit').id].includes(id) ? 'fruit' : id === 'u09193' || id === 'u09037' ? 'veg' : ['u18337', 'u18211', 'e12', 'e13'].includes(id) ? 'pastry' : sortOf(id) || '';
const SIDES = ['e38', 'u11312', 'u11052', 'u11091', 'e50'], BREADS = ['u18069', 'u18075', 'u18029', 'u28397', 'u18060', 'e07', 'u18973'], VEGLAS = BYWORD.get('vegetable lasagne').id, SMOOTH = BYWORD.get('smoothie').id;
/* What goes on or in these is a small amount: toppings, not a plate of it. */
const TOPS = new Set(['u21299', 'u21275', 'u21304', 'u11674', 'u11367', 'u01128', 'u08120', 'u01256', 'u01293', 'u01116', 'u08037', 'u08286', 'u08020', 'u19095', 'e57', 'u18367', 'u18268', 'u18406', 'u18239', 'e25', 'u21138', 'u19193', BYWORD.get('tomato soup').id, BYWORD.get('lentil soup').id, BYWORD.get('chicken soup').id, BYWORD.get('frittata').id, ...BREADS]);
const PEOPLE = { two: 2, three: 3, four: 4, five: 5, six: 6, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6 }, PARTOF = { half: .5, 'a half': .5, quarter: .25, 'a quarter': .25, 'three quarters': .75, 'a third': .33, 'two thirds': .67, most: .8 };
/* "I only ate half of it", "shared it with my mum": how much of everything he described. The words are taken out of the text. */
function eatenPart(t) {
  let share = 1; const F = Object.keys(PARTOF).sort((a, b) => b.length - a.length).join('|'), set = v => { share = v; return ' '; };
  t = t.replace(new RegExp(`(?:\\b(?:and|but) )?\\b(?:i |we )?(?:only |just )*(?:ate |had |finished |eat |managed )?(?:about |around |like |only )*\\b(${F})(?: of)? (?:it|that|them|this|the (?:plate|bowl|portion|whole thing))\\b(?: all)?`, 'g'), (m, a) => set(PARTOF[a]))
    .replace(/(?:\b(?:and|but) )?\b(?:i )?left (?:about |around )?(half|a quarter|a third|some|a bit|a little)(?: of (?:it|that|them))?\b(?! (?:of|a|an)\b)/g, (m, a) => set({ half: .5, 'a quarter': .75, 'a third': .67 }[a] || .85))
    .replace(/(?:\b(?:and|but) )?\b(?:i |we )?(?:shared|split)(?: (?:it|this|that|them|everything)| ((?:an?|the|one|some) (?:(?!with|between|among)[a-z]+ ){1,4}?))?(?: |(?<= ))(with|between|among)(?: the)? (?:(two|three|four|five|six|[2-6])\b(?: of us| people| friends| others)?|(?:my |a |us )?[a-z']+)/g, (m, o, a, n) => set(n ? 1 / (PEOPLE[n] + (a === 'with' ? 1 : 0)) : .5) + (o || ''));
  return [t, share];
}
/* What he says about the meal rather than in it, and the ways of saying an amount. */
function tidy(t) {
  const O = 'one|two|three|four|five|six|seven|eight|nine|ten', N = O.split('|');
  return t.replace(/[?!]/g, '.').replace(/\b(?:but |and )?(?:i |i'm )?(?:don't|do not|dont|didn't|not|no) (?:really |actually |quite |exactly )?(?:know|sure|remember|idea)\b.*?(?=\bbut\b|[,.;]|$)/g, ' ').replace(/\d+ ?(?:kcal|calories|cals?)\b/g, ' ')
    .replace(/\.\s+with\b/g, ' with').replace(/\btea spoon/g, 'teaspoon').replace(/\btable spoon/g, 'tablespoon').replace(/\bhalf a dozen\b/g, ' 6 ').replace(/\b(?:a )?dozen\b/g, ' 12 ')
    .replace(new RegExp(`\\b(${O}) (?:or|to) (${O})\\b`, 'g'), (m, a, b) => ` ${(N.indexOf(a) + N.indexOf(b) + 2) / 2} `).replace(/\b(\d+) ?(?:-|\bor\b|\bto\b) ?(\d+)\b/g, (m, a, b) => +b > +a ? ` ${(+a + +b) / 2} ` : m)
    .replace(/\bhalf (?:a |an )?(?:kilo|kg|litre|liter)\b/g, ' 500 g ').replace(/\b(?:a |one )(?:kilo|litre|liter)\b/g, ' 1000 g ').replace(/(\d+(?:[.,]\d+)?) ?(kg|kilos?|l|litres?|liters?|cl|oz|ounces?|lbs?|pounds?)\b/g, (m, a, u) => ` ${Math.round(a.replace(',', '.') * (/^(k|l(?!b))/.test(u) ? 1000 : u === 'cl' ? 10 : u[0] === 'o' ? 28.35 : 454))} g `)
    .replace(/\b(?:family|sharing) size[d]?\b|\bextra large\b|\bx+l\b|\bking size\b/g, ' large ').replace(/-/g, ' ').replace(/\bthree quarters?\b/g, ' 0.75 ').replace(/\btwo thirds?\b/g, ' 0.67 ').replace(/\ba third\b/g, ' 0.33 ').replace(/\b(?:garlic|onion|chilli) powder\b|\bmint sauce\b/g, ' ').replace(joinRe, m => m.replace(/ (and|with) /g, '~$1~')).replace(/\bmarinated (?:in|with) [a-z]+(?: and [a-z]+)?/g, ' ');
}
const SAUCES = new Set([...ASK[0][2], 'e39', 'e55', 'e56', 'e142', 'e143', 'e144', 'e145', ...['alfredo', 'cream sauce', 'bechamel', 'burger sauce', 'gochujang', 'teriyaki', 'salsa', 'caesar dressing', 'marie rose sauce', 'hollandaise'].map(w => (BYWORD.get(w) || {}).id).filter(Boolean)]);
/* What nearly always comes with it, though people forget to say it. */
const saidAs = (l, re) => l.some(x => re.test(x.said || '')), USUALLY = [
  [(has, b, l) => has(['e31']) && has(['e26', 'u18413', 'e06', 'u18029', 'u18069', 'e07']) && !saidAs(l, /plate|platter/), ['lettuce:25', 'tomato:30', 'onion:10', 'garlic sauce:14']],
  [(has, b, l) => has(['e27']) && saidAs(l, /burger|pounder/), ['lettuce:15', 'tomato:25', 'ketchup:15']], [(has, b, l) => has(['e27']) && saidAs(l, /hot ?dog/), ['ketchup:15', 'mustard:7']],
  [(has, b, l) => saidAs(l, /^burritos?$/), ['rice:80', 'black bean:40', 'salsa:30', 'cheese:25']], [(has, b, l) => saidAs(l, /^tacos?$/), ['lettuce:20', 'salsa:25', 'cheese:20']],
  [(has, b, l) => has(['u20421']) && has(['e28', 'e52']) && !has([...SAUCES, 'u01053']), ['tomato sauce:120', 'parmesan:8']], [(has, b, l) => l.some(x => x.part && /^u(08020|08013|08029|08037)$/.test(x.part.id)) && !has([...MILKS, 'u01256', 'u01293', 'u01116']), ['milk:125']],
  [(has, b, l) => has(['e06']) && has(['u15121', 'u15119']), ['oil:10', 'tomato:40', 'olive:15']]
];
function readMeal(S, text) {
  const raw = plain(text);
  const fixes = [], [said0, share] = eatenPart(heardRight(plain(text).replace(/[\u2018\u2019]/g, "'"), fixes)), T = digits(tidy(said0)).replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*(?:g|gr|grams?|grammes?|ml)\b/g, '$1 g ').replace(/½/g, ' half ').replace(/salt and pepper|black pepper/g, ' ').replace(/\b(fish|salt) and (chips?|pepper)\b/g, '$1~and~$2').replace(/\b(?:lemon|lime) juice\b/g, ' ').replace(/\bair[ -]?fr(?:y|ie|ye)(?:d|r|rs)?\b|\boven\b|\bbaked in\b/g, ' ~baked~ ').replace(/\bcurry (?:powder|spices?|paste|leaves|flavou?r(?:ed|ing)?|seasoning)\b/g, ' curried ').replace(/\.\s+(?:and|also)\b/g, ' , ').replace(/(?<!\b(?:that|what|which) )\b(?:and )?(?:then )?(?:i|we)(?:'ve)? (?:then |also |just |later )*(?:ate|had|drank|have|eat|took)\b(?! to\b)|\b(?:and )?(?:then|afterwards|later)(?= (?:an?|some|one|two|three|for)\b)|\bfollowed by\b/g, ' ||m ').replace(MADEOF, ' ||w {in} ').replace(/(?<!~)\bwith\b(?!~)|\bplus\b|\btopped\b|:/g, ' ||w ').replace(/\.(?!\d)|;/g, ' || ').replace(/(?<!~)\band\b(?!~)/g, ' |n ').replace(/[,+&\n]/g, ' | ').replace(/~/g, ' ').replace(/[^a-z0-9.|'{} -]/g, ' ').split(/\s+/).filter(Boolean).map(w => w.replace(/^'|'$/g, ''));
  const found = [], unknown = [], no = new Set(), fixed = new Set(); let q = {}, carry = {}, seg = 0, hard = 0, within = false, coat = false, baked = false, fried = false, i = 0, neg = false, meal = 0, via = '', creamy = false, cheesy = false, zone = 0; const inDish = [];
  const own = new Map(); for (const f of S.foods) if (!f.gone) { const n = plain(f.n).replace(/[^a-z0-9.' -]/g, ' ').replace(/\s+/g, ' ').trim(), l = [...(S.log || [])].reverse().find(x => x.fid === f.id && x.g > 0), g = f.pc && f.pc[0] || (l ? l.g : 100); if (n.length > 2) own.set(n, { id: f.id, w: [n], inn: g, plate: g, spoon: 0, one: f.pc ? f.pc[0] : 0, own: f }); }
  const taught = t => { const k = [t, single(t)].find(x => Object.hasOwn(S.words || {}, x)), f = k && findFood(S, S.words[k]); return f ? { lw: k, ...(S.foods.includes(f) ? {} : PARTS.find(p => p.id === f.id)) , ...(S.foods.includes(f) || !PARTS.some(p => p.id === f.id) ? { id: f.id, w: [t], inn: f.pc ? f.pc[0] : 100, plate: f.pc ? f.pc[0] : 100, spoon: 0, one: f.pc ? f.pc[0] : 0, own: f } : {}) } : null; };
  const mine = t => { const p = taught(t) || own.get(t) || own.get(t.replace(/\S+$/, w => stems(w).at(-1))); return p ? { part: p } : null; };
  const late = () => { const p = found.at(-1); if (q.size && !q.n && !q.g && !q.u && p && p.seg === seg && !p.q.size) p.q.size = q.size; else if (q.u && CUPS.test(q.u) && p && p.part && p.seg === seg && !p.q.n && !p.q.u && !p.q.g) { p.q.u = q.u; p.q.size = q.size || p.q.size; q = {}; } else if (p && p.part && p.seg === seg - 1 && q.n && (q.sl || q.pc) && !p.q.n && !p.q.g) { if (q.sl ? SLICE[p.part.id] || p.part.one : p.part.one || eachOf(p.said)) { p.q.n = q.n; p.q.sl = q.sl; } q = {}; } };      // "the wrap is large"
  while (i < T.length) {
    if (T[i][0] === '|') { late(); if (T[i][1] === '|') { if (T[i] === '||m') { q = {}; zone = 0; if (found.length) meal++; } else if (T[i] === '||') zone = 0; carry.size = 0; hard++; via = T[i][2] || ''; within = T[i + 1] === '{in}'; } if (!(q.n || q.g || q.u)) q = {}; neg = false; seg++; i++; continue; }
    let hit = null, len = 0;
    for (let n = Math.min(5, T.length - i); n > 0 && !hit; n--) { const l = T.slice(i, i + n); if (l.some(x => x[0] === '|')) continue; hit = mine(l.join(' ')) || !(/^(half|quarter)$/.test(l[0]) && T[i + n] && lookWord(T[i + n])) && lookWord(l.join(' ')); len = n; }
    const w = T[i];
    if (w === '{in}') { i++; continue; }
    if (!hit && w.includes('-')) { const l = w.split('-').filter(Boolean); if (l.length > 1) { T.splice(i, 1, ...l); continue; } }
    if (w === 'from' && !hit) { const j = /^(the|a|my|our)$/.test(T[i + 1] || '') ? i + 2 : i + 1; if (T[j] && T[j][0] !== '|' && !mine(T[j]) && !lookWord(T[j])) { i = j + 1; continue; } }
    if (w === 'protein' && len === 1 && T[i + 1] && T[i + 1][0] !== '|' && lookWord(T[i + 1])) { i++; continue; }      // "protein bread"
    if (w === 'creamy' && len < 2) { creamy = true; i++; continue; } if (w === 'cheesy' && len < 2) { cheesy = true; i++; continue; }
    if (/^(an?|one)$/.test(w) && len < 2 && !hit) q.a = true; else if (LESS.test(w) || MORE.test(w) || w === 'some') { if (!/^(small|large|big|mini|tiny|huge)$/.test(w)) q.a = false; }
    if (/^sticks?$/.test(w) && !coat && !fried && found.length && found.at(-1).end === i && found.at(-1).part && sortOf(found.at(-1).part.id) === 'veg') { found.at(-1).end++; i++; continue; }
    if (/^(piece|portion|slice|one)$/.test(w) && q.size && (T[i + 1] || '|')[0] === '|' && found.length && found.at(-1).seg === seg - 1 && !found.at(-1).q.n) { found.at(-1).q.size = q.size; q = {}; i++; continue; }
    if (/^(piece|pc|pcs)s?$/.test(w)) q.pc = true;
    if (/^(few|several)$/.test(w)) { q.few = w === 'few' ? 3 : 4; i++; continue; }
    if (/^(bowl|plate|plateful|meal)s?$/.test(w) && len < 2) { zone = q.size || 0; i++; continue; }
    if (w === 'sauce' && !hit && !neg) {      // "mushroom sauce", "a creamy lemon sauce"
      const p = found.at(-1), near1 = p && p.seg === seg && p.end === i && p.part && !p.q.g && !p.q.u && ['veg', 'cheese', 'fruit'].includes(catOf(p.part.id));
      if (creamy || near1 || /^(lemon|garlic|wine|herb|truffle|pepper|peppercorn|butter|white)$/.test(T[i - 1] || '')) { if (near1) found.pop(); creamy = false; i++; found.push({ part: BYWORD.get('cream sauce'), said: 'sauce', q, seg, hard, via, meal, within, end: i }); q = {}; continue; }
    }
    if (w === 'baked') baked = true; if (/^(breaded|crumbed|battered|panko)$/.test(w) && !(hit && len > 1)) coat = true;
    const sh = (!hit || len === 1) && !neg && stems(w).find(x => Object.hasOwn(SHAPE, x));
    if (sh) {      // look back for what it is made of, up to something that is its own food
      const fill = []; for (let k = found.length - 1; k >= 0; k--) { const x = found[k]; if (x.hard !== hard || x.within || x.shape || x.hold || !canFill(x.part) || x.q.g || x.q.u || fill.length && fill[0].seg !== seg && x.seg !== fill[0].seg && fill[0].q.n) break; if (x.seg !== seg && !(isVeg(x.part) || x.part.id === 'e55') || !fill.length && x.seg !== seg) break; fill.unshift(x); if (x.q.n || x.q.size) break; }
      const real = fill.filter(x => !['e55', 'e54'].includes(x.part.id)), veg = real.some(x => isVeg(x.part)), fish = real.some(x => FISHY.test(x.part.id));
      const ok = /^(cake|finger|stick)$/.test(sh) ? fish || sh === 'stick' && veg : /^(meatball|burger|nugget|bite)$/.test(sh) ? veg && !(sh === 'burger' && real.some(x => sortOf(x.part.id) === 'cheese')) : /^(patty|pattie)$/.test(sh) ? real.length > 0 && !real.every(x => RED.includes(ANIMAL[x.part.id])) : real.length > 0;
      if (ok || sh === 'fishcake' || !hit && !/^(cake|finger|stick|bite|nugget)$/.test(sh) || /^(patty|pattie)$/.test(sh)) {
        const q0 = fill[0] && ok ? fill[0].q : {}; if (ok) for (const x of fill) found.splice(found.indexOf(x), 1);
        if (sh === 'fishcake') real.push({ part: BYWORD.get('fish') }, { part: BYWORD.get('potato') });
        i++; found.push({ shape: sh, word: w, part: null, fill: ok || sh === 'fishcake' ? real : [], said: w, q: { ...q0, ...q }, seg, hard, within, end: i }); q = {}; if (ok && sh === 'burger') found.push({ ...lookWord('burger bun'), said: 'burger bun', q: {}, seg, hard, end: i }); continue;
      }
    }
    if (!hit && !/^(fried|without|minus|except|doesn't|didn't|isn't|wasn't|haven't|hasn't)$/.test(w) && !skipped(w) && !PIECE.test(w) && w.length > 4 && !stems(w).some(x => VOCAB.includes(x)) && !LESS.test(w) && !MORE.test(w) && !Object.hasOwn(UNIT, stems(w).at(-1)) && !Object.hasOwn(NUMS, w)) { const v = VOCAB.find(v => stems(w).some(x => near(x, v))); if (v && v !== w && !fixed.has(i)) { fixed.add(i); fixes.push([w, v]); T[i] = v; continue; } }
    if (hit) {
      const said = T.slice(i, i + len).join(' '); i += len;
      if (neg) { for (const p of hit.part ? [hit.part] : []) no.add(p.id); neg = /^n?or$/.test(T[i] || ''); q = {}; continue; }
      if (hit.part && FLAVOURED.has(hit.part.id)) {      // "banana cake", "chicken and leek pie": the flavour is in it, not next to it
        const fl = []; let at = i - len, sg = seg;
        for (let p = found.at(-1); p && p.part && !p.q.g && !p.q.u && catOf(p.part.id) && !(/^(egg|sweet)$/.test(catOf(p.part.id)) && p.seg !== sg); p = found.at(-1)) {
          const next = p.seg === sg && p.end === at, over = p.seg === sg - 1 && T[p.end] === '|n' && p.end + 1 === at && fl.length === 1 && !p.q.n && !p.q.size && (catOf(p.part.id) === catOf(fl[0].part.id) || /pie|soup|quiche|risotto|raviol|tortellin|lasagn|pizza|qassat|croissant|samosa/.test(said) && ['meat', 'veg', 'cheese'].includes(catOf(p.part.id)));
          if (!next && !over) break; found.pop(); fl.unshift(p); if (!(q.n || q.size)) q = { ...p.q, ...q }; at = p.end - p.len; sg = p.seg;
        }
        hit.fl = fl.map(p => p.part.id); if (/pie|tart/.test(said) && hit.fl.some(x => /^(meat|veg|cheese)$/.test(catOf(x))) && !hit.fl.includes('u11422')) hit = { part: BYWORD.get('chicken pie'), fl: hit.fl };
      }
      const prev = found.at(-1), free = !(q.n || q.g || q.u || q.size), joined = prev && prev.seg === seg && prev.end === i - len && free && oneFood(prev, { ...hit, said });
      if (joined) { prev.part = PARTS.find(x => x.id === joined); prev.said += ' ' + said; prev.end = i; continue; }
      if (hit.hold && /burger$/.test(said) && prev && prev.end === i - len && prev.part && ANIMAL[prev.part.id] === 'beef') { q = { ...prev.q, ...q }; found.pop(); }      // a beef burger is a burger
      if (hit.part) { const k = sortOf(hit.part.id); if (!free) carry = { size: q.size || 0, k }; else if (carry.size && carry.k === k && k) q = { size: carry.size }; else carry.size = 0; }
      found.push({ ...hit, said, q, seg, hard, via, meal, within, zone, len, on: /^(on|in|inside|into|between)$/.test(T[i - len - 1] || '') || /^(on|in|inside|into|between)$/.test(T[i - len - 2] || ''), end: i }); q = {}; continue;
    }
    if (/^(no|without|minus|except|doesn't|don't|didn't|isn't|wasn't|haven't|hasn't|zero)$/.test(w)) neg = true;
    else if (neg && w === 'sauce') { for (const x of ASK[0][2]) no.add(x); neg = /^n?or$/.test(T[i + 1] || ''); }
    else if (neg && !skipped(w)) neg = false;
    else if (/^not$/.test(w) && /^(much|many|a)$/.test(T[i + 1] || '')) { i++; if (T[i] === 'a') i++; const p = found.at(-1), nx = T[i + 1]; if (nx && nx[0] !== '|') q.size = -1; else if (p) p.q.size = -1; }
    else if (/^\d+(\.\d+)?$/.test(w)) { if (T[i + 1] === 'g') { q.g = +w; i++; } else q.n = +w; }
    else if (Object.hasOwn(NUMS, w)) q.n = w === 'half' && q.n ? q.n + .5 : NUMS[w];
    else if (LESS.test(w)) q.size = -1; else if (MORE.test(w)) q.size = 1;
    else if (stems(w).some(v => Object.hasOwn(UNIT, v)) && !(w === 'can' && T[i + 1] !== 'of' && !/^(a|one|small|large|big|the|\d+)$/.test(T[i - 1] || ''))) q.u = stems(w).find(v => Object.hasOwn(UNIT, v));
    else if (/^(slice|rasher)s?$/.test(w)) { const p = found.at(-1); if (p && p.seg === seg && p.end === i && p.q.n && !p.q.sl && T[i + 1] !== 'of') { p.q.sl = true; p.end++; } else q.sl = true; }
    else if (w === 'fried') fried = true;
    else if (w === 'meat' && found.length && found.at(-1).seg === seg && sortOf((found.at(-1).part || {}).id || '') === 'meat') found.at(-1).end = i + 1;
    else if (HEADS.test(w)) { const b = T[i - 1]; if (b && unknown.at(-1) === b) unknown[unknown.length - 1] = b + ' ' + w; else if (b && unknown.length && unknown.at(-1) === T[i - 2]) unknown[unknown.length - 1] += ` ${b} ${w}`; else unknown.push(b && b[0] !== '|' && /^(chilli|chili|cheese|lemon|mint|pepper|black)$/.test(b) ? b + ' ' + w : w); }
    else if (!PIECE.test(w) && !skipped(w) && !LESS.test(w) && !Object.hasOwn(NUMS, w) && w !== 'g' && w.length > 1 && !typoOf(w)) unknown.push(w);
    i++;
  }
  late();
  const take = x => found.splice(found.indexOf(x), 1), crumbs = found.filter(x => x.part && x.part.id === 'e54' && !x.q.g && !x.q.u);
  for (const s of found.filter(x => x.shape)) {
    const more = found.filter(x => x !== s && x.within && x.hard > s.hard && canFill(x.part)), next = !s.fill.length && !more.length ? found.filter(x => x.part && x.hard === s.hard + 1 && canFill(x.part)) : [];
    for (const x of [...more, ...next]) { take(x); if (!['e55', 'e54'].includes(x.part.id) && !s.fill.some(y => y.part.id === x.part.id)) s.fill.push(x); }
    if (!s.fill.length) { const p = BYWORD.get('patty'); if (/^(patty|pattie|meatball|kofta|rissole|pulpetta|pulpetti|polpett[ae])$/.test(s.shape)) { s.part = p; s.said = 'patty'; delete s.shape; } else { unknown.push(s.word); take(s); } }
  }
  const shapes = found.filter(x => x.shape); if (shapes.length) for (const x of crumbs) { coat = true; if (found.includes(x)) take(x); }
  const drop = x => { const k = found.indexOf(x); if (k >= 0) found.splice(k, 1); }, to = (y, x) => y !== x && y.part && y.meal === x.meal && !y.q.g && !y.q.u && !y.q.few && (y.hard === x.hard + 1 && y.via === 'w' && !found.some(m => m !== x && m !== y && m.hard === y.hard && m.seg < y.seg && (m.hold || m.part && INDISH.some(d => d[0] === m.part.id))) || y.seg === x.seg && found.indexOf(y) > found.indexOf(x));
  for (const x of [...found]) {      // what a finished dish already has in it
    if (!x.part || !found.includes(x)) continue; const id = x.part.id, there = found.filter(y => to(y, x)), all = [...(x.fl || []), ...there.map(y => y.part.id)], cats = all.map(catOf);
    if (id === 'e48' && all.length && !cats.includes('meat') && (cats.includes('veg') || all.includes('u01036') || all.includes('e43'))) x.part = BYWORD.get('vegetable lasagne');
    if ((id === 'e01' || id === 'e03') && all.includes('u11312')) x.part = BYWORD.get(id === 'e01' ? 'pea pastizz' : 'pea qassata'); if (id === 'e03' && all.includes('u11457')) x.part = BYWORD.get('spinach qassata');
    if (/^u011(28|3[012])$/.test(id)) { const e = found.find(y => y !== x && y.meal === x.meal && y.part && y.part.id === 'u01129' && y.said.replace(/s$/, '') === 'egg'); if (e) { if (e.q.n) x.q.n = e.q.n; drop(e); } }
    if (id === SMOOTH && there.length || (/stir.?fry/.test(x.said) || ['berry', 'berries', 'fruit', 'fruit salad'].includes(x.said)) && there.filter(y => ['veg', 'fruit'].includes(catOf(y.part.id))).length > 1) { drop(x); continue; }
    const has = (INDISH.find(d => d[0] === x.part.id) || [])[1]; if (!has) continue;
    for (const y of there) { const c = catOf(y.part.id); if (has.some(h => h.includes(':') ? h.split(':')[1] === y.part.id : h === c) && !(SIDES.includes(y.part.id) && !/^e0/.test(x.part.id) && !/^(meat|sauce|veg) veg|^veg/.test(has.join(' ')))) { drop(y); inDish.push([x.said, y.said]); } }
  }
  const beans = found.find(x => x.said === 'beans' && !x.q.g); if (beans && found.some(x => x.part && ['u10862', 'u07064', 'u18069', 'u18075', 'u01128', 'u01132', 'u11674', 'u21138', 'u21319', BYWORD.get('cottage pie').id, BYWORD.get('chicken pie').id].includes(x.part.id))) beans.part = BYWORD.get('baked bean');
  if (creamy && found.some(x => x.part && ['pasta', 'meat', 'rice', 'potato'].includes(catOf(x.part.id)) || x.part && x.part.id === BYWORD.get('gnocchi').id) && !found.some(x => x.part && (['cream'].includes(catOf(x.part.id)) || [BYWORD.get('cream sauce').id, BYWORD.get('bechamel').id, 'e34', 'e55'].includes(x.part.id)))) found.push({ part: BYWORD.get('cream sauce'), said: 'cream sauce', q: {}, seg, hard, via, meal, end: 0 });
  if (cheesy && !found.some(x => x.part && (catOf(x.part.id) === 'cheese' || catOf(x.part.id) === 'sauce'))) found.push({ part: BYWORD.get('cheese'), said: 'cheese', q: {}, seg, hard, via, meal, end: 0 });
  // "chicken wrap": the wrap holds the rest, whatever came first
  const holds = x => x.shape ? false : x.hold ? BOXED.test(x.said) : BREADS.includes(x.part.id) ? x.on || found.indexOf(x) === 0 && !x.fl && found.some(y => y !== x && y.meal === x.meal && y.hard > x.hard) : CASE.includes(x.part.id), box = found.find(holds), others = found.filter(x => x !== box && (!box || x.meal === box.meal)), inside = !!box && others.length > 0;
  const first = box && found[found.indexOf(box) - 1]; if (first && first.seg === box.seg && !first.q.g && !first.q.u && !box.q.n && !(box.on && box.part && BREADS.includes(box.part.id))) { box.q = { ...first.q, ...box.q }; first.q = {}; }      // "2 big chicken wraps"
  const lead1 = box && box.hold && /(?:sandwich|toastie|burger|wrap|bap|dog|melt)(?:e?s)$/.test(box.said) && !box.q.n && found.find(x => x.meal === box.meal); if (lead1 && lead1 !== box && lead1.q.n > 1 && !lead1.q.g && !lead1.q.u && !lead1.q.sl && found.indexOf(lead1) < found.indexOf(box) && !T.slice(0, box.end).some(t => t[0] === '|' && t !== '|n')) { box.q = { ...lead1.q }; lead1.q = {}; }      // "2 ham and cheese sandwiches"
  let times = 1, big = 1;
  if (box && (others.length || box.hold)) { if ((box.q.n || box.q.a) && !(box.part && BREADS.includes(box.part.id))) times = (box.q.n || 1) / (/taco/.test(box.said) ? 3 : 1); if (box.q.size) big = box.q.size > 0 ? 1.3 : .7; }
  const cup = found.some(x => x.part && ['u14209', 'u14355'].includes(x.part.id)), flakes = found.some(x => x.part && /^u(08020|08013|08029|08037|08286|42237)$/.test(x.part.id));
  const items = [], put = (p, q, said, x, usual) => {
    const ins = inside && (!x || x.meal === box.meal) || !!x && found.some(m => m !== x && m.part && TOPS.has(m.part.id) && m.meal === x.meal && x.hard === m.hard + 1 && x.via === 'w') || box && box.hold && !x, f = p.own || ownFood(S, p), size = q.size || (x && !q.n && !p.one && !DRINKS.has(p.id) && x.zone) || 0;
    const usually = usual || (p.id === 'u21138' && box && /burger|dog/.test(box.said) ? p.plate : 0) || (MILKS.has(p.id) ? cup ? 30 : flakes ? 125 : 0 : p.id === 'u01053' && cup ? 15 : flakes && /^u01(256|293|116)$/.test(p.id) ? 125 : 0) || (ins ? p.inn : p.plate), own1 = f && f.pc && p.one ? f.pc[0] : p.one || (q.n || q.few) && eachOf(said), pk = p.spoon || 0, solo = !q.n && !q.few && x && !/s$/.test(said) && (q.a || said === 'egg') && (p.one && !/^(u18029|e27)/.test(p.id) ? own1 : eachOf(said)), n = q.n || (q.few && own1 ? q.few : solo ? 1 : 0); let g = p.one && !q.n && !usual ? usually / p.one * own1 : usually, how = 'guess';
    if (q.g) { g = q.g; how = 'said'; }
    else if (q.u) {
      const u = q.u, s = UNIT[u], id = p.id, wet = DRINKS.has(id); g = (q.n || 1) * (/^(spoon|spoonful|spoonfull|tablespoon|tbsp|tbs)$/.test(u) ? pk || 15 : /^(teaspoon|tsp)$/.test(u) ? (pk || 15) / 3 : u === 'handful' ? ['u11252', 'u11959', 'u11457'].includes(id) ? 20 : /^u19(411|034|807)$/.test(id) ? 15 : s
        : u === 'cup' ? wet ? 240 : CUPOF[id] || (/^u(20|e3)/.test(id) ? 170 : /^(e25)$/.test(id) ? 250 : 200) : u === 'glass' ? /^u14(096|106)$/.test(id) ? 150 : 250 : u === 'bottle' ? id === 'u14003' ? 330 : /^u14(096|106)$/.test(id) ? 750 : wet ? 500 : p.plate : u === 'mug' ? 300 : u === 'can' || u === 'tin' ? wet ? 330 : TIN[id] || (id === BYWORD.get('baked bean').id ? 400 : p.plate) : u === 'pint' || u === 'jug' || u === 'shot' ? s : u === 'bag' || u === 'packet' || u === 'pack' ? BAG[id] || p.plate : u === 'scoop' ? id === 'u14066' ? 30 : pk > 30 ? pk : s : u === 'carton' ? wet ? 200 : p.plate : u === 'bar' || u === 'pot' || u === 'tub' ? p.one || (p.own ? p.plate : s) : s); how = 'count';
    }
    else if (q.sl && !p.one && SLICE[p.id]) { g = (q.n || (q.few ? 3 : 1)) * SLICE[p.id]; how = 'count'; }
    else if (n) { g = solo || own1 ? n * (solo || own1) : usually * n; how = solo || own1 && q.n ? 'count' : 'guess'; }
    const un = q.sl && !p.one && SLICE[p.id] ? { w: SLICE[p.id], un: p.id === 'u10862' ? ['rasher', 'rashers'] : ['slice', 'slices'] } : q.g || q.u ? null : p.id === 'u10862' && p.one && /rasher|streak/.test(said) ? { w: p.one, un: ['rasher', 'rashers'] } : p.one ? unitOf(f || FOODS.find(y => y.id === p.id), how === 'count') : how === 'count' && eachOf(said) ? { w: eachOf(said), un: [single(said), said === single(said) ? said + 's' : said] } : null; if (un && size && (q.n || solo)) un.w = r1(un.w * [.75, 1, 1.35][size + 1]);
    const z = sizesFor(g, how !== 'guess' || !!p.one), v = z[size + 1], old = items.find(x => x.p === p.id), sure = how !== 'guess';
    if (old) { if (sure) { if (old.how === 'guess') Object.assign(old, { g: v, z, how, w: undefined, un: undefined }, un); else if (x && old.x !== said) { old.z = old.z.map((k, j) => k + z[j]); old.g += v; } } return; }
    items.push({ fid: f ? f.id : p.id, p: p.id, g: v, z, how: size ? 'guess' : how, x: said, ...un, ...(p.lw ? { lw: p.lw } : {}) });
  };
  let shape = null;
  for (const x of shapes) {      // a filling, the crumbs around it and what it was fried in
    const small = x.q.size < 0, n = x.q.n || (inside ? x.shape === 'burger' ? 1 : 2 : x.shape === 'burger' ? 1 : small ? 4 : 3), each = x.q.g ? x.q.g / n : near5(SHAPE[x.shape] * (small ? .6 : x.q.size > 0 ? 1.5 : 1)), W = n * each, L = x.fill.map((y, k) => ({ p: y.part, w: (y.q && y.q.g) || (sortOf(y.part.id) === 'veg' && x.fill.some(z => sortOf(z.part.id) !== 'veg') ? .3 : k ? .6 : 1) }));
    const allVeg = L.every(y => sortOf(y.p.id) === 'veg'); if (allVeg) L.push({ p: BYWORD.get('potato'), w: .6 * sum(L, y => y.w) });
    const crumb = coat ? .12 : x.shape === 'fritter' || allVeg ? .15 : x.fill.every(y => sortOf(y.part.id) === 'meat') ? 0 : .05, oil = fried ? .09 : baked ? .02 : x.shape === 'fritter' ? .07 : .04, all = sum(L, y => y.w);
    for (const y of [...L, ...(crumb ? [{ p: BYWORD.get('breadcrumb'), s: crumb }] : []), { p: BYWORD.get('oil'), s: oil }]) { const f = ownFood(S, y.p), sh = y.s || (1 - crumb - oil) * y.w / all, it = { fid: f ? f.id : y.p.id, p: y.p.id, how: 'guess', sh }; portionOf(it, W); items.push(it); }
    if (!shape) shape = { w: x.word, n, each, said: !!x.q.n, sizes: [near5(SHAPE[x.shape] * .6), SHAPE[x.shape], near5(SHAPE[x.shape] * 1.5)] };
  }
  if (shapes.length > 1) { shape = null; for (const it of items) delete it.sh; }
  if (coat && !shapes.length && !found.some(x => x.part && (x.part.id === 'e30' || x.part.id === 'e54'))) put(BYWORD.get('breadcrumb'), {});
  const typ = new Map(), same = (a, b) => a === b || catOf(a) === 'meat' && catOf(b) === 'meat' && !CURED.includes(a) && !CURED.includes(b) || MILKS.has(a) && MILKS.has(b) || CASE.includes(a) && CASE.includes(b) || catOf(a) === 'pasta' && catOf(b) === 'pasta';
  for (const x of found) if (x.hold) {      // a part he names takes the place of the usual one, in its usual amount
    const by = found.filter(o => o !== x && o.part && o.meal === x.meal && (o.hard === x.hard + 1 && o.via === 'w' || o.seg === x.seg || BOXED.test(x.said) || o.within)); x.bits = [];
    for (const [k, w] of x.hold.entries()) { if (k && w === x.hold[0]) continue; const b = bit(w); if (b.p.id === 'e38' && by.filter(o => catOf(o.part.id) === 'veg').length > 1) continue; if (b.p.id === 'u20421' && found.some(o => o.part && o.meal === x.meal && ['u20421', 'e36', 'e48', VEGLAS, BYWORD.get('gnocchi').id, BYWORD.get('ravioli').id].includes(o.part.id) && !by.includes(o))) continue; const hits = by.filter(o => same(b.p.id, o.part.id)); if (hits.length) { if (b.g) for (const o of hits) if (!typ.has(o)) typ.set(o, b.g); } else x.bits.push(b); }
  }
  const order = new Map();
  for (const x of found) {
    if (x.shape || x.hold) continue;
    const q = x === box && (times !== 1 || /taco/.test(x.said)) ? { size: x.q.size } : x.q, p = box && box.hold && /burger/.test(box.said) && x.part.id === 'u23610' && !/steak/.test(x.said) ? BYWORD.get('patty') : x.part;
    put(p, x === box && box.q.size && others.length ? { ...q, size: 0 } : q, x.said, x, typ.get(x)); if (!order.has(p.id)) order.set(p.id, found.indexOf(x));
  }
  for (const x of found) if (x.bits) { const k = x === box ? 1 : (x.q.n || 1) * (x.q.u === 'mug' ? 1.3 : 1) * [.7, 1, 1.35][(x.q.size || x.zone || 0) + 1]; for (const b of x.bits) { if (b.p.id === 'u18069' && others.some(o => o.part && CASE.includes(o.part.id))) continue; put(b.p, {}, b.n, null, b.g ? b.g * k : 0); if (!order.has(b.p.id)) order.set(b.p.id, found.indexOf(x) + .5); } }
  items.sort((a, b) => (order.get(a.p) ?? -1) - (order.get(b.p) ?? -1)); for (const x of items) delete x.x;
  if (fried && !shapes.length && !items.some(x => ['u04053', 'u04506', 'u21138', 'e30', 'u01128', 'u07064'].includes(x.p))) put(BYWORD.get('oil'), {});
  // What nearly always comes with it and is easy to forget to say. Never over something he named, and not when he went into detail.
  const added = [], hasP = l => items.some(i => l.includes(i.p)), named = found.filter(x => x.part && x !== box && (!box || x.meal === box.meal) && !DRINKS.has(x.part.id)).length;
  if (named < 4 && !/\b(?:just|only|plain|nothing (?:else|on|in)|on its own|by itself)\b/.test(raw)) for (const [when, l] of USUALLY) {
    if (!when(hasP, box, found)) continue;
    for (const w of l) { const b = bit(w), c = catOf(b.p.id), sauce = SAUCES.has(b.p.id), veg = c === 'veg';
      if (items.some(i => i.p === b.p.id) || no.has(b.p.id) || sauce && (hasP([...SAUCES]) || /\b(?:no|without|minus|any) (?:any )?sauces?\b/.test(raw)) || veg && (named > 1 && found.some(x => x.part && x !== box && catOf(x.part.id) === 'veg') || found.some(x => x.said === 'salad') || /\b(?:no|without|minus) (?:any )?(?:salad|veg\w*|greens)\b/.test(raw)) || c === 'cheese' && items.some(i => catOf(i.p) === 'cheese')) continue;
      put(b.p, {}, b.n, null, b.g); added.push(b.p.id); }
    break;
  }
  const first1 = box && new Set(found.filter(x => x.meal === box.meal && x.part && !DRINKS.has(x.part.id)).map(x => x.part.id).concat((box.bits || []).map(b => b.p.id), added)), scale = x => share * (box && first1.has(x.p) && x.how !== 'said' ? times * big : 1);
  for (const x of items) { const m = scale(x); if (m !== 1) { x.z = x.z.map(g => near5(g * m)); x.g = near5(x.g * m); } }
  if (shape && share !== 1) { shape = null; for (const x of items) delete x.sh; }
  return { items, shape, fixes, share, inDish, added: added.filter(p => items.some(i => i.p === p)), unknown: [...new Set(unknown)].slice(0, 6), no: [...no] };
}
/* What it adds up to, and how far off that can be. People misjudge a portion by about a quarter to a third, and forget fats more often than anything else. */
const OFF = { said: .08, count: .15, guess: .32 };
function guessSum(S, items, asked) {
  const l = items.filter(i => i.g > 0).map(i => ({ ...i, f: findFood(S, i.fid) })).filter(i => i.f), full = l.map(i => ({ n: i.f.n, fid: i.f.id, g: i.g, ...portion(i.f, i.g) })), t = totals(full), k = t.k;
  const sd = Math.hypot(...l.map((i, j) => full[j].k * (OFF[i.how] || .15)), k * .08), low = Math.max(0, k - 1.2 * sd), high = k + 1.2 * sd + (asked || !l.length ? 0 : Math.min(90, 40 + k * .08));
  return { ...t, full, w: sum(l, i => i.g), low: r10(low), high: r10(high) };
}
const askable = (items, no) => ASK.filter(([, , ids]) => !items.some(i => ids.includes(i.p || i.fid)) && !ids.some(i => no.includes(i)));
const mealName = t => { const s = t.trim().replace(/\s+/g, ' ').replace(/^(?:i(?:'m| am)? (?:had|have|ate|eating|having)|it's|its|this is|there's)\s+/i, '').replace(/^(a|an|one|some)\s+/i, '').replace(/[.,]+$/, ''); return (s[0] || '').toUpperCase() + (s.length > 60 ? s.slice(1, 58).replace(/\s\S*$/, '') + '...' : s.slice(1)); };

/* What voice typing often gets wrong. What was changed is shown to him. */
const MISHEARD = [[/\b(?:a )?(rap|warp|wrapped|rapt|wrath)\b(?= with\b)/g, m => m.startsWith('a ') ? 'a wrap' : 'wrap'], [/\b(chicken|tuna|beef|kebab) (?:rap|warp)\b/g, '$1 wrap'], [/\b(?:cous|cus|cuz|cause|coos|goose|kus|course|couse|cos|cruise)[ -]?(?:cous|cus|cuz|cause|coos|goose|kus|course|couse|cos|cruise)\b/g, 'couscous'], [/\b(?:kebob|kebap|kabab|kebabs?|cabab|kabob|key ?bab|keep up)(?= meat\b| meet\b)/g, 'kebab'], [/\b(?:kebob|kebap|kabab|cabab|kabob|key ?bab)s?\b/g, 'kebab'], [/\bmeet\b/g, 'meat'], [/\b(?:be|beat|beef's) (?=kebab|mince|burger)/g, 'beef '], [/\bflower (?=tortilla|wrap)/g, 'flour '], [/\b(?:pastitsi|pastitzi|pastizi|pasta see|pastici|pasticci|pastitsis)\b/g, 'pastizzi'], [/\bchick in\b/g, 'chicken'], [/\bcarats?\b/g, 'carrot'], [/\bunions?\b/g, 'onion'], [/\b(?:mayor|may oh?)\b/g, 'mayo'], [/\bbeat ?root\b/g, 'beetroot'], [/\bspoons? off?\b/g, m => m.replace(/off?$/, 'of')], [/\bhum+us|houmous|humous\b/g, 'hummus'], [/\b(?:died|dice|dyed)(?= (?:onion|carrot|tomato))/g, 'diced']];
function heardRight(t, fixes) { let s = ' ' + t + ' '; for (const [a, b] of MISHEARD) s = s.replace(a, (...m) => { const n = typeof b === 'function' ? b(m[0]) : b.replace('$1', m[1]); if (n.trim() !== m[0].trim()) fixes.push([m[0].trim(), n.trim()]); return n; }); return s; }

/* A finished dish as its separate parts, without the one he took out. */
/* Things that come one by one are counted: 2 eggs, 2 slices. n is how many, w what one weighs. The rest stays in grams. */
const unitOf = (f, sure) => f && f.pc && f.pc[0] >= 2 && f.pc[1] !== 'portion' && (sure || !/^u21(299|275|304)$/.test(f.id)) ? { w: f.pc[0], un: [f.pc[1], f.pc[2] || f.pc[1] + 's'] } : null;
const inUnits = l => l.map(i => {
  if (!i.un || i.sh || !(i.g > 0)) { const { un, w, ...rest } = i; return rest; }
  const raw = i.g / i.w, q = raw < 1 ? 4 : 2, n = Math.max(1 / q, Math.round(raw * q) / q), w = Math.abs(n * i.w - i.g) <= Math.max(4, i.g * .08) ? i.w : r1(i.g / n);
  return { ...i, n, w, w0: w, g: r1(n * w) };
});
const openDish = (it, out) => INSIDE[it.fid].filter((c, k) => k !== out).map(c => { const z = sizesFor(it.g * c.w); return { fid: c.id, p: c.id, g: z[1], z, how: 'guess' }; });
