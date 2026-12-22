'use strict';
const standardMix={music:60,wind:64,sea:64,birds:48};
saved.wind??=saved.nature;
saved.sea??=saved.nature;
for(const [k,v] of Object.entries(standardMix)){
 if(!Number.isFinite(saved[k])||saved[k]<0||saved[k]>100)saved[k]=v;
}
saved.sound??=true;
function restoreSound(){
 Object.assign(saved,standardMix,{sound:true});
 save();
}
// A link explicitly requesting sound may override a previously silent mix.
// Consume the parameter once, so later mute choices and room links still work.
const soundQuery=new URLSearchParams(location.search);
if(soundQuery.get('lyd')==='1'){
 restoreSound();
 soundQuery.delete('lyd');
 history.replaceState(history.state,'',location.pathname+(soundQuery.size?'?'+soundQuery:'')+(location.hash||''));
}
const beds=[0,1,2,5,6];
const tracks=['sagas-vinger-v2','fjellvind','skvulp','lyd3','lyd4','brenning','maaker'].map(name=>({
 url:'media/'+name+'.mp3',volume:0,source:null,offset:0
}));
const media=tracks.map((track,i)=>{
 const a=new Audio(track.url);
 a.preload='none';a.loop=beds.includes(i);
 return a;
});
let audioCtx,output,started=false,flashing=[],signal=null;
function beach(){return active===1||active===5}
function setupMix(){
 const Context=window.AudioContext||window.webkitAudioContext;
 if(!Context||location.protocol==='file:'||typeof fetch!=='function')return;
 try{
  // One output for mobile devices. Do not rely on simultaneous streaming players.
  try{audioCtx=new Context({sampleRate:32000})}catch{audioCtx=new Context()}
  output=audioCtx.createAnalyser();
  output.fftSize=1024;output.connect(audioCtx.destination);
  for(const t of tracks){
   t.gain=audioCtx.createGain();t.gain.gain.value=0;t.gain.connect(output);
  }
  audioCtx.onstatechange=musicControl;
 }catch{
  audioCtx?.close().catch(()=>{});audioCtx=null;output=null;
 }
}
function loadTrack(i){
 const t=tracks[i];
 if(!audioCtx||t.buffer||t.loading||t.native)return;
 const ctx=audioCtx;
 t.loading=fetch(t.url).then(r=>{
  if(!r.ok)throw Error('Lydfil '+r.status);
  return r.arrayBuffer()
 }).then(data=>ctx.decodeAudioData(data))
 .then(buffer=>{t.buffer=buffer},()=>{t.native=true})
 .then(()=>{
  t.loading=null;
  // The chapter, mute setting or open clue may have changed during download.
  if(t.volume)setLevel(i,t.volume);
  musicControl();
 });
}
function pauseTrack(i){
 const t=tracks[i],a=media[i];
 if(t.source){
  t.offset=beds.includes(i)?(audioCtx.currentTime-t.began)%t.buffer.duration:0;
  t.source.stop();t.source.disconnect();t.source=null;
 }
 if(!a.paused)a.pause();
 if(!beds.includes(i))a.currentTime=0;
}
function playTrack(i){
 const t=tracks[i],a=media[i];
 if(!t.volume||t.source)return;
 if(!audioCtx||t.native){
  if(!a.paused)return;
  if(a.error)a.load();
  a.play().catch(()=>{musicControl()});
 }else{
  if(!t.buffer){loadTrack(i);return}
  const source=audioCtx.createBufferSource();
  source.buffer=t.buffer;source.loop=beds.includes(i);
  source.connect(t.gain);t.source=source;
  t.began=audioCtx.currentTime-t.offset;
  source.start(0,t.offset);
 }
 if(signal===i&&!flashing.length)showPulses(i);
}
function setLevel(i,vol){
 const t=tracks[i],a=media[i];
 t.volume=vol;
 if(audioCtx&&!t.native){
  const gain=t.gain.gain,now=audioCtx.currentTime;
  gain.cancelScheduledValues(now);
  gain.setTargetAtTime(vol,now,beds.includes(i)?(signal ? .045 : .16):.014);
 }else{
  a.muted=!vol;
  try{a.volume=vol}catch{}
 }
 if(!vol)pauseTrack(i);
 else playTrack(i);
}
function mixAudio(){
 if(!started)return;
 const [wind,sea]=active<0?[.17,.075]:chapters[active].env;
 const music=(active<0 ? .72 : active===3||active===4 ? .34 : .49)*saved.music/100;
 const water=sea*saved.sea/100;
 const birds=[3,4,8].includes(active)?0:(active<0 ? .115 : .084)*saved.birds/100;
 const volumes=[music,wind*saved.wind/100,beach()?0:water,signal===3 ? .62 : 0,signal===4 ? .62 : 0,beach()?water:0,birds];
 const enabled=saved.sound&&!document.hidden;
 volumes.forEach((vol,i)=>setLevel(i,enabled?vol*(signal&&beds.includes(i) ? .21 : 1):0));
 if(enabled&&(active===4||active===5))loadTrack(active-1);
 musicControl();
}
function isPlaying(i){
 const t=tracks[i],a=media[i];
 if(!saved.sound||!t.volume||document.hidden)return false;
 return audioCtx&&!t.native ? audioCtx.state==='running'&&!!t.source :
  !a.paused&&!a.muted&&!a.error&&(a.readyState==null||a.readyState>=2);
}
function musicControl(){
 const button=document.querySelector('[data-act="theme"]');
 if(!button)return;
 const on=isPlaying(0),blocked=!saved.sound||!beds.some(isPlaying);
 const label=on?'Sagas vinger':blocked?'Slå på lyd':'Spill musikk';
 const title=on?'Sett Sagas vinger på pause':label;
 button.innerHTML=icon(on?'pause':blocked?'sound':'play')+label;
 button.setAttribute('aria-label',title);button.title=title;
 button.classList.toggle('listen',!on);
 syncSound();
}
function startSound(){
 if(!started&&saved.sound&&!document.hidden){started=true;setupMix()}
 if(saved.sound&&!document.hidden&&audioCtx&&audioCtx.state!=='running'){
  // Call resume synchronously inside each eligible gesture, even after an
  // autoplay request that is still pending or a phone interruption.
  audioCtx.resume().then(musicControl,musicControl);
 }
 mixAudio();
}
function restartSound(){
 // Retry a stuck output inside the button gesture. Keep already decoded tracks.
 if(audioCtx&&audioCtx.state!=='running'){
  tracks.forEach((t,i)=>pauseTrack(i));
  audioCtx.onstatechange=null;
  audioCtx.close().catch(()=>{});
  audioCtx=null;output=null;started=false;
 }
 restoreSound();startSound();
}
let themeWasPlaying;
function unlockSound(e){
 if(!saved.sound||document.hidden)return;
 if(e.type==='keydown'&&(e.repeat||e.ctrlKey||e.altKey||e.metaKey||e.key==='Escape'))return;
 const action=e.target.closest?.('[data-act]')?.dataset.act;
 if(action==='theme'&&(e.type==='pointerdown'||e.type==='keydown'))themeWasPlaying=isPlaying(0);
 if(['theme','mute','restoreAudio'].includes(action))return;
 if(!started||audioCtx&&audioCtx.state!=='running'||beds.some(i=>tracks[i].volume&&!tracks[i].loading&&!isPlaying(i)))startSound();
}
function toggleTheme(){
 const pause=themeWasPlaying??isPlaying(0);themeWasPlaying=undefined;
 if(pause){
  saved.previousMusic=saved.music;saved.music=0;
 }else{
  saved.sound=true;
  if(!saved.music)saved.music=saved.previousMusic||standardMix.music;
 }
 save();startSound();
}
function stopSignal(){
 flashing.forEach(clearTimeout);flashing=[];signal=null;
 $('lamp')?.classList.remove('lit');mixAudio();
}
function replay(n){
 stopSignal();signal=n;mixAudio();
}
function showPulses(n){
 let t=290;
 for(const length of n===3?[3,1,2,4]:[2,1,3]){
  for(let j=0;j<length;j++){
   flashing.push(setTimeout(()=>$('lamp')?.classList.add('lit'),t),setTimeout(()=>$('lamp')?.classList.remove('lit'),t+194));t+=360;
  }t+=620;
 }
 flashing.push(setTimeout(stopSignal,t));
}
function monitorSound(){
 const meter=$('level'),status=$('soundState');
 if(!meter||!status)return;
 const samples=new Float32Array(1024);
 function paint(){
  if(meter!==$('level')||!box.open)return;
  const audible=beds.some(isPlaying);
  const message=!saved.sound?'Lyd av':isPlaying(0)?'Sagas vinger spilles':audible?'Naturlyd på':
   tracks.some(t=>t.loading&&t.volume)?'Laster lyd …':'Trykk på «Gjenopprett lyd» for å starte lyden.';
  if(status.textContent!==message)status.textContent=message;
  meter.hidden=!output||!audible||!tracks.some(t=>t.source);
  if(!meter.hidden){
   output.getFloatTimeDomainData(samples);
   let peak=0;
   for(const sample of samples)peak=Math.max(Math.abs(sample),peak);
   meter.value=Math.min(1,Math.sqrt(peak*3));
  }
  requestAnimationFrame(paint);
 }
 paint();
}
for(const event of ['playing','pause','error','waiting'])media[0].addEventListener(event,musicControl);
document.addEventListener('visibilitychange',()=>{if(document.hidden)stopSignal();else startSound()});
window.addEventListener('pageshow',e=>{if(e.persisted)startSound()});
