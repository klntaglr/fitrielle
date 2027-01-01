import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Activity, Bell, BellOff, CalendarDays, CalendarRange, Check, Drumstick, Star, Timer, ChevronRight, ShoppingBasket, Lightbulb, Dumbbell, Clock, Wallet, Users, Plus, Footprints, Sprout, Info, Feather, Flame, Heart, Leaf, Salad, Search, SearchX, Sparkles, Sun, Utensils, Wheat, Zap } from 'lucide-react';
import { activities, extraWorkouts, allergens, mealIdeas, suggestedFoods, weekPlan } from '../plan';
import { macros, mealNutrition, nutrition } from '../nutrition';
import { recipes, tips } from '../recipes';
import { dayNames, isTrackingOnly } from '../lib';
import { Banner, AddSheet, Empty, Field, More, Segmented, Select, Sheet, Tiles, Tabs, TabPane } from './ui';

function Chips({ options, value = [], onChange }) {
  return (
    <div className="picks">
      {options.map((o) => {
        const on = value.includes(o);
        return (
          <button type="button" key={o} aria-pressed={on} onClick={() => onChange(on ? value.filter((v) => v !== o) : [...value, o])}>
            {o}{on && <i><Check size={11} strokeWidth={4} aria-hidden /></i>}
          </button>
        );
      })}
    </div>
  );
}

const duration = (m) => [m >= 60 && `${Math.floor(m / 60)} hr`, m % 60 && `${m % 60} min`].filter(Boolean).join(' ');

/** Single-choice chips. options: [value, text] */
function One({ label, options, value, onChange }) {
  return (<>
    <h3>{label}</h3>
    <div className="picks" role="group" aria-label={label}>{options.map(([v, text]) => (
      <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>{text}{v === value && <i><Check size={11} strokeWidth={4} aria-hidden /></i>}</button>
    ))}</div>
  </>);
}

function Dislikes({ value = '', onChange }) {
  const [text, setText] = useState('');
  const list = value.split(',').filter(Boolean);
  const toggle = (item) => onChange((list.includes(item) ? list.filter((x) => x !== item) : [...list, item]).join(','));
  const add = () => {
    const item = text.replace(/,/g, ' ').trim();
    if (item && !list.includes(item)) toggle(item);
    setText('');
  };
  const options = [...new Set(['Pork', 'Fish', 'Okra', 'Bitter melon', 'Eggplant', 'Tofu', ...list])];
  return (
    <section className="panel">
      <h3>Foods you would rather skip</h3>
      <p className="note">Tap to pick, or add your own.</p>
      <div className="picks">{options.map((o) => <button type="button" key={o} aria-pressed={list.includes(o)} onClick={() => toggle(o)}>{o}{list.includes(o) && <i><Check size={11} strokeWidth={4} aria-hidden /></i>}</button>)}</div>
      <div className="add-line">
        <Field label="Another food" maxLength={30} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && add()} />
        <button type="button" className="round" aria-label="Add food" disabled={!text.trim()} onClick={add}><Plus size={20} aria-hidden /></button>
      </div>
    </section>
  );
}

export function WorkoutFields({ d, set }) {
  const [q, setQ] = useState('');
  const [tab, setTab] = useState('Walk and run');
  const shown = q ? Object.values(activities).flat().filter((a) => a.toLowerCase().includes(q.toLowerCase())) : activities[tab];
  return (<>
    <Field type="search" icon={Search} label="Search activities" value={q} onChange={(e) => setQ(e.target.value)} />
    {!q && <div className="tabs">{Object.keys(activities).map((g) => (
      <button type="button" key={g} aria-pressed={tab === g} onClick={() => setTab(g)}>{g}{tab === g && <motion.i layoutId="tab-line" />}</button>
    ))}</div>}
    <motion.div key={q ? 'search' : tab} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }}>
      {shown.length ? <Chips options={shown} value={d.activities} onChange={(v) => set({ activities: v })} />
        : <Empty icon={SearchX} title="No match yet">Add it with the button below.</Empty>}
    </motion.div>
    <One label="Time per session" value={d.minutes ?? 30} onChange={(minutes) => set({ minutes })} options={[10, 15, 20, 30, 45, 60, 75, 90, 120, 150, 180].map((m) => [m, duration(m)])} />
    <Select label="Your level" value={d.level ?? 'new'} onChange={(level) => set({ level })} options={[['new', 'Just starting', 'New or coming back', Sprout], ['some', 'Some practice', 'A few months in', Footprints], ['regular', 'Regular', 'Training most weeks', Flame]]} />
    <AddSheet title="Add activity or step goal" summary={[d.other, d.steps && `${d.steps} steps`].filter(Boolean).join(', ')}>
      <section className="panel"><h3>Another activity</h3><Field label="Activity name" maxLength={30} value={d.other ?? ''} onChange={(e) => set({ other: e.target.value })} /></section>
      <section className="panel">
      <One label="Daily steps goal" value={d.steps ?? ''} onChange={(steps) => set({ steps })} options={[['', 'No goal'], ...['3000', '5000', '7500', '10000', '12000'].map((n) => [n, Number(n).toLocaleString('en-US')])]} />
      </section>
    </AddSheet>
  </>);
}

