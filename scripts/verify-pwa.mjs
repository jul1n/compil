import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const manifest = JSON.parse(fs.readFileSync('dist/manifest.webmanifest','utf8'));
assert.equal(manifest.start_url,'./'); assert.equal(manifest.scope,'./'); assert.equal(manifest.display,'standalone');
for(const icon of manifest.icons){const bytes=fs.readFileSync('dist/'+icon.src);const size=Number(icon.sizes.split('x')[0]);assert.equal(bytes.readUInt32BE(16),size);assert.equal(bytes.readUInt32BE(20),size);assert(icon.purpose.includes('maskable'));}
const events={}, stores=new Map();let online=true, activated=0, claimed=0;
const scope='https://jul1n.github.io/compil/';
const key=r=>typeof r==='string'?new URL(r,scope).href:r.url;
async function network(request){if(!online)throw Error('offline');const url=new URL(key(request));const rel=decodeURIComponent(url.pathname.slice('/compil/'.length))||'index.html';if(!fs.existsSync('dist/'+rel))return new Response('missing',{status:404});return new Response(fs.readFileSync('dist/'+rel));}
const caches={async open(name){if(!stores.has(name))stores.set(name,new Map());const rows=stores.get(name);return {async addAll(paths){const pending=[];for(const path of paths){const response=await network(path);if(!response.ok)throw Error('missing core '+path);pending.push([key(path),response]);}for(const [path,response]of pending)rows.set(path,response.clone());},async match(r){return rows.get(key(r))?.clone();},async put(r,response){rows.set(key(r),response.clone());},async keys(){return [...rows.keys()].map(url=>new Request(url));},async delete(r){return rows.delete(key(r));}};},async keys(){return [...stores.keys()];},async delete(name){return stores.delete(name);}};
const self={registration:{scope},clients:{async claim(){claimed++;}},skipWaiting(){activated++;},addEventListener(name,fn){events[name]=fn;}};
const c=vm.createContext({self,caches,fetch:network,URL,Response,Request});
vm.runInContext(fs.readFileSync('dist/sw.js','utf8'),c);
async function lifecycle(name){let work;events[name]({waitUntil(p){work=p;}});await work;}
await lifecycle('install'); assert.equal(activated,0,'Updates must wait for user approval');
stores.set('another-app-cache',new Map());stores.set('compil-/compil/-obsolete-core',new Map());
await lifecycle('activate');assert(stores.has('another-app-cache'));assert(!stores.has('compil-/compil/-obsolete-core'));assert.equal(claimed,1);
async function request(path,mode='cors',method='GET'){let work;events.fetch({request:{url:new URL(path,scope).href,method,mode},respondWith(p){work=p;}});return work?await work:null;}
online=false;
assert((await (await request('./','navigate')).text()).includes('id="cards"'),'Offline navigation must open complete app');
for(const file of ['app.js','category-sources.js','maaf-data.js','ieg-ebons.js','manifest.webmanifest'])assert.equal((await request(file)).status,200,'Offline core '+file);
assert.equal(await request('https://avantagesieg.walleo.io/search'),null,'External programme must never be intercepted');
assert.equal(await request('https://jul1n.github.io/other-app/'),null,'Other apps must not be intercepted');
assert.equal(await request('app.js','cors','POST'),null);
for(const page of ['decouvrir','decouvrir/'])assert.equal(await request(page,'navigate'),null,'Presentation page must not be replaced by the app');
assert((await (await request('decouvrir-autre','navigate')).text()).includes('id="cards"'));
assert.equal((await request('assets/merchants/not-cached.svg')).headers.get('Content-Type'),'image/svg+xml');
online=true;const logo='assets/merchants/castorama.svg';assert.equal((await request(logo)).status,200);online=false;assert.equal((await request(logo)).status,200,'Viewed logo available offline');
events.message({data:{type:'ACTIVATE_UPDATE'}});assert.equal(activated,1);
console.log('PASS: manifest/icons, offline app/catalogue/logos, cache isolation, external links, explicit update activation');
