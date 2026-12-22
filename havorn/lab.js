'use strict';
// The letters and marks form a fictional code in Liv's field book.
const plates=[
 ['K','Hjerte',1,61,23],['D','Lunger',3,81,25],['V','Lever',2,63,51],
 ['P','Milt',1,82,51],['C','Nyrer',3,61,75],['H','Tarm',2,81,76]
];
const reports=[
 [['stjerne',4,'midt'],['ring',4,'rand'],['ring',4,'midt'],['stjerne',3,'rand'],['ring',5,'midt'],['stjerne',4,'rand']],
 [['stjerne',4,'rand'],['ring',4,'rand'],['ring',5,'midt'],['stjerne',3,'rand'],['ring',4,'midt'],['ring',4,'rand']]
];
const rings=['R27','R14'];
function signs([shape,count,place]){
 const text=count+' '+(shape==='ring'?'ringer':'stjerner')+' · '+(place==='midt'?'i midten':'langs kanten');
 return '<span class="fieldSigns"><b aria-hidden="true">'+(shape==='ring'?'○':'✦').repeat(count)+'</b>'+text+'</span>'
}
function organReport(k){
 const order=k?[4,3,5,0,2,1]:[1,5,2,0,4,3];
 return p('Feltkodene står på tegningene i anatomiboka. Trykk for å åpne hvert felt.')+
  '<div class="fields">'+order.map(i=>{
   const id=k*6+i;
   return '<button class="inspect" data-act="examine" data-v="'+id+'"><b>'+plates[i][0]+'</b>'+
    (seenToken(id)?signs(reports[k][i]):'Undersøk')+'</button>'
  }).join('')+'</div>'
}
function bookThumb(){
 return '<button class="bookThumb" data-act="anatomy" aria-label="Åpne anatomiboka"><img src="media/anatomi.webp" alt="Illustrert anatomibok med en havørn og seks organer"><span>'+icon('lens')+' Åpne anatomiboka</span></button>'
}
function bookPage(){
 return '<div class="folio"><div class="bookView" id="bookView"><img src="media/anatomi.webp" alt="Anatomibok med illustrasjoner av havørn og organer">'+
 plates.map(([key,name,,x,y],i)=>'<button data-act="plate" data-v="'+i+'" style="left:'+x+'%;top:'+y+'%" aria-label="'+key+' · '+name+'" aria-pressed="false">'+key+'</button>').join('')+
 '</div><button class="link" data-act="bookZoom" aria-pressed="false">Forstørr organsiden</button></div>'+
 '<div class="plateRead" id="plateRead" role="status">Velg en bokstav i boka for å slå opp organet.</div>'+
 '<p>Trekk normalantallet for organet fra antall tegn. Et felt må ha minst <b>to ekstra tegn hos hver fugl</b> for å telle.</p>'+
 '<div class="plateKey">'+plates.map(([key,name,v],i)=>'<button data-act="plate" data-v="'+i+'"><b>'+key+'</b>'+name+' · normalt '+v+'</button>').join('')+'</div>'+
 '<small>Livs oppdiktede tegnsystem for denne saken.</small>'
}
function showPlate(i){
 const [key,name,n]=plates[i];
 const info=active===3?rings.map((bird,k)=>'<div><b>'+bird+'</b>'+(seenToken(6*k+i)?signs(reports[k][i]):'Ikke åpnet')+'</div>').join(''):'';
 $('plateRead').innerHTML='<strong>'+key+' · '+name+' · normalt '+n+'</strong>'+info;
 $('bookView').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.v===i)));
}
function reportAnswer(){
 const names=plates.map(a=>a[1]),numbers=['2','3','4','5','6','7','8','9'];
 return row('Organ med ringer',names)+row('Organ med stjerner',names,'stars')+
 p('Summer de ekstra tegnene i de to godkjente feltene for hver ørn.')+
 row('R27 · ekstra tegn',numbers,'sum27')+row('R14 · ekstra tegn',numbers,'sum14');
}
function pathology(){return {
 title:'Livs obduksjonsrapport',q:'Hvilke to funn går igjen hos begge ørnene? Bruk anatomiboka til å tyde feltkodene.',
 prompt:'Velg de to organene som består begge kontrollene. Bruk reglene i boka og i Livs notat.',
 xy:[65,46],observations:13,clues:[
  clue('lab','R27','Digital obduksjon · R27',34,41,()=>organReport(0)),
  clue('lab','R14','Digital obduksjon · R14',82,72,()=>organReport(1)),
  clue('book','Anatomi','Anatomiboka',32,70,()=>bookThumb()+p('I margen har Liv skrevet ned normalantallet for hvert organ.')),
  clue('notes','Livs notat','To kontroller',52,73,logbook('«Fallet har satt spor. Sjekk først at <b>samme tegn sitter på samme sted</b> i det samme organet hos begge. Antallet kan være forskjellig. Sjekk så antallet mot boka for <b>hver</b> ørn. Tell bare tegn utover normalen i feltene som består begge kontrollene.»')+
   p('I en annen sak var det fem tegn og et normalantall på to. Da gjensto tre ekstra tegn.'))],
 body:reportAnswer,ok:fields({pick:'Lever',stars:'Milt',sum27:'4',sum14:'5'}),
 bad:'Se etter ulik plassering og sjekk begge fuglenes antall. Trekk fra normalen i hvert felt før du summerer.',
 hints:['Bruk anatomiboka etter at du har åpnet feltene. Trykk på en bokstav for å se begge rapportene sammen.',
 'K har ulik plassering. H har ulike tegn. I D og C har minst én fugl for få ekstra tegn.',
 'Sammenlign V og P. I V trekker du fra to og i P trekker du fra én. Legg deretter sammen de to restene for hver fugl.'],
 result:'Liv setter strek under lever og milt. «Det er de samme to funnene. Men hva har forårsaket dem?» Hun åpner bildene av biopsiene fra R27 og R14.'
}}

