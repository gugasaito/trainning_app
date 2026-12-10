import {startPhotoRotation} from './photo-rotation.mjs';
import {workoutCountdown,startRestClock,bindSlideActions,fadeWorkout} from './workout-effects.mjs';
import {bodyCompositionRange,bodyCompositionPanel,bodyMeasurementDialog,evolutionTabs,updateBodyMeasurement} from './body-composition.mjs';
import {evolutionRange,evolutionSummary,evolutionPanel,bodyProfileAt} from './evolution.mjs';
import {feedbackKind,feedbackIcon} from './feedback.mjs';
import {historyWeeks} from './history-weeks.mjs';
import {historyHeader,historyDetails,historyWeekHeading,summaryMetric} from './history-presentation.mjs';
import {reopenWorkout,resumeDialog} from './reopen-workout.mjs';
import {activityHub,activityCard} from './activities-ui.mjs';
import {workoutMarkup,exerciseMarkup,planDialog,draftWorkout,duration} from './training-ui.mjs';
import {catalogFor,plansFor,createPlan,addCardio} from './plans.mjs';
import {beginWorkout,beginExercise,setDone,exerciseDuration,recordCardioDuration,interruptExercise,seriesImprovement} from './workout-actions.mjs';
import {transition,elapsed} from './session.mjs';
import {markExerciseDone} from './exercise-time.mjs';
import {enhanceHeartCharts} from './heart-chart.mjs';
import {healthPage,healthCard} from './health-ui.mjs';
import {programWeek,suggestedStart,validStart,displayedWeek,progressivePeriods,progressiveRows} from './program-weeks.mjs';
import {calendarNow,sessionCalendar,periodLabel,calendarRows,historyPeriods,localDate} from './calendar.mjs';
import {trainingTime,timeLabel} from './training-time.mjs';
import {deleteWorkout,restoreWorkout} from './history-actions.mjs';
import {addGym,gymName,references,normalized,preferredEquipment} from './gyms.mjs';
import {emptySets,metrics,weekly,exerciseWeek} from './core.mjs';
import {checked} from './accounts.mjs';
import {seed as source,accounts,getData,saveData,onChange,exportData,trainingControls} from './tracker.mjs';
startPhotoRotation();
const $=s=>document.querySelector(s),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>n===null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1});
let evolutionTab='training',bodyMetric='weightKg',bodyPeriod={mode:'week',start:'',end:''};
let evolutionMode='week',evolutionStart='',evolutionEnd='';
let planId='default',openExercises=new Set();
let seed=source,state,page='train',day='A',week=1,selected='A1',fatal=false,saving=false,selectedSession='',lastOwner=null,selectedGym='',chartGym='',chartEquipment='*',chartYear=calendarNow().year;
const get=(id,w=week)=>state.records.find(r=>r.exercise===id&&r.week===w&&(selectedSession==='legacy'?!r.sessionId:r.sessionId===selectedSession));
const dateLabel=s=>new Date(s.startedAt).toLocaleString('pt-BR',{timeZone:s.timeZone||'America/Sao_Paulo'});
function sessionOptions(){return state.sessions.filter(s=>s.day===day&&s.week===week).map(s=>`<option value="${esc(s.id)}" ${selectedSession===s.id?'selected':''}>${dateLabel(s)} · ${esc(gymName(state,s.gymId))} · ${s.status==='finished'?'Finalizado':s.status==='paused'?'Pausado':'Em andamento'}</option>`).join('');}
function message(t,kind=feedbackKind(t)){$('#notice').dataset.state=kind;$('#notice').textContent=feedbackIcon(kind)+' '+t;clearTimeout(message.timer);message.timer=setTimeout(()=>$('#notice').textContent='',6000)}
function save(next){try{saving=true;saveData(next);state=getData();return true}catch{message('Não foi possível salvar. Exporte um backup e libere espaço no aparelho.');state=getData();return false}finally{saving=false}}
function persist(){return save(state)}
function record(e){if(!selectedSession)throw Error('Inicie um treino primeiro.');let r=get(e.id);if(!r){r={exercise:e.id,week,...(selectedSession==='legacy'?{}:{sessionId:selectedSession,...(state.sessions.find(s=>s.id===selectedSession)?.weekYear!==undefined?{weekYear:state.sessions.find(s=>s.id===selectedSession).weekYear}:{})}),equipment:preferredEquipment(state,e,state.sessions.find(s=>s.id===selectedSession)),sets:emptySets(e),date:selectedSession==='legacy'?'':localDate(),note:'',source:'app'};state.records.push(r)}return r}
const options=()=>seed.exercises.map(e=>`<option value="${e.id}" ${e.id===selected?'selected':''}>${e.day} · ${esc(e.name)}</option>`).join('');
function stats(e,r){const m=metrics(r,e);return `<span>${e.unit==='seg'?'Tempo':'Volume'}: <b>${fmt(m.total)} ${e.unit==='seg'?'s':'kg × reps'}</b></span><span class="${m.incomplete?'warn':''}">${m.incomplete?m.incomplete+' série incompleta':m.complete+' séries completas'}</span>`}
function exerciseCard(e,i){return exerciseMarkup(e,i,{data:state,session:state.sessions.find(s=>s.id===selectedSession),week,gymId:selectedGym,open:openExercises.has(e.id),editing:page==='edit'});}

