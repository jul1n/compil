import fs from 'node:fs/promises';
import vm from 'node:vm';
const context=vm.createContext({});
vm.runInContext(await fs.readFile('dist/corner-data.js','utf8'),context);
const offers=vm.runInContext('cornerCatalogue',context);
const norm=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]/g,'');
const found={},missing=[];
await fs.mkdir('dist/assets/merchants',{recursive:true});
// The public BoursoBank page uses these CDN product pictograms (_9_200x200.svg).
// Request only static pictograms; no banking endpoint, cookie or credential is used.
let index=0;
async function worker(){
  while(index<offers.length){
    const o=offers[index++],key=norm(o.merchant),id=o.id.slice(7);
    if(found[key])continue;
    let ok=false;
    for(const prefix of ['products','pendingproducts']){
      const source=`https://cdn.brsimg.com/bshop-img/${prefix}_${id}_9_200x200.svg`;
      try{
        const r=await fetch(source,{signal:AbortSignal.timeout(15000)});
        if(!r.ok)continue;
        const body=await r.text();
        if(!body.includes('<svg')||/<script|<foreignObject|\son[a-z]+\s*=/i.test(body))continue;
        const path=`assets/merchants/${key}.svg`;
        await fs.writeFile('dist/'+path,body);
        found[key]={path,source};ok=true;break;
      }catch{}
    }
    if(!ok)missing.push(o.merchant);
  }
}
await Promise.all(Array.from({length:6},worker));
await fs.writeFile('dist/merchant-logos.js','const merchantLogos = '+JSON.stringify(found,null,2)+';\n');
console.log(JSON.stringify({logos:Object.keys(found).length,missing:[...new Set(missing)].filter(n=>!found[norm(n)])}));
