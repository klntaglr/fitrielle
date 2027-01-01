// Shared mobile components
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { animate, AnimatePresence, motion, useDragControls, useIsPresent, useMotionValue } from 'framer-motion';
import { AlertCircle, Check, ChevronDown, PartyPopper, Pencil, Minus, Plus, Scale, TrendingDown, TrendingUp, Info, ShieldCheck, WifiOff } from 'lucide-react';
import { gsap } from 'gsap';
import { bmi, isTrackingOnly, minHealthyKg, short, showHeight, showWeight, sortByDate, toKg } from '../lib';

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
export const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function Segmented({ label, options, value, onChange }) {
  const id = useId();
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button type="button" key={String(v)} aria-pressed={v === value} className={v === value ? 'on' : ''} onClick={() => onChange(v)}>
          {v === value && <motion.i layoutId={id} className="pill" transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
          <span>{text}</span>
        </button>
      ))}
    </div>
  );
}

/** Underline tabs for switching views. Segmented stays for values (range, units). */
export function Tabs({ label, options, value, onChange }) {
  const id = useId();
  return (
    <div className="tabs spread" role="group" aria-label={label}>
      {options.map(([v, text]) => (
        <button type="button" key={v} aria-pressed={v === value} onClick={() => onChange(v)}>
          {text}{v === value && <motion.i layoutId={id} />}
        </button>
      ))}
    </div>
  );
}

/** The one view transition. Give it key={tab} so it replays on every switch. */
export const TabPane = ({ className = 'tab-body', children }) => (
  <motion.div className={className} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.25, ease: [0.32, 0.72, 0, 1] }}>{children}</motion.div>
);

/** Month filter. keys are "2027-01"; the year shows only when it is not this year. */
export function MonthChips({ keys, value, onChange, all }) {
  const text = (k) => new Date(`${k}-01T00:00`).toLocaleDateString('en-PH', { month: 'short', year: k.startsWith(String(new Date().getFullYear())) ? undefined : 'numeric' });
  return (
    <div className="chips" role="group" aria-label="Month">
      {[...(all ? ['all'] : []), ...keys].map((k) => <button type="button" key={k} aria-pressed={k === value} onClick={() => onChange(k)}>{k === 'all' ? 'All' : text(k)}</button>)}
    </div>
  );
}

/** Scroll wheel. The centred row is the picked one. items: [value, text] */
export function Wheel({ label, items, value, onChange }) {
  const ref = useRef(null);
  const at = items.findIndex(([v]) => v === value);
  useEffect(() => { ref.current.scrollTop = at * 44; }, []);
  return (
    <div className="wheel-col">
      <span className="label">{label}</span>
      <div ref={ref} className="wheel" role="listbox" aria-label={label} onScroll={(e) => { const it = items[Math.round(e.currentTarget.scrollTop / 44)]; if (it && it[0] !== value) onChange(it[0]); }}>
        {items.map(([v, text], i) => <button type="button" role="option" key={v} aria-selected={v === value} onClick={() => { onChange(v); ref.current.scrollTo({ top: i * 44, behavior: reducedMotion() ? 'auto' : 'smooth' }); }}>{text}</button>)}
      </div>
    </div>
  );
}

/** Floating-label input with suffix and inline error. */
export function Field({ label, suffix, error, icon: Icon, ...props }) {
  const id = useId();
  return (
    <div className={`field ${error ? 'invalid' : ''} ${Icon ? 'has-icon' : ''}`}>
      {Icon && <Icon size={18} aria-hidden />}
      <input id={id} placeholder=" " aria-invalid={!!error} aria-describedby={error ? `${id}-e` : undefined} {...props} />
      <label htmlFor={id}>{label}</label>
      {suffix && <span>{suffix}</span>}
      {error && <small id={`${id}-e`} role="alert">{error}</small>}
    </div>
  );
}

