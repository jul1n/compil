import fs from 'node:fs/promises';
import crypto from 'node:crypto';
const root='research/ieg/';
const brands=JSON.parse(await fs.readFile(root+'brands.json','utf8')).filter(o=>o.category!=='eBon');
let index=0,downloaded=0,failed=[];
async function worker(){while(index<brands.length){const b=brands[index++];b.file=crypto.createHash('sha256').update(b.url).digest('hex').slice(0,20)+'.html';try{await fs.access(root+b.file);continue}catch{}try{const r=await fetch(b.url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(r.status);await fs.writeFile(root+b.file,await r.text());downloaded++}catch(e){failed.push({merchant:b.merchant,url:b.url,error:e.message})}}}
await Promise.all(Array.from({length:6},worker));
await fs.writeFile(root+'jobs.json',JSON.stringify(brands));
console.log(JSON.stringify({downloaded,failed}));
