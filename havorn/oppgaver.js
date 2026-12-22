'use strict';
const registry=[['E7','R36','Senja'],['K2','R08','Lofoten'],['M9','R14','Lofoten'],['S3','R19','Salten'],['V5','R27','Lofoten']];
const logs=[['K2','Land','04.20'],['V5','Land','05.10'],['E7','Båt','04.12'],['M9','Båt','04.39'],['S3','Land','05.31']];
const firstClues=[
 {icon:'phone',name:'Mobilen',title:'Nytt fra feltlaget',x:85,y:69,
  detail:'<div class="phone"><div class="from"><b>Ingrid · feltstasjonen</b><span>05.55</span></div><p>Vi fikk nettopp inn en ny posisjon fra K2. Den er på vingene igjen!</p><p>På Senja og i Salten er fuglene sett i normal aktivitet. Her i Lofoten har vi ingen andre tegn til bevegelse siden alarmene gikk.</p></div>'},
 {icon:'radio',name:'Senderlogg',title:'Varsel om stillstand',x:64,y:39.5,
  detail:'<p>Hver mottaker lagrer sitt eget klokkeslett når en fugl stanser. Loggen beholder varselet selv om fuglen letter igjen.</p>'+table(['Sender','Mottaker','Stanset kl.'],logs)},
 {icon:'ring',name:'Ringliste',title:'Fugl og sender',x:47.8,y:44.8,
  detail:'<p>Hver havørn har en ring på foten. Feltlaget har koblet ringnummeret til koden på senderen.</p>'+table(['Sender','Ring','Område'],registry)},
 {icon:'boat',name:'Båtlogg',title:'Klokkene om bord',x:6.5,y:66.8,
  detail:'<div class="log"><b>14. juni · Henningsvær</b><p>Havnevakta leste opp tiden over radioen. Jeg sjekket begge mottakerne i samme øyeblikk.</p><div class="clocks"><span>Land<strong>06.00</strong></span><span>Båt<strong>05.00</strong></span></div><p>Klokka på land går riktig. Jeg venter med å stille mottakeren om bord til alle varsler er skrevet ned.</p></div>'}
];
const tip=s=>'<div class="slip">'+s+'</div>';
const mark=(s,label='')=>'<div class="mini">'+label+'</div><strong class="read">'+s+'</strong>';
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
 let p=draft.pick||[],path=['S',...p],{at,cost,longest}=trailStats(p);
 let svg='<svg class="route" viewBox="0 0 370 322" role="group" aria-label="Klatrekart fra S til T">';
 for(let [a,b,n] of trails){
  let [x,y]=positions[a],[u,v]=positions[b],active=path.includes(a)&&path.indexOf(b)===path.indexOf(a)+1;
  svg+='<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" stroke="'+(active?'#ffc56e':'#e0e7df')+'" stroke-width="'+(active?4:1.6)+'" '+(active?'':'stroke-dasharray="4 3"')+'/><text class="cost" x="'+(x+u)/2+'" y="'+((y+v)/2+5)+'">'+n+'</text>';
 }
 for(let [id,[x,y]] of Object.entries(positions)){
 let can=trails.some(t=>t[0]===at&&t[1]===id);
 svg+='<g transform="translate('+x+' '+y+')" class="peak '+(can?'next':path.includes(id)?'past':'')+'" '+(can?'data-act="path" data-v="'+id+'" tabindex="0" role="button" aria-label="Gå til '+id+'"':'')+'><circle r="18"/><text y="5">'+id+'</text></g>'
 }
 return '<div class="split"><div>'+svg+'</svg></div><div>'+tip('Velg punkter oppover fra S til T. Tallene på strekene viser kostnaden.')+mark(path.join(' · '),'Valgt rute')+'<p>Brukt '+cost+' poeng<br>Lengste etappe '+longest+' poeng</p><div class="opts">'+trails.filter(t=>t[0]===at).map(t=>choice(t[1],t[1]+' · '+t[2],false,'path')).join('')+'</div><button class="link" data-act="undo">Angre siste steg</button><small>Oppdiktet rutekart for spillet.</small></div></div>';
}
const organs=['Hjerte','Lunger','Lever','Milt'];
const records=[['Uten forandringer','Mørkt felt','Lyse ringer','Små stjerner'],['Mørkt felt','Uten forandringer','Lyse ringer','Små stjerner']];
function organMark(n,finding){
 const shapes=['M15 18Q10 9 19 7L21 1 26 3 26 9Q35 3 38 16T22 39Q3 30 10 16Z','M18 10Q7 13 5 31T20 30ZM26 10Q37 13 39 31T24 30Z','M2 20Q6 7 26 10L41 14Q39 24 21 27L11 38Q2 40 2 20','M10 24Q11 4 27 4T32 24Q10 51 10 24'];
 let glyph=finding==='Lyse ringer'?'<g stroke="#ffefbb" stroke-width="2" fill="none"><circle cx="13" cy="22" r="3.3"/><circle cx="24" cy="18" r="3"/></g>':finding==='Små stjerner'?'<path fill="#ffefbb" d="m23 9 2 6 6 1-6 2-2 6-2-6-6-2 6-1ZM17 21l1 3 4 1-4 1-1 4-1-4-4-1 4-1Z"/>':finding==='Mørkt felt'?'<ellipse cx="15" cy="24" rx="4" ry="7" fill="#341e32"/>':'';
 return '<svg class="organ" aria-hidden="true" viewBox="0 0 44 44"><path d="'+shapes[n]+'" fill="#a96158" stroke="#f7b493" stroke-width="1.6"/>'+glyph+'</svg>';
}
const types=[['Norddis',6,1],['Fjordslør',6,2],['Skavl',8,2],['Havrim',8,1]];
function micro(ix,angle=0){
 let [name,n,r]=types[ix];
 let p=Array.from({length:n},(_,i)=>'<g transform="rotate('+(i*360/n+angle)+' 60 60)"><path d="M60 25V16" stroke="#ddd" stroke-width="3"/><circle cx="60" cy="13" r="5" fill="#e7eeef"/></g>').join('');
 return '<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="36" stroke="#d5dce1" fill="#4c555d" stroke-width="3.5"/>'+(r===2?'<circle cx="60" cy="60" r="27" stroke="#ddd" fill="none" stroke-width="3"/>':'')+p+Array.from({length:27},(_,i)=>'<circle cx="'+(60+Math.sin(i*18.4)*i*.8)+'" cy="'+(60+Math.cos(i*18.4)*i*.8)+'" r="'+(i%3+1)*.52+'" fill="#aeb5ba"/>').join('')+'</svg>'
}
function clarity(index,v){
 let delta=Math.abs(v-[68,34,82][index]);return delta<=4?(index===2?'Skarpt · 2 ringer og 8 knopper':'Skarpt · 2 ringer og 6 knopper'):delta<14?'Nesten skarpt':'Uskarpt bilde'
}
function wheels(){
 const digits=draft.digits||[0,0,0,0];
 return '<div class="wheels">'+digits.map((n,j)=>'<div><button aria-label="Øk siffer '+(j+1)+'" data-act="up" data-v="'+j+'">+</button><b>'+n+'</b><button aria-label="Senk siffer '+(j+1)+'" data-act="down" data-v="'+j+'">−</button></div>').join('')+'</div>'
}
function radar(){
 return '<div class="radar"><span class="sweep"></span>'+[[25,46,'A'],[65,25,'B'],[76,69,'C']].map(([x,y,k])=>'<b style="left:'+x+'%;top:'+y+'%">'+k+'</b>').join('')+'</div>'
}