export function Stepper({ chapters, step }) {
  let start = 0;
  const bars = chapters.map((size, i) => {
    const fill = Math.min(1, Math.max(0, (step - start + 1) / size));
    start += size;
    return (
      <motion.span key={i} animate={{ scaleY: fill === 1 ? [1, 1.8, 1] : 1 }} transition={{ duration: 0.4 }}>
        <motion.i initial={false} animate={{ scaleX: fill }} transition={{ type: 'spring', stiffness: 140, damping: 22 }} />
      </motion.span>
    );
  });
  return <div className="stepper" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={start} aria-valuenow={step + 1}>{bars}</div>;
}

export const Disclaimer = ({ full, children }) => (full ? (
  <section className="card disclaimer">
    <header><span className="badge purple"><ShieldCheck size={20} aria-hidden /></span><h2>Your health comes first</h2></header>
    <p>This app shares general ideas and estimates. It is <strong>not medical advice</strong>.</p>
    <p className="note"><strong>Check with a doctor or dietitian first</strong> if you are pregnant, breastfeeding, under 18, taking medication, living with a medical condition, or have had an eating disorder.</p>
    <p className="note">Stop exercising and get medical help if you feel chest pain, faintness or unusual shortness of breath.</p>
    {children}
  </section>
) : <p className="fine"><Info size={18} aria-hidden /><span>Estimates only, not medical advice. Please check with your doctor.</span></p>);

export function Mark({ label, checked, onChange, text = 'Mark done', done = 'Done' }) {
  return (
    <motion.button type="button" className="mark" aria-label={label} aria-pressed={checked} whileTap={{ scale: 0.94 }} onClick={() => onChange(!checked)}>
      {checked && <Check size={15} strokeWidth={3} aria-hidden />}{checked ? done : text}
    </motion.button>
  );
}

