export const isTrackingOnly = (p) => p.age < 18 || p.hasCondition;
export const bmi = (kg, cm) => kg / (cm / 100) ** 2;
export const minHealthyKg = (cm) => Math.ceil(18.5 * (cm / 100) ** 2 * 10) / 10;
export const bmr = (sex, kg, cm, age) => 10 * kg + 6.25 * cm - 5 * age + (sex === 'male' ? 5 : -161);
export const activityFactor = (days) => (days <= 0 ? 1.2 : days <= 2 ? 1.375 : days <= 4 ? 1.55 : 1.725);
/** Returns a message when the goal is not allowed, otherwise null. */
export function goalError(goal, goalKg, kg, cm, unit = 'kg') {
  const w = (n) => `${showWeight(n, unit)} ${unit}`;
  if (!(goalKg >= 25 && goalKg <= 300)) return `Please enter a goal from ${w(25)} to ${w(300)}.`;
  if (goalKg < minHealthyKg(cm)) return `For your height, the lowest healthy goal is ${w(minHealthyKg(cm))}.`;
  if (goal === 'lose' && goalKg >= kg) return 'To lose, the goal must be below your current weight.';
  if (goal === 'gain' && goalKg <= kg) return 'To gain, the goal must be above your current weight.';
  return null;
}
export function targets(p, kg, today = new Date()) {
  if (isTrackingOnly(p)) return null;
  const tdee = bmr(p.sex, kg, p.heightCm, p.age) * activityFactor(p.workoutDays);
  const moderate = p.pace === 'moderate';
  // Never ask for a deficit once the person is at or below the healthy floor or their goal.
  const losing = p.goal === 'lose' && kg > p.goalKg && kg > minHealthyKg(p.heightCm);
  const gaining = p.goal === 'gain' && kg < p.goalKg;
  const delta = losing ? (moderate ? -500 : -250) : gaining ? (moderate ? 400 : 250) : 0;
  const floor = p.sex === 'male' ? 1500 : 1200;
  const raw = Math.round(tdee + delta);
  const calories = Math.max(raw, floor);
  const daily = calories - tdee;
  let goalDate = null;
  if ((losing && daily < 0) || (gaining && daily > 0)) {
    const days = Math.ceil((Math.abs(kg - p.goalKg) * 7700) / Math.abs(daily));
    goalDate = new Date(today.getFullYear(), today.getMonth(), today.getDate() + days);
  }
  return {
    calories,
    protein: Math.round((p.goal === 'lose' ? p.goalKg : kg) * (p.workoutDays > 0 ? 1.6 : 1.2)),
    waterMl: [Math.round(kg * 30), Math.round(kg * 35)],
    goalDate,
    floored: raw < floor,
  };
}
export const sortByDate = (w) => [...w].sort((a, b) => a.date.localeCompare(b.date));
const days = (a, b) => (Date.parse(b) - Date.parse(a)) / 86_400_000;
/** Trend is based on the latest reading of each 7-day block, so daily logging does not look like weeks. */
export function trend(entries) {
  const all = sortByDate(entries);
  const weekly = [];
  for (let i = all.length - 1; i >= 0; i--) {
    const last = weekly[0];
    if (!last || days(all[i].date, last.date) >= 6) {
      const block = all.filter((e) => days(e.date, all[i].date) >= 0 && days(e.date, all[i].date) < 6);
      weekly.unshift({ ...all[i], kg: block.reduce((s, e) => s + e.kg, 0) / block.length });
    }
  }
  const n = weekly.length;
  if (n < 2) return { change: null, fastLoss: false, upThreeWeeks: false, steady: false };
  const prev = weekly[n - 2],
    now = weekly[n - 1];
  const change = now.kg - prev.kg;
  const perWeek = change / Math.max(1, days(prev.date, now.date) / 7);
  const last4 = weekly.slice(-4).map((w) => w.kg);
  return {
    change: Math.round(change * 10) / 10,
    fastLoss: -perWeek / prev.kg > 0.01,
    upThreeWeeks: last4.length === 4 && last4.every((kg, i) => i === 0 || kg > last4[i - 1]),
    steady: last4.length === 4 && Math.max(...last4) - Math.min(...last4) < 0.35,
  };
}
export function goalProgress(start, now, goal) {
  const total = goal - start;
  const reached = total < 0 ? now <= goal : total > 0 ? now >= goal : false;
  const ratio = total === 0 ? 0 : Math.min(1, Math.max(0, (now - start) / total));
  return { ratio, reached, almost: !reached && total !== 0 && Math.abs(goal - now) <= 2 };
}

