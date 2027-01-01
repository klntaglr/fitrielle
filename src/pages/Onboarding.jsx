import { Component, lazy, Suspense, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { gsap } from 'gsap';
import { Apple, Armchair, Baby, Check, ChevronLeft, Dumbbell, Flame, Footprints, HeartPulse, Mars, Milk, ShieldCheck, Venus } from 'lucide-react';
import { bmi, dateKey, goalProblem, isTrackingOnly, minHealthyKg, showHeight, showWeight, targets } from '../lib';
import { AgeField, Banner, CountUp, GoalFields, HeightField, HoldButton, Sheet, Tiles, Disclaimer, Field, Stepper, reducedMotion, Tabs, WeightField } from '../components/ui';

import { CheckInFields, PlanView, StyleFields, WorkoutFields } from '../components/plan';
import { styles } from '../plan';
const Figure = lazy(() => import('../components/figure'));
const start = { name: '', sex: null, age: 25, heightCm: 163, kg: 65, workoutDays: null, conditions: [], goal: null, goalKg: null, agreed: false, pace: 'gentle' };

function toProfile({ kg, conditions, agreed, ...d }) {
  const hasCondition = conditions.some((c) => c !== 'none');
  const goal = isTrackingOnly({ age: d.age, hasCondition }) ? 'maintain' : d.goal;
  return { ...d, ed: conditions.includes('eating'), hasCondition, goal, goalKg: goal === 'maintain' ? kg : d.goalKg };
}

class Boundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}
const noFigure = <p className="note">3D figure is not available on this device.</p>;
const hasWebGL = () => { try { return !!document.createElement('canvas').getContext('webgl2'); } catch { return false; } };

const stages = ['Reading your body details', 'Working out your daily energy', 'Setting protein and water', 'Building your plan'];
function Calculating({ onDone }) {
  const [done, setDone] = useState(0);
  const finish = useRef(onDone);
  finish.current = onDone;
  useEffect(() => {
    const timer = setTimeout(() => (done < stages.length ? setDone(done + 1) : finish.current()), reducedMotion() ? 80 : 700);
    return () => clearTimeout(timer);
  }, [done]);
  const percent = Math.round((done / stages.length) * 100);
  return (
    <motion.div className="calculating" role="status" aria-label="Calculating your plan" initial={{ opacity: 0, scale: 1.04 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.98 }} transition={{ duration: 0.45, ease: [0.32, 0.72, 0, 1] }}>
      <div className="orb"><i /><strong><CountUp value={percent} />%</strong></div>
      <h1>Creating your plan</h1>
      <ul>
        {stages.map((text, i) => (
          <li key={text} className={i < done ? 'done' : i === done ? 'doing' : ''}><span>{i < done && <Check size={14} strokeWidth={3.5} />}</span>{text}</li>
        ))}
      </ul>
    </motion.div>
  );
}