/** Animates fields that appear only after a choice. */
export function Expand({ show, children }) {
  return (
    <AnimatePresence initial={false}>
      {show && (
        <motion.div style={{ overflow: 'hidden', flexShrink: 0 }} initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease: [0.32, 0.72, 0, 1] }}>
          <div className="stack" style={{ padding: '2px 0' }}>{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/** The one choice component used across all forms. options: [value, Icon, tone, title, note] */
export function Tiles({ options, value, onChange, plain }) {
  const picked = (v) => (Array.isArray(value) ? value.includes(v) : value === v);
  return (
    <div className="bento">
      {options.map(([v, Icon, tone, title, note]) => (
        <motion.button type="button" key={String(v)} aria-pressed={picked(v)} className={`choice tile ${tone} ${picked(v) ? 'on' : ''}`} whileTap={{ scale: 0.95 }} onClick={() => onChange(v)}>
          <span className="row"><Icon size={24} aria-hidden />{!plain && picked(v) && <i className="tick-badge"><Check size={14} strokeWidth={3.5} aria-hidden /></i>}</span>
          <span>{title}{note && <small className="note">{note}</small>}</span>
        </motion.button>
      ))}
    </div>
  );
}

/** Dropdown field that opens a bottom sheet. options: [value, title, note, Icon] */
export function Select({ label, value, options, onChange }) {
  const [open, setOpen] = useState(false);
  return (<>
    <button type="button" className="select" aria-haspopup="dialog" onClick={() => setOpen(true)}>
      <span><small>{label}</small><strong>{options.find(([v]) => v === value)?.[1]}</strong></span><ChevronDown size={20} aria-hidden />
    </button>
    <Sheet open={open} title={label} onClose={() => setOpen(false)}>
      <div className="choices">{options.map(([v, title, note, Icon]) => (
        <button type="button" key={String(v)} aria-pressed={v === value} onClick={() => { onChange(v); setOpen(false); }}>
          {Icon && <span className="badge purple"><Icon size={22} aria-hidden /></span>}
          <span className="grow"><strong>{title}</strong>{note && <small>{note}</small>}</span>
          {v === value && <i className="tick-badge"><Check size={14} strokeWidth={3.5} aria-hidden /></i>}
        </button>
      ))}</div>
    </Sheet>
  </>);
}

export function Counter({ label, value, min, max, step, unit, onChange }) {
  return (
    <div className="counter-row" role="group" aria-label={label}>
      <span><small>{label}</small><strong>{value} {unit}</strong></span>
      <button type="button" className="round" aria-label={`Less ${label}`} disabled={value <= min} onClick={() => onChange(Math.max(min, value - step))}><Minus size={18} aria-hidden /></button>
      <button type="button" className="round" aria-label={`More ${label}`} disabled={value >= max} onClick={() => onChange(Math.min(max, value + step))}><Plus size={18} aria-hidden /></button>
    </div>
  );
}

export function AddSheet({ title, summary, children }) {
  const [open, setOpen] = useState(false);
  const Icon = summary ? Pencil : Plus;
  return (<>
    <button type="button" className="add-row" onClick={() => setOpen(true)}><span className="badge purple"><Icon size={20} aria-hidden /></span><span className="grow"><strong>{title}</strong><small>{summary || 'Optional'}</small></span></button>
    <Sheet open={open} title={title} onClose={() => setOpen(false)}>{children}<button type="button" className="btn" onClick={() => setOpen(false)}>Done</button></Sheet>
  </>);
}

/** Shows a few items, then loads more behind a short skeleton. */
export function More({ items, render, className = 'stack', step = 5 }) {
  const [count, setCount] = useState(step);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return;
    const timer = setTimeout(() => { setCount((c) => c + step); setBusy(false); }, 600);
    return () => clearTimeout(timer);
  }, [busy]);
  return (<>
    <div className={className}>{items.slice(0, count).map(render)}</div>
    {busy && <div className="stack" aria-busy="true" aria-label="Loading more"><i className="skeleton" /><i className="skeleton" /></div>}
    {!busy && count < items.length && <button type="button" className="see-more" onClick={() => setBusy(true)}>See more ({items.length - count})</button>}
  </>);
}

export const Empty = ({ icon: Icon, title, children }) => (
  <motion.div className="empty-state" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
    <span className="badge purple big-badge"><Icon size={28} aria-hidden /></span>
    <h3>{title}</h3>
    {children && <p className="note">{children}</p>}
  </motion.div>
);

export function Banner({ tone = 'sky', icon: Icon = Info, title, children }) {
  return (
    <motion.div className={`banner ${tone}`} role={tone === 'danger' ? 'alert' : 'status'} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0, x: tone === 'danger' ? [0, -8, 8, -4, 4, 0] : 0 }}>
      <span className="badge"><Icon size={20} aria-hidden /></span>
      <div>{title && <strong>{title}</strong>}<p>{children}</p></div>
    </motion.div>
  );
}
export const LoadError = ({ onRetry }) => (
  <motion.div className="empty-state" role="alert" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
    <span className="badge pink big-badge"><WifiOff size={30} aria-hidden /></span>
    <h2>We could not load this</h2>
    <p>Check your connection, then try again.</p>
    <button type="button" className="btn" onClick={onRetry}>Try again</button>
  </motion.div>
);

const GAP = 10; // pixels between ruler steps

