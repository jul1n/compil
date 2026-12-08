import fs from 'node:fs/promises';import {spawn} from 'node:child_process';
const input=await new Promise(resolve=>{let value='';const terminal=process.stdin.isTTY;const onData=chunk=>{value+=chunk;if(/[\r\n]/.test(value)){process.stdin.off('data',onData);if(terminal)process.stdin.setRawMode(false);process.stdin.pause();resolve(value.trim())}};if(terminal)process.stdin.setRawMode(true);process.stdin.setEncoding('utf8');process.stdin.on('data',onData);process.stdin.resume();process.stderr.write('Ready for credential JSON on stdin (input is hidden).\n')});
const credential=JSON.parse(input).credential;
async function git(args,network=false){
  const env={...process.env,GIT_TERMINAL_PROMPT:'0'},auth=[];
  if(network){for(const k of Object.keys(env))if(k.startsWith('GIT_TRACE')||k==='GIT_CURL_VERBOSE')delete env[k];auth.push('-c','credential.helper=','-c','http.extraHeader=','-c','http.followRedirects=false');if(credential.auth_mode==='http_extra_header'){env.SITES_GIT_AUTHORIZATION='Authorization: Bearer '+credential.token;auth.push('--config-env=http.'+credential.remote_url+'.extraHeader=SITES_GIT_AUTHORIZATION')}}
  return await new Promise((resolve,reject)=>{let out='',err='';const p=spawn('git',[...auth,...args],{env,stdio:['ignore','pipe','pipe']});p.stdout.on('data',x=>out+=x);p.stderr.on('data',x=>err+=x);p.on('close',code=>code===0?resolve(out.trim()):reject(Error(err.replaceAll(credential.token||'NEVER_MATCH','[redacted]'))));p.on('error',reject)});
}
let resumeFrom=0;
if(await git(['rev-parse','HEAD'])==='044157578ab7c867877d98256e26bf6d90527fb3'){
  await git(['diff','--quiet']);
  // Re-split only our rejected, unpushed commit. Working files are retained.
  await git(['reset','--mixed','c263f031942ba1a3a1e8708f6f9a0e10cc40add5']);
}else{
  const subject=await git(['log','-1','--format=%s']);
  const match=subject.match(/^Add merchant logos, batch (\d+) of (\d+)$/);
  if(!match)throw Error('Unexpected HEAD; stop before changing commits');
  await git(['merge-base','--is-ancestor','c263f031942ba1a3a1e8708f6f9a0e10cc40add5','HEAD']);
  await git(['push',credential.remote_url,`HEAD:refs/heads/${credential.branch}`],true);
  resumeFrom=Number(match[1]);console.log(JSON.stringify({resumedThroughBatch:resumeFrom}));
}
const paths=(await fs.readdir('dist/assets/merchants')).sort();const batches=[];let batch=[],bytes=0;
for(const name of paths){const path='dist/assets/merchants/'+name,size=(await fs.stat(path)).size;if(batch.length&&bytes+size>35*1024*1024){batches.push(batch);batch=[];bytes=0}batch.push(path);bytes+=size}if(batch.length)batches.push(batch);
for(let i=resumeFrom;i<batches.length;i++){
  const files=batches[i];for(let j=0;j<files.length;j+=80)await git(['add','--',...files.slice(j,j+80)]);
  await git(['commit','-m',`Add merchant logos, batch ${i+1} of ${batches.length}`]);
  await git(['push',credential.remote_url,`HEAD:refs/heads/${credential.branch}`],true);
  console.log(JSON.stringify({batch:i+1,total:batches.length,files:files.length,pushed:true}));
}
console.log(JSON.stringify({head:await git(['rev-parse','HEAD']),logosPushed:paths.length}));
