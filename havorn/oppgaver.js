'use strict';
// Each step owns its observations, hints and answer. Nothing depends on the previous chapter being unlocked.
function table(headers,rows){
 return '<div class="table"><table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(c=>'<td>'+c+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>'
}
const tip=s=>'<div class="slip">'+s+'</div>';
const mark=(s,label='')=>'<div class="mini">'+label+'</div><strong class="read">'+s+'</strong>';
const choice=(id,label,sel,action='pick')=>'<button type="button" data-act="'+action+'" data-v="'+id+'" class="choice" aria-pressed="'+sel+'">'+label+'</button>';
function opts(items,key='pick',labels=items){
 let a=state()[key]||[];
 return '<div class="opts">'+items.map((v,n)=>choice(v,(a.includes(v)&&step().ordered?'<em>'+(a.indexOf(v)+1)+'</em> ':'')+labels[n],a.includes(v),key)).join('')+'</div>';
}
function row(label,items,key,labels=items){return '<div class="rowlabel">'+label+'</div>'+opts(items,key,labels)}
function ordered(items,labels=items){let q=state().pick||[];return opts(items,'pick',labels)+'<div class="order">'+(q.length?q.map((id,k)=>'<strong>'+(k+1)+' · '+labels[items.indexOf(id)]+'</strong>').join(''):'Velg i riktig rekkefølge')+'</div>'}
function match(answer){return Object.entries(answer).every(([k,v])=>(state()[k]||[]).join('|')===v)}
function soundClue(num,text){
 return '<div class="signal"><button class="sub" data-act="replay" data-v="'+num+'">'+icon('play')+' Spill signalet</button><div id="lamp" aria-hidden="true"></div><details><summary>Vis pulsene</summary><div class="pulses">'+text+'</div></details></div>'
}
const positions={S:[184,296],A:[82,228],B:[280,230],C:[48,152],D:[182,154],E:[322,156],F:[89,87],G:[270,86],T:[185,26]};
const trails=[['S','A',12],['S','B',17],['A','C',14],['A','D',26],['B','D',15],['B','E',14],['C','F',18],['D','F',17],['D','G',22],['E','G',13],['F','T',18],['G','T',21]];
function trailStats(ids){
 let at='S',cost=0,longest=0;
 for(let id of ids){let edge=trails.find(t=>t[0]===at&&t[1]===id);if(!edge)return null;cost+=edge[2];longest=Math.max(longest,edge[2]);at=id}
 return {at,cost,longest,pass:at==='T'&&cost<=69&&longest<=24&&ids.includes('D')}
}
function route(){
 let p=state().pick||[],path=['S',...p],{at,cost,longest}=trailStats(p);
 let svg='<svg class="route" viewBox="0 0 370 322" role="group" aria-label="Klatrekart fra S til T">';
 for(let [a,b,n] of trails){
  let [x,y]=positions[a],[u,v]=positions[b],active=path.includes(a)&&path.indexOf(b)===path.indexOf(a)+1;
  svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+(active?'#ffc56e':'#e0e7df')+'" stroke-width="'+(active?4:1.6)+'" '+(active?'':'stroke-dasharray="4 3"')+'/><text class="cost" x="'+(x+u)/2+'" y="'+((y+v)/2+5)+'">'+n+'</text>';
 }
 for(let [id,[x,y]] of Object.entries(positions)){
 let can=trails.some(t=>t[0]===at&&t[1]===id);
 svg+='<g transform="translate('+x+' '+y+')" class="peak '+(can?'next':path.includes(id)?'past':'')+'" '+(can?'data-act="path" data-v="'+id+'" tabindex="0" role="button" aria-label="Gå til '+id+'"':'')+'><circle r="18"/><text y="5">'+id+'</text></g>'
 }
 return '<div class="split"><div>'+svg+'</svg></div><div>'+tip('Fra <b>S</b> til toppen <b>T</b>. Gå oppover via hytta <b>D</b>. Hver etappe kan koste høyst <b>24</b> poeng. Laget har <b>69</b> totalt.')+mark(path.join(' · '),'Valgt rute')+'<p>Brukt '+cost+' / 69<br>Lengste etappe '+longest+' / 24</p><div class="opts">'+trails.filter(t=>t[0]===at).map(t=>choice(t[1],t[1]+' · '+t[2],false,'path')).join('')+'</div><button class="link" data-act="undo">Angre siste steg</button><small>Oppdiktet rutekart for spillet.</small></div></div>';
}
const organs=['Hjerte','Lunger','Lever','Milt'];
const records=[['Uten forandringer','Mørkt felt','Lyse ringer','Små stjerner'],['Mørkt felt','Uten forandringer','Lyse ringer','Små stjerner']];
function organMark(n,finding){
 const shapes=['M15 18Q10 9 19 7L21 1 26 3 26 9Q35 3 38 16T22 39Q3 30 10 16Z','M18 10Q7 13 5 31T20 30ZM26 10Q37 13 39 31T24 30Z','M2 20Q6 7 26 10L41 14Q39 24 21 27L11 38Q2 40 2 20','M10 24Q11 4 27 4T32 24Q10 51 10 24'];
 let glyph=finding==='Lyse ringer'?'<g stroke="#ffefbb" stroke-width="2" fill="none"><circle cx="13" cy="22" r="3.3"/><circle cx="24" cy="18" r="3"/></g>':finding==='Små stjerner'?'<path fill="#ffefbb" d="m23 9 2 6 6 1-6 2-2 6-2-6-6-2 6-1ZM17 21l1 3 4 1-4 1-1 4-1-4-4-1 4-1Z"/>':finding==='Mørkt felt'?'<ellipse cx="15" cy="24" rx="4" ry="7" fill="#341e32"/>':'';
 return '<svg class="organ" aria-hidden="true" viewBox="0 0 44 44"><path d="'+shapes[n]+'" fill="#a96158" stroke="#f7b493" stroke-width="1.6"/>'+glyph+'</svg>';
}
function autopsy(){
 let s=state(),opened=s.opened||[],q=s.pick||[];
 return '<div class="anatomy">'+propImg(3)+'<div><b>Digital obduksjon</b><p>Åpne hvert organfelt på begge fuglene. Merk så de to organene som har samme avvik hos begge.</p><small>Illustrert spillmodell med oppdiktede funn.</small></div></div><div class="organs"><b>Organ</b><b>R27</b><b>R14</b>'+
 organs.map((o,j)=>'<b>'+o+'</b>'+records.map((rec,k)=>{let id=j+4*k;return '<button data-act="inspect" data-v="'+id+'" class="'+(opened.includes(id)?'seen':'')+'">'+(opened.includes(id)?organMark(j,rec[j])+rec[j]:'Undersøk')+'</button>'}).join('')).join('')+'</div>'+row('Felles avvik · velg to',organs)
}
const types=[['Norddis',6,1],['Fjordslør',6,2],['Skavl',8,2],['Havrim',8,1]];
function micro(ix,angle=0){
 let [name,n,r]=types[ix];
 let p=Array.from({length:n},(_,i)=>'<g transform="rotate('+(i*360/n+angle)+' 60 60)"><path d="M60 25V16" stroke="#ddd" stroke-width="3"/><circle cx="60" cy="13" r="5" fill="#e7eeef"/></g>').join('');
 return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="36" stroke="#d5dce1" fill="#4c555d" stroke-width="3.5"/>'+(r===2?'<circle cx="60" cy="60" r="27" stroke="#ddd" fill="none" stroke-width="3"/>':'')+p+Array.from({length:27},(_,i)=>'<circle cx="'+(60+Math.sin(i*18.4)*i*.8)+'" cy="'+(60+Math.cos(i*18.4)*i*.8)+'" r="'+(i%3+1)*.52+'" fill="#aeb5ba"/>').join('')+'</svg>'
}
function scope(){
 let s=state(),ix=s.sample||0,focus=s.focus??12,target=[68,34,82][ix],blur=Math.abs(focus-target)*.125;
 return '<div class="split"><div><div class="scope" role="img" aria-label="Simulert elektronmikroskop"><div id="glass" style="filter:blur('+blur+'px)">'+micro([1,1,2][ix],[19,42,5][ix])+'</div></div><label class="focus">Fokus <input type="range" id="focus" min="0" max="100" value="'+focus+'"></label><div id="clarity" aria-live="polite">'+clarity(ix,focus)+'</div></div><div><div class="mini">Bildearkiv</div><div class="opts">'+['R27','R14','Referanse'].map((l,k)=>choice(k,(s.sharp?.includes(k)?'✓ ':'')+l,ix===k,'sample')).join('')+'</div><p>Still skarpt på begge fuglene. Sammenlign ringene og knoppene med atlaset. Referansen er fra en annen sak.</p><small>Stiliserte spillbilder. Alle fire virus er oppdiktet.</small></div></div><div class="atlas">'+types.map((t,k)=>choice(k,micro(k)+'<span>'+t[0]+'</span>',(s.pick||[]).includes(String(k)))).join('')+'</div>'
}
function clarity(index,v){
 let delta=Math.abs(v-[68,34,82][index]);return delta<=4?(index===2?'Skarpt · 2 ringer og 8 knopper':'Skarpt · 2 ringer og 6 knopper'):delta<14?'Nesten skarpt':'Uskarpt bilde'
}
function wheels(){
 const digits=state().digits||[0,0,0,0];
 return '<div class="wheels">'+digits.map((n,j)=>'<div><button aria-label="Øk siffer '+(j+1)+'" data-act="up" data-v="'+j+'">+</button><b>'+n+'</b><button aria-label="Senk siffer '+(j+1)+'" data-act="down" data-v="'+j+'">−</button></div>').join('')+'</div>'
}
function radar(){
 return '<div class="radar"><span class="sweep"></span>'+[[25,46,'A'],[65,25,'B'],[76,69,'C']].map(([x,y,k])=>'<b style="left:'+x+'%;top:'+y+'%">'+k+'</b>').join('')+'</div>'
}
const steps=[
[{
 title:'Hvilke sendere har stanset?',hint:['Sorter på ringnummer. Den nyeste meldingen gjelder.','R08 er i luften igjen. Se på tidspunktet for de andre stoppene.','Velg R27 først og deretter R14.'],ordered:true,max:2,
 intro:'Bruk siste melding for hver fugl. Velg de to som fortsatt ligger stille, med det tidligste stoppet først.',
 body:()=>table(['Kl.','Ring','Område','Signal'],[['05.39','R14','Lofoten','Stille'],['04.20','R08','Lofoten','Stille'],['05.10','R27','Lofoten','Stille'],['05.55','R08','Lofoten','Flyr'],['05.48','R36','Senja','Flyr'],['05.32','R19','Salten','Flyr']])+ordered(['R08','R14','R19','R27','R36']),
 ok:()=>match({pick:'R27|R14'}),bad:'Sjekk både siste status og rekkefølgen på stoppene.'}],
[{
 title:'Merkene i kikkerten',intro:'Se gjennom alle seks sektorene. Finn to hvite trekanter med svart prikk. Les bokstavene fra laveste til høyeste høyde og velg posten som har riktig kode.',
 hint:['Se gjennom alle seks sektorene.','En hul trekant eller en svart trekant teller ikke.','Sektor 5 er lavest. Deretter følger sektor 2. Koden er RD.'],
 body:()=>{
 let ix=state().sector||0,t=[['V',180,'○'],['D',390,'▲'],['A',460,'△'],['L',210,'◆'],['R',230,'▲'],['S',310,'▲']][ix];
 return '<div class="binoc" style="background-position:'+(ix*20)+'% 39%"><div class="focusmark '+(ix===5?'black':'')+'">'+t[2]+([1,4,5].includes(ix)?'<i></i>':'')+'</div><b>'+t[0]+' · '+t[1]+' m</b></div><div class="opts sectors">'+[1,2,3,4,5,6].map(v=>choice(v-1,((state().visited||[0]).includes(v-1)?'✓ ':'')+v,v-1===ix,'sector')).join('')+'</div>'+row('Velg post',['DR','RS','RD','VD','RA'])},
 ok:()=>match({pick:'RD'})&&(state().visited||[]).length===6,bad:'Undersøk alle seks sektorene. Merkene må ha rett form, farge og prikk.'}],
[{
 title:'Finn en vei opp',intro:'Trykk på de neste punktene på rutekartet. Tallene er kostnaden for hver etappe.',
 body:route,ordered:true,ok:()=>trailStats(state().pick||[]).pass,bad:'Kontroller hytta, den lengste etappen og summen.',
 hint:['Finn først veiene som går innom D.','Etappen A–D koster 26 og er for lang. Sammenlign de to veiene ut av D.','Gå fra S via B, D og F til T. Det koster 67 poeng.']},
 {title:'På fjellhylla',intro:'Laget finner to døde havørner. Les begge fotringene og koble hver fugl til riktig transportkasse. Nummeret på kassen er de to sifrene på ringen i motsatt rekkefølge.',
 body:()=>tip('Vest på hylla ligger R27. Øst på hylla ligger R14. Begge skal til Kabelvåg.')+row('Vest · R27',['14','27','41','72'],'west')+row('Øst · R14',['14','27','41','72'],'east'),ok:()=>match({west:'72',east:'41'}),bad:'Hver kasse skal ha ringens sifre i omvendt rekkefølge.',success:'Hent begge ørnene',hint:['Behold vest og øst på samme plass.','Les hvert ringnummer baklengs.','Vest skal i 72, øst skal i 41.']}],
[{title:'To fugler, én årsak?',intro:'Liv har registrert fire organer per havørn. Sammenlign funnene for å skille felles sykdomstegn fra enkeltfunn.',body:autopsy,max:2,
 ok:()=>state().opened?.length===8&&['Lever','Milt'].every(o=>state().pick?.includes(o)),bad:'Åpne alle åtte feltene og velg de to organene med like avvik i samme rad.',hint:['Les hver rad vannrett.','Et mørkt felt forekommer i ulike organer. Det er et blindspor.','Velg lever og milt etter at du har undersøkt begge fuglene.']},
 {title:'Elektronmikroskopet',prop:4,intro:'Arkivet har bilder av organfunnene. Velg den virusprofilen som går igjen i begge ørnene.',body:scope,
 ok:()=>match({pick:'1'})&&[0,1].every(v=>state().sharp?.includes(v)),bad:'Bildene fra både R27 og R14 må ha vært i fokus. Kontroller antall ringer og knopper.',hint:['Bytt mellom R27 og R14. Trekk glidebryteren til det står «Skarpt».','R27 blir skarp nær 68 og R14 nær 34. Kontroller begge, og se bort fra referansen.','Begge har to ringer og seks knopper. Velg Fjordslør.']}],
[{
 title:'Kistelåsen',intro:'Spolebåndet har fire grupper med korte pulser. Hver gruppe hører til en havn. Bruk pluss og minus for å stille inn hjulene på kisten i den rekkefølgen havnene står på lokket.',
 body:()=>soundClue(3,'•••　•　••　••••')+tip('<b>Bånd</b>　Skrova · Reine · Å · Ballstad<br><b>Lokk</b>　Å · Skrova · Ballstad · Reine')+wheels(),
 ok:()=>state().digits?.join('')==='2341',bad:'Du må bytte om på tallene fra båndet før du bruker dem på lokket.',success:'Lås opp kisten',
 hint:['Antallet pulser gir ett siffer per havn.','Skrova har tre, Reine én, Å to og Ballstad fire.','Les i lokkets rekkefølge. Koden er 2341.']}],
[{
 title:'Koden ved fyret',intro:'Tell pulser i de tre gruppene. Finn den tilhørende raden på kurskortet. Kompasset i båten viser 15° for mye. Velg faktisk retning og rett post.',
 body:()=>soundClue(4,'••　•　•••')+table(['Kode','Avlest kurs','Post'],[['1–2–3','090°','A'],['2–1–3','075°','C'],['2–3–1','060°','B']])+row('Faktisk retning',['045°','060°','075°','090°'])+row('Observasjonspost',['A','B','C'],'post'),
 ok:()=>match({pick:'060°',post:'C'}),bad:'Bruk postbokstaven på kortet, og korriger bare kompasskursen.',hint:['Spill signalet så mange ganger du vil, eller åpne «Vis pulsene».','To korte, én kort og tre korte gir rad C.','Trekk 15 fra 75. Velg 060° og post C.']}],
[{
 title:'Hvem var ved alle tre?',intro:'Kameraene går 8 minutter for fort. En båt må ha passert 3–7 minutter før hver korrigerte observasjon. Finn den eneste båten som passer ved alle stedene.',
 body:()=>table(['Klokke','R27','R14','Saga'],[['Kamera','06.20','07.05','08.38'],['Havbris','06.06','06.52','08.26'],['Varg','06.09','06.49','08.25'],['Røst','06.04','06.53','08.24'],['Sjøliv','06.07','06.50','08.28']])+tip('Bare kameraraden har feil klokke. Båtloggen viser riktig tid.')+row('Båt',['Røst','Havbris','Sjøliv','Varg'])+row('Hvor mange minutter før Saga kom båten?',['3','4','5','6','7'],'lag'),
 ok:()=>match({pick:'Havbris',lag:'4'}),bad:'Sjekk tidsvinduet på alle tre stedene og tidsforskjellen ved Saga.',
 hint:['Trekk åtte minutter fra alle tre kameratidene.','De riktige tidene er 06.12, 06.57 og 08.30.','Havbris er innenfor alle tre vinduene. Ved Saga er forskjellen fire minutter.']}],
[{
 title:'Følgesedlene',intro:'Finn partiet som ble brukt på alle tre stedene før observasjonene, og som aldri ble sendt ut av Lofoten. Finn deretter riktig lagerskap.',
 body:()=>table(['Levering','Partier med blå trekant'],[['R27','T4 · T7 · T9'],['R14','T2 · T7 · T9'],['Gimsøy','T4 · T7 · T9'],['Senja','T2 · T9']])+tip('På lageret har partall plass på <b>nordre</b> vegg, oddetall på <b>søndre</b>. Tell plassene fra 1 i stigende rekkefølge på hver vegg. Alle partiene T1 til T10 har fast plass.')+row('Hvilket parti?',['T2','T4','T7','T9'])+row('Vegg',['Nordre','Søndre'],'wall')+row('Plass',['1','2','3','4','5'],'slot'),
 ok:()=>match({pick:'T7',wall:'Søndre',slot:'4'}),bad:'Sjekk Senja og husk at også partiene som mangler på følgesedlene har fast plass.',
 hint:['Start med partiene som alle de tre første radene har felles.','Stryk T9 siden det også ble levert til Senja. På søndre vegg står T1, T3, T5 og så videre.','T7 har plass 4 på søndre vegg.']}],
[{
 title:'Prioriter oppkallene',intro:'Varsle alle tre før de når fôringsplassen. Regn med avstand delt på fart, og legg til eventuell ventetid. Velg radarekko i rekkefølge fra kortest til lengst tid.',
 body:()=>'<div class="split">'+radar()+table(['Ekko','Igjen','Fart','Vent'],[['A','3 nm','12 kn','1 min'],['B','2 nm','10 kn','6 min'],['C','4 nm','20 kn','2 min']])+'</div>'+tip('En knop er én nautisk mil per time. Gang timer med 60 for å få minutter.')+ordered(['A','B','C']),max:3,ordered:true,
 ok:()=>match({pick:'C|A|B'}),bad:'Ikke glem ventetiden. Den endrer rekkefølgen.',hint:['Tid i minutter er 60 ganger avstanden delt på farten.','B og C bruker begge 12 minutter før ventetid. A bruker 15.','C bruker 14, A bruker 16 og B bruker 18 minutter. Velg C, A, B.']},
 {title:'Send stoppmeldingen',intro:'Oppsynet har byttet kallesignalene. Bruk nøkkelen fra sambandsrommet og send til C, A og B i den rekkefølgen.',
 body:()=>tip('A har nummer 4. B har to høyere nummer enn A. C har halvparten av nummeret til B. Før hvert oppkall brukes ett trykk per nummer.')+row('Melding',['Stans fôring med T7','Stans alt fiske','Stans fôring med T9'])+row('Trykkgrupper for C, A og B',['3 · 6 · 4','4 · 6 · 3','3 · 4 · 6','2 · 4 · 6'],'call'),ok:()=>match({pick:'Stans fôring med T7',call:'3 · 4 · 6'}),success:'Send over radio',bad:'Bruk funnet fra Nusfjord og kall på C først.',hint:['Hvilket parti stanset lageret?','A er 4 og B er 6. Hva er halvparten av 6?','Send stans for T7 i rekkefølgen 3 · 4 · 6.']}],
[{
 title:'Tre sendere på fjellet',intro:'Sendere i samme kull har samme to siste sifre etter at du har trukket fra korrigeringen. Saga har resultat 42. De to ungene har begge resultat 17. Velg de tre i rekkefølgen mor, eldste, yngste.',
 body:()=>table(['Sender','Avlest','Trekk fra','Merket'],[['K','063','21','voksen'],['L','144','27','28. mai'],['M','092','15','27. mai'],['N','052','35','31. mai'],['P','127','85','ungfugl']])+tip('Den eldste ungen ble merket først. En sender med riktig tall kan tilhøre feil aldersgruppe.')+ordered(['K','L','M','N','P']),ordered:true,max:3,ok:()=>match({pick:'K|L|N'}),bad:'Se på de to siste sifrene, aldersgruppen og datoen for merking.',hint:['Trekk fra tallet i tredje kolonne og les de to siste sifrene.','K og P gir 42. Bare K er voksen. Resultatet 117 teller som 17.','K er Saga. L ble merket før N. Velg K, L, N.']},
 {title:'Avslutt feltboka',prop:11,intro:'Sett sammen saken for Liv. Velg rett funn, forklar hvorfor bare Lofoten ble rammet, og knytt det til tiltaket som stanset nye tilfeller.',
 body:()=>'<details class="memo"><summary>Les tidligere funn</summary>'+[3,4,6,7,8].map(i=>'<p><b>'+chapters[i].place+'</b> · '+chapters[i].note+'</p>').join('')+'</details>'+row('1 · Funn i både lever og milt',['Havrim','Norddis','Fjordslør','Skavl'])+row('2 · Hvorfor bare Lofoten?',['Alle reir lå tett','T7 ble bare brukt lokalt','T9 fulgte hele kysten'],'cause')+row('3 · Hvilket tiltak virket?',['Flytt alle reir','Trekk tilbake T9','Stans T7 på alle båtene'],'act'),
 ok:()=>match({pick:'Fjordslør',cause:'T7 ble bare brukt lokalt',act:'Stans T7 på alle båtene'}),bad:'En av konklusjonene mangler støtte. Les tidligere funn og sjekk hele kjeden.',success:'Lever rapporten',hint:['Åpne tidligere funn. Finn hva Liv bekreftet i Kabelvåg.','Les deretter notatene fra Nusfjord og Svolvær.','Fjordslør. T7 ble bare brukt lokalt. Stans T7 på alle båtene.']}]
];
