import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';

const MIN_ACTIVITY_MINUTES = 2;
const CATEGORIES = ['Walking', 'Running', 'Cycling', 'Strength', 'Yoga', 'Sports', 'Other'];
const STORAGE_KEY = 'fitstreak-judge-v1';
const todayKey = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
const shiftKey = (key, amount) => { const [y,m,d]=key.split('-').map(Number); const date=new Date(y,m-1,d); date.setDate(date.getDate()+amount); return todayKey(date); };
const emptyDraft = () => ({date:todayKey(),category:'Walking',duration:'',energy:'3',note:''});

function readSaved() {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const legacyMode=['light','dark','system'].includes(value.theme)?value.theme:'dark';
    return {activities:Array.isArray(value.activities)?value.activities:[], goal:Number.isInteger(value.goal)&&value.goal>0?value.goal:150, theme:{scheme:value.theme?.scheme==='amber'?'amber':'blue',mode:value.theme?.mode||legacyMode}};
  } catch { return {activities:[],goal:150,theme:{scheme:'blue',mode:'dark'}}; }
}
function StreakHero({activities,goal,minutes}) {
  const end=todayKey(); const chain=Array.from({length:14},(_,i)=>{const date=shiftKey(end,i-13);return {date,minutes:activities.filter(a=>a.date===date).reduce((n,a)=>n+a.duration,0)}});
  const active=new Set(activities.map(a=>a.date)); let streak=0; let offset=active.has(end)?0:1; while(active.has(shiftKey(end,-offset))){streak++;offset++;}
  const start=chain[0].date; const label=k=>new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric'}).format(new Date(`${k}T12:00:00`));
  return <section className="streak-hero"><div className="hero-top"><div><p className="eyebrow">YOUR MOVEMENT OVERVIEW</p><h2>Keep the chain<br/>moving.</h2><p>Small sessions add up. Here’s where you’re at this week.</p><small>{label(start)} — {label(end)}</small></div><button className="primary" onClick={()=>window.dispatchEvent(new Event('fitstreak-add'))}>＋ Add activity</button></div><div className="chain-panel"><div className="chain-days"><div className="chain-heading"><b>♨ &nbsp;Recent rhythm</b><span>Last 14 days</span></div><div className="chain-grid">{chain.map((day,i)=><div className="chain-day" key={day.date}><b>{new Intl.DateTimeFormat('en',{weekday:'short'}).format(new Date(`${day.date}T12:00:00`)).slice(0,2).toUpperCase()}</b><i className={day.minutes?`active intensity-${day.minutes>=60?4:day.minutes>=45?3:day.minutes>=25?2:1}`:''} data-today={i===13}/></div>)}</div><p>Filled circles mark days you moved. Today is outlined.</p></div><div className="streak-number"><strong>{streak}</strong><b>day streak</b></div><div className="hero-goal"><div><span>Weekly goal</span><b>{Math.min(100,Math.round(minutes/goal*100))}%</b></div><div className="progress"><i style={{width:`${Math.min(100,minutes/goal*100)}%`}}/></div><small>{minutes} of {goal} minutes</small></div></div></section>;

function useLocalDay() {
  const [day, setDay] = useState(todayKey);
  useEffect(() => {
    const refresh = () => setDay(todayKey());
    const midnight = new Date();
    midnight.setHours(24, 0, 0, 0);
    const timeout = window.setTimeout(refresh, midnight.getTime() - Date.now() + 1);
    window.addEventListener('focus', refresh);
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener('focus', refresh);
    };
  }, [day]);
  return day;
}

