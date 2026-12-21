const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync('index.html','utf8').match(/<script>\s*\{([\s\S]+?)<\/script>/)[1];
const noop=()=>{},node={querySelector:()=>null,querySelectorAll:()=>[],addEventListener:noop,classList:{remove:noop},style:{setProperty:noop}};
class Events{
 on(k,f){this[k]=f}
 emit(k,x){this[k]?.(k==='data'?structuredClone(x):x)}
}
function load(memory=new Map(),query='',native=false){
 let peer;
 const ui={},el={ui,game:node,sbx:{firstElementChild:{querySelector:()=>null}}};
 const ctx={document:{...node,documentElement:node,getElementById:id=>el[id]||null},
 window:{Capacitor:{isNativePlatform:()=>native},addEventListener:noop},URLSearchParams,performance,location:{search:query,origin:'https://example.org',pathname:'/test/'},history:{replaceState:noop},
 localStorage:{getItem:k=>memory.get(k)??null,setItem:(k,v)=>memory.set(k,v),removeItem:k=>memory.delete(k)},
 setTimeout:noop,clearTimeout:noop,setInterval:noop,clearInterval:noop,requestAnimationFrame:noop,
 Peer:class extends Events{constructor(){super();peer=this}connect(){return this.channel}destroy(){}}};
 // Exercise the actual rules and sheet generators without running canvas animations.
 vm.runInNewContext(fs.readFileSync('skrei-en.js','utf8'),ctx);
 vm.runInNewContext('{'+source.replace('function mountScene(key,part,dark,hs){','function mountScene(key,part,dark,hs){return {html:"",hs};')
  .replace(/\}\s*$/, 'globalThis.api={get state(){return S},L,apply,dispatch,solo,leave,host,join,fromHtml,joinUrl,sheetBody,ITEMS,lobbyHtml,STORY,OUTRO,FLUKT,HINTS,PARTS,LOCKS,LOCKN,solved,canStart,resumeSolo,savedSolo,switchLanguage,tr,decodedWords,afterCase,storyHtml,nextBoatMove,lightOn,tideHeight,savedRoom,hostPid,KS,BAL,boatKey,LIGHTS,LOG,HAV,ANS};}'),ctx,{filename:'index.html'});
 return {api:ctx.api,ui,el,getPeer:()=>peer,win:ctx.window};
}
const first=[8,4,3,1],route=[[0,4,4,1],[1,1,2],[2,2,0],[3,5,4],[5,3,4],[6,1,1],[7,0,4],[10,4,0],[0,4,2,1],[0,4,2,0],[0,5,2,1],[10,4,4],[0,4,3,0],[0,3,3,0],[2,3,0],[8,5,2],[6,3,1],[1,1,0],[9,3,2],[4,2,1],[0,0,3,0],[0,0,2,1],[0,0,0,1],[1,1,2],[0,0,0,0],[0,1,0,0],[4,2,2],[0,2,0,1]];
const verdict=[[2,5,3,0,4],[1,2,3],[1,0,2],[3,1,2,2,0]];
function hearingStep(g,step,guest=g){
 const pick=(v,j)=>(j%2?guest:g).dispatch({t:'pin10',step,v,j});
 assert.match(g.sheetBody('@lock'),new RegExp('data-stage="'+step+'"'));
 assert.equal(g.state.phase,'play');
 const pen=g.state.pen;
 const help={t:'help10',v:0,step};
 guest.dispatch(help);g.dispatch(help);assert.equal(g.state.pen,pen+120);
 assert.equal(g.state.hearing.help[step],1);assert.match(guest.sheetBody('@hint'),/Hint 1/);
 const submit={t:'test10',step};
 g.dispatch(submit);assert.equal(g.state.pen,pen+120);
 const wrong=verdict[step].slice();wrong[0]=step===0?1:0;
 wrong.forEach(pick);guest.dispatch(submit);assert.equal(g.state.pen,pen+180);
 assert.match(g.sheetBody('@lock'),/role="alert"/);
 g.dispatch(submit);assert.equal(g.state.pen,pen+180);
 if(!step){g.dispatch({t:'clear10',step});verdict[step].forEach(pick)}
 else pick(verdict[step][0],0);
 guest.dispatch(submit);g.dispatch(submit);
 if(step<3){assert.equal(g.state.hearing.step,step+1);assert.equal(guest.state.hearing.picks.length,0)}
 else assert.equal(guest.state.phase,'won');
}

