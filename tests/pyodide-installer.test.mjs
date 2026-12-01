import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {tmpdir} from 'node:os';
import {mkdtemp, mkdir, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {spawn} from 'node:child_process';
import {sha256, CORE_FILES, REQUIRED_ROOTS, PYODIDE_VERSION} from '../tools/pyodide-runtime-plan.mjs';

const installer=resolve('tools/prepare-pyodide-runtime.mjs');
async function call(cwd, args) {
  const child=spawn(process.execPath,[installer,...args],{cwd,stdio:['ignore','pipe','pipe']});
  let out='';for(const stream of [child.stdout,child.stderr])stream.on('data',data=>{out+=data;});
  const code=await new Promise((resolve,reject)=>{child.once('error',reject);child.once('exit',resolve);});
  return {code,out};
}

test('Installer resolves dependency closure, verifies bytes, is repeatable, and fails closed on corruption',async t=>{
 const home=await mkdtemp(join(tmpdir(),'pyodide-install-fixture-'));
 t.after(()=>rm(home,{recursive:true,force:true}));
 await mkdir(join(home,'web','assets'),{recursive:true});
 const assets=new Map();
 const pkgs={};
 for(const name of REQUIRED_ROOTS){
  const file=`${name}-0.0.1-py3-none-any.whl`;
  const bytes=Buffer.from(`fixture-wheel:${name}`);
  assets.set(file,bytes);
  pkgs[name]={depends:name==='matplotlib'?['numpy']:[],file_name:file,sha256:sha256(bytes)};
 }
 for(const core of CORE_FILES.filter(x=>x!=='pyodide-lock.json'))assets.set(core,Buffer.from('fixture-core:'+core));
 const lock={info:{version:PYODIDE_VERSION},packages:pkgs};
 assets.set('pyodide-lock.json',Buffer.from(JSON.stringify(lock)));
 const server=createServer((req,res)=>{
  const name=decodeURI(req.url.slice(1));
  if(!assets.has(name)){res.writeHead(404);res.end('Not found');return;}
  const bytes=assets.get(name);
  res.writeHead(200,{'Content-Type':'application/octet-stream','Content-Length':String(bytes.length)});
  res.end(bytes);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 t.after(()=>server.close());
 const source=`--source=http://127.0.0.1:${server.address().port}/`;
 const first=await call(home,[source]);
 assert.equal(first.code,0,first.out);
 assert.match(first.out,/VERIFIED/);
 const target=join(home,'web','assets','pyodide',`v${PYODIDE_VERSION}`);
 const manifest=JSON.parse(await readFile(join(target,'runtime-manifest.json'),'utf8'));
 assert.equal(manifest.files.length,CORE_FILES.length+REQUIRED_ROOTS.length);
 const second=await call(home,[source]);
 assert.equal(second.code,0,second.out);
 assert.match(second.out,/already installed/);
 const verified=await call(home,[source,'--verify']);
 assert.equal(verified.code,0,verified.out);
 await writeFile(join(target,'numpy-0.0.1-py3-none-any.whl'),'corrupted');
 const invalid=await call(home,[source,'--verify']);
 assert.notEqual(invalid.code,0);
 assert.match(invalid.out,/CORRUPTED_RUNTIME_ASSET/);
 const forced=await call(home,[source,'--force']);
 assert.equal(forced.code,0,forced.out);
 assert.deepEqual((await readdir(join(home,'web','assets','pyodide'))),[`v${PYODIDE_VERSION}`]);
});
