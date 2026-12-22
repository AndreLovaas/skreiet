'use strict';
const $=id=>document.getElementById(id), app=$('app'),work=$('work'),book=$('book'),pop=$('pop'),audio=$('audio');
const key='skrova.nordlyset.play.1', setting='skrova.lyd';
const pad=n=>String(n).padStart(2,'0');

const time=t=>[Math.floor(t/60),Math.floor(t%60)].map(pad).join(':');
const get=(k,init)=>{try{return JSON.parse(localStorage.getItem(k))??init}catch{return init}};
let storageOK=true;
function keep(k,s){try{localStorage.setItem(k,JSON.stringify(s))}catch{storageOK=false}}
const fresh=(n=1)=>({n,briefed:n>1,seconds:0,wrong:0,hints:Array(10).fill(0),found:[],d:startDraft(n),won:false,solved:false});
const chapterKey=key+'.chapter',lastKey=key+'.last';
function readRun(slot){
 const S=get(slot,null);
 if(!S?.d||!Number.isInteger(S.n)||S.n<1||S.n>scenes.length)return null;
 // Older saves have one tape counter and no alignment control.
 if(S.n===2)S.d.digits=Object.assign(Array(6).fill(0),S.d.digits);
 if(S.d.shift==null)S.d.shift=0;
 return S;
}
let mainRun=readRun(key),chapterRun=readRun(chapterKey);
let S=get(lastKey,'main')==='chapter'&&chapterRun?chapterRun:mainRun,music=get(setting,true);
let page='cover',paused=false,activeClue=0,reading=false,zoomed=false,kind='',locked=false,marks=true;
let move=!matchMedia('(prefers-reduced-motion: reduce)').matches;
function save(){
 if(!S||Lag.active())return;
 if(S.fromChapter){chapterRun=S;keep(chapterKey,S)}
 else{mainRun=S;keep(key,S)}
}
function setRun(run){
 S=run;locked=false;silence();score?.hush(false);
 keep(lastKey,run.fromChapter?'chapter':'main');
 save();
 if(pop.open)pop.close();
 if(run.won)finish();else play();
}
const hintCount=()=>S.hints.reduce((a,b)=>a+b,0);
const n=()=>S.n, part=()=>scenes[n()-1], task=()=>tasks[n()-1];
const clueId=(i,j)=>10*i+j;
const owner=c=>Math.floor(c/10),idx=c=>c%10;
const clueFile=(type,i,j)=>'media/'+type+i+'-'+j+'.webp?v=8';
const label=c=>scenes[owner(c)-1].items[idx(c)];
const paths={
 team:'M14 20v-2a6 6 0 0 0-12 0v2h12ZM11.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M16 4a3.5 3.5 0 0 1 0 7M17 13q5 .7 5 7h-5',
 chapters:'M3 4h7v6H3zM14 4h7v6h-7zM3 14h7v6H3zM14 14h7v6h-7z',
 book:'M12 6Q6 2 2 5v15q4-3 10 0 6-3 10 0V5q-4-3-10 1v14',
 bulb:'M9 17C9 14 5 13 5 9a7 7 0 1 1 14 0c0 4-4 5-4 8zm1 4h4',
 menu:'M3 6h18M3 12h18M3 18h18',sound:'M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14',
 mute:'M3 9h4l5-4v14l-5-4H3zM16 10l5 5m0-5-5 5',
 tick:'M5 12l5 5L20 6', reset:'M4 11a8 8 0 1 1 1 6M4 5v6h6',
 clock:'M12 3a9 9 0 1 0 .01 0M12 7v5l4 2',cross:'M12 2v4m0 12v4M2 12h4m12 0h4M12 5a7 7 0 1 0 .01 0M12 11v2',
 lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
 glass:'M10.5 3a7.5 7.5 0 1 0 .01 0M16 16l5 5',type:'M4 5h16M12 5v15M8 20h8',
 info:'M12 2a10 10 0 1 0 .01 0M12 11v6m0-10v.4',minus:'M5 12h14',check:'M5 12l5 5L20 6'
};
const icon=t=>'<svg class="ico '+t+'" aria-hidden="true" viewBox="0 0 24 24">'+(paths[t]?'<path d="'+paths[t]+'"/>':'<use href="#i-'+t+'"></use>')+'</svg>';
const btn=(a,html,cls='',attr='')=>'<button type="button" class="'+cls+'" data-a="'+a+'" '+attr+'>'+html+'</button>';
const tool=(a,i,l)=>btn(a,icon(i),'round','aria-label="'+l+'" title="'+l+'"');
const pill=(a,i,l,cls='minor')=>btn(a,icon(i)+l,cls);
const closeBtn=a=>tool(a,'close','Lukk');
const small=s=>'<div class="cap">'+s+'</div>';
const p=s=>'<p>'+s+'</p>';
const esc=s=>s.replaceAll('&','&amp;').replaceAll('<','&lt;');
const badge=()=>'<span class="level" aria-label="Nivå '+level(n())+'">Nivå '+level(n())+'<i>'+Array.from({length:4},(_,i)=>'<b class="'+(i<level(n())?'lit':'')+'"></b>').join('')+'</i></span>';
function sceneVideo(i){
 const poster='media/back'+i+'.webp?v=8';
 return '<img class="still" width="768" height="1152" alt="'+scenes[i-1].title+'" fetchpriority="high" src="'+poster+'">'+
  '<video class="film" id="film" muted playsinline loop preload="'+(move?'auto':'none')+'" poster="'+poster+'" src="media/s'+i+'.mp4?v=8" aria-hidden="true"></video>';
}
function artwork(i){return '<div class="art">'+sceneVideo(i)+'</div><div class="veil"></div>'}
function gameHeader(playing=false){
 const brand=Lag.active()?Lag.badgeButton():'<span class="brand">'+icon('logo')+'<span>'+(playing?'Nordlysets ekko':'Skrova feltstasjon')+'</span></span>';
 return '<header>'+brand+'<div class="tools">'+(playing?'<span class="clock">'+icon('clock')+'<span id="time">'+time(S.seconds)+'</span></span>':'')+tool('sound',music&&ctx?'sound':'mute',music&&ctx?'Slå av lyd':'Slå på lyd')+tool('film',move?'pause':'play',move?'Stopp bevegelse':'Start bevegelse')+(document.documentElement.requestFullscreen?tool('full','expand','Fullskjerm'):'')+(playing?tool('menu','menu',Lag.active()?'Spillerom og innstillinger':'Pause og meny'):'')+'</div></header>';
}
function backdrop(){
 let svg='';
 for(let i=0;i<20;i++){const r=i*16;svg+='<path d="M-70 '+(144+r)+' C 40 '+(144+r)+', 125 '+(66+r)+', 198 '+(157+r)+' S 299 '+(380+r)+', 470 '+(303+r)+' S 542 '+(68+r)+', 788 '+(173+r)+'"/>'}
 return '<svg aria-hidden="true" class="bath" viewBox="0 0 700 550">'+svg+'</svg>';
}
// Audio starts only after a user gesture.
let ctx,master,score;
const currentCue=()=>page==='play'?n():page==='end'?11:0;
function initAudio(requestCue=true,explicitClip=false){
 if((!music&&!explicitClip)||paused||document.hidden)return;
 try{
  if(!ctx||ctx.state==='closed'){
   const C=window.AudioContext||window.webkitAudioContext;if(!C)return;
   ctx=new C();master=ctx.createGain();master.connect(ctx.destination);
   score=new Nordlyd(ctx,master,msg=>{$('audioInfo').textContent=msg});
  }
  if(ctx.state!=='running')ctx.resume().catch(()=>{});
  master.gain.value=music?1:0;
  if(music&&requestCue)score?.setScene(currentCue());
  updateTools();
 }catch{}
}
function soundOptions(){
 const values=Nordlyd.levels();
 return '<div class="mixer">'+['Musikk','Vær og sjø'].map((label,i)=>
 '<label>'+label+'<input type="range" min="0" max="100" value="'+values[i]+'" data-volume="'+i+'" aria-label="'+label+'"><output id="vol'+i+'">'+values[i]+' %</output></label>').join('')+
 '<div class="sub">'+(music?'Ledetråder har eget lydnivå.':'Lyden er slått av. Bruk høyttaleren for å slå den på.')+'</div></div>';
}
function tone(f=440,d=.08,amp=.025,lag=0){
 if(!ctx||!music||ctx.state!=='running')return;
 try{
 const t=ctx.currentTime+lag,o=ctx.createOscillator(),g=ctx.createGain();
 o.frequency.value=f;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(amp,t+.014);g.gain.exponentialRampToValueAtTime(.0001,t+d);
 o.connect(g);g.connect(master);o.start(t);o.stop(t+d+.01);
 }catch{}
}
function chord(){[294,440,587].forEach((f,i)=>tone(f,.77,.065,i*.115))}
const recordings=$('recordings');
const tapes=[
 {id:'felt-17',name:'Felt 17',duration:4,note:'Sundet · 16.01.1993',available:()=>S.n>2||(S.n===2&&S.solved)},
 {id:'k-74',name:'K-74',duration:4,note:'Leirvika · 07.03.1974',available:()=>S.n>=3},
 {id:'svar',name:'Kalvens svar',duration:7,note:'Vestfjorden · 17.01.1993',available:()=>S.won}
];
// Derive the unlocked recordings from progress, including pre-update saves.
const availableTapes=()=>S?tapes.filter(t=>t.available()):[];
function archiveButton(cls='minor'){
 return availableTapes().length?pill('recordings','wave','Lydopptak',cls+' archiveBtn'):'';
}
function tapeRow(t){
 return '<div class="trackRow" role="group" aria-label="'+t.name+'"><div class="row apart tapeTitle"><strong>'+t.name+'</strong><span data-clock="'+t.id+'">0:00 / 0:0'+t.duration+'</span></div>'+
  listen(t.id,'Spill av',t.name)+
  btn('replay:'+t.id,icon('reset')+'Spill igjen','listen','aria-label="Spill igjen fra starten av '+t.name+'"')+
  '<div class="playLine" aria-hidden="true"><i data-progress="'+t.id+'"></i></div></div>';
}
function openRecordings(){
 const available=availableTapes();
 if(!available.length)return;
 recordings.innerHTML='<div class="docTitle">'+small('Skrova feltstasjon')+closeBtn('shutRecordings')+'</div>'+
  '<h2 id="recordingTitle">Lydopptak</h2>'+available.map(t=>'<p>'+t.note+'</p>'+tapeRow(t)).join('')+
  playerOptions();
 openDlg(recordings);recordings.scrollTop=0;updateAudio();
}
function closeRecordings(){silence();recordings.close()}
let track='';
const player=new Opptak(audio,message=>{
 track=player.id;
 score?.listen(!!player.run);
 document.querySelectorAll('[data-audio-status]').forEach(el=>el.textContent=message);
 updateAudio();
},audioProgress);
player.useMedia=get('skrova.nativeAudio',false);
function playerOptions(){
 return '<div class="sub" role="status" data-audio-status></div>'+
  '<button type="button" class="switchPlayer" data-a="switchPlayer"></button>';
}
function audioProgress(){
 const position=player.position;
 document.querySelectorAll('[data-progress]').forEach(bar=>{
  const tape=tapes.find(t=>t.id===bar.dataset.progress);
  const fraction=tape.id===track?Math.min(1,position/tape.duration):0;
  bar.style.transform='scaleX('+fraction+')';
 });
 document.querySelectorAll('[data-clock]').forEach(el=>{
  const tape=tapes.find(t=>t.id===el.dataset.clock);
  const seconds=tape.id===track?Math.min(tape.duration,Math.floor(position)):0;
  const label='0:'+pad(seconds)+' / 0:'+pad(tape.duration);
  if(el.textContent!==label)el.textContent=label;
 });
}
function updateAudio(){
 document.querySelectorAll('[data-track]').forEach(b=>{
  const selected=b.dataset.track===track,on=selected&&!!player.run;
  const verb=on?'Pause':selected&&player.offset?'Fortsett':b.dataset.name;
  b.innerHTML=icon(on?'pause':'play')+verb;
  b.setAttribute('aria-label',verb+' · '+b.dataset.title);
  b.setAttribute('aria-pressed',on);
 });
 document.querySelectorAll('[data-a="switchPlayer"]').forEach(b=>{
  b.textContent=player.useMedia?'Bruk spillets lydspiller':'Bruk nettleserens lydspiller';
 });
 audioProgress();
}
function silence(){player.stop()}
function clip(k,mode='auto'){
 if(!music&&mode==='auto')return;
 if(!music&&!player.useMedia)initAudio(false,true);
 player.play(k,ctx,mode==='toggle');
}
function switchPlayer(){
 const id=player.id;
 player.useMedia=!player.useMedia;
 keep('skrova.nativeAudio',player.useMedia);
 if(id)clip(id,'replay');else updateAudio();
}
function listen(id,name,title=name){return btn('listen:'+id,icon('play')+name,'listen','data-track="'+id+'" data-name="'+name+'" data-title="'+title+'"')}
function updateTools(){
 const b=document.querySelector('[data-a="sound"]'),v=document.querySelector('[data-a="film"]');
 if(b){b.innerHTML=icon(music&&ctx?'sound':'mute');b.title=music&&ctx?'Slå av lyd':'Slå på lyd';b.setAttribute('aria-label',b.title)}
 if(v){v.innerHTML=icon(move?'pause':'play');v.title=move?'Stopp bevegelse':'Start bevegelse';v.setAttribute('aria-label',v.title)}
}
function renderPage(mode,html){
 page=mode;document.body.dataset.page=page;app.innerHTML=html;
 const v=$('film');
 if(v){
   v.muted=true;
   v.onplaying=()=>{if(v.readyState>=2&&!v.paused)v.classList.add('visible')};
   v.onerror=v.onemptied=()=>v.classList.remove('visible');
   if(move)startFilm(v);
 }
 window.scrollTo(0,0);if(!storageOK&&mode==='play'){const note=document.querySelector('.report .sub');if(note)note.textContent='Nettleseren blokkerer lagring. Hold fanen åpen mens du spiller.'}if(music&&ctx&&!paused&&!document.hidden)initAudio();
}
function startFilm(v){
 if(v.error)v.load();
 v.play().catch(err=>{
   if($('film')!==v||err.name==='AbortError')return;
   v.classList.remove('visible');move=false;updateTools();
 });
}
function cover(){
 paused=false;score?.hush(false);silence();
 const resume=S&&!S.won;
 document.title='Nordlysets ekko · Skrova 1993';
 renderPage('cover',artwork(10)+backdrop()+gameHeader()+'<section class="intro"><div class="kicker">Lofoten &nbsp;·&nbsp; 17. januar 1993</div><h1>Nordlysets<br><em>ekko</em></h1>'+p('«De følger noe.» Det var det siste Liv sa over radioen. Nå er hun savnet, og spekkhoggerne svømmer mot grunna.')+
 '<div class="row heroAct">'+pill(resume?'resume':S?.fromChapter?'mainRun':'start','play',resume?'Fortsett · del '+n():S?.fromChapter?mainLabel():S?.won?'Spill på nytt':'Start spillet','prime')+pill('lagEntry','team','Flerspiller','minor chooseChapter')+chapterButton()+'</div>'+
 '<div class="row savedLinks">'+btn('help','Slik spiller du','under')+archiveButton('under')+(resume?btn('restart',S.fromChapter?'Start delen på nytt':'Start på nytt','under'):S?.won?btn('ending','Se avslutningen','under'):'')+'</div></section><footer>'+icon('wave')+'<span>10 deler</span><b>·</b><span>Nivå 2–4</span><b>·</b><span>1–8 spillere</span></footer>');
}
function start(){setRun(fresh())}
function chapterButton(){return pill('chapters','chapters','Velg kapittel','minor chooseChapter')}
function mainLabel(){return !mainRun?'Start hovedspillet':mainRun.won?'Se avslutningen i hovedspillet':'Fortsett hovedspillet · del '+mainRun.n}
function chapters(){
 const cards=scenes.map((scene,i)=>{
   const number=i+1;
   return btn('chapter:'+number,'<img width="162" height="142" src="media/thumb'+number+'.webp" alt="">'+
     '<span><small>Del '+pad(number)+' · Nivå '+level(number)+'</small><strong>'+scene.title+'</strong></span>','chapterCard');
 }).join('');
 const other=S?.fromChapter?btn('mainRun',mainLabel(),'minor wide'):
  chapterRun&&!chapterRun.won?btn('resumeChapter','Fortsett valgt kapittel · del '+chapterRun.n,'minor wide'):'';
 popUp('chapters','Velg kapittel',p('Velg en del for å starte den fra begynnelsen. Hovedspillet lagres separat. Du finner tidligere spor i feltboka.')+
  '<div class="chapterList">'+cards+'</div>',other,'Nordlysets ekko');
}
function startChapter(number){
 if(!Number.isInteger(number)||number<1||number>scenes.length)return;
 setRun({...fresh(number),fromChapter:number});
}
function showBriefing(){
 const intro=scenes[0].opening;
 const quote='<blockquote class="transmission">'+icon('wave')+'<span>'+intro.message+'</span></blockquote>';
 popUp('briefing',intro.title,p(intro.role)+p(intro.event)+quote+p(intro.mission),
       btn('dismiss','Undersøk kaia','prime wide'),'Del 01 · Skrova · 17. januar 1993');
}
function play(){
 paused=false;kind='';activeClue=clueId(n(),0);reading=false;zoomed=false;marks=true;
 const i=n(),s=part();
 document.title=s.title+' · Nordlysets ekko';
 const progress='<div class="segments" aria-hidden="true">'+scenes.map((_,j)=>'<b class="'+(j<i-1&&j+1>=(S.fromChapter||1)?'done':j===i-1?'current':'')+'"></b>').join('')+'</div>';
 const image='<div class="photo" id="photo">'+sceneVideo(i)+s.pos.map(([x,y],j)=>btn('clue:'+clueId(i,j),'<i></i>','pin','aria-label="Undersøk '+s.items[j]+'" style="left:'+x/10.24+'%;top:'+y/15.36+'%"')).join('')+tool('pins','cross','Skjul eller vis spor')+'</div>';
 const list=s.items.map((name,j)=>btn('clue:'+clueId(i,j),'<img width="178" height="176" alt="" src="'+clueFile('detail',i,j)+'"><span>'+name+'</span><i></i>','item')).join('');
 const opening=i===1?pill('briefing','wave','Les oppdraget igjen','recap'):'';
 renderPage('play',gameHeader(true)+'<section class="stage">'+image+'<article class="report"><div class="row apart">'+small('Del '+pad(i)+' / 10')+badge()+'</div>'+progress+'<h2>'+s.title+'</h2>'+p(s.story)+opening+'<div class="finds">'+small('Spor på stedet')+'<span id="count"></span></div><div class="items">'+list+'</div><div class="row options">'+pill('book','book','Feltbok')+archiveButton()+pill('hint','bulb','Hint')+'</div>'+pill('work','lock',task()[0],'prime wide')+'<div class="sub">'+(i===1?'Undersøk sporene og løs oppgaven for å gå videre.':'')+'</div></article></section>');
 updateFound();
 if(S.solved)success();
 else if(i===1&&!S.briefed)showBriefing();
}
function updateFound(){
 if(page!=='play')return;
 const codes=part().items.map((_,j)=>clueId(n(),j));
 $('count').textContent=codes.filter(c=>S.found.includes(c)).length+' / 3';
 for(const c of codes)document.querySelectorAll('[data-a="clue:'+c+'"]').forEach(b=>{
   const seen=S.found.includes(c);b.classList.toggle('seen',seen);b.querySelector('i').innerHTML=seen?icon('tick'):b.classList.contains('pin')?'':icon('glass');
 });
}
function finish(){
 S.won=true;activeClue=100;save();silence();renderPage('end',artwork(10)+backdrop()+gameHeader()+'<section class="intro"><div class="kicker">Vestfjorden &nbsp;·&nbsp; Saken er løst</div><h1>To finner<br><em>i mørket</em></h1>'+p('Først er det stille. Så svarer en lys, ustø tone. Kalven kommer opp ved siden av Skard. Liv trekker av seg hodetelefonene. «Den lyden har vi aldri hatt på bånd.»')+p('Ved daggry sender dere Holms ordre og de to opptakene til stiftelsen. Under nordlyset fortsetter flokken ut på åpent hav.')+'<div class="stats">'+time(S.seconds)+' &nbsp;·&nbsp; '+hintCount()+' hint &nbsp;·&nbsp; '+S.wrong+' feilforsøk</div><div class="row">'+listen('svar','Hør svaret')+(Lag.active()?btn('lagExit',Lag.host()?'Avslutt rommet':'Forlat rommet','minor'):btn('home','Til start','minor'))+btn('book','Feltbok','minor')+archiveButton()+'</div></section>');
}
function openDlg(d){
 if(d.open)return;
 if(d.showModal){d.showModal();return}
 d.classList.add('legacyDialog');
 d.setAttribute('open','');d.open=true;
 d.close=()=>{d.open=false;d.removeAttribute('open')};
}
function popUp(type,title,text,buttons,tag=''){
 pop.dataset.view=type;
 kind=type;pop.innerHTML=(type==='success'?'':closeBtn('dismiss'))+small(tag||'Nordlysets ekko')+'<h2 id="ptitle">'+title+'</h2>'+text+'<div class="row popBtns">'+buttons+'</div>';openDlg(pop);pop.scrollTop=0;
}
function dismiss(){
 if(kind==='success'){if(Lag.active()){Lag.room();return}nextPart();return}
 if(kind==='chapters'&&page==='play'&&paused){pauseGame();return}
 if(kind==='briefing'){S.briefed=true;save()}
 pop.close();kind='';unpause();
}
function unpause(){paused=false;if(move&&$('film'))startFilm($('film'));if(music)initAudio()}
function help(){
 popUp('help','Slik spiller du',p('Du er feltassistent på Skrova. Følg sporene etter Liv gjennom ti steder i Lofoten. Start ved fiskemottaket.')+p('Trykk på lyspunktene i bildet eller på sporene i lista. I feltboka kan du forstørre bilder, lese teksten og hente fram tidligere funn. Velg «Lydopptak» for å høre opptakene igjen. Du finner dem også på startsiden.')+p('Den store knappen åpner oppgaven. Du har så mange forsøk du vil. Hvert sted har to hint og en løsning. Tiden teller opp, og du kan ta pause.')+p(storageOK?'Spillet lagres i denne nettleseren. Under «Flerspiller» kan opptil åtte spille på hver sin skjerm. Lag et rom, velg startkapittel og inviter med lenke, QR-kode eller romkode. Alle kan prøve svar og dele meldinger. Verten går videre når laget er klart.':'Lagring er slått av i nettleseren. Hold fanen åpen mens du spiller.'),btn('dismiss','Forstått','prime')+btn('gallery','Se scenene','minor'));
}
function pauseGame(){
 if(Lag.active()){Lag.room();return}
 paused=true;silence();$('film').pause();if(ctx)ctx.suspend().catch(()=>{});save();
 popUp('menu','Pause',p('Del '+n()+' av 10 · '+part().title)+p(storageOK?'Fremdriften er lagret i denne nettleseren.':'Lagring er slått av. Hold denne fanen åpen.')+soundOptions(),btn('dismiss','Fortsett','prime')+chapterButton()+btn('help','Slik spiller du','minor')+btn('home','Til start','minor'));
}
function showHint(more=false){
 let i=n()-1;
 if(more||!S.hints[i]){
  const wanted=Math.min(3,S.hints[i]+1);
  if(Lag.active()&&!Lag.act('hint',wanted))return;
  S.hints[i]=wanted;save();
 }
 const h=S.hints[i];popUp('hint',task()[0],hints[i].slice(0,h).map((v,j)=>p('<strong>'+(j===2?'Løsning':'Hint '+(j+1))+'</strong><br>'+v)).join(''),btn('dismiss','Tilbake','prime')+(h<3?btn('more',h===2?'Vis løsning':'Neste hint','minor'):''),'Del '+pad(n())+' · '+part().title);
}
function success(){
 const k=n(),panel=k===2?tapeRow(tapes[0])+playerOptions()+'<div class="sub">Du finner opptaket igjen under «Lydopptak».</div>':'';
 const waiting=Lag.active()&&!Lag.host();
 const team=Lag.active()?p('<strong>'+Lag.solver()+' løste oppgaven.</strong>'+(waiting?' Venter på at verten går videre.':'')):'';
 const next=waiting?'':btn('next','Fortsett til '+(k===9?'Vestfjorden':scenes[k].title.toLocaleLowerCase('nb-NO')),'prime');
 popUp('success',k===7?'Du fant Liv!':k===9?'Manuell drift':'Spor bekreftet',team+p(task()[2])+panel,next+(Lag.active()?Lag.badgeButton():'')+(k>2?archiveButton():''),'Del '+pad(k)+' fullført');
 updateAudio();
}
function nextPart(){if(Lag.active()){Lag.advance();return}silence();pop.close();S.n++;S.d=startDraft(S.n);S.solved=false;save();play()}
function solved(){
 if(S.solved)return;
 S.solved=true;work.close();score?.focus(false);silence();save();
 if(n()===10){score?.hush(true);finish();setTimeout(()=>{if(page==='end'&&!track&&!document.hidden&&!recordings.open&&!book.open)clip('svar');score?.hush(false)},1100);return}
 success();if(n()===2)clip('felt-17','replay');else chord();
}
function options(){
 let html='';
 const order=[n(),...Array.from({length:n()-1},(_,k)=>k+1)];
 for(const i of order)html+='<optgroup label="'+pad(i)+' · '+scenes[i-1].title+'">'+scenes[i-1].items.map((title,j)=>'<option value="'+clueId(i,j)+'" '+(activeClue===clueId(i,j)?'selected':'')+'>'+title+'</option>').join('')+'</optgroup>';
 return '<div class="selectwrap"><select aria-label="Velg spor fra feltboka" data-source>'+html+'</select>'+icon('down')+'</div>';
}
function setClue(c){
 if(owner(c)<1||owner(c)>n()||idx(c)>2)return;
 activeClue=c;reading=false;zoomed=false;
 if(!S.found.includes(c)){
  if(Lag.active())Lag.act('found',c);else S.found.push(c);
 }
 updateFound();save();
}
function evidence(full){
 const c=activeClue,i=owner(c),j=idx(c);
 const photo='<img class="paper" draggable="false" fetchpriority="high" alt="'+label(c)+'" src="'+clueFile('prop',i,j)+'">';
 return '<div class="docTitle">'+small('Del '+pad(i)+' · '+scenes[i-1].title)+(full?archiveButton()+closeBtn('shutBook'):'')+'</div>'+options()+
 (reading?'<div class="transcript" tabindex="0">'+esc(notes[i-1][j])+'</div>':btn(full?'zoom':'enlarge',photo,'document '+(full&&zoomed?'zoomed':''),'aria-label="Forstørr eller forminsk bildet"'))+
 '<div class="docTools">'+tool('before','prev','Forrige spor')+pill('read',reading?'glass':'type',reading?'Se bilde':'Les tekst')+(reading?'':tool(full?'zoom':'enlarge',full&&zoomed?'minus':'zoom','Endre størrelse'))+tool('after','next','Neste spor')+'</div>';
}
function drawEvidence(){
 if(work.open)$('side').innerHTML=evidence(false);
 if(book.open)book.innerHTML=evidence(true);
}
function openBook(c){setClue(c);book.innerHTML=evidence(true);openDlg(book);book.scrollTop=0}
function switchClue(dir){
 const id=(owner(activeClue)-1)*3+idx(activeClue),total=n()*3;
 const next=(id+dir+total)%total;
 setClue(clueId(1+Math.floor(next/3),next%3));drawEvidence();
}
function closeBook(){book.close();zoomed=false;drawEvidence()}

