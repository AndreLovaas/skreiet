'use strict';
const level = n => n<3?2:n<8?3:4;
const startDraft=(n=1)=>({picks:[],trail:[],digits:Array(n===2?6:4).fill(0),a:'',b:'',cursor:0,shift:0,plug:[2,5],held:null,play:[],off:false});
const tapeOffset=4, labDelay=5; // Tellertrinn og tidels sekunder
const match=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const codes=['S-1','S-2','S-3','S-4'];
const places=['Sundet','Flaket','Kalvneset','Leirvika','Sørbåen','Ytterskjer'];
const radios=['S-3','S-1','S-4'];
const check=(n,d)=>{
 let p=d.picks,t=d.trail,entry=d.digits.join('');
 switch(n){
 case 1:
  if(!d.a||p.length!==4)return 'Velg ett dyr og fire steder.';
  if(d.a!=='Skard')return 'Hakket på bildet passer ikke med denne finnen.';
  if(!match(p,['Ytterskjer','Sundet','Kalvneset','Leirvika']))return 'Ruta stemmer ikke med tidene for den samme finnen.';
  if(!d.b)return 'Hvilken båt fikk øye på mora igjen etter det lengste oppholdet?';
  if(d.b!=='Røstvær')return 'Sammenlign tiden mellom hvert par av observasjoner. Velg båten som så henne da det lengste oppholdet var over.';
  break;
 case 2:
  if(!d.a)return 'Velg hvilken side du vil spille av.';
  if(d.a!=='A')return 'På den siden er det bare båndsus. Sjekk etiketten.';
  if(Number(entry.slice(0,3))!==37+tapeOffset)return 'Startpunktet treffer ikke kallet. Sammenlign telleren ved motorstart med tallet på kortet.';
  if(Number(entry.slice(3))!==52+tapeOffset)return 'Kallet starter riktig. Sett stoppunktet der flokken begynner å svare. Husk at telleren fortsatt går feil.';
  break;
 case 3:
  if(!d.a)return 'Velg en forklaring på lyden.';
  if(d.shift!==-labDelay)return 'De korte kallene ligger fortsatt forskjøvet. Flytt Felt 17 til toppene står rett under hverandre.';
  if(d.cursor<31||d.cursor>32)return 'Markøren må stå på det lille, skarpe utslaget etter kallet.';
  if(d.a!=='Avspilling av K-74')return 'Forklaringen passer ikke med arkivkortet. Les datoene og merknaden om båndet.';
  break;
 case 4:
  if(d.a===''||p.length!==4)return 'Still klokka og velg fire bilder i rekkefølge.';
  if(+d.a!==-2)return 'Klokkene går fremdeles ulikt. Hvilken går for fort?';
  if(!match(p,['013','015','016','017']))return 'Ett eller flere bilder bommer på utslaget. Se på minuttstrekene uansett vær.';
  break;
 case 5:
  if(p.length!==4||d.a==='')return 'Merk fire poster og oppgi tiden mellom kall og observasjon.';
  if(!match(p,['B4','C3','D2','E2']))return 'Sjekk rad og kolonne for hvert kall som falt sammen med en topp.';
  if(+d.a!==2)return 'Sammenlign klokka på broa med tidspunktet for den samme finnen i mottaksboka.';
  break;
 case 6:
  if(!d.a||p.length!==2)return 'Velg ett skilt og to tegn på ny montering.';
  if(d.a!=='S-3')return 'Les både bokstaven og tallet på metallplaten.';
  if(!p.includes('Gul kappe')||!p.includes('Blank plugg'))return 'Se etter det som skiller den nye tilkoblingen fra resten av enheten.';
  if(entry.slice(0,2)!=='31')return 'Regn fra første topp, helt fram til kallet i den ruten der dere dykket.';
  break;
 case 7:
  if(entry!=='1545')return 'Vaktboka viser et annet tidspunkt. Se etter en tom rute under UT.';
  if(!match(p,['01','02','Stans','A','B']))return 'Du hører ingen banking her. Følg gangene og stans vifta på rett sted underveis.';
  break;
 case 8:
  if(p.length!==4||t.length!==4)return 'Velg fire dokumenter og fire ledd i årsakskjeden.';
  if(!match(p,['Arkivkort K-74','Brev fra styret','Ordre 14–93','Kurveutskrift']))return 'Bevisene holder ikke i denne rekkefølgen. Finn datoen på hvert av de fire dokumentene.';
  if(!match(t,['Feltutslag','Båndsløyfe','Lydgiver','Kursendring']))return 'Følg ordren fra første elektriske impuls til virkningen på dyrene.';
  break;
 case 9:
  if(d.held!==null)return 'Sett den løse pluggen i en kontakt.';
  if(!match(d.plug,[6,5]))return 'Panelet er ikke i manuell drift. Følg instruksen og sjekk nummereringen fra venstre.';
  if(!match(p,['S-4','S-1','S-3','S-2']))return 'Bekreft de fire automatiske kallene fra tidligere i kveld. Se etter stedene i vaktinstruksen.';
  break;
 case 10:
  if(!match(p,['6 m','9 m','14 m']))return 'Sjekk hvert strekk fra vika. Hele leia må være dyp nok, også ved fjære.';
  if(!match(d.play,radios)||!d.off)return 'Følg kalven helt ut før du slår av senderen.';
 }
 return '';
};
function togglePick(list,v,max){
 if(list.includes(v))list.splice(list.indexOf(v),1);
 else if(list.length<max) list.push(v);
 else return false;
 return true;
}
function plug(d,port){
 const p=d.plug.indexOf(port);
 if(d.held===null){
   if(p<0)return 'Ta tak i en av de gule pluggene først.';
   d.held=p;
 }else if(p===d.held)d.held=null;
 else if(p!==-1)return 'Kontakten er opptatt. Velg en ledig kontakt eller legg pluggen tilbake.';
 else {d.plug[d.held]=port;d.held=null}
 return '';
}
function transmit(d,v){
 if(!match(d.picks,['6 m','9 m','14 m']))return 'Legg en trygg lei først.';
 if(v==='Av'){
  if(d.play.length!==3)return 'Kalven er fremdeles innenfor grunna. Hold forbindelsen åpen.';
  d.off=true;return '';
 }
 if(d.play.length===3)return 'Begge finnene er ute. Liv venter på stillhet.';
 if(v!==radios[d.play.length])return 'Den senderen ligger ikke på neste post. Liv stopper kallet før flokken snur. Se i vaktinstruksen.';
 return '';
}
