'use strict';
const front=$('forside'),scene=$('spill'),reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const pickButton=k=>document.querySelector('[data-act="'+k+'"]');
const toolsHTML=tools.map(c=>openBtn(c.id,icon(c.id)+'<span class="name">'+c.name+'</span>','util')).join('');
const storageFor=n=>saved.chapters[n-1]??={};
let teamNotes={},info='',renderedScene=0;
function closeBox(){
 if(box.open)box.close();
 panel='';compare=false;info='';paper.innerHTML='';stopSignal()
}
function keepSolo(){
 if(Lag.active()||!game)return;
 const item=storageFor(game.n);
 Object.assign(item,{game,draft,edition:2,done:game.solved&&game.sub===steps[game.n-1].length-1});
 saved.last=game.n-1;save()
}
function applyMove(g,mode,value,name=''){
 if(g.solved)return false;
 const spec=steps[g.n-1][g.sub];
 switch(mode){
  case 'found':case 'observe':{
   const list=mode==='found'?g.seen:g.observed;
   const length=mode==='found'?4:(spec.observations||0);
   if(!Number.isInteger(value)||value<0||value>=length||list.includes(value))return false;
   list.push(value);break
  }
  case 'hint':if(value!==g.hints+1||value>3)return false;g.hints++;break;
  case 'answer':if(!correct(g,value))return false;g.solved=true;g.by=name;break;
  default:return false;
 }
 return true
}
function move(mode,value){
 if(Lag.active())return Lag.act(mode,value);
 if(!applyMove(game,mode,value))return false;
 keepSolo();update();if(game.solved)openPanel('lock');
 return true
}
function receiveGame(next){
 const prev=game;
 const change=!prev||prev.n!==next.n||prev.sub!==next.sub;
 game=next;
 if(change){
  closeBox();if($('team')?.open)$('team').close();
  draft=newDraft();if(!prev)teamNotes={};showScene();
  if(game.solved)openPanel('lock');
  return;
 }
 if(covering)return;
 update();
 if(next.solved&&!prev.solved){
  if($('team')?.open)$('team').close();
  openPanel('lock');return
 }
 const cluesChanged=prev.seen.length!==next.seen.length||prev.observed.length!==next.observed.length;
 if(panel==='hint'&&next.hints!==prev.hints)openPanel(panel,true);
 else if(cluesChanged&&labActive()&&['c0','c1'].includes(panel))refreshShots();
 else if(cluesChanged&&(panel==='book'||(panel==='lock'&&(compare||labActive()))||active===3&&['c0','c1'].includes(panel)||labActive()&&panel==='c3'))openPanel(panel,true);
 else if($('compareBtn'))$('compareBtn').textContent=compare?'Skjul spor':'Sammenlign spor ('+game.seen.length+'/4)';
}
function enter(i){
 if(Lag.active()||!Number.isInteger(i)||i<0||i>=10)return;
 const item=storageFor(i+1);
 game=item.game||newGame(i+1,Math.min(item.pos||0,steps[i].length-1));
 if(item.done){game.sub=steps[i].length-1;game.solved=true}
 draft=item.draft||newDraft();showScene();keepSolo();
 if(game.solved)openPanel('lock')
}
function nextLock(){
 if(!game?.solved)return;
 if(Lag.active()){Lag.advance();return}
 if(sub<steps[active].length-1){game=newGame(active+1,sub+1);draft=newDraft();showScene();keepSolo()}
 else if(active<9)enter(active+1);
 else cover()
}
function resumeTeam(){
 if(!Lag.active())return;
 showScene();if(game.solved)openPanel('lock')
}
function cover(){
 closeBox();active=-1;covering=true;
 if(!Lag.active())game=null;
 stopSignal();scene.hidden=true;front.hidden=false;
 const frontVideo=$('frontVideo');
 $('landscape').querySelector('video')?.pause();
 if(!reduced)frontVideo.play().catch(()=>{});else frontVideo.pause();
 const has=Number.isInteger(saved.last),label=has?'Fortsett · del '+(saved.last+1):'Start spillet';
 $('startvalg').innerHTML=Lag.active()?action('resume','Tilbake til laget','start')+action('lagOpen','Spillerom')+action('lagExit',Lag.host()?'Avslutt rommet':'Forlat rommet'):
 action(has?'resume':'intro',icon('play')+label,'start')+action('lagEntry',icon('team')+'Flerspiller')+openBtn('chooser',icon('grid')+'Velg kapittel')+(has?action('intro','Les innledningen','intro'):'');
 syncSound();mixAudio();musicControl();
 document.title='Havørn · Den stille himmelen'
}
function sceneMeta(){
 const c=chapters[active],s=step();
 return {...c,name:s.sceneTitle||c.name,place:s.place||c.place,when:s.when||c.when,story:s.sceneTitle?c.archive:c.story}
}
function chapterImage(n){return n===5?'media/laboratoriet.webp':'media/'+n+'.jpg'}
function showScene(){
 closeBox();active=game.n-1;sub=game.sub;covering=false;
 front.hidden=true;scene.hidden=false;$('frontVideo').pause();
 const c=sceneMeta(),n=active+1,src='media/'+n,frame=labActive()?'lab':n;
 if(renderedScene!==frame){
  $('landscape').innerHTML=(n===4||n===5)?'<img alt="'+c.place+'" src="'+(labActive()?chapterImage(5):src+'.jpg')+'">':'<video src="'+src+'.mp4" poster="'+src+'.jpg" autoplay muted playsinline loop disablepictureinpicture aria-label="'+c.place+'"></video>';
  renderedScene=frame;
  if(beach()){tracks[5].offset=0;media[5].currentTime=0}
 }
 const vid=$('landscape').querySelector('video');
 if(vid){vid.muted=true;if(reduced){vid.autoplay=false;vid.pause()}else vid.play().catch(()=>{})}
 document.title='Havørn · '+c.name;
 $('part').innerHTML='DEL '+pad(n)+' <span>/ 10</span>';
 $('part').setAttribute('aria-label',Lag.active()?'Spillerom':'Velg kapittel');
 $('players').innerHTML=Lag.active()?Lag.badgeButton():'';
 scene.classList.toggle('teamplay',Lag.active());
 scene.querySelector('.scene').setAttribute('aria-label',c.place);
 $('place').innerHTML='<span id="pin">'+icon('pin')+'</span>'+c.place+' <i></i> '+c.when.replace('  ·  ',' <i></i> kl. ')+(steps[active].length>1?' <i></i> Lås '+(sub+1)+'/2':'');
 $('title').textContent=c.name;$('mission').textContent=step().q;
 $('tools').innerHTML=toolsHTML;
 showPoints(false);build();
 startSound();scrollTo(0,0);
}
function items(){
 const s=step();
 return [{id:'lock',icon:game.solved?'unlocked':'lock',name:game.solved?'Løst':'Låsen',x:s.xy[0],y:s.xy[1]},...s.clues.map((c,i)=>({...c,id:'c'+i}))]
}
function build(){
 const list=items();
 $('points').innerHTML=list.map((c,i)=>'<button class="point '+(i?'gold':'blue')+'" style="left:'+c.x+'%;top:'+c.y+'%" data-open="'+c.id+'"><span class="dot">'+(i||icon(c.icon))+'</span><span class="tip">'+c.name+'</span></button>').join('');
 $('clues').innerHTML=list.map((c,i)=>'<button class="card '+(i?'gold':'blue')+'" data-open="'+c.id+'">'+(i?'<span class="serial">0'+i+'</span><span class="tick">'+icon('check')+'</span>':'')+icon(c.icon)+'<span class="name">'+c.name+'</span></button>').join('');
 $('points').classList.toggle('saga',!active);
 update()
}
function update(){
 const s=step();
 $('progress').textContent=game.solved?'Låsen er åpen':game.seen.length+' av 4 spor undersøkt';
 $('ticks').innerHTML=s.clues.map((c,i)=>'<b class="'+(game.seen.includes(i)?'filled':'')+'"></b>').join('');
 items().forEach((c,i)=>{
  const found=i?game.seen.includes(i-1):game.solved;
  document.querySelectorAll('#spill [data-open="'+c.id+'"]').forEach(el=>{
   el.classList.toggle('seen',found);
   el.setAttribute('aria-label',(i?i+'. ':'')+c.name+(i&&found?', undersøkt':''));
   if(!i&&found)el.innerHTML=el.classList.contains('card')?icon('unlocked')+'<span class="name">Løst</span>':'<span class="dot">'+icon('unlocked')+'</span><span class="tip">Løst</span>'
  })
 })
}
function tabs(){
 return '<div class="tabs" aria-label="Bytt spor">'+items().map(c=>'<button data-open="'+c.id+'" class="'+(panel===c.id?'chosen':'')+'" '+(panel===c.id?'aria-current="true"':'')+'>'+icon(c.icon)+'<small>'+c.name+'</small></button>').join('')+'</div>'
}
function content(c){return typeof c.detail==='function'?c.detail():c.detail}
function entries(){
 return step().clues.map((c,i)=>game.seen.includes(i)?'<section class="entry"><h3>'+icon(c.icon)+c.name+'</h3>'+content(c)+'</section>':'').join('')||p('Åpne en prikk i bildet eller et kort under scenen for å samle spor her.')
}
function recap(){
 const c=chapters[active],last=sub===steps[active].length-1,final=last&&active===9;
 const photo=labActive()?'media/5.jpg':chapterImage(last?Math.min(10,active+2):active+1);
 const lead=game.by?p('<b>'+esc(game.by)+'</b> åpnet låsen.'):'';
 const next=final?action('home','Til forsiden','primary'):Lag.active()&&!Lag.host()?p('Venter på at verten går videre.'):action('next',active===3?'Til elektronmikroskopet':labActive()?'Til Skrova':last?'Til '+chapters[active+1].place:'Neste oppgave','primary');
 return '<div class="success"><img alt="" src="'+photo+'">'+lead+p(step().result||c.result)+'</div><div class="row">'+action('close','Se scenen')+next+'</div>'+(Lag.active()?'':openBtn('reset','Spill delen på nytt','link'));
}
function lockBody(){
 const s=step(),k=game.seen.length;
 const count=s.observations?'<div class="soft" id="obs">'+observationLabel()+'</div>':'';
 return p(s.prompt)+count+s.body()+'<div class="reply" id="reply" role="status">'+esc(info)+'</div><div class="row">'+action('clear','Nullstill')+action('check',active===9&&sub?'Lever rapporten':'Sjekk svar','primary')+'</div>'+
 '<div class="under"><button id="compareBtn" data-act="compare" class="link">'+(compare?'Skjul spor':'Sammenlign spor ('+k+'/4)')+'</button>'+openBtn('notes','Notater','link')+openBtn('hint','Hint','link')+'</div>'+
 (compare?'<div id="compare"><p class="noteText" hidden></p>'+entries()+'</div>':'')
}
function observationLabel(){
 if(labActive())return rings.map((r,k)=>r+' · '+finds(k).length+' funn').join('　');
 if(active===3)return game.observed.filter(i=>i<12).length+' av 12 felt undersøkt · Bok '+(seenToken(12)?'åpnet':'ikke åpnet');
 return game.observed.length+' av '+step().observations+' sektorer undersøkt'
}
function soloChoices(){
 return '<div class="chapterList">'+chapters.map((c,i)=>'<button data-act="enter" data-v="'+i+'" class="'+(active===i?'current':'')+'"><img alt="" src="'+chapterImage(i+1)+'"><b>'+pad(i+1)+' · '+(i===4?'Mikroskopet':c.place)+(saved.chapters[i]?.done?' ✓':'')+'</b><span>'+c.name+'</span></button>').join('')+'</div>'+(active>=0?openBtn('reset','Nullstill denne delen','link'):'')
}
function soundPanel(){
 return '<div class="soundStatus"><span id="soundState" role="status"></span><meter id="level" min="0" max="1" value="0" aria-label="Lydnivå" hidden></meter></div>'+
 '<div class="soundOptions">'+action('mute',saved.sound?'Slå av all lyd':'Slå på lyd','primary power')+action('restoreAudio','Gjenopprett lyd','sub')+'</div>'+
 [['music','Musikk'],['wind','Vind'],['sea','Sjø'],['birds','Fugler']].map(([k,l])=>'<label class="vol">'+l+'<input type="range" data-volume="'+k+'" min="0" max="100" value="'+saved[k]+'"></label>').join('')+p('Du kan også lese lydsignalene som pulser i oppgavene.')
}
function currentNote(){return Lag.active()?teamNotes[active]||'':storageFor(active+1).note||''}
let bookReturn='kit';
function openPanel(id,keep=false){
 if(id==='chooser'&&Lag.active()){Lag.room();return}
 if(!keep){stopSignal();info=''}
 if(id!==panel)compare=false;
 const scroll=keep?box.scrollTop:0,focus=keep?document.activeElement?.dataset:null;
 const match=focus?.act?'[data-act="'+focus.act+'"]'+(focus.v!=null?'[data-v="'+focus.v+'"]':''):'';
 const c=active>=0?sceneMeta():null,s=active>=0?step():null;
 let title,body,kicker=active<0?'Havørn · Lofoten':'Del '+pad(active+1)+' · '+c.place;
 if(/^c[0-3]$/.test(id)){
  const i=Number(id[1]),cl=s.clues[i];
  if(!game.seen.includes(i))move('found',i);
  if(active===1&&!i&&!seenToken(draft.sector))move('observe',draft.sector);
  panel=id;kicker='Spor 0'+(i+1)+' / 04 · '+cl.name;title=cl.title;
  body=tabs()+content(cl)+'<div class="row">'+openBtn('notes',icon('notes')+'Notater')+openBtn('book','Sammenlign spor','primary')+'</div>'
 }else{
  panel=id;
  switch(id){
   case 'anatomy':
    title='Anatomiboka';body=bookPage()+openBtn(bookReturn,'Tilbake','link');break;
   case 'intro':
    title='Den stille himmelen';
    body=p('Det er juni i Lofoten. Saga flyr ved siden av båten på vei inn mot Henningsvær. Så vibrerer mobilen. Flere havørnsendere har varslet om stillstand.')+
     p('Du leder feltlaget. Finn ut hva som har rammet havørnene her, hvorfor resten av Nord-Norge er spart, og hvordan dere kan beskytte Saga og ungene hennes.')+
     tip('Trykk på de gylne prikkene eller kortene under scenen. Sammenlign sporene i feltboka og bruk den blå låsen når du har et svar.')+
     '<p class="soft">Historien, viruset og funnene er oppdiktet.</p><div class="row">'+action('begin','Dra til Henningsvær','primary')+'</div>';
    break;
   case 'chooser':title='Velg kapittel';body=soloChoices();break;
   case 'kit':title='Rekvisitter';body='<div class="kit">'+props.map(([name,desc],i)=>'<button data-act="prop" data-v="'+i+'">'+(i===3?'<img class="kitBook" alt="" src="media/anatomi.webp">':propImg(i))+'<b>'+name+'</b></button>').join('')+'</div>';break;
   case 'audio':title='Lyd og musikk';body=soundPanel();break;
   case 'book':
    title='Feltbok';
    body=p(sub?steps[active][sub-1].result+(step().sceneTitle?' '+c.story:''):c.story)+'<div class="row">'+openBtn('notes',icon('notes')+' Notater')+openBtn('lock','Til låsen','primary')+'</div>'+
     '<p class="noteText" hidden></p>'+entries()+
     (active?'<details class="entry"><summary>Tidligere funn</summary>'+chapters.slice(0,active).map((q,i)=>p('<b>'+pad(i+1)+' · '+q.place+'</b> '+q.note)).join('')+'</details>':'')+openBtn('kit','Se rekvisittene','link');break;
   case 'notes':
    title='Notater';body='<label for="memo">Mine notater fra '+c.place+'</label><textarea id="memo" maxlength="1500" rows="6" placeholder="Mine observasjoner …"></textarea>'+p(Lag.active()?'Notatene er private mens rommet er åpent. Bruk meldinger for å dele funn.':'Notatene lagres på denne enheten.')+
    '<div class="row">'+openBtn('book','Til feltboka')+action('close','Ferdig','primary')+'</div>';break;
   case 'hint':
    title='Hint';kicker+=' · '+game.hints+' av 3';
    body=(game.hints?s.hints.slice(0,game.hints).map((h,i)=>'<section class="entry"><h3>Hint '+(i+1)+'</h3>'+p(h)+'</section>').join(''):p(Lag.active()?'Hintet åpnes for hele laget.':'Du kan åpne ett hint om gangen.'))+
     '<div class="row">'+openBtn('lock','Til låsen')+(game.hints<3&&!game.solved?action('more','Vis hint '+(game.hints+1),'primary'):action('close','Til scenen','primary'))+'</div>';break;
   case 'lock':
    kicker=game.solved?'Del '+pad(active+1)+' · Løst':'Låsen · '+kicker;
    title=game.solved?(active===9&&sub?'Saken er løst':'Låsen er åpnet'):s.title;
    body=game.solved?recap():tabs()+lockBody();break;
   case 'reset':
    if(Lag.active())return;
    title='Nullstill del '+(active+1)+'?';body=p('Dine spor, notater og svar i denne delen slettes. De andre kapitlene beholder fremdriften.')+'<div class="row">'+action('close','Avbryt')+action('reset','Nullstill delen','primary')+'</div>';break;
   default:{
    if(!/^prop\d+$/.test(id))return;
    const i=Number(id.slice(4));title=props[i][0];kicker='Rekvisitt · Del '+pad(props[i][2]);
    body='<div class="specimen">'+propImg(i)+'</div>'+p(props[i][1])+'<div class="row">'+openBtn('kit','Alle rekvisitter')+'</div>'
   }
  }
 }
 box.classList.toggle('wide',id==='kit'||id==='chooser'||id==='anatomy'||active===3&&['c0','c1'].includes(id)||labActive()&&['c2','c3','lock','book'].includes(id));
 box.classList.toggle('labRoom',labActive()&&['c0','c1'].includes(id));
 paper.innerHTML='<div class="sheetTop"><div><div class="kicker">'+kicker+'</div><h2 tabindex="-1" id="heading">'+title+'</h2></div><button class="close" data-act="close" aria-label="Lukk">'+icon('close')+'</button></div>'+body;
 if($('memo'))$('memo').value=currentNote();
 const note=paper.querySelector('.noteText');
 if(note){const text=currentNote();note.textContent='Mine notater\n'+text;note.hidden=!text}
 if(!box.open)box.showModal();
 if(id==='audio')monitorSound();
 if(labActive()&&(id==='c0'||id==='c1'))bindLens(+id[1]);
 ((match&&paper.querySelector(match))||$('heading')).focus({preventScroll:true});box.scrollTop=scroll
}
function feedback(s){info=s;if($('reply')){$('reply').textContent=s;$('reply').scrollIntoView({block:'nearest'})}}
function submit(){
 const s=step();
 if(labActive()){
  if(!finds(0).length||!finds(1).length){feedback('Zoom inn til minst 3× og lagre et funn fra hver biopsi.');return}
  if(!game.seen.includes(2)){feedback('Slå opp i virusatlaset i spor 3 før du svarer.');return}
  if(!draft.photo27?.length||!draft.photo14?.length||!draft.pick.length){feedback('Velg ett bilde fra hver fugl og én virusprofil.');return}
 }else if(s.observations&&game.observed.length<s.observations){
  feedback(active===1?'Sjekk alle seks sektorene i kikkerten.':!seenToken(12)?'Åpne bildet av anatomiboka i spor 3.':'Undersøk alle seks feltene i hver rapport.');return
 }
 if(!correct(game,draft)){
  if(active===2&&!sub){
   const t=trailStats(draft.pick);
   feedback(t.at!=='T'?'Følg ruta helt frem til T.':!draft.pick.includes('D')?'Ruta mangler utstyrshytta.':t.longest>24?'Én etappe er for lang.':'Det er for få poeng igjen til returen.')
  }else feedback(s.bad);
  return
 }
 if(Lag.active()&&!Lag.host())feedback('Sjekker svaret hos verten …');
 move('answer',draft)
}
function change(act,v,n){
 info='';
 switch(act){
  case 'clear':draft={...newDraft(),lenses:draft.lenses};break;
  case 'undo':draft.pick.pop();break;
  case 'path':if(trailStats([...draft.pick,v]))draft.pick.push(v);break;
  case 'up':case 'down':draft.digits[n]=(draft.digits[n]+(act==='up'?1:9))%10;break;
  case 'sector':draft.sector=n;if(!seenToken(n))move('observe',n);break;
  case 'examine':if(!seenToken(n))move('observe',n);break;
  default:{
   const list=draft[act]??=[],max=act==='pick'?step().limit||1:1;
   if(list.includes(v))list.splice(list.indexOf(v),1);
   else if(list.length<max)list.push(v);
   else if(max===1)list[0]=v;
   else{feedback('Trykk på et valgt svar for å bytte det ut.');return}
  }
 }
 keepSolo();openPanel(panel,true)
}
function syncSound(){
 const state=beds.some(isPlaying)||signal?'sound':'muted';
 document.querySelectorAll('[data-open="audio"]').forEach(b=>{
  if(b.dataset.state!==state){b.innerHTML=icon(state);b.dataset.state=state}
 })
}
function showPoints(hide){
 $('points').hidden=hide;
 const b=pickButton('view');b.title=hide?'Vis markører':'Skjul markører';
 b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(hide))
}
function handle(act,v=''){
 if(act.startsWith('lag')&&act!=='lag'){Lag.handleAction(act);return}
 const n=Number(v);
 switch(act){
  case 'anatomy':
   bookReturn=panel||'kit';
   if(active===3&&!seenToken(12))move('observe',12);
   openPanel('anatomy');break;
  case 'plate':showPlate(n);break;
  case 'bookZoom':{
   const el=$('bookView'),zoom=el.classList.toggle('zoomed'),b=pickButton('bookZoom');
   el.querySelectorAll('button').forEach((btn,i)=>btn.style.left=(zoom?2*plates[i][3]-100:plates[i][3])+'%');
   b.textContent=zoom?'Vis hele boka':'Forstørr organsiden';b.setAttribute('aria-pressed',String(zoom));box.scrollTop=0;break
  }
  case 'home':keepSolo();cover();break;
  case 'resume':if(Lag.active())resumeTeam();else enter(saved.last);break;
  case 'intro':openPanel('intro');break;
  case 'begin':enter(0);break;
  case 'enter':enter(n);break;
  case 'next':nextLock();break;
  case 'view':showPoints(!$('points').hidden);break;
  case 'theme':toggleTheme();break;
  case 'restoreAudio':restartSound();openPanel('audio',true);break;
  case 'mute':saved.sound=!saved.sound;save();startSound();syncSound();openPanel('audio',true);break;
  case 'full':(document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen()).catch(()=>notify('Fullskjerm er ikke tilgjengelig.'));break;
  case 'prop':if(n===3)handle('anatomy');else openPanel('prop'+n);break;
  case 'close':closeBox();break;
  case 'more':{
   if(move('hint',game.hints+1)&&!Lag.active())openPanel('hint',true);
   break
  }
  case 'compare':compare=!compare;openPanel('lock',true);$('compare')?.scrollIntoView({block:'nearest'});break;
  case 'reset':if(!Lag.active()){saved.chapters[active]=null;enter(active)}break;
  case 'check':submit();break;
  case 'replay':if(!saved.sound){saved.sound=true;save();syncSound()}startSound();replay(n);break;
  case 'stars':case 'sum27':case 'sum14':case 'photo27':case 'photo14':case 'pick':case 'wall':case 'slot':case 'west':case 'east':case 'lag':case 'post':case 'call':case 'cause':case 'act':case 'path':case 'undo':case 'clear':case 'sector':case 'examine':case 'up':case 'down':change(act,v,n);break
 }
}
document.addEventListener('click',e=>{
 if(e.target===box){const r=box.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeBox();return}
 const el=e.target.closest('[data-act],[data-open]');
 unlockSound(e);
 if(!el)return;
 const {open,act,v}=el.dataset;
 if(open)openPanel(open);else if(act)handle(act,v)
});
document.addEventListener('input',e=>{
 const el=e.target,k=el.dataset.volume;
 if(el.id==='memo'){
  if(Lag.active())teamNotes[active]=el.value;
  else{storageFor(active+1).note=el.value;save()}
 }else if(['music','sea','wind','birds'].includes(k)){saved[k]=+el.value;save();startSound()}
});
for(const event of ['pointerdown','touchend','keydown'])document.addEventListener(event,unlockSound,{capture:true,passive:true});
for(const [ev,on] of [['pointerover',true],['pointerout',false],['focusin',true],['focusout',false]]){
 scene.addEventListener(ev,e=>{
  const item=e.target.closest('[data-open]');
  if(item&&!item.contains(e.relatedTarget))scene.querySelectorAll('[data-open="'+item.dataset.open+'"]').forEach(b=>b.classList.toggle('over',on))
 })
}
document.addEventListener('keydown',e=>{
 if(['Enter',' '].includes(e.key)&&e.target.matches('g[role="button"]')){e.preventDefault();handle('path',e.target.dataset.v)}
});
box.addEventListener('cancel',e=>{e.preventDefault();closeBox()});
for(const k of ['view','home'])pickButton(k).innerHTML=icon(k);
document.querySelector('.frontNav [data-open="kit"]').innerHTML=icon('bag');
document.querySelectorAll('[data-act="full"]').forEach(b=>{b.innerHTML=icon('full');b.hidden=!document.fullscreenEnabled});
cover();startSound();Lag.init();
// Direct chapter links use the same saved position as the chapter selector.
const chapterLink=new URLSearchParams(location.search);
if(/^(?:[1-9]|10)$/.test(chapterLink.get('del'))&&!Lag.isOpen()&&!Lag.active()){
 enter(Number(chapterLink.get('del'))-1);
 history.replaceState(history.state,'',location.pathname);
}