const clue=(icon,name,title,x,y,detail)=>({icon,name,title,x,y,detail});
const logbook=text=>'<div class="log">'+text+'</div>';
const gear=(index,txt)=>'<div class="gear">'+propImg(index)+p(txt)+'</div>';
const signalText=(num,groups)=>soundClue(num,groups.map(n=>'•'.repeat(n)).join('　'));
const selected=(key,list)=>d=>Array.isArray(d[key])&&d[key].length===list.length&&list.every((a,i)=>a===d[key][i]);
const single=v=>selected('pick',[v]);
const fields=answers=>d=>Object.entries(answers).every(([k,v])=>selected(k,[v])(d));
const seenToken=i=>game.observed.includes(i);
const sectors=[['V',180,'○','hvit sirkel'],['D',390,'▲','hvit trekant med svart prikk'],['A',460,'△','hul trekant'],['L',210,'◆','hvit rute'],['R',230,'▲','hvit trekant med svart prikk'],['S',310,'▲','svart trekant med hvit prikk']];
function binocular(){
 const i=draft.sector,t=sectors[i];
 return p('Søk langs fjellryggen. Velg hvert av de seks feltene under kikkerten.')+
 '<div class="binoc" style="background-position:'+i*20+'% 39%" role="img" aria-label="'+t[3]+', '+t[0]+', '+t[1]+' m"><div class="focusmark '+(i===5?'black':'')+'">'+t[2]+([1,4,5].includes(i)?'<i></i>':'')+'</div><b>'+t[0]+' · '+t[1]+' m</b></div><div class="opts">'+
 sectors.map((v,j)=>choice(j,(seenToken(j)?'✓ ':'')+(j+1),i===j,'sector')).join('')+'</div>'+
 '<details><summary>Les av merket</summary>'+p(t[3])+'</details>';
}
function organReport(k){
 return '<div class="organReport">'+organs.map((item,i)=>{
  const id=i+4*k,value=records[k][i];
  return '<button class="examine" data-act="examine" data-v="'+id+'"><b>'+item+'</b>'+(seenToken(id)?organMark(i,value)+value:'Undersøk')+'</button>'
 }).join('')+'</div>'
}
function microscope(i){
 const v=draft.focus[i],blur=Math.abs(v-[68,34,82][i])*.125;
 return '<div class="scope" role="img" aria-label="Simulert elektronmikroskop"><div id="glass'+i+'" style="filter:blur('+blur+'px)">'+micro([1,1,2][i],[19,42,5][i])+'</div></div><label class="focus">Fokus <input type="range" data-focus="'+i+'" min="0" max="100" value="'+v+'"></label><div class="clarity" role="status" id="clarity'+i+'">'+clarity(i,v)+'</div>'
}
function atlas(){return '<div class="atlas">'+types.map((t,i)=>'<div>'+micro(i)+'<b>'+t[0]+'</b><small>'+t[2]+' '+(t[2]===1?'ring':'ringer')+' · '+t[1]+' knopper</small></div>').join('')+'</div>'}
const steps=[
[{
 title:'Hvilken stanset først?',q:'Finn de to havørnene i Lofoten som fortsatt ligger stille. Hvilken stanset først?',
 prompt:'Velg ringnumrene til de to havørnene i Lofoten som fortsatt ligger stille. Start med den som stanset først.',
 xy:[61.3,68.4],clues:firstClues,limit:2,body:()=>ordered(registry.map(r=>r[1]).sort(),['Stanset først','Stanset sist']),
 ok:selected('pick',['R27','R14']),bad:'Sjekk den siste meldingen, ringene og tidsforskjellen mellom de to mottakerne.',
 hints:['Finn de tre senderne i Lofoten på ringlista.','En av dem har flyttet seg igjen. Hvilken klokke ble brukt for de to andre?','Legg én time til tidene fra båten. Landtidene trenger ingen rettelse.']
}],
[{
 title:'Hvilken post?',q:'Finn de to merkene som viser veien til fjellhylla.',
 prompt:'Velg de to bokstavene i rekkefølgen fjellaget bruker. Sjekk alle seks sektorene først.',
 xy:[64,60],observations:6,clues:[
  clue('lens','Kikkert','Seks sektorer',16,76,binocular),
  clue('mountain','Fjellsida','Et merke på berget',46,22,p('Turgåeren skimtet to fylte, hvite trekanter. Hule merker og svarte trekanter tilhører et gammelt søk.')),
  clue('notes','Feltkort','Fjellagets tegn',32,46,logbook('Bare merker med en svart prikk i midten viser en post som fortsatt er i bruk.')),
  clue('radio','Samband','Melding fra fjellaget',81,35,p('«Vi leser fra foten av fjellet og opp. Send først bokstaven ved det laveste gyldige merket.»'))],
 limit:2,body:()=>ordered(['A','D','L','R','S','V'],['Første tegn','Andre tegn']),ok:selected('pick',['R','D']),
 bad:'Se etter riktig fyllfarge og prikk. Bruk høyden, ikke sektornummeret.',
 hints:['Åpne kikkerten og undersøk alle feltene.','Sektor 6 har motsatt farge. Sammenlign sektor 2 og 5.','Les bokstaven på 230 meter før bokstaven på 390 meter.']
}],
[{
 title:'Veien til toppen',q:'Finn en rute til fjellhylla som laget kan klare med utstyret de har.',
 prompt:'Trykk på punktene i kartet. Hent bæreselen underveis og hold deg innenfor begge grensene.',
 xy:[49,58],clues:[
  clue('map','Rutekart','Hyttene i fjellet',35,37,logbook('C er utkikkspunktet. Ved D står utstyrshytta. E er den gamle posthytta. Alle rutene ender på toppen T.')),
  clue('bag','Utstyr','Det som mangler',16,62,gear(2,'To tomme transportkasser er klare. Bæreselen ligger igjen i utstyrshytta. Ingen kan hente fuglene uten den.')),
  clue('mountain','Etapper','Bratt terreng',50,21,p('På dette oppdiktede kartet kan en enkelt etappe koste maksimalt 24 poeng, selv når laget har flere igjen.')),
  clue('time','Tåkevarsel','Før tåka kommer',76,28,p('Laget hadde 85 poeng ved avgang. Sett av 16 til returen. Resten kan brukes på turen fra S til T.'))],
 body:route,ok:d=>trailStats(d.pick)?.pass===true,bad:'Sjekk utstyrshytta, lengste etappe og de samlede kostnadene.',
 hints:['Koble utstyrslista til hyttekartet.','Du må via D. A–D er for bratt.','Via B og D har du brukt 32 av 69 poeng. Sammenlign F og G.'],
 result:'Laget når hylla med bæreselen. To døde havørner ligger på hver sin side av en steinblokk.'
},{
 title:'To transportkasser',q:'Koble fuglene på hver side av hylla til riktig transportkasse.',
 prompt:'Hvilke kasser skal stå vest og øst på fjellhylla?',
 xy:[51,57],clues:[
  clue('camera','Foto','Fjellagets bilde',27,42,p('Fotografen har tegnet av plasseringen av ringene.')+table(['Venstre i bildet','Høyre i bildet'],[['R14','R27']])),
  clue('compass','Kompass','Blikk mot sør',72,41,p('Fotografen sto vendt rett mot sør. Da peker høyre hånd mot vest.')),
  clue('ring','Fotring','Kjennetegn',13,66,gear(7,'Kassene er merket med begge sifrene fra fotringen. Bokstaven R hører ikke med.')),
  clue('box','Kasse','Eksempel fra lageret',41,25,logbook('De tre siste transportene gikk slik.'+table(['Fotring','Kasse'],[['R65','56'],['R31','13'],['R92','29']])) )],
 body:()=>row('Vest',['14','27','41','72'],'west')+row('Øst',['14','27','41','72'],'east'),ok:fields({west:'72',east:'41'}),
 bad:'Kontroller himmelretningene og koden fra lageret.',
 hints:['Høyre i bildet er vest.','Vest har R27. Øst har R14.','Les de to sifrene på hver ring baklengs.']
}],
[{
 title:'Felles funn',q:'Undersøk de to havørnene. Hvilke to organer har samme avvik hos begge?',
 prompt:'Åpne alle åtte organfeltene i de to rapportene. Merk de to organene som oppfyller Livs kriterier.',
 xy:[65,46],observations:8,clues:[
  clue('lab','R27','Digital obduksjon · R27',34,41,()=>organReport(0)),
  clue('lab','R14','Digital obduksjon · R14',82,72,()=>organReport(1)),
  clue('book','Atlas','Oppslagsbok',34,69,gear(3,'Ringer og stjernemønstre er avvik i denne spillmodellen. Et enkelt mørkt felt kan skyldes en støtskade.')),
  clue('notes','Livs notat','Samme sted hos begge',53,72,p('«To like tegn teller bare når de sitter i samme organ hos begge ørnene. Et enkeltfunn er ikke nok.»')+p('Alle funn er oppdiktet for spillet.'))],
 limit:2,body:()=>row('Velg to organer',organs),
 ok:d=>d.pick.length===2&&['Lever','Milt'].every(o=>d.pick.includes(o)),bad:'Sammenlign organ for organ. Er tegnet det samme hos begge?',
 hints:['Åpne både R27 og R14.','Det mørke feltet sitter ikke i samme organ.','Finn organene med lyse ringer og små stjerner.'],
 result:'Liv finner samme mønster i lever og milt. Hun henter fram arkivbilder fra elektronmikroskopet.'
},{
 title:'Under elektronmikroskopet',q:'Still skarpt på arkivbildene og finn virusprofilen som går igjen.',
 prompt:'Velg virusprofilen fra begge havørnene. Still skarpt på de to fuglebildene før du svarer.',
 xy:[54,51],observations:2,clues:[
  clue('lens','R27','Mikroskopbilde · R27',34,42,()=>microscope(0)),
  clue('lens','R14','Mikroskopbilde · R14',74,38,()=>microscope(1)),
  clue('photo','Referanse','Eksempel fra en annen sak',91,28,()=>p('Dette er Skavl. Bruk bildet som sammenligning. Tell de lyse ringene og knoppene ytterst.')+microscope(2)),
  clue('book','Virusatlas','Fire oppdiktede virus',36,69,()=>p('Sammenlign formen med begge havørnbildene. Retningen spiller ingen rolle.')+atlas())],
 body:()=>row('Virusprofil',types.map(t=>t[0])),ok:single('Fjordslør'),bad:'Kontroller både ringene og antallet knopper mot atlaset.',
 hints:['Juster fokus på R27 og R14 til begge er skarpe.','Prøv nær 68 og 34. Referansen tilhører en annen sak.','Begge bildene har seks knopper og to ringer.']
}],
[{
 title:'Koden på sjø­kisten',q:'Koble lydene på spolebåndet til havnene og åpne sjø­kisten.',
 prompt:'Still inn de fire hjulene i rekkefølgen på kistelokket.',xy:[81,63],clues:[
  clue('wave','Båndet','Opptaket fra 1968',14,31,()=>signalText(3,[3,1,2,4])),
  clue('map','Seilasen','Skipperens rute',61,22,logbook('Båndet ble tatt opp i rekkefølgen vi besøkte havnene. Fra Skrova gikk turen til Reine, så til Å og til slutt Ballstad.')),
  clue('notes','Fotoalbum','En beskjed på baksiden',41,66,p('«Én lydgruppe for hver havn. Tell hvert klikk, og bytt plass på sifrene når du kommer til kisten.»')),
  clue('box','Lokket','Innriss ved trekanten',83,40,gear(5,'På lokket står fire stedsnavn fra venstre mot høyre.')+mark('Å · Skrova · Ballstad · Reine'))],
 body:wheels,ok:d=>d.digits?.join('')==='2341',bad:'Tell klikkene på nytt og sjekk rekkefølgen på lokket.',
 hints:['Tell lydene mellom pausene. Du kan spille av flere ganger.','Skrova har tre klikk, Reine ett.','Å har to, Ballstad fire. Start på Å og gå videre til Skrova.']
}],
[{
 title:'Posten ved fyret',q:'Tyd signalet og finn riktig kurs og observasjonspost.',
 prompt:'Oppgi den faktiske retningen og postbokstaven.',xy:[68,34],clues:[
  clue('radio','Signal','Opptak fra bøyen',16,70,()=>signalText(4,[2,1,3])),
  clue('map','Kurskort','Kortet fra Skrova',48,71,table(['Pulser','Avlest kurs'],[['1–2–3','090°'],['2–1–3','075°'],['2–3–1','060°']])),
  clue('compass','Kompass','Siste kalibrering',82,70,gear(6,'Da båten lå på nøyaktig 090°, viste kompasset 105°. Feilen er like stor i alle retninger.')),
  clue('notes','Postliste','Oppsynets poster',84,44,table(['Faktisk retning','Post'],[['045°','B'],['060°','C'],['075°','A'],['090°','D']]))],
 body:()=>row('Faktisk kurs',['045°','060°','075°','090°'])+row('Post',['A','B','C','D'],'post'),ok:fields({pick:'060°',post:'C'}),bad:'Kurskortet viser avlest kurs. Postlista bruker den korrigerte.',
 hints:['Lytt etter tre grupper.','To, én og tre pulser gir 075° på kortet.','Kompasset viser 15° for mye. Trekk fra før du slår opp posten.']
}],
[{
 title:'Båten ved reiret',q:'Finn båten som passerte før alle tre observasjonene.',
 prompt:'Velg båt og oppgi hvor mange minutter før Saga den kom til reiret.',xy:[61,50],clues:[
  clue('camera','Kamera','Tre bilder fra i går',39,54,table(['Bilde','Kameratid'],[['R27','06.20'],['R14','07.05'],['Saga','08.38']])),
  clue('time','Klokka','Avvik ved kontroll',25,31,logbook('Da radioen meldte kl. 09.00, stemplet kameraene alle bildene med 09.08. Båtloggen er riktig.')),
  clue('boat','Båtlogg','Passeringer ved fuglene',78,32,table(['Båt','R27','R14','Saga'],[['Havbris','06.06','06.52','08.26'],['Varg','06.09','06.49','08.25'],['Røst','06.04','06.53','08.24'],['Sjøliv','06.07','06.50','08.28']])),
  clue('notes','Feltkort','Tidsvinduet',70,69,p('En båt er aktuell hvis den passerte fra tre til sju minutter før fuglen ble fotografert. Begge yttergrensene teller. Kravet gjelder alle tre stedene.'))],
 body:()=>row('Båt',['Røst','Havbris','Sjøliv','Varg'])+row('Minutter før Saga',['3','4','5','6','7'],'lag'),ok:fields({pick:'Havbris',lag:'4'}),
 bad:'Rett kameratidene og sjekk alle tre kolonnene mot tidsvinduet.',
 hints:['Trekk åtte minutter fra kameratidene.','De riktige tidene er 06.12, 06.57 og 08.30.','Varg er for tidlig ved R14. Røst er for tidlig ved R27 og Sjøliv for sein ved Saga.']
}],
[{
 title:'Riktig lagerskap',q:'Spor leveransen og finn skapet med den siste kassen.',
 prompt:'Velg partiet som knytter alle tre stedene sammen og aldri forlot Lofoten. Hvor på lageret står det?',xy:[80,55],clues:[
  clue('box','Kassene','Blått merke ved funnstedene',18,69,table(['Levering til','Partier med blå trekant'],[['R27','T4 · T7 · T9'],['R14','T2 · T7 · T9']])),
  clue('boat','Havbris','Skipperens kvittering',28,43,logbook('Turen til Gimsøy. Jeg hentet kasser fra T4, T7 og T9 ved nordkaia.')),
  clue('map','Fraktbrev','Frakt ut av Lofoten',60,37,p('Bare to partier forlot distriktet den uka. Både T2 og T9 ble levert på Senja.')),
  clue('notes','Lagerplan','Plass på veggen',85,39,gear(8,'Alle partiene fra T1 til T10 har fast plass. Partall står på nordveggen og oddetall på sørveggen. Tell i stigende rekkefølge fra plass 1 på hver vegg.'))],
 body:()=>row('Parti',['T2','T4','T7','T9'])+row('Vegg',['Nordre','Søndre'],'wall')+row('Plass',['1','2','3','4','5'],'slot'),ok:fields({pick:'T7',wall:'Søndre',slot:'4'}),
 bad:'Sjekk frakten til Senja. Husk de faste plassene til partiene som mangler på listene.',
 hints:['Hvilke to partier fikk alle tre stedene?','Utelukk alt som er sendt til Senja.','På sørveggen teller du T1, T3, T5 og videre.']
}],
[{
 title:'Hvem må varsles først?',q:'Beregn når de tre båtene kommer frem. Hvem har minst tid igjen?',
 prompt:'Sorter ekkoene fra tidligste til seneste ankomst.',xy:[80,49],clues:[
  clue('radar','Radar','Tre radarekko',15,60,()=>radar()+table(['Ekko','Avstand igjen'],[['A','3 nautiske mil'],['B','2 nautiske mil'],['C','4 nautiske mil']])),
  clue('boat','Fart','Siste fartsmåling',45,41,table(['Ekko','Fart'],[['B','10 knop'],['C','20 knop'],['A','12 knop']])),
  clue('radio','Ventetid','Kø ved innseilingen',87,68,logbook('A må vente ett minutt. B må vente seks. For C er det to minutter ekstra. Ingen har begynt å vente ennå.')),
  clue('time','Regel','Fra knop til minutter',50,68,p('Én knop er én nautisk mil i timen. Del avstanden på farten, gang med 60 og legg deretter til ventetiden i minutter.'))],
 limit:3,body:()=>ordered(['A','B','C'],['Først','Deretter','Sist']),ok:selected('pick',['C','A','B']),bad:'Pass på at du har lagt til ventetiden etter omregning til minutter.',
 hints:['Finn seilingstiden for hver båt før du ser på ventetiden.','B og C bruker 12 minutter hver før ventetid.','A bruker 16 minutter totalt. De to andre bruker 14 og 18.'],
 result:'C kommer først, så A og til slutt B. Nå må dere sende riktig melding til alle tre.'
},{
 title:'Oppkall fra Svolvær',q:'Velg stoppmeldingen og send de tre kallesignalene i riktig rekkefølge.',
 prompt:'Hvilken melding skal ut, og hvilke trykkgrupper skal brukes?',xy:[86,68],clues:[
  clue('notes','Beskjed','Fra Liv i Nusfjord',60,67,p('Fjordslør er bekreftet i T7. Tre turbåter har partiet om bord. Be dem stanse bruken av akkurat dette partiet.')),
  clue('radar','Køen','Rekkefølge på radioen',15,60,mark('C · A · B','Første til siste oppkall')),
  clue('radio','Nøkkel','Nye kallesignaler',78,46,logbook('A har nummer 4. B har to høyere nummer enn A.')),
  clue('wave','Instruks','Sambandskortet',37,66,p('C har halvparten av nummeret til B. Det skal være ett kort trykk for hver enhet i nummeret, med pause mellom båtene.'))],
 body:()=>row('Melding',['Stans fôring med T7','Stans alt fiske','Stans fôring med T9'])+row('Trykkgrupper',['3 · 6 · 4','4 · 6 · 3','3 · 4 · 6','2 · 4 · 6'],'call'),
 ok:fields({pick:'Stans fôring med T7',call:'3 · 4 · 6'}),bad:'Sjekk leveransen og bruk køen fra radarvakta.',
 hints:['Hvilket parti fikk båtene fra Nusfjord?','A er 4 og B er 6. Hva er halvparten av 6?','Start med C og avslutt med B.']
}],
[{
 title:'Tre ørner på Mannen',q:'Identifiser Saga og de to ungene før dere avslutter saken.',
 prompt:'Velg senderne i rekkefølgen mor, eldste unge, yngste unge.',xy:[68,59],clues:[
  clue('radio','Mottaker','Fem signaler',15,71,table(['Sender','Avlest verdi'],[['K','063'],['L','144'],['M','092'],['N','052'],['P','127']])),
  clue('notes','Rettelser','Trekk fra før du leser',35,67,table(['Sender','Trekk fra'],[['L','27'],['K','21'],['P','85'],['M','15'],['N','35']])+p('Behold bare de to siste sifrene i svaret.')),
  clue('ring','Familien','Saga og ungene',81,48,gear(10,'Saga er voksen, med kode 42. De to ungene hennes har begge kullkode 17.')),
  clue('tag','Merking','Feltlagets merkeliste',24,35,table(['K','L','M','N','P'],[['Voksen','28.5.','27.5.','31.5.','Ung']])+p('Datoene gjelder ungfugler. Av Sagas unger ble den eldste merket først.'))],
 limit:3,body:()=>ordered(['K','L','M','N','P'],['Saga','Eldste','Yngste']),ok:selected('pick',['K','L','N']),
 bad:'Sjekk kullkode, alder og datoene for merking.',
 hints:['Trekk rettelsen fra hver verdi.','Både K og P gir 42. Bare én er voksen.','117 ender på 17. Sammenlign datoene for L og N.'],
 result:'Saga sitter på fjellet. Begge ungene hennes flyr over bukta. Det gjenstår å sende sluttrapporten til Liv.'
},{
 title:'Lukk feltboka',q:'Sett sammen bevisene for hva som skjedde, og hvorfor Lofoten ble rammet.',
 prompt:'Fullfør rapporten til Liv med funnet, forklaringen og tiltaket.',xy:[35,67],clues:[
  clue('lab','Funn','Rapport fra Kabelvåg',15,71,p('R27 og R14 hadde samme avvik i lever og milt. Arkivbildene viser seks knopper og to lyse ringer.')),
  clue('book','Atlas','Livs virusatlas',51,27,atlas),
  clue('map','Frakt','Det lokale partiet',71,41,p('Bare T7 ble påvist ved alle tre funnstedene uten å ha blitt fraktet ut av Lofoten. Liv fant samme fiktive virus i disse kassene.')),
  clue('radio','Svar','Siste radiomelding',22,37,p('Alle båtene sluttet å bruke T7 og leverte inn kassene. Tre uker har gått uten nye tilfeller. Saga og ungene flyr igjen.'))],
 body:()=>row('Virusprofil',['Havrim','Norddis','Fjordslør','Skavl'])+row('Hvorfor bare Lofoten?',['Alle reir lå tett','T7 ble bare brukt lokalt','T9 fulgte hele kysten'],'cause')+row('Hvilket tiltak virket?',['Flytt alle reir','Trekk tilbake T9','Stans T7 på alle båtene'],'act'),
 ok:fields({pick:'Fjordslør',cause:'T7 ble bare brukt lokalt',act:'Stans T7 på alle båtene'}),bad:'Les rapportene fra laboratoriet og lageret sammen med svaret fra båtene.',
 hints:['Bruk atlaset på funnet i begge fuglene.','Hvilket parti ble aldri sendt ut av Lofoten?','Oppsynet stanset bruken av ett parti. Verken reir eller alt fiske var berørt.']
}]
];
function correct(g,d){
 const s=steps[g.n-1]?.[g.sub];
 if(!s||!d||!Array.isArray(d.pick)||d.pick.length>5||!d.pick.every(v=>typeof v==='string'))return false;
 if(s.observations&&g.observed.length<s.observations)return false;
 if(g.n===5&&(!Array.isArray(d.digits)||d.digits.length!==4||!d.digits.every(n=>Number.isInteger(n)&&n>=0&&n<=9)))return false;
 return s.ok(d)===true;
}
