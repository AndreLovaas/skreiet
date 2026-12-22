'use strict';
// Run with node havorn/tests/spill.cjs. No server, packages or secrets.
// A separate JS context for each tab and a queued, serialized PeerJS test double.
const vm=require('node:vm'),assert=require('node:assert/strict'),{EventEmitter}=require('node:events');
const html=require('node:fs').readFileSync(__dirname+'/../index.html','utf8');
const fs=require('node:fs');
process.chdir(__dirname+'/..');
const scripts=[...html.matchAll(/<script src="([^"?]+)[^"]*"/g)].filter(([,s])=>!s.startsWith('../')).map(([,s])=>[null,s,fs.readFileSync(s,'utf8')]);
assert.equal(scripts.length,7);
for(const [,path] of html.matchAll(/(?:href|src|poster)="([^"?]+)/g))assert(fs.existsSync(path),path);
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
function tab(code='',old,options={}){
 const elements=new Map(),localStorage=old?.localStorage||storage(),sessionStorage=old?.sessionStorage||storage();

 class Element extends EventEmitter{
  dataset={};style={};classList={add(){},remove(){},toggle(){},contains(){return false}};value='';textContent='';open=false;children=[];html='';
  addEventListener(...args){this.on(...args)}
  closest(sel){if(sel==='.station')return this}
  showModal(){this.open=true}close(){this.open=false}
  pause(){this.paused=true}play(){this.paused=false;return Promise.resolve()}querySelector(k){return k===".scene"?this:null}getAttribute(k){return this[k]}focus(){}select(){}scrollIntoView(){}setAttribute(){}querySelectorAll(){return []}
  appendChild(el){elements.set(el.id,el);this.children.push(el)}
  remove(){if(elements.get(this.id)===this)elements.delete(this.id);this.children.forEach(el=>el.remove())}
  set innerHTML(s){
   this.children.forEach(el=>el.remove());this.children=[];this.html=s;
   for(const [,id] of s.matchAll(/\bid="([^"]+)"/g)){let el=new Element();el.id=id;this.appendChild(el)}
  }
  get innerHTML(){return this.html}
 }
 const el=id=>elements.get(id)||null;
 const document=Object.assign(new Element(),{body:new Element(),documentElement:{},getElementById:el,createElement:()=>new Element(),querySelector:()=>new Element()});
 document.body.innerHTML=html.split('<body>')[1].split('<script data-file=')[0];
 const location={origin:'https://andrelovaas.github.io',pathname:'/skreiet/havorn/',search:code?'?rom='+code:''};
 if(options.search)location.search=options.search;
 let clipboard='';
 class Audio extends Element{
  constructor(src){super();this.src=src;this.paused=true;this.plays=0;assert(fs.existsSync(src),src)}
  play(){this.plays++;return super.play()}
 }
 const sandbox=vm.createContext({Peer,structuredClone,Audio,BroadcastChannel,clearInterval(){},crypto,location,document,localStorage,sessionStorage,history:{replaceState(){}},URLSearchParams,
  navigator:{clipboard:{writeText(s){clipboard=s}}},Date:{now:()=>clock},performance:{getEntriesByType:()=>[{type:old?'reload':'navigate'}]},
  console,requestAnimationFrame(){},matchMedia:()=>({matches:true}),setInterval(){},setTimeout:delay,clearTimeout:id=>timers.delete(id),scrollTo(){},addEventListener(){}});
 Object.assign(sandbox,options.globals);
 sandbox.window=sandbox;
 for(const [,filename,source] of scripts)vm.runInContext(source,sandbox,{filename});
 const run=s=>vm.runInContext(s,sandbox);
 const click=(a,v='')=>run('handle('+JSON.stringify(a)+','+JSON.stringify(String(v))+')');
 const open=id=>run('openPanel('+JSON.stringify(id)+')');
 const submit=id=>el('team').emit('submit',{target:el(id),preventDefault(){}});
 function join(name,manual){
  if(manual){click('lagEntry');el('teamCode').value=manual.toLowerCase()}
  el('teamName').value=name;submit('teamJoin');flush();
 }
 function host(){
  click('lagEntry');el('teamName').value='Skipper';click('lagHost');flush();
  return el('team').innerHTML.match(/<strong>([A-Z2-9]{6})<\/strong>/)[1];
 }
 return {run,click,open,submit,el,host,join,localStorage,sessionStorage,clipboard:()=>clipboard};
}
const answers=[
 ['R27','R14'],['R','D'],{path:['B','D','F','T']},{west:'72',east:'41'},
 {pick:'Lever',stars:'Milt',sum27:'4',sum14:'5'},{pick:'Fjordslør',photo27:'28',photo14:'111'},{digits:[2,3,4,1]},{pick:'060°',post:'C'},
 {pick:'Havbris',lag:'4'},{pick:'T7',wall:'Søndre',slot:'4'},['C','A','B'],
 {pick:'Stans fôring med T7',call:'3 · 4 · 6'},['K','L','N'],
 {pick:'Fjordslør',cause:'T7 ble bare brukt lokalt',act:'Stans T7 på alle båtene'}
];
function solve(u,i){
 const a=answers[i];
 u.open('lock');
 if(Array.isArray(a))for(const v of a)u.click('pick',v);
 else if(a.path)for(const v of a.path)u.click('path',v);
 else if(a.digits)a.digits.forEach((v,j)=>{for(let k=0;k<v;k++)u.click('up',j)});
 else for(const k of Object.keys(a))u.click(k,a[k]);
 assert(u.run('correct(game,draft)'),'answer '+i);u.click('check');flush()
}
function inspect(t,i,j){
 const u=t[j%t.length];u.open('c'+j);flush();
 const sheet=u.el('paper').innerHTML;
 assert(!sheet.includes('undefined'),sheet.slice(0,82));
 if(i===1&&j===0)for(let s=0;s<6;s++){u.click('sector',s);flush()}
 if(i===4&&j<2)for(let n=0;n<6;n++){u.click('examine',n+j*6);flush()}
 if(i===4&&j===2){
  u.click('anatomy');flush();assert(u.el('bookView'));
  u.click('plate',2);assert.match(u.el('plateRead').innerHTML,/Lever/);
  u.click('bookZoom');u.click('bookZoom');
 }
 if(i===5&&j<2){
  const frame=u.el('viewport');
  function press(dataset){frame.emit('click',{target:{closest:()=>({dataset})},detail:1});flush()}
  press({scope:'layer',layer:j+1});
  press({scope:'sector',cell:j?11:8});
  press({scope:'in'});press({scope:'pan',dir:1});press({scope:'pan',dir:2});
  const id=j?111:28;
  assert(u.el('slide').innerHTML.includes('data-point="'+id+'"'));
  assert(u.run('draft.lenses['+j+'].z>=3'));press({point:id});
  assert(u.run('game.observed.includes('+id+')'));
 }
 if((i===6||i===7)&&j===0){
  const ch=i===6?3:4,plays=u.run('media['+ch+'].plays');
  u.click('replay',ch);u.click('close');u.open('c0');u.click('replay',ch);
  assert.equal(u.run('media['+ch+'].plays'),plays+2)
 }
 u.click('close')
}
function round(team){
 const h=team[0],last=team.at(-1);
 for(let i=0;i<14;i++){
  assert.equal(h.run('step().clues.length'),4);
  assert(!h.el('points').innerHTML.includes('undefined'));assert(!h.el('clues').innerHTML.includes('undefined'));
  h.open('lock');h.click('check');assert(!h.run('game.solved'));h.click('close');
  for(let j=0;j<4;j++)inspect(team,i,j);
  for(const u of team)assert.equal(u.run('game.seen.length'),4);
  last.open('hint');last.click('more');flush();assert.equal(h.run('game.hints'),1);last.click('close');
  h.open('book');assert.equal((h.el('paper').innerHTML.match(/class="entry"><h3/g)||[]).length,4);
  h.open('lock');h.click('compare');h.click('close');
  solve(last,i);
  for(const u of team)assert(u.run('game.solved'),'sync '+i);
  if(i===13)break;
  if(team.length>1){last.click('next');flush();assert(last.run('game.solved'))}
  h.click('next');flush()
 }
 assert.equal(h.run('active'),9);assert.match(h.el('paper').innerHTML,/Saken er løst/)
}
const Q=tab();
Q.open('kit');assert.match(Q.el('paper').innerHTML,/anatomi.webp/);
Q.click('prop',3);assert(Q.el('bookView'));Q.click('close');
for(const n of [4,5]){
 const linked=tab('',null,{search:'?del='+n+'&lyd=1'});
 assert(linked.run('active==='+String(n-1)+'&&sub===0&&saved.sound'));
}
Q.click('enter',4);
const all=Q.run('specimens.map(slides=>slides.flat())');
assert.deepEqual([...new Set(all[0].filter(v=>v<8&&all[1].includes(v)))],[6]);
assert.equal(Q.run('new Set(specimens.flat(2)).size'),16);
assert.equal(Q.run('profiles.length'),8);
assert(!Q.run("correct(game,{pick:['Fjordslør'],photo27:['28'],photo14:['111']})"));
Q.open('c2');Q.run("move('observe',28);move('observe',111);move('observe',0)");
assert(!Q.run("correct(game,{pick:['Fjordslør'],photo27:['0'],photo14:['111']})"));
assert(!Q.run("correct(game,{pick:['Fjordslør'],photo27:['28'],photo14:['28']})"));
Q.click('home');Q.click('resume');assert(Q.run('game.observed.length===3'));
assert(Q.run("correct(game,{pick:['Fjordslør'],photo27:['28'],photo14:['111']})"));
Q.click('enter',3);
const qualifying=Q.run("plates.filter(([id,name,n],i)=>{const a=reports[0][i],b=reports[1][i];return a[0]===b[0]&&a[2]===b[2]&&Math.min(a[1],b[1])-n>=2}).map(x=>x[1]).join(',')");
assert.equal(qualifying,'Lever,Milt');
console.log('Lab passed book, unique profile intersection, all three layers, wrong selection, evidence validation and persistence');
const S=tab();
assert(S.el('startvalg').innerHTML.includes('Flerspiller'));S.open('kit');
for(let n=0;n<12;n++){S.click('prop',n);S.open('kit')}
S.click('close');S.open('chooser');assert.equal((S.el('paper').innerHTML.match(/data-act="enter"/g)||[]).length,10);
S.click('enter',8);S.click('home');S.click('intro');S.click('begin');
S.open('c0');S.open('lock');S.click('pick','R14');S.click('close');S.click('home');S.click('resume');assert.equal(S.run('draft.pick[0]'),'R14');
S.open('reset');S.click('reset');round([S]);S.click('home');
assert.equal(S.run('saved.chapters.filter(x=>x.done).length'),10);
console.log('Solo passed 14 locks, 56 clues, signals, props, all ten chapters, home, resume and reset');
const H=tab();H.click('enter',6);H.click('home');
const code=H.host();H.click('lagCopy');assert.equal(H.clipboard(),'https://andrelovaas.github.io/skreiet/havorn/?rom='+code);
const guests=Array.from({length:8},(_,i)=>tab(i?code:''));
guests.forEach((u,i)=>u.join('Gjest '+i,i?null:code));
assert.equal(H.el('teamCount').textContent,'8 av 8');assert.match(guests[7].el('teamStatus').textContent,/fullt/);
const players=[H,...guests.slice(0,7)];
guests[0].el('teamText').value='<b>test</b>';guests[0].submit('teamSend');flush();
assert.match(H.el('teamLog').innerHTML,/&lt;b&gt;/);
H.click('lagStart');flush();guests[0].click('home');guests[0].click('resume');
assert(!H.run('game.solved'));guests[1].run("Lag.act('answer',{pick:[]})");flush();assert(!H.run('game.solved'));
round(players);
H.click('lagOpen');H.click('lagExit');H.click('lagLeave');flush();
players.forEach(t=>assert(t.run('covering&&!Lag.active()')));
H.click('resume');assert.equal(H.run('active'),6);
console.log('Team of eight passed 14 locks, QR invite URL, shared hints, chat, guest solutions, ninth player rejection and solo isolation');
const A=tab(),cid=A.host(),B=tab(cid);B.join('Bob');
A.el('teamChapter').emit('change',{target:{value:'5'}});flush();A.click('lagStart');flush();assert.equal(B.run('active'),4);
B.open('c0');flush();const C=tab(cid);C.join('Sen');assert(C.run('game.seen.includes(0)'));
C.click('lagOpen');C.click('lagLeave');flush();
const late=tab(cid,B);flush();assert.equal(late.run('active'),4);assert(!B.run('Lag.active()'));
peers.get('havorn-felt-v2-'+cid.toLowerCase()).destroy();const restored=tab('',A);flush();tick(2500);
assert.equal(restored.run('active'),4);assert(restored.run('game.seen.includes(0)'));assert(late.run('Lag.active()'));
stalled=true;
const D=tab(),dc=D.host(),E=tab(dc);E.join('Lokal');tick(5000);
assert.match(E.el('team').innerHTML,/annen fane/);
D.click('lagStart');flush();E.open('c2');flush();assert(D.run('game.seen.includes(2)'));
console.log('Custom chapter, late arrival, reconnection, host reload and local fallback passed');

