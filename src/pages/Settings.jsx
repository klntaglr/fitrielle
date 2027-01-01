import { useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell, ChevronLeft, ChevronRight, Database, Eye, Moon, Pizza, RotateCcw, Ruler, Scale, Sun, TriangleAlert, Clock, LogOut, Trash2 } from 'lucide-react';
import { dayNames, goalProblem, isTrackingOnly, showHeight, simulate, sortByDate } from '../lib';
import { AgeField, Expand, Fold, Field, Disclaimer, GoalFields, HeightField, Mark, Segmented, Sheet, Wheel } from '../components/ui';

import { CheckInFields, StyleFields, WorkoutFields } from '../components/plan';

import { Backup } from '../components/tracker';

// Prototype only: each row shows on Home the banner a real trigger would send. No data changes.
const scenarios = {
  'Weigh-in': [
    ['Due today', 'reminder', 'Weigh-in day', 'Ready when you are.'],
    ['Forgot to log', 'reminder', 'Welcome back', 'Your weigh-in is waiting. No rush.'],
    ['Away for weeks', 'reminder', 'Good to see you', 'Start again with one check-in.'],
    ['Logged', 'success', 'All good', 'Saved. Nice job showing up!'],
    ['Save failed', 'error', 'Not saved yet', 'We couldn’t save that yet. Please try again.'],
  ],
  'Goal and progress': [
    ['Halfway there', 'success', 'Halfway there', 'Your steady habits are adding up.'],
    ['Almost at goal', 'success', 'Almost there', 'You are close to your goal.'],
    ['Goal reached', 'success', 'Goal reached', 'Well done! You can now choose to stay steady.'],
    ['Went past the goal', 'info', 'You passed your goal', 'Consider switching to stay steady.'],
    ['Near healthy minimum', 'warn', 'Please take care', 'You are near the lowest healthy weight. Talk with a doctor.'],
    ['Losing too fast', 'warn', 'Slow down a little', 'Eat enough, and see a doctor if this continues.'],
    ['Moving away from goal', 'info', 'Changes are normal', 'Small, steady habits help.'],
    ['Holding steady', 'info', 'Holding steady', 'A short daily walk can help.'],
  ],
  'Workout': [
    ['Workout today', 'reminder', 'Workout day', 'Even a short session counts.'],
    ['Missed a workout', 'reminder', 'Fresh start', 'Pick up with your next session.'],
    ['Weekly goal hit', 'success', 'Weekly goal hit', 'Rest is part of progress.'],
    ['Streak at risk', 'reminder', 'Keep your streak', 'One comfortable workout this week keeps it going.'],
    ['New milestone', 'success', 'New milestone', 'You reached 5 workouts.'],
  ],
  'Food and water': [
    ['Drink water', 'reminder', 'Water break', 'A glass now is a good idea.'],
    ['Water goal done', 'success', 'Water goal reached', 'Nice work today.'],
    ['Cheat day', 'info', 'Cheat day today', 'Enjoy your meal.'],
    ['Ate too much', 'info', 'That is okay', 'Eat your usual meals tomorrow. No need to make up for it.'],
  ],
};

const pad = (n) => String(n).padStart(2, '0');
const timeText = (value) => { const [h, m] = value.split(':').map(Number); return `${h % 12 || 12}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`; };
const asks = {
  logout: ['Log out?', 'Your data stays on this device. You can log back in anytime.', 'Log out'],
  data: ['Reset data?', 'This clears weigh-ins, workouts, waist, photos and favorites. Your profile stays. This cannot be undone.', 'Reset data'],
  app: ['Reset app?', 'This clears your profile and all data, and starts over. This cannot be undone.', 'Reset app'],
};

