import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url));
const betaPath='/cx-warmup-coach-beta/',prodPath='/cx-warmup-coach/';
const oldKey='cxWarmupCoach.preference.v5', key='cxWarmupCoach.beta.preference';
const profile={a:[['B'],['B'],['B'],['A'],['B'],['D']],ftp:'280',ageGroup:'adult',experience:'regular',favorite:'WU02',testedIds:['WU27'],respTempo:'unknown'};
const profileRaw=JSON.stringify(profile);
const mime={'.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json','.png':'image/png'};
let revision=1;
const server=createServer(async(req,res)=>{
 try{
 const u=new URL(req.url,'http://localhost');
 if(u.pathname===prodPath){res.setHeader('content-type','text/html');return res.end('<!doctype html><title>Production fixture</title><h1>Production fixture</h1>');}
 if(!u.pathname.startsWith(betaPath)){res.statusCode=404;return res.end();}
 const relative=u.pathname.slice(betaPath.length)||'index.html';
 if(!/^[a-zA-Z0-9_.-]+$/.test(relative)){res.statusCode=404;return res.end();}
 let data=await readFile(path.join(root,relative));
 if(revision===2&&relative==='sw.js')data=Buffer.from(data.toString().replace('6.0-beta1.3-pwa1','6.0-beta1.3-pwa2-test'));
 if(revision===2&&relative==='index.html')data=Buffer.from(data.toString().replace('6.0 BETA 1.3</div>','6.0 BETA 1.3 UPDATE TEST</div>'));
 res.setHeader('content-type',mime[path.extname(relative)]||'application/octet-stream');res.setHeader('cache-control','no-store');res.end(data);
 }catch{res.statusCode=404;res.end();}
});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
const origin=`http://127.0.0.1:${server.address().port}`, beta=origin+betaPath, prod=origin+prodPath;
let b,ctx;
try{
 b=await chromium.launch({headless:true,args:['--no-sandbox']});
 ctx=await b.newContext({viewport:{width:390,height:844},permissions:['clipboard-read','clipboard-write']});
 const page=await ctx.newPage(), errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('dialog',d=>d.accept());
 await page.goto(prod);const prodCache='cx-warmup:'+prod+':5.01-pwa1';
 await page.evaluate(async({oldKey,profileRaw,prodCache})=>{localStorage.setItem(oldKey,profileRaw);const c=await caches.open(prodCache);await c.put(location.href,new Response('production sentinel'));},{oldKey,profileRaw,prodCache});
 await page.goto(beta);await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
 assert.equal(await page.locator('.version').innerText(),'6.0 BETA 1.3');
 assert.equal(await page.evaluate('P.ftp'),'');
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),null);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),profileRaw);
 const manifest=await page.evaluate(async()=>await (await fetch('./manifest.json')).json());
 assert.equal(new URL(manifest.id,beta).href,beta);assert.notEqual(new URL(manifest.id,beta).href,prod);
 assert.equal(await page.evaluate(async()=> (await navigator.serviceWorker.getRegistration()).scope),beta);
 console.log('PASS distinct PWA identity, scoped service worker and no implicit production-profile import');

 await page.locator('nav [data-act=more]').click();
 assert.equal(await page.locator('.rpe-reference tbody tr').count(),10);
 assert.match(await page.locator('.rpe-reference tbody tr').nth(6).innerText(),/Enkele woorden/);
 assert.match(await page.locator('.rpe-reference tbody tr').nth(6).innerText(),/20–40 min/);
 assert.match(await page.locator('.rpe-guide').innerText(),/geen trainingsdoelen of vaste grenzen/);
 for(const width of [320,360,390,430,768]){await page.setViewportSize({width,height:844});assert.ok(await page.locator('.rpe-reference').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'RPE width '+width);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Page width '+width);}
 await page.setViewportSize({width:390,height:844});
 console.log('PASS restored 10 RPE levels, talk and duration guidance; no overflow at five widths');

 await page.goto(beta+'?wu=WU25');
 assert.equal(await page.locator('.ride-step').count(),await page.evaluate('LIBRARY.find(p=>p.id==="WU25").blocks.length'));
 assert.match(await page.locator('.ride-steps').innerText(),/Trapfrequentie/);
 assert.doesNotMatch(await page.locator('.ride-steps').innerText(),/% FTP/);
 assert.match(await page.locator('.ride-steps').innerText(),/RPE/);
 await page.locator('nav [data-act=more]').click();
 assert.equal(await page.evaluate('COACH_TIPS.length'),20);
 assert.equal(await page.evaluate('new Set(COACH_TIPS.map(t=>t[0])).size'),20);
 console.log('PASS readable blocks without FTP, cadence restored, 20 contextual coach tips');

 await page.goto(beta+'?wu=WU31');
 assert.match(await page.locator('main').innerText(),/Beheerste krachtoverbrenging/);
 assert.doesNotMatch(await page.locator('main').innerText(),/Gecontroleerde pedaalkracht|gecontroleerde pedaaldruk/);
 assert.equal(await page.evaluate('Object.keys(LIBRARY_COPY).length'),42);
 for(const id of await page.evaluate('LIBRARY.map(p=>p.id)')){
   await page.goto(beta+'?wu='+id);
   assert.ok(await page.locator('.ride-step').count()>0,id);
   assert.doesNotMatch(await page.locator('main').innerText(),/Voorlopige referentiedosering|Kandidaat voor praktijktest|Alpha 3|bevestigde positieve respons/,id);
 }
 assert.match(await page.evaluate(()=>coachLanguage('Je reactie op short is nog onbekend.')),/korte stevige inspanning/);
 assert.match(await page.evaluate(()=>coachLanguage('Onvoldoende bekende hersteltijd voor tempo')),/tempoblok/);
 for(const k of ['short','long','sprint','tempo','cadence','torque'])assert.doesNotMatch(await page.evaluate(k=>coachLanguage('Onvoldoende bekende hersteltijd voor '+k),k),new RegExp('\\b'+k+'
 console.log('PASS all 42 library detail screens, natural Dutch wording and dynamic warnings');
 await page.locator('nav [data-act=profile]').click();
 await page.locator('#file').setInputFiles({name:'synthetic-production-profile.json',mimeType:'application/json',buffer:Buffer.from(profileRaw)});
 await page.waitForFunction('P.ftp==="280"');
 assert.equal(await page.evaluate('P.favorite'),'WU02');assert.deepEqual(await page.evaluate('P.testedIds'),['WU27']);
 await page.locator('.quick-card [data-key=ftp]').fill('275');await page.locator('.quick-card [data-key=ftp]').dispatchEvent('change');
 const saved=await page.evaluate(k=>localStorage.getItem(k),key);assert.equal(JSON.parse(saved).ftp,'275');assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),profileRaw);
 console.log('PASS explicit profile import and beta-only changes');
 await page.goto(beta+'?wu=WU40');assert.equal(await page.evaluate('libraryId'),'WU40');assert.match(await page.locator('main h1').innerText(),/Long Time Trial/);assert.equal(await page.locator('[data-choose-protocol]').count(),3);
 await page.locator('[data-share-protocol=WU40]').click();await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('?wu=WU40'));
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Opdracht: test het originele protocol/);
 await page.locator('[data-protocol-mode=training]').click();await page.locator('[data-act=calculate]').click();assert.equal(await page.evaluate('result.total'),1500);assert.equal(await page.evaluate('result.manualMode'),'training');
 assert.deepEqual(await page.evaluate('result.blocks.map(({sec,rpe,lo,hi,desc})=>[sec,rpe,lo,hi,desc])'),await page.evaluate('LIBRARY.find(p=>p.id==="WU40").blocks.map(({sec,rpe,lo,hi,desc})=>[sec,rpe,lo,hi,desc])'));

 assert.ok(await page.locator('.execution-card').isVisible());
 assert.match(await page.evaluate(()=>compactAttention({manualRef:true,warnings:['Testwaarschuwing'],recipeStatus:'adapted'})),/Testwaarschuwing/);
 assert.match(await page.evaluate(()=>compactAttention({manualRef:false,review:['Testadvies']})),/Testadvies/);
 assert.equal(await page.locator('.ride-step').count(),await page.evaluate('result.blocks.length'));
 assert.equal(await page.locator('.coach-tip').count(),1);
 assert.equal(await page.locator('.coach-tip').getAttribute('data-tip'),'training');
 await page.locator('[data-workout-view=expanded]').click();
 assert.ok(await page.getByRole('heading',{name:'Waarom deze warming-up?'}).isVisible());
 await page.locator('[data-workout-view=compact]').click();
 assert.equal(await page.getByRole('heading',{name:'Waarom deze warming-up?'}).count(),0);
 assert.ok(await page.getByRole('heading',{name:'Na de warming-up'}).isVisible());
 await page.evaluate(()=>{D.raceTime='13:00';D.call='12:53';D.transfer='2';render()});
 assert.ok(await page.locator('[data-act=copyplan]').isVisible());
 await page.locator('[data-act=copyplan]').click();
 await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Begin warming-up:'));
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Oproeptijd: 12:53/);
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/12:\d\d/);
 for(const width of [320,360,390,430,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Execution width '+width);}
 await page.setViewportSize({width:390,height:844});
 console.log('PASS compact/expanded execution, context tip, real clipboard clock plan, five widths');
 console.log('PASS coach link, real clipboard, original WU40 training protocol');
 await page.locator('nav [data-act=home]').click();await page.locator('.andre-home-avatar').waitFor();await page.waitForFunction(()=>document.querySelector('.andre-home-avatar').naturalWidth>0);
 const prefix='cx-warmup:'+beta+':';assert.ok(await page.evaluate(async name=>(await caches.keys()).includes(name),prefix+'6.0-beta1.3-pwa1'));
 revision=2;await page.evaluate(async()=>{let r=await navigator.serviceWorker.getRegistration();await r.update();});
 await page.waitForFunction(async({prefix,prodCache})=>{let k=await caches.keys();return k.includes(prefix+'6.0-beta1.3-pwa2-test')&&!k.includes(prefix+'6.0-beta1.3-pwa1')&&k.includes(prodCache);},{prefix,prodCache});
 await page.reload();assert.match(await page.locator('.version').innerText(),/UPDATE TEST/);assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),saved);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),profileRaw);
 console.log('PASS real service worker update, beta profile retained, production cache and profile retained');
 await ctx.setOffline(true);await page.goto(beta+'?wu=WU40');assert.equal(await page.evaluate('libraryId'),'WU40');assert.equal(await page.evaluate('P.ftp'),'275');
 for(const n of ['Coach_Andre_Home_Armen_Over_Elkaar.png','Coach_Andre_Coachtip_Open_Hand.png','Coach_Andre_Feedback_Duim_Omhoog.png','am-wu-192.png','am-wu-512.png','am-wu-maskable-512.png','am-wu-apple-touch.png'])assert.ok(await page.evaluate(async n=>{let r=await fetch(n);return r.ok&&(await r.blob()).size>0;},n),n);
 await page.locator('nav [data-act=home]').click();await page.waitForFunction(()=>document.querySelector('.andre-home-avatar')?.naturalWidth>0);
 assert.deepEqual(errors,[]);
 console.log('PASS offline restart and offline coach deep link, all avatars and icons, no JS errors');
}finally{await ctx?.close();await b?.close();server.close();}
));
 console.log('PASS all 42 library detail screens, natural Dutch wording and dynamic warnings');
 await page.locator('nav [data-act=profile]').click();
 await page.locator('#file').setInputFiles({name:'synthetic-production-profile.json',mimeType:'application/json',buffer:Buffer.from(profileRaw)});
 await page.waitForFunction('P.ftp==="280"');
 assert.equal(await page.evaluate('P.favorite'),'WU02');assert.deepEqual(await page.evaluate('P.testedIds'),['WU27']);
 await page.locator('.quick-card [data-key=ftp]').fill('275');await page.locator('.quick-card [data-key=ftp]').dispatchEvent('change');
 const saved=await page.evaluate(k=>localStorage.getItem(k),key);assert.equal(JSON.parse(saved).ftp,'275');assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),profileRaw);
 console.log('PASS explicit profile import and beta-only changes');
 await page.goto(beta+'?wu=WU40');assert.equal(await page.evaluate('libraryId'),'WU40');assert.match(await page.locator('main h1').innerText(),/Long Time Trial/);assert.equal(await page.locator('[data-choose-protocol]').count(),3);
 await page.locator('[data-share-protocol=WU40]').click();await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('?wu=WU40'));
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Opdracht: test het originele protocol/);
 await page.locator('[data-protocol-mode=training]').click();await page.locator('[data-act=calculate]').click();assert.equal(await page.evaluate('result.total'),1500);assert.equal(await page.evaluate('result.manualMode'),'training');
 assert.deepEqual(await page.evaluate('result.blocks.map(({sec,rpe,lo,hi,desc})=>[sec,rpe,lo,hi,desc])'),await page.evaluate('LIBRARY.find(p=>p.id==="WU40").blocks.map(({sec,rpe,lo,hi,desc})=>[sec,rpe,lo,hi,desc])'));

 assert.ok(await page.locator('.execution-card').isVisible());
 assert.match(await page.evaluate(()=>compactAttention({manualRef:true,warnings:['Testwaarschuwing'],recipeStatus:'adapted'})),/Testwaarschuwing/);
 assert.match(await page.evaluate(()=>compactAttention({manualRef:false,review:['Testadvies']})),/Testadvies/);
 assert.equal(await page.locator('.ride-step').count(),await page.evaluate('result.blocks.length'));
 assert.equal(await page.locator('.coach-tip').count(),1);
 assert.equal(await page.locator('.coach-tip').getAttribute('data-tip'),'training');
 await page.locator('[data-workout-view=expanded]').click();
 assert.ok(await page.getByRole('heading',{name:'Waarom deze warming-up?'}).isVisible());
 await page.locator('[data-workout-view=compact]').click();
 assert.equal(await page.getByRole('heading',{name:'Waarom deze warming-up?'}).count(),0);
 assert.ok(await page.getByRole('heading',{name:'Na de warming-up'}).isVisible());
 await page.evaluate(()=>{D.raceTime='13:00';D.call='12:53';D.transfer='2';render()});
 assert.ok(await page.locator('[data-act=copyplan]').isVisible());
 await page.locator('[data-act=copyplan]').click();
 await page.waitForFunction(async()=> (await navigator.clipboard.readText()).includes('Begin warming-up:'));
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/Oproeptijd: 12:53/);
 assert.match(await page.evaluate(()=>navigator.clipboard.readText()),/12:\d\d/);
 for(const width of [320,360,390,430,768]){await page.setViewportSize({width,height:844});assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'Execution width '+width);}
 await page.setViewportSize({width:390,height:844});
 console.log('PASS compact/expanded execution, context tip, real clipboard clock plan, five widths');
 console.log('PASS coach link, real clipboard, original WU40 training protocol');
 await page.locator('nav [data-act=home]').click();await page.locator('.andre-home-avatar').waitFor();await page.waitForFunction(()=>document.querySelector('.andre-home-avatar').naturalWidth>0);
 const prefix='cx-warmup:'+beta+':';assert.ok(await page.evaluate(async name=>(await caches.keys()).includes(name),prefix+'6.0-beta1.3-pwa1'));
 revision=2;await page.evaluate(async()=>{let r=await navigator.serviceWorker.getRegistration();await r.update();});
 await page.waitForFunction(async({prefix,prodCache})=>{let k=await caches.keys();return k.includes(prefix+'6.0-beta1.3-pwa2-test')&&!k.includes(prefix+'6.0-beta1.3-pwa1')&&k.includes(prodCache);},{prefix,prodCache});
 await page.reload();assert.match(await page.locator('.version').innerText(),/UPDATE TEST/);assert.equal(await page.evaluate(k=>localStorage.getItem(k),key),saved);
 assert.equal(await page.evaluate(k=>localStorage.getItem(k),oldKey),profileRaw);
 console.log('PASS real service worker update, beta profile retained, production cache and profile retained');
 await ctx.setOffline(true);await page.goto(beta+'?wu=WU40');assert.equal(await page.evaluate('libraryId'),'WU40');assert.equal(await page.evaluate('P.ftp'),'275');
 for(const n of ['Coach_Andre_Home_Armen_Over_Elkaar.png','Coach_Andre_Coachtip_Open_Hand.png','Coach_Andre_Feedback_Duim_Omhoog.png','am-wu-192.png','am-wu-512.png','am-wu-maskable-512.png','am-wu-apple-touch.png'])assert.ok(await page.evaluate(async n=>{let r=await fetch(n);return r.ok&&(await r.blob()).size>0;},n),n);
 await page.locator('nav [data-act=home]').click();await page.waitForFunction(()=>document.querySelector('.andre-home-avatar')?.naturalWidth>0);
 assert.deepEqual(errors,[]);
 console.log('PASS offline restart and offline coach deep link, all avatars and icons, no JS errors');
}finally{await ctx?.close();await b?.close();server.close();}