/** Horizontal ruler: swipe, drag, arrow keys, or type the number. */
export function Ruler({ label, value, min, max, step = 1, unit, format, onChange }) {
  const ref = useRef(null);
  const settle = useRef(0);
  const grab = useRef(null);
  const [text, setText] = useState(null);
  const count = Math.round((max - min) / step);
  const clean = (n) => Math.round(n * 10) / 10;
  const index = Math.round((value - min) / step);
  const at = () => Math.min(count, Math.max(0, Math.round(ref.current.scrollLeft / GAP)));
  useLayoutEffect(() => {
    if (at() !== index) ref.current.scrollLeft = index * GAP;
  }, [index, min, max]);
  useEffect(() => () => clearTimeout(settle.current), []);
  const snap = () => ref.current?.scrollTo({ left: at() * GAP, behavior: reducedMotion() ? 'auto' : 'smooth' });
  const onScroll = () => {
    const next = clean(min + at() * step);
    if (next !== value) onChange(next);
    clearTimeout(settle.current);
    settle.current = setTimeout(() => !grab.current && snap(), 140);
  };
  const major = step < 1 ? 1 : 5;
  const first = Math.ceil(min / major) * major;
  return (
    <div className="ruler-box">
      <div className="readout">
        {format ? <span className="big">{format(value)}</span> : (
          <input className="big" style={{ width: `${String(text ?? value).length + 0.4}ch` }} inputMode="decimal" aria-label={`Type ${label}`} placeholder="0" value={text ?? String(value)}
            onFocus={(e) => e.target.select()} onBlur={() => setText(null)}
            onChange={(e) => { setText(e.target.value); const n = Number(e.target.value); if (n >= min && n <= max) onChange(clean(n)); }} />
        )}
        {unit && <span className="label">{unit}</span>}
      </div>
      <div className="ruler-wrap">
        <div ref={ref} className="ruler" tabIndex={0} role="slider" aria-label={label} aria-valuemin={min} aria-valuemax={max} aria-valuenow={value}
          onScroll={(e) => { if (document.activeElement?.tagName === 'INPUT' && e.currentTarget.parentNode.parentNode.contains(document.activeElement)) return; onScroll(); }}
          onPointerDown={(e) => { document.activeElement?.blur(); if (e.pointerType === 'mouse') { grab.current = { x: e.clientX, left: ref.current.scrollLeft }; e.currentTarget.setPointerCapture(e.pointerId); } }}
          onPointerMove={(e) => { if (grab.current) ref.current.scrollLeft = grab.current.left - (e.clientX - grab.current.x); }}
          onPointerUp={() => { if (grab.current) { grab.current = null; snap(); } }}
          onKeyDown={(e) => { const dir = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key]; if (dir) { e.preventDefault(); onChange(clean(Math.min(max, Math.max(min, value + dir * step)))); } }}>
          <div className="ticks" style={{ width: count * GAP, '--offset': `${((first - min) / step) * GAP}px`, '--period': `${(major / step) * GAP}px` }}>
            {range(0, Math.floor((max - first) / major)).map((i) => {
              const n = first + i * major;
              return <span key={n} style={{ left: ((n - min) / step) * GAP }}>{format ? format(n) : n}</span>;
            })}
          </div>
        </div>
        <i className="needle" aria-hidden />
      </div>
    </div>
  );
}

export function AgeField({ value, onChange }) {
  return <Ruler label="Age" value={value} min={13} max={100} unit="years old" onChange={onChange} />;
}
export function WeightField({ kg, units, setUnits, onChange, fixedUnit, label = 'Weight', minKg = 25, maxKg = 300 }) {
  const unit = units.weight;
  return (<>
    {!fixedUnit && <Segmented label={`${label} unit`} value={unit} onChange={(weight) => setUnits({ ...units, weight })} options={[['kg', 'Kilograms'], ['lb', 'Pounds']]} />}
    <Ruler key={unit} label={label} value={showWeight(kg, unit)} min={showWeight(minKg, unit)} max={showWeight(maxKg, unit)} step={0.1} unit={unit} onChange={(v) => onChange(toKg(v, unit))} />
  </>);
}
export function HeightField({ cm, units, setUnits, onChange }) {
  const unit = units.height;
  const inches = Math.round(cm / 2.54);
  return (<>
    <Segmented label="Height unit" value={unit} onChange={(height) => setUnits({ ...units, height })} options={[['cm', 'Centimeters'], ['ft', 'Feet']]} />
    {unit === 'cm'
      ? <Ruler key="cm" label="Height" value={Math.round(cm)} min={120} max={230} unit="cm" onChange={onChange} />
      : <Ruler key="ft" label="Height" value={inches} min={48} max={90} format={(n) => `${Math.floor(n / 12)}′${n % 12}″`}  onChange={(n) => onChange(Math.round(n * 25.4) / 10)} />}
  </>);
}

/** Settings row that expands to show its field. */
export function Fold({ label, value, open, onToggle, children }) {
  return (
    <div className="fold">
      <button type="button" aria-expanded={open} onClick={onToggle}>
        <span>{label}</span>
        <span className="value">{value}<motion.span animate={{ rotate: open ? 180 : 0 }} style={{ display: 'flex' }}><ChevronDown size={18} aria-hidden /></motion.span></span>
      </button>
      <Expand show={open}>{children}</Expand>
    </div>
  );
}