function mark(g,op,...ids){
 g.dispatch({t:'mill',op,ids,rev:g.state.mill?.rev||0});
}
function play(language){
 const memory=new Map([['skreiet-max','10']]);
 for(const query of ['','?play=1','?app=1','?play=0&from=10']){
  const {api:g,ui}=load(memory,query);
  assert.match(ui.innerHTML,/<h1 class="gameTitle">Mysteriet i Henningsvær<\/h1>/);assert.doesNotMatch(ui.innerHTML,/<option/);
  g.apply({t:'start',from:9},0);assert.equal(g.state.phase,'lobby');
 }
 let g=load(memory).api;
 g.switchLanguage(language);
 if(language==='en'){
  for(const v of [g.STORY,g.OUTRO,g.HINTS,g.FLUKT].flat(4)){
   if(!['Akershus','Vestfjorden','Bodø','CORONA'].includes(v))assert.notEqual(g.tr(v),v,v);
  }
  assert.match(g.decodedWords('FLYTTKASSEN'),/Move the crate/);
  assert.doesNotMatch(g.decodedWords('FLYTT'),/crate/);
 }
 g.solo();g.dispatch({t:'try'});assert.equal(g.solved.size,0);assert.equal(g.state.wrong,1);
 g.dispatch({t:'notes',v:'Min ledetråd'});g.leave();
 g=load(memory).api;g.resumeSolo();assert.equal(g.state.notes,'Min ledetråd');
 assert.equal(g.tr('Havna'),language==='en'?'The harbour':'Havna');
 const act=(t,v,more)=>g.dispatch({t,v,...more});
 let sheets=0;
 for(let p=0;p<10;p++){
  assert.equal(g.state.part,p);assert.equal(g.solved.size,p);assert.equal(g.canStart(p+1),false);
  for(const id of [...g.ITEMS[p].map(x=>x.id),'@lock','@case','@hint','@pad']){
   const body=g.sheetBody(id);assert.ok(body?.length>10,id);sheets++;
  }
  g.L.ctab=2;
  const map=g.sheetBody('@case');
  assert.equal(map.includes('Grong'),p>=8);assert.equal(map.includes('Trondheim'),p>=9);
  assert.equal(map.includes('Bodø'),p>=7);g.L.ctab=0;
  if(p===2){act('vd',2,{j:0});act('vd',0,{j:0});assert.equal(g.state.l3[0],2)}
  if(p===3)assert.match(g.sheetBody('liket'),/linearGradient/);
  if(p===6)assert.match(g.sheetBody('kalle6'),/pp-lapp.*pp-ark/s);
  if(p===8)assert.equal(g.sheetBody('bagasje').match(/class="luggage"/g).length,4);
  if(p===9){assert.match(g.sheetBody('flylogg'),/class="flight"/);assert.match(g.sheetBody('stovler'),/printSample/)}
  if(p===3){g.L.ctab=1;assert.doesNotMatch(g.sheetBody('@case'),/16.52/);g.L.ctab=0}
  if(p===6){assert.doesNotMatch(g.sheetBody('radio6'),/data-a="(mp|spd)"/);assert.match(g.sheetBody('kalle6'),/LK4M/)}
  switch(p){
   case 0:first.forEach(v=>act('l1',v));break;
   case 1:{
    const stops=[...g.sheetBody('@lock').matchAll(/data-a="millStop" data-id="([^"]+)"/g)];
    assert.equal(stops.length,14);assert.equal(new Set(stops.map(m=>m[1])).size,14);
    assert.equal(g.sheetBody('bruk').match(/<td translate="no">/g).length,14);
    assert.match(g.sheetBody('plan'),language==='en'?/SOUTHBOUND/:/MOT SØR/);
    const pen=g.state.pen;
    act('try');assert.equal(g.state.part,1);assert.equal(g.state.pen,pen);
    mark(g,'add','sjo','naust');mark(g,'add','berg');mark(g,'add','ror');
    mark(g,'check');assert.equal(g.state.mill.snow,true);assert.equal(g.solved.has(1),false);
    g.leave();g=load(memory).api;g.resumeSolo();
    assert.equal(g.state.part,1);assert.equal(g.state.mill.snow,true);
    assert.match(g.sheetBody('@lock'),language==='en'?/Three sledge trails/:/Tre sledespor/);
    mark(g,'add','is');mark(g,'check');assert.equal(g.state.pen,pen);
    break;
   }
   case 2:[4,5,6,2].forEach((v,j)=>act('vd',v,{j}));break;
   case 3:[1,6,5,2].forEach((v,j)=>{for(let i=0;i<v;i++)act('tu',null,{j,d:1})});break;
   case 4:
    for(const [k,x,y,v] of route)act(k===0&&g.state.bk[0][2]!==v?'bt':'bk',v,{k,x,y});
    assert.equal(g.state.bkm,28);break;
   case 5:act('lei',1);act('lfy','Flatøy');break;
   case 6:act('kurs',60);act('dist',21);act('sender',1);act('try');assert.equal(g.state.part,6);act('sender',0);break;
   case 7:[...'452163136254513426624315245631361542'].forEach((n,i)=>act('su',+n,{i}));break;
   case 8:act('ku',7);[6,8,2,4].forEach(n=>act('kc',n));break;
   case 9:{
    g.L.ctab=3;assert.equal(g.sheetBody('@case').match(/class="fNote"/g).length,9);g.L.ctab=0;
    [4,2,1,2].forEach((v,j)=>act('ac',v,{j}));act('try');assert.equal(g.state.phase,'play');
    for(let step=0;step<4;step++){
     hearingStep(g,step);
     if(step===1){g.leave();g=load(memory).api;g.resumeSolo();assert.equal(g.state.hearing.step,2)}
    }
    assert.equal(g.state.hints[9],4);
    assert.match(g.afterCase(),language==='en'?/last print/:/siste avtrykket/);
    g.L.epilogue=1;assert.match(g.afterCase(),/H. JOHANSEN/);
    g.L.epilogue=2;assert.match(g.afterCase(),/8431/);
    break;
   }
  }
  if(p!==1)act('try');
  assert.equal(g.solved.has(p),true,'Del '+(p+1));
  if(p<9){
   g.leave();g=load(memory).api;assert.equal(g.fromHtml().match(/<option/g).length,p+2);
   if(p===1){g.L.selected=0;g.solo();assert.equal(g.state.part,0);g.leave();assert.equal(g.savedSolo().game.part,2)}
   g.resumeSolo();
  }
 }
 assert.equal(g.state.phase,'won');assert.equal(g.savedSolo(),null);
 assert.equal(load(memory).api.solved.size,10);act('again');assert.equal(g.state.part,0);
 console.log('PASS · '+language+' · 10 deler, '+sheets+' oppgavevisninger, alenelagring og delvalg');
 g.leave();g.L.selected=4;g.solo();
 for(const [k,x,y,v] of route.slice(0,23))act(k===0&&g.state.bk[0][2]!==v?'bt':'bk',v,{k,x,y});
 act('try');assert.equal(g.state.bk[0][2],1);assert.equal(g.state.part,4);
 return memory;
}
const memory=play('nb');play('en');
function pair(hostMemory,query=''){
 const a=load(hostMemory,query,true),b=load(new Map(),query),h=a.api,c=b.api;
 c.switchLanguage('en');h.host('ABCD',false);c.join('ABCD');
 const x=new Events(),y=new Events();
 x.send=d=>y.emit('data',d);y.send=d=>x.emit('data',d);
 a.getPeer().emit('connection',x);b.getPeer().channel=y;b.getPeer().emit('open');
 y.emit('open');x.open=y.open=true;a.getPeer().emit('open');
 assert.equal(h.state.players.length,2);assert.equal(c.state.players.length,2);
 assert.equal(h.tr('Havna'),'Havna');assert.equal(c.tr('Havna'),'The harbour');
 assert.equal(h.joinUrl(),'https://andrelovaas.github.io/skreiet/index.html'+(query?query+'&':'?')+'rom=ABCD');
 c.dispatch({t:'start',from:0});assert.equal(h.state.phase,'lobby');
 return {h,c,a,b,x,y};
}
{
 const {h,c}=pair(new Map());h.dispatch({t:'start',from:9});assert.equal(h.state.phase,'lobby');
 h.dispatch({t:'start',from:0});first.forEach(v=>c.dispatch({t:'l1',v}));c.dispatch({t:'try'});
 for(const x of [h,c]){assert.equal(x.state.part,1);assert.equal(x.solved.size,1);assert.equal(x.canStart(2),false)}
 c.dispatch({t:'again'});assert.equal(h.state.part,1);
 const pen=h.state.pen;
 mark(c,'add','sjo');
 h.dispatch({t:'mill',op:'clear',rev:0});
 mark(h,'add','sjo');mark(c,'add','missing');mark(c,'check');
 assert.equal(h.state.mill.rev,1);assert.equal(c.state.mill.route.join(),'sjo');
 mark(h,'add','naust');mark(c,'add','berg');mark(h,'add','lok');mark(c,'add','is');
 assert.equal(c.state.mill.route.join(),'sjo,naust,berg,lok');
 mark(c,'check');mark(h,'check');
 assert.equal(h.state.pen,pen+60);assert.match(c.sheetBody('@lock'),/role="alert"/);
 mark(h,'undo');mark(c,'add','ror');mark(h,'check');
 assert.equal(c.state.mill.snow,true);assert.equal(c.solved.has(1),false);
 mark(c,'add','skjul');mark(h,'check');mark(c,'check');
 assert.equal(h.state.pen,pen+120);
 mark(h,'undo');mark(c,'add','is');mark(c,'check');mark(h,'clear');
 for(const x of [h,c]){assert.equal(x.state.part,2);assert.ok(x.solved.has(1));assert.equal(x.state.pen,pen+120)}
}
for(const submitter of ['host','guest']){
 const {h,c}=pair(new Map(),'?test=1');
 h.dispatch({t:'start',from:6});
 const visible=g=>g.sheetBody('@lock').match(/data-helm="([^"]*)"/)[1];
 const send=(g,helm=visible(g))=>g.dispatch({t:'try',helm});
 h.dispatch({t:'kurs',v:60});c.dispatch({t:'dist',v:21});
 send(h);assert.equal(h.state.pen,0);
 h.dispatch({t:'sender',v:0});
 const prior=visible(c);assert.equal(prior,'0/60/21');
 assert.match(h.sheetBody('@lock'),/Melding 1 · 060° · 21 nm/);
 h.dispatch({t:'sender',v:1});send(c,prior);
 assert.equal(c.state.pen,0);assert.equal(c.state.part,6);
 assert.match(c.sheetBody('@lock'),/No time lost/);
 assert.match(h.sheetBody('@lock'),/Melding 2 · 060° · 21 nm/);
 send(c);send(h);h.dispatch({t:'dist',v:21});send(h);
 assert.equal(h.state.pen,60);assert.equal(c.state.wrong,1);
 assert.match(h.sheetBody('@lock'),/Kalle peker på kallesignalet/);
 c.dispatch({t:'sender',v:0});h.dispatch({t:'kurs',v:50});send(h);
 assert.equal(c.state.pen,120);assert.match(c.sheetBody('@lock'),/Right message/);
 h.dispatch({t:'kurs',v:60});send(submitter==='host'?h:c);
 send(h,prior);
 for(const g of [h,c]){assert.equal(g.state.part,7);assert.equal(g.state.pen,120);assert.ok(g.solved.has(6))}
}
console.log('PASS · felles peiling, endrede svar, doble trykk og del 8 for både vert og gjest');
{
 const {h,c}=pair(memory);h.dispatch({t:'start',from:9});assert.equal(c.solved.size,0);
 for(let k=0;k<4;k++)hearingStep(h,k,c);
 assert.equal(c.solved.size,1);assert.equal(c.solved.has(9),true);assert.equal(c.canStart(8),false);
 h.dispatch({t:'again'});assert.equal(c.L.intro,-1);
}
console.log('PASS · simulert vert og gjest på ulike språk, låst start, felles løsning, siste del og QR-lenke');

