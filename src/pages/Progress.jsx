import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CalendarRange, Check, ChevronDown, ChevronRight, Dumbbell, Footprints, Moon, Target } from 'lucide-react';
import { dateKey, isTrackingOnly, short, showWeight, sortByDate, targets } from '../lib';
import { streak } from '../plan';
import { PlanView } from '../components/plan';
import { Tracker } from '../components/tracker';
import { CalendarX } from 'lucide-react';
import { Empty, LogSheet, MonthChips, Wheel, Mark, Banner, Sheet, reducedMotion, Tabs, TabPane } from '../components/ui';

const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); };
const pop = { type: 'spring', stiffness: 420, damping: 22 };

/** One capsule per check-in: above the line is up, below is down. Tap one to read it. */
function Changes({ rows, unit, goal, goingDown }) {
  const items = rows.slice(1).map((w, i) => ({ ...w, diff: showWeight(w.kg - rows[i].kg, unit) })).slice(-12);
  const [at, setAt] = useState(null);
  if (!items.length) return <p className="note">Log one more check-in to see your changes.</p>;
  const pick = items.find((w) => w.id === at) ?? items.at(-1);
  const max = Math.max(0.1, ...items.map((w) => Math.abs(w.diff)));
  const tone = (d) => (!goal || d === 0 ? 'flat' : (d < 0) === goingDown ? 'good' : 'away');
  return (<>
    <div className="changes">{items.map((w, i) => (
      <button type="button" key={w.id} className={`${tone(w.diff)} ${w.id === pick.id ? 'on' : ''}`} aria-pressed={w.id === pick.id} aria-label={`${short(w.date)}: ${w.diff > 0 ? 'up' : 'down'} ${Math.abs(w.diff)} ${unit}`} onClick={() => setAt(w.id)}>
        <motion.i className={w.diff > 0 ? 'up' : 'down'} initial={{ scaleY: 0 }} animate={{ scaleY: 1 }} transition={{ ...pop, delay: i * 0.03 }} style={{ height: `${Math.max(8, (Math.abs(w.diff) / max) * 48)}px` }} />
      </button>
    ))}</div>
    <motion.div key={pick.id} className="pick-line" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
      <span>{short(pick.date)}</span><strong>{showWeight(pick.kg, unit)} {unit}</strong><em className={tone(pick.diff)}>{pick.diff > 0 ? '+' : ''}{pick.diff}</em>
    </motion.div>
  </>);
}

/** Every month from the first check-in to today. */
const monthRange = (first) => {
  const keys = [];
  for (const d = new Date(`${first.slice(0, 7)}-01T00:00`); d <= new Date(); d.setMonth(d.getMonth() + 1)) keys.push(dateKey(d).slice(0, 7));
  return keys;
};

/** 12 weeks of activity. Tap a day to see what was logged. */
function Heatmap({ done, weighIns }) {
  const [pick, setPick] = useState(null);
  const logged = new Set(weighIns.map((w) => w.date));
  const offset = 6 - new Date().getDay();
  const cells = Array.from({ length: 84 }, (_, i) => {
    const back = 83 - i - offset;
    const key = ago(back);
    return { key, future: back < 0, level: done.includes(key) ? 2 : logged.has(key) ? 1 : 0 };
  });
  const month = (key) => new Date(`${key}T00:00`).toLocaleDateString('en-PH', { month: 'short' });
  const workouts = cells.filter((c) => c.level === 2).length;
  const weeks = streak(done);
  return (
    <div className="card activity">
      <div><h2>Activity</h2><p className="note">{workouts} workouts in 12 weeks{weeks > 0 && `, ${weeks}-week streak`}</p></div>
      <div className="heat-months">{Array.from({ length: 12 }, (_, w) => <span key={w}>{(w === 0 || month(cells[w * 7].key) !== month(cells[(w - 1) * 7].key)) && month(cells[w * 7].key)}</span>)}</div>
      <div className="heat">{cells.map((c) => (
        <motion.button type="button" key={c.key} disabled={c.future} className={`l${c.level} ${pick?.key === c.key ? 'on' : ''}`} aria-label={short(c.key)} aria-pressed={pick?.key === c.key}
          whileTap={{ scale: 0.6 }} animate={{ scale: pick?.key === c.key ? 1.3 : 1 }} transition={pop} onClick={() => setPick(pick?.key === c.key ? null : c)} />
      ))}</div>
      <AnimatePresence mode="wait">
        {pick && <motion.div key={pick.key} className="pick-line" role="status" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
          {pick.level === 2 ? <span className="status workout"><Dumbbell size={18} aria-hidden /></span> : pick.level === 1 ? <span className="status weigh"><Check size={18} strokeWidth={3} aria-hidden /></span> : <span className="status"><Moon size={18} aria-hidden /></span>}
          <span className="grow"><strong>{pick.level === 2 ? 'Workout done' : pick.level === 1 ? 'Weight logged' : 'Rest day'}</strong><br />{short(pick.key)}</span>
          {pick.level === 2 && logged.has(pick.key) && <span className="status weigh" role="img" aria-label="Weight also logged"><Check size={18} strokeWidth={3} /></span>}
        </motion.div>}
      </AnimatePresence>
    </div>
  );
}

