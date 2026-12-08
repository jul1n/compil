import fs from 'node:fs/promises';
const root='research/maaf/';
const jobs=JSON.parse(await fs.readFile(root+'jobs.json','utf8'));
let index=0,downloaded=0,failed=[];
async function worker(){while(index<jobs.length){const job=jobs[index++];try{await fs.access(root+job.file);continue}catch{}try{const r=await fetch(job.url,{signal:AbortSignal.timeout(25000)});if(!r.ok)throw Error(r.status);await fs.writeFile(root+job.file,await r.text());downloaded++}catch(e){failed.push({merchant:job.merchant,url:job.url,error:e.message})}}}
await Promise.all(Array.from({length:5},worker));
console.log(JSON.stringify({downloaded,failed}));
