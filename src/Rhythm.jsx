import React, {useEffect, useMemo, useRef, useState} from 'react';
import {tempoHistory} from './tempo.js';

import { preference, remember, tap } from './feedback.js';

let audio;
function unlock() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  try { audio ??= new Context(); } catch { return null; }
  if (audio.state!=='running') audio.resume().catch(()=>{});
  return audio;
}
// The browser creates one tone from a waveform. Raising and lowering its volume gives it a short, soft edge.
function tone(output,at,hz,length,gain,type='sine',end=hz) {
  const ctx=output.context, osc=ctx.createOscillator(), env=ctx.createGain();
  osc.type=type;
  osc.frequency.setValueAtTime(hz,at);
  osc.frequency.exponentialRampToValueAtTime(end,at+length);
  env.gain.setValueAtTime(0.0001,at);
  env.gain.linearRampToValueAtTime(gain,at+.008);
  env.gain.exponentialRampToValueAtTime(.0001,at+length);
  osc.connect(env).connect(output);
  osc.start(at);
  osc.stop(at+length+.01);
}


export function feedback(award=false) {
  tap(award?[22,35,28]:16);
  if(!preference('chime')) return;
  const ctx=unlock();
  if(ctx) (award?[523,659,784]:[659]).forEach((hz,i)=>tone(ctx.destination,ctx.currentTime+.09*i,hz,.2,.08));
}

export function FeedbackSettings({volume,onVolume}){
  const [sound,setSound]=useState(()=>preference('chime'));
  const [touch,setTouch]=useState(()=>preference('touch'));
  return <div className="feedback"><h3>Sound and touch</h3>
    <label className="session-volume">
      <span>Beat and metronome volume</span><strong>{volume}%</strong>
      <input type="range" min="0" max="100" value={volume} aria-label="Session volume"
        aria-valuetext={volume+' percent'} onChange={e=>onVolume(+e.target.value)}/>
    </label>
    <label><input type="checkbox" checked={sound} onChange={e=>{
      const on=e.target.checked; setSound(on);remember('chime',on);if(on)feedback(true);
    }}/>Play a chime when I save or earn a medal</label>
    {typeof navigator.vibrate==='function' ? <label><input type="checkbox" checked={touch} onChange={e=>{
      const on=e.target.checked; setTouch(on);remember('touch',on);if(on)tap(20);
    }}/>Vibrate on taps, saves and milestones</label> : <small>This browser doesn’t support vibration.</small>}
  </div>;
}

function startLoop(ctx,settings,metronome) {
  const bus=ctx.createGain();
  bus.gain.value=settings.current.volume/100;
  bus.connect(ctx.destination);
  let step=0, next=ctx.currentTime+.04;
  // Queue sounds slightly ahead using the audio clock. This keeps the spacing steady between timer callbacks.
  function schedule(){
    const {bpm,volume}=settings.current;
    bus.gain.setTargetAtTime(volume/100,ctx.currentTime,.02);
    if(next<ctx.currentTime) next=ctx.currentTime+.02;
    while(next<ctx.currentTime+.13){
      // One beat lasts 60 / BPM seconds. The metronome clicks once per beat.
      // The layered beat uses half that interval so it can add sounds between steps.
      if(metronome){
        tone(bus,next,1250,.055,.38,'sine',850);
        next+=60/bpm;
        continue;
      }
      const root=[110,87.31,130.81,98][Math.floor(step/16)%4];
      const note=[1,1.5,2,1.5,1.2,1,1.5,2.25][Math.floor(step/2)%8];
      if(step%2===0) {
        tone(bus,next,145,.14,.36,'sine',46);
        // A short higher tone keeps each step clear on small speakers.
        tone(bus,next,920,.06,.12,'sine',530);
      }
      if(step%4===0) tone(bus,next,root,.34,.18,'triangle');
      if(step%4===2) tone(bus,next,300,.08,.09,'triangle',165);
      if(step%2) tone(bus,next,5200,.035,.024,'triangle',2500);
      if([0,3,6,10,12,15].includes(step%16)) tone(bus,next,root*3*note,.28,.085,'sine');
      next+=30/bpm;
      step++;
    }
  }
  schedule();
  const id=setInterval(schedule,40);
  return ()=>{clearInterval(id);bus.disconnect()};
}