function exerciseCompleted(session){const done=session?.completedExerciseIds??[];return done.length?`<div class="exercise-completed-summary"><strong>✓ ${done.length} exercício(s) marcado(s) como executado(s)</strong></div>`:'';}
function exerciseHistory(session){if(!session?.exerciseIntervals?.length)return '';return `<details class="exercise-history"><summary>Intervalos dos exercícios · ${session.exerciseIntervals.length}</summary><ul>${session.exerciseIntervals.map(i=>`<li><strong>${esc(seed.exercises.find(e=>e.id===i.exerciseId)?.name||i.exerciseId)}</strong> · ${new Date(i.startedAt).toLocaleTimeString('pt-BR')} – ${i.endedAt===null?'Em andamento':new Date(i.endedAt).toLocaleTimeString('pt-BR')} · ${timeLabel((i.endedAt??Date.now())-i.startedAt)}</li>`).join('')}</ul></details>`}
function chart(title,values,unit){const max=Math.max(1,...values.filter(v=>v!==null)),x=i=>48+i*480/Math.max(1,values.length-1),y=v=>170-v/max*135;let path='',last=false;values.forEach((v,i)=>{if(v===null){last=false;return}path+=`${last?'L':'M'}${x(i)},${y(v)} `;last=true});return `<article class="card"><h2>${esc(title)}</h2><p class="legend">${esc(title)} · ${unit}</p>${values.some(v=>v!==null)?`<svg class="chart" viewBox="0 0 560 218" role="img" aria-label="${esc(title)} em ${unit}, por semana"><text x="4" y="37">${fmt(max)}</text><text x="28" y="174">0</text><path d="M48 35H530 M48 102H530 M48 170H530" fill="none" stroke="#e3e9de"/><path d="${path}" fill="none" stroke="#547d24" stroke-width="3"/>${values.map((v,i)=>`${v===null?'':`<circle cx="${x(i)}" cy="${y(v)}" r="4" fill="#547d24"><title>Semana ${i+1}: ${fmt(v)} ${unit}</title></circle>`}${i%Math.max(1,Math.ceil(values.length/12))===0?`<text x="${x(i)}" y="192" text-anchor="middle">${i+1}</text>`:''}`).join('')}<text x="280" y="214" text-anchor="middle">Semana do programa</text></svg>`:'<p class="muted">Ainda não há dados para este gráfico.</p>'}<details><summary>Ver valores por semana</summary><div class="scroll"><table><thead><tr><th>Semana</th><th>${unit}</th></tr></thead><tbody>${values.map((v,i)=>`<tr><td>${i+1}</td><td>${fmt(v)}</td></tr>`).join('')}</tbody></table></div></details></article>`}
let rest=null,countingDown=false;
async function startWithCountdown(validate){
 const owner=accounts.uid;
 validate();
 if(countingDown)return false;
 countingDown=true;
 try{
  return await workoutCountdown(()=>{
   if(accounts.uid!==owner||page!=='train'||!save(validate()))return false;
   rest=null;
   render();
   scrollTo(0,0);
   return true;
  });
 }finally{countingDown=false;}
}
function render(){if(fatal)return;
 document.body.classList.toggle('workout-active',page==='train'&&!!state?.sessions.some(s=>s.status!=='finished'));seed={...source,exercises:catalogFor(state,source.exercises)};if(!state){$('#app').innerHTML='<h1>Seu histórico, na sua conta.</h1><p>Entre com Google acima para acessar seus treinos. Cada conta começa com um histórico vazio.</p>';return;}const active=state.sessions.find(s=>s.status!=='finished');if(lastOwner!==accounts.uid){evolutionTab='training';bodyMetric='weightKg';bodyPeriod={mode:'week',start:'',end:''};evolutionMode='week';evolutionStart=evolutionEnd='';selectedSession='';page='train';selectedGym='';chartGym='';chartEquipment='*';planId='default';openExercises.clear();rest=null;lastOwner=accounts.uid;}if(page==='train'){if(active){day=active.day;week=active.week;selectedSession=active.id;}else {selectedSession='';week=state.programStartDate?programWeek(state.programStartDate):1;}}else if(selectedSession!=='legacy'&&!state.sessions.some(s=>s.id===selectedSession&&s.day===day&&s.week===week))selectedSession='';
 document.querySelectorAll('nav button').forEach(b=>{b.classList.toggle('active',b.dataset.page===(page==='edit'?'history':page));b.setAttribute('aria-current',b.dataset.page===(page==='edit'?'history':page)?'page':'false')});const currentSession=state.sessions.find(s=>s.id===selectedSession);if(currentSession)selectedGym=currentSession.gymId||'';
 const maxWeek=Math.max(12,week,...state.records.map(r=>r.week));document.body.classList.toggle('workout-is-active',page==='train'&&!!active);document.body.classList.toggle('history-page',page==='history');
 if(page==='train'){$('#app').innerHTML=workoutMarkup({data:state,exercises:seed.exercises,session:active,day,planId,gymId:selectedGym,openExercises,week,rest:rest?.sessionId===active?.id?rest:null});startRestClock();}

 if(page==='edit'){
 const session=state.sessions.find(s=>s.id===selectedSession);
 $('#app').innerHTML=`<div class="eyebrow">HISTÓRICO · EDIÇÃO</div><h1>Editar ${esc(plansFor(state,source.exercises).flatMap(p=>p.workouts).find(w=>w.id===day)?.name||'Treino '+day)}.</h1><p class="muted">${session?'Semana '+displayedWeek(session,state):'Semana '+week+' do histórico anterior'}${session?' · '+esc(dateLabel(session))+' · '+esc(gymName(state,session.gymId)):' · Registro semanal anterior'}</p><button data-back-history>Voltar ao Histórico</button><p class="muted">Alterações salvas automaticamente nesta conta. Esta edição não reabre nem reinicia o cronômetro.</p>${session&&!session.gymId?`<div class="toolbar"><label>Academia<select id="gym-select"><option value="">Selecione a academia</option>${state.gyms.map(g=>`<option value="${esc(g.id)}">${esc(g.name)}</option>`).join('')}</select></label><button id="assign-gym">Associar academia à sessão</button></div>`:''}<div class="grid">${seed.exercises.filter(e=>e.day===day).map(exerciseCard).join('')}</div><button data-back-history>Voltar ao Histórico</button>`;
 }
 if(page==='charts'&&evolutionTab==='body'){
  $('#app').innerHTML=evolutionTabs(evolutionTab)+bodyCompositionPanel(state.bodyProfile??[],bodyMetric,bodyPeriod);
 }
 if(page==='charts'&&evolutionTab==='training'){const range=evolutionRange(evolutionMode,evolutionStart,evolutionEnd),summary=range?evolutionSummary(historyWeeks(state,seed.exercises).flatMap(p=>p.entries),seed.exercises,range):null;const panel=evolutionPanel({mode:evolutionMode,start:evolutionStart,end:evolutionEnd,range,summary,profile:bodyProfileAt(state.bodyProfile,localDate()),fmt,esc,metric:summaryMetric});const dated=progressiveRows(state),chartWeeks=Math.max(12,week,...dated.map(r=>r.week));const scope=dated.filter(r=>!chartGym||(chartGym==='unknown'?!state.sessions.find(s=>s.id===r.sessionId)?.gymId:state.sessions.find(s=>s.id===r.sessionId)?.gymId===chartGym));const e=seed.exercises.find(e=>e.id===selected),variants=[...new Set(scope.filter(r=>r.exercise===e.id).map(r=>r.equipment||''))],individual=scope.filter(r=>chartEquipment==='*'||normalized(r.equipment)===normalized(chartEquipment)),ms=Array.from({length:chartWeeks},(_,i)=>exerciseWeek(individual,e,i+1)),totals=Array.from({length:chartWeeks},(_,i)=>weekly(scope,seed.exercises,i+1));$('#app').innerHTML=`${evolutionTabs(evolutionTab)}${panel}<h2>Gráficos por semana do programa</h2><label>Academia dos gráficos<select id="chart-gym"><option value="">Todas as academias</option>${state.gyms.map(g=>`<option value="${esc(g.id)}" ${chartGym===g.id?'selected':''}>${esc(g.name)}</option>`).join('')}<option value="unknown" ${chartGym==='unknown'?'selected':''}>Academia não informada (histórico anterior)</option></select></label>${chart('Volume total semanal',totals.map(t=>t.total),'kg × reps')}<label>Exercício<select id="exercise">${options()}</select></label><label>Aparelho/variação do exercício<select id="chart-equipment"><option value="*">Todos os aparelhos</option>${variants.map(v=>`<option value="${esc(v)}" ${chartEquipment===v?'selected':''}>${esc(v||'Padrão')}</option>`).join('')}</select></label><p class="muted">${totals.reduce((n,t)=>n+t.incomplete,0)} série(s) incompleta(s) no histórico. Pranchas ficam fora do volume em kg.</p>${chart(e.day+' · '+e.name+' — '+(e.unit==='seg'?'tempo total':'volume'),ms.map(m=>m.total),e.unit==='seg'?'s':'kg × reps')}${chart(e.day+' · '+e.name+' — '+(e.unit==='seg'?'tempo médio':'carga média'),ms.map(m=>m.mean),e.unit==='seg'?'s':'kg')}`}
 if(page==='history'){
 const periods=historyWeeks(state,seed.exercises);
 const volume=rs=>weekly(rs.map(r=>({...r,week:1})),seed.exercises,1);
 $('#app').innerHTML=`<div class="eyebrow">SEU PERCURSO</div><h1>Histórico por semana.</h1><p class="muted">Semanas progressivas, de segunda a domingo. As semanas registradas anteriormente foram preservadas.</p>${periods.map(p=>`<section class="history-week" aria-label="${esc(p.label)}">${historyWeekHeading(p,fmt(volume(p.entries.flatMap(g=>g.records)).total))}${p.entries.map(g=>{if(g.kind==='activity')return activityCard(g.activity);const m=volume(g.records),t=trainingTime(g.session),title=g.session?`${plansFor(state,source.exercises).flatMap(p=>p.workouts).find(w=>w.id===g.day)?.name||'Treino '+g.day} · ${dateLabel(g.session)} · ${gymName(state,g.session.gymId)}`:`Treino ${g.day} · Registro semanal anterior`;return `<article class="card history-workout">${historyHeader({name:plansFor(state,source.exercises).flatMap(p=>p.workouts).find(w=>w.id===g.day)?.name||'Treino '+g.day,session:g.session,gym:g.session?gymName(state,g.session.gymId):null})}<p class="session-duration">${t?`Tempo decorrido: <strong>${timeLabel(t.total)}</strong> · Tempo ativo: <strong>${timeLabel(t.active)}</strong>`:'Duração não registrada no histórico anterior'}</p><p>${g.session?.status==='running'?'Em andamento':g.session?.status==='paused'?'Pausado':g.session?'Finalizado':'Registro semanal preservado'} · <b>${fmt(m.total)} kg × reps</b>${m.incomplete?' · '+m.incomplete+' série incompleta':''}</p>${exerciseCompleted(g.session)}${historyDetails(g.records,seed.exercises,g.session)}${exerciseHistory(g.session)}${healthCard(g.session?.health,g.session,{history:true})}${g.session?.status==='finished'?`<button class="resume-finished" data-reopen-workout="${esc(g.id)}" ${active?'disabled title="Finalize o treino ativo antes de retomar outro"':''}>↻ Retomar este treino</button> `:''}<button data-session-edit="${esc(g.id)}" data-week="${g.week}" data-day-edit="${g.day}">Editar</button> <button class="danger" data-delete-workout="${esc(g.id)}" data-week="${g.week}" data-delete-day="${g.day}" data-delete-title="${esc(p.label+' · '+title)}">Excluir treino</button></article>`}).join('')}</section>`).join('')||'<p>Nenhum registro ainda.</p>'}<details class="card"><summary>Lixeira · ${state.deletedWorkouts.length} treino(s)</summary><p class="muted">Treinos aqui não entram nos gráficos ou nas referências de carga.</p>${state.deletedWorkouts.map(t=>`<article class="card"><h3>${esc(t.title)}</h3><small>Excluído em ${new Date(t.deletedAt).toLocaleString('pt-BR')}</small><p><button data-restore-workout="${esc(t.id)}">Restaurar treino</button></p></article>`).join('')||'<p>Lixeira vazia.</p>'}</details>`;
 }
 if(page==='health')$('#app').innerHTML=healthPage(state);
 if(page==='backup')$('#app').innerHTML=`<div class="eyebrow">SEUS DADOS</div><h1>Guarde sua evolução.</h1><p><button id="check-app-update">Buscar atualização</button></p><article class="card"><h2>Backup JSON</h2><p class="muted">O histórico desta conta é salvo no aparelho e enviado à nuvem quando há conexão. Confira a confirmação de sincronização acima. Exporte antes de limpar dados, mudar de endereço ou trocar de iPhone.</p><button class="primary" id="export">Exportar backup</button><hr><h3>Restaurar backup</h3><p class="muted">A restauração substitui o histórico desta versão após sua confirmação. Aceita o formato v2; backups antigos precisam de adaptação.</p><label>Selecione um arquivo JSON<input id="restore" type="file" accept=".json,application/json"></label><div id="import-review"></div></article><article class="card"><h2>Sobre os dados</h2><p class="muted">23 exercícios do programa A/B/C. Contas novas começam sem registros. Importe seu backup JSON para recuperar uma planilha ou histórico anterior. O volume soma carga × repetições das séries completas; pranchas somam segundos. A média usa as cargas/tempos preenchidos, como na planilha.</p><p class="muted">Uma entrada por exercício em cada sessão. O volume semanal soma todas as sessões e o histórico anterior. Novas sessões recebem a semana progressiva pela data de início; a contagem avança às segundas-feiras. As datas são opcionais. O backup completo inclui as durações dos treinos.</p><h3>Instalar no iPhone</h3><p class="muted">Abra o endereço HTTPS no Safari → Compartilhar → Adicionar à Tela de Início → Abrir como App (se disponível). Aguarde “Disponível offline” antes de usar sem internet.</p></article>`;
 if(page==='health'||page==='train'&&!active)$('#app').insertAdjacentHTML('beforeend',activityHub(state));
 enhanceHeartCharts($('#app'));
}
function showBodyPoint(point){
 if(point)$('#body-chart-point').textContent=point.dataset.bodyPoint;
}
document.addEventListener('focusin',ev=>showBodyPoint(ev.target.closest('[data-body-point]')));
bindSlideActions(document);
document.addEventListener('click',async ev=>{
 showBodyPoint(ev.target.closest('[data-body-point]'));
 const b=ev.target.closest('button');if(!b||fatal||!state)return;
 if(b.id==='check-app-update'){await checkAppUpdate(b);return;}
 if(b.hasAttribute('data-slide-action')&&(ev.detail>0||ev.pointerType))return;
 if(b.dataset.evolutionTab){evolutionTab=b.dataset.evolutionTab;render();$('[data-evolution-tab="'+evolutionTab+'"]').focus();return;}
 if(b.dataset.bodyMetric){bodyMetric=b.dataset.bodyMetric;render();$('[data-body-metric="'+bodyMetric+'"]').focus();return;}
 if(b.dataset.bodyEntry){
  $('#body-measurement-dialog')?.remove();
  const date=b.dataset.bodyEntry==='+'?localDate():b.dataset.bodyEntry;
  const row=b.dataset.bodyEntry==='+'?undefined:state.bodyProfile?.find(item=>item.date===date);
  $('#app').insertAdjacentHTML('beforeend',bodyMeasurementDialog(date,row));
  $('#body-measurement-dialog').showModal();
  return;
 }
if(b.dataset.expand){const id=b.dataset.expand;if(openExercises.has(id))openExercises.delete(id);else openExercises.add(id);render();return;}
if(b.hasAttribute('data-next-series')){
 rest=null;
 render();
 fadeWorkout($('#app'));
 document.querySelector('.your-turn .series-heading strong')?.focus({preventScroll:true});
 return;
}
if(b.dataset.setDone){
 try{
  const id=b.dataset.setDone,index=Number(b.dataset.index),now=Date.now();
  const next=setDone(getData(),selectedSession,id,index,seed.exercises,now);
  if(save(next)){
   const exercise=seed.exercises.find(e=>e.id===id);
   const sets=next.records.find(r=>r.sessionId===selectedSession&&r.exercise===id).sets;
   if(exercise.kind!=='cardio'&&sets[index].done){
    if(sets.some(set=>!set.done))rest={sessionId:selectedSession,exerciseId:id,startedAt:now};
    const improved=seriesImprovement(sets,index);
    const label=improved.length===2?'Mais carga e repetições!':improved.includes('reps')?'Mais repetições!':improved.length?(exercise.unit==='seg'?'Mais tempo!':'Mais carga!'):'';
    message(label||'Série concluída.');
   }
   render();
   if(exercise.kind!=='cardio'&&sets[index].done)fadeWorkout($('#app'));
   document.querySelector('[data-next-series], .exercise-immersive [data-complete-exercise]:enabled')?.focus({preventScroll:true});
  }
 }catch(e){message(e.message,'error');}
 return;
}
if(b.dataset.reopenWorkout){const session=getData().sessions.find(s=>s.id===b.dataset.reopenWorkout);if(!session||session.status!=='finished')return;$('#app').insertAdjacentHTML('beforeend',resumeDialog(session.id,!!session.health));$('#resume-workout-dialog').showModal();return;}
if(b.dataset.confirmResume){try{const next=reopenWorkout(getData(),b.dataset.confirmResume);if(save(next)){page='train';openExercises.clear();document.querySelector('#resume-workout-dialog')?.remove();render();scrollTo(0,0);message('Treino retomado. Seus dados foram mantidos; escolha o exercício para continuar.');}}catch(e){message(e.message,'error');}return;}
if(b.dataset.workoutAction){try{const action=b.dataset.workoutAction;if(action==='start'){const workout=day,gym=selectedGym;await startWithCountdown(()=>beginWorkout(getData(),workout,gym,seed.exercises));return;}let next=getData();if(action==='finish')next=recordCardioDuration(next,selectedSession,seed.exercises);const i=next.sessions.findIndex(s=>s.status!=='finished');next.sessions[i]=transition(next.sessions[i],action);if(save(next)){rest=null;render();if(action==='finish'){window.dispatchEvent(new Event('fullbody:session-finished'));message('Treino finalizado! Sincronização pendente.');}}}catch(e){message(e.message,'error');}return;}
if(b.id==='more-workouts'){$('.workout-tabs').scrollBy({left:200,behavior:'smooth'});return;}
if(b.id==='choose-plan'){$('#app').insertAdjacentHTML('beforeend',planDialog(state,source.exercises));$('#plan-dialog').showModal();return;}
if(b.hasAttribute('data-close-dialog')){b.closest('dialog').remove();return;}
if(b.dataset.plan){planId=b.dataset.plan;day=plansFor(state,source.exercises).find(p=>p.id===planId).workouts[0].id;openExercises.clear();render();return;}
if(b.id==='add-draft-workout'){const count=document.querySelectorAll('.draft-workout').length;if(count>=26)return;$('#draft-workouts').insertAdjacentHTML('beforeend',draftWorkout(count));return;}
if(b.id==='add-cardio'||b.id==='add-gym'){const cardio=b.id==='add-cardio';$('#app').insertAdjacentHTML('beforeend',`<dialog id="entry-dialog"><div class="dialog-heading"><h2>${cardio?'Adicionar cardio':'Adicionar academia'}</h2><button data-close-dialog aria-label="Fechar">×</button></div><form id="${cardio?'new-cardio':'new-gym'}"><label>Nome<input name="name" required maxlength="${cardio?150:100}"></label>${cardio?'<label>Duração prevista (minutos)<input name="minutes" required type="number" min="1" max="1000" value="20"></label>':''}<button type="submit" class="finish-exercise">Adicionar</button></form></dialog>`);$('#entry-dialog').showModal();return;}
if(b.dataset.completeExercise||b.dataset.redoExercise){try{const done=!!b.dataset.completeExercise,id=b.dataset.completeExercise||b.dataset.redoExercise;let updated=getData();const ex=seed.exercises.find(e=>e.id===id);if(done&&ex?.kind==='cardio'){state=recordCardioDuration(updated,selectedSession,seed.exercises);const rec=record(ex);if(rec.sets[0].value===null){rec.sets[0].value=Math.floor(exerciseDuration(updated.sessions.find(s=>s.id===selectedSession),id)/1000);rec.sets[0].done=true;rec.sets[0].completedAt=Date.now();}updated=state;}if(save(markExerciseDone(updated,selectedSession,id,done,seed.exercises))){rest=null;render();if(done){scrollTo(0,0);fadeWorkout($('#app'));}message(done?'Exercício finalizado! Seus dados estão protegidos.':'Exercício liberado. Dados anteriores preservados; toque em Iniciar exercício para um novo intervalo.');}}catch(e){message(e.message,'error');}return;}if(b.dataset.exerciseAction){
 try{
  const id=b.dataset.exerciseId,gym=selectedGym;
  const starting=b.dataset.exerciseAction==='start';
  if(!starting&&!confirm('Interromper este exercício? O que já foi registrado será preservado.'))return;
  const start=()=>beginExercise(getData(),id,gym,seed.exercises);
  const saved=starting?(selectedSession?save(start()):await startWithCountdown(start)):save(interruptExercise(getData(),selectedSession,id,seed.exercises));
  if(saved){
   rest=null;
   openExercises.delete(id);
   render();
   scrollTo(0,0);
   if(starting){
    document.querySelector('.exercise-immersive .exercise-expand')?.focus({preventScroll:true});
   }else message('Exercício interrompido. Séries concluídas preservadas.');
  }
 }catch(e){message(e.message,'error');}
 return;
}
if(b.id==='confirm-program-start'){try{const start=$('#program-start').value;if(!validStart(start))throw Error('Selecione uma segunda-feira.');programWeek(start);if(confirm('Usar esta data como início da Semana 1? As semanas antigas registradas serão preservadas.')){state.programStartDate=start;persist();render();}}catch(e){message(e.message,'error');}return;}if(b.hasAttribute('data-back-history')){page='history';selectedSession='';render();scrollTo(0,0);return;}if(b.dataset.deleteWorkout){try{if(!confirm('Mover este treino para a lixeira? Suas séries e duração sairão do histórico, gráficos e referências. Você poderá restaurá-lo na aba Histórico.'))return;const next=deleteWorkout(state,{id:b.dataset.deleteWorkout,week:Number(b.dataset.week),day:b.dataset.deleteDay,title:b.dataset.deleteTitle},seed.exercises);if(save(next)){selectedSession='';render();message('Treino movido para a lixeira. Para desfazer, abra Lixeira → Restaurar treino.');}}catch(e){message(e.message,'error');}return;}if(b.dataset.restoreWorkout){try{if(save(restoreWorkout(state,b.dataset.restoreWorkout,seed.exercises))){render();message('Treino restaurado. Sincronização pendente.');}}catch(e){message(e.message,'error');}return;}if(b.id==='assign-gym'){const id=$('#gym-select').value;if(!state.gyms.some(g=>g.id===id)){message('Selecione uma academia.');return;}if(confirm('Associar esta sessão antiga à academia selecionada? Suas séries serão mantidas.')){state.sessions.find(s=>s.id===selectedSession).gymId=id;persist();render();}return;}if(b.dataset.sessionEdit){const active=state.sessions.find(s=>s.status!=='finished');if(active){message('Finalize o treino ativo antes de editar o histórico.');return;}selectedSession=b.dataset.sessionEdit;week=Number(b.dataset.week);day=b.dataset.dayEdit;page='edit';render();scrollTo(0,0);return;}if(b.dataset.page){page=b.dataset.page;render();scrollTo(0,0)}if(b.dataset.day){openExercises.clear();if(state.sessions.some(s=>s.status!=='finished')){message('Finalize o treino ativo antes de trocar de treino.');return;}day=b.dataset.day;selectedSession='';render()}if(b.dataset.edit){[week,day]=b.dataset.edit.split(':');week=Number(week);page='train';render();scrollTo(0,0)}if(b.dataset.add){const e=seed.exercises.find(e=>e.id===b.dataset.add),r=record(e);if(r.sets.length>=20)return message('Limite de 20 séries por exercício.');r.sets.push({value:null,reps:null});persist();render()}if(b.id==='export')download(state);});
function download(data){exportData(data)}
document.addEventListener('input',ev=>{const t=ev.target;if(fatal||!state)return;if(t.dataset.field){const raw=t.value.trim().replace(',','.'),v=raw===''?null:Number(raw);if(v!==null&&(!/^\d+(\.\d*)?$/.test(raw)||!Number.isFinite(v)||v<0||v>100000||(t.dataset.field==='reps'&&!Number.isInteger(v)))){t.setCustomValidity('Use um número válido e não negativo. Repetições devem ser inteiras.');t.reportValidity();return}t.setCustomValidity('');const e=seed.exercises.find(e=>e.id===t.closest('[data-ex]').dataset.ex),r=record(e);const set=r.sets[Number(t.dataset.set)],entry=t.closest('.series-entry');
 if(set.value==null&&set.reps==null&&entry?.querySelector('.load-progression')){
  const other=t.dataset.field==='value'?'reps':'value';
  const shown=entry.querySelector('[data-field="'+other+'"]').value;
  set[other]=shown===''?null:Number(shown);
 }
 set[t.dataset.field]=v;persist();const button=t.closest('.series-entry')?.querySelector('.set-done');
 if(button&&t.closest('.exercise-immersive')&&e.kind!=='cardio'){
  const set=get(e.id)?.sets[Number(t.dataset.set)];
  button.disabled=set?.value==null||(e.unit!=='seg'&&set?.reps==null);
 }if($('#stat-'+e.id))$('#stat-'+e.id).innerHTML=stats(e,r)}if(t.dataset.note){record(seed.exercises.find(e=>e.id===t.dataset.note)).note=t.value;persist()}});
