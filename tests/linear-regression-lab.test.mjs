import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const asset='web/assets/coding-lab-linear-regression.mjs';
const model=await import(pathToFileURL(process.cwd()+'/'+asset).href);

test('Linear Regression lab has exactly six aligned tasks and 300 XP',()=>{
  assert.equal(model.missionId,'linear-regression-v1');
  assert.equal(model.stages.length,6);
  assert.equal(model.stages.reduce((sum,s)=>sum+s.xp,0),300);
  assert.deepEqual(model.stages.map(s=>s.id),[
    'predict-prices','residuals','mse','compare-models','slope-search','plot-mse']);
  assert.equal(new Set(model.stages.map(s=>s.function)).size,6);
  for(const s of model.stages){
    assert.equal(s.hints.length,3,s.id);
    assert.match(s.starter,new RegExp('def '+s.function+'\\('));
    assert.ok(s.brief.length>45);
  }
});
test('Lab data matches Lesson 06 and user writes Matplotlib code',()=>{
  assert.deepEqual(model.dataset.X.flat(),[50,60,70,80,90]);
  assert.deepEqual(model.dataset.y,[520,610,690,820,860]);
  assert.deepEqual(model.packages,['numpy']);
  assert.deepEqual(model.stagePackages[5],['matplotlib']);
  assert.doesNotMatch(model.bootstrap,/import matplotlib/);
  assert.match(model.stages[5].starter,/import matplotlib\.pyplot as plt/);
  assert.match(model.stages[5].task,/plt\.plot/);
  assert.match(model.stages[5].task,/plt\.scatter/);
  assert.ok(!model.stages.some(s=>/gradient descent|گرادیان دیسنت/i.test(s.task)));
});
test('Mission state normalizes to six stages without assigning unearned XP',()=>{
  const state=model.normalize(null);
  assert.equal(state.codes.length,6);
  assert.equal(state.hints.length,6);
  assert.equal(state.active,0);
  assert.equal(model.available({completed:[]}),0);
  assert.equal(model.available({completed:model.stages.slice(0,3).map(s=>s.id)}),3);
  assert.equal(model.available({completed:model.stages.map(s=>s.id)}),5);
});
test('Catalog links the mission to the existing lesson rather than a new reader',()=>{
  const catalog=JSON.parse(fs.readFileSync('web/assets/catalog.json','utf8'));
  const course=catalog.find(c=>c.id==='machine-learning');
  const lesson=course.lessons.find(l=>l.id==='machine-learning/linear-regression');
  assert.ok(lesson);
  assert.equal(lesson.lab?.mission,model.missionId);
  assert.equal(lesson.lab?.model,'coding-lab-linear-regression.mjs');
  assert.equal(lesson.lab?.path,'lab/machine-learning/linear-regression/');
  const html=fs.readFileSync('web/lab/machine-learning/linear-regression/index.html','utf8');
  assert.match(html,/data-page="lab"/);
  assert.match(html,/data-lesson-id="machine-learning\/linear-regression"/);
});


test('Linear Regression dashboard metadata matches its six real tasks and skills',()=>{
  const catalog=JSON.parse(fs.readFileSync('web/assets/catalog.json','utf8'));
  const lesson=catalog.find(c=>c.id==='machine-learning').lessons.find(l=>l.id==='machine-learning/linear-regression');
  assert.deepEqual(lesson.lab_steps.map(s=>s.id),model.stages.map(s=>s.id));
  assert.ok(lesson.lab_steps.every(s=>typeof s.title==='string' && s.title.trim()));
  assert.ok(lesson.practice_skills.length>0);
  assert.ok(lesson.practice_skills.every(s=>model.stages.some(stage=>stage.id===s.task) && s.label));
});
