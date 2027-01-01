import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { isTrackingOnly, short, dateKey } from '../lib';
import { since, streak } from '../plan';
import { Camera, Check, Download, Upload, Lock, ImageUp, Plus, Ruler as RulerIcon, ShieldCheck, Trash2, X } from 'lucide-react';
import { Banner, MonthChips, Ruler, Sheet, TabPane } from './ui';

const shrink = async (file) => {
  const img = await createImageBitmap(file);
  const scale = Math.min(1, 480 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = img.width * scale; c.height = img.height * scale;
  c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', 0.7);
};

export function Tracker({ app }) {
  const { profile, weighIns } = app.account;
  const [waist, setWaist] = useState(80);
  const [sheet, setSheet] = useState(null); // 'waist' or 'photo'
  const [view, setView] = useState(null);
  const [filter, setFilter] = useState('all');
  const [sure, setSure] = useState(false);
  const [loading, setLoading] = useState(false);
  const weeks = streak(app.done);
  const workouts = app.done.length;
  // [name, how far, target]
  const goals = [['First check-in', weighIns.length, 1, '1st', 'check-in'], ['4 check-ins', weighIns.length, 4, '4', 'check-ins'], ['5 workouts', workouts, 5, '5', 'workouts'], ['20 workouts', workouts, 20, '20', 'workouts'], ['4-week streak', weeks, 4, '4 wk', 'streak']];
  const earned = goals.filter(([, n, of]) => n >= of).length;
  const nextGoal = goals.find(([, n, of]) => n < of);
  const last = app.waist.at(-1);
  const delta = app.waist.length > 1 ? Math.round((last.cm - app.waist[0].cm) * 10) / 10 : null;
  const key = (p) => p.id ?? p.src;
  const monthOf = (p) => p.date.slice(0, 7);
  // One photo per month: the newest one wins, including for older saved data.
  const gallery = Object.values(Object.fromEntries(app.photos.map((p) => [monthOf(p), p]))).sort((a, b) => b.date.localeCompare(a.date));
  const shot = gallery.find((p) => key(p) === view);
  const thisMonth = dateKey().slice(0, 7);
  const hasThisMonth = gallery.some((p) => monthOf(p) === thisMonth);
  const picked = gallery.some((p) => monthOf(p) === filter) ? filter : 'all';
  const shownShots = picked === 'all' ? gallery : gallery.filter((p) => monthOf(p) === picked);
  const monthLong = (date) => new Date(`${date}T00:00`).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  const open = (p) => { setSure(false); setView(key(p)); };
  const openWaist = () => { setWaist(last?.cm ?? 80); setSheet('waist'); };
  const saveWaist = () => {
    const before = app.waist;
    app.setWaist([...before.filter((w) => w.date !== dateKey()), { date: dateKey(), cm: waist }]);
    setSheet(null);
    app.notify('Waist saved. Nice job showing up!', () => app.setWaist(before));
  };
  const removeShot = () => {
    if (!sure) return setSure(true);
    const before = app.photos;
    app.setPhotos(before.filter((p) => monthOf(p) !== monthOf(shot)));
    setView(null);
    app.notify('Photo deleted.', () => app.setPhotos(before));
  };
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setView(null);
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, []);
  // replace: the photo being changed. Without it, the new photo is for this month.
  const addPhoto = async (e, replace) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    setLoading(true);
    try {
      const date = replace?.date ?? dateKey();
      const next = { id: Date.now(), date, src: await shrink(file) };
      const before = app.photos;
      app.setPhotos([...before.filter((p) => monthOf(p) !== date.slice(0, 7)), next].sort((a, b) => a.date.localeCompare(b.date)).slice(-12));
      setSheet(null);
      if (replace) setView(next.id);
      app.notify(replace ? 'Photo changed.' : 'Photo added. Tap it to view.', replace ? () => { app.setPhotos(before); setView(null); } : undefined);
    } catch {
      app.notify('That photo could not be opened. Please try another.', undefined, 'error');
    } finally { setLoading(false); }
  };
  return (<>
    <div className="card miles">
      <div className="split"><h2>Milestones</h2><span className="label">{earned} of {goals.length} done</span></div>
      <ul>{goals.map(([name, n, of, top, unit]) => <li key={name} className={n >= of ? 'got' : name === nextGoal?.[0] ? 'next' : ''}>
        <span aria-hidden>{n >= of ? <Check size={14} strokeWidth={3.5} /> : <Lock size={12} />}</span>
        <strong aria-hidden>{top}</strong><small aria-hidden>{unit}</small>
        <i className="sr">{name}, {n >= of ? 'done' : `${n} of ${of}`}</i>
      </li>)}</ul>
      {nextGoal && <div className="up-next">
        <div className="split"><strong>Next: {nextGoal[0]}</strong><span className="label">{nextGoal[1]} of {nextGoal[2]}</span></div>
        <span className="meter" aria-hidden><i style={{ width: `${(nextGoal[1] / nextGoal[2]) * 100}%` }} /></span>
      </div>}
    </div>
    {!isTrackingOnly(profile) && <>
      <div className="card panel">
        <div className="panel-head"><span className="badge purple"><RulerIcon size={20} aria-hidden /></span><div className="grow"><h2>Waist</h2><p className="note">Beyond the scale.</p></div>
          <button type="button" className="mark" onClick={openWaist}>{last ? 'Update' : 'Add'}</button></div>
        {last && <div className="split stat"><span className="big">{last.cm}<small>cm</small></span><span className="label">{delta === null ? short(last.date) : `${delta > 0 ? '+' : ''}${delta} cm since ${short(app.waist[0].date)}`}</span></div>}
        {app.waist.length > 1 && <div>{app.waist.slice(-3).reverse().map((w) => <div className="line" key={w.date}><span>{short(w.date)}</span><strong>{w.cm} cm</strong></div>)}</div>}
      </div>
      <div className="card panel">
        <div className="panel-head"><span className="badge purple"><Camera size={20} aria-hidden /></span><div className="grow"><h2>Photos</h2><p className="note">One a month, optional. Saved on this device.</p></div></div>
        {gallery.length > 1 && <MonthChips all keys={gallery.map(monthOf)} value={picked} onChange={setFilter} />}
        <TabPane key={picked} className={`gallery ${picked === 'all' ? '' : 'single'}`}>
          {picked === 'all' && !hasThisMonth && <button type="button" className="add-shot" onClick={() => setSheet('photo')}><Plus size={24} aria-hidden /><span>Add this month</span></button>}
          {shownShots.map((p) => <button type="button" className="shot" key={key(p)} aria-label={`View ${monthLong(p.date)} photo`} onClick={() => open(p)}>
            <motion.img layoutId={`shot-${key(p)}`} src={p.src} alt="" /><span><strong>{monthLong(p.date).split(' ')[0]}</strong><small>{short(p.date)}</small></span></button>)}
        </TabPane>
        {hasThisMonth && <p className="note center">This month is done. Tap it to change or delete.</p>}
      </div>
    </>}
    <Sheet open={sheet === 'waist'} title="Waist today" onClose={() => setSheet(null)}>
      <Ruler label="Waist" value={waist} min={40} max={200} step={0.5} unit="cm" onChange={setWaist} />
      <div className="sheet-foot"><button type="button" className="btn" onClick={saveWaist}>Save waist</button></div>
    </Sheet>
    <Sheet open={sheet === 'photo'} title="This month’s photo" onClose={() => setSheet(null)}>
      <p>This is optional. One photo a month is enough.</p>
      <Banner tone="purple" icon={ShieldCheck} title="Keep it covered">Please wear comfortable clothes. Do not upload nude or very revealing photos.</Banner>
      <p className="note">The newest 12 months are kept, on this device. A data backup also includes them.</p>
      <label className="btn file-btn">{loading ? <span className="spinner" aria-label="Adding photo" /> : 'Choose photo'}<input type="file" accept="image/*" className="sr" disabled={loading} onChange={(e) => addPhoto(e)} /></label>
    </Sheet>
    {document.querySelector('.phone') && createPortal(<AnimatePresence>
      {shot && <motion.div key="viewer" className="viewer" role="dialog" aria-modal="true" aria-label={`${monthLong(shot.date)} photo`} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
        <header><div><strong>{monthLong(shot.date)}</strong><small>Added {short(shot.date)}</small></div>
          <button type="button" aria-label="Close photo" autoFocus onClick={() => setView(null)}><X size={20} aria-hidden /></button></header>
        <div className="stage"><motion.img layoutId={`shot-${key(shot)}`} src={shot.src} alt={`Progress on ${short(shot.date)}`} /></div>
        <footer>
          <label>{loading ? <span className="spinner" aria-label="Changing photo" /> : <><ImageUp size={18} aria-hidden />Change</>}<input type="file" accept="image/*" className="sr" disabled={loading} onChange={(e) => addPhoto(e, shot)} /></label>
          <button type="button" className={sure ? 'sure' : ''} onClick={removeShot}><Trash2 size={18} aria-hidden />{sure ? 'Tap to confirm' : 'Delete'}</button>
        </footer>
      </motion.div>}
    </AnimatePresence>, document.querySelector('.phone'))}
  </>);
}

export function Backup({ app }) {
  const save = () => {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([localStorage.getItem('fit-v1')], { type: 'application/json' }));
    a.download = `fitness-backup-${dateKey()}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    app.notify('Backup downloaded.');
  };
  const load = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (file) app.restore(await file.text());
  };
  return (<div className="group">
    <button type="button" onClick={save}><span className="badge purple"><Download size={20} aria-hidden /></span><span className="grow">Export my data</span></button>
    <label className="import"><span className="badge purple"><Upload size={20} aria-hidden /></span><span className="grow">Import a backup</span><input type="file" accept="application/json" hidden onChange={load} /></label>
  </div>);
}