function useActivityReminder(day, latestDate, enabled) {
  useEffect(() => {
    const firstVisitKey = STORAGE_KEY + '-first-visit';
    const reminderKey = STORAGE_KEY + '-last-reminder';
    const firstVisit = localStorage.getItem(firstVisitKey) || day;
    if (!localStorage.getItem(firstVisitKey)) localStorage.setItem(firstVisitKey, firstVisit);
    function remind() {
      if (!enabled || document.hidden || localStorage.getItem(reminderKey) === day) return;
      const gap = calendarGap(latestDate || firstVisit, day);
      if (gap < 1) return;
      const message = latestDate
        ? (gap === 1 ? 'Your last activity was yesterday.' : `Your last activity was ${gap} days ago.`)
        : 'Your activity log is still empty.';
      localStorage.setItem(reminderKey, day);
      window.alert(message + ' Have a session to add? Open Add activity to log it.');
    }
    remind();
    document.addEventListener('visibilitychange', remind);
    return () => document.removeEventListener('visibilitychange', remind);
  }, [day, latestDate, enabled]);
}
function weekEntries(entries) { const end=todayKey(),start=shiftKey(end,-6); return entries.filter(a=>a.date>=start&&a.date<=end); }
function getSmartAlerts({activityCount,since,minutes,goal}) {
  let activityMessage;
  if (!activityCount) activityMessage='Start whenever you’re ready. Any movement counts.';
  else if (since===0) activityMessage='You logged activity today. Nice work showing up.';
  else if (since>=3) activityMessage=`It’s been ${since} days since your last activity. Log your next session whenever it fits your day.`;
  else activityMessage='Your recent movement is recorded. Log again whenever it fits your day.';

  const remaining=Math.max(0,goal-minutes);
  const goalMessage=remaining===0
    ? `You reached your weekly goal: ${minutes} of ${goal} minutes. Great work.`
    : remaining<=30
      ? `${remaining} ${remaining === 1 ? 'minute' : 'minutes'} to go. A ${Math.max(MIN_ACTIVITY_MINUTES, remaining)}-minute session would reach your goal.`
      : `${remaining} minutes to go. A 30-minute session would leave ${remaining-30} minutes.`;

  return [activityMessage,goalMessage];
}
function MilestonePanel({activities,activeDays,minutes,goal}) {
  const badges=[
    {title:'First move',detail:'Log your first activity',earned:activities.length>0},
    {title:'Three-day rhythm',detail:'Move on 3 days in the last 7',earned:activeDays>=3},
    {title:'Weekly goal',detail:`Reach ${goal} active minutes`,earned:minutes>=goal},
  ];
  const earnedCount=badges.filter(badge=>badge.earned).length;
  return <article className="panel milestone-panel"><div className="panel-head"><div><span className="eyebrow">MILESTONES</span><h3>Your progress, celebrated</h3></div><span className="muted">{earnedCount} of {badges.length}</span></div><div className="badge-list">{badges.map(badge=><div className={`badge-item ${badge.earned?'earned':'locked'}`} key={badge.title}><span className="badge-mark" aria-hidden="true">{badge.earned?'✓':'·'}</span><div><b>{badge.title}</b><small>{badge.detail}</small></div><span className="badge-state">{badge.earned?'Earned':'To earn'}</span></div>)}</div></article>;
}
const TIMER_STORAGE_KEY='fitstreak-timer-v1';
const MAX_TIMER_MS=600*60_000;
const emptyTimer=()=>({status:'idle',elapsedMs:0,startedAt:null,category:CATEGORIES[0]});
function readTimer() {
  try {
    const saved=JSON.parse(localStorage.getItem(TIMER_STORAGE_KEY)||'null');
    if(!saved||!['running','paused'].includes(saved.status))return emptyTimer();
    return {status:'paused',elapsedMs:Number.isFinite(saved.elapsedMs)?Math.max(0,saved.elapsedMs):0,startedAt:null,category:CATEGORIES.includes(saved.category)?saved.category:CATEGORIES[0]};
  } catch { return emptyTimer(); }
}
function ActivityTimer({onReview}) {
  const [timer,setTimer]=useState(readTimer);
  useEffect(()=>{localStorage.setItem(TIMER_STORAGE_KEY,JSON.stringify(timer))},[timer]);
  useEffect(()=>{
    if(timer.status!=='running')return;
    const interval=window.setInterval(()=>setTimer(current=>{
      if(current.status!=='running')return current;
      const now=Date.now();
      const nextElapsed=Math.min(MAX_TIMER_MS,current.elapsedMs+Math.max(0,now-current.startedAt));
      return nextElapsed>=MAX_TIMER_MS?{...current,status:'paused',elapsedMs:MAX_TIMER_MS,startedAt:null}:{...current,elapsedMs:nextElapsed,startedAt:now};
    }),1000);
    return ()=>window.clearInterval(interval);
  },[timer.status]);
  const elapsedMs=timer.elapsedMs+(timer.status==='running'&&timer.startedAt?Math.max(0,Date.now()-timer.startedAt):0);
  const totalSeconds=Math.floor(elapsedMs/1000);
  const displayTime=`${String(Math.floor(totalSeconds/60)).padStart(2,'0')}:${String(totalSeconds%60).padStart(2,'0')}`;
  const pause=()=>setTimer(current=>({...current,status:'paused',elapsedMs:current.elapsedMs+Math.max(0,Date.now()-current.startedAt),startedAt:null}));
  const start=()=>setTimer(current=>({...current,status:'running',startedAt:Date.now()}));
  const finish=()=>{
    const runningMs = timer.status === 'running' ? Math.max(0, Date.now() - timer.startedAt) : 0;
    const measuredMs = Math.min(MAX_TIMER_MS, timer.elapsedMs + runningMs);
    const minutes = Math.floor(measuredMs / 60_000);
    setTimer({...timer, status: 'paused', elapsedMs: measuredMs, startedAt: null});
    if (minutes < MIN_ACTIVITY_MINUTES) {
      window.alert(`Timer paused. Activities must last at least ${MIN_ACTIVITY_MINUTES} minutes to be logged. Select Resume to keep timing.`);
      return;
    }
    const clearTimer=()=>{const cleared=emptyTimer();localStorage.setItem(TIMER_STORAGE_KEY,JSON.stringify(cleared));setTimer(cleared)};
    onReview(timer.category,minutes,clearTimer);
  };
  function reset() {
    setTimer(emptyTimer());
  }
  return <article className="panel timer-panel"><span className="eyebrow">SESSION TIMER</span><h3>Track a session</h3><p className="muted">Finishing opens a review card. The activity is saved only after you confirm.</p><label className="timer-category">Activity<select value={timer.category} disabled={timer.status==='running'} onChange={event=>setTimer(current=>({...current,category:event.target.value}))}>{CATEGORIES.map(item=><option key={item}>{item}</option>)}</select></label><output className="timer-readout" aria-label={`Elapsed time ${displayTime}`} aria-live="off">{displayTime}</output><div className="timer-actions">{timer.status==='running'?<button type="button" className="secondary" onClick={pause}>Pause</button>:<button type="button" className="primary" onClick={start} disabled={timer.elapsedMs>=MAX_TIMER_MS}>{timer.status==='paused'?'Resume':'Start timer'}</button>}{timer.status!=='idle'&&<><button type="button" className="secondary" onClick={finish}>Review and log</button><button type="button" className="quiet" onClick={reset}>Reset</button></>}</div><p className="timer-hint" role="status">{timer.elapsedMs>=MAX_TIMER_MS?'Maximum 600-minute session reached. Review or reset the timer.':timer.status==='running'?'Timer running on this device.':timer.status==='paused'?'Timer paused and saved on this device.':'Choose an activity and start whenever you’re ready.'}</p>
  </article>;
}
function App() {
  const [data,setData]=useState(readSaved), [page,setPage]=useState('Overview'), [draft,setDraft]=useState(emptyDraft), [editing,setEditing]=useState(null), [errors,setErrors]=useState({}), [query,setQuery]=useState(''), [category,setCategory]=useState('All'), [from,setFrom]=useState(''), [to,setTo]=useState(''), [goalText,setGoalText]=useState(String(readSaved().goal)), [notice,setNotice]=useState('');
  const [reviewEntry,setReviewEntry]=useState(null);
  const reviewDialogRef=useRef(null);
  useEffect(()=>{const dialog=reviewDialogRef.current;if(!dialog)return;if(reviewEntry&&!dialog.open)dialog.showModal();else if(!reviewEntry&&dialog.open)dialog.close()},[reviewEntry]);
  useEffect(()=>{const add=()=>{setDraft(emptyDraft());setEditing(null);setPage('Add activity')};window.addEventListener('fitstreak-add',add);return()=>window.removeEventListener('fitstreak-add',add)},[]);
  useEffect(()=>{localStorage.setItem(STORAGE_KEY,JSON.stringify(data));const root=document.documentElement;root.dataset.scheme=data.theme.scheme;root.dataset.mode=data.theme.mode;root.dataset.theme=data.theme.mode==='system'?(window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):data.theme.mode;},[data]);
  const week=useMemo(()=>weekEntries(data.activities),[data.activities]);
  const day = useLocalDay();
  const week=useMemo(()=>weekEntries(data.activities,day),[data.activities,day]);
  const minutes=week.reduce((sum,a)=>sum+a.duration,0),activeDays=new Set(week.map(a=>a.date)).size,percent=Math.round(minutes/data.goal*100);
  const suggestedMinutes=Math.min(30,Math.max(MIN_ACTIVITY_MINUTES,data.goal-minutes));
  const byCategory=Object.entries(week.reduce((acc,a)=>({...acc,[a.category]:(acc[a.category]||0)+a.duration}),{})).sort((a,b)=>b[1]-a[1]);
  const days=Array.from({length:7},(_,i)=>shiftKey(todayKey(),i-6));
  const latest=[...data.activities].sort((a,b)=>b.date.localeCompare(a.date))[0];
  const since=latest?calendarGap(latest.date,day):null;
  useActivityReminder(day, latest?.date, page === 'Overview' && !replayOpen && !reviewEntry);
  const filtered=[...data.activities].filter(a=>(category==='All'||a.category===category)&&(!from||a.date>=from)&&(!to||a.date<=to)&&(!query||`${a.category} ${a.note}`.toLowerCase().includes(query.toLowerCase()))).sort((a,b)=>b.date.localeCompare(a.date));
  function addSampleData(){const samples=[{daysAgo:0,category:'Walking',duration:30,energy:4,note:'Easy afternoon walk'},{daysAgo:1,category:'Cycling',duration:40,energy:5,note:'Ride around the park'},{daysAgo:3,category:'Yoga',duration:25,energy:4,note:'Short stretch session'},{daysAgo:5,category:'Running',duration:35,energy:3,note:'Steady jog'}].map((a,i)=>({...a,id:`sample-${i+1}`,date:shiftKey(todayKey(),-a.daysAgo)}));setData(s=>({...s,activities:[...s.activities.filter(a=>!a.id.startsWith('sample-')),...samples]}));setNotice('Sample activities added');setTimeout(()=>setNotice(''),2500)}
  function clearSampleData(){const sampleCount=data.activities.filter(a=>a.id.startsWith('sample-')).length;if(!sampleCount){setNotice('There are no sample activities to clear');setTimeout(()=>setNotice(''),2500);return}if(!window.confirm('Clear the sample activities? Your own entries will stay.'))return;setData(s=>({...s,activities:s.activities.filter(a=>!a.id.startsWith('sample-'))}));setNotice('Sample activities cleared');setTimeout(()=>setNotice(''),2500)}
  function saveActivity(event){event.preventDefault();const e={};const date=new Date(`${draft.date}T12:00:00`);if(!draft.date||Number.isNaN(date.getTime())||draft.date>todayKey())e.date='Enter a valid date that is today or earlier.';if(!/^\d+$/.test(String(draft.duration))||+draft.duration<MIN_ACTIVITY_MINUTES||+draft.duration>600)e.duration='Enter whole minutes from ' + MIN_ACTIVITY_MINUTES + ' to 600.';if(!Number.isInteger(+draft.energy)||+draft.energy<1||+draft.energy>5)e.energy='Choose a rating from 1 to 5.';if(!CATEGORIES.includes(draft.category))e.category='Choose an activity.';if(String(draft.note).trim().length>200)e.note='Keep notes under 200 characters.';setErrors(e);if(Object.keys(e).length)return;const record={...draft,id:editing||crypto.randomUUID(),duration:+draft.duration,energy:+draft.energy,note:draft.note.trim()};reviewEntry?.clearTimer?.();setData(s=>({...s,activities:editing?s.activities.map(a=>a.id===editing?record:a):[...s.activities,record]}));setDraft(emptyDraft());setEditing(null);setReviewEntry(null);setPage('History');setNotice(editing?'Activity updated':'Activity saved');setTimeout(()=>setNotice(''),2500);}
  function editActivity(a){setDraft({...a,duration:String(a.duration)});setEditing(a.id);setErrors({});setPage('Add activity');}
  function deleteActivity(id){if(!window.confirm('Delete this activity?'))return;setData(s=>({...s,activities:s.activities.filter(a=>a.id!==id)}));}
  function saveGoal(e){e.preventDefault();if(!/^\d+$/.test(goalText)||+goalText<1||+goalText>3000){setNotice('Choose a whole number from 1 to 3,000.');return;}setData(s=>({...s,goal:+goalText}));setNotice('Weekly goal saved');setTimeout(()=>setNotice(''),2500);}
  function beginTimedActivity(activityType,duration){const next=emptyDraft();setDraft({...next,category:activityType,duration:String(duration)});setEditing(null);setErrors({});setPage('Add activity')}
  function reviewTimedActivity(activityType,duration,clearTimer){const next={...emptyDraft(),category:activityType,duration:String(duration)};setDraft(next);setErrors({});setEditing(null);setReviewEntry({...next,clearTimer});}
  function editReviewedActivity(){reviewEntry?.clearTimer?.();setReviewEntry(null);setPage('Add activity')}
  function discardReviewedActivity(){if(!window.confirm('Discard this timed activity? It has not been saved.'))return;reviewEntry?.clearTimer?.();setReviewEntry(null);setDraft(emptyDraft());}
  const Nav=()=> <nav>{[['Overview','Overview','◫'],['Activity log','History','▦'],['Weekly goal','Goal & settings','◎'],['Appearance','Appearance','◉']].map(([label,target,icon])=><button key={label} className={(page===target||page===label)?'selected':''} onClick={()=>setPage(target)}>{icon}<span>{label}</span></button>)}</nav>;
  return <div className="shell"><aside><a className="brand" onClick={()=>setPage('Overview')}><span className="brand-mark">F</span><span>fitstreak<small>MOVE A LITTLE. OFTEN.</small></span></a><Nav/><div className="aside-note"><span className="pulse"/> Your data stays on this device.</div></aside><main><header><div><p className="eyebrow">YOUR MOVEMENT, YOUR MOMENTUM</p><h1>{page}</h1></div><select aria-label="Color theme" value={data.theme} onChange={e=>setData(s=>({...s,theme:e.target.value}))}><option value="system">System theme</option><option value="light">Light theme</option><option value="dark">Dark theme</option></select></header>
  {notice&&<div className="toast" role="status">{notice}</div>}
  <dialog ref={reviewDialogRef} className="review-dialog" aria-labelledby="review-title" aria-describedby="review-description" onCancel={event=>{event.preventDefault();discardReviewedActivity()}}>{reviewEntry&&<><span className="eyebrow">SESSION COMPLETE</span><h2 id="review-title">Review your activity</h2><p id="review-description" className="muted">Check this session before adding it to your activity history.</p><dl className="review-details"><div><dt>Activity</dt><dd>{reviewEntry.category}</dd></div><div><dt>Date</dt><dd>{new Intl.DateTimeFormat('en',{weekday:'short',month:'short',day:'numeric',year:'numeric'}).format(new Date(`${reviewEntry.date}T12:00:00`))}</dd></div><div><dt>Duration</dt><dd>{reviewEntry.duration} minutes</dd></div><div><dt>Energy after activity</dt><dd>3 / 5 <small>(Okay by default)</small></dd></div></dl><p className="review-note">Energy is set to Okay by default. Choose <b>Edit details</b> if you want to change it or add a note.</p>{Object.keys(errors).length>0&&<p className="error" role="alert">Please edit the activity details to correct the highlighted fields.</p>}<div className="review-actions"><button type="button" className="quiet danger" onClick={discardReviewedActivity}>Discard session</button><button type="button" className="secondary" onClick={editReviewedActivity}>Edit details</button><button type="button" className="primary" onClick={saveActivity}>Save activity</button></div></>}</dialog>
  {page==='Overview'&&<StreakHero activities={data.activities} goal={data.goal} minutes={minutes}/>}
  {page==='Overview'&&<><section className="welcome"><div><p className="eyebrow">{new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</p><h2>Small moves add up.</h2><p>Keep showing up for yourself. Every session counts.</p></div><button className="primary" onClick={()=>{setDraft(emptyDraft());setEditing(null);setPage('Add activity')}}>＋ Log activity</button></section><section className="stats"><article><span>ACTIVE MINUTES</span><strong>{minutes}<small> min</small></strong><p>Rolling last 7 days</p></article><article><span>ACTIVE DAYS</span><strong>{activeDays}<small> / 7</small></strong><p>Days you got moving</p></article><article><span>WEEKLY GOAL</span><strong>{Math.min(percent,100)}<small>%</small></strong><p>{minutes} of {data.goal} minutes</p><div className="progress"><i style={{width:`${Math.min(percent,100)}%`}}/></div></article></section><section className="content-grid"><article className="panel chart-panel"><div className="panel-head"><div><span className="eyebrow">YOUR WEEK</span><h3>Minutes in motion</h3></div><span className="muted">Last 7 days</span></div><div className="bars">{days.map(day=>{const n=week.filter(a=>a.date===day).reduce((sum,a)=>sum+a.duration,0);return <div className="bar-col" key={day}><b>{n||''}</b><div className="bar-track"><i style={{height:`${Math.max(n?8:2,Math.min(100,n/Math.max(45,...week.map(a=>a.duration))*100))}%`}}/></div><span>{new Intl.DateTimeFormat('en',{weekday:'short'}).format(new Date(`${day}T12:00:00`))}</span></div>})}</div></article><article className="panel"><span className="eyebrow">ACTIVITY MIX</span><h3>Minutes by activity</h3>{byCategory.length?byCategory.map(([name,value])=><div className="mix-row" key={name}><span>{name}</span><div className="mix-track"><i style={{width:`${Math.max(5,value/Math.max(1,...byCategory.map(x=>x[1]))*100)}%`}}/></div><b>{value}m</b></div>):<p className="muted">Log an activity to see your mix.</p>}<p className="top-activity">Top activity <b>{byCategory[0]?.[0]||'—'}</b></p></article></section><section className="content-grid lower"><article className="panel"><span className="eyebrow">SMART ALERTS</span><h3>A little guidance</h3>{getSmartAlerts({activityCount:data.activities.length,since,minutes,goal:data.goal}).map((message,index)=><p className="alert-line" key={index}>{message}</p>)}{minutes<data.goal&&<button type="button" className="secondary alert-action" onClick={()=>beginTimedActivity('Walking',suggestedMinutes)}>Log {suggestedMinutes} minutes</button>}</article><article className="panel recap"><span className="eyebrow">WEEKLY RECAP</span><h3>Your consistency</h3><strong>{activeDays}<small> active days this week</small></strong><p>{week.length} sessions logged · {minutes} total minutes</p></article></section></>}
  {page==='Overview'&&<><section className="welcome"><div><p className="eyebrow">{new Intl.DateTimeFormat('en',{weekday:'long',month:'long',day:'numeric'}).format(new Date())}</p><h2>Small moves add up.</h2><p>Keep showing up for yourself. Every session counts.</p></div><button className="primary" onClick={()=>{setDraft(emptyDraft());setEditing(null);setPage('Add activity')}}>＋ Log activity</button></section><section className="stats"><article><span>ACTIVE MINUTES</span><strong>{minutes}<small> min</small></strong><p>Rolling last 7 days</p></article><article><span>ACTIVE DAYS</span><strong>{activeDays}<small> / 7</small></strong><p>Days you got moving</p></article><article><span>WEEKLY GOAL</span><strong>{Math.min(percent,100)}<small>%</small></strong><p>{minutes} of {data.goal} minutes</p><div className="progress"><i style={{width:`${Math.min(percent,100)}%`}}/></div></article></section><section className="content-grid"><article className="panel chart-panel"><div className="panel-head"><div><span className="eyebrow">YOUR WEEK</span><h3>Minutes in motion</h3></div><span className="muted">Last 7 days</span></div><div className="bars">{days.map(day=>{const n=week.filter(a=>a.date===day).reduce((sum,a)=>sum+a.duration,0);return <div className="bar-col" key={day}><b>{n||''}</b><div className="bar-track"><i style={{height:`${Math.max(n?8:2,Math.min(100,n/Math.max(45,...week.map(a=>a.duration))*100))}%`}}/></div><span>{new Intl.DateTimeFormat('en',{weekday:'short'}).format(new Date(`${day}T12:00:00`))}</span></div>})}</div></article><article className="panel"><span className="eyebrow">ACTIVITY MIX</span><h3>Minutes by activity</h3>{byCategory.length?byCategory.map(([name,value])=><div className="mix-row" key={name}><span>{name}</span><div className="mix-track"><i style={{width:`${Math.max(5,value/Math.max(1,...byCategory.map(x=>x[1]))*100)}%`}}/></div><b>{value}m</b></div>):<p className="muted">Log an activity to see your mix.</p>}<p className="top-activity">Top activity <b>{byCategory[0]?.[0]||'—'}</b></p></article></section><section className="content-grid lower"><article className="panel"><h3>Your week so far</h3>{getSmartAlerts({activityCount:data.activities.length,since,minutes,goal:data.goal}).map((message,index)=><p className="alert-line" key={index}>{message}</p>)}{minutes<data.goal&&<button type="button" className="secondary alert-action" onClick={()=>beginTimedActivity('Walking',suggestedMinutes)}>Log {suggestedMinutes} minutes</button>}</article><article className="panel recap"><span className="eyebrow">WEEKLY RECAP</span><h3>Your consistency</h3><strong>{activeDays}<small> active days this week</small></strong><p>{week.length} sessions logged · {minutes} total minutes</p></article></section></>}
  <section className={"content-grid feature-grid "+(page==='Overview'?'':'timer-hidden')}>{page==='Overview'&&<MilestonePanel activities={data.activities} activeDays={activeDays} minutes={minutes} goal={data.goal}/>}<ActivityTimer onReview={reviewTimedActivity}/></section>
  {page==='Add activity'&&<section className="panel form-panel"><span className="eyebrow">ACTIVITY LOG</span><h2>{editing?'Edit activity':'Add an activity'}</h2><p className="muted">A little movement is always worth recording.</p><form onSubmit={saveActivity} noValidate><div className="form-grid"><label>Date<input type="date" value={draft.date} max={todayKey()} onChange={e=>setDraft({...draft,date:e.target.value})}/>{errors.date&&<small className="error">{errors.date}</small>}</label><label>Activity<select value={draft.category} onChange={e=>setDraft({...draft,category:e.target.value})}>{CATEGORIES.map(x=><option key={x}>{x}</option>)}</select>{errors.category&&<small className="error">{errors.category}</small>}</label><label>Duration <small>({MIN_ACTIVITY_MINUTES}–600 minutes)</small><input type="number" min={MIN_ACTIVITY_MINUTES} max="600" step="1" placeholder="e.g. 30" value={draft.duration} onChange={e=>setDraft({...draft,duration:e.target.value})}/>{errors.duration&&<small className="error">{errors.duration}</small>}</label><label>Energy after activity<select value={draft.energy} onChange={e=>setDraft({...draft,energy:e.target.value})}>{[1,2,3,4,5].map(x=><option key={x} value={x}>{x} — {['','Low','A little low','Okay','Good','Great'][x]}</option>)}</select>{errors.energy&&<small className="error">{errors.energy}</small>}</label><label className="wide">Note <small>(optional, up to 200 characters)</small><textarea maxLength="200" rows="3" placeholder="How did it feel?" value={draft.note} onChange={e=>setDraft({...draft,note:e.target.value})}/>{errors.note&&<small className="error">{errors.note}</small>}</label></div><div className="form-actions"><button type="button" className="secondary" onClick={()=>{setDraft(emptyDraft());setEditing(null);setErrors({})}}>Cancel</button><button className="primary">{editing?'Save changes':'Save activity'}</button></div></form></section>}
  {page==='History'&&<section className="panel"><div className="panel-head"><div><span className="eyebrow">YOUR LOG</span><h2>Activity history</h2></div><span className="muted">{filtered.length} entries</span></div><div className="filters"><input placeholder="Search activity or note" value={query} onChange={e=>setQuery(e.target.value)}/><select value={category} onChange={e=>setCategory(e.target.value)}><option>All</option>{CATEGORIES.map(x=><option key={x}>{x}</option>)}</select><label>From<input type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label>To<input type="date" value={to} onChange={e=>setTo(e.target.value)}/></label><button className="secondary" onClick={()=>{setQuery('');setCategory('All');setFrom('');setTo('')}}>Clear filters</button></div>{from&&to&&from>to&&<p className="error">The start date must be before the end date.</p>}<p className="muted">Filtered total: {filtered.reduce((sum,a)=>sum+a.duration,0)} minutes</p><div className="history-list">{filtered.map(a=><article className="history-item" key={a.id}><div className="activity-icon">{a.category.slice(0,1)}</div><div className="activity-info"><b>{a.category}</b><span>{a.date} · {a.duration} min · Energy {a.energy}/5{a.note&&` · ${a.note}`}</span></div><button className="secondary" onClick={()=>editActivity(a)}>Edit</button><button className="quiet danger" onClick={()=>deleteActivity(a.id)}>Delete</button></article>)}{!filtered.length&&<div className="empty"><span>✳</span><h3>No activities yet</h3><p>When you log movement, it will show up here.</p><button className="primary" onClick={()=>setPage('Add activity')}>Log your first activity</button></div>}</div></section>}
  {page==='Goal & settings'&&<section className="panel form-panel"><span className="eyebrow">YOUR TARGET</span><h2>Set a weekly goal</h2><p className="muted">Choose an active-minute goal for each rolling 7-day period.</p><form onSubmit={saveGoal}><label>Active minutes per week<input type="number" min="1" max="3000" step="1" value={goalText} onChange={e=>setGoalText(e.target.value)}/><small>Enter a whole number from 1 to 3,000.</small></label><div className="form-actions"><button className="primary">Save weekly goal</button></div></form><div className="privacy"><b>Privacy by design</b><p>FitStreak stores entries in this browser only. It has no accounts or server. Use sample data only; don’t enter real personal or health details.</p></div></section>}
  {page==='Appearance'&&<section className="panel form-panel"><span className="eyebrow">PREFERENCES</span><h2>Appearance</h2><p className="muted">Pick a color scheme, then choose how it appears on this device.</p><div className="palette-picker"><button className={data.theme.scheme==='blue'?'palette-choice chosen':'palette-choice'} onClick={()=>setData(s=>({...s,theme:{...s.theme,scheme:'blue'}}))}><span className="palette-swatch blue-swatch"/><b>Graphite and electric blue</b></button><button className={data.theme.scheme==='amber'?'palette-choice chosen':'palette-choice'} onClick={()=>setData(s=>({...s,theme:{...s.theme,scheme:'amber'}}))}><span className="palette-swatch amber-swatch"/><b>Black and amber</b></button></div><div className="mode-picker"><b>Appearance mode</b><div>{['light','dark','system'].map(mode=><button key={mode} className={data.theme.mode===mode?'mode-choice chosen':'mode-choice'} onClick={()=>setData(s=>({...s,theme:{...s.theme,mode}}))}>{mode[0].toUpperCase()+mode.slice(1)}</button>)}</div></div><div className="sample-controls"><div><b>Demo activities</b><p className="muted">Add fictional entries to explore the dashboard, or remove just those sample entries.</p></div><div className="form-actions"><button className="secondary" onClick={addSampleData}>Add sample data</button><button className="secondary" onClick={clearSampleData} disabled={!data.activities.some(a=>a.id.startsWith('sample-'))}>Clear sample data</button></div></div><div className="privacy"><b>Your data stays here</b><p>FitStreak saves activity entries in this browser only. Use fictional sample data and never enter private health details.</p></div></section>}
  <footer>FitStreak · Sample data only · Not medical advice</footer></main></div>
}
createRoot(document.getElementById('root')).render(<App/>);
