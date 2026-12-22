'use strict';
// Run with node nordlysets-ekko/tests/lag.cjs. No server, packages or secrets.
// A separate JS context for each tab and a queued, serialized PeerJS test double.
const vm=require('node:vm'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const scripts=[...html.matchAll(/<script data-file="([^"]+)">([\s\S]*?)<\/script>/g)];
assert.equal(scripts.length,5);
for(const [,name,body] of scripts)assert.equal(body.trim(),require('node:fs').readFileSync(__dirname+'/../'+name,'utf8').trim(),name);
const peers=new Map(),jobs=[];let clock=1234567890,serial=0;const timers=new Map();
function delay(f,ms){timers.set(++serial,{f,at:clock+ms});return serial}
function flush(){while(jobs.length)jobs.shift()()}
function tick(ms){
 const until=clock+ms;
 for(;;){
  const next=[...timers.entries()].filter(([,t])=>t.at<=until).sort((a,b)=>a[1].at-b[1].at)[0];
  if(!next)break;
  timers.delete(next[0]);clock=next[1].at;next[1].f();flush();
 }
 clock=until;
}
class Channel extends EventEmitter{
 send(data){
  assert(this.open);
  const wire=JSON.stringify(data);
  jobs.push(()=>{if(this.other.open)this.other.emit('data',JSON.parse(wire))});
 }
 close(){if(!this.open)return;this.open=this.other.open=false;this.emit('close');this.other.emit('close')}
}
let stalled=false;
const buses=new Map();
class BroadcastChannel{
 constructor(name){if(!buses.has(name))buses.set(name,new Set());this.room=buses.get(name);this.room.add(this)}
 postMessage(data){for(const c of this.room)if(c!==this){const event={data:structuredClone(data)};jobs.push(()=>{if(c.room.has(c))c.onmessage?.(event)})}}
 close(){this.room.delete(this)}
}
class Peer extends EventEmitter{
 channels=[];
 constructor(id){
  super();this.id=id;
  if(peers.has(id)){jobs.push(()=>this.emit('error',{type:'unavailable-id'}));return}
  peers.set(id,this);jobs.push(()=>this.emit('open',id));
 }
 connect(id){
  const c=new Channel(),other=peers.get(id);
  this.channels.push(c);if(stalled)return c;
  if(!other){jobs.push(()=>this.emit('error',{type:'peer-unavailable'}));return c}
  const d=new Channel();other.channels.push(d);c.other=d;d.other=c;
  jobs.push(()=>{other.emit('connection',d);c.open=d.open=true;d.emit('open');c.emit('open')});
  return c;
 }
 destroy(){this.destroyed=true;if(peers.get(this.id)===this)peers.delete(this.id);this.channels.forEach(c=>c.close())}
}
function storage(){const map=new Map();return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)}}
function tab(code='',old){
 const elements=new Map(),localStorage=old?.localStorage||storage(),sessionStorage=old?.sessionStorage||storage();
 localStorage.setItem('skrova.lyd','false');
 class Element extends EventEmitter{
  dataset={};style={};classList={add(){},remove(){},toggle(){}};value='';textContent='';open=false;children=[];html='';
  addEventListener(...args){this.on(...args)}
  showModal(){this.open=true}close(){this.open=false}
  pause(){}play(){}getAttribute(k){return this[k]}focus(){}select(){}scrollIntoView(){}setAttribute(){}querySelectorAll(){return []}
  appendChild(el){elements.set(el.id,el);this.children.push(el)}
  remove(){if(elements.get(this.id)===this)elements.delete(this.id);this.children.forEach(el=>el.remove())}
  set innerHTML(s){
   this.children.forEach(el=>el.remove());this.children=[];this.html=s;
   for(const [,id] of s.matchAll(/\bid="([^"]+)"/g)){let el=new Element();el.id=id;this.appendChild(el)}
  }
  get innerHTML(){return this.html}
 }
 const el=id=>elements.get(id)||null;
 const document=Object.assign(new Element(),{body:new Element(),documentElement:{},getElementById:el,createElement:()=>new Element(),querySelector:()=>null});
 document.body.innerHTML=html.split('<body>')[1].split('<script data-file=')[0];
 const location={origin:'https://andrelovaas.github.io',pathname:'/skreiet/nordlysets-ekko/',search:code?'?rom='+code:''};
 let clipboard='';
 const sandbox=vm.createContext({Peer,BroadcastChannel,clearInterval(){},crypto,location,document,localStorage,sessionStorage,history:{replaceState(){}},URLSearchParams,
  navigator:{clipboard:{writeText(s){clipboard=s}}},Date:{now:()=>clock},performance:{getEntriesByType:()=>[{type:old?'reload':'navigate'}]},
  console,matchMedia:()=>({matches:true}),setInterval(){},setTimeout:delay,clearTimeout:id=>timers.delete(id),scrollTo(){},addEventListener(){}});
 sandbox.window=sandbox;
 for(const [,filename,source] of scripts)vm.runInContext(source,sandbox,{filename});
 const run=s=>vm.runInContext(s,sandbox);
 const click=a=>run('handle('+JSON.stringify(a)+')');
 const submit=id=>el('team').emit('submit',{target:el(id),preventDefault(){}});
 function join(name,manual){
  if(manual){click('lagEntry');el('teamCode').value=manual.toLowerCase()}
  el('teamName').value=name;submit('teamJoin');flush();
 }
 function host(){
  click('lagEntry');el('teamName').value='Skipper';click('lagHost');flush();
  return el('team').innerHTML.match(/<strong>([A-Z2-9]{6})<\/strong>/)[1];
 }
 return {run,click,submit,el,host,join,localStorage,sessionStorage,clipboard:()=>clipboard};
}
const H=tab();
assert.match(H.el('app').innerHTML,/Flerspiller/);
H.click('chapter:5');H.click('work');H.click('count:1:0:59');H.click('shutWork');H.click('menu');H.click('home');
const saved=H.localStorage.getItem('skrova.nordlyset.play.1.chapter');
const code=H.host();H.click('lagCopy');
assert.equal(H.clipboard(),'https://andrelovaas.github.io/skreiet/nordlysets-ekko/?rom='+code);
const group=[H];
for(let i=1;i<8;i++){
 const guest=tab(i===1?'':code);
 guest.join('Gjest '+i,i===1?code:'');group.push(guest);
}
for(const t of group)assert.equal(t.el('teamCount').textContent,'8 av 8');
const ninth=tab(code);ninth.join('Ni');assert.match(ninth.el('teamStatus').textContent,/fullt/);
assert.equal(H.el('teamCount').textContent,'8 av 8');
console.log('OK · invitation link, manual code, 8 seats, 9th refused');
const guest=group[1];guest.el('teamText').value='<img> Hei & velkommen';guest.submit('teamSend');flush();
assert.match(H.el('teamLog').innerHTML,/&lt;img> Hei &amp; velkommen/);
H.click('lagStart');flush();
for(const t of group){assert.equal(t.run('n()'),1);assert.equal(t.run('kind'),'briefing');t.click('dismiss')}
guest.click('clue:12');group[3].click('clue:11');flush();
for(const t of group)assert.equal(t.el('count').textContent,'2 / 3');
assert.equal(guest.run('activeClue'),12);assert.equal(group[3].run('activeClue'),11);
guest.click('shutBook');guest.click('hint');flush();assert.equal(H.run('hintCount()'),1);guest.click('dismiss');
H.click('work');H.click('one:a:Una');guest.click('work');guest.click('test');flush();
assert.equal(H.run('S.wrong'),1);assert.equal(H.run('S.d.a'),'Una');assert.equal(guest.run('S.d.a'),'');
console.log('OK · separate drafts, common clues, hint, wrong answer, escaped chat');
const solutions=[
 {a:'Skard',b:'Røstvær',picks:['Ytterskjer','Sundet','Kalvneset','Leirvika']},
 {a:'A',b:'Side A',digits:[0,4,1,0,5,6]},
 {a:'Avspilling av K-74',shift:-5,cursor:31},
 {a:'-2',picks:['013','015','016','017']},
 {a:'2',picks:['B4','C3','D2','E2']},
 {a:'S-3',digits:[3,1,0,0],picks:['Gul kappe','Blank plugg']},
 {digits:[1,5,4,5],picks:['01','02','Stans','A','B']},
 {picks:['Arkivkort K-74','Brev fra styret','Ordre 14–93','Kurveutskrift'],trail:['Feltutslag','Båndsløyfe','Lydgiver','Kursendring']},
 {plug:[6,5],picks:['S-4','S-1','S-3','S-2']},
 {picks:['6 m','9 m','14 m']}
];
for(let k=1;k<=10;k++){
 const t=group[k%8];
 if(!t.el('work').open)t.click('work');
 tick(2000);
 t.run('Object.assign(S.d,'+JSON.stringify(solutions[k-1])+')');
 t.click('test');flush();
 if(k===10)break;
 for(const peer of group){
  assert.equal(peer.run('S.solved'),true,'chapter '+k);
  assert.equal(peer.run('kind'),'success');assert.equal(peer.el('book').open,false);
  assert.equal(peer.run('Lag.secondsNow()'),2*k);
  assert.equal(peer.el('pop').innerHTML.includes('data-a="next"'),peer===H);
 }
 guest.click('next');flush();assert.equal(H.run('n()'),k);
 H.click('next');flush();
 for(const peer of group)assert.equal(peer.run('n()'),k+1);
 if(k===2){
  for(const peer of group)assert.equal(peer.run('availableTapes().length'),2);
  const old=group[7];old.click('lagOpen');old.click('lagExit');old.click('lagLeave');flush();
  assert.equal(old.run('Lag.active()'),false);tick(300);
  const replacement=tab(code);replacement.join('Erstatter');group[7]=replacement;
  assert.equal(replacement.run('n()'),3);assert.equal(replacement.run('S.found.includes(12)'),true);
  const restored=tab(code,replacement);flush();group[7]=restored;
  assert.equal(restored.run('n()'),3);
  H.click('lagOpen');assert.equal(H.el('teamCount').textContent,'8 av 8');H.click('lagClose');
  console.log('OK · vacant seat, late join, rejoin in full room, recordings');
 }
}
for(const t of group){assert(t.run('S.d.safe'));if(!t.el('work').open)t.click('work')}
for(const code of ['S-3','S-1','S-4']){
 const before=H.run('S.d.play.length');
 guest.click('radio:'+code);group[4].click('radio:'+code);flush();
 for(const t of group)assert(t.run('locked'));
 tick(4200);
 for(const t of group){assert(!t.run('locked'));assert.equal(t.run('S.d.play.length'),before+1)}
}
guest.click('radio:Av');flush();
for(const t of group){assert.equal(t.run('page'),'end');assert(t.run('S.won'));assert.equal(t.run('S.wrong'),1)}
H.click('lagExit');H.click('lagLeave');flush();
for(const t of group)assert.equal(t.run('page'),'cover');
assert.equal(H.localStorage.getItem('skrova.nordlyset.play.1.chapter'),saved);
assert.equal(H.run('S.n'),5);assert.equal(H.run('S.d.a'),'1');assert.equal(H.localStorage.getItem('skrova.nordlyset.play.1'),null);
console.log('OK · all 10 chapters, host-only advance, concurrent calls, ending, solo save intact');
tick(300);
const captain=tab(),startCode=captain.host(),extra=tab(startCode);extra.join('Forsker');
captain.el('teamChapter').emit('change',{target:{value:'9'}});flush();
assert.match(extra.el('chapterInfo').textContent,/Kontrollrommet/);
captain.click('lagStart');flush();assert.equal(extra.run('n()'),9);assert.equal(extra.run('S.fromChapter'),9);
captain.click('clue:92');flush();
peers.get('skrova-ekko-v1-'+startCode.toLowerCase()).destroy();
const recovered=tab('',captain);flush();tick(2400);
assert.equal(recovered.run('n()'),9);assert.equal(recovered.run('S.found.includes(92)'),true);
recovered.click('lagOpen');assert.equal(recovered.el('teamCount').textContent,'2 av 8');
extra.click('clue:91');flush();assert.equal(recovered.run('S.found.includes(91)'),true);
console.log('OK · selected start chapter, host reload and guest reconnect');

stalled=true;
const local=tab(),localCode=local.host(),tabs=Array.from({length:8},()=>tab(localCode));
tabs.forEach((t,i)=>t.join('Fane '+i));tick(5000);
assert.equal(local.el('teamCount').textContent,'8 av 8');
assert.match(tabs[7].el('teamStatus').textContent,/fullt/);
assert.match(tabs[3].el('team').innerHTML,/annen fane/);
local.click('lagStart');flush();
tabs[0].click('dismiss');tabs[0].click('clue:11');flush();
assert(local.run('S.found.includes(11)'));assert(tabs[5].run('S.found.includes(11)'));
local.click('lagExit');local.click('lagLeave');flush();
assert(tabs.slice(0,7).every(t=>t.run('page')==='cover'));
console.log('OK · alternate transport across tabs, limit, clues and exit');
