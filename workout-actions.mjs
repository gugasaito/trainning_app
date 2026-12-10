import {emptySets} from './core.mjs';
import {loadProgression,preferredEquipment} from './gyms.mjs';
import {transition} from './session.mjs';
import {exerciseAction} from './exercise-time.mjs';
import {programWeek,suggestedStart} from './program-weeks.mjs';
import {DEFAULT_ZONE,localDate} from './calendar.mjs';
export function beginWorkout(data,day,gymId,exercises,now=Date.now()){
 if(data.sessions.some(s=>s.status!=='finished'))throw Error('Finalize o treino atual primeiro.');
 if(!exercises.some(e=>e.day===day))throw Error('Treino não encontrado.');
 if(!data.gyms.some(g=>g.id===gymId))throw Error('Selecione ou cadastre a academia antes de iniciar.');
 const next=structuredClone(data);next.programStartDate??=suggestedStart(next,now);
 const s={...transition(null,'start',day,programWeek(next.programStartDate,now),now),gymId,programStartDate:next.programStartDate,timeZone:DEFAULT_ZONE};next.sessions.push(s);return next;
}
export function beginExercise(data,exerciseId,gymId,exercises,now=Date.now()){
 const e=exercises.find(e=>e.id===exerciseId);if(!e)throw Error('Exercício não encontrado.');
 let next=structuredClone(data),s=next.sessions.find(s=>s.status!=='finished');
 if(!s){next=beginWorkout(next,e.day,gymId,exercises,now);s=next.sessions.at(-1);}
 if(s.status==='paused')throw Error('Retome o treino antes de iniciar um exercício.');
 return exerciseAction(next,s.id,e.id,'start',exercises,now);
}
export function setDone(data,sessionId,exerciseId,index,exercises,now=Date.now()){
 const next=structuredClone(data),s=next.sessions.find(s=>s.id===sessionId),e=exercises.find(e=>e.id===exerciseId);
 let r=next.records.find(r=>r.sessionId===sessionId&&r.exercise===exerciseId);
 let st=r?.sets[index];
 if(!s||!e||!Number.isInteger(index)||index<0||index>=(r?.sets.length??e.sets))throw Error('Preencha a série antes de marcar Feito.');
 if(s.completedExerciseIds?.includes(e.id))throw Error('Use Refazer exercício para alterar.');
 if(s.status!=='running'||s.exerciseIntervals?.at(-1)?.exerciseId!==exerciseId||s.exerciseIntervals.at(-1).endedAt!==null)throw Error('Inicie este exercício para marcar a série.');
 if(st?.done){delete st.done;delete st.completedAt;return next;}
 if(st?.value==null&&st?.reps==null&&index===(r?.sets.findIndex(set=>!set.done)??0)){
  const equipment=r?.equipment??preferredEquipment(next,e,s);
  const reference=loadProgression(next,e,s,equipment,index);
  if(reference){
   if(!r){
    r={exercise:e.id,week:s.week,sessionId:s.id,...(s.weekYear===undefined?{}:{weekYear:s.weekYear}),equipment,sets:emptySets(e),date:localDate(now),note:'',source:'app'};
    next.records.push(r);
   }
   st=r.sets[index];
   st.value=reference.value;st.reps=reference.reps;
  }
 }
 if(st?.value==null||(e.unit!=='seg'&&st.reps==null))throw Error('Preencha a carga e as repetições da série.');
 st.done=true;st.completedAt=now;return next;
}
export function exerciseDuration(session,id,now=Date.now()) {return (session?.exerciseIntervals??[]).filter(i=>i.exerciseId===id).reduce((n,i)=>n+Math.max(0,(i.endedAt??now)-i.startedAt),0);}

export function recordCardioDuration(data,sessionId,exercises,now=Date.now()){
 const next=structuredClone(data),s=next.sessions.find(s=>s.id===sessionId);if(!s)return next;
 for(const e of exercises.filter(e=>e.day===s.day&&e.kind==='cardio')){const ms=exerciseDuration(s,e.id,now);if(!ms)continue;let r=next.records.find(r=>r.sessionId===s.id&&r.exercise===e.id);if(!r){r={exercise:e.id,week:s.week,sessionId:s.id,...(s.weekYear===undefined?{}:{weekYear:s.weekYear}),equipment:'',sets:[{value:null,reps:null}],note:'',date:'',source:'app'};next.records.push(r);}const lastFinish=s.resumptions?.at(-1)?.finishedAt;const previousMs=lastFinish===undefined?null:(s.exerciseIntervals??[]).filter(i=>i.exerciseId===e.id&&i.startedAt<lastFinish).reduce((n,i)=>n+Math.max(0,Math.min(i.endedAt??lastFinish,lastFinish)-i.startedAt),0);if(r.sets[0].value===null||(r.source==='app'&&previousMs!==null&&r.sets[0].value===Math.floor(previousMs/1000)))r.sets[0].value=Math.floor(ms/1000);}
 return next;
}

export function interruptExercise(data,sessionId,exerciseId,exercises,now=Date.now()){
 const next=exerciseAction(data,sessionId,exerciseId,'stop',exercises,now);
 const session=next.sessions.find(s=>s.id===sessionId),last=session.exerciseIntervals.at(-1);
 const record=next.records.find(r=>r.sessionId===sessionId&&r.exercise===exerciseId);
 const committed=(record?.sets??[]).filter(set=>set.done&&set.completedAt>=last.startedAt&&set.completedAt<=now);
 if(committed.length)last.endedAt=Math.max(...committed.map(set=>set.completedAt));
 else session.exerciseIntervals.pop();
 for(const set of record?.sets??[]){
  if(!set.done){set.value=null;set.reps=null;}
 }
 return next;
}

export function seriesImprovement(sets,index){
 const current=sets[index],previous=sets[index-1];
 if(!current?.done||!previous?.done)return [];
 return ['value','reps'].filter(key=>Number.isFinite(previous[key])&&current[key]>previous[key]);
}