const focus = {
  healthy: [Heart, 'pink', 'Feel healthy', 'Move well'], slim: [Feather, 'sky', 'Light and slim', 'Easy cardio'], lean: [Leaf, 'mint', 'Lean', 'Light, defined'],
  toned: [Sparkles, 'yellow', 'Toned', 'Firm up'], athletic: [Zap, 'peach', 'Athletic', 'Power and stamina'], muscular: [Dumbbell, 'sky', 'Build muscle', 'Lift and grow'], curvy: [Flame, 'pink', 'Strong curves', 'Shape and strength'],
};
const byGoal = { lose: ['healthy', 'slim', 'lean', 'toned'], gain: ['toned', 'athletic', 'muscular', 'curvy'], maintain: ['healthy', 'toned', 'athletic', 'lean'] };

export function StyleFields({ d, set }) {
  if (isTrackingOnly(d)) return <Banner title="No body goal needed">Let’s focus on feeling well. Your doctor can guide you.</Banner>;
  return <Tiles value={d.style} onChange={(style) => set({ style })} options={(byGoal[d.goal] ?? byGoal.maintain).map((id) => [id, ...focus[id]])} />;
}

export function CheckInFields({ d, set }) {
  return (<>
    {d.ed ? <Banner title="No weigh-in reminders">We’ll keep things gentle for you.</Banner> : <>
      <h3>How often will you weigh in?</h3>
      <Tiles value={d.weighFreq ?? 7} onChange={(weighFreq) => set({ weighFreq })} options={[[7, CalendarDays, 'purple', 'Weekly', 'Recommended'], [1, Sun, 'yellow', 'Daily'], [14, CalendarRange, 'mint', 'Every 2 weeks'], [30, Bell, 'sky', 'Monthly'], [0, BellOff, 'peach', 'No reminders']]} />
    </>}
    <h3>Anything you can’t eat?</h3>
    <Chips options={Object.keys(allergens)} value={d.avoid} onChange={(avoid) => set({ avoid })} />
    <AddSheet title="Add food preferences" summary={d.dislikes?.replaceAll(',', ', ')}>
      <section className="panel"><h3>Food budget</h3><Segmented label="Food budget" value={d.budget ?? 'any'} onChange={(budget) => set({ budget })} options={[['tipid', 'Budget'], ['any', 'Flexible']]} /></section>
      <Dislikes value={d.dislikes} onChange={(dislikes) => set({ dislikes })} />
    </AddSheet>
  </>);
}

const foodLook = { protein: [Drumstick, 'mint'], carbs: [Wheat, 'yellow'], produce: [Salad, 'sky'] };
const Item = ({ icon: Icon, tone, title, children }) => (
  <div className="card item"><span className={`badge ${tone}`}><Icon size={20} aria-hidden /></span><div className="grow"><strong>{title}</strong>{children}</div></div>
);

/** The single strongest match, shown above the full list. */
const Pick = ({ icon: Icon, label = 'Top pick', title, why, tags, onClick }) => {
  const Box = onClick ? 'button' : 'div';
  return (
    <Box {...(onClick && { type: 'button', onClick })} className="pick">
      <span className="badge purple"><Icon size={20} aria-hidden /></span>
      <span className="grow">
        <span className="pick-label"><Star size={12} fill="currentColor" aria-hidden />{label}</span>
        <strong>{title}</strong>
        <span className="note">{why}</span>
        {tags && <span className="tags">{tags.map((t) => <em key={t}>{t}</em>)}</span>}
      </span>
      {onClick && <ChevronRight size={18} aria-hidden />}
    </Box>
  );
};

// Gaining favors energy and protein. Otherwise, the most protein for each calorie.
const best = (items, values, gain) => {
  const score = ([kcal, protein]) => (gain ? kcal + protein * 10 : protein / kcal);
  return [...items].sort((a, b) => score(values(b)) - score(values(a)));
};

