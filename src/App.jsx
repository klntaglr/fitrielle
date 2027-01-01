// App state (in memory only) and tab navigation
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'framer-motion';
import { AlertCircle, Bell, CheckCircle2, Plus } from 'lucide-react';
import { api, dateKey, demoWeighIns, sortByDate } from './lib';
import { LogSheet } from './components/ui';
import { Onboarding } from './pages/Onboarding';
import { Home } from './pages/Home';
import { Progress } from './pages/Progress';
import { Foods } from './pages/Foods';
import { Settings } from './pages/Settings';

const defaults = { out: false, theme: 'purple', mode: 'light', glasses: 0, cheatDay: 6, cheatUsed: false, done: [], favorites: [], adjust: 0, synced: false, waist: [], photos: [], reminder: { on: true, time: '07:00' }, units: { weight: 'kg', height: 'cm' } };

const KEY = 'fit-v1';
// Older saves used theme 'light' or 'dim'. Those are modes now, and purple is the default color.
const readPrefs = (saved) => {
  const p = { ...defaults, ...saved };
  if (p.theme === 'light' || p.theme === 'dim') return { ...p, mode: p.theme, theme: 'purple' };
  return p;
};
const week = () => { const d = new Date(); d.setDate(d.getDate() - d.getDay()); return dateKey(d); };
function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const prefs = readPrefs(s.prefs);
    if (s.day !== dateKey()) prefs.glasses = 0;
    if (s.week !== week()) prefs.cheatUsed = false;
    return { account: s.account ?? null, prefs };
  } catch { return { account: null, prefs: defaults }; }
}