export function GoalFields({ d, set, units, setUnits }) {
  if (isTrackingOnly(d)) return <Banner title="Weight tracking only">We will not set calorie or goal targets for you. A doctor can guide you safely.</Banner>;
  const under = bmi(d.kg, d.heightCm) < 18.5;
  const lowest = minHealthyKg(d.heightCm);
  // A loss goal can only go below the current weight, a gain goal only above it.
  const limits = d.goal === 'lose' ? { minKg: lowest, maxKg: d.kg - 0.5 } : { minKg: d.kg + 0.5, maxKg: 300 };
  const choose = (goal) => set({ style: null, goal, goalKg: goal === 'lose' ? Math.max(lowest, Math.round(d.kg - 5)) : goal === 'gain' ? Math.round(d.kg + 5) : null });
  return (<>
    <Tiles value={d.goal} onChange={choose} options={[['lose', TrendingDown, 'peach', 'Lose', 'Gently'], ['gain', TrendingUp, 'sky', 'Gain', 'Build up'], ['maintain', Scale, 'mint', 'Maintain', 'Stay steady']].filter(([v]) => !under || v !== 'lose')} />
    {under && <Banner title="Losing is not offered">Your weight is below the healthy range for your height.</Banner>}
    <Expand show={!!d.goal && d.goal !== 'maintain' && d.goalKg != null}>
      {d.goalKg != null && (<>
        <WeightField key={d.goal} fixedUnit label="Goal weight" {...limits} kg={d.goalKg} units={units} setUnits={setUnits} onChange={(goalKg) => set({ goalKg })} />
        <Banner tone="mint" icon={ShieldCheck} title={`${d.goalKg < d.kg ? '−' : '+'}${Math.round(Math.abs(showWeight(d.goalKg, units.weight) - showWeight(d.kg, units.weight)) * 10) / 10} ${units.weight} from today`}>{d.goal === 'lose' ? `Your healthy minimum is ${showWeight(lowest, units.weight)} ${units.weight}.` : 'Strength training and protein help you gain well.'}</Banner>
        <Segmented label="Pace" value={d.pace} onChange={(pace) => set({ pace })} options={[['gentle', 'Gentle pace'], ['moderate', 'Moderate pace']]} />
      </>)}
    </Expand>
    <Expand show={d.goal === 'maintain'}><Banner tone="mint" icon={Check} title="Stay steady">We will help you keep your weight around where it is now.</Banner></Expand>
  </>);
}

export function Sheet({ open, title, onClose, children }) {
  const host = document.querySelector('.phone');
  if (!host) return null;
  // Rendered in the phone frame so list-row styles never leak into the sheet.
  return createPortal(
    <AnimatePresence>
      {open && <SheetPanel key="sheet" title={title} onClose={onClose}>{children}</SheetPanel>}
    </AnimatePresence>,
    host,
  );
}

function SheetPanel({ title, onClose, children }) {
  const present = useIsPresent();
  const drag = useDragControls();
  const y = useMotionValue(window.innerHeight);
  const ref = useRef(null);
  const body = useRef(null);
  const close = useRef(onClose);
  close.current = onClose;
  const [scrolls, setScrolls] = useState(false);
  const slide = { duration: reducedMotion() ? 0 : 0.3, ease: [0.32, 0.72, 0, 1] };

  useLayoutEffect(() => {
    const el = body.current;
    const measure = () => setScrolls(el.scrollHeight > el.clientHeight + 1);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    for (const child of el.children) observer.observe(child);
    return () => observer.disconnect();
  }, [children]);

  useEffect(() => {
    // preventScroll stops the browser from shifting the whole screen while the sheet is still below it.
    ref.current.focus({ preventScroll: true });
    const key = (e) => e.key === 'Escape' && [...document.querySelectorAll('.sheet')].at(-1) === ref.current && close.current();
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, []);

  // Drag anywhere that is not a control. Scrollable sheets drag from the header only.
  const startDrag = (e) => {
    if (e.target.closest('button, input, .ruler')) return;
    if (scrolls && !e.target.closest('.grab')) return;
    drag.start(e);
  };

  return (
    <div className="layer" style={{ pointerEvents: present ? 'auto' : 'none' }}>
      <motion.div className="backdrop" onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={slide} />
      <motion.div ref={ref} tabIndex={-1} className={`sheet ${scrolls ? '' : 'still'}`} role="dialog" aria-modal="true" aria-label={title}
        style={{ y }} initial={{ y: window.innerHeight }} animate={{ y: 0 }} exit={{ y: window.innerHeight }} transition={slide}
        drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0 }} dragElastic={0} dragMomentum={false}
        onPointerDown={startDrag}
        onDragEnd={(_, info) => {
          if (y.get() > ref.current.offsetHeight * 0.25 || info.velocity.y > 500) onClose();
          else animate(y, 0, slide);
        }}>
        <div className="grab"><h2>{title}</h2></div>
        <div ref={body} className="sheet-body">{children}</div>
      </motion.div>
    </div>
  );
}

