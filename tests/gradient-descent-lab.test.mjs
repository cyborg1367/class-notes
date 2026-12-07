import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
const model=await import(pathToFileURL(process.cwd()+'/web/assets/coding-lab-gradient-descent.mjs').href);
const id='machine-learning/gradient-descent';
const course=JSON.parse(fs.readFileSync('web/assets/catalog.json','utf8')).find(c=>c.id==='machine-learning');
const lesson=course.lessons.find(l=>l.id===id);
test('Lesson 07 reuses gated reader, quiz and lab routes',()=>{
 assert.equal(lesson.number,'07');assert.equal(lesson.quiz_version,1);assert.equal(lesson.lab.mission,model.missionId);assert.equal(model.meta.quizAvailable,true);
 for(const [prefix,page] of [['','lesson'],['quiz/','quiz'],['lab/','lab']]){const html=fs.readFileSync('web/'+prefix+id+'/index.html','utf8');assert.ok(html.includes('data-page="'+page+'"'));assert.ok(html.includes('data-lesson-id="'+id+'"'));assert.ok(html.includes('data-gate'));}
});
test('six consistent tasks, 300 XP, three hints each and cumulative state',()=>{
 assert.equal(model.stages.length,6);assert.equal(model.stages.reduce((s,t)=>s+t.xp,0),300);assert.deepEqual(lesson.lab_steps.map(s=>s.id),model.stages.map(s=>s.id));
 assert.ok(lesson.practice_skills.every(s=>model.stages.some(t=>t.id===s.task)));
 for(const s of model.stages){assert.equal(s.hints.length,3);assert.ok(s.starter.includes('def '+s.function+'('));assert.match(s.starter,/\bpass\b/);}
 assert.equal(model.normalize(null).codes.length,6);assert.equal(model.normalize(null).hints.length,6);assert.equal(model.available({completed:[]}),0);assert.equal(model.available({completed:model.stages.slice(0,4).map(s=>s.id)}),4);assert.equal(model.available({completed:model.stages.map(s=>s.id)}),5);
});
test('Matplotlib is loaded only for the last stage; no hidden grader is public',()=>{
 assert.deepEqual(model.packages,['numpy']);assert.deepEqual(model.stagePackages,{'5':['matplotlib']});assert.doesNotMatch(model.bootstrap,/matplotlib/);assert.match(model.stages[5].starter,/matplotlib\.pyplot/);assert.equal(model.previewCode,undefined);
 assert.ok(model.stages[4].task.includes('مستقل'));assert.ok(model.stages[3].task.includes('max_iterations+1'));
});
