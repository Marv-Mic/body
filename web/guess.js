/* A rough description in, a good guess out: "a wrap with some chicken, a bit of couscous and two spoons of mayo".
   All on the phone, with a word list instead of an AI. What it doesn't know it asks about.
   Per food: the words for it, the food, a normal amount inside a wrap or sandwich, a normal amount on a plate, grams in a spoon. */
const PARTS = [
  ['chicken|chicken breast|grilled chicken|tigiega', 'u05064', 90, 150], ['chicken thigh|chicken leg|drumstick', 'u05098', 90, 150], ['chicken wing', 'u05103', 90, 150], ['roast chicken|whole chicken|rotisserie chicken|spit chicken', 'e46', 90, 170], ['lasagne|lasagna|lazanja', 'e48', 350, 350], ['pork rib|spare rib|rib', 'e51', 120, 200], ['duck|roast duck|papra', 'e53', 90, 150],
  ['breaded chicken|fried chicken|chicken nugget|nugget|schnitzel|chicken strip|crispy chicken|chicken goujon|chicken cutlet', 'e30', 90, 150], ['turkey|turkey breast', 'u05220', 60, 150],
  ['beef mince|minced beef|minced meat|mince|mincemeat|ground beef|patty|beef patty|kapuljat|meatball', 'e28', 90, 150], ['steak|beef|sirloin|beef strip', 'u23610', 90, 180], ['pork|pulled pork|pork chop|pork loin', 'u10027', 90, 150], ['lamb', 'u17014', 90, 150], ['rabbit|fenek', 'u17179', 90, 180],
  ['kebab meat|doner|shawarma|gyros|kebab', 'e31', 120, 150], ['bacon|pancetta', 'u10862', 20, 25], ['ham|prosciutto|perzut', 'u10149', 40, 50], ['salami|pepperoni|salame', 'e33', 25, 30], ['sausage|pork sausage|hot dog sausage|frankfurter', 'u07064', 65, 130], ['maltese sausage|zalzett|zalzetta', 'e11', 70, 140],
  ['salmon|smoked salmon', 'u15237', 60, 140], ['tuna|canned tuna|tinned tuna', 'u15121', 60, 100], ['tuna in oil', 'u15119', 60, 100], ['prawn|shrimp', 'u15271', 60, 100], ['fish|white fish|cod|lampuki|hake|sea bass|sea bream', 'e29', 100, 160], ['sardine', 'u15088', 60, 90],
  ['egg|boiled egg', 'u01129', 50, 100, 0, 50], ['fried egg|scrambled egg|omelette|omelet', 'u01128', 92, 92, 0, 46],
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
  ['garlic|garlic clove|clove', 'u11215', 3, 5, 5, 3], ['soup|minestra|soppa|vegetable soup', 'e25', 300, 350], ['orange juice|juice|apple juice', 'u09206', 200, 200], ['cola|coke|pepsi', 'u14148', 330, 330], ['beer|cisk', 'u14003', 330, 330], ['red wine|wine', 'u14096', 150, 150], ['white wine', 'u14106', 150, 150], ['pizza|pizza slice|slice of pizza', 'u21299', 107, 320, 0, 107]
].map(([w, id, inn, plate, spoon, one]) => ({ w: w.split('|'), id, inn, plate, spoon, one }));
/* Dishes that are named by what holds them. */
const HOLD = { sandwich: ['bread', 'bread'], toastie: ['bread', 'bread'], burger: ['burger bun', 'patty'], hamburger: ['burger bun', 'patty'], cheeseburger: ['burger bun', 'patty', 'cheese'], 'hot dog': ['burger bun', 'sausage'], hotdog: ['burger bun', 'sausage'], salad: ['lettuce', 'tomato', 'cucumber'], 'garlic bread': ['baguette', 'butter'], 'potato salad': ['potato', 'mayo'], 'pasta salad': ['pasta', 'mayo'], 'egg mayo': ['egg', 'mayo'], 'tuna mayo': ['tuna', 'mayo'], 'veggie burger': ['burger bun', 'falafel'], 'fish burger': ['burger bun', 'fish'], 'fish and chip': ['fish', 'chip'] };
const CASE = ['e26', 'u18069', 'u18075', 'u18029', 'u18413', 'e27', 'e06', 'e07'], ASK = [['Mayo or creamy sauce', 'u04025', ['u04025', 'e42', 'e44', 'e43', 'e41', 'e40', 'u16158']], ['Oil', 'u04053', ['u04053', 'u04506']], ['Cheese', 'u01009', ['u01009', 'u01026', 'u01033', 'u01019', 'u01017', 'u01036', 'u01159', 'u01018', 'e20', 'e21']], ['Butter', 'u01001', ['u01001']]];
const NUMS = { half: .5, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, twelve: 12, couple: 2, quarter: .25 };
const LESS = /^(little|bit|small|few|light|thin|touch|dash|drizzle|pinch|sprinkle|tiny|less|mini|splash|hint)$/, MORE = /^(lot|lots|loads|big|large|plenty|heaps|thick|double|extra|loaded|huge|generous|much|tons|full)$/;
const UNIT = { spoon: 15, spoonful: 15, tablespoon: 15, tbsp: 15, tbs: 15, teaspoon: 5, tsp: 5, handful: 30, cup: 200, palm: 120, fist: 150, ladle: 120, scoop: 60 }, PIECE = /^(piece|slice|x)s?$/;
const SKIP = new Set('a an the and with some of my homemade home made grilled boiled roasted roast cooked baked steamed toasted chopped sliced shredded grated diced melted raw inside in it its it\'s is on top i im i\'m had have having ate eat eating eaten think about maybe roughly probably like also has there there\'s was are this that fresh leftover leftovers hot cold warm spicy seasoned herbs herb spice spices salt paprika cumin oregano parsley basil coriander mint lemon lime vinegar chilli chili for lunch dinner breakfast snack today just around bowl plate dish meal mixed plain normal regular size sized medium amount put filled stuffed then plus to so um uh erm okay ok or more kind sort got from you know me we by some amount half-ish what looks look see can at least not too very really quite pretty side served bed over each approximately approx here contains contain containing contained which who used using use includes include including consisting consists made make making any that\'s and\'or if but so-called while where what\'s these those they they\'re them one\'s estimate guess say said drank drink drinking drizzled spread topped covered sprinkled wrapped freshly lightly finely fully total altogether together extra-virgin side starter main course tasty nice wheat corn-flour turmeric ginger cinnamon nutmeg thyme rosemary sage dill chives cayenne sumac zaatar masala garam tandoori spiced flavour flavoured flavor flavored seasoning curried stock coated coating crust crusted crumbed breaded breading battered rolled dusted dipped tossed glazed outside insides filling fillings shaped formed currently called named oven airfryer fryer air baking kitchen mum nanna myself recipe leftover healthy vegan vegetarian thing things stuff also mostly mainly based blend blended really actually basically diced cubed cube cubes chunk chunks strip strips fillet fillets minced crushed pieces lean pulled marinated smoked tea water black'.split(' '));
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
const BYWORD = new Map(); for (const p of PARTS) for (const w of p.w) BYWORD.set(plain(w), p);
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
const EACH = { patty: 90, 'beef patty': 90, 'fish finger': 28, nugget: 17, 'chicken nugget': 17, meatball: 30, 'chicken wing': 35, 'chicken strip': 35, 'chicken goujon': 35, sausage: 65, 'pork sausage': 65, onion: 110, 'red onion': 110, tomato: 123, carrot: 61, pepper: 119, 'bell pepper': 119, 'red pepper': 119, 'green pepper': 119, avocado: 136, potato: 150, 'boiled potato': 150, 'roast potato': 50, 'potato wedge': 25, wedge: 25, courgette: 196, cucumber: 300, mushroom: 18, olive: 4, prawn: 8, shrimp: 8, almond: 1.2, walnut: 4, date: 24, crisp: 2 };
const eachOf = said => { const l = said.split(' '), w = l.pop(); for (const v of stems(w)) { const k = [...l, v].join(' '); if (Object.hasOwn(EACH, k)) return EACH[k]; } return 0; };
/* "A hundred and fifty grams", "one and a half wraps", "1/2 an avocado" as numbers. */
const TENS = { ten: 10, fifteen: 15, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 }, ONES = 'one two three four five six seven eight nine'.split(' ');
function digits(t) {
  const n = w => w == null ? 0 : TENS[w] || ONES.indexOf(w) + 1, T = Object.keys(TENS).join('|'), O = ONES.join('|');
  return t.replace(new RegExp(`\\b(?:(?:(a|${O}) )?hundred)(?:(?: and)? (${T})?(?:[ -]?(${O}))?)?\\b(?= )`, 'g'), (m, h, a, b) => ` ${(!h || h === 'a' ? 1 : n(h)) * 100 + n(a) + n(b)} `)
    .replace(new RegExp(`\\b(${T})(?:[ -](${O}))?\\b`, 'g'), (m, a, b) => ` ${n(a) + n(b)} `)
    .replace(new RegExp(`\\b(\\d+|${O}) and a half\\b`, 'g'), (m, a) => ` ${(+a || n(a)) + .5} `).replace(/(^|\s)1\/2\b/g, ' half ').replace(/(^|\s)1\/4\b/g, ' quarter ').replace(/\b(?:to|pan|stir|deep)[ -]fry\b/g, ' fried ');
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
function readMeal(S, text) {
  const fixes = [], T = digits(heardRight(plain(text).replace(/[\u2018\u2019]/g, "'"), fixes)).replace(/(\d),(\d)/g, '$1.$2').replace(/(\d)\s*(?:g|gr|grams?|grammes?|ml)\b/g, '$1 g ').replace(/½/g, ' half ').replace(/salt and pepper|black pepper/g, ' ').replace(/\b(fish|salt) and (chips?|pepper)\b/g, '$1~and~$2').replace(/\b(?:lemon|lime) juice\b/g, ' ').replace(/\bair[ -]?fr(?:y|ie|ye)(?:d|r|rs)?\b|\boven\b|\bbaked in\b/g, ' ~baked~ ').replace(/\bcurry (?:powder|spices?|paste|leaves|flavou?r(?:ed|ing)?|seasoning)\b/g, ' curried ').replace(/\.\s+(?:and|also)\b/g, ' , ').replace(MADEOF, ' || {in} ').replace(/\bwith\b|\bplus\b|\.(?!\d)|;/g, ' || ').replace(/[,+&\n]|\band\b/g, ' | ').replace(/~/g, ' ').replace(/[^a-z0-9.|'{} -]/g, ' ').split(/\s+/).filter(Boolean).map(w => w.replace(/^'|'$/g, ''));
  const found = [], unknown = [], no = new Set(), fixed = new Set(); let q = {}, carry = {}, seg = 0, hard = 0, within = false, coat = false, baked = false, fried = false, i = 0, neg = false;
  const own = new Map(); for (const f of S.foods) if (!f.gone) { const n = plain(f.n).replace(/[^a-z0-9.' -]/g, ' ').replace(/\s+/g, ' ').trim(), l = [...(S.log || [])].reverse().find(x => x.fid === f.id && x.g > 0), g = f.pc && f.pc[0] || (l ? l.g : 100); if (n.length > 2) own.set(n, { id: f.id, w: [n], inn: g, plate: g, spoon: 0, one: f.pc ? f.pc[0] : 0, own: f }); }
  const mine = t => { const p = own.get(t) || own.get(t.replace(/\S+$/, w => stems(w).at(-1))); return p ? { part: p } : null; };
  const late = () => { const p = found.at(-1); if (q.size && !q.n && !q.g && !q.u && p && p.seg === seg && !p.q.size) p.q.size = q.size; };      // "the wrap is large"
  while (i < T.length) {
    if (T[i][0] === '|') { if (T[i] === '||') { carry.size = 0; hard++; within = T[i + 1] === '{in}'; } late(); if (!(q.n || q.g || q.u)) q = {}; neg = false; seg++; i++; continue; }
    let hit = null, len = 0;
    for (let n = Math.min(5, T.length - i); n > 0 && !hit; n--) { const l = T.slice(i, i + n); if (l.some(x => x[0] === '|')) continue; hit = mine(l.join(' ')) || lookWord(l.join(' ')); len = n; }
    const w = T[i];
    if (w === '{in}') { i++; continue; }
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
    if (!hit && !/^(fried|without|minus|except|doesn't|didn't|isn't|wasn't|haven't|hasn't)$/.test(w) && !SKIP.has(w) && w.length > 4 && !LESS.test(w) && !MORE.test(w) && !Object.hasOwn(UNIT, stems(w).at(-1)) && !Object.hasOwn(NUMS, w)) { const v = VOCAB.find(v => stems(w).some(x => near(x, v))); if (v && v !== w && !fixed.has(i)) { fixed.add(i); fixes.push([w, v]); T[i] = v; continue; } }
    if (hit) {
      const said = T.slice(i, i + len).join(' '); i += len;
      if (neg) { for (const p of hit.part ? [hit.part] : []) no.add(p.id); neg = /^n?or$/.test(T[i] || ''); q = {}; continue; }
      const prev = found.at(-1), free = !(q.n || q.g || q.u || q.size), joined = prev && prev.seg === seg && prev.end === i - len && free && oneFood(prev, { ...hit, said });
      if (joined) { prev.part = PARTS.find(x => x.id === joined); prev.said += ' ' + said; prev.end = i; continue; }
      if (hit.hold && /burger$/.test(said) && prev && prev.end === i - len && prev.part && ANIMAL[prev.part.id] === 'beef') { q = { ...prev.q, ...q }; found.pop(); }      // a beef burger is a burger
      if (hit.part) { const k = sortOf(hit.part.id); if (!free) carry = { size: q.size || 0, k }; else if (carry.size && carry.k === k && k) q = { size: carry.size }; else carry.size = 0; }
      found.push({ ...hit, said, q, seg, hard, within, end: i }); q = {}; continue;
    }
    if (/^(no|without|minus|except|doesn't|don't|didn't|isn't|wasn't|haven't|hasn't|zero)$/.test(w)) neg = true;
    else if (neg && w === 'sauce') { for (const x of ASK[0][2]) no.add(x); neg = /^n?or$/.test(T[i + 1] || ''); }
    else if (neg && !SKIP.has(w)) neg = false;
    else if (/^not$/.test(w) && /^(much|many|a)$/.test(T[i + 1] || '')) { i++; if (T[i] === 'a') i++; const p = found.at(-1), nx = T[i + 1]; if (nx && nx[0] !== '|') q.size = -1; else if (p) p.q.size = -1; }
    else if (/^\d+(\.\d+)?$/.test(w)) { if (T[i + 1] === 'g') { q.g = +w; i++; } else q.n = +w; }
    else if (Object.hasOwn(NUMS, w)) q.n = w === 'half' && q.n ? q.n + .5 : NUMS[w];
    else if (LESS.test(w)) q.size = -1; else if (MORE.test(w)) q.size = 1;
    else if (stems(w).some(v => Object.hasOwn(UNIT, v))) q.u = stems(w).find(v => Object.hasOwn(UNIT, v));
    else if (w === 'fried') fried = true;
    else if (w === 'meat' && found.length && found.at(-1).seg === seg && sortOf((found.at(-1).part || {}).id || '') === 'meat') found.at(-1).end = i + 1;
    else if (HEADS.test(w)) { const b = T[i - 1]; if (b && unknown.at(-1) === b) unknown[unknown.length - 1] = b + ' ' + w; else if (b && unknown.length && unknown.at(-1) === T[i - 2]) unknown[unknown.length - 1] += ` ${b} ${w}`; else unknown.push(b && b[0] !== '|' && /^(chilli|chili|cheese|lemon|mint|pepper|black)$/.test(b) ? b + ' ' + w : w); }
    else if (!PIECE.test(w) && !SKIP.has(w) && w !== 'g' && w.length > 1 && !typoOf(w)) unknown.push(w);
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
  // "chicken wrap": the wrap holds the rest, whatever came first
  const holds = x => x.shape ? false : x.hold ? x.said !== 'salad' && !/^salads?$/.test(x.said) : CASE.includes(x.part.id), box = found.find(holds), others = found.filter(x => x !== box), inside = !!box && others.length > 0;
  const first = box && found[found.indexOf(box) - 1]; if (first && first.seg === box.seg && !first.q.g && !first.q.u && !box.q.n) { box.q = { ...first.q, ...box.q }; first.q = {}; }      // "2 big chicken wraps"
  let times = 1, big = 1;
  if (box && (others.length || box.hold)) { if (box.q.n && !/bread|toast|hobz/.test(box.said)) times = box.q.n; if (box.q.size) big = box.q.size > 0 ? 1.3 : .7; }
  const items = [], put = (p, q, said) => {
    const f = p.own || ownFood(S, p), size = q.size || 0, base = inside || box && box.hold ? p.inn : p.plate, own1 = f && f.pc && p.one ? f.pc[0] : p.one || q.n && eachOf(said), pk = p.spoon || 0; let g = p.one && !q.n ? base / p.one * own1 : base, how = 'guess';
    if (q.g) { g = q.g; how = 'said'; }
    else if (q.u) { const u = q.u, s = UNIT[u]; g = (q.n || 1) * (/^(spoon|spoonful|tablespoon|tbsp|tbs)$/.test(u) ? pk || 15 : /^(teaspoon|tsp)$/.test(u) ? (pk || 15) / 3 : u === 'handful' && ['u11252', 'u11959', 'u11457'].includes(p.id) ? 20 : s); how = 'count'; }
    else if (q.n) { g = own1 ? q.n * own1 : base * q.n; how = own1 ? 'count' : 'guess'; }
    const z = sizesFor(g, how !== 'guess' || !!p.one), old = items.find(x => x.p === p.id); if (old) { if (how !== 'guess' || !p.one) return; return; }
    items.push({ fid: f ? f.id : p.id, p: p.id, g: z[size + 1], z, how: size ? 'guess' : how });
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
  for (const x of found) {
    if (x.shape) continue;
    const q = x === box && times !== 1 ? { size: x.q.size } : x.q;
    if (x.part) put(box && box.hold && /burger/.test(box.said) && x.part.id === 'u23610' && !/steak/.test(x.said) ? BYWORD.get('patty') : x.part, x === box && box.q.size && others.length ? { ...q, size: 0 } : q, x.said);
    else for (const [k, w] of x.hold.entries()) if (!(k && w === x.hold[0])) { const p = BYWORD.get(w); if (w === 'patty' && others.some(o => o.part && /^(u05|e30|u15|e29|e32|u16426|u23|u10|u17)/.test(o.part.id))) continue; if (['u18069'].includes(p.id) && others.some(o => o.part && CASE.includes(o.part.id))) continue; put(p, {}); }
  }
  if (fried && !shapes.length && !items.some(x => ['u04053', 'u04506', 'u21138', 'e30', 'u01128', 'u07064'].includes(x.p))) put(BYWORD.get('oil'), {});
  const m = times * big; if (m !== 1) for (const x of items) if (x.how !== 'said') { x.z = x.z.map(g => near5(g * m)); x.g = near5(x.g * m); }
  return { items, shape, fixes, unknown: [...new Set(unknown)].slice(0, 6), no: [...no] };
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