export function CountUp({ value, decimals = 0 }) {
  const ref = useRef(null);
  const from = useRef(0);
  useEffect(() => {
    const counter = { n: from.current };
    const tween = gsap.to(counter, { n: value, duration: reducedMotion() ? 0 : 0.8, onUpdate: () => { from.current = counter.n; ref.current.textContent = counter.n.toFixed(decimals); } });
    return () => tween.kill();
  }, [value, decimals]);
  return <span ref={ref}>{from.current.toFixed(decimals)}</span>;
}

export function Ring({ ratio }) {
  const length = 2 * Math.PI * 42;
  return (
    <svg width="104" height="104" viewBox="0 0 104 104" role="img" aria-label={`${Math.round(ratio * 100)}% of goal`}>
      <circle cx="52" cy="52" r="42" fill="none" stroke="#fff" strokeWidth="11" />
      <circle cx="52" cy="52" r="42" fill="none" stroke="var(--primary-dark)" strokeWidth="11" strokeLinecap="round" strokeDasharray={`${ratio * length} ${length}`} transform="rotate(-90 52 52)" />
      <text x="52" y="58" textAnchor="middle" fontSize="19" fontWeight="700">{Math.round(ratio * 100)}%</text>
    </svg>
  );
}

/** Used for both new and edited weigh-ins. */
export function LogSheet({ entry, open, onClose, app }) {
  const last = sortByDate(app.account.weighIns).at(-1);
  const [kg, setKg] = useState(65);
  const [confirm, setConfirm] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => { if (open) { setKg(entry?.kg ?? last?.kg ?? app.account.profile.goalKg); setConfirm(false); setFailed(false); } }, [open]);
  return (
    <Sheet open={open} title={entry ? `Edit ${short(entry.date)}` : 'Log today’s weight'} onClose={onClose}>
      <WeightField kg={kg} units={app.units} setUnits={app.setUnits} onChange={setKg} />
      <div className="sheet-foot">
      <button type="button" className="btn" disabled={app.busy} onClick={async () => ((await app.logWeight(kg, entry?.date, entry?.id)) ? onClose() : setFailed(true))}>
        {app.busy ? <span className="spinner" aria-label="Saving" /> : failed ? 'Try again' : 'Save'}
      </button>
      {entry && <button type="button" className="text-btn danger" onClick={async () => { if (!confirm) return setConfirm(true); if (await app.deleteWeighIn(entry.id)) onClose(); }}>{confirm ? 'Tap again to delete' : 'Delete entry'}</button>}
      </div>
    </Sheet>
  );
}