// The first two rows of the image sheet are the eight fictional virus profiles.
// The last two are bacteria. Only one atlas profile occurs in both samples.
const profiles=[
 ['Norddis','Lange utvekster med flate ender'],['Islykt','Kantet hode, skaft og tynne bein'],
 ['Skavl','Mange korte spisser rundt dype groper'],['Sjøbelte','To bånd rundt en oval kropp'],
 ['Havrim','Åpen ring med en perlekant'],['Rødfjell','Trekantflater med kuler i hjørnene'],
 ['Fjordslør','Seks lange spisser og runde groper'],['Malstrøm','En tråd i to løkker']
];
const specimens=[
 [[0,8,11,13,2, 9,14,10,7,15, 12,8,0,9,10, 2,11,13,12,14],
  [11,12,8,0,10, 14,7,15,6,9, 0,10,13,12,11, 8,2,9,15,14],
  [7,8,11,13,15, 14,2,9,8,10, 0,15,12,14,7, 10,12,11,13,2]],
 [[11,1,13,14,9, 4,10,12,15,5, 14,8,3,10,11, 1,9,13,15,8],
  [3,9,12,4,8, 13,10,1,14,11, 15,5,8,12,10, 4,11,14,9,3],
  [8,14,5,11,9, 4,15,10,13,3, 12,6,9,14,11, 10,13,1,8,5]]
];
const fieldSize=20,sampleSize=60;
const layers=['I','II','III'];
function particle(id){
 const bird=Math.floor(id/sampleSize),layer=Math.floor(id/fieldSize)%3,slot=id%fieldSize;
 const col=slot%5,row=Math.floor(slot/5),type=specimens[bird][layer][slot];
 return {id,bird,layer,type,label:layers[layer]+' · '+'ABCDE'[col]+(row+1),
  x:10+20*col+Math.sin(12.7*id)*2.9,y:12.5+25*row+Math.cos(5.7*id)*3,
  angle:(id*137)%360,size:(type>=8?11:8.8)+Math.sin(id*3.7)*1.3};
}
function specimen(i,angle=0){
 return '<span class="specie" style="--cx:'+i%4+';--cy:'+Math.floor(i/4)+';--rot:'+angle+'deg" aria-hidden="true"></span>'
}
const labActive=()=>active===4&&sub===0;
const finds=k=>game.observed.filter(id=>Math.floor(id/sampleSize)===k);
function gallery(select=false){
 return '<div class="virusGrid">'+profiles.map(([name,desc],i)=>{
  const content=specimen(i)+'<strong>'+name+'</strong><small>'+desc+'</small>';
  return select?choice(name,content,draft.pick.includes(name)):'<div>'+content+'</div>'
 }).join('')+'</div>'
}
function atlas(){
 return p('Åtte patogene virus i Livs fiktive atlas. Fargene er lagt på i ettertid. Se på formen, også når bildet er rotert.')+gallery();
}
function findCards(k,select){
 const key=k?'photo14':'photo27',ids=finds(k);
 return '<section><h3>'+rings[k]+' · '+ids.length+' funn</h3><div class="proofs">'+ids.map(id=>{
  const {type,label,angle}=particle(id),content=specimen(type,angle)+'<span>'+label+'</span>';
  return select?choice(String(id),content,draft[key]?.[0]===String(id),key):'<div>'+content+'</div>'
 }).join('')+'</div>'+openBtn('c'+k,ids.length?'Tilbake til '+rings[k]:'Undersøk '+rings[k],'link')+'</section>'
}
function proofList(select=false){
 return '<div class="proofList">'+findCards(0,select)+findCards(1,select)+'</div>'
}
function matchProofs(d,g){
 if(d.pick.length!==1)return false;
 return rings.every((_,k)=>{
  const list=d[k?'photo14':'photo27'];
  if(!Array.isArray(list)||list.length!==1||typeof list[0]!=='string')return false;
  const id=Number(list[0]);
  if(!g.observed.includes(id)||Math.floor(id/sampleSize)!==k)return false;
  return profiles[particle(id).type]?.[0]===d.pick[0];
 });
}
function microClue(k){
 if(panel!=='c'+k)return findCards(k,false);
 return microscope(k)
}
function microscopy(){return {
 title:'Samme virus?',q:'Let i begge biopsiene. Ta vare på ett bilde fra hver ørn som passer til samme virus i atlaset.',
 prompt:'Velg ett lagret funn fra hver ørn og deretter viruset som passer med begge bildene.',
 xy:[53,54],observations:120,clues:[
  clue('lens','R27','Elektronmikroskop · R27',25,78,()=>microClue(0)),
  clue('lens','R14','Elektronmikroskop · R14',42,78,()=>microClue(1)),
  clue('book','Virusatlas','Patogene virus',83,71,atlas),
  clue('photo','Funn','Sammenlign funn',66,32,()=>p('Ikke alle likheter teller. Bakterier finnes i begge biopsiene. Bare former i virusatlaset er aktuelle.')+
   proofList()+openBtn('lock','Velg bilder og virus','sub'))],
 body:()=>proofList(true)+'<h3>Virusatlas</h3>'+gallery(true),ok:matchProofs,
 bad:'Sjekk at begge bildene har formen til viruset du valgte. Like bakterier teller ikke.',
 hints:['Zoom inn til minst 3×. Trykk på en form for å lagre den. Bruk alle tre lag i hver biopsi.',
 'Se etter en rund kropp med groper. Sammenlign lengden på spissene. Undersøk lag II i R27 og lag III i R14.',
 'I R27 ligger funnet litt til høyre for midten i øvre halvdel. I R14 ligger det til venstre i nedre halvdel. Tell de lange spissene.'],
 result:'Liv sammenligner de to bildene og bekrefter fjordslør i denne oppdiktede saken. «Det navnet husker jeg fra et gammelt opptak.» På Skrova finner dere en sjø­kiste og et bånd fra 1968.'
}}