const signed = (n) => `${n > 0 ? '+' : ''}${n}`;

/** One month at a time. Each row shows the change from the check-in before it. */
function History({ weighIns, unit, tone, month, setMonth, limit, setLimit, onEdit }) {
  if (!weighIns.length) return <Empty icon={CalendarX} title="No check-ins yet">Your first one starts the story.</Empty>;
  const sorted = sortByDate(weighIns);
  const diff = (a, b) => Math.round((showWeight(b.kg, unit) - showWeight(a.kg, unit)) * 10) / 10;
  const rows = sorted.map((w, i) => ({ ...w, diff: i ? diff(sorted[i - 1], w) : null })).reverse();
  const keys = [...new Set(rows.map((w) => w.date.slice(0, 7)))];
  const key = keys.includes(month) ? month : keys[0];
  const list = rows.filter((w) => w.date.startsWith(key));
  const before = rows[rows.indexOf(list.at(-1)) + 1];
  const change = diff(before ?? list.at(-1), list[0]);
  // Oldest to newest, drawn in a 100 x 40 box.
  const values = [...list].reverse().map((w) => w.kg);
  const low = Math.min(...values), span = Math.max(...values) - low || 1;
  const points = values.map((v, i) => `${(i / Math.max(1, values.length - 1)) * 100},${36 - ((v - low) / span) * 32}`).join(' ');
  return (<>
    <MonthChips keys={keys} value={key} onChange={(k) => { setMonth(k); setLimit(10); }} />
    <TabPane key={key}>
      <div className="card purple summary">
        <span className="label">{new Date(`${key}-01T00:00`).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}</span>
        <div className="split"><span className="big">{showWeight(list[0].kg, unit)}<small>{unit}</small></span>
          <span className="pill-note">{change === 0 ? 'No change' : `${signed(change)} ${unit}`}</span></div>
        {values.length > 1 && <svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><polyline points={points} /></svg>}
        <span className="note">{list.length} check-{list.length === 1 ? 'in' : 'ins'}</span>
      </div>
      <div className="card entries">
        {list.slice(0, limit).map((w) => {
          const d = new Date(`${w.date}T00:00`);
          return (
            <button type="button" className="entry" key={w.id} onClick={() => onEdit(w)}>
              <span className="date-tile"><strong>{d.getDate()}</strong><small>{d.toLocaleDateString('en-PH', { weekday: 'short' })}</small></span>
              <span className="grow"><strong>{showWeight(w.kg, unit)}</strong> <small>{unit}</small></span>
              {w.diff === null ? <em>Start</em> : <em className={tone(w.diff)}>{w.diff === 0 ? 'Same' : signed(w.diff)}</em>}
              <ChevronRight size={16} aria-hidden />
            </button>
          );
        })}
        {list.length > limit && <button type="button" className="text-btn" onClick={() => setLimit(limit + 20)}>See more</button>}
      </div>
    </TabPane>
  </>);
}

/** The same workout list as My plan, plus today's mark. */
function Workouts({ app }) {
  const { profile } = app.account;
  const mark = (on) => {
    app.setDone(on ? [...app.done, dateKey()] : app.done.filter((d) => d !== dateKey()));
    app.notify(on ? 'Workout marked done. Nice work!' : 'Workout mark removed.');
  };
  if (isTrackingOnly(profile)) return <Empty icon={Dumbbell} title="No workout plan">Your doctor can suggest the right activity for you.</Empty>;
  return (<>
    <div className="split"><h2>Your week</h2><Mark label="Workout done today" checked={app.done.includes(dateKey())} onChange={mark} /></div>
    <PlanView profile={profile} only="move" adjust={app.adjust} favorites={app.favorites} onFavorites={app.setFavorites} />
  </>);
}

