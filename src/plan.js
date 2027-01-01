import { dateKey, foods, isTrackingOnly, sortByDate } from './lib';
import { recipes } from './recipes';
export const activities = {
  'Walk and run': ['Walking', 'Brisk walking', 'Jogging', 'Running', 'Hiking', 'Stair climbing'],
  Strength: ['Gym weights', 'Machines', 'Dumbbells', 'Bodyweight', 'Calisthenics', 'CrossFit'],
  Cardio: ['Cycling', 'Swimming', 'HIIT', 'Jump rope', 'Rowing', 'Elliptical'],
  Classes: ['Zumba', 'Aerobics', 'Dance', 'Yoga', 'Pilates', 'Tai chi', 'Stretching'],
  Sports: ['Basketball', 'Volleyball', 'Badminton', 'Football', 'Tennis', 'Boxing', 'Martial arts'],
};
export const styles = [['healthy', 'Just healthy', 22, 0], ['slim', 'Slim', 19.5, 0], ['lean', 'Lean', 21, 0.35], ['toned', 'Toned', 22, 0.55], ['athletic', 'Athletic', 23, 0.8], ['muscular', 'Muscular', 26, 1.2], ['curvy', 'Strong and curvy', 26, 0.4]];
export const freqs = [[1, 'Daily'], [7, 'Weekly'], [14, '2 weeks'], [30, 'Monthly'], [0, 'Never']];
export const allergens = { Fish: /fish|scad|tilapia|tuna|sardine|mackerel/i, Egg: /\beggs?\b|omelet|bitter melon/i, Soy: /tofu|soy/i, Dairy: /yogurt|whey/i, Wheat: /bread|noodle|soy sauce/i };
const moves = ['Squat to chair', 'Wall or knee push-up', 'Glute bridge', 'Backpack row', 'Plank (20 sec)', 'Reverse lunge', 'Step-up', 'Bird dog', 'Dead bug', 'Calf raise', 'Side plank', 'Wall sit', 'Superman hold', 'Shoulder taps', 'Hip hinge'];
export const extraWorkouts = [['Brisk walk after meals', '10 to 15 min, easy to fit in'], ['Dance break', '15 min with your favorite songs'], ['Gentle yoga', '20 min, calm and flexible'], ['Stair climbing', '10 min, rest when needed'], ['Cycling', '30 min at a talking pace'], ['Swimming', '20 to 30 min, easy on joints'], ['Zumba', '30 min, fun cardio'], ['Bodyweight circuit', '3 rounds of squats, push-ups and bridges'], ['Badminton', '30 min with a friend'], ['Stretching', '10 min before bed'], ['Jump rope', '5 to 10 min in short sets'], ['Hiking', 'A relaxed weekend trail'], ['Pilates', '20 min for your core'], ['Tai chi', '20 min, slow and steady']];
export function weekPlan(p, adjust = 0) {
  const count = Math.min(5, Math.max(2, p.workoutDays || 0));
  const liked = [...(p.activities ?? []), ...(p.other ? [p.other] : [])];
  const cardio = liked.filter((a) => !activities.Strength.includes(a));
  const strength = liked.find((a) => activities.Strength.includes(a)) ?? 'Bodyweight';
  const minutes = Math.min(180, Math.max(10, (p.minutes ?? 30) + adjust * 5));
  const sets = Math.max(1, (p.level === 'regular' ? 3 : 2) + Math.sign(adjust));
  const steps = p.steps ? ` · aim for ${p.steps} steps a day` : '';
  const slots = { 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 4, 5] }[count];
  const strong = ['toned', 'athletic', 'muscular', 'curvy'].includes(p.style);
  return slots.map((day, i) => (i === 0 || i === 2 || (strong && i === 4)
    ? { day, title: strength, detail: `${minutes} min · ${sets} sets of 8 to 12: ${[0, 1, 2, 3, 4].map((k) => moves[(i * 5 + k) % moves.length]).join(', ')}` }
    : { day, title: cardio[i % (cardio.length || 1)] ?? 'Brisk walking', detail: `${minutes} min at a pace where you can still talk${steps}` }));
}

