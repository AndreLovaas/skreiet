// Run with Node: node falkenborg/falkenborg-test.cjs
// No network. This exercises the actual game functions with DOM placeholders.
const fs = require('node:fs');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const path = require('node:path');
const raw = fs.readFileSync(process.argv[2]||path.join(__dirname,'index.html'),'utf8');
const code = raw.split('<script>').at(-1).split('</script>')[0];
const dummy = new Proxy(function(){},{
 get(_,p){ if(p==='value')return ''; if(p==='querySelector')return ()=>null;
   if(p==='querySelectorAll')return ()=>[]; return dummy; },apply(){return dummy}
});
const env={document:dummy,window:dummy,location:{search:''},setInterval:()=>0,setTimeout:()=>0,requestAnimationFrame:()=>0,matchMedia:()=>({matches:false}),URLSearchParams,performance,console,assert};
vm.runInNewContext(code.slice(0,code.lastIndexOf('render();'))+';('+checks.toString()+')();}',env);
function checks(){
 const answer=(part,step)=>rooms[part][5][step][2];
 const perms=x=>x.length?x.flatMap((v,i)=>perms(x.filter((_,j)=>i!==j)).map(p=>[v,...p])):[[]];
 const range=n=>Array.from({length:n},(_,i)=>i);
 const sets=(s)=>range(2**s.length).map(mask=>Array.from(s).filter((_,i)=>mask&(1<<i)));
 function one(part,step,candidates){
  assert.equal(candidates.length,1,PARTS[part]+' must have one solution');
  assert.equal(candidates[0].join('|'),answer(part,step));
 }
 // Use the displayed clues, independent of the comparison function.
 const seats=perms(folk).filter(r=>{
  const pos=who=>r.indexOf(who);
  const beside=(a,b)=>Math.floor(pos(a)/4)===Math.floor(pos(b)/4)&&Math.abs(pos(a)-pos(b))===1;
  const between=(a,b,c)=>beside(a,b)&&beside(b,c);
  return pos('Victoria')===4&&pos('Henrik')===0&&beside('Elisabeth','Henrik')&&
   pos('Arthur')===7&&pos('Ingrid')===3&&between('Elisabeth','Alexander','Ingrid')&&
   beside('Erik','Victoria')&&between('Erik','Olav','Arthur');
 });
 one(1,0,seats);
 const switches=sets('ABCDEF').map(row=>Array.from('ABCDEF',v=>row.includes(v))).filter(([a,b,c,d,e,f])=>
  a!==d&&b===e&&c!==f&&a===c&&b!==c&&e).map(row=>row.map(x=>x?'Opp':'Ned'));
 one(4,0,switches);
 one(4,1,sets('12345678').filter(row=>row.length===4&&row.every(x=>['Måne','Fugl','Krone','Stjerne'].includes(['Sol','Måne','Fugl','Fisk','Krone','Tre','Anker','Stjerne'][x-1]))));
 one(5,0,traces.filter(([_,count,notch])=>count===4&&notch===-1).map(([n])=>[n]));
 one(5,1,perms(['Erik','Olav','Arthur']).filter(row=>row.indexOf('Olav')<row.indexOf('Erik')&&row.indexOf('Erik')<row.indexOf('Arthur')));
 const strips=['○✿','✚$','➜☀','^○','☀✚','✿➜'];
 one(6,0,perms([1,2,3,4,5,6]).filter(seq=>seq.every((v,i)=>strips[v-1][0]===(i?strips[seq[i-1]-1][1]:'^'))));
 const tapes=[...fkDoc(ITEMS[6][3]).matchAll(/data-seq="([^"]+)"/g)].map(m=>m[1]);
 one(6,1,tapes.flatMap((t,i)=>rooms[6][4].Vitne.includes([...t].join(' '))?[[String.fromCharCode(65+i)]]:[]));
 one(7,0,perms(['Hjort','Nøkkel','Rose','Falk']).filter(([n,e,s,w])=>n==='Falk'&&s==='Rose'&&e==='Hjort'));
 const amounts=[];
 for(let a=0;a<=61;a++)for(let b=0;b<=61;b++)for(let c=0;c<=61;c++)
  if(a+b===43&&b+c===50&&a+c===61)amounts.push([a,b,c]);
 one(7,1,amounts);
 one(7,2,range(3125).map(i=>i.toString(5).padStart(5,'0').split('').map(n=>+n+1)).filter(row=>row.every((x,j)=>x+[2,5,1,3,4][j]===6)));
 const safe=sets('ABCDEF').filter(row=>{
  const linked=new Set(['room']);
  const edges=['room:1','1:fire','1:2','2:out','2:fire','room:fire'];
  for(let i=0;i<5;i++)for(const id of row){const [a,b]=edges['ABCDEF'.indexOf(id)].split(':');
    if(linked.has(a)||linked.has(b)){linked.add(a);linked.add(b)}}
  return linked.has('out')&&!linked.has('fire');
 });
 one(8,1,safe);
 one(8,2,perms([...'ABCD']).filter(r=>['DA','AC','CB'].every(([x,y])=>r.indexOf(x)<r.indexOf(y))));
 for(const mask of sets('012')){
  const group=tailoring.flatMap((row,i)=>mask.every(j=>row[j]===1)?[folk[i]]:[]);
  assert.equal(group.length,8/(2**mask.length));
  if(mask.length===3)assert.equal(group[0],answer(9,1).split('|')[0]);
 }
 const times={'Knust ur':2207,Tidsur:2145,'Nytt glass':2152,Pianola:2200,'Strømbrudd':2203};
 one(9,0,perms(Object.keys(times)).filter(r=>r.every((k,i)=>!i||times[k]>times[r[i-1]])));
 // Values decoded from the prop layouts and quoted statements, not taken from the game's answer keys.
 const engravings={Vase:'Måne',Lysestake:'Stjerne',Bjelle:'Fugl',Klokke:'Krone'};
 one(0,0,[['Vase','Lysestake','Bjelle','Klokke'].map(v=>engravings[v])]);
 one(0,1,[['Sølvfalk']]);
 const glasses=[4,7,2,9,5,1,8,3,6,1];
 const extra=glasses.filter((v,i)=>glasses.indexOf(v)<i);
 one(1,1,extra.map(x=>[['Wilhelm',...seats[0]][x-1]]));
 const minute=42/6,hour=Math.floor(303.5/30)+12;
 one(2,0,[[hour+'.'+String(minute).padStart(2,'0')]]);
 const impossible=['Arthur','Henrik'],inPhotos=['Alexander','Ingrid','Olav'];
 one(2,1,[impossible]);
 one(2,2,[folk.filter(n=>!impossible.includes(n)&&!inPhotos.includes(n)).sort()]);
 const mirror={Vest:'Øst',Øst:'Vest'};
 one(3,0,[['Vest','Nord',mirror.Vest,'Sør',mirror.Øst,'Nord']]);
 L.year=1926;
 const before=fkDoc(ITEMS[3][0]);L.year=1938;
 const after=fkDoc(ITEMS[3][0]);
 one(3,1,['A1','B1','C1','A2','B2','C2'].filter(id=>before.includes(id+'<br>◰ Dør')&&after.includes(id+'<br>▰ Mur')).map(id=>[id]));
 one(3,2,rooms[3][5][2][1].split('|').filter(n=>n[0]==='S').map(n=>[n]));
 const wind=22*60+3-18;
 one(4,2,[[Math.floor(wind/60)+'.'+(wind%60)]]);
 one(5,2,[['21.30–21.55']]);
 const compare=r=>r.split(' · ').slice(1).join(' · ').split('\n')[0].split(' · ');
 const original=compare(rooms[8][4].Original),copy=compare(rooms[8][4].Avskrift);
 one(8,0,[['År','Tid','Sted','Person'].filter((v,i)=>original[i]!==copy[i])]);
 one(9,1,tailoring.flatMap((row,i)=>row.every(mark=>mark===1)?[[folk[i],'Brevåpner','Skjule underslag og drap']]:[]));
 assert.equal(traces.find(t=>t[0]==='Arthur')[2],-1);
 one(9,2,[['Et hakk']]);
 one(9,3,[['Fotografiet']]);one(9,4,[['Kvitteringen']]);
 one(9,5,perms(['Sperr gangen','Åpne hoveddøren']).filter(r=>r[0]==='Sperr gangen'));

 console.log('Independent clue checks passed.');
 function start(n,from=0){
  S=fresh();S.players=range(n).map(i=>({name:'Test '+i,pid:'id'+i,on:true}));L.me=0;L.role=n===1?'solo':'host';
  apply({t:'start',from},0);
 }
 const choice=v=>{const a={t:'eg',v,k:stepKey()};return {...a,guard:actionGuard(a)}};
 const submit=()=>({t:'try',key:stepKey(),guard:actionVersion(),confirm:!!S.confirm});
 start(3);S.part=4;
 const a=choice('next:0'),b=choice('next:1');
 apply(a,0);apply(a,1);apply(b,2);assert.equal(chosen().join('|'),'Opp|Opp');
 S.sub=1;S.pick=[];const twice=choice('2');apply(twice,0);apply(twice,1);assert.equal(chosen().join(''),'2');
 start(2);S.part=8;S.sub=1;apply(choice('B'),0);
 const first=submit();apply(first,0);apply(first,1);assert(S.confirm&&!S.smoke);
 const stale=submit();apply(choice('cancel'),1);apply(submit(),1);apply(stale,0);
 assert(S.confirm&&!S.smoke);apply(submit(),0);assert.equal(S.smoke,1);
 apply(choice('clear'),0);apply(choice('B'),1);apply(submit(),0);assert(!S.confirm&&S.bad);
 S.tEnd=S.t0+15000000;S.pen=120;assert.equal(scoreTime(),15120);
 console.log('Concurrent input, cancelled confirmations and overtime passed.');
 assert.equal((fromHtml().match(/<option /g)||[]).length,10);
 for(const [n,end,from=0] of [...range(8).map(i=>[i+1,'win']),[1,'smoke'],[4,'cost'],[8,'escape'],...range(LAST).map(i=>[1,'win',i+1])]){
  start(n,from);let steps=0;
  assert.equal(S.part,from);
  assert.equal(S.from,from);
  assert(storyHtml(from).includes(PARTS[from]));
  const archive=caseFile();
  for(const doc of ITEMS.slice(0,from).flat())assert(archive.includes('/'+doc.id+'"'));
  while(S.phase==='play'&&steps++<32){
   let key=stepKey(),actor=steps%n;
   const act=v=>apply(choice(v),actor);
   const scene=sceneHtml('p'+S.part,S.part,false);
   assert(scene.includes('data-id="@lock"'));
   for(const it of ITEMS[S.part]){
    assert(scene.includes('data-id="'+it.id+'"'));
    if(!discovered(it.id))assert(!caseFile().includes('/'+it.id+'"'));
    apply({t:'examine',id:it.id},actor);
    assert(caseFile().includes('/'+it.id+'"'));
    L.evidence=S.part+'/'+it.id;assert(caseFile().includes('fileback'));L.evidence=null;
    assert(sheetBody(it.id).length>0);
   }
   L.sheet='@lock';L.intro=S.part;renderInner();
   for(let h=S.clues?.[key]||0;h<3;h++){
    assert(detectiveHint().includes('data-count="'+h+'"'));
    const hint={t:'hint',key,count:h};apply(hint,actor);apply(hint,0);
    assert.equal(S.clues[key],h+1);
   }
   if(key==='0-1')act('chair');
   if(key==='8-2'&&end!=='cost')act('save');
   const expected=question()[2].split('|');
   if(end==='smoke'&&key==='8-1'){act('clear');act(S.smoke?'F':'B')}
   else if(end==='escape'&&key==='9-1'){act('Henrik');act('Gift');act('Arv')}
   else if(key==='1-0')expected.forEach((v,i)=>{assert(falkLock().includes('data-v="seat:'+i+'"'));act('place:'+i+':'+folk.indexOf(v))});
   else if(slots[key])expected.forEach((v,i)=>{
    for(let j=0;j<12&&chosen()[i]!==v;j++){assert(falkLock().includes('data-v="next:'+i+'"'));act('next:'+i)}
   });
   else expected.forEach(v=>{assert(falkLock().includes('data-v="'+v+'"'),key+' '+v);act(v)});
   assert(enough(),key);const request=submit();apply(request,actor);apply(request,actor);
   if(S.confirm){assert(falkLock().includes('data-confirm="1"'));apply(submit(),0)}
  }
  assert.equal(S.ending,end);
  if(end==='win'){assert.equal(steps,rooms.slice(from).reduce((sum,r)=>sum+r[5].length,0));assert.equal(S.pen,steps*360)}
  console.log(n,'players',steps,'steps',S.ending);
 }
}


