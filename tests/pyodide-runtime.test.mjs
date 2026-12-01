import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import {createPyodideEngine, validatedPackages, PYODIDE_VERSION} from '../web/assets/coding-lab-pyodide-engine.mjs';
import {CORE_FILES, REQUIRED_ROOTS, createPlan, safeFilename} from '../tools/pyodide-runtime-plan.mjs';

const lock = {info:{version:PYODIDE_VERSION},packages:Object.fromEntries(
  [['numpy',[]],['pandas',['numpy']],['scikit-learn',['numpy','scipy']],['scipy',['numpy']],['matplotlib',['numpy','pillow']],['pillow',[]]]
    .map(([name,depends])=>[name,{depends,file_name:name+'-1.0-py3-none-any.whl',sha256:'a'.repeat(64)}])
)};
function makeMock({failPackage=null,failLoad=false}={}) {
  const messages=[],loaded=[];
  const py={
    loadPackage:async pkg=>{if(pkg===failPackage)throw Error('Network failed for '+pkg);loaded.push(pkg);},
    setStdin(){},setStdout(){},setStderr(){},
    toPy:()=>({has(){return false;},destroy(){}}),
    runPythonAsync:async value=>{
      if(value.includes('matplotlib-output.py'))return null;
      if(value==='print(2)')return undefined;
      return undefined;
    },
    runPython:()=>()=>'test',
  };
  const engine=createPyodideEngine({load:async()=>{
    if(failLoad)throw Error('404 pyodide.asm.wasm');return py;
  },emit:msg=>messages.push(msg)});
  return {engine,messages,loaded};
}

test('The pinned version is shared by the loader, runtime and build script',()=>{
  const worker=fs.readFileSync('web/assets/coding-lab-worker.mjs','utf8');
  assert.match(worker,/\.\/pyodide\/v\$\{PYODIDE_VERSION\}/);
  assert.doesNotMatch(worker,/cdn\.jsdelivr\.net|unpkg\.com|https:\/\//);
  assert.deepEqual(CORE_FILES,['pyodide.mjs','pyodide.asm.mjs','pyodide.asm.wasm','python_stdlib.zip','pyodide-lock.json']);
});
test('Package inputs are whitelisted, normalized, and cannot inject a remote URL',()=>{
  assert.deepEqual(validatedPackages(['numpy','numpy','matplotlib']),['numpy','matplotlib']);
  assert.throws(()=>validatedPackages(['https://host/foo.whl']),/INVALID_PYTHON_PACKAGES/);
  assert.throws(()=>validatedPackages(['numpy','unknown']),/INVALID_PYTHON_PACKAGES/);
  assert.throws(()=>safeFilename('../secrets.txt'),/UNSAFE_PYODIDE_FILENAME/);
});
test('Build manifest includes every transitive library (old missions and Matplotlib)',()=>{
  const plan=createPlan(lock);
  assert.deepEqual(plan.packages,['matplotlib','numpy','pandas','pillow','scikit-learn','scipy']);
  assert.equal(plan.roots.length,4);
  assert.equal(new Set(plan.assets.map(x=>x.file)).size,plan.assets.length);
  assert.deepEqual(REQUIRED_ROOTS,['numpy','pandas','scikit-learn','matplotlib']);
});
test('Missing dependencies and corrupt wheel metadata fail closed',()=>{
  assert.throws(()=>createPlan({packages:{numpy:{depends:['missing'],file_name:'numpy.whl',sha256:'a'.repeat(64)}}},['numpy']),/MISSING_PYODIDE_PACKAGE/);
  assert.throws(()=>createPlan({packages:{numpy:{depends:[],file_name:'numpy.whl',sha256:'bad'}}},['numpy']),/MISSING_PYODIDE_SHA256/);
});
test('Python and NumPy become ready without downloading Matplotlib',async()=>{
  const mock=makeMock();
  await mock.engine.handle({type:'init',request:1,packages:['numpy']});
  assert.deepEqual(mock.loaded,['numpy']);
  assert.deepEqual(mock.engine.loaded(),['numpy']);
  assert.deepEqual(mock.messages.filter(x=>x.type==='ready').map(x=>x.request),[1]);
  assert.deepEqual(mock.messages.filter(x=>x.type==='package-start').map(x=>x.name),['numpy']);
});
test('Matplotlib is loaded only by an explicit stage package request and configured for Agg',async()=>{
  const mock=makeMock();
  await mock.engine.handle({type:'init',request:1,packages:['numpy']});
  await mock.engine.handle({type:'ensure',request:2,packages:['matplotlib']});
  assert.deepEqual(mock.loaded,['numpy','matplotlib']);
  assert.deepEqual(mock.messages.filter(x=>x.type==='packages-ready').map(x=>x.request),[2]);
  await mock.engine.handle({type:'ensure',request:3,packages:['matplotlib']});
  assert.equal(mock.loaded.filter(x=>x==='matplotlib').length,1);
});
test('A broken WASM, package fetch or missing runtime produces a discriminated error and no ready event',async()=>{
  const broken=makeMock({failLoad:true});
  await broken.engine.handle({type:'init',request:4,packages:['numpy']});
  assert.deepEqual(broken.messages.filter(x=>x.type==='load-error').map(x=>x.code),['PYTHON_CORE_FAILED']);
  assert.equal(broken.messages.some(x=>x.type==='ready'),false);
  const brokenPackage=makeMock({failPackage:'matplotlib'});
  await brokenPackage.engine.handle({type:'init',request:1,packages:['numpy']});
  await brokenPackage.engine.handle({type:'ensure',request:2,packages:['matplotlib']});
  const error=brokenPackage.messages.find(x=>x.type==='packages-error');
  assert.equal(error.code,'PYTHON_PACKAGE_FAILED');
  assert.equal(error.name,'matplotlib');
});
test('Legacy worker Run/Done protocol stays independent of grading and XP',async()=>{
  const mock=makeMock();
  await mock.engine.handle({type:'init',request:1,packages:['numpy']});
  await mock.engine.handle({type:'run',request:5,mission:'greenhouse-v1',bootstrap:'import numpy as np',code:'print(2)'});
  assert.equal(mock.messages.at(-1).type,'done');
  assert.equal(mock.messages.at(-1).request,5);
  assert.equal(mock.messages.some(x=>x.type==='award'||x.type==='xp'),false);
});
test('Publishing a runtime requires locally stored, versioned and hash-listed assets',()=>{
  const path=join('web','assets','pyodide',`v${PYODIDE_VERSION}`,'runtime-manifest.json');
  assert.ok(fs.existsSync(path),`Missing vendored Pyodide assets. First run: node tools/prepare-pyodide-runtime.mjs`);
  const data=JSON.parse(fs.readFileSync(path,'utf8'));
  assert.equal(data.version,PYODIDE_VERSION);
  assert.ok(data.files?.length>CORE_FILES.length);
  for(const name of CORE_FILES)assert.ok(data.files.some(file=>file.file===name),`Missing core asset ${name}`);
  for(const file of data.files){
    const path=join('web','assets','pyodide',`v${PYODIDE_VERSION}`,file.file);
    assert.ok(fs.existsSync(path),`Missing local runtime file: ${file.file}`);
    const bytes=fs.readFileSync(path);
    assert.equal(bytes.length,file.bytes,`Incorrect asset length: ${file.file}`);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),file.sha256,`Changed asset bytes: ${file.file}`);
  }
});
