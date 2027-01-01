import { useState } from 'react';
import { AnimatePresence, motion, useMotionValue, useTransform } from 'framer-motion';
import { AlertCircle, ArrowDown, ArrowUp, Beef, Bell, Info, CalendarClock, ChevronRight, ClipboardList, Check, Dumbbell, Flame, Minus, Pizza, Plus, Scale, Utensils, X, Footprints, Heart } from 'lucide-react';
import { dayNames, goalProgress, showWeight, sortByDate, targets, trend } from '../lib';
import { PlanView } from '../components/plan';
import { checkIn, streak, weekPlan } from '../plan';
import { dateKey } from '../lib';
import { Banner, CountUp, Disclaimer, Empty, Glasses, Mark, range, reducedMotion, Ring, Sheet } from '../components/ui';

// Reminders share one spot: the newest is on top and the rest peek out behind it.
const noticeIcons = { reminder: Bell, success: Check, info: Info, warn: AlertCircle, error: AlertCircle };
const ease = [0.32, 0.72, 0, 1];
const fly = { out: (side) => ({ x: side * 420, rotate: side * 10, opacity: 0, zIndex: 5 }) };

// One card in the deck. The front one follows the finger; the others wait behind it.
function DeckCard({ item, depth, more, side, onDismiss }) {
  const x = useMotionValue(0);
  const tilt = useTransform(x, [-200, 200], [-7, 7]);
  const Icon = noticeIcons[item.status];
  const front = depth === 0;
  return (
    <motion.div className={`notice ${item.status} ${front ? 'front' : 'back'}`} role={front ? 'status' : undefined} aria-hidden={!front}
      style={{ x, rotate: tilt, zIndex: 3 - depth }} variants={fly} custom={side} exit="out"
      initial={{ opacity: 0, scale: 0.9, y: 24 }} animate={{ opacity: 1, scale: 1 - depth * 0.05, y: depth * 10 }}
      transition={reducedMotion() ? { duration: 0 } : { type: 'spring', stiffness: 300, damping: 28 }}
      drag={front ? 'x' : false} dragConstraints={{ left: 0, right: 0 }} dragElastic={0.9}
      onDragEnd={(_, info) => { if (Math.abs(info.offset.x) > 90 || Math.abs(info.velocity.x) > 500) onDismiss(info.offset.x < 0 ? -1 : 1); }}>
      <span className="badge"><Icon size={20} aria-hidden /></span>
      <div>
        <strong>{item.title}</strong><p>{item.text}</p>
        {(item.log || more > 0) && <div className="actions">
          {item.log && <button type="button" className="main" tabIndex={front ? 0 : -1} onClick={() => { onDismiss(1); item.log(); }}>Log now</button>}
          {more > 0 && <span>{more} more</span>}
        </div>}
      </div>
      <button type="button" className="x" aria-label="Dismiss reminder" tabIndex={front ? 0 : -1} onClick={() => onDismiss(1)}><X size={18} aria-hidden /></button>
    </motion.div>
  );
}

function Reminders({ items }) {
  const [side, setSide] = useState(1);
  return (
    <AnimatePresence initial={false}>
      {items.length > 0 && <motion.div key="deck" className="deck-wrap" initial={{ height: 0, opacity: 0, marginTop: -20 }} animate={{ height: 'auto', opacity: 1, marginTop: 0 }} exit={{ height: 0, opacity: 0, marginTop: -20 }} transition={{ duration: reducedMotion() ? 0 : 0.3, delay: 0.1, ease }}>
        <div className="deck" style={{ paddingBottom: (Math.min(items.length, 3) - 1) * 10 }}>
          <AnimatePresence custom={side}>
            {items.slice(0, 3).map((item, depth) => <DeckCard key={item.key} item={item} depth={depth} more={depth ? 0 : items.length - 1} side={side} onDismiss={(to) => { setSide(to); item.close(); }} />)}
          </AnimatePresence>
        </div>
      </motion.div>}
    </AnimatePresence>
  );
}