{
 const old=new Map([['skrei-solved-v1','[0,1,2,3,4,5,6,7,8,9]']]);
 const {api:g,ui}=load(old);assert.equal(g.solved.size,9);assert.ok(g.canStart(9));assert.equal(g.PARTS.length,10);
 g.L.selected=0;g.solo();g.L.intro=0;
 for(let n=0;n<45;n++){g.dispatch({t:'try'});assert.match(ui.innerHTML,/class="toast/);g.L.seen=g.state.feed.length}
 assert.equal(g.state.part,0);
}
{
 const g=load(memory).api;g.L.selected=4;g.solo();
 console.time('boat');let count=0;
 while(g.state.bk[0].join()!=='2,0,1'&&count<40){const moves=g.nextBoatMove(g.state.bk);let step=moves.next();while(!step.done)step=moves.next();const a=step.value;assert.ok(a);g.dispatch(a);count++}
 console.timeEnd('boat');assert.equal(count,28);
}
{
 const m=new Map(),{api:g,win}=load(m);
 g.solo();g.dispatch({t:'notes',v:'Behold meg'});g.leave();
 win.confirm=()=>false;g.solo();assert.equal(g.state.phase,'lobby');
 assert.equal(g.savedSolo().game.notes,'Behold meg');
 win.confirm=()=>true;g.solo();assert.equal(g.savedSolo().game.notes,'');
 for(const [hours,height] of [[4+21/60,2.8],[10.6,.7],[16+49/60,3],[23+2/60,.5]])assert.ok(Math.abs(g.tideHeight(hours)-height)<.001);
 assert.equal(g.lightOn(3,.25),true);
}
{
 const g=load(new Map(),'?test=1').api;g.L.selected=5;g.solo();
 // VOKT SØR, read independently from the seven groups printed by Kalle.
 const expected=[['...-','---','-.-','-'],['...','---.','.-.']];
 const words=[...g.sheetBody('lys6').matchAll(/class="signalWord"[^>]*>(.*?)<\/div>/g)];
 const printed=words.map(w=>[...w[1].matchAll(/class="signalLetter"[^>]*>(.*?)<\/span>/g)]
  .map(l=>[...l[1].matchAll(/class="m([dh])"/g)].map(m=>m[1]==='d'?'.':'-').join('')));
 assert.deepEqual(printed,expected);
 const cycle=expected.map(w=>w.map(l=>[...l].map(c=>c==='.'?'1':'111').join('0')).join('000')).join('0000000')+'0000000';
 for(let i=0;i<cycle.length*2;i++)assert.equal(g.lightOn(2,(i+.5)*.22),cycle[i%cycle.length]==='1','Lys C, tidsenhet '+i);
 console.log('PASS · lys C, alle sju bokstaver, tegnpauser og ordskille i to runder');
}
{
 const {h,c,b,y}=pair(memory);h.dispatch({t:'start',from:9});
 h.dispatch({t:'notes',v:'A'});c.dispatch({t:'notes',v:'B'});
 assert.equal(h.state.teamNotes.join(),'A,B');assert.equal(c.state.teamNotes.join(),'A,B');
 hearingStep(h,0,c);y.emit('close');assert.equal(c.L.role,'client');
 b.getPeer().emit('error',{type:'peer-unavailable'});assert.equal(c.L.role,'host');
 b.getPeer().emit('open');assert.equal(c.savedRoom().S.part,9);assert.equal(c.savedRoom().S.hearing.step,1);assert.equal(c.canStart(9),false);
}
{
 const {h,c,b,y}=pair(new Map());h.dispatch({t:'start',from:0});
 y.emit('close');b.getPeer().emit('error',{type:'peer-unavailable'});
 c.host('ABCD',true,2);b.getPeer().emit('error',{type:'unavailable-id'});
 assert.equal(c.L.role,'client');assert.equal(c.hostPid(),h.L.pid);
}
{
 const {h,x}=pair(new Map());x.emit('close');h.dispatch({t:'start',from:0});
 assert.equal(h.state.n,1);assert.equal(h.state.players.length,1);
}
{
 const g=load(memory).api;g.L.selected=1;g.solo();g.switchLanguage('en');
 g.state.pad='FLYTTXASSENOMNATTA';assert.match(g.sheetBody('@pad'),/Check letter 6/);
 g.dispatch({t:'correct',i:5,old:'X',v:'K'});assert.match(g.sheetBody('@pad'),/Move the crate at night/);
 g.leave();g.L.selected=7;g.solo();g.L.books.buraA=true;g.state.su[0]=1;
 assert.doesNotMatch(g.sheetBody('@lock'),/Incorrect sum/);g.state.su[6]=2;
 assert.match(g.sheetBody('@lock'),/Incorrect sum in cage A/);
 assert.match(g.sheetBody('@lock'),/>F \?</);g.state.su[6]=4;
 assert.doesNotMatch(g.sheetBody('@lock'),/Incorrect sum/);
}
console.log('PASS · omstart, tidevann, morseblink, vertsskifte, notater, retting og bursummer');

{
 const mem=new Map(),g=load(mem,'?test=1').api;
 g.L.selected=1;g.solo();
 const space={t:'pd',v:' '},back={t:'pd',v:'bs'};
 const spaces=(game,id)=>game.sheetBody(id).match(/class="padSpace"/g)?.length||0;
 g.dispatch(space);assert.equal(g.state.pad,'');
 for(const x of [28,26,24,23,27])g.dispatch({t:'wl',x});
 g.dispatch(space);g.dispatch(space);
 assert.equal(g.state.pad,'ÅÆYXØ ');
 assert.equal(spaces(g,'hjul'),1,'Vis mellomrom straks det trykkes');
 for(const x of [28,2,27,25,1])g.dispatch({t:'wl',x});
 assert.equal(g.state.pad,'ÅÆYXØ ÅCØZB');
 for(const id of ['hjul','kodebrev','@pad']){
  assert.equal(spaces(g,id),1);
  assert.match(g.sheetBody(id),/data-i="6" aria-label="6 · Å"/);
 }
 g.dispatch({t:'correct',i:6,old:'Å',v:'A'});
 g.leave();
 const resumed=load(mem,'?test=1').api;resumed.resumeSolo();
 assert.equal(resumed.state.pad,'ÅÆYXØ ACØZB');
 assert.equal(spaces(resumed,'hjul'),1);
 resumed.dispatch({t:'pd',v:'clr'});assert.equal(spaces(resumed,'hjul'),0);
 const {h,c}=pair(new Map(),'?test=1');h.dispatch({t:'start',from:1});
 h.dispatch({t:'wl',x:0});c.dispatch(space);
 for(const player of [h,c])assert.equal(spaces(player,'@pad'),1);
 h.dispatch(back);
 for(const player of [h,c]){
  assert.equal(player.state.pad,'A');assert.equal(spaces(player,'@pad'),0);
 }
 console.log('PASS · synlig mellomrom på kodehjulet, i kodebrevet og i notatblokka, lagring og lagspill');
}

{
 const mem=new Map();
 const normal=load(mem).api;normal.solo();normal.dispatch({t:'notes',v:'Original'});normal.leave();
 const saved=mem.get('skrei-solo-v2');
 const {api:t,el}=load(mem,'?test=1');
 assert.match(t.fromHtml(),/Velg kapittel/);assert.equal(t.fromHtml().match(/<option/g).length,10);
 assert.ok(!t.savedSolo()&&!t.canStart(-1)&&!t.canStart(10));
 for(let p=0;p<10;p++){
  el.from={value:String(p)};t.solo();assert.equal(t.state.part,p);t.leave();
 }
 assert.equal(load(mem,'?test=1').api.savedSolo().game.part,9);
 assert.equal(mem.get('skrei-solo-v2'),saved);assert.ok(!load(mem).api.canStart(9));
 const {h,c}=pair(mem,'?test=1');h.dispatch({t:'start',from:9});
 assert.equal(h.state.part,9);assert.equal(c.state.part,9);assert.ok(!load(mem).api.savedRoom());
 console.log('PASS · fritt kapittelvalg, separat lagring og testrom med QR-lenke');
}

// Reconstruct the solutions from the clues, independently of the lock checks.
{
 const g=load(new Map(),'?test=1').api;
 const log=g.LOG.filter(([,boat,v])=>boat===g.HAV&&Number.isInteger(v)).sort(([a],[b])=>a.localeCompare(b));
 assert.equal(log.map(x=>x[2]).join(''),'843');
 const weights=[];
 for(let s=1;s<=9;s++)for(let t=1;t<=9;t++)for(let l=1;l<=9;l++)for(let b=1;b<=9;b++){
  const vals={Skrei:s,Sei:t,Lange:l,Brosme:b,1:1};
  const total=side=>side.reduce((a,v)=>a+vals[v],0);
  if(g.BAL.every(([left,right,tilt])=>Math.sign(total(left)-total(right))===tilt))weights.push([l,t,b,s].join(''));
 }
 assert.deepEqual(weights,[g.ANS[2].join('')]);
 const [a,b]=g.LIGHTS;
 const tan=d=>Math.tan(d*Math.PI/180);
 const y=(a[1]-b[1]+a[2]*tan(220)-b[2]*tan(290))/(tan(220)-tan(290));
 const x=a[1]-(y-a[2])*tan(220);
 assert.deepEqual([x,y].map(v=>Math.floor((v-24)/25)),[7,7]);
 const {cages,sol}=g.KS,cells=Array(36).fill(0),found=[];
 function solve(i){
  if(i===36){found.push(cells.join(''));return}
  const r=Math.floor(i/6),c=i%6;
  const [group,total]=cages.find(([members])=>members.some(([y,x])=>y===r&&x===c));
  const used=group.map(([y,x])=>cells[6*y+x]).filter(Boolean);
  const sum=used.reduce((a,v)=>a+v,0),last=used.length===group.length-1;
  for(let d=1;d<=6;d++){
   if(used.includes(d)||(last?sum+d!==total:sum+d>=total))continue;
   if(cells.some((v,j)=>v===d&&(j%6===c||Math.floor(j/6)===r||
      (Math.floor(j/12)===Math.floor(r/2)&&Math.floor(j%6/3)===Math.floor(c/3)))))continue;
   cells[i]=d;solve(i+1);cells[i]=0;
   if(found.length>1)return;
  }
 }
 solve(0);
 assert.deepEqual(found,[sol.flat().join('')]);
 console.log('PASS · signalrekkefølge, én vektløsning, kryss i H8 og entydig koffert');
}
{
 const part=p=>{const g=load(new Map(),'?test=1').api;g.L.selected=p;g.solo();assert.equal(g.state.part,p);return g};
 const g=part(0);
 for(const v of [8,9,3,1])g.dispatch({t:'l1',v});
 g.dispatch({t:'lx',j:1});g.dispatch({t:'l1',v:4});
 assert.equal(g.state.l1.join(''),'8431');
 const clock=part(3);
 for(let j=0;j<4;j++)for(const d of [-1,1])for(let n=0;n<15;n++){
  clock.dispatch({t:'tu',j,d});
  assert.match(clock.state.l4.join(''),/^(?:[01]\d|2[0-3])[0-5]\d$/);
 }
 const port=part(4),original=port.boatKey(port.state.bk);
 port.dispatch({t:'bt',k:0,x:4,y:4,v:1});
 const board=port.boatKey(port.state.bk);
 assert.notEqual(board,original);port.dispatch({t:'undoBoat',board:original});
 assert.equal(port.state.bkm,1);port.dispatch({t:'undoBoat',board});
 assert.equal(port.boatKey(port.state.bk),original);assert.equal(port.state.bkm,0);
 const train=part(8);train.dispatch({t:'ku',v:7});train.dispatch({t:'kc',v:'6'});train.dispatch({t:'ku',v:7});
 assert.equal(train.state.kc,'6');train.dispatch({t:'ku',v:5});assert.equal(train.state.kc,'');
 console.log('PASS · korrigering på rull, klokkeslett, angre båttrekk og kupékode');
}
