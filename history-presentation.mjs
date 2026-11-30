import {weeklyCalories} from './history-weeks.mjs';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>n===null?'—':n.toLocaleString('pt-BR',{maximumFractionDigits:1});
export function historyHeader({name,session,gym}){
 const date=session?new Date(session.startedAt):null,options={timeZone:session?.timeZone||'America/Sao_Paulo'};
 const day=date?date.toLocaleDateString('pt-BR',options):'Registro semanal anterior',time=date?date.toLocaleTimeString('pt-BR',{...options,hour:'2-digit',minute:'2-digit'}):'Horário não registrado';
 return `<div class="history-card-heading"><h2>${esc(name)}</h2><p class="history-card-when"><span>${esc(day)}</span><span aria-hidden="true">·</span><span>${esc(time)}</span></p><p class="history-card-gym">${esc(gym||'Academia não informada')}</p></div>`;
}
export function historyDetails(records,exercises,session){
 const items=records.map(r=>{const e=exercises.find(e=>e.id===r.exercise);return `<div class="history-exercise-detail"><strong>${esc(e?.name||r.exercise)}</strong>${r.equipment?`<span class="history-equipment">${esc(r.equipment)}</span>`:''}<p>${r.sets.map((s,i)=>`S${i+1}: ${fmt(s.value)} ${esc(e?.unit||'')}${e?.unit==='seg'?'':' × '+fmt(s.reps)+' reps'}`).join(' · ')}</p>${r.note?`<p class="muted">${esc(r.note)}</p>`:''}</div>`;}).join('');
 const unfilled=(session?.completedExerciseIds??[]).filter(id=>!records.some(r=>r.exercise===id)).map(id=>`<p><strong>${esc(exercises.find(e=>e.id===id)?.name||id)}</strong><br><small>Concluído · sem séries registradas</small></p>`).join('');
 return `<details class="exercise-history exercise-details"><summary>Detalhe dos exercícios</summary><div class="history-exercise-list">${items+unfilled||'<p>Sem séries registradas nesta sessão.</p>'}</div></details>`;
}

export function historyWeekHeading(period,volume){
 const calories=weeklyCalories(period.entries),workouts=period.entries.filter(e=>e.kind==='workout').length,activities=period.entries.length-workouts;
 return `<div class="week-heading"><h2>${esc(period.label)}</h2><section class="week-summary" aria-label="Resumo da Semana"><h3>Resumo da Semana</h3><div class="week-summary-grid">${summaryMetric('flame','Calorias',calories.total===null?'Não disponível':fmt(calories.total),calories.total===null?'':'kcal')}${summaryMetric('arm','Volume total',volume,'kg × reps')}${summaryMetric('weights','Treinos',workouts)}${summaryMetric('activity','Atividades',activities)}</div>${calories.missing?`<p class="week-summary-note">${calories.total===null?'Sem calorias disponíveis':`Total parcial · ${calories.missing} registro(s) sem calorias disponíveis`}</p>`:''}</section></div>`;
}

 const icons={clock:'<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',flame:'<path d="M12 3c2 5-3 6-1 10 2-1 3-3 3-5 5 5 6 9 2 12-4 3-10 0-10-4 0-3 2-6 4-8-1 3 0 4 1 4-1-4 2-6 1-9Z"/>',arm:'<path d="M7 7 5 4l2-2 4 1 1 4-2 3 1 3c3-3 7-2 9 1 2 4 0 7-5 7H7c-3 0-5-2-5-5l1-6 4-3Z"/><path d="m7 7 3 3m1 3 1 3"/>',weights:'<path d="M6 7v10M3 9v6M18 7v10M21 9v6M6 12h12"/>',activity:'<path d="M2 12h5l3-8 4 16 3-8h5"/>'};
 export const summaryMetric=(icon,title,value,unit='')=>`<div class="week-summary-metric"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.04" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[icon]}</svg><span class="week-summary-label">${title}</span><strong class="week-summary-value">${esc(value)}</strong>${unit?`<small class="week-summary-unit">${unit}</small>`:''}</div>`;
