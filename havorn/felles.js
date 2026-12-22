'use strict';
const iconPaths={
 grid:'<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
 team:'<circle cx="9" cy="8" r="3.6"/><path d="M2 21v-2a7 6 0 0 1 14 0v2M16 5a3.5 3.5 0 0 1 0 7m2 2q4 1 4 7"/>',
 down:'<path d="m6 9 6 6 6-6"/>',
 lens:'<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6M10 7v6"/>',
 map:'<path d="m2 5 6-3 8 3 6-3v17l-6 3-8-3-6 3zM8 2v17M16 5v17"/>',
 time:'<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
 compass:'<circle cx="12" cy="12" r="9.5"/><path d="m16.5 6.5-3 7-6.5 4 3-7z"/>',
 box:'<path d="M2 7 12 2 22 7V17L12 22 2 17zM2 7l10 5 10-5M12 12v10M7 4.5l10 5"/>',
 camera:'<path d="M2 7h5l2-3h6l2 3h5v13H2z"/><circle cx="12" cy="13" r="4.2"/>',
 wave:'<path d="M2 10v4m4-7v10m4-15v20m4-17v14m4-11v8m4-6v4"/>',
 mountain:'<path d="m1 20 9-17 5 10 3-5 5 12zm5-9 3 1 2-2 3 1M15 13l2 4"/>',
 tag:'<path d="M3 3h9l10 10-9 9L3 12z"/><circle cx="8" cy="8" r="1.6"/>',
 radar:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="5"/><path d="m12 12 7-7"/><circle cx="16" cy="17" r="1"/>',
 lab:'<path d="M9 3h6v12a3 3 0 0 1-6 0zM7 3h10M9 8h6M3 12h3m12 0h3M4 12v9h16v-9"/>',
 photo:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m3 18 7-7 4 4 2-2 5 5"/><circle cx="16" cy="9" r="1.7"/>',
 bag:'<path d="M4 7h16v14H4zm5 0V4h6v3M4 12h16M9 12v3h6v-3"/>',
 play:'<path d="m7 4 12 8-12 8Z" fill="currentColor"/>',pause:'<path d="M8 5v14M16 5v14" stroke-width="4"/>',

 home:'<path d="M2 11 12 2.5 22 11M5 8.5v12.8h5v-7h4v7h5V8.5"/>',
 phone:'<rect x="5.5" y="1.5" width="13" height="21" rx="2.5"/><path d="M10 4h4M11 20h2M8 8h8v6h-4l-2.5 2v-2H8z"/>',
 radio:'<circle cx="12" cy="9" r="1.35" fill="currentColor"/><path d="m9 22 3-11 3 11m-5-3h4M8 4.9a5.8 5.8 0 0 0 0 8.2m8 0a5.8 5.8 0 0 0 0-8.2M5 2a10 10 0 0 0 0 14M19 2a10 10 0 0 1 0 14"/>',
 ring:'<path d="M3 20 16.8 6.2M5.5 17.5l.4-5.8 1.8-2 1.7-.1.5-2.2C13 4.3 17.6 2.1 21 2.1c.3 4.6-2.4 10-6.5 13.1l-4 .7 1.7 1.1zM6 21.5h15"/>',
 boat:'<path d="M2 20q2.5 2 5 0 2.5 2 5 0 2.5 2 5 0 2.5 2 5 0M5.4 17.9 2.8 13l9.2-3.4 9.2 3.4-2.6 4.9M12 10v7.5M6.5 11V6h11v5M10 6V2h4v4"/>',
 lock:'<rect x="4.5" y="10" width="15" height="11.5" rx="2.4"/><path d="M7.5 10V6.5a4.5 4.5 0 0 1 9 0V10M12 14v3.4"/>',
 unlocked:'<rect x="4.5" y="10" width="15" height="11.5" rx="2.4"/><path d="M7.5 10V6.5a4.5 4.5 0 0 1 9 0M12 14v3.4"/>',
 book:'<path d="M12 6C8.7 3.7 5.3 3.5 1.8 4.5v14c3.3-1 7.2-.7 10.2 1.5 3-2.2 6.9-2.5 10.2-1.5v-14C18.7 3.5 15.3 3.7 12 6zm0 0v14"/>',
 notes:'<path d="M13 4H4.5a2 2 0 0 0-2 2v13.5a2 2 0 0 0 2 2H18a2 2 0 0 0 2-2V11M8 16l.8-4L18.9 1.9a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L12 15.2zM17 4l3 3"/>',
 hint:'<path d="M9.2 17c0-3.2-4.2-4.2-4.2-9a7 7 0 1 1 14 0c0 4.8-4.2 5.8-4.2 9zM9.7 20h4.6m-3.4 2h2.2M10 9l2 2 2-2m-2 2v6"/>',
 pin:'<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
 view:'<path d="M1.8 12Q12-3.4 22.2 12 12 27.4 1.8 12Z"/><circle cx="12" cy="12" r="3.2"/>',
 muted:'<path d="M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6"/>',
 sound:'<path d="M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14"/>',
 full:'<path d="M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5"/>',
 close:'<path d="m6 6 12 12M18 6 6 18"/>',
 check:'<path d="m4 12 5 5 11-11" stroke-width="2.3"/>'
};
const icon=k=>'<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+iconPaths[k]+'</svg>';
const $=id=>document.getElementById(id);
const box=$('box'),paper=$('paper');
const table=(headers,rows)=>'<div class="wrap"><table><thead><tr>'+headers.map(v=>'<th>'+v+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(v=>'<td>'+v+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const tools=[{id:'book',name:'Feltbok'},{id:'notes',name:'Notater'},{id:'hint',name:'Hint'}];
function propImg(n){return '<span class="prop p'+n+'" role="img" aria-label="'+props[n][0]+'" style="--x:'+(n%3)*50+'%;--y:'+(Math.floor(n/3)%2)*100+'%;--url:url(media/utstyr'+(n<6?1:2)+'.jpg)"></span>'}
let noticeTimer;
function notify(s){clearTimeout(noticeTimer);$('toast').textContent=s;$('toast').classList.add('show');noticeTimer=setTimeout(()=>$('toast').classList.remove('show'),2700)}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const get=(k,fallback)=>{try{return JSON.parse(localStorage.getItem(k))??fallback}catch{return fallback}};
function keep(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}
const slot='havorn-spor-v2',oldSave=get('havorn-test-10-v1',{});
const saved=get(slot,{sound:true,music:51,nature:64,last:null,chapters:[],...oldSave});
// Only the two redesigned chapters need new answers. Keep notes and all other saves.
for(const i of [3,4]){
 const prior=saved.chapters[i];
 if(prior&&prior.edition!==2)saved.chapters[i]={edition:2,note:prior.note};
}
let active=-1,sub=0,game=null,draft={},panel='',compare=false,covering=true;
const step=()=>steps[active][sub];
const save=()=>keep(slot,saved);
function newGame(n,sub=0){
 return {n,sub,seen:[],hints:0,observed:[],solved:false,by:''};
}
function newDraft(){return {pick:[],digits:[0,0,0,0],sector:0}}
function choice(v,label,yes,action='pick'){
 return '<button class="option" data-act="'+action+'" data-v="'+esc(v)+'" aria-pressed="'+yes+'">'+label+'</button>'
}
function row(label,values,k='pick'){
 return '<div class="rowlabel">'+label+'</div><div class="opts">'+values.map(v=>choice(v,esc(v),draft[k]?.includes(v),k)).join('')+'</div>'
}
function ordered(items,labels){
 const p=draft.pick;
 return '<div class="slots">'+labels.map((l,i)=>'<span>'+l+'<strong>'+esc(p[i]||'–')+'</strong></span>').join('')+'</div>'+row('',items);
}
const action=(id,text,cls='ghost')=>'<button class="'+cls+'" data-act="'+id+'">'+text+'</button>';
const openBtn=(id,text,cls='ghost')=>'<button class="'+cls+'" data-open="'+id+'">'+text+'</button>';
const p=s=>'<p>'+s+'</p>';