// Simulate a browser that requires a tap and suspends playback on interruptions.
async function testSound(){
 let gesture=false;
 class Mixer{
  state='suspended';currentTime=0;
  resume(){if(gesture)this.state='running';return Promise.resolve()}
  createGain(){return {gain:{cancelScheduledValues(){},setTargetAtTime(v){this.value=v}},connect(){}}}
  createAnalyser(){return {connect(){},getFloatTimeDomainData(values){values.fill(.04)}}}
  createBufferSource(){return {connect(){},start(){this.started=true},stop(){this.started=false},disconnect(){}}}
  decodeAudioData(bytes){assert(bytes.length>10000);return Promise.resolve({duration:40})}
  close(){this.state='closed';return Promise.resolve()}
 }
 const globals={AudioContext:Mixer,fetch:async url=>({ok:true,arrayBuffer:async()=>fs.readFileSync(url)})};
 const silent=tab();silent.click('enter',5);silent.click('theme');silent.click('mute');
 assert(!silent.run('saved.sound'));
 const T=tab('',silent,{globals,search:'?lyd=1'});
 assert(T.run('saved.sound&&saved.music>0&&saved.last===5'));
 await T.run('Promise.all(tracks.map(t=>t.loading))');
 assert(!T.run('isPlaying(0)'));
 gesture=true;
 T.run("unlockSound({type:'click',target:{}})");
 assert(T.run('[0,1,2,6].every(isPlaying)&&!isPlaying(5)'));
 T.click('theme');assert(T.run('!isPlaying(0)&&isPlaying(1)'));
 T.click('theme');T.click('resume');
 await T.run('Promise.all(tracks.map(t=>t.loading))');
 assert(T.run('isPlaying(0)&&isPlaying(5)&&!isPlaying(2)'));
 T.open('audio');assert(T.el('level').value>0);
 T.click('mute');assert(!T.run('tracks.some(t=>t.source)'));
 T.click('restoreAudio');assert(T.run('isPlaying(0)'));
 T.run("document.hidden=true;document.emit('visibilitychange')");
 assert(!T.run('tracks.some(t=>t.source)'));
 T.run("document.hidden=false;document.emit('visibilitychange')");
 assert(T.run('isPlaying(0)'));
 T.run("audioCtx.state='interrupted'");
 assert(!T.run('isPlaying(0)'));
 T.run("unlockSound({type:'touchend',target:{}})");
 assert(T.run('isPlaying(0)'));
 T.open('c0');T.click('replay',4);
 const before=T.run('tracks[4].source');assert(before.started);
 T.click('replay',4);assert(!before.started&&T.run('isPlaying(4)'));
 T.click('close');assert(!T.run('isPlaying(4)'));
 const delayed=tab('',null,{globals});
 delayed.click('mute');await delayed.run('Promise.all(tracks.map(t=>t.loading))');
 assert(!delayed.run('tracks.some(t=>t.source)'));
 console.log('Sound passed tap to start, saved silence, chapter mix, level meter, hide/show, interruption, replay, mute while loading');
}
testSound().catch(e=>{console.error(e);process.exitCode=1});