export function SessionRhythm({entries,status,category,volume}){
  const history=useMemo(()=>tempoHistory(entries,category),[entries,category]);
  const walking=category==='Walking';
  const unit=walking?'walk':'run';
  const [metronome,setMetronome]=useState(()=>!walking && preference('metronome'));
  const sound=metronome?'metronome':'beat';
  function chooseSound(enabled){
    if(enabled===metronome)return;
    tap();
    setMetronome(enabled);
    remember('metronome',enabled);
  }
  const [manual,setManual]=useState(null);
  const lastTap=useRef(-Infinity);
  function changeTempo(value){
    const now=performance.now();
    if(now-lastTap.current>=100){tap(8);lastTap.current=now}
    setManual(value);
  }
  const [play,setPlay]=useState(false),[error,setError]=useState('');
  const bpm=manual??history.bpm, settings=useRef({bpm,volume});
  useEffect(()=>{settings.current={bpm,volume}},[bpm,volume]);
  useEffect(()=>{
    if(status==='idle') setPlay(false);
  },[status]);
  useEffect(()=>{
    if(status==='running' && play && audio) return startLoop(audio,settings,metronome);
  },[play,status,metronome]);
  function toggle(){
    tap();
    if(play){setPlay(false);return}
    const ctx=unlock();
    if(!ctx){setError('Audio is unavailable in this browser.');return}
    ctx.resume().then(()=>{setError('');setPlay(true)}).catch(()=>setError('Allow audio in your browser and try again.'));
  }
  return <div className="run-rhythm" data-playing={play && status==="running"} style={{"--beat":60/bpm+"s"}}>
    <div className="beat-wave" aria-hidden="true">{[3,6,10,5,14,9,19,8,13,5,10,7,15,5,9,4].map((h,i)=><i key={i} style={{height:h,animationDelay:(-i/16)*60/bpm+"s"}}/>)}</div>
    <div className="tempo-title"><b>{category} rhythm</b><strong>{bpm} BPM</strong></div>
    <small>BPM means beats per minute.</small>
    <p>{history.average ? history.average+(history.demo?' across ':' across your last ')+history.count+(history.demo?' sample ':' ')+unit+'s' :
      'Log '+(5-history.count)+' more '+unit+(history.count===4?'':'s')+' with distance for a suggested tempo.'}</p>
    {!walking && <div className="run-sound" role="group" aria-label="Running sound">
      <button type="button" aria-pressed={!metronome} onClick={()=>chooseSound(false)}>Beat</button>
      <button type="button" aria-pressed={metronome} onClick={()=>chooseSound(true)}>Metronome</button>
    </div>}
    <div className="tempo">
      <button className="secondary" disabled={bpm<=80} aria-label="Slower" onClick={()=>changeTempo(Math.max(80,bpm-5))}>−</button>
      <input type="range" aria-label="Tempo" aria-valuetext={bpm+' beats per minute'} min="80" max="210" step="1"
        value={bpm} onChange={e=>changeTempo(+e.target.value)}/>
      <button className="secondary" disabled={bpm>=210} aria-label="Faster" onClick={()=>changeTempo(Math.min(210,bpm+5))}>+</button>
    </div>
    <button className="secondary" onClick={toggle}>{play?'Stop '+sound:status==='running'?'Play '+sound:'Enable the '+sound+' for this '+unit}</button>
    {manual!==null && <button className="quiet" onClick={()=>changeTempo(null)}>Reset tempo</button>}
    {error && <small role="alert">{error}</small>}
    {play && <small role="status">{volume===0?'Sound muted in Settings.':status!=='running'?'The '+sound+' starts with the timer.':''}</small>}
  </div>;
}