document.addEventListener('change',async ev=>{const t=ev.target;if(fatal||!state)return;if(['body-period','body-period-start','body-period-end'].includes(t.id)){
 if(t.id==='body-period'){
  bodyPeriod.mode=t.value;
  if(t.value==='custom'&&!bodyPeriod.start&&!bodyPeriod.end){
   [bodyPeriod.start,bodyPeriod.end]=bodyCompositionRange('week');
  }
 }else{
  bodyPeriod[t.id==='body-period-start'?'start':'end']=t.value;
 }
 render();
 $('#'+t.id).focus();
 return;
}if(['evolution-period','evolution-start','evolution-end'].includes(t.id)){if(t.id==='evolution-period')evolutionMode=t.value;if(t.id==='evolution-start')evolutionStart=t.value;if(t.id==='evolution-end')evolutionEnd=t.value;render();return;}if(t.id==='chart-year'){chartYear=Number(t.value);render();return;}if(t.id==='gym-select'){selectedGym=t.value;render();return;}if(t.id==='chart-gym'){chartGym=t.value;chartEquipment='*';render();return;}if(t.id==='chart-equipment'){chartEquipment=t.value;render();return;}if(t.dataset.equipment){record(seed.exercises.find(e=>e.id===t.dataset.equipment)).equipment=t.value.trim();persist();render();return;}if(t.id==='session-select'){selectedSession=t.value;render();return;}if(t.id==='exercise'){selected=t.value;chartEquipment='*';render()}if(t.dataset.date){record(seed.exercises.find(e=>e.id===t.dataset.date)).date=t.value;persist()}if(t.id==='restore'&&t.files[0]){try{if(t.files[0].size>10*1024*1024)throw Error('Arquivo maior que 10 MB.');const owner=accounts.uid;const next=checked(JSON.parse(await t.files[0].text()),source.exercises);if(accounts.uid!==owner)return;$('#import-review').innerHTML=`<p>${next.records.length} registros válidos. Exporte seu histórico atual antes de substituir.</p><div class="actions"><button id="before">Exportar histórico atual</button><button id="confirm">Confirmar substituição</button><button id="cancel">Cancelar</button></div>`;$('#before').onclick=()=>download(state);$('#cancel').onclick=()=>render();$('#confirm').onclick=()=>{if(accounts.uid!==owner)return;if(save(next)){render();message('Backup restaurado.')}}}catch(e){message(e.message,'error');t.value=''}}});
onChange(()=>{if(saving)return;const sameOwner=lastOwner===accounts.uid;state=getData();if(sameOwner&&state&&(document.querySelector('dialog[open]')||(document.activeElement?.closest('#app')&&document.activeElement.matches('input,textarea,select'))))return;render();});
state=getData();render();
const serviceWorkers=navigator.serviceWorker;
const updateRegistration=serviceWorkers?.register('./sw.js',{updateViaCache:'none'}).catch(()=>{
 message('Não foi possível ativar o acesso offline. Use internet e reabra o app.');
 return null;
});
let checkingUpdate=false,reloadOnUpdate=false;
const workoutActive=()=>getData()?.sessions.some(session=>session.status!=='finished');
serviceWorkers?.addEventListener('controllerchange',()=>{
 if(!reloadOnUpdate)return;
 reloadOnUpdate=false;
 if(workoutActive()){message('Atualização pronta. Reabra o app depois de finalizar o treino.');return;}
 location.reload();
});
async function checkAppUpdate(button){
 if(checkingUpdate)return;
 if(workoutActive()){message('Finalize o treino antes de atualizar o app.');return;}
 checkingUpdate=true;
 button.disabled=true;
 try{
  const registration=await updateRegistration;
  if(!registration){message('Atualização indisponível neste navegador.');return;}
  const controller=serviceWorkers.controller;
  await registration.update();
  const installing=registration.installing;
  if(installing)await new Promise((resolve,reject)=>{
   const check=()=>{
    if(installing.state==='redundant'){installing.removeEventListener('statechange',check);reject(Error('Falha ao instalar a atualização.'));}
    if(['installed','activating','activated'].includes(installing.state)){
     installing.removeEventListener('statechange',check);resolve();
    }
   };
   installing.addEventListener('statechange',check);
   check();
  });
  const waiting=registration.waiting;
  const newController=serviceWorkers.controller!==controller;
  if(!waiting&&!newController&&!installing){message('Você já está na versão disponível.');return;}
  if(workoutActive()){message('Finalize o treino antes de atualizar o app.');return;}
  if(!confirm('Uma atualização está disponível. Atualizar agora?'))return;
  if(serviceWorkers.controller!==controller){location.reload();return;}
  reloadOnUpdate=true;
  waiting?.postMessage('ACTIVATE_UPDATE');
 }catch{
  reloadOnUpdate=false;
  message('Não foi possível buscar a atualização. Confira a conexão e tente novamente.');
 }finally{
  checkingUpdate=false;
  button.disabled=false;
 }
}