export function FavButton({ on, name, onToggle }) {
  return (
    <motion.button type="button" className="heart" aria-label={`Favorite ${name}`} aria-pressed={on} whileTap={{ scale: 0.8 }} onClick={onToggle}>
      <AnimatePresence initial={false}>{on && <motion.i key="burst" aria-hidden initial={{ scale: 0.4, opacity: 0.9 }} animate={{ scale: 1.7, opacity: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.5 }} />}</AnimatePresence>
      <motion.span key={String(on)} initial={{ scale: 0.5 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 500, damping: 14 }}><Heart size={20} fill={on ? 'currentColor' : 'none'} aria-hidden /></motion.span>
    </motion.button>
  );
}

/** Recipe details, used by My plan and My meals. */
export function MealSheet({ meal, onClose }) {
  const recipe = recipes[meal];
  const [done, setDone] = useState([]);
  const [got, setGot] = useState([]);
  useEffect(() => { setDone([]); setGot([]); }, [meal]);
  return (
    <Sheet open={!!meal} title={meal ?? ''} onClose={onClose}>
      {recipe && <>
        <div className="facts">{[[Wallet, 'Estimated cost', recipe.cost], [Clock, 'Cook time', `${recipe.minutes} min`], [Users, 'Servings', '2']].map(([Icon, label, value]) => (
          <div key={label}><span className="badge purple"><Icon size={20} aria-hidden /></span><span className="grow">{label}</span><strong>{value}</strong></div>
        ))}</div>
        <section className="cook">
          <header><h3>Nutrition</h3><small>per serving, approximate</small></header>
          <div className="macros">{['Calories', 'Protein', 'Carbs', 'Fat'].map((label, i) => (
            <div key={label} className={['yellow', 'mint', 'sky', 'pink'][i]}><small>{label}</small><strong>{mealNutrition[meal][i]}<span>{i ? 'g' : 'kcal'}</span></strong></div>
          ))}</div>
        </section>
        <section className="cook">
          <header><h3>Ingredients</h3><small role="status">{got.length} of {recipe.items.length} ready</small></header>
          <ul className="ingredients">{recipe.items.map((x) => {
            const [, amount, name] = x.match(/^(\d+(?: g| cups?| tbsp| ears| can| bundle)?) (.+)$/) ?? [null, '', x];
            const on = got.includes(x);
            return (
              <li key={x}>
                <button type="button" aria-pressed={on} onClick={() => setGot(on ? got.filter((v) => v !== x) : [...got, x])}>
                  <i className="dot">{on && <Check size={14} strokeWidth={3.5} aria-hidden />}</i>
                  <span className="grow">{name}</span>{amount && <b>{amount}</b>}
                </button>
              </li>
            );
          })}</ul>
          <p className="tip"><ShoppingBasket size={20} aria-hidden /><span><strong>Shopping tip</strong>{tips[meal]?.[0]}</span></p>
        </section>
        <section className="cook">
          <header><h3>How to cook</h3><small role="status">{done.length} of {recipe.steps.length} done</small></header>
          <div className="progress" aria-hidden><i style={{ width: `${(done.length / recipe.steps.length) * 100}%` }} /></div>
          <p className="note">Tap a step when you finish it.</p>
          <ol className="method">{recipe.steps.map((x, i) => {
            const on = done.includes(i);
            const time = x.match(/\d+(?: to \d+)? minutes/)?.[0];
            return (
              <li key={x}>
                <button type="button" aria-pressed={on} onClick={() => setDone(on ? done.filter((n) => n !== i) : [...done, i])}>
                  <span className="num-dot">{on ? <Check size={18} strokeWidth={3} aria-hidden /> : i + 1}</span>
                  <span className="grow"><span className="step-text">{x}</span>{time && <span className="time"><Timer size={14} aria-hidden />{time}</span>}</span>
                </button>
              </li>
            );
          })}</ol>
          <p className="tip"><Lightbulb size={20} aria-hidden /><span><strong>Cooking tip</strong>{tips[meal]?.[1]}</span></p>
          <p className="tip"><Clock size={20} aria-hidden /><span><strong>Leftovers</strong>Refrigerate within 2 hours and reheat until steaming hot.</span></p>
        </section>
        <Banner tone="sky" icon={Info} title="Good to know">Costs are estimates from December 2026 prices. Check labels for allergens.</Banner>
      </>}
    </Sheet>
  );
}

