/* Preview only: a made-up person, and stand-ins for the camera. Nothing is kept. */
const Bridge = {
  preview: true, save() {}, build: () => 'preview', export: () => App.toast('In the app, this saves a file where you choose'), import: () => App.toast('In the app, this opens a saved copy'), update: () => setTimeout(() => App.toast('In the app, this installs new versions'), 500),
  scan: () => App.scanned('5000000000012'),
  lookup: code => setTimeout(() => App.product(JSON.stringify({ code, product: { product_name: 'Sample protein yogurt', brands: 'Preview', nutriments: { 'energy-kcal_100g': 62, proteins_100g: 10, carbohydrates_100g: 4, fat_100g: 0.6, fiber_100g: 0 } } })), 700),
  label: () => { const rows = [['Per 100g', 'Per 30g'], ['Energy', '1580kJ / 375kcal', '474kJ / 113kcal'], ['Fat', '7.0g', '2.1g'], ['of which saturates', '1.3g', '0.4g'], ['Carbohydrate', '59g', '18g'], ['of which sugars', '1.0g', '0.3g'], ['Fibre', '9.0g', '2.7g'], ['Protein', '14g', '4.2g']], words = [];
    rows.forEach((r, i) => r.forEach((c, j) => c.split(' ').forEach((t, k) => words.push({ t, x: (r.length === 2 && i === 0 ? j + 1 : j) * 340 + k * 80, y: i * 40, w: t.length * 11, h: 22 })))); App.toast('Reading a sample label'); setTimeout(() => App.label(JSON.stringify({ words, angle: 0 })), 600); },
  load() {
    const hot = self.claude && self.claude.hot; if (hot && !this.once) { this.once = 1; if (hot.snapshot) hot.snapshot(() => ({ S: App.state() })); if (hot.data && hot.data.S) return JSON.stringify(hot.data.S); }
    let z = 11; const R = () => (z = z * 16807 % 2147483647) / 2147483647, G = () => Math.sqrt(-2 * Math.log(R())) * Math.cos(6.2832 * R()), now = localDay(), N = 55;
    const S = { v: 1, theme: 'light', accent: 'blue', profile: { goal: 'lose', pace: 'normal', activity: 'some', sex: 'm', born: 1990, height: 180, startKg: 86 }, foods: [], used: {}, log: [], weights: {}, days: {}, plans: [], train: { days: 3, kit: 'gym', level: 'some' }, workouts: [], draft: null, notes: {}, exs: {}, place: 'gym', home: ['bar', 'rack', 'bench', 'db'] };
    const f = n => FOODS.find(x => x.n === n), put = (d, meal, n, g) => { const x = f(n); g = Math.round(g); S.log.push({ id: 's' + S.log.length, d, meal, n, fid: x.id, g, ...portion(x, g) }); S.used[x.id] = { t: dayNo(d) * 100 + S.log.length % 100, c: ((S.used[x.id] || {}).c || 0) + 1 }; };
    let kg = 86.4, wi = 0;
    for (let i = N; i >= 0; i--) {
      const d = addDays(now, -i), v = i % 3; if (R() > 0.35 || !i) S.weights[d] = r1(kg + G() * 0.45); review(S, d);
      put(d, 'Breakfast', v ? 'Oats, dry' : 'Wholemeal bread', v ? 80 : 64); put(d, 'Breakfast', v ? 'Milk, semi-skimmed 2%' : 'Egg, whole', v ? 250 : 156); put(d, 'Breakfast', 'Banana', 118);
      put(d, 'Lunch', v === 1 ? 'Tuna, canned in water, drained' : 'Chicken breast, cooked', 150 + R() * 40); put(d, 'Lunch', v === 1 ? 'Pasta, cooked' : 'White rice, cooked', 230); put(d, 'Lunch', 'Tomato', 123); put(d, 'Lunch', 'Olive oil', 14);
      if (i) { put(d, 'Dinner', v === 2 ? 'Salmon, farmed, cooked' : 'Beef mince 10% fat, raw', 170); put(d, 'Dinner', 'Potato, boiled', 280); put(d, 'Dinner', 'Broccoli, boiled', 150); put(d, 'Snack', 'Greek yogurt, 0% fat', 200); put(d, 'Snack', 'Almonds', 25);
        const k = totals(dayLog(S, d)).k, want = planFor(S, d).k + G() * 130; if (want > k + 60) put(d, 'Snack', 'Crusty bread, sourdough or French', (want - k) / 2.6); kg += (totals(dayLog(S, d)).k - 2680) / 7700; }
      if (i && [1, 3, 5].includes((dayNo(d) + 4) % 7)) { const n = nextWorkout(S), w = routine(S.train)[n]; S.workouts.push({ id: 'w' + i, d, name: w.n, plan: n, mins: 55 + n * 4, ex: w.ex.map(e => { const t = nextLift(S, e.n, d, e), base = { 'Barbell squat': 80, 'Leg press': 120, 'Bench press': 62.5, 'Romanian deadlift': 70, 'Seated cable row': 50, 'Lat pulldown': 52.5, 'Leg curl': 35, 'Cable crunch': 30, 'Calf raise': 50, 'Cable pushdown': 22.5, 'Lateral raise': 8, 'Dumbbell curl': 12 }[e.n] || 20, k = t.kg ?? base, top = EX[e.n].hi; return { n: e.n, feel: 'right', sets: Array.from({ length: e.sets }, (_, s) => ({ kg: k, r: Math.max(EX[e.n].lo, Math.min(top, (t.kg == null ? EX[e.n].lo + 1 : t.r) + (R() > 0.7 ? 1 : 0) - (s > 2 && R() > 0.6 ? 1 : 0))) })) }; }) }); }
    }
    return JSON.stringify(S);
  }
};
