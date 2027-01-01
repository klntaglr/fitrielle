import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUp, ShieldCheck } from 'lucide-react';
import { isTrackingOnly } from '../lib';
import { Banner, reducedMotion } from './ui';

// Demo coach: keyword rules, not AI. The first match wins, so safety rules stay on top.
// [pattern, replies, kind]. kind "plan" is not answered for tracking-only users.
const rules = [
  [/suicid|kill myself|want to die|end my life|self.?harm|hurt(ing)? myself|magpakamatay|gusto ko (nang )?mamatay/i, ['I’m really glad you told me. You deserve support from a real person right now. In the Philippines, you can call the NCMH Crisis Hotline at 1553, or 911 if you are in danger. Please also reach out to someone you trust and stay with them.']],
  [/chest pain|faint|dizz|short of breath|can.?t breathe|nahihilo/i, ['Please stop exercising now. Chest pain, fainting or unusual shortness of breath needs medical help right away. Call 911 or go to the nearest emergency room.']],
  [/starv|purg|vomit|throw(ing)? up|laxative|diet pill|not eat|stop eating|skip(ping)? meals|binge|fasting/i, ['That sounds hard, and you don’t have to handle it alone. Please talk with a doctor or someone you trust soon. I can’t give diet tips for this.']],
  [/pregnan|breastfeed|medication|medicine|diabet|blood pressure|heart|injur|pain|hurts/i, ['This is one for your doctor, who knows your health. Please check with them before changing your food or exercise.']],
  [/unmotiv|lazy|tired of|give up|tamad/i, ['That happens to everyone. Try just five minutes today, and stop there if you like.', 'Motivation comes and goes. Pick the easiest version of your habit today.']],
  [/missed|skipped|fell off|restart/i, ['Welcome back! No need to make up for it. Just pick up with your next session.', 'One missed day does not undo your effort. Today is a fresh start.']],
  [/stress|sad|anxious|bad day/i, ['I’m sorry today feels heavy. A short walk or a few slow breaths may help. Talking to someone you trust helps too.']],
  [/sleep|tired|puyat|rest/i, ['Rest is part of progress. Aim for a regular bedtime and dim your screen a little earlier.', 'If you feel worn out, a lighter session or a rest day is a good choice.']],
  [/water|drink|thirst/i, ['Keep a bottle nearby and take a few sips often. Your Home screen has your water goal.']],
  [/weight|scale|plateau|stuck|not moving/i, ['Pauses are normal. Look at sleep, water and how your habits feel over a few weeks, not a single day.'], 'plan'],
  [/eat|food|meal|protein|hungry|snack|rice/i, ['Try building a plate with some protein, vegetables and rice or sweet potato. Open My plan for meal ideas.', 'Eggs, tofu, fish and mung beans are friendly protein choices. The Foods tab has more.'], 'plan'],
  [/workout|exercise|walk|gym|steps|run/i, ['Start where it feels comfortable. A steady walk counts. Your week is in My plan.', 'Warm up for a few minutes, and keep a pace where you can still talk.'], 'plan'],
  [/thank|salamat/i, ['You’re welcome. I’m cheering for you.']],
  [/^\s*(hi|hello|hey|good (morning|afternoon|evening))\b/i, ['Hi! How are you feeling today?']],
];
const chips = ['I feel unmotivated', 'I missed a few days', 'My weight is not moving', 'What should I eat?', 'I slept badly', 'Workout tips'];

export function Coach({ app }) {
  const { profile } = app.account;
  const [chat, setChat] = useState([{ me: false, text: `Hi${profile.name ? `, ${profile.name}` : ''}! Ask me about habits, food, rest or workouts.` }]);
  const [text, setText] = useState('');
  const [typing, setTyping] = useState(false);
  const timer = useRef(0);
  const end = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (chat.length > 1) end.current?.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' }); }, [chat, typing]);
  const send = (message) => {
    const q = message.trim();
    if (!q || typing) return;
    const rule = rules.find(([re]) => re.test(q));
    const replies = !rule ? ['I’m a demo, so I can only answer simple questions. Try one of the suggestions below.']
      : rule[2] === 'plan' && isTrackingOnly(profile) ? ['Your doctor or dietitian is the best guide for this. I can still help with rest and motivation.'] : rule[1];
    setChat((c) => [...c, { me: true, text: q }]);
    setText('');
    setTyping(true);
    timer.current = setTimeout(() => { setTyping(false); setChat((c) => [...c, { me: false, text: replies[c.length % replies.length] }]); }, 700);
  };
  return (<>
    <Banner tone="peach" icon={ShieldCheck} title="Not medical advice">This is a demo coach, not a live AI. Please ask a doctor about health concerns.</Banner>
    <div className="chat" role="log" aria-label="Chat with your coach">
      {chat.map((m, i) => <motion.p key={i} className={m.me ? 'me' : ''} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>{m.text}</motion.p>)}
      {typing && <p className="typing" aria-label="Coach is typing"><i /><i /><i /></p>}
    </div>
    <div className="composer" ref={end}>
      <div className="chips">{chips.map((c) => <button type="button" key={c} onClick={() => send(c)}>{c}</button>)}</div>
      <div className="ask">
        <input aria-label="Message your coach" placeholder="Type a message" maxLength={200} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && send(text)} />
        <button type="button" aria-label="Send" disabled={!text.trim() || typing} onClick={() => send(text)}><ArrowUp size={20} aria-hidden /></button>
      </div>
    </div>
  </>);
}