const section=(s,html)=>'<div class="block"><h3>'+s+'</h3>'+html+'</div>';
const selected=yes=>'aria-pressed="'+yes+'"';
const choice=(arr,prop='a',cols=2)=>'<div class="choices" style="--cols:'+cols+'">'+arr.map(v=>btn('one:'+prop+':'+v,v,'pick',selected(S.d[prop]===v))).join('')+'</div>';
function many(arr,max,prop='picks',cols=2){
 const list=S.d[prop];return '<div class="choices" style="--cols:'+cols+'">'+arr.map(v=>{
 const ix=list.indexOf(v);
 return btn('add:'+prop+':'+max+':'+v,(ix<0?'':'<i>'+(ix+1)+'</i>')+v,'pick',selected(ix!==-1))
 }).join('')+'</div>';
}
const sequence=(seq,count,from='')=>'<div class="sequence">'+(from?'<span>'+from+'</span>':'')+Array.from({length:count},(_,j)=>'<span class="'+(seq[j]?'used':'')+'">'+(seq[j]||'·')+'</span>').join('')+'</div>';
function wheels(count,clock=false,offset=0){
 return '<div class="wheels">'+S.d.digits.slice(offset,offset+count).map((v,i)=>(clock&&i===2?'<b>:</b>':'')+'<div>'+tool('digit:'+(i+offset)+':1','down','Øk siffer '+(i+1))+'<strong>'+v+'</strong>'+tool('digit:'+(i+offset)+':-1','down','Senk siffer '+(i+1))+'</div>').join('')+'</div>';
}
function tape(){
 const counter=(name,offset)=>'<div role="group" aria-label="'+name+'">'+small(name)+wheels(3,false,offset)+'</div>';
 return '<div class="tape">'+small('Kassettspiller · Felt 17')+choice(['Side A','Side B'],'b')+
  '<p class="calibration">Livs merknad på spilleren<br><em>«Ved starten av sjarkopptaket viste telleren '+String(tapeOffset).padStart(3,'0')+'. Avviket er det samme på hele båndet.»</em></p>'+
  '<div class="counters">'+counter('Start',0)+counter('Stopp',3)+'</div></div>';
}
function counter(min,max,suffix){
 const a=S.d.a;
 return '<div class="increment">'+tool('count:-1:'+min+':'+max,'minus','Trekk fra')+'<span>'+(a===''?'–':+a>0&&min<0?'+'+a:a)+' '+suffix+'</span>'+btn('count:1:'+min+':'+max,'+','round','aria-label="Legg til"')+'</div>';
}
const seconds=(v,signed=false)=>(signed&&v>0?'+':'')+(v/10).toFixed(1).replace('.',',').replace('-','−')+' s';
const traceOffset=()=>10*(S.d.shift+labDelay);
const firstCalls=()=>'Første kall på skjermen · K-74 '+seconds(2)+' · Felt 17 '+seconds(2+labDelay+S.d.shift);
function wave(){
 let traces='';
 for(let r=0;r<2;r++){
  let strokes='';
  for(let i=0;i<400;i+=2){let t=i/100,a=1;
   for(const [m,d] of [[.22,.37],[.86,.36],[1.59,1.18],[3.13,.06]]){
    if(t>=m&&t<m+d)a+=Math.pow(Math.sin((t-m)/d*Math.PI),.73)*(d<.1?31:d<.5?19:29)*(.75+.22*Math.abs(Math.sin(42.2*t))+r*.03);
   }
   strokes+='M'+i+' '+(43+84*r-a).toFixed(1)+'v'+(a*2).toFixed(1);
  }
  traces+='<path '+(r?'id="fieldTrace" transform="translate('+traceOffset()+' 0)"':'')+' d="'+strokes+'"/>';
 }
 const slider=(id,label,min,max)=>'<div class="adjust"><label for="'+id+'">'+label+'</label><output for="'+id+'" id="'+id+'Value">'+seconds(S.d[id],id==='shift')+'</output>'+
  '<input id="'+id+'" type="range" min="'+min+'" max="'+max+'" step="1" value="'+S.d[id]+'" aria-valuetext="'+seconds(S.d[id])+'" '+(id==='shift'?'aria-describedby="onsets"':'')+'></div>';
 return '<div class="scope"><svg viewBox="0 0 400 168" role="img" aria-label="K-74 øverst og Felt 17 nederst. Se utskriften i feltboka for tekstversjonen." fill="none" stroke="currentColor" stroke-width="1.6">'+traces+'</svg><b style="left:'+S.d.cursor*2.5+'%"></b></div>'+
  '<div class="apart row ticks"><span>0</span><span>1</span><span>2</span><span>3</span><span>4 s</span></div>'+
  '<div class="sub" id="onsets">'+firstCalls()+'</div>'+slider('shift','Flytt Felt 17',-7,7)+slider('cursor','Markør for kneppet',0,40);
}
function chart(){
 const cells=[['A2',150,430],['B4',270,670],['C3',390,550],['D2',510,430],['E2',630,430],['D4',510,670],['C5',390,790],['F5',750,790]];
 const route=S.d.picks.map(v=>cells.find(r=>r[0]===v).slice(1).join(',')).join(' ');
 return '<div class="chart"><img src="'+clueFile('prop',5,1)+'" alt="Sjøkart over Vestfjorden"><svg viewBox="0 185 900 710" aria-hidden="true"><polyline points="'+route+'" stroke="#ac431f" fill="none" stroke-width="8" stroke-linejoin="round" stroke-dasharray="9 5"/></svg>'+
 cells.map(([code,x,y])=>{let i=S.d.picks.indexOf(code);return btn('add:picks:4:'+code,'<i>'+(i<0?'':i+1)+'</i>','node',selected(i>=0)+' aria-label="'+code+'" title="'+code+'" style="left:'+x/9+'%;top:'+(y-185)/7.1+'%"')}).join('')+'</div>'+sequence(S.d.picks,4);
}
function plan(){
 const cells=[['V','Port',0,2],['01','Vakt',0,1],['02','Fordeling',1,1],['03','Kontroll',2,1],['04','Pumper',2,2],['A','Arkiv',1,0],['B','Bånd',2,0],['C','Lager',1,2]];
 return '<div class="plan"><svg preserveAspectRatio="none" viewBox="0 0 300 300"><path d="M50 250V150H250V250H150M150 150V50H250"/></svg>'+cells.map(([code,name,col,row])=>{
 const ix=S.d.picks.indexOf(code);return btn('add:picks:5:'+code,'<b>'+code+'</b>'+name,'room',selected(ix>=0||code==='V')+' style="grid-area:'+(row+1)+'/'+(col+1)+'" '+(code==='V'?'disabled':''))}).join('')+'</div>'+btn('add:picks:5:Stans','Stans vifta','pick wide',selected(S.d.picks.includes('Stans')))+sequence(S.d.picks,5,'V');
}
function wiring(){
 const d=S.d,pos=i=>30+60*(i-1),x=d.held===0?210:pos(d.plug[0]),y=d.held===1?210:pos(d.plug[1]),v='M'+x+' '+(d.held===0?107:45)+' Q'+x+' 134 '+(x+y)/2+' 134 T'+y+' '+(d.held===1?107:45);
 return '<div class="panel"><svg viewBox="0 0 420 157" aria-hidden="true">'+[14,10,4].map((w,i)=>'<path d="'+v+'" fill="none" stroke="'+['#22190e','#c68a1f','#ffd879'][i]+'" stroke-width="'+w+'" stroke-linecap="round"/>').join('')+'</svg><div class="ports">'+Array.from({length:7},(_,i)=>{
 const plugIndex=d.plug.indexOf(i+1),filled=plugIndex!==-1&&d.held!==plugIndex;
 return btn('plug:'+(i+1),'<i></i>'+(i+1),'port '+(filled?'filled':''),'aria-label="Kontakt '+(i+1)+(filled?' med plugg':' ledig')+'"');
 }).join('')+'</div></div><div class="sub">'+(d.held===null?'Trykk på pluggen du vil flytte.':'Velg en ledig kontakt for pluggen.')+'</div>';
}
function finale(){
 const d=S.d;
 if(!d.safe)return section('Dybder på leia',many(['2 m','14 m','6 m','1 m','9 m'],3,'picks',3)+sequence(d.picks,3));
 const j=d.play.length;
 const news=['Liv får øye på kalven inne ved land. Hvilken sender skal kalle først?','Kalven har passert Kalvneset. Neste post er klar.','Begge er gjennom Sundet. Du ser lykta på Ytterskjer.','To finner passerer Ytterskjer. Det er dypt vann foran dem.'];
 return '<div class="radio">'+small('Havsula · manuell sending')+'<div class="radioText" aria-live="polite">'+(locked?icon('wave')+' Kallet går ut. Vent på kalven …':news[j])+'</div>'+sequence(d.play,3)+'<div class="choices" style="--cols:2">'+codes.map(v=>btn('radio:'+v,v,'pick',locked?'disabled':'')).join('')+'</div>'+btn('radio:Av','Slå av','prime wide',locked?'disabled':'')+'</div>';
}
function mechanism(){
 const d=S.d;
 switch(n()){
 case 1:return section('Hvilken spekkhogger?',choice(['Una','Bratt','Skard','Sølv']))+section('Fire steder i tidsrekkefølge',many(places,4))+
  section('Hvilken båt så henne igjen etter det lengste oppholdet?',choice(['Silda','Frøya','Svala','Borg','Røstvær','Lynet'],'b'));
 case 2:return tape();
 case 3:return tapeRow(tapes[1])+tapeRow(tapes[0])+playerOptions()+wave()+section('Lyden i Sundet',choice(['Ragna selv','Motorstøy','Avspilling av K-74','Et nytt svar fra Skard']));
 case 4:return section('Korreksjon av kameratid',counter(-9,9,'min'))+section('Bildene som sammenfaller med toppene',many(['013','014','015','016','017','018'],4,'picks',3));
 case 5:return chart()+section('Tid fra kall til observasjon',counter(0,59,'min'));
 case 6:return section('Merket på enheten',choice(['H-3','S-2','H-2','S-3'], 'a',4))+section('To tegn på ny tilkobling',many(['Rur på huset','Gul kappe','Blank plugg','Seks bolter'],2))+section('Minutter fra første utslag',wheels(2));
 case 7:return section('Innpassering',wheels(4,true))+plan();
 case 8:return section('Dokumenter i datoorden',many(['Ordre 14–93','Brojournal','Kurveutskrift','Arkivkort K-74','Vaktbok','Brev fra styret'],4))+section('Fra utløsning til virkning',many(['Kursendring','Båndsløyfe','Nordlys','Lydgiver','Feltutslag','Tidevann'],4,'trail'));
 case 9:return wiring()+section('Tidligere senderrekkefølge',many(codes,4,'picks',4));
 case 10:return finale();
 }
}
function openWork(){
 if(S.solved){success();return}
 $('workname').innerHTML=small('Del '+pad(n())+' · Nivå '+level(n()))+'<h2>'+task()[0]+'</h2>';
 $('wtools').innerHTML=tool('book','book','Feltbok')+tool('hint','bulb','Hint')+closeBtn('shutWork');
 openDlg(work);score?.focus(true);setClue(activeClue);drawEvidence();rebuild();$('scroll').scrollTop=0;
}
function instruction(){
 if(Lag.active()&&n()===10&&S.d.safe)return '<div class="guide">Senderen er felles for hele laget.</div>';
 if([1,4,5,7,8,9,10].includes(n())&&!S.d.safe)return '<div class="guide">Velg i rekkefølge. Trykk på et valg igjen for å fjerne det.</div>';
 return '';
}
function mobileBook(){
 const thumbs=part().items.map((title,j)=>btn('enlarge:'+clueId(n(),j),
   '<img src="'+clueFile('detail',n(),j)+'" alt="'+title+'">','miniClue')).join('');
 return '<div class="mobileBook">'+thumbs+pill('book','book','Åpne feltboka')+'</div>';
}
function rebuild(){
 const old=document.activeElement?.dataset?.a,scroll=$('scroll').scrollTop;
 $('puzzle').innerHTML=p(n()===10&&S.d.safe?'Leia er klar. Bruk vaktinstruksen fra kontrollrommet til å velge senderen ved neste post. Vent på beskjed fra Liv før hvert bytte.':task()[1])+mobileBook()+instruction()+mechanism();
 const confirm=['','Sjekk ruta','Spill av','Sjekk analysen','Sjekk bildene','Bekreft kurs','Send dykkemelding','Åpne døra','Lever bevis','Ta over','Bekreft leia'][n()];
 $('actions').innerHTML='<div id="response" role="alert"></div><div class="row">'+(n()===10&&S.d.safe?'':btn('test',confirm,'prime'))+(Lag.active()&&S.d.safe?'':btn('clear','Nullstill','minor',locked?'disabled':''))+(Lag.active()?Lag.badgeButton():'')+'</div>';
 updateAudio();
 if(old)Array.from(work.querySelectorAll('button')).find(b=>b.dataset.a===old)?.focus({preventScroll:true});
 $('scroll').scrollTop=scroll;
}
function notice(s,wrong=false){
 if(wrong){S.wrong++;tone(146,.27,.045);save()}
 $('response').textContent=s;$('response').scrollIntoView({block:'nearest'});
}
function radio(v){
 if(Lag.active()){Lag.call(v);return}
 if(locked)return;const d=S.d,res=transmit(d,v);
 if(res){notice(res,true);return}
 if(v==='Av'){if(!check(n(),d))solved();return}
 locked=true;clip('felt-17');rebuild();
 const state=S;setTimeout(()=>{
   if(S!==state||d!==S.d)return;
   d.play.push(v);locked=false;save();tone(720,.25,.04);
   if(work.open)rebuild();
 },4200);
}
function edit(op,x,y,z){
 if(locked)return;
 const d=S.d;
 switch(op){
 case 'one':d[x]=y;if(n()===2)d.a=y.slice(-1);break;
 case 'digit':d.digits[x]=(d.digits[x]+Number(y)+10)%10;break;
 case 'count':d.a=String(Math.max(+y,Math.min(+z,Number(d.a)+Number(x))));break;
 case 'add':
  if(!togglePick(d[x],z,Number(y))){notice('Trykk på et valgt felt for å fjerne det før du velger et nytt.');return}break;
 case 'plug':{const err=plug(d,Number(x));if(err){notice(err);return}break}
 case 'clear':S.d=startDraft(n());break;
 case 'test':{
   if(Lag.active()){Lag.submit();return}
   const err=check(n(),d);
   if(n()===10&&!d.safe&&match(d.picks,['6 m','9 m','14 m'])){d.safe=true;$('scroll').scrollTop=0;chord();break}
   if(err){notice(err,true);return}
   solved();return;
 }
 }
 save();rebuild();
}