function Result({ d, units, ready }) {
  const [view, setView] = useState('now');
  const [tab, setTab] = useState('overview');
  const ref = useRef(null);
  const profile = toProfile(d);
  const t = targets(profile, d.kg);
  useEffect(() => {
    if (!ready || reducedMotion()) return;
    const ctx = gsap.context(() => gsap.from('[data-reveal]', { opacity: 0, y: 24, stagger: 0.1, duration: 0.5 }), ref);
    return () => ctx.revert();
  }, [ready]);
  const shownKg = view === 'goal' && t ? profile.goalKg : d.kg;
  const weight = (kg) => `${showWeight(kg, units.weight)} ${units.weight}`;
  return (
    <div ref={ref} className="stack">
      {t && <Tabs label="Plan section" value={tab} onChange={setTab} options={[['overview', 'Overview'], ['move', 'Workout'], ['food', 'Food']]} />}
      {/* Kept mounted so the 3D figure does not reload when switching tabs. */}
      <motion.div className="stack" style={{ display: tab === 'overview' ? 'flex' : 'none' }} initial={false} animate={tab === 'overview' ? { opacity: 1, x: 0 } : { opacity: 0, x: 16 }} transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}>
        <div className="figure" data-reveal>
          {hasWebGL() ? <Boundary fallback={noFigure}><Suspense fallback={<span className="spinner dark" />}><Figure sex={d.sex} bmi={bmi(shownKg, d.heightCm)} muscle={styles.find(([id]) => id === (d.style ?? 'healthy'))[3]} toned={view === 'goal'} looks={t ? [[bmi(d.kg, d.heightCm), false], [bmi(profile.goalKg, d.heightCm), true]] : []} /></Suspense></Boundary> : noFigure}
          {t ? <div className="looks" role="group" aria-label="Figure">{[['now', 'Now', d.kg], ['goal', 'Goal', profile.goalKg]].map(([id, text, kg]) => (
            <button type="button" key={id} aria-pressed={view === id} onClick={() => setView(id)}><small>{text}</small><strong>{weight(kg)}</strong></button>
          ))}</div> : <span className="chip">{weight(shownKg)}</span>}
        </div>
        {!t ? <Banner title="Weight tracking only">No targets are set for you. Please see a doctor for advice on food and weight.</Banner> : (<>
          <div className="card yellow hero" data-reveal><span className="badge"><Flame size={22} aria-hidden /></span><span className="label">Daily calories</span><span className="big"><CountUp value={t.calories} /><small>kcal</small></span></div>
          <div className="bento">
            <div className="card mint" data-reveal><span className="label">Protein a day</span><span className="num">{t.protein}<small>g</small></span></div>
            <div className="card sky" data-reveal><span className="label">Water a day</span><span className="num">{(t.waterMl[0] / 1000).toFixed(1)}–{(t.waterMl[1] / 1000).toFixed(1)}<small>L</small></span></div>
          </div>
          {t.goalDate && <Banner tone="purple" icon={Footprints} title={`Around ${t.goalDate.toLocaleDateString('en-PH', { month: 'long', year: 'numeric' })}`}>A rough date for reaching your goal at a steady pace.</Banner>}
          {t.floored && <Banner tone="peach" icon={ShieldCheck}>Calories are held at a safe minimum, so progress may be slower.</Banner>}
        </>)}
      </motion.div>
      {t && tab !== 'overview' && <PlanView profile={profile} only={tab} />}
      {(!t || tab === 'overview') && <Disclaimer />}
    </div>
  );
}