export function suggestedFoods(p) {
  const names = p.goal === 'gain' ? ['Brown rice', 'Sweet potato', 'Oats', 'Saba banana', 'Eggs', 'Chicken breast', 'Mung beans', 'Greek yogurt', 'White rice', 'Corn', 'Taro', 'Milkfish', 'Lean beef', 'Mango', 'Banana', 'Whole wheat bread roll', 'Peanuts', 'Avocado']
    : ['Chicken breast', 'Round scad', 'Firm tofu', 'Mung beans', 'Water spinach', 'Bok choy', 'Long beans', 'Watermelon', 'Eggs', 'Squash', 'Milkfish', 'Tilapia', 'Tuna in water', 'Moringa', 'Bitter melon', 'Eggplant', 'Papaya', 'Cabbage', 'Okra', 'Tomato', 'Guava'];
  const why = { protein: 'Protein, helps you stay full', carbs: 'Energy for your day', produce: 'High volume, light and filling' };
  const blocked = (p.avoid ?? []).map((a) => allergens[a]);
  const dislikes = (p.dislikes ?? '').toLowerCase().split(',').map((s) => s.trim()).filter(Boolean);
  const costly = p.budget === 'tipid' ? ['Greek yogurt', 'Whey protein'] : [];
  return foods.filter((f) => names.includes(f.name) && !costly.includes(f.name) && !blocked.some((re) => re.test(f.name)) && !dislikes.some((d) => f.name.toLowerCase().includes(d))).map((f) => ({ ...f, why: why[f.group] }));
}

export function mealIdeas(p) {
  const ideas = p.goal === 'gain'
    ? ['Oats with saba banana', 'Rice with ginger chicken soup and bok choy', 'Boiled sweet potato with eggs', 'Mung bean stew with brown rice', 'Chicken adobo with rice', 'Garlic rice with egg', 'Banana peanut oats', 'Fried milkfish with rice', 'Beef and bok choy with rice', 'Corn and egg soup']
    : ['Ginger chicken soup with bok choy', 'Mung bean stew with water spinach', 'Grilled round scad with long beans', 'Eggplant omelet with tomato', 'Steamed tilapia with tomato', 'Milkfish sour soup', 'Chicken and cabbage saute', 'Tofu and okra saute', 'Squash and long bean stew', 'Tuna and tomato rice bowl'];
  const blocked = [...(p.avoid ?? []).map((a) => allergens[a]), ...(p.dislikes ?? '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => ({ test: (t) => t.toLowerCase().includes(s.toLowerCase()) }))];
  return ideas.filter((i) => !blocked.some((re) => re.test(`${i} ${recipes[i]?.items.join(' ') ?? ''}`)));
}

/** Weeks in a row with at least one workout. An empty current week does not break it. */
export function streak(done) {
  const weeks = new Set(done.map((d) => Math.floor(since(d) / 7)));
  let n = 0, w = weeks.has(0) ? 0 : 1;
  while (weeks.has(w)) { n++; w++; }
  return n;
}

export const since = (date) => Math.round((Date.parse(dateKey()) - Date.parse(date)) / 86_400_000);
export function checkIn(app) {
  const { profile, weighIns } = app.account;
  const every = profile.weighFreq ?? 7;
  if (!every || profile.ed) return null;
  const last = sortByDate(weighIns).at(-1);
  const left = last ? every - since(last.date) : 0;
  const now = new Date().toTimeString().slice(0, 5);
  return { left, due: app.reminder.on && (left < 0 || (left === 0 && now >= app.reminder.time)) };
}

export function insight(app, glasses) {
  const p = app.account.profile;
  const week = app.done.filter((d) => since(d) < 7).length;
  if (isTrackingOnly(p)) return ['Small check-ins count', 'Your doctor can guide your next step.'];
  if (week >= (p.workoutDays || 2)) return ['You hit your workout goal!', `${week} sessions in the last 7 days. Rest is part of progress.`];
  if (app.glasses < glasses / 2) return ['A glass of water?', `You have logged ${app.glasses} of ${glasses} glasses today.`];
  return ['One session at a time', `${week} done in the last 7 days. Even a short walk counts.`];
}