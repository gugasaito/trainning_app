import {test} from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {beginWorkout,beginExercise,setDone,interruptExercise,seriesImprovement,exerciseDuration} from '../workout-actions.mjs';import {createPlan,addCardio,catalogFor,validateCatalog} from '../plans.mjs';import {Accounts,blank,checked} from '../accounts.mjs';import {markExerciseDone} from '../exercise-time.mjs';import {transition} from '../session.mjs';import {workoutMarkup,numericPicker} from '../training-ui.mjs';import {references,loadProgression} from '../gyms.mjs';
const base=JSON.parse(fs.readFileSync(new URL('../seed.json',import.meta.url))).exercises,now=1795521600000;
const initial=()=>({...blank(),gyms:[{id:'g',name:'Centro'}]});
test('start exercise creates session and interval atomically, requires gym and preserves original',()=>{const d=initial();assert.throws(()=>beginExercise(d,'A1','bad',base,now),/academia/);assert.equal(d.sessions.length,0);const n=beginExercise(d,'A1','g',base,now);assert.equal(n.sessions.length,1);assert.equal(n.sessions[0].exerciseIntervals[0].startedAt,now);assert.equal(n.sessions[0].startedAt,now);assert.ok(n.programStartDate);assert.deepEqual(checked(n,base),n);});
test('existing session is not duplicated or restarted by exercise start',()=>{const d=beginWorkout(initial(),'A','g',base,now);const n=beginExercise(d,'A1','g',base,now+1000);assert.equal(n.sessions.length,1);assert.equal(n.sessions[0].startedAt,now);assert.throws(()=>beginExercise(n,'A2','g',base,now+2000),/Finalize/);const paused={...n,sessions:[transition(n.sessions[0],'pause',null,null,now+3000)]};assert.throws(()=>beginExercise(paused,'A1','g',base,now+4000),/Retome/);});
test('cardio can start first and is stored as timed activity, never kg volume',()=>{const d=addCardio(initial(),'A','Esteira',20,()=> 'cardio'),ex=catalogFor(d,base);const n=beginExercise(d,'e-cardio','g',ex,now);assert.equal(n.sessions[0].exerciseIntervals[0].exerciseId,'e-cardio');assert.equal(ex.at(-1).unit,'seg');assert.deepEqual(checked(n,base),n);});
test('Feito persists per set through backup and account isolation; undo does not discard values',()=>{let d=beginExercise(initial(),'A1','g',base,now),s=d.sessions[0];d.records.push({exercise:'A1',week:s.week,sessionId:s.id,sets:[{value:10,reps:5}],date:'',note:''});d=setDone(d,s.id,'A1',0,base,now+500);assert.equal(d.records[0].sets[0].done,true);const mem=new Map(),storage={getItem:k=>mem.get(k)??null,setItem:(k,v)=>mem.set(k,v)};const a=new Accounts(storage,base);a.open('one');a.edit(d);a.open('two');assert.deepEqual(a.data(),blank());a.open('one');assert.deepEqual(a.data(),checked(JSON.parse(JSON.stringify(d)),base));const undone=setDone(d,s.id,'A1',0,base,now+700);assert.deepEqual(undone.records[0].sets[0],{value:10,reps:5});const finished=markExerciseDone(d,s.id,'A1',true,base,now+1000);assert.throws(()=>setDone(finished,s.id,'A1',0,base),/Refazer/);});
test('Feito rejects incomplete set and other active exercise',()=>{const d=beginExercise(initial(),'A1','g',base,now),s=d.sessions[0];d.records.push({exercise:'A1',week:s.week,sessionId:s.id,sets:[{value:10,reps:null}],date:'',note:''});assert.throws(()=>setDone(d,s.id,'A1',0,base),/Preencha/);assert.throws(()=>setDone(d,s.id,'A2',0,base));});
test('five-workout professor plan survives backup, sync, finished sessions and trash',()=>{let seq=0;const made=createPlan(initial(),{teacher:'Gustado Saito da Silva Sauro',name:'Musculação para ganho de massa + Cardio leve',workouts:Array.from({length:5},(_,i)=>({name:'Treino '+i,subtitle:'Corpo todo',exercises:'Agachamento\nCardio: Esteira | 20 | Leve'}))},()=>String(++seq));validateCatalog(made.data,base);const ex=catalogFor(made.data,base);let d=beginExercise(made.data,ex.at(-1).id,'g',ex,now);assert.deepEqual(checked(d,base),d);const s=d.sessions[0];d.sessions[0]=transition(s,'finish',null,null,now+500);d.deletedWorkouts.push({id:'trash',title:'Teste',deletedAt:now+600,sessions:d.sessions,records:[]});d.sessions=[];assert.deepEqual(checked(d,base),d);});
test('catalog rejects conflicting seed identity, duplicate workouts and invalid cardio',()=>{const d=addCardio(initial(),'A','Esteira',20,()=> 'x');assert.throws(()=>checked({...d,catalog:{...d.catalog,exercises:[{...d.catalog.exercises[0],id:'A1'}]}},base));assert.throws(()=>addCardio(initial(),'A','X',0));assert.throws(()=>checked({...d,catalog:{...d.catalog,exercises:[{...d.catalog.exercises[0],durationMinutes:-1}]}},base));});
test('references remain restricted by gym and equipment and exclude current session',()=>{const d=initial();d.gyms.push({id:'other',name:'Outra'});d.sessions=[{id:'old',gymId:'g',startedAt:now-1000,status:'finished'},{id:'wrong',gymId:'other',startedAt:now-500,status:'finished'}];d.records=[{sessionId:'old',exercise:'A1',equipment:'Hack',sets:[{value:30,reps:12}]},{sessionId:'wrong',exercise:'A1',equipment:'Hack',sets:[{value:90,reps:3}]}];assert.equal(references(d,base[0],{id:'new',gymId:'g',startedAt:now},'Hack')[0].value,30);assert.equal(references(d,base[0],{id:'new',gymId:'g',startedAt:now},'Livre')[0],null);});
test('new picker offers zero through 1000 without silently rounding historic fractional data',()=>{const html=numericPicker(12.5,'A1',0,'value','Carga');assert.match(html,/value="0"/);assert.match(html,/value="1000"/);assert.match(html,/selected value="12.5"/);assert.doesNotMatch(html,/value="1001"/);});
test('immersive exercise exposes only its current series and supports interruption',()=>{const d=beginExercise(initial(),'A1','g',base,now);const html=workoutMarkup({data:d,exercises:base,session:d.sessions[0],day:'A',planId:'default',gymId:'g',openExercises:new Set(),week:d.sessions[0].week});assert.match(html,/session-sticky/);assert.match(html,/data-set-done/);assert.doesNotMatch(html,/data-add="A1"|data-set="1"/);assert.match(html,/data-set-done="A1"[^>]+disabled/);assert.match(html,/data-exercise-action="interrupt"/);assert.match(html,/data-note="A1"/);assert.match(html,/data-equipment="A1"/);assert.doesNotMatch(html,/data-ex="A2"/);assert.doesNotMatch(html,/Vamos treinar|Semana automática/);});

