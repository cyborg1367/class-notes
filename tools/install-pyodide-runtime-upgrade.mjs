/**
 * Guarded, repeatable Public-only upgrade from the previously delivered Class Notes
 * Lab source. --check is read-only; --apply verifies every file before writing.
 * Refuses unknown source revisions; never touches Supabase, grading, XP or catalog.
 */
import {readFile, writeFile, mkdir, rename, rm} from 'node:fs/promises';
import {existsSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {createHash} from 'node:crypto';

const ROOT=process.cwd();
const PAYLOAD=join(ROOT,'runtime-upgrade','public');
const OLD=new Map([
 ['web/assets/coding-lab.js','569d196a0bc14c8bba249ecef826a51d834ad58cedeebdb09b9feee4cdbfacc9'],
 ['web/assets/coding-lab-worker.mjs','e280d849393248a118f5adcc0913ed8ab8af257159693175d2bccf1ce83b9aef'],
 ['web/assets/coding-lab-linear-regression.mjs','1dd0ff11e836eff7929d4b5a8a92aa522779465546a4fed598c883c9fd0746df'],
]);
const NEW=[
 ...OLD.keys(),
 'web/assets/coding-lab-pyodide-engine.mjs',
 'tools/pyodide-runtime-plan.mjs',
 'tools/prepare-pyodide-runtime.mjs',
 'tests/pyodide-runtime.test.mjs',
 'tests/pyodide-installer.test.mjs',
 'docs/pyodide-runtime.fa.md',
];
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const text=async path=>(await readFile(path)).toString('utf8');
function replaceOnce(source,oldText,newText,label){
 if(source.includes(newText) && !source.includes(oldText))return source;
 const count=source.split(oldText).length-1;
 if(count!==1)throw Error(`UNEXPECTED_SOURCE_CONTRACT: ${label}, occurrences=${count}`);
 return source.replace(oldText,newText);
}
const queued=new Map();
async function queue(path,next,baselineHash=null){
 const dest=join(ROOT,path),previous=existsSync(dest)?await readFile(dest):null;
 const bytes=Buffer.isBuffer(next)?next:Buffer.from(next);
 if(previous && baselineHash && hash(previous)!==baselineHash && hash(previous)!==hash(bytes)){
  throw Error(`SOURCE_CHANGED_NOT_OVERWRITTEN: ${path}. Share the current file for a three-way merge.`);
 }
 if(previous && hash(previous)===hash(bytes))return;
 if(previous && !baselineHash && NEW.includes(path))throw Error(`NEW_FILE_CONFLICT: ${path}`);
 queued.set(path,{dest,previous,bytes});
}

for(const name of NEW){
 const source=join(PAYLOAD,name);
 if(!existsSync(source))throw Error(`MISSING_UPGRADE_PAYLOAD: ${source}`);
 await queue(name,await readFile(source),OLD.get(name));
}
const headers='web/_headers';
const currentHeaders=await text(join(ROOT,headers));
const rule='/assets/pyodide/v314.0.7/*\n  Cache-Control: public, max-age=31536000, immutable\n';
if(!currentHeaders.includes(rule)){
 if(!currentHeaders.includes('/assets/react/*'))throw Error('UNEXPECTED_CLOUDFLARE_HEADERS');
 queued.set(headers,{dest:join(ROOT,headers),previous:Buffer.from(currentHeaders),bytes:Buffer.from(currentHeaders.trimEnd()+'\n\n'+rule)});
}
const labTest='tests/linear-regression-lab.test.mjs';
const currentLab=await text(join(ROOT,labTest));
const labNext=replaceOnce(currentLab,
 "assert.deepEqual(model.packages,['numpy','matplotlib']);",
 "assert.deepEqual(model.packages,['numpy']);\n  assert.deepEqual(model.stagePackages[5],['matplotlib']);\n  assert.doesNotMatch(model.bootstrap,/import matplotlib/);",
 labTest);
if(labNext!==currentLab)queued.set(labTest,{dest:join(ROOT,labTest),previous:Buffer.from(currentLab),bytes:Buffer.from(labNext)});
const plotTest='tests/linear-regression-matplotlib-react.test.mjs';
const originalPlot=await text(join(ROOT,plotTest));
const oldHandshake=`    assert.deepEqual([...worker.posts[0].packages],['numpy','matplotlib']);
    assert.equal(worker.posts[0].type,'init');
    worker.send('ready');
    await wait(()=>worker.posts.some(message=>message.type==='run'),'Worker run was not issued');`;
const newHandshake=`    assert.deepEqual([...worker.posts[0].packages],['numpy']);
    assert.equal(worker.posts[0].type,'init');
    worker.send('ready');
    await wait(()=>worker.posts.some(message=>message.type==='ensure'),'Matplotlib was not requested for the final stage');
    const request=worker.posts.at(-1);
    assert.deepEqual([...request.packages],['matplotlib']);
    worker.send('package-start',{name:'matplotlib'},request.request);
    worker.send('package-done',{name:'matplotlib'},request.request);
    worker.send('packages-ready',{packages:['numpy','matplotlib']},request.request);
    await wait(()=>worker.posts.some(message=>message.type==='run'),'Worker run was not issued after Matplotlib loaded');`;
const plotNext=replaceOnce(originalPlot,oldHandshake,newHandshake,plotTest);
if(plotNext!==originalPlot)queued.set(plotTest,{dest:join(ROOT,plotTest),previous:Buffer.from(originalPlot),bytes:Buffer.from(plotNext)});

if(!process.argv.includes('--apply')){
 console.log('READ-ONLY CHECK:',queued.size,'changes required.');
 for(const name of queued.keys())console.log('  ',name);
 console.log('All source compatibility checks passed; no files have been modified.');
 process.exit(0);
}
const backups=join(ROOT,'runtime-upgrade','local-backup');
if(queued.size && existsSync(backups))throw Error('BACKUP_ALREADY_EXISTS: runtime-upgrade/local-backup; archive it before another upgrade.');
// Stage all replacements before first mutation; unknown source versions are refused above.
const changed=[];
try{
 if(queued.size)await mkdir(backups,{recursive:true});
 for(const [name,item] of queued){
  if(item.previous){
   const backup=join(backups,name);
   await mkdir(dirname(backup),{recursive:true});
   await writeFile(backup,item.previous,{flag:'wx'});
  }
  await mkdir(dirname(item.dest),{recursive:true});
  const tmp=item.dest+'.pyodide-upgrade.tmp';
  await writeFile(tmp,item.bytes,{flag:'wx'});
  await rename(tmp,item.dest);
  changed.push([name,item]);
 }
 console.log('APPLIED:',changed.length,'files. Previous versions saved at runtime-upgrade/local-backup/.');
 console.log('NEXT: node tools/prepare-pyodide-runtime.mjs && node tools/prepare-pyodide-runtime.mjs --verify && npm.cmd run check');
}catch(error){
 for(const [,item] of changed.reverse()){
  if(item.previous)await writeFile(item.dest,item.previous);
  else await rm(item.dest,{force:true});
 }
 throw error;
}