function useAppState() {
  const [account, setAccount] = useState(() => load().account);
  const [prefs, setPrefs] = useState(() => load().prefs);
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify({ account, prefs, day: dateKey(), week: week() })); } catch { /* storage full or blocked */ } }, [account, prefs]);
  useEffect(() => { Object.assign(document.documentElement.dataset, { theme: prefs.theme, mode: prefs.mode }); }, [prefs.theme, prefs.mode]);
  const [toast, setToast] = useState(null);
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  const notify = (text, undo, type = 'success', title) => setToast({ id: Date.now() + Math.random(), text, undo, type, title });
  const [held, setHeld] = useState(false);
  const [preview, setPreview] = useState([]); // banner preview from Settings, never saved
  useEffect(() => {
    if (!toast || held) return;
    const timer = setTimeout(() => setToast(null), toast.type === 'error' ? 8000 : 5000);
    return () => clearTimeout(timer);
  }, [toast, held]);

  /** One save at a time. Returns false and shows a toast when it fails. */
  const attempt = async (job) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(true);
    try { await job(); return true; }
    catch (e) { notify(e.message, undefined, 'error'); return false; }
    finally { lock.current = false; setBusy(false); }
  };
  const write = async (next) => {
    const weighIns = await api.saveWeighIns(sortByDate(next));
    setAccount((a) => ({ ...a, weighIns }));
  };
  const change = (next, message) => attempt(async () => {
    const before = account.weighIns;
    await write(next);
    notify(message, () => attempt(async () => { await write(before); notify('Restored for you.'); }));
  });
  const pref = (key) => (value) => setPrefs((p) => ({ ...p, [key]: value }));
  // Saves a preference and confirms it. Silent during onboarding.
  const said = (key, text) => (value) => { pref(key)(value); if (account) notify(text); };

  return {
    ...prefs, account, toast, setToast, busy, notify,
    setTheme: said('theme', 'Color saved.'), setMode: said('mode', 'Mode saved.'), preview, setPreview, held, setHeld, setSynced: said('synced', 'Step sync updated.'), setAdjust: said('adjust', 'Plan adjusted.'), setWaist: pref('waist'), setPhotos: pref('photos'), setDone: pref('done'), setFavorites: said('favorites', 'Favorites updated.'),
    // Prototype only: fills the app with sample history so every screen can be previewed.
    loadSample: () => {
      const ago = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return dateKey(d); };
      const now = sortByDate(account.weighIns).at(-1)?.kg ?? 65;
      const demo = demoWeighIns();
      const shift = now - demo.at(-1).kg;
      const weighIns = [...demo, { id: 'demo-a', date: ago(3), kg: 64.7 }, { id: 'demo-b', date: ago(0), kg: 64.4 }]
        .map((w) => ({ ...w, kg: Math.round((w.kg + shift) * 10) / 10 }));
      setAccount((x) => ({ ...x, weighIns: sortByDate(weighIns) }));
      setPrefs((p) => ({ ...p, done: [1, 2, 4, 8, 11, 16, 19].map(ago), glasses: 3 }));
      notify('Sample data loaded.');
    },
    restore: (text) => {
      try {
        const s = JSON.parse(text);
        if (!s.account?.profile || !Array.isArray(s.account.weighIns)) throw new Error();
        setAccount(s.account); setPrefs(readPrefs(s.prefs)); notify('Your backup is restored.', undefined, 'info');
      } catch { notify('That file is not a valid backup.', undefined, 'error'); }
    }, setGlasses: said('glasses', 'Water saved.'), setCheatDay: said('cheatDay', 'Cheat day saved.'), setCheatUsed: pref('cheatUsed'), setReminder: said('reminder', 'Reminder saved.'), setUnits: said('units', 'Units saved.'),
    start: (next) => attempt(async () => setAccount(await api.createAccount(next))),
    logWeight: (kg, date = dateKey(), id) => change([...account.weighIns.filter((w) => w.date !== date && w.id !== id), { id: id ?? `w-${Date.now()}`, date, kg }], 'Saved. Nice job showing up!'),
    deleteWeighIn: (id) => change(account.weighIns.filter((w) => w.id !== id), 'Entry removed.'),
    saveProfile: (profile) => attempt(async () => { const saved = await api.saveProfile(profile); setAccount((a) => ({ ...a, profile: saved })); notify('Your profile is updated.'); }),
    logOut: () => { pref('out')(true); notify('You are logged out.', undefined, 'info'); },
    logIn: () => { pref('out')(false); notify('Welcome back!'); },
    resetData: () => attempt(async () => {
      await api.saveWeighIns([]);
      setAccount((a) => ({ ...a, weighIns: [] }));
      setPrefs((p) => ({ ...p, done: [], waist: [], photos: [], favorites: [], glasses: 0, adjust: 0, cheatUsed: false }));
      notify('Your data is cleared.');
    }),
    reset: () => attempt(async () => { await api.reset(); setAccount(null); setPrefs(defaults); notify('Fresh start, all set!'); }),
  };
}

// Solid (filled) tab icons. Lucide is outline only, so these four are drawn here.
const solid = (children) => () => <svg width="26" height="26" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{children}</svg>;
const HomeIcon = solid(<path d="M10.7 2.7a2 2 0 0 1 2.6 0l7 6c.4.4.7.9.7 1.5V19a2.5 2.5 0 0 1-2.500 2.5H15.500V16a2 2 0 0 0-2-2h-3a2 2 0 0 0-2 2v5.500H5.500A2.500 2.500 0 0 1 3 19v-8.800c0-.6.3-1.100.7-1.5z" />);
const DumbbellIcon = solid(<><rect x="5" y="5" width="4" height="14" rx="1.8" /><rect x="15" y="5" width="4" height="14" rx="1.8" /><rect x="1.5" y="8" width="2.8" height="8" rx="1.4" /><rect x="19.7" y="8" width="2.8" height="8" rx="1.4" /><rect x="8" y="10.5" width="8" height="3" /></>);
const AvocadoIcon = solid(<path fillRule="evenodd" d="M12 1.800c2.600 0 3.900 2.300 4.700 4.800.9 2.700 3.300 4.500 3.300 8.100a8 8 0 0 1-16 0c0-3.600 2.400-5.400 3.300-8.100.8-2.500 2.100-4.800 4.700-4.800zm0 9.400a3.600 3.600 0 1 0 0 7.200 3.600 3.600 0 0 0 0-7.200z" />);
const GearIcon = solid(<g fill="none" stroke="currentColor"><circle cx="12" cy="12" r="5.6" strokeWidth="4.6" /><circle cx="12" cy="12" r="8.8" strokeWidth="3" strokeDasharray="3.5 3.41" strokeDashoffset="1.75" /></g>);
const tabs = [['home', 'Home', HomeIcon], ['progress', 'Progress', DumbbellIcon], null, ['foods', 'Foods', AvocadoIcon], ['settings', 'Settings', GearIcon]];

