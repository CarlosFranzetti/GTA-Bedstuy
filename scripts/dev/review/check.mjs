// SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/review/check.mjs <built deck dir> [only=viewer|cards]
// Opens the built deck on a desktop and a phone size, saves pictures next to the dir (<dir>/../shots) and reports page errors.
import {createRequire} from 'module'; const {chromium,devices}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'); import http from 'http'; import fs from 'fs';
const d=process.argv[2], only=process.argv[3], shots=d+'/../shots'; fs.mkdirSync(shots,{recursive:true});
// roughly the rules of the published page: own files only, no eval
const CSP="default-src 'none'; script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src 'self' data: blob:; media-src data: blob:; connect-src 'self' data: blob:; worker-src blob:";
const TYPE={html:'text/html',js:'text/javascript',json:'application/json'};
const sv=http.createServer((q,r)=>{const f=d+(q.url==='/'?'/index.html':decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':TYPE[f.split('.').pop()]??'application/octet-stream','content-security-policy':CSP});r.end(b)})}).listen(4977);
const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),errs=[];
const SIZES=[['desk',{viewport:{width:1280,height:860}}],['phone',{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2}]];
/** one model of each kind: [name, tab, card title] */
const MODELS=[['open','Vehicles','Eighties sedan'],['car','Vehicles','Sedan'],['cast','People','Pedro Martinez'],['street','People','Sixty people as the street mixes them'],['place','Buildings','Pistachio Arms'],['loc','Locations','St. Osric\'s Church'],['object','Objects','Traffic signal'],['tree','Objects','London plane']].filter(m=>!process.env.KINDS||process.env.KINDS.split(',').includes(m[0]));
process.on('uncaughtException',e=>{console.log('errors',errs,String(e));process.exit(1)});
for(const [n,opts] of SIZES){const p=await b.newPage(opts);p.on('pageerror',e=>errs.push(n+' '+e));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|Failed to load resource/.test(m.text()))errs.push(n+' '+m.text().slice(0,300))});
 await p.goto('http://localhost:4977/');const t=Date.now();await p.waitForFunction(()=>document.querySelector('.card .pic img')?.naturalWidth>0);console.log(n,'first picture after',Date.now()-t,'ms');
 const shot=async s=>{await p.waitForTimeout(500);await p.screenshot({path:`${shots}/${s}-${n}.png`})};
 const openCard=async(tab,title)=>{await p.evaluate(()=>scrollTo(0,0));const d=p.locator(`#sections details[data-k="${tab}"]`);if(!await d.evaluate(e=>e.open))await d.locator('summary').click();await d.locator('.grid button').filter({hasText:new RegExp('^'+title.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'$')}).first().click();await p.waitForTimeout(400)};
 const left=()=>p.textContent('#left');
 if(only!=='viewer'){
  await shot('1-first');console.log(n,await left(),'| page width',await p.evaluate(()=>document.documentElement.scrollWidth));
  const id0=await p.evaluate(()=>localStorage.getItem('deck.at'));await p.click('#up');await p.waitForTimeout(900);console.log(n,'after a yes:',await left(),id0,'->',await p.evaluate(()=>localStorage.getItem('deck.at')));
  await p.click('#say');await p.fill('#note','check note');await shot('2-note');await p.click('#next');await p.waitForTimeout(700);console.log(n,'after a note:',await left());
  await p.evaluate(()=>{const t=document.getElementById('track');t.scrollLeft+=t.clientWidth});await p.waitForTimeout(700);console.log(n,'after a swipe:',await p.evaluate(()=>localStorage.getItem('deck.at')));
  for(let i=0;i<60&&!(await p.locator('.card').nth(await p.evaluate(()=>Math.round(document.getElementById('track').scrollLeft/document.getElementById('track').clientWidth))).getAttribute('data-id')).startsWith('eleven');i++){await p.click('#next');await p.waitForTimeout(450)}
  await shot('3-voice');const c=p.locator('.card[data-id^=eleven]').first();await c.locator('.play').click();await p.waitForTimeout(900);console.log(n,'voice plays',await c.locator('audio').evaluate(a=>`paused ${a.paused}, at ${a.currentTime.toFixed(2)} of ${a.duration.toFixed(1)}`));await c.locator('.play').click();
  for(const x of ['opencar:fairheaven80','real:street1','real:Male_Adult_04','real:Male_Child_02','opencar:dents','tutor2:phone']){await p.evaluate(id=>{const t=document.getElementById('track');t.classList.remove('go');t.scrollLeft=[...t.children].findIndex(c=>c.dataset.id===id)*t.clientWidth},x);await p.waitForTimeout(500);await shot('4-'+x.replace(':','-'))}
  await p.locator('main').scrollIntoViewIfNeeded();await p.evaluate(()=>document.querySelector('main').scrollIntoView());await shot('5-sections');
  await p.locator('#sections details[data-k=Vehicles] summary').click();await p.waitForTimeout(500);await p.evaluate(()=>document.querySelector('[data-k=Vehicles]').scrollIntoView());await shot('6-grid');
  await p.locator('#closed summary').click();await p.evaluate(()=>document.querySelector('#closed').scrollIntoView());await shot('7-decided');
  await openCard('Maps','Around your block');await shot('8-map');await p.locator('[data-id="'+await p.evaluate(()=>document.querySelector('#track').children[Math.round(document.querySelector('#track').scrollLeft/document.querySelector('#track').clientWidth)].dataset.id)+'"] .pin[title="Pistachio Arms"]').click();await p.waitForTimeout(600);console.log(n,'pin opens',await p.textContent('#what'));await shot('9-loc');
  await openCard('Story',await p.evaluate(()=>{const d=document.querySelector('[data-k=Story]');d.open=true;return new Promise(r=>setTimeout(()=>r(d.querySelector('.grid button').textContent),100))}));await shot('10-story');
  await openCard('Ads',await p.evaluate(()=>{const d=document.querySelector('[data-k=Ads]');d.open=true;return new Promise(r=>setTimeout(()=>r(d.querySelector('.grid button').textContent),100))}));await shot('11-ad');
  await p.click('#new');await p.waitForTimeout(400);for(let i=0;i<120&&await p.locator('#end').isHidden();i++){await p.keyboard.press('ArrowUp');await p.waitForTimeout(420)}await shot('12-end');console.log(n,'at the end:',await left(),await p.textContent('#end h2'));
  console.log(n,'small buttons',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,summary')].filter(e=>!e.classList.contains('pin')&&e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<36)).map(e=>e.id||e.textContent.slice(0,20)).slice(0,5))));if(await p.isVisible('#new'))await p.click('#new')}
 if(only!=='cards')for(const [k,tab,title] of MODELS){
  await openCard(tab,title);await shot(k+'-card');const t0=Date.now();await p.locator('.card').nth(await p.evaluate(()=>{const t=document.getElementById('track');return Math.round(t.scrollLeft/t.clientWidth)})).locator('.turn').click();
  await p.waitForSelector('#viewer[data-ready]',{timeout:60000,state:'attached'});
  const tris=()=>p.getAttribute('#vtris','data-n');console.log(n,k,'built in',Date.now()-t0,'ms, triangles',await tris(),(await p.textContent('#vsound')).slice(0,90));await shot(k);
  for(const sw of ['turn','textures','wire','night']){await p.click(`[data-sw=${sw}]`);await shot(`${k}-${sw}`);if(sw!=='turn')await p.click(`[data-sw=${sw}]`)}
  // turn and zoom by hand: the picture must change
  const pic=()=>p.evaluate(()=>document.getElementById('v3d').toDataURL().length+':'+document.getElementById('v3d').toDataURL().slice(-60));
  const before=await pic();await p.focus('#v3d');await p.keyboard.press('ArrowLeft');await p.keyboard.press('ArrowLeft');await p.keyboard.press('+');await p.waitForTimeout(600);const keyed=await pic();
  const box=await p.locator('#v3d').boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();await p.mouse.move(box.x+box.width/2+90,box.y+box.height/2+10,{steps:5});await p.mouse.up();await p.mouse.wheel(0,-300);await p.waitForTimeout(600);
  console.log(n,k,'keys turn it',before!==keyed,'drag and wheel turn it',keyed!==await pic());await shot(k+'-turned');await p.click('#vreset');
  if(await p.locator('#vpicks select').count()){const s=p.locator('#vpicks select').last();const v=await s.locator('option').nth(1).getAttribute('value');await p.evaluate(()=>delete document.getElementById('viewer').dataset.ready);await s.selectOption(v);await p.waitForSelector('#viewer[data-ready]',{timeout:180000});await shot(k+'-pick')}
  if(await p.locator('.vplay').count()){await p.click('.vplay');await p.waitForTimeout(1500);console.log(n,k,'voice plays',await p.evaluate(()=>{const a=document.querySelector('#viewer audio');return `paused ${a.paused}, at ${a.currentTime.toFixed(2)} of ${a.duration.toFixed(1)} s`}));await p.click('[data-sw=voice]');console.log(n,k,'voice off disables',await p.locator('.vplay').isDisabled(),'and stops',await p.evaluate(()=>document.querySelector('#viewer audio').paused));await p.click('[data-sw=voice]')}
  await p.click('#vtexbtn');await p.waitForTimeout(600);const nt=await p.locator('.vthumb').count();console.log(n,k,'textures',nt,(await p.locator('.vthumb span').allTextContents()).slice(0,8).join(' | '));await shot(k+'-thumbs');
  if(nt){await p.locator('.vthumb').first().click();await shot(k+'-big');const z0=await p.getAttribute('#vbig','data-zoom');await p.locator('#vbigbox button[aria-label="Zoom in"]').click();await p.locator('#vbigbox button[aria-label="Zoom in"]').click();console.log(n,k,'texture zoom',z0,'->',await p.getAttribute('#vbig','data-zoom'));await shot(k+'-big2');await p.click('#vbigbox button:has-text("Back")')}
  // the vote made here is the card's own vote
  await p.click('#vup');await p.fill('#vnote','check note '+k);await p.keyboard.press('Escape').catch(()=>{});await p.click('#vclose').catch(()=>{});await p.waitForTimeout(300);
  console.log(n,k,'card shows vote',await p.getAttribute('#up','aria-pressed'),await p.inputValue('#note'));
  console.log(n,k,'small buttons',JSON.stringify(await p.evaluate(()=>[...document.querySelectorAll('button,select')].filter(e=>!e.classList.contains('pin')&&e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<40)).map(e=>e.textContent.slice(0,20)).slice(0,5))))}
 await p.close()}
console.log('errors',errs);await b.close();sv.close();