// Run independent game instances with the transport replaced by a message queue.
// This checks the lobby and state protocol, not browser layout or real WebRTC.
const meetings=new Map(), pending=[];
function flush(){
 let budget=10000;
 while(pending.length){if(!--budget)throw Error('Unexpected message cycle');pending.shift()()}
}
class Endpoint extends require('node:events').EventEmitter{
 on(event,fn){return super.on(event,fn)}
 send(packet){const copy=structuredClone(packet);pending.push(()=>this.other.emit('data',copy))}
 close(){this.open=false;this.other.open=false;this.emit('close');this.other.emit('close')}
}
class Peer extends Endpoint{
 constructor(id){
  super();
  if(typeof id==='string')meetings.set(id,this);
  pending.push(()=>this.emit('open'))
 }
 connect(room){
  const x=new Endpoint(),y=new Endpoint();
  x.other=y;y.other=x;
  pending.push(()=>{
   meetings.get(room).emit('connection',y);
   x.open=y.open=true;
   x.emit('open');y.emit('open')
  });
  return x
 }
}
const pages=Array.from({length:9},(_,i)=>{
 const page={...env,Peer,history:{replaceState(){}},clearTimeout(){},URLSearchParams};
 vm.runInNewContext(code.slice(0,code.lastIndexOf('render();'))+
 'L.name="Tester '+i+'";L.pid="dev'+i+'";globalThis.sim={host,join,dispatch,get state(){return S},get local(){return L},tap(v){dispatch({t:"eg",k:stepKey(),v})},submit(){dispatch({t:"try",key:stepKey(),guard:actionVersion(),confirm:!!S.confirm})}};}',page);
 return page.sim
});
const master=pages[0];
master.host('TEST');flush();
for(const page of pages.slice(1))page.join('TEST');
flush();
assert.equal(master.state.players.length,8);
assert.match(pages[8].local.err,/fullt/);
master.dispatch({t:'start',from:4});flush();
for(const page of pages.slice(0,8))assert.equal(page.state.part,4);
pages[1].tap('next:0');pages[2].tap('next:0');pages[3].tap('next:1');
flush();
assert.equal(master.state.pick.join(','),'Opp,Opp');
for(const i of [0,2,3,4,5])pages[i+1].tap('next:'+i);
flush();
pages[3].tap('next:2');flush();
for(const page of pages.slice(0,8))assert.equal(page.state.pick.join(','),'Ned,Opp,Ned,Opp,Opp,Opp');
pages[1].submit();pages[7].submit();flush();
for(const page of pages.slice(0,8))assert.equal(page.state.sub,1);
for(const [i,n] of [2,3,5,8].entries())pages[i+1].tap(String(n));
flush();
pages[4].submit();flush();
for(const page of pages.slice(0,8))assert.equal(page.state.sub,2);
pages[7].tap('21.45');flush();pages[6].submit();flush();
for(const page of pages.slice(0,8))assert.equal(page.state.part,5);
console.log('8 isolated game instances passed, ninth player refused, concurrent controls synchronized.');