export function Onboarding({ units, setUnits, onStart, notify, busy }) {
  const [[step, dir], setStep] = useState([0, 1]);
  const [d, setD] = useState(start);
  const [calculating, setCalculating] = useState(false);
  const [preparing, setPreparing] = useState(false);
  const prepare = useRef(0);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => () => clearTimeout(prepare.current), []);
  const set = (patch) => setD((x) => ({ ...x, ...patch }));
  const toggle = (id) => set({ conditions: id === 'none' ? ['none'] : d.conditions.includes(id) ? d.conditions.filter((c) => c !== id) : [...d.conditions.filter((c) => c !== 'none'), id] });
  const only = isTrackingOnly({ age: d.age, hasCondition: d.conditions.some((c) => c !== 'none') });

  const steps = [
    { title: 'Hi, we’re happy you’re here!', hint: 'First, what should we call you?', body: () => <Field label="Your name (optional)" maxLength={20} value={d.name} onChange={(e) => set({ name: e.target.value })} /> },
    { title: `Before we start${d.name ? `, ${d.name}` : ''}`, hint: 'A quick note so you stay safe.', error: !d.agreed && 'Please confirm the health note to continue.', body: () => (
      <Disclaimer full><button type="button" className="consent" aria-pressed={d.agreed} onClick={() => set({ agreed: !d.agreed })}><i className="radio">{d.agreed && <Check size={14} strokeWidth={3.5} aria-hidden />}</i>I understand</button></Disclaimer>
    ) },
    { title: 'Which one are you?', hint: 'This helps us estimate your needs.', error: !d.sex && 'Please pick one to continue.', body: () => <Tiles value={d.sex} options={[['female', Venus, 'pink', 'I’m a female'], ['male', Mars, 'sky', 'I’m a male']]}
      onChange={(sex) => set(sex === 'male' ? { sex, conditions: d.conditions.filter((c) => c !== 'pregnant' && c !== 'feeding') } : { sex })} /> },
    { title: 'How young are you?', hint: 'Slide the ruler or tap the number.', body: () => <AgeField value={d.age} onChange={(age) => set({ age })} /> },
    { title: 'How tall are you?', hint: 'Choose the unit you know best.', body: () => <HeightField cm={d.heightCm} units={units} setUnits={setUnits} onChange={(heightCm) => set({ heightCm })} /> },
    { title: 'Where are you starting from?', hint: 'No judgment. Every start counts.', body: () => <WeightField kg={d.kg} units={units} setUnits={setUnits} onChange={(kg) => set({ kg, goal: null, goalKg: null })} /> },
    { title: 'How active are you?', hint: 'Any answer is a good start.', error: d.workoutDays == null && 'Choose how often you work out.', body: () => (
      <Tiles value={d.workoutDays} onChange={(workoutDays) => set({ workoutDays })} options={[[0, Armchair, 'peach', 'Not yet', 'Light movement'], [2, Footprints, 'mint', '1 to 2 days', 'Getting started'], [4, Dumbbell, 'sky', '3 to 4 days', 'Regular'], [5, Flame, 'pink', '5 or more', 'Very active']]} />
    ) },
    ...(d.workoutDays > 0 ? [{ title: 'What do you enjoy?', hint: 'Pick a few, or skip for now.', body: () => <WorkoutFields d={d} set={set} /> }] : []),
    { title: 'Anything we should know?', hint: 'Choose all that apply. This keeps your plan safe.', error: !d.conditions.length && 'Choose at least one answer.', body: () => <Tiles value={d.conditions} onChange={toggle}
      options={[['pregnant', Baby, 'pink', 'Pregnant'], ['feeding', Milk, 'sky', 'Breastfeeding'], ['medical', HeartPulse, 'peach', 'Medical condition'], ['eating', Apple, 'purple', 'Eating disorder', 'Past or present'], ['none', ShieldCheck, 'mint', 'None of these']].filter(([id]) => d.sex !== 'male' || (id !== 'pregnant' && id !== 'feeding'))} /> },
    { id: 'goal', title: 'What would you love to achieve?', hint: only ? '' : 'Small, steady changes work best.', error: !only && goalProblem({ ...d, hasCondition: false }, units.weight), body: () => <GoalFields d={{ ...d, hasCondition: only }} set={set} units={units} setUnits={setUnits} /> },
    ...(!only ? [{ title: 'What should we focus on?', hint: 'Optional. It shapes your workout plan.', body: () => <StyleFields d={{ ...d, hasCondition: only }} set={set} /> }] : []),
    { title: 'Almost done!', hint: 'Two quick things. You can change them later.', body: () => <CheckInFields d={{ ...d, ed: d.conditions.includes('eating') }} set={set} /> },
    { title: 'Your plan is ready!', body: () => <Result d={d} units={units} ready={!calculating} /> },
  ];
  const last = steps.length - 1;
  const { title, hint, body, error } = steps[step];
  const go = (n) => {
    clearTimeout(prepare.current);
    setPreparing(false); setStep([n, n > step ? 1 : -1]); };
  const create = () => {
    setConfirm(false);
    setPreparing(true);
    setCalculating(true);
    // Swap the screen only after the overlay fully covers it.
    prepare.current = setTimeout(() => go(last), 500);
  };
  const next = () => {
    if (error) return notify(error, undefined, 'warn');
    if (step === last - 1) return setConfirm(true);
    // Arriving at the goal step, "Lose" is preselected so the comparison is visible right away.
    if (steps[step + 1]?.id === 'goal' && !d.goal && !only) {
      const lowest = minHealthyKg(d.heightCm);
      set(bmi(d.kg, d.heightCm) >= 18.5 && d.kg - 1 >= lowest
        ? { goal: 'lose', goalKg: Math.max(lowest, Math.round(d.kg - 5)) }
        : { goal: 'maintain' });
    }
    if (step < last) return go(step + 1);
    return onStart({ profile: toProfile(d), weighIns: [{ id: 'first', date: dateKey(), kg: d.kg }] });
  };
  return (<>
    {step !== last && <div className="topbar setup">
      <AnimatePresence initial={false}>
        {step > 0 && (
          <motion.div key="back" className="back" initial={{ width: 0, opacity: 0, scale: 0.4 }} animate={{ width: 58, opacity: 1, scale: 1 }} exit={{ width: 0, opacity: 0, scale: 0.4 }} transition={{ type: 'spring', stiffness: 320, damping: 24 }}>
            <button type="button" className="round" aria-label="Back" onClick={() => go(step - 1)}><ChevronLeft aria-hidden /></button>
          </motion.div>
        )}
      </AnimatePresence>
      <Stepper step={step} chapters={[6, d.workoutDays > 0 ? 3 : 2, only ? 2 : 3, 1]} />
    </div>}
    <AnimatePresence mode="wait" custom={dir}>
      <motion.div key={step} className="screen form" custom={dir} variants={{ enter: (x) => ({ opacity: 0, x: 48 * x }), center: { opacity: 1, x: 0 }, exit: (x) => ({ opacity: 0, x: -48 * x }) }}
        initial="enter" animate="center" exit="exit" transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}>
        <div><h1>{title}</h1>{hint && <p className="hint">{hint}</p>}</div>
        {body()}
      </motion.div>
    </AnimatePresence>
    <div className="footer">
      {step === last ? (
        <>
          <HoldButton name={d.name} label={isTrackingOnly(toProfile(d)) ? 'Hold to start tracking' : { lose: 'Hold to commit: lose weight', gain: 'Hold to commit: gain weight', maintain: 'Hold to commit: stay steady' }[d.goal]} busy={busy} onDone={next} />
        </>
      ) : (
        <button type="button" className="btn" disabled={busy || preparing} onClick={next}>
          {busy ? <span className="spinner" /> : step === last - 1 ? 'Create my plan' : 'Continue'}
        </button>
      )}
    </div>
    <AnimatePresence>{calculating && <Calculating onDone={() => setCalculating(false)} />}</AnimatePresence>
    {step === last && !calculating && <div className="glow once" aria-hidden />}
    <Sheet open={confirm} title="Create your plan?" onClose={() => setConfirm(false)}>
      <div className="group">{[[Flame, 'Goal', only ? 'Weight tracking' : { lose: 'Lose gently', gain: 'Gain well', maintain: 'Stay steady' }[d.goal]], [Dumbbell, 'Workouts', d.workoutDays ? `${d.workoutDays}${d.workoutDays === 5 ? '+' : ''} days a week` : 'Not yet'], [Apple, 'Avoiding', d.avoid?.join(', ') || 'Nothing listed']].map(([Icon, label, value]) => (
        <div key={label}><span className="badge purple"><Icon size={20} aria-hidden /></span><span className="grow"><span className="note">{label}</span><br /><strong>{value}</strong></span></div>
      ))}</div>
      <p className="note center">You can change these later in Settings.</p>
      <button type="button" className="btn" onClick={create}>Yes, create my plan</button>
      <button type="button" className="text-btn" onClick={() => setConfirm(false)}>Check my answers</button>
    </Sheet>
  </>);
}