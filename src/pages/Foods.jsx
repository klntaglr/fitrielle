import { useCallback, useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Apple, ChevronRight, Drumstick, Heart, Info, Salad, Search, Utensils, Wheat } from 'lucide-react';
import { api, isTrackingOnly } from '../lib';
import { macros, mealNutrition, nutrition } from '../nutrition';
import { Empty, Field, LoadError, More, TabPane, Tabs } from '../components/ui';
import { FavButton, MealSheet } from '../components/plan';
import { mealIdeas } from '../plan';
import { recipes } from '../recipes';

const groups = [['protein', 'Protein', 'mint', Drumstick], ['carbs', 'Carbs', 'yellow', Wheat], ['produce', 'Veg and fruit', 'sky', Salad], ['limit', 'Limit', 'pink', Apple]];

export function Foods({ app }) {
  // No calorie numbers for tracking-only or eating disorder history.
  const numbers = !isTrackingOnly(app.account.profile) && !app.account.profile.ed;
  const [items, setItems] = useState(null);
  const [failed, setFailed] = useState(false);
  const [group, setGroup] = useState('protein');
  const [query, setQuery] = useState('');
  const [tab, setTab] = useState('foods');
  const [meal, setMeal] = useState(null);
  const [onlySaved, setOnlySaved] = useState(false);
  const load = useCallback(() => { setFailed(false); api.loadFoods().then(setItems, () => setFailed(true)); }, []);
  useEffect(load, [load]);
  const q = query.trim().toLowerCase();
  const shown = items?.filter((f) => (q ? `${f.name} ${f.note}`.toLowerCase().includes(q) : f.group === group)) ?? [];
  const { profile } = app.account;
  const hearts = app.favorites;
  const toggle = (id) => app.setFavorites(hearts.includes(id) ? hearts.filter((h) => h !== id) : [...hearts, id]);
  const meals = numbers ? mealIdeas(profile) : [];
  const favFirst = (list, id) => [...list].sort((a, b) => hearts.includes(id(b)) - hearts.includes(id(a)));
  const mealList = favFirst(meals, (m) => `meal:${m}`).filter((m) => !onlySaved || hearts.includes(`meal:${m}`));
  const mealRow = (m) => (
    <motion.div layout="position" className="card meal-card" key={m}>
      <button type="button" onClick={() => setMeal(m)}>
        <span className="badge peach"><Utensils size={20} aria-hidden /></span>
        <span className="grow"><strong>{m}</strong><span className="note">{recipes[m].minutes} min, {recipes[m].cost} for 2</span>
          {mealNutrition[m] && <span className="tags">{macros(mealNutrition[m]).slice(0, 2).map((v) => <em key={v}>{v}</em>)}</span>}</span>
        <ChevronRight size={18} aria-hidden />
      </button>
      <FavButton name={m} on={hearts.includes(`meal:${m}`)} onToggle={() => toggle(`meal:${m}`)} />
    </motion.div>
  );
  const look = Object.fromEntries(groups.map(([id, , tone, Icon]) => [id, [tone, Icon]]));
  return (
    <div className="screen">
      <h1>Good food ideas</h1>
      {numbers && <Tabs label="Food section" value={tab} onChange={setTab} options={[['foods', 'Foods'], ['meals', 'My meals']]} />}
      <TabPane key={tab}>
        {tab === 'foods' ? (<>
          <Field type="search" icon={Search} label="Search foods" value={query} onChange={(e) => setQuery(e.target.value)} />
          {!q && <div className="chips" role="group" aria-label="Food group">{groups.map(([id, label, , Icon]) => (
            <button type="button" key={id} aria-pressed={group === id} onClick={() => setGroup(id)}><Icon size={16} aria-hidden />{label}</button>
          ))}</div>}
          {failed ? <LoadError onRetry={load} />
            : !items ? <div className="stack" aria-busy="true" aria-label="Loading foods"><i className="skeleton" /><i className="skeleton" /><i className="skeleton" /></div>
            : !shown.length ? <Empty icon={Search} title="No foods found">Nothing matches “{query}”. Try another word.</Empty>
            : <More key={q || group} items={favFirst(shown, (f) => `food:${f.name}`)} step={6} render={(f) => { const [tone, Icon] = look[f.group]; return (
              <motion.div layout="position" className="card item" key={f.name}><span className={`badge ${tone}`}><Icon size={20} aria-hidden /></span>
                <div className="grow"><strong>{f.name}</strong><span className="note">{q && f.group === 'limit' ? `Limit · ${f.note}` : f.note}</span>
                  {numbers && nutrition[f.name] && <span className="tags">{macros(nutrition[f.name]).map((v) => <em key={v}>{v}</em>)}</span>}</div>
                <FavButton name={f.name} on={hearts.includes(`food:${f.name}`)} onToggle={() => toggle(`food:${f.name}`)} />
              </motion.div>); }} />}
          {numbers && <p className="fine"><Info size={18} aria-hidden /><span>Values are per 100 g. Approximate and not yet verified.</span></p>}
        </>) : (<>
          <div className="chips" role="group" aria-label="Show">{[[false, 'All meals'], [true, 'Saved']].map(([v, text]) => <button type="button" key={text} aria-pressed={onlySaved === v} onClick={() => setOnlySaved(v)}>{text}</button>)}</div>
          {mealList.length ? <More key={String(onlySaved)} items={mealList} step={5} render={mealRow} />
            : <Empty icon={Heart} title="No saved meals yet">Tap the heart on a meal to keep it here.</Empty>}
        </>)}
      </TabPane>
      <MealSheet meal={meal} onClose={() => setMeal(null)} />
    </div>
  );
}