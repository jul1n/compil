import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const nodes={};
const node=s=>nodes[s]??={value:s==='#amount'?'100':s==='#category'?'all':s==='#sort'?'programs':'',innerHTML:'',textContent:'',style:{},classList:{toggle(){}},scrollIntoView(){}};
const c=vm.createContext({document:{querySelector:node},localStorage:{getItem(){return null}},console,Intl,Date,Map,Set,URL,setTimeout,crypto:globalThis.crypto});
const html=fs.readFileSync('dist/index.html','utf8');assert(!/offerform|emptyadd|data-add/.test(html+fs.readFileSync('dist/app.js','utf8')),'Adding offers must stay disabled');const scripts=[...html.matchAll(/<script src="([^"]+)"/g)].map(m=>m[1]);
for(const name of scripts)vm.runInContext(fs.readFileSync('dist/'+name,'utf8'),c,{filename:name});
const result=vm.runInContext(`(()=>{
 const must=(v,s)=>{if(!v)throw Error(s)};
 must(fortuneoCatalogue.length===100,'Fortuneo photo count');
 must(cornerCatalogue.length===186,'Corner count');
 must(maafCatalogue.length===200,'MAAF references count');
 must(iegVoucherCatalogue.length===116,'IEG observed voucher count');
 for(const o of allImportedOffers){must(o.merchant&&o.label&&safeURL(o.url),'Required fields');if(o.unit==='percent')must(Number.isFinite(o.value)&&o.value>0&&o.value<=100,'Percent range: '+o.merchant)}
 const find=(rows,name)=>rows.find(o=>norm(o.merchant)===norm(name));
 must(find(fortuneoCatalogue,'Parc de Branféré').value===13.9,'Decimal from photo');
 must(find(fortuneoCatalogue,"La Cité de l'Espace").value===6.7,'Second decimal from photo');
 must(gain(find(fortuneoCatalogue,'MK2'))===null,'Cinema price must not become savings');
 must(gain(find(cornerCatalogue,'IZI by EDF'))===null,'Maximum not guaranteed');
 const summary=iegCatalogue.find(o=>o.summary&&o.value);must(summary&&gain(summary)===null,'Summary must not become guaranteed savings');
 must(find(fortuneoCatalogue,'CinéChèque').label.startsWith('6,95'),'Fortuneo cinema price');
 document.querySelector('#q').value='Conforama';render();
 must(document.querySelector('#count').textContent.startsWith('1 enseigne'),'Single merchant group');
 for(const name of ['The Corner','MAAF Privilèges','Avantages IEG'])must(document.querySelector('#cards').innerHTML.includes(name),'Missing partnership '+name);
 document.querySelector('#q').value='Parc Spirou';render();must(document.querySelector('#cards').innerHTML.includes('-18%')&&document.querySelector('#cards').innerHTML.includes('-9%'),'Different programme rates preserved');
 document.querySelector('#q').value='';render();must((document.querySelector('#cards').innerHTML.match(/<article /g)||[]).length===60,'Initial pagination');
 document.querySelector('#more').onclick();must((document.querySelector('#cards').innerHTML.match(/<article /g)||[]).length===120,'More pagination');
 document.querySelector('#category').value='press';render();must(document.querySelector('#cards').innerHTML.includes('Résumé du catalogue IEG'),'Press category');

 document.querySelector('#category').value='all';document.querySelector('#q').value='Aubert';render();
 const aub=allImportedOffers.filter(o=>norm(o.merchant)==='aubert');const grouped=renderProgramGroups(aub);
 must((grouped.match(/<section class="comparison"/g)||[]).length===new Set(aub.map(o=>o.program)).size,'One row per platform');
 must((grouped.match(/class="offer-detail"/g)||[]).length===aub.length,'All conditions retained');
 must(grouped.includes('Voir les 3 offres'),'Multiple MAAF offers accessible');
 must(compactOfferLabel('Jusqu’à -24% sur vos séjours été')==='Jusqu’à -24%','Short maximum');
 must(compactOfferLabel('8% ou 10% de remise sur vos séjours')==='8% ou 10%','Alternative rates');
 must(compactOfferLabel('Référencé dans l’index · taux à vérifier')==='ⓘ','Unrated reference icon');
 must(merchantCategories('CinéChèque').includes('leisure'),'Cinema category');
 must(merchantCategories('Carrefour').includes('food'),'Food category');
 const samples=[{program:'maaf',label:'-4%',expires:''},{program:'maaf',label:'-4%',expires:''},{program:'maaf',label:'-6%',expires:''}];
 must(platformGroups(samples).length===1&&platformRates(samples).join('|')==='-4%|-6%','Distinct rates preserved, identical rates collapsed');

 must(compactOfferLabel('-12% au lieu de -8%*')==='-12%','Show proposed rate, not old rate');
 must(compactOfferLabel('8,40€ au lieu de 12,90€')==='8,40€','Keep actual cinema price');
 must(compactOfferLabel('Jusqu’à -40 % au lieu de -10%')==='Jusqu’à -40%','Preserve maximum qualifier');
 must(compactOfferLabel('-10% à -20%')==='-10% à -20%','Preserve rate range');
 for(const o of allImportedOffers.filter(o=>/au lieu de/i.test(o.label||''))){
  const m=o.label.match(/^(-?\d+(?:[,.]\d+)?)\s*%\s+au lieu de/i);
  if(m&&o.unit==='percent')must(Math.abs(Number(m[1].replace(',','.')))===o.value,'Current imported rate mismatch '+o.merchant);
 }
 must(compactOfferLabel('8% ou 10 % de remise sur votre séjour')===compactOfferLabel('8% ou 10% de remise sur vos séjours'),'Equivalent rate spacing');

 must(merchantCategories('Provins - Equestrio').join('|')==='leisure','Provins must not match vins');
 must(merchantCategories('CUISINE ET VINS DE FRANCE').join('|')==='press','Publication must use source press category');
 must(!merchantCategories('Maison Chapoutier').includes('home'),'Wine merchant is not home');
 must(merchantCategories('110 % FOOT').join('|')==='press','Sports magazine is press');
 must(allImportedOffers.some(o=>o.program==='ieg'&&o.merchant==='Carrefour'&&o.value===5),'Verified Carrefour rate');
 must(allImportedOffers.some(o=>o.program==='ieg'&&o.merchant==='C&A'&&o.value===10),'Verified C&A rate');
 must(safeURL('javascript:alert(1)')===null,'Unsafe link');
 const dated=(conditions,extra={})=>({merchant:'Test',conditions,expires:'',...extra});
 must(expired(dated("Offre valable jusqu'au 07/12/2020")),'Written end date must expire the offer');
 const yesterday=new Date(Date.now()-86400000).toLocaleDateString('fr-FR',{day:'2-digit',month:'2-digit',year:'numeric'});
 must(!datesPassed(dated('Offre transcrite depuis la photo de l’application fournie le '+yesterday)),'Capture date must not mark the offer as passed');
 must(datesPassed(dated('Séances du '+yesterday)),'Real past date must still be flagged');
 must(!expired(dated("Offre valable jusqu’au 31 décembre 2099")),'Future written end date');
 must(expired(dated('',{expires:'2020-01-01'}))&&!expired(dated('',{expires:'2099-01-01'})),'Explicit end date');
 must(!expired(dated('Remise relevée le 07/12/2020.'))&&!datesPassed(dated('Avantage relevé dans l’index des marques Avantages IEG le 07/12/2026.')),'Collection date is not an end date');
 must(!datesPassed(dated('Autorisation délivrée par le CNAPS le 17/07/2019.')),'Legal date is not an end date');
 must(stale(dated('',{checked:'2020-01-01'}))&&!stale(dated('',{checked:today()})),'Old collection flagged');
 must(freshnessNotice(allImportedOffers).includes('Données relevées il y a'),'Data age shown');
 return {offers:allImportedOffers.length,merchants:new Set(allImportedOffers.map(o=>norm(o.merchant))).size,logos:Object.keys(merchantLogos).length,programmes:Object.fromEntries(programs.map(p=>[p.id,catalogueCount(p.id)]))};
})()`,c);
vm.runInContext('Object.values(merchantLogos)',c).forEach(o=>assert(fs.existsSync('dist/'+o.path),'Missing logo '+o.path));
console.log('PASS: photo transcription, data ranges, grouping, distinct rates, variable tariffs, pagination, press filter, local logos, safe links');console.log(JSON.stringify(result));
