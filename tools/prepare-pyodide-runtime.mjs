/**
 * One-time, build-machine-only Pyodide vendoring for Cloudflare Pages.
 * Downloads the pinned Pyodide runtime and the recursive package dependency
 * closure, validates wheel hashes, and publishes the folder atomically.
 * No CDN access is required in students' browsers after successful installation.
 */
import {createWriteStream, existsSync} from 'node:fs';
import {mkdir, readFile, readdir, rename, rm, stat, writeFile} from 'node:fs/promises';
import {createHash, randomUUID} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {Readable} from 'node:stream';
import {resolve, join} from 'node:path';
import {PYODIDE_VERSION, CORE_FILES, REQUIRED_ROOTS, MAX_CLOUDFLARE_ASSET_BYTES, createPlan, safeFilename} from './pyodide-runtime-plan.mjs';

const args = new Set(process.argv.slice(2));
const force = args.has('--force');
const verifyOnly = args.has('--verify');
const dryRun = args.has('--dry-run');
const sourceArg=process.argv.slice(2).find(arg=>arg.startsWith('--source='));
const SOURCE=sourceArg?.slice('--source='.length) || `https://cdn.jsdelivr.net/pyodide/v${PYODIDE_VERSION}/full/`;
const ORIGIN=new URL(SOURCE);
if (ORIGIN.username || ORIGIN.password || ORIGIN.search || ORIGIN.hash) throw Error('PYODIDE_SOURCE_MUST_NOT_INCLUDE_CREDENTIALS_OR_QUERY');
if (ORIGIN.protocol!=='https:' && !(ORIGIN.protocol==='http:' && ['localhost','127.0.0.1'].includes(ORIGIN.hostname))) {
  throw Error('PYODIDE_SOURCE_MUST_BE_HTTPS_OR_LOCALHOST');
}
const root=resolve(process.cwd(),'web/assets/pyodide');
const target=join(root,`v${PYODIDE_VERSION}`);
const MAX=MAX_CLOUDFLARE_ASSET_BYTES;
const hashFile=async path=>{
 const {createReadStream}=await import('node:fs');
 const h=createHash('sha256');
 for await(const chunk of createReadStream(path))h.update(chunk);
 return h.digest('hex');
};
const remote=name=>new URL(safeFilename(name), SOURCE).href;
async function fetchFile(name, destination, expectedHash){
  let last;
  for(let attempt=0;attempt<3;attempt++){
    const path=join(destination,name+'.part');
    try{
      const response=await fetch(remote(name),{signal:AbortSignal.timeout(90000),redirect:'follow'});
      if(!response.ok||!response.body)throw Error(`HTTP_${response.status} for ${name}`);
      const declared=Number(response.headers.get('content-length'));
      if(declared>MAX)throw Error(`CLOUDFLARE_ASSET_EXCEEDS_25_MIB: ${name} (${declared} bytes)`);
      let count=0;
      const check=new TransformStream({transform(chunk,controller){count+=chunk.byteLength;if(count>MAX)throw Error(`CLOUDFLARE_ASSET_EXCEEDS_25_MIB: ${name}`);controller.enqueue(chunk);}});
      await pipeline(Readable.fromWeb(response.body.pipeThrough(check)),createWriteStream(path,{flags:'wx'}));
      const hash=await hashFile(path);
      if(expectedHash&&expectedHash!==hash)throw Error(`PYODIDE_SHA256_MISMATCH: ${name}`);
      await rename(path,join(destination,name));
      return {file:name,sha256:hash,bytes:count};
    } catch(error){
      last=error;
      await rm(path,{force:true});
      if(String(error.message).includes('CLOUDFLARE_ASSET_EXCEEDS')||String(error.message).includes('SHA256_MISMATCH'))break;
      if(attempt<2)await new Promise(r=>setTimeout(r,500*(attempt+1)));
    }
  }
  throw new Error(`DOWNLOAD_FAILED: ${name}: ${last?.message||last}`);
}
async function verifyInstallation(){
 const manifest=JSON.parse(await readFile(join(target,'runtime-manifest.json'),'utf8'));
 if(manifest.version!==PYODIDE_VERSION||!Array.isArray(manifest.files))throw Error('INVALID_RUNTIME_MANIFEST');
 for(const row of manifest.files){
  safeFilename(row.file);
  const path=join(target,row.file);
  const bytes=(await stat(path)).size;
  if(bytes!==row.bytes||bytes>MAX||(await hashFile(path))!==row.sha256)throw Error('CORRUPTED_RUNTIME_ASSET: '+row.file);
 }
 const lock=JSON.parse(await readFile(join(target,'pyodide-lock.json'),'utf8'));
 const plan=createPlan(lock);
 for(const pkg of plan.assets){
  if(!manifest.files.some(row=>row.file===pkg.file&&row.sha256===pkg.sha256))throw Error('MISSING_OR_MISMATCHED_REQUIRED_WHEEL: '+pkg.package);
 }
 for(const file of CORE_FILES){if(!manifest.files.some(entry=>entry.file===file))throw Error('MISSING_PYODIDE_CORE: '+file);}
 console.log(`VERIFIED: ${manifest.files.length} immutable Pyodide files, ${plan.packages.length} package dependencies.`);
}
if(verifyOnly){await verifyInstallation();process.exit(0);}
if(existsSync(target)&&!force){
 await verifyInstallation();
 console.log('No changes: runtime is already installed. Use --force to replace it atomically.');
 process.exit(0);
}
await mkdir(root,{recursive:true});
const staging=join(root,`.staging-${randomUUID()}`);
await mkdir(staging);
try{
 console.log(`Pyodide ${PYODIDE_VERSION}: fetching pinned lockfile from ${SOURCE}`);
 const lockRow=await fetchFile('pyodide-lock.json',staging);
 const plan=createPlan(JSON.parse(await readFile(join(staging,'pyodide-lock.json'),'utf8')));
 console.log(`Dependency closure: ${plan.packages.length} wheels / zip assets for ${REQUIRED_ROOTS.join(', ')}`);
 if(dryRun){console.log(plan.assets.map(x=>`${x.package}: ${x.file}`).join('\n'));await rm(staging,{recursive:true,force:true});process.exit(0);}
 const rows=[lockRow];
 const work=[...CORE_FILES.filter(x=>x!=='pyodide-lock.json').map(file=>({file})),...plan.assets];
 // Three concurrent downloads avoid saturating the user's home connection.
 let cursor=0;
 async function worker(){
  while(cursor<work.length){
   const entry=work[cursor++];
   const file=entry.file;
   const row=await fetchFile(file,staging,entry.sha256);
   rows.push(row);
   console.log(`OK ${rows.length}/${work.length+1}: ${file} (${(row.bytes/1048576).toFixed(2)} MiB)`);
  }
 }
 await Promise.all([worker(),worker(),worker()]);
 // Manifests do not contain personal, auth, or classroom data.
 const manifest={version:PYODIDE_VERSION,origin:SOURCE,roots:[...REQUIRED_ROOTS],packages:plan.packages,files:rows.sort((a,b)=>a.file.localeCompare(b.file))};
 await writeFile(join(staging,'runtime-manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 const backup=target+'.previous';
 if(existsSync(backup))throw Error('PYODIDE_BACKUP_EXISTS: manually verify before continuing');
 if(existsSync(target))await rename(target,backup);
 try{await rename(staging,target);}catch(error){if(existsSync(backup))await rename(backup,target);throw error;}
 if(existsSync(backup))await rm(backup,{recursive:true,force:true});
 await verifyInstallation();
 console.log('Runtime is self-hosted. Commit/deploy web/assets/pyodide/v'+PYODIDE_VERSION+'/ together with the patch.');
} finally {await rm(staging,{recursive:true,force:true});}
