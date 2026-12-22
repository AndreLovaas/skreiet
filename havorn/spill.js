'use strict';
const $=id=>document.getElementById(id),screenEl=$('screen'),modal=$('modal'),view=$('view');
const glyphs={
 pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',
 play:'<path fill="currentColor" stroke="none" d="M6 3.9Q6 2.6 7.3 3.4L20 11Q21.5 12 20 13L7.3 20.6Q6 21.4 6 20Z"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 mute:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
 bag:'<path d="M9 6V5a3 3 0 0 1 6 0v1M4 20V11a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6v9a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1ZM8 20v-7h8v7M8 9h8"/>',
 home:'<path d="m2 11 10-9 10 9M5 9v12h5v-7h4v7h5V9"/>',
 full:'<path d="M3 9V4h5M16 4h5v5m0 6v5h-5M8 20H3v-5"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
 close:'<path d="M5 5l14 14M5 19 19 5"/>',check:'<path d="m4 12 5 5L20 6"/>',
 book:'<path d="M4 5a2 2 0 0 1 2-2h13v18H6a2 2 0 0 1-2-2ZM4 19q0-2 2-2h13M8 3v14M11 7h5"/>',
 hint:'<path d="M9 18h6v-1c0-3 4-4 4-8a7 7 0 1 0-14 0c0 4 4 5 4 8ZM10 21h4"/>',
 eye:'<path d="M2 12q10-15 20 0-10 15-20 0Z"/><circle cx="12" cy="12" r="3"/>',
 plus:'<path d="M5 12h14m-7-7v14"/>',reset:'<path d="M3 5v6h6M4 10a8 8 0 1 1 1 7"/>'
};
function icon(id){return '<svg class="icon" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+glyphs[id]+'</svg>'}
function btn(act,text,ico='',cls='sub',v=''){return '<button type="button" data-act="'+act+'" data-v="'+v+'" class="'+cls+'" aria-label="'+text+'" title="'+text+'">'+(ico?icon(ico):'')+(cls.includes('round')?'':'<span>'+text+'</span>')+'</button>'}
const two=i=>String(i).padStart(2,'0');
const saveId='havorn-test-10-v1';
let saved={chapters:[],last:null,sound:true,music:51,nature:64};
try{Object.assign(saved,JSON.parse(localStorage.getItem(saveId)||'{}'))}catch{}
function save(){try{localStorage.setItem(saveId,JSON.stringify(saved))}catch{}}
let active=-1,sub=0,panel='',silence=false,playing=false,noticeTimer,flashing=[];
function current(){return saved.chapters[active]??={pages:[],pos:0,done:false}}
function state(){return current().pages[sub]??={}}
function step(){return steps[active][sub]}
const count=()=>saved.chapters.filter(d=>d?.done).length;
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
 const button=screenEl.querySelector('[data-act="theme"]');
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
  if(muted)screenEl.querySelector('[data-act="audio"]').outerHTML=audioButton();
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
function notify(s){clearTimeout(noticeTimer);$('toast').textContent=s;$('toast').classList.add('show');noticeTimer=setTimeout(()=>$('toast').classList.remove('show'),2700)}
function propImg(n){return '<span class="prop p'+n+'" role="img" aria-label="'+props[n][0]+'" style="--x:'+(n%3)*50+'%;--y:'+(Math.floor(n/3)%2)*100+'%;--url:url(media/utstyr'+(n<6?1:2)+'.jpg)"></span>'}
function setScene(id){
 if(view.dataset.scene==id)return;
 view.dataset.scene=id;
 let pic='media/'+id;
 view.style.backgroundImage='url('+pic+'.jpg)';
 view.innerHTML=(id===4||id===5)?'<img alt="'+chapters[id-1].place+'" src="'+pic+'.jpg">':'<video poster="'+pic+'.jpg" src="'+pic+'.mp4" autoplay muted playsinline loop disablepictureinpicture aria-label="'+chapters[id-1].place+'"></video>';
 const vid=view.querySelector('video');if(vid){vid.muted=true;vid.play().catch(()=>{})}
}
function audioButton(){return btn('audio',saved.sound?'Lydinnstillinger':'Lyd av',saved.sound?'sound':'mute','round')}
function head(home=false){
 return '<header>'+(home?'<div class="brand"><img src="fugl.svg" alt="">ESCAPE ROOM<span>Testversjon</span></div>':'<div class="nav">'+btn('home','Forsiden','home','round')+btn('chooser','Del '+two(active+1)+' / 10','grid','plain chaptersnav')+'</div>')+'<div class="nav">'+(!home?btn('journal','Feltbok','book','plain collapse')+btn('clear','Se landskapet','eye','round'):'')+btn('kit','Rekvisitter','bag','plain collapse')+audioButton()+(document.fullscreenEnabled?btn('full','Fullskjerm','full','round wide'):'')+'</div></header>'
}
function home(){
 closeBox();active=-1;setScene(3);document.body.className='home';mixAudio();
 let past=saved.last!==null;
 screenEl.innerHTML=head(true)+'<main class="cover"><div class="eyebrow"><i></i> LOFOTEN &nbsp; / &nbsp; NORGE</div><h1>HAVØRN</h1><p>Den stille himmelen</p><div class="actions">'+btn(past?'continue':'start',past?'Fortsett · del '+(saved.last+1):'Start spillet','play','primary')+btn('chooser','Velg kapittel','grid','ghost')+'</div>'+(past?btn('start','Les innledningen','book','quiet'):'')+'</main><footer><span>10 kapitler <i></i> Nivå 3–4 av 5</span><button type="button" data-act="theme" class="theme">Spill musikk</button><span>'+icon('pin')+'Reinebringen</span></footer>';
 musicControl();
}
function closeBox(){
 if(modal.open)modal.close();stopSignal();panel='';
}
function openBox(name,title,tag,html,classes='',keep=false){
 const scroll=keep?modal.scrollTop:0;
 if(name!==panel)stopSignal();
 panel=name;modal.className=classes;
 modal.innerHTML='<div class="modalbar"><div><div class="mini">'+tag+'</div><h2 id="modalTitle">'+title+'</h2></div>'+btn('close','Lukk','close','round')+'</div><div class="body">'+html+'</div>';
 if(!modal.open)modal.showModal();
 modal.scrollTop=scroll;
}
function intro(){
 openBox('intro','Den stille himmelen','Feltoppdrag · 14. juni','<div class="banner" style="background-image:url(media/1.jpg)"></div><p>«Ser du den hvite halen? Det er Saga. Hun har to unger på Gimsøy.»</p><p>Liv Nymo fra feltstasjonen står ved roret. Flere havørner i Lofoten er funnet døde. Fra resten av Nord-Norge kommer det bare meldinger om friske fugler.</p><p>Du leder feltlaget. Finn ut hva som har rammet ørnene, og stans nye tilfeller før Saga og ungene blir syke.</p>'+tip('Trykk på markøren i bildet eller knappen under motivet. Du kan bytte kapittel når som helst. Spillet husker fremdriften på denne enheten.')+'<p class="small">Fiktiv historie med dramatiserte landskap, oppdiktede funn og et eget rutekart for spillet.</p>'+btn('enter','Dra til Henningsvær','play','primary',0));
}
function enter(i){
 closeBox();active=i;sub=current().pos;saved.last=i;save();document.body.className='game';setScene(i+1);if(beach())media[5].currentTime=0;draw();startSound()
}
function draw(){
 const c=chapters[active],done=current().done,n=step().prop??c.prop;
 let pos=(active===3&&sub===1)?[89,30]:active===9&&sub===1?[25,86]:c.xy;
 let label=done?'Se resultat':sub?step().title:c.task;
 screenEl.innerHTML=head()+'<div class="stage"><button class="hotspot" style="left:'+pos[0]+'%;top:'+pos[1]+'%" data-act="task" aria-label="'+label+'">'+icon(done?'check':'plus')+'</button></div><main class="caption"><div><div class="eyebrow">'+icon('pin')+c.place+' <i></i> '+c.when+'</div><h1>'+c.name+'</h1><p>'+(done?c.note:c.story)+'</p></div><button class="inspect" data-act="task">'+propImg(n)+'<span><small>'+(done?'Kapittel løst':'Oppgave '+(sub+1)+' av '+steps[active].length)+'</small>'+label+'</span></button></main>';
}
function chooser(){
 openBox('chooser','Velg kapittel','Testversjon · '+count()+' av 10 løst','<p class="hinttext">Hopp fritt mellom kapitlene. Tidligere spor følger med i feltboka.</p><div class="chapterList">'+chapters.map((c,i)=>'<button data-act="enter" data-v="'+i+'" class="chap'+(active===i?' here':'')+'"><div style="background-image:url(media/'+(i+1)+'.jpg)"><span>'+two(i+1)+'</span>'+(saved.chapters[i]?.done?icon('check'):'')+'</div><b>'+c.place+'</b><small>'+c.name+'</small></button>').join('')+'</div><div class="bottom">'+btn('intro','Innledning','book','quiet')+(active>=0?btn('reset','Start denne delen på nytt','reset','quiet'):'')+'</div>','spread')
}
function kit(){
 openBox('kit','Rekvisitter','Feltutstyr · 12 gjenstander','<p class="hinttext">Velg en gjenstand for å se den nærmere og åpne tilhørende kapittel.</p><div class="kit">'+props.map((q,n)=>'<button data-act="prop" data-v="'+n+'">'+propImg(n)+'<span>'+q[0]+'</span></button>').join('')+'</div>','spread')
}
function showProp(n){
 let p=props[n];openBox('prop',p[0],'Rekvisitt · del '+two(p[2]),'<div class="specimen">'+propImg(n)+'</div><p>'+p[1]+'</p><div class="bottom">'+btn('kit','Alle rekvisitter','bag')+btn('enter','Åpne del '+p[2],'play','primary',p[2]-1)+'</div>','narrow')
}
function journal(){
 let s=chapters.map((q,i)=>saved.chapters[i]?.done||i<active?'<li><b>'+two(i+1)+' · '+q.place+'</b> <small>'+(saved.chapters[i]?.done?'Bekreftet':'Utdrag')+'</small><p>'+q.note+'</p></li>':'').join('');
 openBox('notes','Feltbok','Bevis og observasjoner','<div class="anatomy">'+propImg(11)+'<p>Funnene fra løste kapitler er bekreftet. Utdrag lar deg teste senere kapitler uten å miste spor.</p></div><ol class="notes">'+(s||'<li>Du har ingen funn ennå.</li>')+'</ol>'+btn('chooser','Velg kapittel','grid'));
}
function audioPanel(){
 openBox('audio','Lyd og musikk','Lydinnstillinger',btn('mute',saved.sound?'Slå av all lyd':'Slå på lyd',saved.sound?'mute':'sound')+'<label class="vol">Musikk<input id="music" type="range" min="0" max="100" value="'+saved.music+'"></label><label class="vol">Vind<input id="wind" type="range" min="0" max="100" value="'+saved.wind+'"></label><label class="vol">Sjø<input id="sea" type="range" min="0" max="100" value="'+saved.sea+'"></label><label class="vol">Fugler<input id="birds" type="range" min="0" max="100" value="'+saved.birds+'"></label><p class="small">Oppgavesignalene har egen styrke. Du kan også lese dem som pulser.</p>','narrow')
}
function task(keep=false){
 if(current().done)return result();
 let st=step(),s=state(),c=chapters[active];
 openBox('task',st.title,'Del '+two(active+1)+' · '+c.place+' · Nivå '+String(c.level).replace('.',',')+' / 5','<div class="lead">'+propImg(st.prop??c.prop)+'<p>'+st.intro+'</p></div>'+st.body()+'<div id="response" role="status"></div><div class="hints" id="hints">'+hintHtml()+'</div><div class="bottom taskbuttons">'+btn('hint','Hint '+(s.hints||0)+'/3','hint','quiet')+btn('retry','Nullstill','reset','quiet')+btn('check',st.success||'Sjekk svar','check','primary')+'</div>','puzzle',keep)
}
function hintHtml(){return step().hint.slice(0,state().hints||0).map((h,i)=>'<p><b>Hint '+(i+1)+'</b> · '+h+'</p>').join('')}
function feedback(msg){let el=$('response');el.textContent=msg;el.scrollIntoView({block:'nearest'})}
function check(){
 if(!step().ok()){let msg=step().bad;
 if(active===2&&sub===0){let p=state().pick||[],z=trailStats(p);msg=z.at!=='T'?'Ruta må gå helt opp til T.':!p.includes('D')?'Du mangler bæreselen fra D.':z.longest>24?'Én etappe er lengre enn 24 poeng.':'Ruta koster mer enn 69 poeng.'}
 feedback(msg);return;}
 stopSignal();
 if(sub<steps[active].length-1){
  current().pos=++sub;save();draw();
  let text={2:'Fjellaget har nådd toppen. To døde ørner ligger på hver sin side av hylla.',3:'Liv merker av lever og milt i begge journalene. Nå henter hun frem bildene fra elektronmikroskopet.',8:'Du har funnet rekkefølgen. Nå må du velge rett melding og kallesignal.',9:'Mottakeren bekrefter at alle tre tilhører samme familie. Nå gjenstår rapporten.'}[active];
  openBox('next',step().title,'Første oppgave løst','<p>'+text+'</p>'+btn('task','Fortsett','play','primary'),'narrow')
 }else{current().done=true;save();draw();result()}
}
function result(){
 const q=chapters[active],final=active===9;
 openBox('result',final?'Saga og ungene er i live':q.place,'Del '+two(active+1)+' løst · '+count()+' av 10', (final?'<div class="banner" style="background-image:url(media/10.jpg)"></div>':'')+'<p>'+q.result+'</p>'+(final?tip(count()===10?'Du har løst alle ti kapitlene. Takk for at du spilte!':'Du har løst finalen. I kapittelvelgeren kan du se hvilke deler som gjenstår.'):tip('Feltboka er oppdatert.'))+'<div class="bottom">'+btn('reset','Spill delen igjen','reset','quiet')+(final?btn('chooser','Velg kapittel','grid','primary'):btn('enter','Neste · '+chapters[active+1].place,'play','primary',active+1))+'</div>')
}
function selectVal(key,val){
 const s=state(),a=s[key]??=[],max=key==='pick'?(step().max||1):1;
 if(a.includes(val))a.splice(a.indexOf(val),1);
 else{if(max===1)a.length=0;else if(a.length===max){feedback('Fjern et av valgene ved å trykke på det igjen.');return}a.push(val)}
 s[key]=a;save();task(true)
}
function updateFocus(value){
 let s=state(),ix=s.sample||0;s.focus=+value;let d=Math.abs(s.focus-[68,34,82][ix]);
 if(d<=4){s.sharp??=[];if(!s.sharp.includes(ix)){s.sharp.push(ix);const b=modal.querySelector('[data-act="sample"][data-v="'+ix+'"]');if(b&&!b.textContent.includes('✓'))b.prepend('✓ ')}}
 $('clarity').textContent=clarity(ix,s.focus);$('glass').style.filter='blur('+(d*.125)+'px)';save()
}
document.addEventListener('input',e=>{
 let k=e.target.id;
 if(k==='focus')updateFocus(e.target.value);
 if(k==='music'||k==='wind'||k==='sea'||k==='birds'){saved[k]=+e.target.value;save();startSound()}
});
for(const event of ['pointerdown','touchend','keydown']){
 document.addEventListener(event,unlockTitle,{capture:true,passive:true});
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');
 if(!el){
  if(!modal.open)unlockTitle(e);
  return
 }
 const act=el.dataset.act,v=el.dataset.v,n=Number(v);
 if(act==='theme'){toggleTheme();return}
 if((!playing||(saved.music&&media[0].paused)||audioCtx?.state==='suspended')&&act!=='mute'&&saved.sound)startSound();
 switch(act){
 case 'start':case 'intro':intro();break;
 case 'continue':enter(saved.last);break;
 case 'home':home();break;
 case 'enter':enter(n);break;
 case 'chooser':chooser();break;
 case 'close':closeBox();break;
 case 'audio':audioPanel();break;
 case 'mute':saved.sound=!saved.sound;save();startSound();if(active>=0)draw();else screenEl.querySelector('[data-act="audio"]').outerHTML=audioButton();audioPanel();break;
 case 'full': if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(()=>notify('Fullskjerm er ikke tilgjengelig.'));break;
 case 'clear':document.body.classList.add('clear');break;
 case 'kit':kit();break;
 case 'journal':journal();break;
 case 'prop':showProp(n);break;
 case 'task':task();break;
 case 'check':check();break;
 case 'reset':openBox('reset','Start del '+(active+1)+' på nytt?','Testversjon','<p>Svar og hint i dette kapitlet slettes. De andre kapitlene beholder fremdriften sin.</p><div class="bottom">'+btn('close','Avbryt')+btn('confirmReset','Start på nytt','reset','primary')+'</div>','narrow');break;
 case 'confirmReset':saved.chapters[active]=null;enter(active);break;
 case 'hint':state().hints=Math.min(3,(state().hints||0)+1);save();task(true);$('hints').lastElementChild.scrollIntoView({block:'nearest'});break;
 case 'retry':{let h=state().hints;current().pages[sub]={hints:h};save();stopSignal();task();break}
 case 'replay':replay(n);break;
 case 'up':case 'down':{let a=state().digits??=[0,0,0,0];a[n]=(a[n]+(act==='up'?1:9))%10;save();task(true);break}
 case 'inspect':{let a=state().opened??=[];if(!a.includes(n))a.push(n);save();task(true);break}
 case 'path':{let a=state().pick??=[];if(trailStats([...a,v]))a.push(v);save();task(true);break}
 case 'undo':state().pick?.pop();save();task(true);break;
 case 'sector':{state().sector=n;let a=state().visited??=[0];if(!a.includes(n))a.push(n);save();task(true);break}
 case 'sample':state().sample=n;save();task(true);updateFocus(state().focus??12);break;
 default:selectVal(act,v)
 }
});
document.addEventListener('click',e=>{if(document.body.classList.contains('clear')&&!e.target.closest('[data-act="clear"]'))document.body.classList.remove('clear')});
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')document.body.classList.remove('clear');
 if((e.key==='Enter'||e.key===' ')&&e.target.matches('g[role="button"]')){e.preventDefault();e.target.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
});
modal.addEventListener('cancel',e=>{e.preventDefault();closeBox()});
modal.addEventListener('click',e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.x||e.clientX>r.right||e.clientY<r.y||e.clientY>r.bottom)closeBox()}});
// Keep the display in sync if the browser suspends audio or restores a tab.
for(const event of ['playing','pause','error'])media[0].addEventListener?.(event,musicControl);
home();
startTitle();