function EditProfile({ app, onClose }) {
  const { profile, weighIns } = app.account;
  const [d, setD] = useState(() => ({ ...profile, kg: sortByDate(weighIns).at(-1)?.kg ?? profile.goalKg }));
  const [open, setOpen] = useState(null);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));
  const fold = (id) => ({ open: open === id, onToggle: () => setOpen(open === id ? null : id) });
  const save = async () => {
    if (goalProblem(d, app.units.weight)) return app.notify(goalProblem(d, app.units.weight), undefined, 'warn');
    const { kg, ...next } = d;
    const goal = isTrackingOnly(next) ? 'maintain' : next.goal;
    if (await app.saveProfile({ ...next, goal, goalKg: goal === 'maintain' ? kg : next.goalKg })) onClose();
  };
  return (
    <motion.div className="page" role="dialog" aria-label="Profile and goal" initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}>
      <div className="topbar"><button type="button" className="round" aria-label="Back" onClick={onClose}><ChevronLeft aria-hidden /></button><h2 className="grow">Profile and goal</h2></div>
      <div className="screen">
        <Field label="Your name" maxLength={20} value={d.name} onChange={(e) => set({ name: e.target.value })} />
        <Segmented label="Sex" value={d.sex} onChange={(sex) => set({ sex })} options={[['female', 'Female'], ['male', 'Male']]} />
        <div className="group">
          <Fold label="Age" value={`${d.age} years`} {...fold('age')}><AgeField value={d.age} onChange={(age) => set({ age })} /></Fold>
          <Fold label="Height" value={showHeight(d.heightCm, app.units.height)} {...fold('height')}><HeightField cm={d.heightCm} units={app.units} setUnits={app.setUnits} onChange={(heightCm) => set({ heightCm })} /></Fold>
        </div>
        <span className="label">Workout days per week</span>
        <Segmented label="Workout days" value={d.workoutDays} onChange={(workoutDays) => set({ workoutDays })} options={[0, 1, 2, 3, 4, 5].map((n) => [n, n === 5 ? '5+' : n])} />
        <span className="label">{d.sex === 'male' ? 'Any medical condition?' : 'Pregnant, breastfeeding or medical condition?'}</span>
        <Segmented label="Health condition" value={d.hasCondition} onChange={(hasCondition) => set({ hasCondition })} options={[[false, 'No'], [true, 'Yes']]} />
        <Expand show={d.workoutDays > 0}><WorkoutFields d={d} set={set} /></Expand>
        <span className="label">Body style</span>
        <StyleFields d={d} set={set} />
        <CheckInFields d={d} set={set} />
        <span className="label">Goal</span>
        <GoalFields d={d} set={set} units={app.units} setUnits={app.setUnits} />
      </div>
      <div className="footer"><button type="button" className="btn" disabled={app.busy} onClick={save}>{app.busy ? <span className="spinner" /> : 'Save changes'}</button></div>
    </motion.div>
  );
}

