import {chromium} from 'playwright-core';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {extname} from 'node:path';
const browser=await chromium.launch({channel:'chrome'});
try{
 for(const lang of ['nb','en']){
 const page=await browser.newPage({viewport:{width:360,height:640},isMobile:true,hasTouch:true});
 const errors=[];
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
 assert.equal(await page.title(),'Skrei');
 assert.equal(await page.locator('#from').count(),0);
 await page.locator('[data-a="lang"][data-v="'+lang+'"]').tap();
 const tap=async a=>page.locator('[data-a="'+a+'"]').first().tap();
 assert.equal(await page.locator('[data-a=solo]').textContent(),lang==='en'?'Play solo':'Spill alene');
 await tap('solo');await tap('twskip');await tap('intro');
 await page.locator('.inv [data-a="lock"]').tap();
 assert.equal(await page.locator('.sheet h2').textContent(),lang==='en'?'Vik’s office lock':'Kodelåsen på Viks kontor');
 for(const v of [6,2,5,1])await page.locator('[data-a="l1"][data-v="'+v+'"]').tap();
 await tap('try');
 const expected=lang==='en'?'Part 2 · The office':'Del 2 · Kontoret';
 assert.equal(await page.locator('.pt b').textContent(),expected);
 await page.reload();
 assert.deepEqual(await page.locator('option').evaluateAll(os=>os.map(o=>o.value)),['0','1']);
 await tap('continue');assert.equal(await page.locator('.pt b').textContent(),expected);
 assert.deepEqual(errors,[]);
 console.log('PASS · '+lang+' · mobilvisning, første lås, delvalg og fortsett');
 await page.close();
 }
}finally{await browser.close()}