test('interruption preserves completed series and excludes the aborted interval and draft',()=>{
 let data=beginExercise(initial(),'A1','g',base,now);
 const {id,week}=data.sessions[0];
 const record={exercise:'A1',week,sessionId:id,date:'',note:'',source:'app',sets:[{value:30,reps:10},{value:40,reps:10},{value:null,reps:null}]};
 data.records.push(record);
 const cancelled=interruptExercise(data,id,'A1',base,now+800);
 assert.deepEqual(cancelled.sessions[0].exerciseIntervals,[]);
 assert.equal(cancelled.records[0].sets[0].value,null);
 data=setDone(data,id,'A1',0,base,now+500);
 const partial=interruptExercise(data,id,'A1',base,now+800);
 assert.equal(exerciseDuration(partial.sessions[0],'A1'),500);
 assert.equal(partial.records[0].sets[0].done,true);
 assert.deepEqual(partial.records[0].sets[1],{value:null,reps:null});
 assert.equal(partial.sessions[0].completedExerciseIds?.includes('A1')??false,false);
 assert.deepEqual(checked(partial,base),partial);
 const resumed=beginExercise(partial,'A1','g',base,now+900);
 assert.equal(resumed.sessions[0].exerciseIntervals.length,2);
});

test('rest replaces the series controls until the next series is requested',()=>{
 let data=beginExercise(initial(),'A1','g',base,now);
 const {id,week}=data.sessions[0];
 data.records.push({exercise:'A1',week,sessionId:id,date:'',note:'',sets:[{value:30,reps:10},{value:0,reps:12}]});
 data=setDone(data,id,'A1',0,base,now+500);
 const context={data,exercises:base,session:data.sessions[0],day:'A',openExercises:new Set(),week};
 const resting=workoutMarkup({...context,rest:{exerciseId:'A1',startedAt:now+500}});
 assert.match(resting,/data-rest-clock="\d+"/);
 assert.match(resting,/data-next-series/);
 assert.match(resting,/<fieldset hidden/);
 assert.doesNotMatch(resting,/data-complete-exercise|data-exercise-action="interrupt"/);
 const next=workoutMarkup(context);
 assert.match(next,/Finalizar série/);
 assert.doesNotMatch(next,/data-set="0"|data-rest-clock|Sua vez|data-set-done="A1"[^>]+disabled/);
 assert.deepEqual(seriesImprovement(setDone(data,id,'A1',1,base,now+900).records[0].sets,1),['reps']);
});

