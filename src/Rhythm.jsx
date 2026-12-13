import React, {useEffect, useMemo, useRef, useState} from 'react';
import {tempoHistory} from './tempo.js';

export function preference(key) {
  try { return localStorage.getItem('rytmo-'+key)==='yes'; } catch { return false; }
}
function remember(key,enabled) {
  try { localStorage.setItem('rytmo-'+key,enabled?'yes':'no'); } catch { /* unavailable */ }
}

let audio;
function unlock() {
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return null;
  try { audio ??= new Context(); } catch { return null; }
  if (audio.state!=='running') audio.resume().catch(()=>{});
  return audio;
}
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

function vibrate(pattern) {
  try { navigator.vibrate?.(pattern); } catch { /* Device policy may block touch feedback. */ }
}

export function feedback(award=false) {
  if(preference('touch')) vibrate(award?[22,35,28]:16);
  if(!preference('chime')) return;
  const ctx=unlock();
  if(ctx) (award?[523,659,784]:[659]).forEach((hz,i)=>tone(ctx.destination,ctx.currentTime+.09*i,hz,.2,.08));
}

export function FeedbackSettings(){
  const [sound,setSound]=useState(()=>preference('chime'));
  const [touch,setTouch]=useState(()=>preference('touch'));
  return <div className="feedback"><h3>Sound and touch</h3>
    <label><input type="checkbox" checked={sound} onChange={e=>{
      const on=e.target.checked; setSound(on);remember('chime',on);if(on)feedback(true);
    }}/>Play a chime when I save or earn a medal</label>
    {typeof navigator.vibrate==='function' ? <label><input type="checkbox" checked={touch} onChange={e=>{
      const on=e.target.checked; setTouch(on);remember('touch',on);if(on)vibrate(20);
    }}/>Vibrate on saves and timer controls</label> : <small>This browser doesn’t support vibration.</small>}
  </div>;
}

function startLoop(ctx,settings,metronome) {
  const bus=ctx.createGain();
  bus.connect(ctx.destination);
  let step=0, next=ctx.currentTime+.04;
  function schedule(){
    const {bpm,volume}=settings.current;
    bus.gain.setTargetAtTime(volume/100,ctx.currentTime,.02);
    if(next<ctx.currentTime) next=ctx.currentTime+.02;
    while(next<ctx.currentTime+.13){
      if(metronome){
        tone(bus,next,1250,.055,.38,'sine',850);
        next+=60/bpm;
        continue;
      }
      const root=[110,87.31,130.81,98][Math.floor(step/16)%4];
      const note=[1,1.5,2,1.5,1.2,1,1.5,2.25][Math.floor(step/2)%8];
      if(step%2===0) tone(bus,next,145,.14,.36,'sine',46);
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

export function SessionRhythm({entries,status,category}){
  const history=useMemo(()=>tempoHistory(entries,category),[entries,category]);
  const walking=category==='Walking';
  const unit=walking?'walk':'run';
  const [metronome,setMetronome]=useState(()=>!walking && preference('metronome'));
  const sound=metronome?'metronome':'beat';
  function chooseSound(enabled){
    setMetronome(enabled);
    remember('metronome',enabled);
  }
  const [manual,setManual]=useState(null),[volume,setVolume]=useState(35);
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
    if(play){setPlay(false);return}
    const ctx=unlock();
    if(!ctx){setError('Audio is unavailable in this browser.');return}
    ctx.resume().then(()=>{setError('');setPlay(true)}).catch(()=>setError('Allow audio in your browser and try again.'));
  }
  return <div className="run-rhythm">
    <b>{category} rhythm</b>
    <p>{history.average ? history.average+(history.demo?' across ':' across your last ')+history.count+(history.demo?' sample ':' ')+unit+'s. Suggested tempo: '+history.bpm+' BPM.' :
      'Log '+(5-history.count)+' more '+unit+(history.count===4?'':'s')+' with distance for a pace-based tempo. You can set the beat now.'}</p>
    {!walking && <div className="run-sound" role="group" aria-label="Running sound">
      <button type="button" aria-pressed={!metronome} onClick={()=>chooseSound(false)}>Beat</button>
      <button type="button" aria-pressed={metronome} onClick={()=>chooseSound(true)}>Metronome</button>
    </div>}
    {metronome && <small>One click per step at the tempo below.</small>}
    <div className="tempo"><button className="secondary" disabled={bpm<=80} aria-label="Slower" onClick={()=>setManual(Math.max(80,bpm-5))}>−</button>
      <strong>{bpm} BPM</strong>
      <button className="secondary" disabled={bpm>=210} aria-label="Faster" onClick={()=>setManual(Math.min(210,bpm+5))}>+</button></div>
    <label>Volume <input type="range" min="0" max="100" value={volume} onChange={e=>setVolume(+e.target.value)}/></label>
    <button className="secondary" onClick={toggle}>{play?'Stop '+sound:status==='running'?'Play '+sound:'Enable the '+sound+' for this '+unit}</button>
    {manual!==null && <button className="quiet" onClick={()=>setManual(null)}>Reset tempo</button>}
    <small>{error || (play && status!=='running'?'The '+sound+' starts with the timer.':'The suggested tempo is an estimate. Adjust it to match your steps.')}</small>
  </div>;
}