export function PlanView({ profile, adjust, only, favorites = [], onFavorites }) {
  const [picked, setTab] = useState('move');
  const [meal, setMeal] = useState(null);
  const [part, setPart] = useState('foods');
  const openMeal = setMeal;
  const gain = profile.goal === 'gain';
  const [topFood, ...foodList] = best(suggestedFoods(profile), (f) => nutrition[f.name] ?? [1, 0], gain);
  const [topMeal, ...mealList] = best(mealIdeas(profile), (m) => mealNutrition[m], gain);
  const today = new Date().getDay();
  const [nextUp, ...later] = [...weekPlan(profile, adjust)].sort((a, b) => ((a.day - today + 7) % 7) - ((b.day - today + 7) % 7));
  const tab = only ?? picked;
  // Hearts appear only where favorites can be saved. Favorites move to the top of their own list.
  const heart = (id, name) => onFavorites && <FavButton name={name} on={favorites.includes(id)} onToggle={() => onFavorites(favorites.includes(id) ? favorites.filter((f) => f !== id) : [...favorites, id])} />;
  const favFirst = (list, id) => [...list].sort((a, b) => favorites.includes(id(b)) - favorites.includes(id(a)));
  return (<>
    {!only && <Tabs label="Plan" value={tab} onChange={setTab} options={[['move', 'Workout'], ['food', 'Food']]} />}
    <TabPane key={tab} className="plan">
      {tab === 'move' ? (<>
        {nextUp && <div className="pick-wrap"><Pick icon={nextUp.detail.includes(': ') ? Dumbbell : Activity} label="Up next" title={nextUp.title} why={`${nextUp.day === today ? 'today' : dayNames[nextUp.day]}. ${nextUp.detail.split(': ')[0]}.`} tags={nextUp.detail.split(': ')[1]?.split(', ')} />{heart(`move:${nextUp.title}`, nextUp.title)}</div>}
        {later.map((s) => {
          const [head, moves] = s.detail.split(': ');
          return (
            <div className="fav-row" key={s.day}><Item icon={moves ? Dumbbell : Activity} tone={moves ? 'purple' : 'mint'} title={s.title}>
              <span className="note">{dayNames[s.day]}, {head}</span>
              {moves && <span className="tags">{moves.split(', ').map((m) => <em key={m}>{m}</em>)}</span>}
            </Item>{heart(`move:${s.title}`, s.title)}</div>
          );
        })}
        <h3>More to try</h3>
        <More items={favFirst(extraWorkouts, ([n]) => `move:${n}`)} render={([name, note]) => <motion.div layout="position" className="fav-row" key={name}><Item icon={Activity} tone="sky" title={name}><span className="note">{note}</span></Item>{heart(`move:${name}`, name)}</motion.div>} />
      </>) : (<>
        <Tiles plain value={part} onChange={setPart} options={[['foods', Salad, 'mint', 'Foods', `${suggestedFoods(profile).length} picks, per 100 g`], ['meals', Utensils, 'peach', 'Meal ideas', `${mealIdeas(profile).length} picks, per serving`]]} />
        {part === 'foods' && topFood && <div className="pick-wrap"><Pick icon={foodLook[topFood.group][0]} title={topFood.name} why={gain ? 'Most energy and protein for your gain goal.' : 'Most protein for its calories.'} tags={nutrition[topFood.name] && macros(nutrition[topFood.name])} />{heart(`food:${topFood.name}`, topFood.name)}</div>}
        {part === 'meals' && topMeal && <div className="pick-wrap"><Pick icon={Utensils} title={topMeal} why={`${gain ? 'Filling and energy rich' : 'High protein for its calories'}. ${recipes[topMeal].cost} for 2.`} tags={macros(mealNutrition[topMeal])} onClick={() => openMeal(topMeal)} />{heart(`meal:${topMeal}`, topMeal)}</div>}
        {part === 'foods' ? (
        <More key="foods" items={favFirst(foodList, (f) => `food:${f.name}`)} render={(f) => (
          <motion.div layout="position" className="fav-row" key={f.name}><Item icon={foodLook[f.group][0]} tone={foodLook[f.group][1]} title={f.name}>
            <span className="note">{f.why}</span>
            {nutrition[f.name] && <span className="tags">{macros(nutrition[f.name]).map((v) => <em key={v}>{v}</em>)}</span>}
          </Item>{heart(`food:${f.name}`, f.name)}</motion.div>
        )} />
        ) : (
        <More key="meals" items={favFirst(mealList, (m) => `meal:${m}`)} render={(m) => (
          <motion.div layout="position" className="fav-row" key={m}><button type="button" className="meal" onClick={() => openMeal(m)}>
            <Item icon={Utensils} tone="peach" title={m}><span className="note">{recipes[m].cost} for 2, about {recipes[m].minutes} min</span><span className="tags">{macros(mealNutrition[m]).map((v) => <em key={v}>{v}</em>)}</span></Item>
          </button>{heart(`meal:${m}`, m)}</motion.div>
        )} />
        )}
      </>)}
    </TabPane>
    <MealSheet meal={meal} onClose={() => setMeal(null)} />
    <Banner tone="peach" icon={Info} title="Please keep in mind">Estimates only, not medical advice. Nutrition values are not yet verified. Stop if you feel pain or dizziness, and check labels for allergens.</Banner>
  </>);
}