function handle(action){
 const [a,x,y,z]=action.split(':');
 if(a!=='sound')initAudio(!['start','resume','new','ending'].includes(a));
 if(!['listen','replay','switchPlayer','sound','radio','test'].includes(a))tone(375,.054,.019);
 if(a.startsWith('lag')){Lag.handleAction(a);return}
 switch(a){
 case 'start':start();break;
 case 'chapters':chapters();break;
 case 'chapter':startChapter(Number(x));break;
 case 'mainRun':setRun(mainRun||fresh());break;
 case 'resumeChapter':if(chapterRun)setRun(chapterRun);break;
 case 'resume':play();break;
 case 'home':if(pop.open)pop.close();paused=false;save();cover();break;
 case 'restart':popUp('new','Begynne på nytt?',p('Da erstattes fremdriften din i del '+n()+'.'),btn('new','Ja, start på nytt','prime')+btn('dismiss','Avbryt','minor'));break;
 case 'new':pop.close();if(S?.fromChapter)startChapter(n());else start();break;
 case 'help':help();break;
 case 'menu':pauseGame();break;
 case 'briefing':showBriefing();break;
 case 'dismiss':dismiss();break;
 case 'gallery':location.assign('scener.html');break;
 case 'ending':finish();break;
 case 'sound':music=!ctx||!music;keep(setting,music);if(music){initAudio();tone(510,.15)}else{silence();if(master)master.gain.value=0;if(ctx)ctx.suspend().catch(()=>{})}updateTools();break;
 case 'film':move=!move;if(move)startFilm($('film'));else $('film').pause();updateTools();break;
 case 'full':toggleFull();break;
 case 'pins':marks=!marks;$('photo').classList.toggle('noPins',!marks);break;
 case 'clue':openBook(Number(x));break;
 case 'book':openBook(activeClue);break;
 case 'shutBook':closeBook();break;
 case 'enlarge':zoomed=false;openBook(x?Number(x):activeClue);break;
 case 'read':reading=!reading;zoomed=false;drawEvidence();break;
 case 'zoom':zoomed=!zoomed;drawEvidence();break;
 case 'before':switchClue(-1);break;
 case 'after':switchClue(1);break;
 case 'hint':showHint();break;
 case 'more':showHint(true);break;
 case 'listen':clip(x,'toggle');break;
 case 'switchPlayer':switchPlayer();break;
 case 'replay':clip(x,'replay');break;
 case 'recordings':openRecordings();break;
 case 'shutRecordings':closeRecordings();break;
 case 'next':nextPart();break;
 case 'work':openWork();break;
 case 'shutWork':silence();work.close();score?.focus(false);break;
 case 'radio':radio(x);break;
 default:if(work.open)edit(a,x,y,z);
 }
}
async function toggleFull(){
 try{
 if(document.fullscreenElement)await document.exitFullscreen();
 else if(document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
 else return;
 }catch{const b=document.querySelector('[data-a=full]');if(b)b.hidden=true}
}
document.addEventListener('fullscreenchange',()=>{
 const b=document.querySelector('[data-a=full]');if(!b)return;
 b.innerHTML=icon(document.fullscreenElement?'shrink':'expand');
 b.title=document.fullscreenElement?'Avslutt fullskjerm':'Fullskjerm';b.setAttribute('aria-label',b.title);
});
document.addEventListener('click',e=>{
 const button=e.target.closest('button[data-a]');if(!button||button.disabled)return;handle(button.dataset.a);
});
document.addEventListener('change',e=>{if(e.target.hasAttribute('data-source')){setClue(Number(e.target.value));drawEvidence()}});
document.addEventListener('input',e=>{
 if(e.target.dataset?.volume!==undefined){
   const i=Number(e.target.dataset.volume),values=Nordlyd.levels();values[i]=Number(e.target.value);
   $('vol'+i).textContent=values[i]+' %';keep('ekko-miks-1',values);score?.setVolume(...values);return;
 }
 const id=e.target.id;
 if(id==='cursor'||id==='shift'){
   S.d[id]=Number(e.target.value);
   if(id==='shift'){
     $('fieldTrace').setAttribute('transform','translate('+traceOffset()+' 0)');
     $('onsets').textContent=firstCalls();
   }else document.querySelector('.scope b').style.left=S.d.cursor*2.5+'%';
   const value=seconds(S.d[id],id==='shift');
   $(id+'Value').textContent=value;e.target.setAttribute('aria-valuetext',value);
   $('response').textContent='';save();
 }
});
document.addEventListener('keydown',e=>{
 if(recordings.open||Lag.isOpen())return;
 if(e.altKey||e.metaKey||e.ctrlKey||e.target.tagName==='SELECT'||e.target.tagName==='INPUT')return;
 if(book.open&&!pop.open&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();switchClue(e.key==='ArrowLeft'?-1:1)}
 else if(!pop.open&&!work.open&&!book.open&&e.key==='Escape'&&page==='play'){e.preventDefault();pauseGame()}
});
recordings.addEventListener('cancel',e=>{e.preventDefault();closeRecordings()});
for(const d of [work,book,pop]){
 d.addEventListener('cancel',e=>{e.preventDefault();if(d===pop)dismiss();else if(d===book)closeBook();else handle('shutWork')});
}
document.addEventListener('visibilitychange',()=>{
 if(document.hidden){save();silence();if(ctx)ctx.suspend().catch(()=>{})}
 else if(ctx&&music&&!paused)ctx.resume().catch(()=>{});
});
window.addEventListener('pagehide',()=>{save();silence();if(ctx)ctx.suspend().catch(()=>{})});
window.addEventListener('pageshow',e=>{if(e.persisted&&ctx&&!paused&&music&&!document.hidden)initAudio()});
setInterval(()=>{
 if(Lag.active()){
  if(page==='play'&&!S.solved){S.seconds=Lag.secondsNow();if($('time'))$('time').textContent=time(S.seconds)}
  return;
 }
 if(page==='play'&&kind!=='briefing'&&!paused&&!document.hidden&&!S.solved){S.seconds++;if($('time'))$('time').textContent=time(S.seconds);if(!(S.seconds%5))save()}},1000);
cover();
Lag.init();