export function Settings({ app, goHome }) {
  const [editing, setEditing] = useState(false);
  const [ask, setAsk] = useState(null); // 'logout' | 'data' | 'app'
  const [time, setTime] = useState(null); // { h, m, p } while the sheet is open
  const openTime = () => { const [h, m] = app.reminder.time.split(':').map(Number); setTime({ h: h % 12 || 12, m, p: h < 12 ? 'AM' : 'PM' }); };
  const saveTime = () => {
    const h = (time.h % 12) + (time.p === 'PM' ? 12 : 0);
    app.setReminder({ ...app.reminder, time: `${pad(h)}:${pad(time.m)}` });
    setTime(null);
  };
  const [fail, setFail] = useState(simulate.saveError);
  const [preview, setPreview] = useState(false);
  const push = (rows, group) => app.setPreview((list) => {
    const added = rows.map(([, type, title, text]) => ({ type, title, text, log: group === 'Weigh-in' && type === 'reminder' }));
    return [...added, ...(list ?? []).filter((old) => !added.some((a) => a.title === old.title))];
  });
  const host = document.querySelector('.phone');
  const { profile } = app.account;
  const Lead = ({ icon: Icon }) => <span className="badge purple"><Icon size={20} aria-hidden /></span>;
  return (
    <div className="screen settings">
      <h1>Settings</h1>
      <button type="button" className="card profile" onClick={() => setEditing(true)}>
        <span className="round avatar">{(profile.name || 'U')[0].toUpperCase()}</span>
        <span className="grow"><strong>{profile.name || 'Your profile'}</strong><span className="note">Edit profile and goal</span></span>
        <ChevronRight size={20} aria-hidden />
      </button>

      <h2>Appearance</h2>
      <div className="themes" role="group" aria-label="Color">{[['purple', 'Purple'], ['pink', 'Pastel pink'], ['matcha', 'Strawberry matcha']].map(([id, text]) => (
        <button type="button" key={id} aria-pressed={app.theme === id} onClick={() => app.setTheme(id)}>
          <i className={`swatch ${id}`} aria-hidden><b /><b /></i><span>{text}</span>
        </button>
      ))}</div>
      <div className="group">
        <div><Lead icon={app.mode === 'dim' ? Moon : Sun} /><span className="grow">Mode</span><Segmented label="Mode" value={app.mode} onChange={app.setMode} options={[['light', 'Light'], ['dim', 'Dark']]} /></div>
      </div>

      <h2>Units</h2>
      <div className="group">
        <div><Lead icon={Scale} /><span className="grow">Weight</span><Segmented label="Weight unit" value={app.units.weight} onChange={(weight) => app.setUnits({ ...app.units, weight })} options={[['kg', 'kg'], ['lb', 'lb']]} /></div>
        <div><Lead icon={Ruler} /><span className="grow">Height</span><Segmented label="Height unit" value={app.units.height} onChange={(height) => app.setUnits({ ...app.units, height })} options={[['cm', 'cm'], ['ft', 'ft']]} /></div>
      </div>

      <h2>Routine</h2>
      <div className="card">
        <div className="panel-head"><Lead icon={Bell} /><div className="grow"><strong>Weigh-in reminder</strong><p className="note">Shows as a banner inside the app.</p></div><button type="button" role="switch" className="switch" aria-label="Weigh-in reminder" aria-checked={app.reminder.on} onClick={() => app.setReminder({ ...app.reminder, on: !app.reminder.on })}><span /></button></div>
        {app.reminder.on && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}><button type="button" className="time-row" aria-haspopup="dialog" onClick={openTime}><Clock size={20} aria-hidden /><span className="grow">Reminder time</span><strong>{timeText(app.reminder.time)}</strong><ChevronRight size={18} aria-hidden /></button></motion.div>}
        <div className="panel-head"><Lead icon={Pizza} /><div><strong>Cheat day</strong><p className="note">{dayNames[app.cheatDay]}</p></div></div>
        <Segmented label="Cheat day" value={app.cheatDay} onChange={app.setCheatDay} options={dayNames.map((name, i) => [i, name.slice(0, 2)])} />
      </div>

      <h2>My data</h2>
      <Backup app={app} />

      <h2>Account</h2>
      <div className="group">
        <button type="button" onClick={() => setAsk('logout')}><Lead icon={LogOut} /><span className="grow">Log out</span></button>
        <button type="button" className="danger" onClick={() => setAsk('data')}><Lead icon={Trash2} /><span className="grow">Reset data</span></button>
      </div>

      <h2>Prototype tools</h2>
      <div className="group">
        <button type="button" aria-expanded={preview} onClick={() => setPreview(!preview)}><Lead icon={Eye} /><span className="grow">Preview reminders</span><ChevronRight size={18} aria-hidden style={{ rotate: preview ? '90deg' : '0deg' }} /></button>
        <div><Lead icon={TriangleAlert} /><span className="grow">Simulate save errors</span><Mark text="Off" done="On" label="Simulate save errors" checked={fail} onChange={(v) => { simulate.saveError = v; setFail(v); app.notify(v ? 'Save errors are on.' : 'Save errors are off.'); }} /></div>
        <button type="button" onClick={app.loadSample}><Lead icon={Database} /><span className="grow">Load sample data</span></button>
        <button type="button" className="danger" onClick={() => setAsk('app')}><Lead icon={RotateCcw} /><span className="grow">Reset app</span></button>
      </div>
      <Expand show={preview}>
        <div className="stack"><button type="button" className="btn" onClick={() => { push(Object.values(scenarios).map((rows) => rows[0])); goHome(); }}>Show several at once</button>{Object.entries(scenarios).map(([group, rows]) => (
          <div key={group} className="stack">
            <span className="label">{group}</span>
            <div className="picks">{rows.map(([name, type, title, text]) => <button type="button" key={name} onClick={() => { push([[name, type, title, text]], group); goHome(); }}>{name}</button>)}</div>
          </div>
        ))}</div>
      </Expand>
      <Disclaimer full />
      {host && createPortal(<AnimatePresence>{editing && <EditProfile app={app} onClose={() => setEditing(false)} />}</AnimatePresence>, host)}
      <Sheet open={!!ask} title={ask ? asks[ask][0] : ''} onClose={() => setAsk(null)}>
        {ask && <>
          <p>{asks[ask][1]}</p>
          <button type="button" className={`btn ${ask === 'logout' ? '' : 'red'}`} disabled={app.busy} onClick={() => { const run = { logout: app.logOut, data: app.resetData, app: app.reset }[ask]; setAsk(null); run(); }}>{asks[ask][2]}</button>
          <button type="button" className="text-btn" onClick={() => setAsk(null)}>Cancel</button>
        </>}
      </Sheet>
      <Sheet open={!!time} title="Reminder time" onClose={() => setTime(null)}>
        {time && <div className="wheels three">{[['Hour', 'h', Array.from({ length: 12 }, (_, i) => [i + 1, i + 1])], ['Minute', 'm', Array.from({ length: 60 }, (_, i) => [i, pad(i)])], ['AM or PM', 'p', [['AM', 'AM'], ['PM', 'PM']]]].map(([label, k, items]) => <Wheel key={k} label={label} items={items} value={time[k]} onChange={(v) => setTime((t) => t && { ...t, [k]: v })} />)}</div>}
        <div className="sheet-foot"><button type="button" className="btn" onClick={saveTime}>Save time</button></div>
      </Sheet>
    </div>
  );
}