export function Progress({ app }) {
  const [days, setDays] = useState(92);
  const [span, setSpan] = useState(null); // custom [from, to] months
  const [draft, setDraft] = useState(null);
  const [edit, setEdit] = useState(null);
  const [tab, setTab] = useState('overview');
  const [month, setMonth] = useState(undefined);
  const [limit, setLimit] = useState(10);
  const { profile, weighIns } = app.account;
  const unit = app.units.weight;
  const from = new Date();
  from.setDate(from.getDate() - (Number(days) || 0));
  const latest = sortByDate(weighIns).at(-1)?.kg;
  const t = latest ? targets(profile, latest) : null;
  const steps = !isTrackingOnly(profile) && Number(profile.steps);
  const months = monthRange(sortByDate(weighIns)[0]?.date ?? dateKey());
  const shown = sortByDate(weighIns).filter((w) => days === 'custom' ? w.date.slice(0, 7) >= span[0] && w.date.slice(0, 7) <= span[1] : !days || w.date >= dateKey(from));
  const ranges = [[30, '1 month'], [92, '3 months'], [183, '6 months'], [365, '1 year'], [0, 'All time']];
  const monthText = (k) => new Date(`${k}-01T00:00`).toLocaleDateString('en-PH', { month: 'short', year: 'numeric' });
  const rangeText = days === 'custom' ? `${monthText(span[0])} to ${monthText(span[1])}` : ranges.find(([v]) => v === days)[1];
  const openRange = () => setDraft(span ?? [months[0], months.at(-1)]);
  const data = shown.map((w) => ({ date: w.date, value: showWeight(w.kg, unit), unit }));
  const goal = !isTrackingOnly(profile) && profile.goal !== 'maintain' ? showWeight(profile.goalKg, unit) : null;
  const change = shown.length > 1 ? showWeight(shown.at(-1).kg - shown[0].kg, unit) : null;
  return (
    <div className="screen progress-page">
      <h1>Your progress</h1>
      <Tabs label="Section" value={tab} onChange={setTab} options={[['overview', 'Overview'], ['history', 'History'], ['workouts', 'Workouts'], ['body', 'Body']]} />
      <TabPane key={tab}>
      {tab === 'overview' && <>
      <div className="range-row"><h2>Your change</h2>
        <button type="button" className="mark" aria-haspopup="dialog" onClick={openRange}><CalendarRange size={16} aria-hidden />{rangeText}<ChevronDown size={16} aria-hidden /></button></div>
      {!shown.length ? <Empty icon={CalendarX} title="No check-ins here yet">Your first one starts the story.</Empty> : (<>
        <div className="card journey">
          {change !== null && <div><span className="num">{change > 0 ? '+' : ''}{change}<small>{unit}</small></span>
            <p className="note">{goal && data.at(-1).value !== goal ? `${Math.round(Math.abs(data.at(-1).value - goal) * 10) / 10} ${unit} to your goal` : 'Change in this period'}</p></div>}
          <Changes key={`${days}${span}`} rows={shown} unit={unit} goal={goal} goingDown={profile.goal === 'lose'} />
        </div>
      </>)}
      {t?.goalDate && <Banner tone="purple" icon={Footprints} title={`Around ${t.goalDate.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}`}>A rough date for reaching your goal at a steady pace.</Banner>}
      {steps > 0 && <div className="card">
        <div className="panel-head"><span className="badge purple"><Footprints size={20} aria-hidden /></span><div><h2>Step goal</h2><p className="note">Shown on your walk and cardio days.</p></div></div>
        <div className="split stat"><span className="num">{steps.toLocaleString('en-US')}</span><span className="label">steps a day</span></div>
      </div>}
      <Heatmap done={app.done} weighIns={weighIns} />
      </>}
      {tab === 'history' && <History weighIns={weighIns} unit={unit} tone={(d) => (!goal || d === 0 ? 'flat' : (d < 0) === (profile.goal === 'lose') ? 'good' : 'away')} month={month} setMonth={setMonth} limit={limit} setLimit={setLimit} onEdit={setEdit} />}
      {tab === 'workouts' && <Workouts app={app} />}
      {tab === 'body' && <Tracker app={app} />}
      </TabPane>
      <Sheet open={!!draft} title="Show which period?" onClose={() => setDraft(null)}>
        <div className="chips wrap">{ranges.map(([v, text]) => <button type="button" key={v} aria-pressed={days === v} onClick={() => { setDays(v); setDraft(null); }}>{text}</button>)}</div>
        <h3>Or pick months</h3>
        {draft && <div className="wheels">{['From', 'To'].map((label, i) => <Wheel key={label} label={label} items={months.map((k) => [k, monthText(k)])} value={draft[i]} onChange={(k) => setDraft((d) => d && d.map((x, j) => (j === i ? k : x)))} />)}</div>}
        <div className="sheet-foot"><button type="button" className="btn" onClick={() => { setSpan([...draft].sort()); setDays('custom'); setDraft(null); app.notify('Date range applied.'); }}>Show these months</button></div>
      </Sheet>
      <LogSheet app={app} entry={edit} open={!!edit} onClose={() => setEdit(null)} />
    </div>
  );
}