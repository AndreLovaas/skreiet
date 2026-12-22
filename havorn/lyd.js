'use strict';
let silence=false,playing=false,flashing=[];
// Keep the two puzzle recordings on their original channels and at their original level.
saved.wind??=saved.nature;
saved.sea??=saved.nature;
saved.birds??=48;
const beds=[0,1,2,5,6];
const media=['sagas-vinger-v2','fjellvind','skvulp','lyd3','lyd4','brenning','maaker'].map((name,i)=>{
 const a=new Audio('media/'+name+'.mp3');a.preload=i===0?'auto':'none';a.loop=beds.includes(i);return a
});
const levels=[];
let audioCtx;
function setupMix(){
 // Some mobile browsers only support per-track gain via the Web Audio API.
 if(audioCtx){if(audioCtx.state==='suspended'||audioCtx.state==='interrupted')audioCtx.resume().catch(()=>{});return}
 if(typeof window==='undefined'||window.location.protocol==='file:')return;
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context)return;
 try{
  audioCtx=new Context();
  audioCtx.resume().catch(()=>{});
  media.forEach((a,i)=>{
   const fader=audioCtx.createGain();
   fader.gain.value=a.paused||a.muted?0:a.volume;
   fader.connect(audioCtx.destination);
   const source=audioCtx.createMediaElementSource(a);
   source.connect(fader);levels[i]={source,fader};
   a.volume=1;
  })
 }catch{}
}
function beach(){return active===1||active===5}
function mixAudio(){
 const [wind,sea]=active<0?[.17,.075]:chapters[active].env;
 const music=(active<0?.72:active===3||active===4?.34:.49)*saved.music/100;
 const water=sea*saved.sea/100;
 const birds=[3,4,8].includes(active)?0:(active<0?.115:.084)*saved.birds/100;
 const volumes=[music,wind*saved.wind/100,beach()?0:water,.62,.62,beach()?water:0,birds];
 volumes.forEach((vol,i)=>{
  const a=media[i],target=vol*(beds.includes(i)&&silence?.21:1);
  a.muted=!saved.sound||document.hidden||(!levels[i]&&!vol);
  if(levels[i]){
   const gain=levels[i].fader.gain,now=audioCtx.currentTime;
   gain.cancelScheduledValues(now);
   gain.setTargetAtTime(target,now,beds.includes(i)?(silence?.045:.16):.014)
  }else{try{a.volume=target}catch{}}
 })
}
// The title screen can play on its own. A cleanly rejected autoplay leaves the
// play button available. Create the Web Audio graph only on a user gesture.
function musicControl(){
 const button=document.querySelector('[data-act="theme"]');
 if(!button)return;
 const on=saved.sound && saved.music>0 && !media[0].paused;
 button.innerHTML=icon(on?'pause':'play')+(on?'Sagas vinger':saved.sound?'Spill musikk':'Slå på lyd');
 button.setAttribute('aria-label',on?'Sett Sagas vinger på pause':saved.sound?'Spill musikk':'Slå på lyd');
 button.title=on?'Sett musikken på pause':'Spill Sagas vinger';
}
function startTitle(){
 if(active>=0||!saved.sound||document.hidden)return;
 mixAudio();
 playBeds();
}
// Browsers can deny audible playback until a touch, click or keystroke.
// Leave the theme and mute buttons to their own handlers to avoid toggling twice.
function unlockTitle(e){
 if(active>=0||!saved.sound||document.hidden)return;
 if(e.type==='keydown'&&(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.key==='Escape'))return;
 if(e.type==='pointerdown'&&e.pointerType!=='mouse')return;
 const action=e.target.closest?.('[data-act]')?.dataset.act;
 if(action==='theme'||action==='mute')return;
 if(!playing||audioCtx?.state==='suspended'||audioCtx?.state==='interrupted'||
    beds.some(i=>media[i].paused&&!media[i].muted&&i!==5&&(i!==0||saved.music)))startSound();
}
function toggleTheme(){
 const pause=saved.sound && saved.music>0 && !media[0].paused;
 if(pause){
  saved.previousMusic=saved.music;
  saved.music=0;
  media[0].pause();
  mixAudio();
 }else{
  const muted=!saved.sound;
  saved.sound=true;
  if(!saved.music)saved.music=saved.previousMusic||51;
  startSound();
  if(muted)syncSound();
 }
 save();musicControl();
}
function startSound(){
 playing=true;
 if(!saved.sound||document.hidden){media.forEach(a=>a.pause());mixAudio();musicControl();return}
 setupMix();mixAudio();
 playBeds();
}
function playBeds(){
 for(const i of beds){
  const a=media[i];
  if(i===0&&!saved.music){a.pause();continue}
  if(!playing&&(i===5||a.muted))continue;
  if(a.paused)a.play().catch(()=>{if(i===0)musicControl()});
 }
 musicControl();
}
function stopSignal(){
 flashing.forEach(clearTimeout);flashing=[];silence=false;
 for(const a of media.slice(3,5)){a.pause();a.currentTime=0}
 $('lamp')?.classList.remove('lit');mixAudio()
}
function replay(n){
 stopSignal();silence=true;mixAudio();let t=290;
 let code=n===3?[3,1,2,4]:[2,1,3];
 if(saved.sound)media[n].play().catch(()=>notify('Lyden kunne ikke startes. Se pulsene ved siden av knappen.'));
 for(const length of code){
  for(let j=0;j<length;j++){
   flashing.push(setTimeout(()=>$('lamp')?.classList.add('lit'),t),setTimeout(()=>$('lamp')?.classList.remove('lit'),t+194));t+=360;
  }t+=620;
 }
 flashing.push(setTimeout(()=>{silence=false;mixAudio()},t));
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){stopSignal();media.forEach(a=>a.pause())}else if(playing)startSound();else startTitle()});
