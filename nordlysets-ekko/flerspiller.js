'use strict';
// One host, up to seven direct PeerJS connections. Only the host mutates the
// common game. Other players keep their own workbench, book, audio and dialogs.
const Lag=(()=>{
 const limit=8, prefix='skrova-ekko-v1-', session='ekko.rom.v1';
 const random=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),v=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v%32]).join('');
 const clean=(value,len)=>typeof value==='string'?value.replace(/[\x00-\x1f\x7f]/g,' ').trim().slice(0,len).trimEnd():'';
 const normalize=value=>value.trim().toUpperCase().replace(/[\s-]/g,'');
 const isCode=v=>/^[A-HJ-NP-Z2-9]{6}$/.test(v);
 const safeName=v=>clean(v,20);
 let R=null, panel, oldRun;
 const active=()=>!!R?.game, host=()=>!!R?.host;
 const url=code=>location.origin+location.pathname+'?rom='+code;
 function remember(){
  if(!R?.ready)return;
  const {host,code,name,token,chapter,game}=R;
  try{sessionStorage.setItem(session,JSON.stringify({host,code,name,token,chapter,game:host?game:null}))}catch{}
 }
 function closeViews(){
  for(const d of [panel,recordings,book,pop,work])if(d.open)d.close();
  kind='';paused=false;locked=false;silence();score?.focus(false);score?.hush(false);
 }
 function leave(message='',announce=true){
  const r=R;
  if(r){
   R=null;clearTimeout(r.retry);clearTimeout(r.deadline);clearTimeout(r.radioTimer);
   if(announce){
    if(r.host)for(const c of r.peers.values())send(c,{t:'bye'});
    else send(r.conn,{t:'leave'});
   }
   r.listener?.close();r.probe?.close();
   if(r.conn?.local)r.conn.close();
   for(const c of r.peers.values())if(c.local)c.close();
   setTimeout(()=>r.peer?.destroy(),250);
   try{sessionStorage.removeItem(session)}catch{}
   closeViews();S=oldRun;cover();
  }else panel.close();
  if(new URLSearchParams(location.search).has('rom')||new URLSearchParams(location.search).has('flerspiller'))history.replaceState(null,'',location.pathname);
  if(message)entry('',message);
 }
 function display(html){
  panel.innerHTML=html;openDlg(panel);panel.scrollTop=0;
 }
 const top=(title,tag,action)=>'<div class="docTitle">'+small(tag)+closeBtn(action)+'</div><h2 id="teamTitle">'+title+'</h2>';
 function entry(code='',msg=''){
  display(top(code?'Bli med i rommet':'Flerspiller','Skrova feltstasjon · 2–8 spillere','lagClose')+
    p('Undersøk spor på hver deres skjerm. Når én finner riktig svar, løser dere oppgaven sammen.')+
    '<label for="teamName">Ditt kallenavn</label><input id="teamName" maxlength="20" autocomplete="nickname" placeholder="Velg et navn">'+
    (code?'':btn('lagHost','Lag et rom','prime wide')+'<div class="teamOr">eller</div>')+
    '<form id="teamJoin"><label for="teamCode">Romkode</label><div class="row"><input id="teamCode" maxlength="9" autocapitalize="characters" spellcheck="false" placeholder="6 tegn" autocomplete="off"><button class="'+(code?'prime':'minor')+'">Bli med</button></div></form>'+
    '<div role="status" class="teamStatus" id="teamStatus"></div>'+p('Bruk et kallenavn. Verten må holde spillet åpent. Del romkoden bare med dem du vil spille med.')+
    (code?btn('lagEntry','Lag et eget rom','under'):''));
  $('teamCode').value=code;$('teamName').value=safeName(get('ekko.navn',''));
  status(msg);if(!$('teamName').value)$('teamName').focus({preventScroll:true});
 }
 function status(msg){
  if(R)R.status=msg;
  if($('teamStatus'))$('teamStatus').textContent=msg;
  badges();
 }
 function setup(hosting){
  const name=safeName($('teamName').value),code=normalize($('teamCode').value);
  if(!name){status('Skriv inn et kallenavn først.');$('teamName').focus();return}
  if(!hosting&&!isCode(code)){status('Sjekk romkoden. Den har seks tegn.');$('teamCode').focus();return}
  initAudio();keep('ekko.navn',name);
  begin({host:hosting,name,code:hosting?random(6):code,token:random(24),chapter:1,game:null});
 }
 function begin(opts,restoring=false){
  if(!window.Peer){entry(opts.host?'':opts.code,'Kunne ikke laste flerspiller. Sjekk nettet og last inn siden på nytt.');return}
  oldRun=S;
  R={...opts,restoring,ready:false,peers:new Map(),members:[],chat:[],unread:false,skew:0,tries:0};
  display(top(opts.host?'Oppretter rom':'Kobler til rommet','Flerspiller','lagClose')+
    '<div id="teamStatus" role="status" class="teamStatus"></div>'+btn('lagClose','Avbryt','minor wide'));
  connect();
 }
 function badges(){
  if(!R)return;
  document.querySelectorAll('[data-lag-badge]').forEach(el=>{
   el.textContent=R.status?'Kobler til …':R.members.length+' / 8';
   el.classList.toggle('unread',R.unread);
  });
 }
 function badgeButton(){
  return btn('lagOpen',icon('team')+'<span data-lag-badge>'+R.members.length+' / 8</span>','teamBadge','aria-label="Laget og meldinger"');
 }
 function room(){
  if(!R?.ready)return;
  const lobby=!R.game, invite=url(R.code);
  const choose=R.host&&lobby?'<label for="teamChapter">Startkapittel</label><div class="selectwrap"><select id="teamChapter">'+
    scenes.map((s,i)=>'<option value="'+(i+1)+'" '+(R.chapter===i+1?'selected':'')+'>Del '+pad(i+1)+' · '+s.title+' · Nivå '+level(i+1)+'</option>').join('')+'</select>'+icon('down')+'</div>':'';
  display(top(lobby?'Spillerom':'Laget','Nordlysets ekko · '+(R.host?'Du er vert':'Flerspiller'),lobby?'lagExit':'lagClose')+
   '<div class="invite"><div><span class="cap">Romkode</span><strong>'+R.code+'</strong><div class="row">'+btn('lagCopy','Kopier lenke','minor')+(navigator.share?btn('lagShare','Del','minor'):'')+'</div></div><div id="teamQR" aria-label="QR-kode for å bli med"></div></div>'+
   '<div id="linkResult" role="status"></div><div class="teamStatus" role="status" id="teamStatus"></div>'+
   '<div class="row apart"><h3>Spillere</h3><span id="teamCount" class="cap"></span></div><div id="members"></div>'+
   choose+'<div id="chapterInfo"></div>'+
   (lobby&&R.host?p('Hold denne fanen åpen. Du kan også invitere flere etter start.')+btn('lagStart','Start for alle','prime wide'):
    lobby?p('Verten starter spillet for alle.'+(R.conn?.local?' Du er tilkoblet via en annen fane i denne nettleseren.':'')):btn('lagClose','Tilbake til spillet','prime wide'))+
   '<label for="teamText">Meldinger til laget</label><div id="teamLog" role="log"></div><form id="teamSend" class="row"><input id="teamText" maxlength="180" autocomplete="off" placeholder="Del en observasjon …"><button class="minor">Send</button></form>'+
   (lobby?'':soundOptions())+btn('lagExit',R.host?'Avslutt rommet':'Forlat rommet','under'));
  if(window.QRCode)try{
   new QRCode($('teamQR'),{text:invite,width:144,height:144,colorDark:'#071c23',colorLight:'#ffffff',correctLevel:QRCode.CorrectLevel.M});
  }catch{$('teamQR').hidden=true}
  $('teamStatus').textContent=R.status||'';
  $('teamChapter')?.addEventListener('change',e=>{R.chapter=Number(e.target.value);publish()});
  updateRoom();
 }
 function updateRoom(){
  if($('members')&&panel.open){
   $('teamCount').textContent=R.members.length+' av '+limit;
   $('members').innerHTML=R.members.map((v,i)=>'<span>'+esc(v)+(i===0?' · vert':'')+'</span>').join('');
   $('chapterInfo').textContent=R.game?'Del '+pad(R.game.n)+' · '+scenes[R.game.n-1].title:
     R.host?'':'Start i del '+pad(R.chapter)+' · '+scenes[R.chapter-1].title;
   const log=$('teamLog');
   const messages=R.chat.map(([name,txt])=>'<div><strong>'+esc(name)+'</strong> '+esc(txt)+'</div>').join('');
   if(log.innerHTML!==messages){log.innerHTML=messages;log.scrollTop=log.scrollHeight}
   R.unread=false;
  }
  badges();
 }
 async function share(native){
  const link=url(R.code);
  try{
   if(native){await navigator.share({title:'Nordlysets ekko',url:link});return}
   await navigator.clipboard.writeText(link);
   if($('linkResult'))$('linkResult').textContent='Invitasjonslenken er kopiert.';
  }catch(e){
   if(e.name==='AbortError'||!$('linkResult'))return;
   $('linkResult').innerHTML='<label for="teamLink">Kopier denne lenken</label><input id="teamLink" readonly>';
   $('teamLink').value=link;$('teamLink').select();
  }
 }
 function askExit(){
  const title=R.host?'Avslutte rommet?':'Forlate rommet?';
  display(top(title,'Flerspiller','lagOpen')+p(R.host?'Spillet avsluttes for hele laget. Solospillet ditt beholdes.':'Du kan bli med igjen så lenge verten holder rommet åpent.')+
   '<div class="row">'+btn('lagOpen','Tilbake','prime')+btn('lagLeave',R.host?'Avslutt for alle':'Forlat rommet','minor')+'</div>');
 }
 function close(){
  if(!R||!R.ready){leave();return}
  if(!$('members')){room();return}
  if(!active()){askExit();return}
  panel.close();
 }
 function handleAction(action){
  switch(action){
   case 'lagEntry':entry();break;
   case 'lagHost':setup(true);break;
   case 'lagOpen':room();break;
   case 'lagClose':close();break;
   case 'lagExit':askExit();break;
   case 'lagLeave':leave();break;
   case 'lagCopy':share(false);break;
   case 'lagShare':share(true);break;
   case 'lagStart':if(R.host&&!R.game&&R.ready)startGame();break;
  }
 }
 function send(c,data){
  if(!c?.open)return false;
  try{c.send(data);return true}catch{return false}
 }
 function fail(msg){
  const code=R.host?'':R.code;
  leave('',false);entry(code,msg);
 }
 function retry(){
  const r=R;if(!r||r.retry)return;
  clearTimeout(r.deadline);
  if(++r.tries>(r.ready?12:2)){fail('Kontakten ble brutt. Sjekk nettet og prøv igjen med romkoden.');return}
  status('Mistet forbindelsen. Kobler til igjen …');
  r.retry=setTimeout(()=>{
   if(r!==R)return;r.retry=null;
   if(r.host&&r.peer&&!r.peer.destroyed&&r.peer.disconnected){
    try{r.peer.reconnect();r.deadline=setTimeout(retry,10000);return}catch{}
   }
   connect();
  },2000);
 }
 // A browser may not allow its own tabs to establish a WebRTC path. In that
 // case, only tabs on this origin in the same browser can use a local channel.
 // The same admission checks and capacity limit apply to both transports.
 function tabLink(id){
  const bus=new BroadcastChannel(prefix+'tab-'+id),events={};
  let seen=Date.now();
  const c={
   local:true,open:true,
   on:(type,fn)=>events[type]=fn,
   send:data=>bus.postMessage({data}),
   close(){
    if(!c.open)return;
    c.open=false;clearInterval(pulse);
    bus.postMessage({close:true});bus.close();events.close?.();
   }
  };
  bus.onmessage=({data:m})=>{
   seen=Date.now();
   if(m?.close)c.close();
   else if(m?.data)events.data?.(m.data);
   else if(m?.ping)bus.postMessage({pong:true});
  };
  const pulse=setInterval(()=>{
   if(Date.now()-seen>90000)c.close();
   else bus.postMessage({ping:true});
  },15000);
  return c;
 }
 function localListener(r){
  if(r.listener||!window.BroadcastChannel)return;
  try{
   r.listener=new BroadcastChannel(prefix+r.code);
   r.listener.onmessage=({data:id})=>{
    if(R===r&&typeof id==='string'&&/^[A-HJ-NP-Z2-9]{24}$/.test(id)){
     const c=tabLink(id);accept(c,r);c.send({t:'present'});
    }
   };
  }catch{}
 }
 function localFallback(r,peer){
  if(r!==R||peer!==r.peer||r.conn?.open||!window.BroadcastChannel)return;
  try{
   const id=random(24),query=new BroadcastChannel(prefix+r.code),c=tabLink(id);
   r.probe=c;
   c.on('data',msg=>{
    if(msg.t!=='present'||r!==R||peer!==r.peer||r.conn?.open){c.close();return}
    r.peer=null;r.probe=null;r.conn=null;peer.destroy();
    listenToHost(r,c);
    send(c,{t:'hello',name:r.name,token:r.token});
   });
   query.postMessage(id);query.close();
   setTimeout(()=>{if(r.probe===c){c.close();r.probe=null}},2500);
  }catch{}
 }
 function listenToHost(r,c){
  r.conn=c;
  const current=()=>R===r&&c===r.conn;
  c.on('data',d=>{
   if(!current()||!d)return;
   if(d.t==='full'){fail('Rommet er fullt. Det er plass til åtte spillere med verten.');return}
   if(d.t==='moved'){leave('Spilleren din er tilkoblet i en annen fane.',false);return}
   if(d.t==='bye'){leave('Verten avsluttet rommet.',false);return}
   if(d.t!=='state'||!validState(d))return;
   const first=!r.ready,changed=r.chat.at(-1)?.[2]!==d.chat.at(-1)?.[2];
   r.members=d.members;r.chapter=d.chapter;r.skew=d.now-Date.now();r.chat=d.chat;
   if(changed&&!first)r.unread=true;
   r.game=d.game;connected();applyState();remember();
  });
  c.on('close',()=>{if(current())retry()});
  c.on('error',()=>{if(current())retry()});
 }
 function peerOptions(){
  // Keep the bundled PeerJS servers. Offer TCP as well as the default UDP
  // transport for TURN when participants use different networks.
  const config=window.peerjs?.util?.defaultConfig;
  if(!config)return {debug:0};
  const iceServers=config.iceServers.map(server=>{
   const urls=[].concat(server.urls);
   return {...server,urls:urls.concat(urls.filter(v=>v.startsWith('turn:')&&!v.includes('?')).map(v=>v+'?transport=tcp'))};
  });
  return {debug:0,config:{...config,iceServers}};
 }
 function connect(){
  const r=R;
  clearTimeout(r.deadline);
  const old=r.peer;r.peer=null;r.conn=null;old?.destroy();
  r.probe?.close();r.probe=null;
  if(r.host)for(const [id,c] of r.peers)if(!c.local)r.peers.delete(id);
  status(r.host?'Oppretter rommet …':'Kobler til '+r.code+' …');
  let peer;
  try{peer=r.peer=new Peer(prefix+(r.host?r.code:'spiller-'+random(20)).toLowerCase(),peerOptions())}
  catch{fail('Nettleseren støtter ikke tilkoblingen. Prøv en oppdatert nettleser.');return}
  const current=()=>R===r&&r.peer===peer;
  r.deadline=setTimeout(()=>{if(current())retry()},14000);
  peer.on('open',()=>{
   if(!current())return;
   if(r.host){
    localListener(r);connected();
    if(r.game?.pending)waitForCall();
    publish();
   }else{
    const c=peer.connect(prefix+r.code.toLowerCase(),{reliable:true,serialization:'json'});
    if(!c){retry();return}
    listenToHost(r,c);
    c.on('open',()=>{if(current())send(c,{t:'hello',name:r.name,token:r.token})});
    setTimeout(()=>localFallback(r,peer),4500);
   }
  });
  peer.on('connection',c=>{if(current()&&r.host)accept(c,r);else c.close()});
  peer.on('disconnected',()=>{if(current()&&(r.host||!r.conn?.open))retry()});
  peer.on('error',e=>{
   if(!current())return;
   if(e.type==='unavailable-id'&&r.host&&!r.ready&&!r.restoring){
    r.code=random(6);clearTimeout(r.retry);r.retry=null;connect();return;
   }
   if(e.type==='peer-unavailable'&&!r.ready&&!r.restoring){fail('Fant ikke rommet. Sjekk koden og at verten er tilkoblet.');return}
   if(r.host&&r.ready&&!peer.disconnected&&!peer.destroyed)return;
   if(!r.host&&r.conn?.open&&!peer.destroyed)return;
   retry();
  });
 }
 function connected(){
  const first=!R.ready;
  clearTimeout(R.deadline);clearTimeout(R.retry);R.retry=null;R.tries=0;R.ready=true;status('');
  if(first&&!R.game)room();
  if(first&&!R.host)history.replaceState(null,'','?rom='+R.code);
 }
 function accept(c,r){
  let id='',count=0,tick=0;
  const timeout=setTimeout(()=>{if(!id)c.close()},15000);
  function drop(){
   clearTimeout(timeout);
   if(r!==R||r.peers.get(id)!==c)return;
   r.peers.delete(id);publish();
  }
  c.on('close',drop);c.on('error',drop);
  c.on('data',d=>{
   if(r!==R||!d||typeof d!=='object')return;
   if(!id){
    if(d.t!=='hello'||typeof d.token!=='string'||!/^[A-HJ-NP-Z2-9]{24}$/.test(d.token)||!safeName(d.name)){c.close();return}
    const last=r.peers.get(d.token);
    if(!last&&r.peers.size>=limit-1){
     send(c,{t:'full'});setTimeout(()=>c.close(),500);return;
    }
    clearTimeout(timeout);id=d.token;c.nickname=safeName(d.name);
    r.peers.set(id,c);
    if(last){send(last,{t:'moved'});setTimeout(()=>last.close(),500)}
    publish();return;
   }
   if(r.peers.get(id)!==c)return;
   if(d.t==='leave'){drop();c.close();return}
   if(Date.now()-tick>1000){count=0;tick=Date.now()}
   if(++count<=30)applyAction(d,c.nickname);
  });
 }
 function validState(d){
  const num=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
  if(!num(d.chapter,10)||!d.chapter||!Number.isFinite(d.now)||!Array.isArray(d.members)||!d.members.length||d.members.length>limit||
     !d.members.every(v=>safeName(v)===v)||!Array.isArray(d.chat)||d.chat.length>20||
     !d.chat.every(a=>Array.isArray(a)&&safeName(a[0])===a[0]&&clean(a[1],180)===a[1]))return false;
  const g=d.game;
  return g===null||!!(g&&num(g.n,10)&&g.n>=d.chapter&&Array.isArray(g.found)&&g.found.length<=30&&g.found.every(v=>num(v,102))&&
    Array.isArray(g.hints)&&g.hints.length===10&&g.hints.every(v=>num(v,3))&&Array.isArray(g.play)&&g.play.length<=3&&g.play.every(v=>codes.includes(v))&&
    Number.isFinite(g.since)&&Number.isFinite(g.elapsed)&&num(g.wrong,1e8)&&safeName(g.by)===g.by);
 }
 function publish(){
  R.members=[R.name,...Array.from(R.peers.values(),c=>c.nickname)];
  const {members,chapter,game,chat}=R;
  for(const c of R.peers.values())send(c,{t:'state',members,chapter,game,chat,now:Date.now()});
  applyState();remember();
 }
 function act(t,value){
  const action={t,value,n:R.game?.n};
  if(R.host){applyAction(action,R.name);return true}
  if(send(R.conn,action))return true;
  retry();if(R)room();return false;
 }
 function startGame(){
  R.game={n:R.chapter,elapsed:0,since:Date.now(),found:[],hints:Array(10).fill(0),wrong:0,solved:false,by:'',safe:false,play:[],pending:null};
  publish();
 }
 function advance(){
  const g=R.game;
  if(!R.host||!g.solved||g.n>=10)return;
  g.n++;g.solved=false;g.by='';g.since=Date.now();publish();
 }
 function completed(name){
  const g=R.game;g.solved=true;g.by=name;g.elapsed+=Date.now()-g.since;
 }
 // Only expose the fields used by check(). A guest cannot change the chapter,
 // elapsed time or other participants' drafts by sending a state object.
 function draft(d){
  if(!d||typeof d.a!=='string'||typeof d.b!=='string'||!Number.isInteger(d.shift)||!Number.isInteger(d.cursor)||
    ![d.picks,d.trail,d.plug,d.digits].every(v=>Array.isArray(v)&&v.length<=6&&v.every(i=>Number.isInteger(i)||typeof i==='string'&&i.length<60)))return null;
  return {a:d.a,b:d.b,shift:d.shift,cursor:d.cursor,held:d.held,plug:d.plug,picks:d.picks,trail:d.trail,digits:d.digits};
 }
 function applyAction({t,n,value:v},name){
  const g=R.game;
  if(t==='chat'){
   const msg=clean(v,180);if(!msg)return;
   R.chat.push([name,msg,random(8)]);R.chat=R.chat.slice(-20);R.unread=true;
  }else{
   if(!g||g.n!==n||g.solved)return;
   switch(t){
    case 'found':
     if(!Number.isInteger(v)||owner(v)<1||owner(v)>n||idx(v)>2||g.found.includes(v))return;
     g.found.push(v);break;
    case 'hint':
     if(v!==g.hints[n-1]+1||v>3)return;
     g.hints[n-1]=v;break;
    case 'answer':{
     const d=draft(v);if(!d||g.safe)return;
     if(n===10&&match(d.picks,['6 m','9 m','14 m']))g.safe=true;
     else if(n===10||check(n,d))g.wrong++;
     else completed(name);
     break;
    }
    case 'call':{
     if(!g.safe||g.pending||!v||v.step!==g.play.length||![...codes,'Av'].includes(v.code))return;
     const d={picks:['6 m','9 m','14 m'],play:g.play};
     if(transmit(d,v.code))g.wrong++;
     else if(v.code==='Av')completed(name);
     else{g.pending={code:v.code,until:Date.now()+4200};waitForCall()}
     break;
    }
    default:return;
   }
  }
  publish();
 }
 function waitForCall(){
  const r=R,g=r.game;
  clearTimeout(r.radioTimer);
  r.radioTimer=setTimeout(()=>{
   if(R!==r||!g.pending)return;
   g.play.push(g.pending.code);g.pending=null;publish();
  },Math.max(0,g.pending.until-Date.now()));
 }
 function secondsNow(){
  const g=R.game;
  return Math.floor((g.elapsed+(g.solved?0:Math.max(0,Date.now()+R.skew-g.since)))/1000);
 }
 function applyState(){
  const g=R.game;
  if(!g){updateRoom();return}
  const next=page==='cover'||S?.n!==g.n,won=g.solved&&g.n===10;
  if(next){
   closeViews();S={...fresh(g.n),fromChapter:R.chapter};
  }
  const justSolved=g.solved&&!S.solved;
  const safe=!!g.safe,entered=safe&&!S.d.safe;
  const wasBusy=locked,radioChanged=entered||locked!==!!g.pending||g.play.length!==S.d.play.length;
  Object.assign(S,{found:g.found.slice(),hints:g.hints.slice(),wrong:g.wrong,solved:g.solved,seconds:secondsNow()});
  if(safe){S.d.safe=true;S.d.picks=['6 m','9 m','14 m'];S.d.play=g.play.slice()}
  locked=!!g.pending;
  if(justSolved){
   closeViews();
   if(won){finish();setTimeout(()=>{if(page==='end'&&!track&&!document.hidden&&!recordings.open&&!book.open)clip('svar')},1100)}
   else{if(next)play();else success();if(g.n===2)clip('felt-17');else chord()}
  }else if(next)play();
  else if(!won){
   updateFound();
   if(radioChanged&&work.open){if(entered)$('scroll').scrollTop=0;rebuild()}
   if(locked&&!wasBusy)clip('felt-17');else if(!locked&&wasBusy)tone(720,.25,.04);
  }
  if($('time'))$('time').textContent=time(S.seconds);
  updateRoom();
 }
 function submit(){
  const d=S.d,err=check(n(),d);
  if(err&&!(n()===10&&match(d.picks,['6 m','9 m','14 m']))){notice(err);tone(146,.27,.045)}
  act('answer',d);
 }
 function call(code){
  if(locked||!S.d.safe)return;
  const err=transmit({...S.d},code);
  if(err){notice(err);tone(146,.27,.045)}
  act('call',{code,step:S.d.play.length});
 }
 function init(){
  panel=document.createElement('dialog');panel.id='team';panel.setAttribute('aria-labelledby','teamTitle');document.body.appendChild(panel);
  panel.addEventListener('cancel',e=>{e.preventDefault();close()});
  panel.addEventListener('submit',e=>{
   e.preventDefault();
   if(e.target.id==='teamJoin')setup(false);
   if(e.target.id==='teamSend'){
    const field=$('teamText'),msg=clean(field.value,180);
    if(msg&&act('chat',msg)){field.value='';field.focus()}
   }
  });
  panel.addEventListener('keydown',e=>{
   if(e.key==='Enter'&&e.target.id==='teamName'){e.preventDefault();setup(!$('teamCode').value)}
  });
  window.addEventListener('pagehide',()=>{
   if(!R)return;
   if(R.conn?.local)R.conn.close();
   for(const c of [...R.peers.values()])if(c.local)c.close();
  });
  const code=normalize(new URLSearchParams(location.search).get('rom')||'');
  let saved;
  try{if(performance.getEntriesByType('navigation')[0]?.type==='reload')saved=JSON.parse(sessionStorage.getItem(session))}catch{}
  if(saved&&isCode(saved.code)&&(saved.host?!code:code===saved.code))begin(saved,true);
  else if(code)entry(isCode(code)?code:'',isCode(code)?'':'Ugyldig romkode. Be verten om en ny lenke.');
  else if(new URLSearchParams(location.search).has('flerspiller'))entry();
 }
 return {init,active,host,room,handleAction,badgeButton,advance,submit,call,act,secondsNow,
  solver:()=>esc(R.game.by),isOpen:()=>panel.open};
})();
