import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const lang of ['nb','en']){
 const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
 const errors=[];
 page.on('dialog',async dialog=>{
  if(dialog.type()==='confirm')await dialog.accept();
  else{errors.push(dialog.message());await dialog.dismiss()}
 });
 page.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 page.setDefaultTimeout(9000);
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.jpg':'image/jpeg','.webp':'image/webp','.png':'image/png','.webmanifest':'application/manifest+json'};
 await page.route('**/*',async r=>{
  const u=new URL(r.request().url());
  if(u.origin!=='http://localhost'||u.pathname==='/favicon.ico')return r.abort();
  const file='www'+u.pathname;
  try{await r.fulfill({body:await readFile(file),contentType:types[extname(file)]})}
  catch{errors.push(file);await r.abort()}
 });
 await page.goto('http://localhost/index.html?play=0');
 assert.equal(await page.title(),'Mysteriet i Henningsvær');
 assert.equal(await page.locator('#from').count(),0);
 await page.locator('[data-a="lang"][data-v="'+lang+'"]').tap();
 const gameTitle=lang==='en'?'The Henningsvær Mystery':'Mysteriet i Henningsvær';
 assert.equal(await page.title(),gameTitle);
 assert.equal(await page.locator('.gameTitle').innerText(),gameTitle);
 const tap=async a=>page.locator('[data-a="'+a+'"]').first().tap();
 assert.equal(await page.locator('[data-a=solo]').textContent(),lang==='en'?'Play solo':'Spill alene');
 await tap('solo');await tap('twskip');await tap('intro');
 await page.locator('.inv [data-a="lock"]').tap();
 assert.equal(await page.locator('.sheet h2').textContent(),lang==='en'?'Vik’s office lock':'Kodelåsen på Viks kontor');
 assert.equal(await page.locator('.vikStops button').count(),4);
 assert.equal(await page.locator('.vikKeys button').count(),10);
 await page.locator('.vikKeys [data-v="0"]').tap();
 await page.locator('.vikStops [data-j="0"]').tap();
 assert.equal(await page.locator('.vikStops .filled').count(),0);
 for(const v of [8,4,3,1])await page.locator('[data-a="l1"][data-v="'+v+'"]').tap();
 await tap('try');
 const expected=lang==='en'?'Part 2 · The office':'Del 2 · Kontoret';
 assert.equal(await page.locator('.pt b').textContent(),expected);
 await page.reload();
 assert.deepEqual(await page.locator('option').evaluateAll(os=>os.map(o=>o.value)),['0','1']);
 await tap('continue');assert.equal(await page.locator('.pt b').textContent(),expected);
 // Enter the test lobby with the normal solo save intact.
 await page.goto('http://localhost/index.html?test=1');
 assert.equal(await page.locator('[data-a=continue]').count(),0);
 assert.equal(await page.locator('#from option').count(),10);
 const titles=['Vik’s office lock','The crate’s route','Loading hatch','Time of death','The helm','Through the rocks','Nautical chart','Hale’s suitcase','Sleeping car','The accusation'];
 for(let part=0;part<10;part++){
  await page.selectOption('#from',String(part));
  await page.setViewportSize({width:320,height:480});
  await tap('solo');
  await page.evaluate(({part,lang})=>{
   let count=0;
   function visible(button){
    const box=button.getBoundingClientRect();
    if(box.height<44||box.top<0||box.bottom>innerHeight+1)throw Error('Hidden story action '+part+' '+JSON.stringify(box));
    return box.top;
   }
   for(let i=0;i<3;i++){
    const story=document.querySelector('.story[data-tw]');
    if(!story)break;
    if(story.dataset.tw==='s'+part){
     const badge=story.querySelector('.stx > .k .difficulty');
     const level=[2,3,3,2,4,3,4,5,2,4][part];
     const expected=(lang==='en'?'Difficulty ':'Vanskelighet ')+'●'.repeat(level)+'○'.repeat(5-level);
     if(badge?.textContent!==expected||badge.getBoundingClientRect().right>story.querySelector('.stx').getBoundingClientRect().right+1||badge.getBoundingClientRect().bottom>story.querySelector('h1').getBoundingClientRect().top+1)throw Error('Missing or misplaced difficulty '+part);
     count++;
    }
    const content=story.querySelector('.stx'),skip=story.querySelector('.skip');
    const y=visible(skip);
    content.scrollTop=content.scrollHeight;
    if(Math.abs(visible(skip)-y)>1)throw Error('Moving skip button '+part);
    skip.click();
    const cont=story.querySelector('.cont');
    visible(cont);
    cont.click();
   }
   if(count!==1)throw Error('Missing prologue '+part);
  },{part,lang});
  for(const w of [320,360,412]){
  await page.setViewportSize({width:w,height:690});
  const result=await page.evaluate(()=>{
   const items=[...document.querySelectorAll('.inv button')].map(b=>[b.dataset.a,b.dataset.id]);
   const headings=[];
   for(const [a,id] of items){
    const b=[...document.querySelectorAll('.inv button')].find(x=>x.dataset.a===a&&x.dataset.id===id);
    b.click();
    if(a==='lock'&&document.querySelector('.vikPlate')){
     for(const btn of document.querySelectorAll('.vikPlate button')){
      const rect=btn.getBoundingClientRect();
      if(rect.width<43.9||rect.height<43.9||rect.right>innerWidth+1)throw Error('Signal key size '+JSON.stringify(rect));
     }
    }
    if(a==='lock'&&document.querySelector('.millMap')){
     const keys=document.querySelectorAll('.millMap button');
     if(keys.length!==14)throw Error('Missing buildings');
     const size=keys[0].getBoundingClientRect();
     for(const key of keys){
      const r=key.getBoundingClientRect();
      if(r.width<44||r.height<44||r.left<0||r.right>innerWidth+1||
         Math.abs(size.width-r.width)>1||Math.abs(size.height-r.height)>1)throw Error('Map target '+key.dataset.id+' '+JSON.stringify(r));
     }
    }
    if(id==='radio6'){
     if(document.querySelectorAll('.mxd .mxr').length<35||document.querySelector('[data-a="mp"]'))throw Error('Radio transcript missing');
    }

    const current=document.querySelector('.tt [aria-current=true]').getBoundingClientRect();
    if(current.left < -1 || current.right > innerWidth+1)throw Error('Hidden tab '+id);
    for(const large of [false,true]){
     if(large)document.querySelector('.typeSize').click();
     const panel=document.querySelector('.sb');
     if(panel.classList.contains('readable')!==large)throw Error('Reading mode '+id);
     if(large&&panel.querySelector('.log thead')&&!panel.querySelector('td[data-column]'))throw Error('Missing headings '+id);
     if(id==='lys6'){
      const rows=[...panel.querySelectorAll('#sgd .signalWord')];
      if(rows.map(row=>row.children.length).join()!=='4,3')throw Error('Missing Morse groups');
      for(const row of rows){
       let right=row.getBoundingClientRect().left-6;
       for(const letter of row.children){
        const r=letter.getBoundingClientRect();
        if(r.left<right+5||r.right>innerWidth||letter.scrollWidth>letter.clientWidth+1)throw Error('Morse spacing at '+innerWidth);
        right=r.right;
       }
      }
     }
    for(const card of panel.querySelectorAll('.pp,.nb,.luggage,.flight,.mill,.sleeper,.imprints,.vside')){
     if(card.clientWidth&&card.scrollWidth>card.clientWidth+2)throw Error('Overflow '+id+' '+card.className+' at '+innerWidth+'px '+card.scrollWidth+' vs '+card.clientWidth);
    }
    }
    document.querySelector('.typeSize').click();
    headings.push(document.querySelector('.sheet h2').textContent);
    document.querySelector('[data-a="close"]').click();
   }
   document.querySelector('.inv [data-a=case]').click();
   document.querySelector('.cs-tt [data-v="1"]').click();
   for(const large of [false,true]){
    if(large)document.querySelector('.typeSize').click();
    const faces=document.querySelectorAll('.cs-card .fFace');
    if(!faces.length)throw Error('Missing case portraits');
    for(const face of faces){
     if(!face.offsetWidth||face.offsetWidth!==face.offsetHeight)throw Error('Stretched portrait '+face.nextElementSibling.querySelector('h4').textContent+' at '+innerWidth);
    }
   }
   document.querySelector('.typeSize').click();
   document.querySelector('.cs-tt [data-v="0"]').click();
   document.querySelector('[data-a="close"]').click();
   return headings;
  });
  if(lang==='en')assert.equal(result[0],titles[part]);
  assert.ok(result.length>=8);
  }
  await page.setViewportSize({width:360,height:640});
  if(part===3){
   assert.equal(await page.locator('.bgimg').getAttribute('href'),'img/naust-funn.webp');
   await page.locator('.scene .hs[data-id=liket]').tap();
   assert.equal(await page.locator('.sb image[href="img/naust-funn.webp"]').count(),1);
   await tap('close');
   await page.locator('.scene .hs[data-id=lommeur]').tap();
   assert.equal(await page.locator('.sb image[href="img/rekv/lommeur.jpg"]').count(),1);
   await tap('close');
  }
  if(part===5){
   await page.locator('.inv [data-id=lys6]').tap();
   await tap('observe');
   await page.locator('#signal-0-0.signalNow').waitFor();
   await page.locator('#signal-0-1.signalNow').waitFor();
   await tap('observe');
   await page.waitForFunction(()=>document.querySelector('#signal-0-0.signalNow')&&Number(document.querySelector('#seconds').textContent)<1);
   assert.equal(await page.locator('#sgd .signalNow').count(),1);
   await tap('close');
  }
  if(part===6){
   await page.locator('.inv [data-a=lock]').tap();
   await page.selectOption('[data-plot="0"]','220');
   await page.selectOption('[data-plot="1"]','290');
   assert.equal(await page.locator('#pencilLines path').count(),2);
   await page.locator('[data-a=sender]').first().tap();
   assert.equal(await page.locator('#pencilLines path').count(),2);
   await tap('close');
  }
  if(part===1){
   await page.locator('.inv [data-a=lock]').tap();
   const house=id=>page.locator('.millMap [data-id="'+id+'"]');
   const cmd=op=>page.locator('.mill [data-op="'+op+'"]');
   assert.ok(await cmd('check').isDisabled());
   await page.locator('.millTools [data-id=plan]').tap();
   assert.ok(await page.locator('.millPass').isVisible());
   await page.locator('.tt [data-id="@lock"]').tap();
   const zoom=page.locator('.mill [data-a=magnify]');
   await zoom.tap();
   assert.equal(await page.locator('.mill .lens.big').count(),1);
   await zoom.tap();
   await page.setViewportSize({width:360,height:840});
   await page.locator('.millMap').evaluate(el=>el.scrollIntoView({block:'center'}));
   await page.waitForFunction(()=>[...document.querySelectorAll('.millMap img')].every(i=>i.naturalWidth>0));
   const start=await house('sjo').boundingBox(),end=await house('naust').boundingBox();
   await page.mouse.move(start.x+start.width/2,start.y+start.height/2);
   await page.mouse.down();
   await page.mouse.move(end.x+end.width/2,end.y+end.height/2,{steps:8});
   await page.mouse.up();
   const selected=page.locator('.millStops .set');
   assert.equal(await selected.count(),2);
   await house('sjo').tap();
   assert.equal(await selected.count(),2);
   await cmd('undo').tap();assert.equal(await selected.count(),1);
   await cmd('clear').tap();assert.equal(await selected.count(),0);
   await page.setViewportSize({width:360,height:640});
   for(const id of ['sjo','naust','berg','ror'])await house(id).tap();
   await cmd('check').tap();
   assert.ok(await page.locator('[data-view=millSnow]').isVisible());
   assert.equal(await page.locator('.pt b').textContent(),expected);
   await house('is').tap();
   await cmd('check').tap();
   await page.waitForFunction(()=>document.querySelector('.pt b')?.textContent.includes('3 ·'));
   await page.goto('http://localhost/index.html?test=1');
   continue;
  }
  if(part===6||part===8||part===9){
   await page.locator('.inv [data-a=case]').tap();
   await page.locator('.cs-tt [data-v="2"]').tap();
   await page.locator('.glassBtn').first().tap();
   assert.equal(await page.locator('.lens.big').count(),1);
   await tap('close');
  }
  if(part===9){
   await page.locator('.inv [data-id=stovler]').tap();
   await page.locator('[data-a=printSample][data-v="2"]').tap();
   assert.match(await page.locator('.imprints').innerText(),/Hale/);
   await tap('close');
  }
  if(part===2||part===6){
   await page.locator('.inv [data-a="lock"]').tap();
   for(const width of [320,390]){
    await page.setViewportSize({width,height:720});
    const action=part===2?'weight':'kurs';
    const values=part===2?[4,5,6,2]:[45,75,60];
    for(const v of values){
     const key=page.locator('.chips.large button[data-a="'+action+'"][data-v="'+v+'"]');
     const box=await key.boundingBox();
     assert.ok(box.width>=44&&box.height>=44&&box.x>=0&&box.x+box.width<=width+1);
     await key.tap();
     if(part===6)assert.equal(await key.getAttribute('aria-pressed'),'true');
    }
    if(part===2)assert.deepEqual(await page.locator('.weights button').allTextContents(),['1 · 4','2 · 5','3 · 6','4 · 2']);
   }
   await page.setViewportSize({width:360,height:640});
   if(part===6){
    const submit=page.locator('button[data-helm]');
    assert.ok(await submit.isDisabled());
    await page.locator('[data-a=dist][data-v="21"]').tap();
    await page.locator('[data-a=sender][data-v="1"]').tap();
    assert.match(await submit.textContent(),/2 · 060° · 21 nm/);
    await submit.tap();
    assert.ok(await submit.isDisabled());
    assert.ok(await page.locator('.helmFeedback[role=alert]').isVisible());
    await page.locator('[data-a=sender][data-v="0"]').tap();
    assert.match(await submit.textContent(),/1 · 060° · 21 nm/);
    await submit.tap();
    await page.waitForFunction(()=>document.querySelector('.pt b')?.textContent.includes('8 ·'));
    await page.goto('http://localhost/index.html?test=1');
    continue;
   }
   await tap('close');
  }
  if(part===9){
   await page.locator('.inv [data-a="lock"]').tap();
   for(const [step,row] of [[2,5,3,0,4],[1,2,3],[1,0,2],[3,1,2,2,0]].entries()){
    const board=page.locator('.fBoard[data-stage="'+step+'"]');
    await board.locator('summary').first().tap();
    assert.ok(await board.locator('.fNote').first().isVisible());
    await board.locator('summary').first().tap();
    for(const [j,v] of row.entries()){
     const key=board.locator('[data-a="pin10"][data-v="'+v+'"]'+(step?'[data-j="'+j+'"]':''));
     await key.tap();
     assert.equal(await key.getAttribute('aria-pressed'),'true');
    }
    await tap('test10');
   }
   await tap('twskip');await tap('reveal10');await tap('reveal10');await tap('twskip');await tap('intro');
   await tap('replayEnd');
   assert.ok(await page.locator('.verdict').isVisible());
   break;
  }
  await page.evaluate(()=>{document.querySelector('[data-a="askleave"]').click();document.querySelector('[data-a="leave"]').click()});
 }
 await page.goto('http://localhost/index.html');
 assert.equal(await page.locator('#from option').count(),2);
 await tap('continue');assert.equal(await page.locator('.pt b').textContent(),expected);
 assert.deepEqual(errors,[]);
 console.log('PASS · '+lang+' · mobilvisning, første lås, delvalg og fortsett');
 await page.close();
 }
}finally{await browser.close()}
