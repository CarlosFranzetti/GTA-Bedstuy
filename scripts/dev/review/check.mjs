import {createRequire} from 'module'; const {chromium}=createRequire(import.meta.url)('/opt/node-tools/node_modules/playwright'); import http from 'http'; import fs from 'fs';
const d=process.argv[2]; const sv=http.createServer((q,r)=>{const f=d+(q.url==='/'?'/index.html':decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{r.writeHead(e?404:200,{'content-type':f.endsWith('html')?'text/html':'application/octet-stream'});r.end(b)})}).listen(4977);
const b=await chromium.launch(),errs=[];
for(const [n,w,h] of [['desk',1280,860],['phone',390,844]]){const p=await b.newPage({viewport:{width:w,height:h}});p.on('pageerror',e=>errs.push(String(e)));await p.goto('http://localhost:4977/');
 await p.click('text=/^Maps/');await p.waitForTimeout(700);await p.screenshot({path:`${d}/../map-${n}.png`});
 await p.keyboard.press('ArrowRight');await p.waitForTimeout(500);await p.screenshot({path:`${d}/../map2-${n}.png`});
 await p.locator('.pin[title="Pistachio Arms"]').click();await p.waitForTimeout(500);console.log(n,await p.textContent('#title'),await p.textContent('#sub'),await p.evaluate(()=>document.documentElement.scrollWidth));await p.screenshot({path:`${d}/../loc-${n}.png`});
 if(await p.locator('text=/^Story [0-9]/').count()){await p.locator('text=/^Story [0-9]/').click();await p.waitForTimeout(300);await p.screenshot({path:`${d}/../story-${n}.png`})}}
console.log('errors',errs);await b.close();sv.close();