let displayedDay=localDate();setInterval(()=>{const today=localDate();if(today!==displayedDay){displayedDay=today;if(page==='train')render();}},30000);

window.addEventListener('fullbody:health-ui',()=>{if(['health','history'].includes(page)&&!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea,select'))render();});

document.addEventListener('submit',ev=>{if(ev.target.id!=='new-plan')return;ev.preventDefault();try{const form=ev.target,draft={teacher:form.elements.teacher.value,name:form.elements.name.value,workouts:[...form.querySelectorAll('.draft-workout')].map(f=>({name:f.querySelector('[data-draft-name]').value,subtitle:f.querySelector('[data-draft-subtitle]').value,exercises:f.querySelector('[data-draft-exercises]').value}))};const result=createPlan(state,draft);if(save(result.data)){planId=result.plan.id;day=result.plan.workouts[0].id;render();message('Plano adicionado a esta conta.');}}catch(e){message(e.message,'error');}});
setInterval(()=>{if(!state||page!=='train')return;const session=state.sessions.find(s=>s.status!=='finished');if(!session)return;const clock=document.querySelector('[data-session-clock]');if(clock)clock.textContent=duration(elapsed(session));for(const el of document.querySelectorAll('[data-exercise-clock],[data-cardio-clock]'))el.textContent=duration(exerciseDuration(session,el.dataset.exerciseClock||el.dataset.cardioClock));for(const el of document.querySelectorAll('[data-cardio-progress]'))el.value=exerciseDuration(session,el.dataset.cardioProgress);},1000);

document.addEventListener('submit',ev=>{if(!['new-gym','new-cardio'].includes(ev.target.id))return;ev.preventDefault();try{const form=ev.target,next=form.id==='new-gym'?addGym(state,form.elements.name.value):addCardio(state,day,form.elements.name.value,Number(form.elements.minutes.value));if(save(next)){if(form.id==='new-gym')selectedGym=next.gyms.at(-1).id;render();}}catch(e){message(e.message,'error');}});

window.addEventListener('fullbody:activities-ui',()=>{state=getData();if(!document.querySelector('dialog[open]')&&!document.activeElement?.matches('input,textarea,select'))render();});

document.addEventListener('submit',ev=>{
 const form=ev.target;
 if(!state||!['body-profile','body-measurement'].includes(form.id))return;
 ev.preventDefault();
 const fields=form.elements,date=fields.date.value,profile=getData().bodyProfile??[];
 try{
  const previous=profile.find(row=>row.date===date);
  const bodyProfile=form.id==='body-profile'
   ? [...profile.filter(row=>row.date!==date),{...previous,date,weightKg:Number(fields.weight.value),heightCm:Number(fields.height.value)}]
   : updateBodyMeasurement(profile,date,fields.weight.value,fields.fat.value);
  if(save({...getData(),bodyProfile})){
   render();
   if(form.id==='body-measurement')$('[data-body-entry="+"]')?.focus();
   message('Medidas salvas.');
  }else if(form.id==='body-measurement'){
   $('#body-measurement-error').textContent='Não foi possível salvar a medição.';
  }
 }catch(error){
  if(form.id==='body-measurement')$('#body-measurement-error').textContent=error.message;
  else message(error.message,'error');
 }
});