export function Home({ app, goSettings, openLog }) {
  const [plan, setPlan] = useState(false);
  const [later, setLater] = useState(false);
  const [hidden, setHidden] = useState(null);
  const [skipped, setSkipped] = useState(false);
  const [ate, setAte] = useState(false);
  const [picked, setPicked] = useState(null);
  const { profile, weighIns } = app.account;
  const list = sortByDate(weighIns);
  const unit = app.units.weight;
  const kg = list.at(-1)?.kg;
  const t = kg ? targets(profile, kg) : null;
  const tr = trend(list);
  const progress = kg ? goalProgress(list[0].kg, kg, profile.goalKg) : null;
  const hasGoal = t && profile.goal !== 'maintain';
  const glasses = t ? Math.round((t.waterMl[0] + t.waterMl[1]) / 500) : 0;
  const today = new Date();
  const week = range(0, 6).map((i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay() + i));
  const alert = tr.fastLoss ? 'You are losing faster than about 1% a week. Eat enough, and see a doctor if it continues.'
    : tr.upThreeWeeks && profile.goal !== 'gain' ? 'Up 3 check-ins in a row. Small, steady habits help.'
    : tr.steady && hasGoal && !progress.reached ? 'Holding steady lately. A short daily walk can help.' : null;

  const next = checkIn(app);
  const session = t && weekPlan(profile, app.adjust).find((s) => s.day === today.getDay());
  const done = app.done.includes(dateKey());
  const weeks = streak(app.done);
  const heat = weeks >= 8 ? 'blue' : weeks >= 4 ? 'violet' : weeks >= 2 ? 'red' : weeks >= 1 ? 'orange' : 'none';
  const day = week.find((d) => dateKey(d) === picked);
  const dayWeight = day && list.find((w) => w.date === picked);
  const dayPlan = day && t && weekPlan(profile, app.adjust).find((p) => p.day === day.getDay());
  const markDone = (on) => {
    app.setDone(on ? [...app.done, dateKey()] : app.done.filter((d) => d !== dateKey()));
    app.notify(on ? 'Workout marked done. Nice work!' : 'Workout mark removed.');
  };
  const markCheat = (on) => { app.setCheatUsed(on); app.notify(on ? 'Cheat meal noted. Enjoy it.' : 'Cheat meal mark removed.'); };

  const Lead = ({ icon: Icon, tone = 'purple' }) => <span className={`badge ${tone}`}><Icon size={20} aria-hidden /></span>;

  return (
    <div className="screen home">
      <div className="row">
        <div><span className="label">{today.toLocaleDateString('en-PH', { weekday: 'long', month: 'long', day: 'numeric' })}</span><h1>Hi, {profile.name || 'there'}</h1></div>
        <div className="row">
          <button type="button" className={`streak ${heat}`} aria-label={`${weeks}-week workout streak`} onClick={() => app.notify(weeks ? `${weeks}-week streak. One workout a week keeps it going.` : 'Mark a workout done to start your streak.')}><Flame size={20} fill={weeks ? 'currentColor' : 'none'} aria-hidden />{weeks}</button>
          <button type="button" className="round avatar" aria-label="Open profile" onClick={goSettings}>{(profile.name || 'U')[0].toUpperCase()}</button>
        </div>
      </div>
      <div className="week">{week.map((d) => {
        const key = dateKey(d);
        const cheat = t && d.getDay() === app.cheatDay;
        return (
          <button type="button" key={key} aria-pressed={picked === key} aria-label={`${dayNames[d.getDay()]} ${d.getDate()}${cheat ? ', cheat day' : ''}`} className={d.getDay() === today.getDay() ? 'on' : ''} onClick={() => setPicked(picked === key ? null : key)}>
            {dayNames[d.getDay()].slice(0, 1)}<strong>{d.getDate()}</strong>
            <span className="marks">{app.done.includes(key) && <Dumbbell className="done" size={13} strokeWidth={3} aria-label="Workout done" />}{cheat && <Pizza className="cheat" size={13} strokeWidth={2.4} aria-label="Cheat day" />}{list.some((w) => w.date === key) && <Check className="weigh" size={13} strokeWidth={4} aria-label="Weight logged" />}</span>
          </button>
        );
      })}</div>
      <AnimatePresence initial={false}>
      {day && <motion.div key="day" className="day-wrap" initial={{ height: 0, opacity: 0, marginTop: -20 }} animate={{ height: 'auto', opacity: 1, marginTop: 0 }} exit={{ height: 0, opacity: 0, marginTop: -20 }} transition={{ duration: reducedMotion() ? 0 : 0.3, ease: [0.32, 0.72, 0, 1] }}>
      <div className="day-card" role="status">
        <header>
          <strong>{day.toLocaleDateString('en-PH', { weekday: 'long', month: 'short', day: 'numeric' })}</strong>
          <span><small>{picked === dateKey() ? 'Today' : picked > dateKey() ? 'Coming up' : 'Past'}</small><button type="button" className="close" aria-label="Close day details" onClick={() => setPicked(null)}><X size={18} aria-hidden /></button></span>
        </header>
        <div className="day-stats">
          <div className="purple"><Scale size={20} aria-hidden /><b>{dayWeight ? `${showWeight(dayWeight.kg, unit)} ${unit}` : 'None'}</b><small>Weigh-in</small></div>
          <div className="mint"><Dumbbell size={20} aria-hidden /><b>{app.done.includes(picked) ? 'Done' : dayPlan ? dayPlan.title : 'Rest'}</b><small>Workout</small></div>
          <div className="peach"><Pizza size={20} aria-hidden /><b>{t && day.getDay() === app.cheatDay ? 'Cheat day' : 'Regular'}</b><small>Meals</small></div>
        </div>
      </div>
      </motion.div>}
      </AnimatePresence>

      <Reminders items={[
        ...(app.preview ?? []).map((p) => {
          const close = () => app.setPreview((list) => (list ?? []).filter((x) => x.title !== p.title));
          return { key: p.title, status: p.type, title: p.title, text: p.text, log: p.log && openLog, close };
        }),
        ...(next?.due && !later ? [{ key: 'due', status: 'reminder', title: 'Time for your check-in', text: 'Ready when you are.', log: openLog, close: () => setLater(true) }] : []),
        ...(alert && hidden !== alert ? [{ key: 'alert', status: 'warn', title: 'A gentle heads up', text: alert, close: () => setHidden(alert) }] : []),
      ]} />

      {t && <>
        <h2>Today</h2>
        <div className="group">
          <div><Lead icon={Dumbbell} /><span className="grow"><strong>{session ? session.title : 'Rest day'}</strong><br /><span className="note">{session ? 'Done for today?' : 'Did you move anyway?'}</span></span>
            <Mark label="Workout done today" checked={done} onChange={markDone} /></div>
          {session && <div className="feel"><span className="note">How does it feel?</span><span><button type="button" className="text-btn" onClick={() => app.setAdjust(Math.max(-3, app.adjust - 1))}>Too hard</button><button type="button" className="text-btn" onClick={() => app.setAdjust(Math.min(3, app.adjust + 1))}>Too easy</button><button type="button" className="text-btn" onClick={() => setSkipped(true)}>Skip</button></span></div>}
          {skipped && <div><span className="note">Skipped today. That’s okay, tomorrow is a fresh start.</span></div>}
          <button type="button" onClick={() => setPlan(true)}><Lead icon={ClipboardList} tone="mint" /><span className="grow"><strong>My plan</strong><br /><span className="note">Workouts, foods and recipes</span></span><ChevronRight size={18} aria-hidden /></button>
        </div>
      </>}
      <h2>Your weight</h2>
      <div className="card purple weight">
        {!kg ? <Empty icon={Scale} title="No check-ins yet">Tap the plus button to add your first.</Empty> : (<>
          <div className="row">
            <div>
              <div className="big"><CountUp value={showWeight(kg, unit)} decimals={1} /><small>{unit}</small></div>
              {hasGoal && <span className="pill-note">{progress.reached ? 'Goal reached' : progress.almost ? 'Almost there' : `Goal ${showWeight(profile.goalKg, unit)} ${unit}`}</span>}
            </div>
            {hasGoal && <Ring ratio={progress.ratio} />}
          </div>
          <div className="wt-line">
            {tr.change !== null && <span className={!hasGoal || tr.change === 0 || tr.fastLoss ? '' : (tr.change < 0) === (profile.goal === 'lose') ? 'good' : 'away'}>{tr.change !== 0 && (tr.change > 0 ? <ArrowUp size={16} aria-hidden /> : <ArrowDown size={16} aria-hidden />)}{tr.change === 0 ? 'No change' : <><b>{showWeight(Math.abs(tr.change), unit)} {unit}</b> {tr.change > 0 ? 'up' : 'down'}</>}</span>}
            {next && next.left > 0 && <span><CalendarClock size={16} aria-hidden />Next in <b>{next.left} {next.left === 1 ? 'day' : 'days'}</b></span>}
          </div>
        </>)}
      </div>

      {t?.goalDate && <Banner tone="purple" icon={Footprints} title={`Around ${t.goalDate.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}`}>A rough date for reaching your goal at a steady pace.</Banner>}

      <Sheet open={plan} title="My plan" onClose={() => setPlan(false)}><PlanView profile={profile} adjust={app.adjust} favorites={app.favorites} onFavorites={app.setFavorites} /></Sheet>
      {!t ? <p className="banner sky">Weight tracking only. Please see a doctor for advice on food and weight.</p> : (<>
        <h2>Daily targets</h2>
        <div className="bento">
          <div className="card yellow target"><Flame size={22} aria-hidden /><span className="num">{t.calories}<small>kcal</small></span><span className="label">Calories</span></div>
          <div className="card mint target"><Beef size={22} aria-hidden /><span className="num">{t.protein}<small>g</small></span><span className="label">Protein</span></div>
        </div>
        <h2>Water</h2>
        <div className="card sky">
          <div className="row">
            <div><div className="num">{app.glasses}<small>of {glasses} glasses</small></div><span className="label">{app.glasses >= glasses ? 'Goal reached, nice work' : 'Tap a glass to fill it'}</span></div>
            <div className="row">
              <button type="button" className="round" aria-label="Remove a glass" onClick={() => app.setGlasses(Math.max(0, app.glasses - 1))}><Minus size={20} /></button>
              <button type="button" className="round" aria-label="Add a glass" onClick={() => app.setGlasses(Math.min(30, app.glasses + 1))}><Plus size={20} /></button>
            </div>
          </div>
          <Glasses count={glasses} filled={app.glasses} onPick={app.setGlasses} />
        </div>
        <h2>Food habits</h2>
        <div className="group">
          <div>
            <Lead icon={Pizza} tone="peach" /><span className="grow"><strong>{today.getDay() === app.cheatDay ? 'Cheat day today' : `Cheat day: ${dayNames[app.cheatDay]}`}</strong><br /><span className="note">{app.cheatUsed ? 'Used this week' : 'One cheat meal is okay'}</span></span>
            <Mark text="I had it" done="Used" label="Cheat meal used" checked={app.cheatUsed} onChange={markCheat} />
          </div>
          <button type="button" onClick={() => setAte(true)}><Lead icon={Utensils} tone="pink" /><span className="grow"><strong>I ate too much today</strong></span><ChevronRight size={18} aria-hidden /></button>
        </div>
      </>)}
      <Disclaimer />
      <Sheet open={ate} title="That is okay" onClose={() => setAte(false)}>
        <div className="soft-hero"><span><Heart size={28} aria-hidden /></span><p>One big day does not undo your progress.</p></div>
        <ul className="care">{[[Utensils, 'Eat as usual', 'Have your regular meals tomorrow. No skipping.'], [Footprints, 'Move as usual', 'No extra exercise to make up for it.'], [Check, 'Targets stay the same', 'There is nothing to pay back.']].map(([Icon, title, text]) => (
          <li key={title}><span className="badge purple"><Icon size={20} aria-hidden /></span><div><strong>{title}</strong><p>{text}</p></div></li>
        ))}</ul>
        <p className="note">If this happens often or feels hard to control, a doctor or dietitian can help.</p>
        <button type="button" className="btn" onClick={() => setAte(false)}>Got it</button>
      </Sheet>
    </div>
  );
}