// ---------- Units (stored values are always kg and cm) ----------
export const LB = 2.20462;
export const showWeight = (kg, unit) => Math.round((unit === 'lb' ? kg * LB : kg) * 10) / 10;
export const toKg = (value, unit) => Math.round((unit === 'lb' ? value / LB : value) * 100) / 100;
export const toFtIn = (cm) => { const inches = Math.round(cm / 2.54); return [Math.floor(inches / 12), inches % 12]; };
export const showHeight = (cm, unit) => { if (unit === 'cm') return `${Math.round(cm)} cm`; const [f, i] = toFtIn(cm); return `${f} ft ${i} in`; };

// ---------- Mock data ----------
export const dateKey = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const demoProfile = {
  sex: 'female',
  age: 27,
  heightCm: 162,
  workoutDays: 3,
  hasCondition: false,
  goal: 'lose',
  goalKg: 60,
  pace: 'gentle',
};
export const demoWeighIns = () =>
  [68.4, 68.0, 67.7, 67.8, 67.1, 66.6, 66.2, 66.3, 65.7, 65.2, 64.9, 64.4].map((kg, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (11 - i) * 7 - 1);
    return { id: `demo-${i}`, date: dateKey(d), kg };
  });
const list = (group, items) =>
  items.split(';').map((x) => {
    const [name, note] = x.split('|');
    return { group, name, note };
  });
export const foods = [
  ...list(
    'protein',
    'Chicken breast|Grilled or boiled;Milkfish|Grilled or in sour soup;Tilapia|Steamed or grilled;Round scad|Affordable fish;Eggs|Boiled or poached;Firm tofu|Plant protein;Tuna in water|Quick gym meal;Lean beef|Good in soup;Mung beans|Protein and fiber;Greek yogurt|Easy snack;Whey protein|Optional supplement;Peanuts|Energy dense snack',
  ),
  ...list(
    'carbs',
    'Brown rice|More fiber;White rice|Watch the portion;Sweet potato|Filling snack;Saba banana|Good before training;Oats|Easy breakfast;Whole wheat bread roll|Pair with protein;Corn|Boiled;Taro|Good in soup',
  ),
  ...list(
    'produce',
    'Water spinach|Saute or soup;Moringa|Add to soup;Bok choy|Quick saute;Bitter melon|With egg;Long beans|Fiber rich;Eggplant|Grilled;Squash|Light on coconut milk;Papaya|Fresh;Mango|Fresh;Banana|Before a workout;Watermelon|Hydrating;Cabbage|Saute or soup;Okra|Fiber rich;Tomato|Fresh or cooked;Guava|Vitamin C;Avocado|Energy dense',
  ),
  ...list(
    'limit',
    'Milk tea|Sweet drinks;Soft drinks|Sweet drinks;Sweetened juice|Sweet drinks;Beer and liquor|Alcohol;Caramel custard|Sweets;Cakes and donuts|Sweets;Fried pork belly|Fried;Pork rinds|Fried;Fries|Fried;Hotdog and cured pork|Processed;Instant noodles|Processed',
  ),
];

// ---------- Mock API: replace these with real requests ----------
export const simulate = { saveError: false };
const wait = (value, ms = 300) => new Promise((r) => setTimeout(() => r(structuredClone(value)), ms));
const save = async (value) => {
  const result = await wait(value);
  if (simulate.saveError) throw new Error('We couldn’t save that yet. Please try again.');
  return result;
};
export const api = {
  loadDemo: () => wait({ profile: demoProfile, weighIns: demoWeighIns() }),
  createAccount: (account) => save(account),
  saveProfile: (profile) => save(profile),
  saveWeighIns: (weighIns) => save(weighIns),
  loadFoods: () => wait(foods),
  reset: () => save(true),
};

// ---------- Shared helpers ----------
export const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const short = (d) => new Date(`${d}T00:00`).toLocaleDateString('en-PH', { month: 'short', day: 'numeric' });
export function goalProblem(d, unit) {
  if (isTrackingOnly(d)) return null;
  if (!d.goal) return 'Choose a goal.';
  if (d.goal === 'maintain') return null;
  if (d.goalKg == null) return 'Select your goal weight.';
  return goalError(d.goal, d.goalKg, d.kg, d.heightCm, unit);
}