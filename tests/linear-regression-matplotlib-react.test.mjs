import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {JSDOM} from 'jsdom';
import {evaluateBuiltModule,evaluateClassicAsset} from './helpers/built-module.mjs';

// The output is a real 1x1 PNG, not an arbitrary base64 string.
const PNG='iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP48OEDAAWkAtFabOJuAAAAAElFTkSuQmCC';
const base='https://class.test/class-notes/';
const catalog=JSON.parse(fs.readFileSync('dist/assets/catalog.json','utf8'));
const note=catalog.flatMap(course=>course.lessons)
  .find(item=>item.lab?.mission==='linear-regression-v1');
assert.ok(note,'The compiled catalog must contain the new mission');
const wait=async(predicate,reason)=>{
  for(let i=0;i<120;i++){
    if(predicate())return;
    await new Promise(resolve=>setTimeout(resolve,12));
  }
  assert.fail(reason||'Matplotlib runtime UI did not settle');
};

async function fixture(t){
  const dom=new JSDOM(`<!doctype html><html lang="fa" dir="rtl"><head><script data-site-ui src="${base}assets/site-shell.js"></script></head><body><main id="host"></main></body></html>`,{
    url:base+note.lab.path,runScripts:'outside-only',pretendToBeVisual:true,
  });
  const {window}=dom,doc=window.document,$=selector=>doc.querySelector(selector);
  window.scrollTo=()=>{};
  window.matchMedia=()=>({matches:false,addEventListener(){},removeEventListener(){}});
  window.HTMLElement.prototype.scrollIntoView=()=>{};
  const workers=[];let serverChecks=0;
  window.Worker=class Worker {
    constructor(url,options){this.url=url;this.options=options;this.posts=[];workers.push(this);}
    postMessage(message){this.posts.push(message);}
    send(type,extra={},request=this.posts.at(-1)?.request){
      assert.ok(this.onmessage,`Worker handler is missing for ${type}`);
      this.onmessage({data:{type,request,...extra}});
    }
    terminate(){this.stopped=true;}
  };
  t.after(()=>{window.ClassNotesCodingLab?.dispose();window.ClassNotesSiteUI?.dispose();window.close();});
  await evaluateBuiltModule(dom,'site-shell.js');
  evaluateClassicAsset(dom,'coding-lab.js');
  const model=await evaluateBuiltModule(dom,note.lab.model);
  assert.equal(model.missionId,'linear-regression-v1');
  assert.equal(model.stages.length,6);
  const completed=model.stages.slice(0,5).map(stage=>stage.id);
  const snapshot={mission:model.missionId,xp:240,maximum:300,completed,badge:false,attempts:5,revision:0,
    draft:{active:5,codes:model.stages.map((_,i)=>i===5?'pass':''),hints:Array(6).fill(0),explanation:''}};
  await window.ClassNotesCodingLab.mount($('#host'),{
    userId:'matplotlib-regression-test',lessonId:note.id,lessonURL:base+note.id+'/',
    assets:base+'assets/',assetVersion:'?v=matplotlib-test',lab:note.lab,snapshot,isCurrent:()=>true,
    saveDraft:async draft=>({...snapshot,draft}),refresh:async()=>snapshot,getAttempt:async()=>null,
    submit:async()=>{serverChecks++;throw Error('Executing Python must never grade the student');},
  });
  $('[data-intro-start]').click();
  assert.equal($('#lab-panel-mission').hidden,false);
  assert.equal($('[data-xp]').textContent,'240');
  const start=async()=>{
    $('[data-run]').click();
    await wait(()=>workers.length>0,'Python Worker not instantiated');
    const worker=workers.at(-1);
    assert.deepEqual([...worker.posts[0].packages],['numpy']);
    assert.equal(worker.posts[0].type,'init');
    worker.send('ready');
    await wait(()=>worker.posts.some(message=>message.type==='ensure'),'Matplotlib was not requested for the final stage');
    const request=worker.posts.at(-1);
    assert.deepEqual([...request.packages],['matplotlib']);
    worker.send('package-start',{name:'matplotlib'},request.request);
    worker.send('package-done',{name:'matplotlib'},request.request);
    worker.send('packages-ready',{packages:['numpy','matplotlib']},request.request);
    await wait(()=>worker.posts.some(message=>message.type==='run'),'Worker run was not issued after Matplotlib loaded');
    assert.equal(worker.posts.at(-1).mission,'linear-regression-v1');
    return worker;
  };
  return {window,$,doc,workers,start,serverChecks:()=>serverChecks};
}

test('Matplotlib image is rendered from the worker in the real Lab console, without issuing XP',async t=>{
  const {$,start,serverChecks}=await fixture(t);
  const worker=await start();
  worker.send('plot',{base64:PNG});
  await wait(()=>!!$('[data-matplotlib-figure] img'),'No image was rendered from the Worker');
  assert.equal($('[data-matplotlib-figure] img').getAttribute('src'),'data:image/png;base64,'+PNG);
  assert.equal($('[data-matplotlib-figure] img').getAttribute('alt'),'نمودار Matplotlib تولیدشده توسط دانشجو');
  assert.equal($('[data-xp]').textContent,'240');
  assert.equal(serverChecks(),0);
  worker.send('done');
});

test('A second run discards the previous figure and an absent new plot does not revive it',async t=>{
  const {$,start}=await fixture(t);
  const worker=await start();
  const oldRequest=worker.posts.at(-1).request;
  worker.send('plot',{base64:PNG});
  await wait(()=>!!$('[data-matplotlib-figure] img'));
  worker.send('done');
  await wait(()=>!$('[data-run]').disabled,'Run button was not re-enabled');
  $('[data-run]').click();
  await wait(()=>worker.posts.filter(p=>p.type==='run').length===2,'Second Python run not issued');
  await wait(()=>!$('[data-matplotlib-figure]'),'The previous plot must clear at the start of a new run');
  worker.send('plot',{base64:PNG},oldRequest);
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal($('[data-matplotlib-figure]'),null,'Stale Worker request must be ignored');
  worker.send('done');
  assert.equal($('[data-matplotlib-figure]'),null,'A run without a plot must not reuse the last figure');
});

test('Stop clears a partially delivered figure and ignores late Worker output',async t=>{
  const {$,start}=await fixture(t);
  const worker=await start();
  worker.send('plot',{base64:PNG});
  await wait(()=>!!$('[data-matplotlib-figure] img'));
  $('[data-stop]').click();
  await wait(()=>!!worker.stopped,'Worker was not terminated');
  await wait(()=>!$('[data-matplotlib-figure]'),'Stopped run must not retain a partial figure');
  worker.send('plot',{base64:PNG});
  await new Promise(resolve=>setTimeout(resolve,30));
  assert.equal($('[data-matplotlib-figure]'),null,'Late plot after stop must not be displayed');
});

test('Malformed and non-PNG base64 payloads cannot create a figure',async t=>{
  const {$,start}=await fixture(t);
  const worker=await start();
  for(const base64 of ['<svg onload=alert(1)>','YWJj',PNG+'notbase64!']){
    worker.send('plot',{base64});
    await new Promise(resolve=>setTimeout(resolve,30));
    assert.equal($('[data-matplotlib-figure]'),null,`Unexpected figure from ${base64.slice(0,20)}`);
  }
  assert.equal($('[data-xp]').textContent,'240');
  worker.send('done');
});