function Main({ app }) {
  const [tab, setTab] = useState('home');
  const [log, setLog] = useState(false);
  const Screen = { home: Home, progress: Progress, foods: Foods, settings: Settings }[tab];
  return (<>
    <AnimatePresence mode="wait">
      <motion.main key={tab} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.14 }} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Screen app={app} goHome={() => setTab('home')} goSettings={() => setTab('settings')} openLog={() => setLog(true)} />
      </motion.main>
    </AnimatePresence>
    <nav className="nav">
      {tabs.map((item) => {
        if (!item) return <button type="button" key="add" className="add" aria-label="Log weight" onClick={() => setLog(true)}><Plus size={26} aria-hidden /></button>;
        const [id, label, Icon] = item;
        return <button type="button" key={id} className={id === tab ? 'on' : ''} aria-label={label} aria-current={id === tab ? 'page' : undefined} onClick={() => setTab(id)}>
          {id === tab && <motion.span className="lens" layoutId="lens" transition={{ type: 'spring', stiffness: 420, damping: 32 }} />}
          <Icon />
        </button>;
      })}
    </nav>
    <LogSheet app={app} open={log} onClose={() => setLog(false)} />
  </>);
}

export function App() {
  const app = useAppState();
  return (
    <MotionConfig reducedMotion="user">
      <div className="phone">
        {app.account && app.out ? (
          <div className="screen signed-out">
            <span className="round avatar">{(app.account.profile.name || 'U')[0].toUpperCase()}</span>
            <h1>Welcome back{app.account.profile.name ? `, ${app.account.profile.name}` : ''}</h1>
            <button type="button" className="btn" onClick={app.logIn}>Log in</button>
          </div>
        ) : app.account ? <Main app={app} /> : <Onboarding units={app.units} setUnits={app.setUnits} onStart={app.start} notify={app.notify} busy={app.busy} />}
        <div aria-live="polite">
          <AnimatePresence>
            {app.toast && (
              <motion.div key={app.toast.id} className={`toast ${app.toast.type}`} initial={{ opacity: 0, y: -60, scale: 0.9 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -40 }}
                transition={{ type: 'spring', stiffness: 420, damping: 30 }} drag="y" onPointerDown={() => app.setHeld(true)} onPointerUp={() => app.setHeld(false)} onPointerCancel={() => app.setHeld(false)} onPointerLeave={() => app.setHeld(false)} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.8, bottom: 0.1 }}
                onDragEnd={(_, info) => info.offset.y < -24 && app.setToast(null)}>
                <span className="badge">{['error', 'warn'].includes(app.toast.type) ? <AlertCircle size={20} aria-hidden /> : app.toast.type === 'reminder' ? <Bell size={20} aria-hidden /> : <CheckCircle2 size={20} aria-hidden />}</span>
                <span className="grow"><strong>{app.toast.title ?? { error: 'Not saved yet', warn: 'Almost there' }[app.toast.type] ?? 'All good'}</strong>{app.toast.text}</span>
                {app.toast.undo && <button type="button" className="text-btn" onClick={() => { app.setToast(null); app.toast.undo(); }}>Undo</button>}
                <i key={String(app.held)} className="timer" style={{ animationDuration: app.toast.type === 'error' ? '8s' : '5s', animationPlayState: app.held ? 'paused' : 'running' }} aria-hidden />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </MotionConfig>
  );
}