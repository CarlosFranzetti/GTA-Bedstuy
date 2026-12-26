// SWARM_SMALL=1 scripts/swarm-render.sh node scripts/dev/radiodeck/check.mjs <built dir> [sheet.jpg]
// Desktop and emulated phone, a stub database kept in this server (so a fresh browser is "another device"), then no database.
import {createRequire} from 'module'; const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'); import http from 'http'; import fs from 'fs'; import {execFileSync} from 'child_process';
const d=process.argv[2], sheet=process.argv[3], shots=d+'/../shots'; fs.mkdirSync(shots,{recursive:true});
const CSP="default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; font-src data: https://fonts.gstatic.com; img-src data: blob:; media-src data: blob:; connect-src 'self' data: blob:";
let DB={marks:{},options:{}};
const sv=http.createServer((q,r)=>{if(q.url.startsWith('/__db')){let b='';q.on('data',c=>b+=c);q.on('end',()=>{const [,,c,id]=q.url.split('/');if(q.method==='PUT')DB[c][id]=JSON.parse(b);r.end(JSON.stringify(Object.values(DB[c]??{})))});return}
 const f=d+(q.url==='/'?'/index.html':decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.json')?'application/json':'audio/mpeg','content-security-policy':CSP});r.end(b)})}).listen(4978);
const STUB=()=>{window.claude={use:async n=>n!=='db'?null:{doc:p=>({set:async v=>{await fetch('/__db/'+p,{method:'PUT',body:JSON.stringify(v)})}}),collection:c=>({limit:()=>({onSnapshot:(f)=>{fetch('/__db/'+c).then(r=>r.json()).then(a=>f({docs:a.map(x=>({data:()=>x})),metadata:{fromCache:false}}))}})})}}};
const b=await chromium.launch(),errs=[];let bad=0;
const ok=(label,v)=>{console.log(v?'ok  ':'FAIL',label);if(!v)bad++};
const SIZES={desk:{viewport:{width:1280,height:860},colorScheme:'light'},phone:{viewport:{width:390,height:844},hasTouch:true,isMobile:true,deviceScaleFactor:2,colorScheme:'dark'}};
async function open(n,stub=true){const ctx=await b.newContext({...SIZES[n],permissions:['clipboard-read','clipboard-write']});if(stub)await ctx.addInitScript(STUB);const p=await ctx.newPage();p.on('pageerror',e=>errs.push(n+' '+e));p.on('console',m=>{if(m.type()==='error'&&!/fonts\.g|Failed to load resource/.test(m.text()))errs.push(n+' '+m.text().slice(0,300))});await p.goto('http://localhost:4978/');await p.waitForSelector('#tabs button');await p.waitForTimeout(500);return p}
const tab=(p,t)=>p.click(`#tabs [data-t="${t}"]`);
const small=p=>p.evaluate(()=>[...document.querySelectorAll('button,summary,a.go,input[type=range],textarea')].filter(e=>e.offsetParent&&(e.offsetHeight<44||e.offsetWidth<44)).map(e=>(e.textContent||e.id).slice(0,20)).slice(0,5));
const playing=async p=>{await p.waitForTimeout(1500);return p.evaluate(()=>{const a=document.getElementById('snd');return !a.paused&&a.currentTime>0.2})};
const pics=[];const shot=async(p,n)=>{await p.waitForTimeout(400);await p.screenshot({path:`${shots}/${n}.png`});pics.push(`${shots}/${n}.png`)};
for(const n of ['desk','phone']){DB={marks:{},options:{}};const p=await open(n);
 await shot(p,n+'-new');
 ok(n+' opens on what is new, 15 show cards',await p.locator('#tabs [data-t="New"]').count()===1&&await p.locator('.card[id^="c-theme"]').count()===15);
 ok(n+' every effect and sting has a row',await p.locator('.fxrow').count()===24);
 await p.locator('.card[id^="c-theme"] [data-play]').first().click();ok(n+' a whole-show sample plays',await playing(p));
 await p.locator('.fxrow [data-play]').last().click();ok(n+' an effect plays',await playing(p));
 await p.locator('.card[id^="c-theme"] [data-vote="up"]').first().click();
 {const s=await small(p),w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(`${n} New: tap targets 44 px ${JSON.stringify(s)}, sideways overflow ${w}`,!s.length&&w<=0)}
 await tab(p,'Radio');await shot(p,n+'-radio');
 for(const t of ['Radio','Shows','Voices','Your mix','Choices']){await tab(p,t);
  if(t!=='Radio')await shot(p,n+'-'+t.replace(' ',''));
  const s=await small(p),w=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);ok(`${n} ${t}: tap targets 44 px ${JSON.stringify(s)}, sideways overflow ${w}`,!s.length&&w<=0)}
 await tab(p,'Radio');
 ok(n+' 15 stations on the dial',await p.locator('.dial button').count()===15);
 await p.click('[data-tune="talk"]');await p.click('#onair');ok(n+' WBSY Talk plays',await playing(p));await p.click('#nx');ok(n+' next plays',await playing(p));await shot(p,n+'-talk');
 await p.click('[data-tune="boogie"]');await p.click('#station ~ .card [data-play]');ok(n+' announcer clip plays',await playing(p));
 ok(n+' open button address',(await p.getAttribute('#station a.go','href')).endsWith('/radio?station=boogie'));
 await p.click('#station [data-vote="up"]');await p.fill('#station textarea','check note on the station');await p.click('[data-opt="station:boogie"][data-value="drop"]');
 ok(n+' note survives a redraw',await p.inputValue('#station textarea')==='check note on the station');
 await tab(p,'Shows');await p.locator('.card [data-play]').first().click();ok(n+' a show plays',await playing(p));await p.locator('[data-vote="down"]').first().click();
 await p.click('[data-sg="title"]');await p.click('.card [data-play]');ok(n+' title music plays',await playing(p));
 await tab(p,'Voices');const card=p.locator('.card',{hasText:'Candace Prowse'});await card.locator('[data-value="C2"]').click();await card.locator('.vo [data-play]').nth(1).click();ok(n+' a voice sample plays',await playing(p));await shot(p,n+'-voice');
 await tab(p,'Your mix');await p.click('[data-opt="talk"][data-value="less"]');await p.click('[data-opt="balance"][data-value="talky"]');await p.click('[data-opt="topic:ai"][data-value="more"]');await p.click('[data-move="wnyc"][data-to="0"]');
 await p.fill('#vol','35');await p.waitForTimeout(1500);ok(n+' says Saved: '+await p.textContent('#saved'),await p.textContent('#saved')==='Saved');
 ok(n+' database has marks and options',Object.keys(DB.marks).length>=2&&Object.keys(DB.options).length>=8);
 const check=async(q,w)=>{await tab(q,'Your mix');ok(w+' talk, balance, topic kept',await q.locator('[data-opt="talk"][data-value="less"][aria-pressed=true]').count()===1&&await q.locator('[data-opt="balance"][data-value="talky"][aria-pressed=true]').count()===1&&await q.locator('[data-opt="topic:ai"][data-value="more"][aria-pressed=true]').count()===1);
  ok(w+' order kept',(await q.locator('.order li').first().textContent()).includes('WNYC'));ok(w+' volume kept',await q.inputValue('#vol')==='35');
  await tab(q,'Voices');ok(w+' voice kept',await q.locator('[data-value="C2"][aria-pressed=true]').count()===1);
  await tab(q,'Radio');ok(w+' last station, vote, note, keep/drop kept',(await q.textContent('#station h3')).includes('Soulection')&&await q.locator('#station [data-vote="up"][aria-pressed=true]').count()===1&&await q.inputValue('#station textarea')==='check note on the station'&&await q.locator('[data-value="drop"][aria-pressed=true]').count()===1)};
 await p.reload();await p.waitForSelector('#tabs button');await p.waitForTimeout(600);await check(p,n+' after reload:');
 const other=await open(n==='desk'?'phone':'desk');await check(other,n+' saved, seen on a second device:');await other.context().close();
 await tab(p,'Choices');const sum=await p.textContent('#sum');ok(n+' summary lists the choices',['Soulection: Drop','Announcers: Less often','Candace Prowse: Retake C2','check note on the station','- AI'].every(x=>sum.includes(x)));
 await p.click('#copy');await p.waitForTimeout(300);ok(n+' copy as text',(await p.evaluate(()=>navigator.clipboard.readText()))===await p.evaluate(()=>document.getElementById('sum').textContent));
 await shot(p,n+'-summary');fs.writeFileSync(`${shots}/db-${n}.json`,JSON.stringify(DB));await p.context().close();
 // no database at all
 const q=await open(n,false);ok(n+' offline says so: '+await q.textContent('#saved'),(await q.textContent('#saved')).includes('not saved online'));
 await tab(q,'Radio');await q.click('#station [data-vote="up"]');await q.reload();await q.waitForSelector('#tabs button');await tab(q,'Radio');ok(n+' offline vote survives reload on this device',await q.locator('#station [data-vote="up"][aria-pressed=true]').count()===1);await q.context().close()}
console.log('page errors',errs,'failures',bad);await b.close();sv.close();
if(sheet)execFileSync('python3',['-c',`
import sys
from PIL import Image
a=sys.argv[2:]
def row(n,w,names):
    ims=[Image.open(f) for f in names]; ims=[i.resize((w,round(i.height*w/i.width))) for i in ims]
    r=Image.new('RGB',(w*len(ims)+8*(len(ims)-1),ims[0].height),'white')
    for k,i in enumerate(ims): r.paste(i,(k*(w+8),0))
    return r
def pick(s): return [next(f for f in a if f.endswith('/'+x+'.png')) for x in s]
rows=[row('p',390,pick(['phone-new','phone-radio','phone-talk','phone-voice','phone-Yourmix','phone-summary'])),row('d',660,pick(['desk-new','desk-radio','desk-Shows','desk-Voices']))]
S=Image.new('RGB',(max(r.width for r in rows),sum(r.height for r in rows)+8),'white');y=0
for r in rows: S.paste(r,(0,y)); y+=r.height+8
S.save(sys.argv[1],quality=82)`,sheet,...pics]);
process.exit(bad||errs.length?1:0);