test('interrupting unrecorded cardio leaves no duration to add to history',()=>{
 const data=addCardio(initial(),'A','Esteira',20,()=> 'cardio'),exercises=catalogFor(data,base);
 const running=beginExercise(data,'e-cardio','g',exercises,now);
 const stopped=interruptExercise(running,running.sessions[0].id,'e-cardio',exercises,now+9000);
 assert.equal(exerciseDuration(stopped.sessions[0],'e-cardio'),0);
 assert.deepEqual(stopped.records,[]);
});

function progressionFixture(){
 const data=beginExercise(initial(),'A1','g',base,now);
 const active=data.sessions[0];
 for(let offset=9;offset>=1;offset--){
  const id='prior-'+offset;
  const startedAt=now-offset*86400000;
  data.sessions.push({id,day:active.day,week:active.week,gymId:active.gymId,status:'finished',startedAt,elapsed:1000,since:null,finishedAt:startedAt+1000});
  data.records.push({exercise:'A1',week:active.week,sessionId:id,equipment:'Hack',sets:[
   {value:offset===9?35:40.5,reps:10},
   {value:42,reps:offset<=2?9:8},
   {value:0,reps:12}
  ],date:'',note:'',source:'app'});
 }
 return {data,active};
}

test('progression counts equal pairs independently, including sequences beyond four',()=>{
 const {data,active}=progressionFixture(),exercise=base.find(e=>e.id==='A1');
 assert.deepEqual(loadProgression(data,exercise,active,' hack ',0),{value:40.5,reps:10,count:8});
 assert.deepEqual(loadProgression(data,exercise,active,'Hack',1),{value:42,reps:9,count:2});
 assert.deepEqual(loadProgression(data,exercise,active,'Hack',2),{value:0,reps:12,count:9});
 assert.equal(loadProgression(data,exercise,active,'Livre',0),null);
 assert.equal(loadProgression(data,exercise,{...active,gymId:'different'},'Hack',0),null);
 assert.equal(loadProgression(data,{...exercise,unit:'seg'},active,'Hack',0),null);
});

test('immersive fields show history before saving and completion writes only the current set',()=>{
 const {data,active}=progressionFixture();
 const markup=workoutMarkup({data,exercises:base,session:active,day:'A',planId:'default',gymId:'g',openExercises:new Set(),week:active.week});
 assert.match(markup,/selected value="40.5"/);
 assert.match(markup,/data-stage="increase"/);
 assert.match(markup,/<strong>8<\/strong>/);
 assert.equal(data.records.some(r=>r.sessionId===active.id),false);
 const confirmed=setDone(data,active.id,'A1',0,base,now+500);
 const record=confirmed.records.find(r=>r.sessionId===active.id);
 assert.equal(record.equipment,'Hack');
 assert.deepEqual(record.sets[0],{value:40.5,reps:10,done:true,completedAt:now+500});
 assert.deepEqual(record.sets[1],{value:null,reps:null});
 assert.deepEqual(checked(confirmed,base),confirmed);
 record.sets[1]={value:44,reps:7};
 const edited=setDone(confirmed,active.id,'A1',1,base,now+1000).records.find(r=>r.sessionId===active.id);
 assert.deepEqual(edited.sets[1],{value:44,reps:7,done:true,completedAt:now+1000});
});