/** Drinking glasses that fill with water. Tap a glass to fill up to it. */
export function Glasses({ count, filled, onPick }) {
  return (
    <div className="glasses">
      {range(1, Math.max(count, filled)).map((n) => (
        <button type="button" key={n} className={n <= filled ? 'full' : ''} aria-pressed={n <= filled} aria-label={`Glass ${n}`} onClick={() => onPick(n === filled ? n - 1 : n)}>
          <svg viewBox="0 0 40 56" aria-hidden>
            <defs>
              <clipPath id={`cup-${n}`}><path d="M6 6 H34 L31 47 Q30.5 52 25 52 H15 Q9.5 52 9 47 Z" /></clipPath>
              <linearGradient id={`sea-${n}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7FD3F2" /><stop offset="1" stopColor="#2E9BD0" /></linearGradient>
            </defs>
            <ellipse cx="20" cy="53" rx="12" ry="2" fill="#2E9BD0" opacity=".15" />
            <g clipPath={`url(#cup-${n})`}>
              <rect width="40" height="56" fill="#fff" opacity=".75" />
              <g className="water">
                <path className="wave" d="M-40 16 q10 -5 20 0 t20 0 t20 0 t20 0 t20 0 V60 H-40 Z" fill={`url(#sea-${n})`} />
                <circle cx="25" cy="34" r="2" fill="#fff" opacity=".6" /><circle cx="17" cy="43" r="1.3" fill="#fff" opacity=".6" />
              </g>
            </g>
            <path d="M6 6 H34 L31 47 Q30.5 52 25 52 H15 Q9.5 52 9 47 Z" fill="none" stroke="#4AA8CC" strokeWidth="2" strokeLinejoin="round" />
            <ellipse cx="20" cy="6" rx="14" ry="2.5" fill="none" stroke="#4AA8CC" strokeWidth="2" />
            <path d="M12 13 L14 40" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
          </svg>
        </button>
      ))}
    </div>
  );
}

const colors = ['#B29CFB', '#FFB3CF', '#9ED8EC', '#A8E3B0', '#FFD76A'];
function Welcome({ name }) {
  return (
    <motion.div className="welcome" role="status" initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      {!reducedMotion() && range(0, 47).map((i) => {
        // Two even bursts, one from each side, that rise and then drift down.
        const side = i % 2 ? 1 : -1;
        const n = Math.floor(i / 2);
        return (
          <motion.i key={i} aria-hidden className={`bit ${n % 3 ? '' : 'b1'}`} style={{ background: colors[n % 5] }}
            initial={{ x: side * 190, y: 120, opacity: 0, rotate: 0 }}
            animate={{ x: [side * 190, side * (20 + (n % 6) * 26), side * (30 + (n % 6) * 28)], y: [120, -320 + (n % 8) * 34, 420], opacity: [1, 1, 0], rotate: side * 420 }}
            transition={{ duration: 2.4, delay: (n % 6) * 0.04, times: [0, 0.35, 1], ease: ['easeOut', 'easeIn'] }} />
        );
      })}
      <motion.div className="welcome-card" initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.4, ease: [0.32, 0.72, 0, 1] }}>
        <span className="badge purple"><PartyPopper size={34} aria-hidden /></span>
        <h1>Good luck{name ? `, ${name}` : ''}!</h1>
        <p>You showed up for yourself today. That is a great start.</p>
      </motion.div>
    </motion.div>
  );
}

/** Press and hold to confirm. A short confetti burst plays before continuing. */
export function HoldButton({ label, onDone, busy, name }) {
  const [holding, setHolding] = useState(false);
  const [party, setParty] = useState(false);
  const timer = useRef(0);
  const later = useRef(0);
  const start = () => {
    if (busy || holding || party) return;
    setHolding(true);
    timer.current = setTimeout(() => {
      setHolding(false); setParty(true); navigator.vibrate?.([30, 60, 30]);
      // Long enough to read, then it continues on its own.
      later.current = setTimeout(async () => { if ((await onDone()) === false) setParty(false); }, 3200);
    }, 1400);
  };
  const stop = () => { clearTimeout(timer.current); setHolding(false); };
  useEffect(() => () => { clearTimeout(timer.current); clearTimeout(later.current); }, []);
  const isKey = (e) => e.key === ' ' || e.key === 'Enter';
  return (
    <div>
    {party && createPortal(<Welcome name={name} />, document.querySelector('.phone'))}
    <button type="button" className={`btn hold ${holding ? 'holding' : ''}`} disabled={busy} onPointerDown={start} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop}
      onKeyDown={(e) => { if (isKey(e)) { e.preventDefault(); if (!e.repeat) start(); } }} onKeyUp={(e) => isKey(e) && stop()} onBlur={stop} onContextMenu={(e) => e.preventDefault()}>
      <i aria-hidden />
      <span>{busy ? <span className="spinner" /> : party ? 'You did it!' : holding ? 'Keep holding' : label}</span>
    </button>
    </div>
  );
}