// Each player moves an independent viewport. The evidence IDs are shared.
function lensState(k){
 draft.lenses??=[];
 return draft.lenses[k]??={layer:0,z:1,x:50,y:50}
}
function microscope(k){
 const state=lensState(k);
 return '<div class="station">'+
  '<div class="monitor">'+
   '<div class="labBar"><b>'+rings[k]+' · Biopsi</b><span id="scopePos"></span></div>'+
   '<div id="viewport" tabindex="0" role="group" aria-label="Biopsi '+rings[k]+'. Dra eller bruk piltastene. Pluss og minus endrer zoom.">'+
    '<div id="slide"></div><div class="reticle" aria-hidden="true"></div></div>'+
   '<div class="labBar zoomRow"><button data-scope="out" aria-label="Zoom ut">−</button>'+
   '<input id="magnify" aria-label="Forstørrelse" type="range" min="1" max="6" step="0.1" value="'+state.z+'">'+
   '<button data-scope="in" aria-label="Zoom inn">+</button><button data-scope="reset">Oversikt</button></div>'+
   '<div class="scopeMsg" id="scopeMsg" role="status"></div></div>'+
  '<div class="bench"><div class="depth" aria-label="Velg bildelag"><strong>Lag</strong>'+
   layers.map((l,i)=>'<button data-scope="layer" data-layer="'+i+'" aria-label="Lag '+l+'">'+l+'</button>').join('')+'</div>'+
   '<div class="navigator"><div id="overview" aria-label="Velg område">'+
    Array.from({length:20},(_,i)=>'<button data-scope="sector" data-cell="'+i+'">'+('ABCDE'[i%5]+(1+Math.floor(i/5)))+'</button>').join('')+
   '<span id="finder"></span></div>'+
   '<div class="dpad">'+['←','↑','↓','→'].map((a,i)=>'<button aria-label="Flytt '+['venstre','opp','ned','høyre'][i]+'" data-scope="pan" data-dir="'+i+'">'+a+'</button>').join('')+'</div></div>'+
   '<div class="keepShots" id="savedShots"></div>'+
   '<div class="microLinks">'+openBtn('c'+(1-k),'Bytt til '+rings[1-k],'link')+openBtn('c3','Se alle funn','link')+'</div>'+
   '<details class="quickRef"><summary>Vis virusatlas</summary>'+gallery()+'</details></div></div>'+
  '<p class="soft">Dra i bildet, bruk pilene eller trykk på et felt i kartet. Du kan også zoome med to fingre eller musehjulet. Simulert mikroskop med oppdiktede virus.</p>'
}
function refreshShots(){
 const el=$('savedShots');
 if(!el||!labActive())return;
 const k=panel==='c0'?0:1,ids=finds(k);
 el.innerHTML='<b>Lagret · '+ids.length+'</b><div>'+ids.slice(-5).map(id=>{
  const t=particle(id);
  return '<button data-scope="jump" data-id="'+id+'" aria-label="Til funn '+t.label+'">'+specimen(t.type,t.angle)+'</button>'
 }).join('')+'</div>';
 $('slide').querySelectorAll('[data-point]').forEach(b=>b.setAttribute('aria-pressed',String(seenToken(+b.dataset.point))));
}
function bindLens(k){
 const frame=$('viewport'),slide=$('slide'),zoom=$('magnify'),msg=$('scopeMsg');
 if(!frame)return;
 const state=lensState(k),bound=(v,a,b)=>Math.min(b,Math.max(a,v));
 const bench=frame.closest('.station');
 bench.querySelector('.quickRef')?.addEventListener('toggle',e=>{
  if(e.target.open&&!game.seen.includes(2))move('found',2);
 });
 const buttons=bench.querySelectorAll('[data-layer]');
 const helper=()=>state.z<3?'Trykk på en form for å zoome inn.':'Trykk på en partikkel for å lagre den.';
 function paint(){
  const {z,layer}=state,rad=50/z;
  state.x=bound(state.x,rad,100-rad);state.y=bound(state.y,rad,100-rad);
  const {x,y}=state;
  slide.style.transform='translate('+(50-x*z)+'%,'+(50-y*z)+'%) scale('+z+')';
  slide.classList.toggle('distant',z<3);
  zoom.value=String(z);
  $('scopePos').textContent='Lag '+layers[layer]+'   /   '+z.toFixed(1).replace('.',',')+'×';
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(layer===i)));
  const f=$('finder').style;
  f.width=f.height=100/z+'%';f.left=(x-rad)+'%';f.top=(y-rad)+'%';
  bench.querySelectorAll('[data-cell]').forEach((b,i)=>b.classList.toggle('centered',i===Math.floor(y/25)*5+Math.floor(x/20)));
  msg.textContent=helper();
 }
 function loadLayer(){
  const start=sampleSize*k+fieldSize*state.layer;
  slide.dataset.depth=state.layer;
  slide.innerHTML=specimens[k][state.layer].map((_,i)=>{
   const t=particle(start+i);
   return '<button class="particle" aria-label="Partikkel '+t.label+'" data-point="'+t.id+'" style="left:'+t.x+'%;top:'+t.y+'%;width:'+t.size+'%">'+specimen(t.type,t.angle)+'</button>'
  }).join('');
  refreshShots();paint()
 }
 function centerAt(t){
  state.z=Math.max(3.5,state.z);state.x=t.x;state.y=t.y;
  if(state.layer!==t.layer){state.layer=t.layer;loadLayer()}else paint()
 }
 function select(id){
  const t=particle(id);
  if(state.z<3){centerAt(t);keepSolo();return}
  if(seenToken(id)){msg.textContent='Bildet er allerede lagret · '+t.label;return}
  move('observe',id);refreshShots();
  msg.textContent='Lagret i Funn · '+rings[k]+' · '+t.label
 }
 function magnify(v,fx=0,fy=0){
  const z=bound(Math.round(v*10)/10,1,6),delta=100*(1/state.z-1/z);
  state.x+=fx*delta;state.y+=fy*delta;state.z=z;paint()
 }
 function pan(i){
  if(state.z===1)state.z=3;
  state.x+=[-1,0,0,1][i]*55/state.z;state.y+=[0,-1,1,0][i]*55/state.z;paint()
 }
 let dragged=false,origin=null;
 const fingers=new Map();
 const pos=()=>{
  const [a,b=a]=fingers.values();
  return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(b.x-a.x,b.y-a.y)}
 };
 frame.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  if(!fingers.size)dragged=false;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});e.target.setPointerCapture(e.pointerId);
  origin={...pos(),cx:state.x,cy:state.y,z:state.z};
 });
 frame.addEventListener('pointermove',e=>{
  if(!fingers.has(e.pointerId))return;
  fingers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  const pt=pos(),dx=pt.x-origin.x,dy=pt.y-origin.y;
  if(!dragged&&fingers.size===1&&Math.hypot(dx,dy)<5)return;
  dragged=true;
  const r=frame.getBoundingClientRect();
  state.x=origin.cx-100*dx/r.width/origin.z;
  state.y=origin.cy-100*dy/r.height/origin.z;
  state.z=origin.z;
  if(origin.d>0)magnify(origin.z*pt.d/origin.d,(pt.x-r.left)/r.width-.5,(pt.y-r.top)/r.height-.5);
  else paint();
 });
 function release(e){
  if(!fingers.delete(e.pointerId))return;
  if(fingers.size)origin={...pos(),cx:state.x,cy:state.y,z:state.z};
  else if(dragged)keepSolo()
 }
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])frame.addEventListener(ev,release);
 frame.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  const r=frame.getBoundingClientRect();
  magnify(state.z-Math.sign(e.deltaY)*.5,(e.clientX-r.left)/r.width-.5,(e.clientY-r.top)/r.height-.5);keepSolo()
 },{passive:false});
 frame.addEventListener('keydown',e=>{
  const dir=['ArrowLeft','ArrowUp','ArrowDown','ArrowRight'].indexOf(e.key);
  if(dir!==-1)pan(dir);
  else if(['+','=','-'].includes(e.key))magnify(state.z+(e.key==='-'?-1:1));
  else return;
  e.preventDefault();keepSolo();
 });
 frame.addEventListener('focusin',e=>{
  const btn=e.target.closest('[data-point]');
  if(btn&&btn.matches(':focus-visible')&&!fingers.size){centerAt(particle(+btn.dataset.point));keepSolo()}
 });
 zoom.addEventListener('input',()=>{magnify(+zoom.value);keepSolo()});
 bench.addEventListener('click',e=>{
  const b=e.target.closest('[data-scope],[data-point]');
  if(!b)return;
  if(b.dataset.point!=null){
   if(!dragged||!e.detail)select(+b.dataset.point);
   return
  }
  switch(b.dataset.scope){
   case 'in':case 'out':magnify(state.z+(b.dataset.scope==='in'?1:-1));break;
   case 'reset':magnify(1);break;
   case 'layer':state.layer=+b.dataset.layer;loadLayer();break;
   case 'pan':pan(+b.dataset.dir);break;
   case 'sector':centerAt(particle(k*sampleSize+state.layer*fieldSize+Number(b.dataset.cell)));break;
   case 'jump':centerAt(particle(+b.dataset.id));break;
  }
  keepSolo();
 });
 loadLayer();
}
