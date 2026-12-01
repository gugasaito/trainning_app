import {isoWeek,localDate} from './calendar.mjs';
import {monday} from './program-weeks.mjs';
import {weeklyCalories} from './history-weeks.mjs';
import {trainingTime,timeLabel} from './training-time.mjs';
import {weekly} from './core.mjs';

const shift=(date,days)=>new Date(Date.parse(date+'T12:00:00Z')+days*86400000).toISOString().slice(0,10);
export function evolutionRange(mode,start,end,today=localDate()){
 const week=monday(today);
 switch(mode){
 case 'day': return [shift(today,-1),shift(today,-1)];
 case 'previous': return [shift(week,-7),shift(week,-1)];
 case 'month': return [today.slice(0,7)+'-01',today];
 case 'custom':
  try{isoWeek(start);isoWeek(end);return start<=end?[start,end]:null;}catch{return null;}
 default: return [week,shift(week,6)];
 }
}
export function checkedBodyProfile(profile){
 if(!Array.isArray(profile)||profile.length>10000)throw Error('Perfil físico inválido.');
 const dates=new Set();
 return profile.map(row=>{
  if(!row||dates.has(row.date))throw Error('Perfil físico inválido.');
  const {date,weightKg,heightCm,bodyFatPct}=row;
  isoWeek(date);dates.add(date);
  const measurements={weightKg,heightCm,bodyFatPct};
  const entries=Object.entries(measurements).filter(([,value])=>value!==undefined);
  if(!entries.length||entries.some(([key,value])=>!Number.isFinite(value)||value<=0||(key==='bodyFatPct'&&value>=100)))throw Error('Perfil físico inválido.');
  return {date,...Object.fromEntries(entries)};
 }).sort((a,b)=>a.date.localeCompare(b.date));
}
export function bodyProfileAt(profile,date){
 const rows=(profile??[]).filter(row=>row.date<=date);
 const latest=rows.at(-1);
 if(!latest)return undefined;
 return {...latest,
  weightKg:rows.findLast(row=>row.weightKg!==undefined)?.weightKg,
  heightCm:rows.findLast(row=>row.heightCm!==undefined)?.heightCm};
}

const perHour=(n,ms)=>n*3600000/ms;
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
function measurements(entry,exercises){
 const {activity,session}=entry;
 const duration=activity?activity.endedAt-activity.startedAt:trainingTime(session)?.active??0;
 const date=activity||session?localDate((activity??session).startedAt,session?.timeZone):entry.records[0]?.date;
 const load=session?weekly(entry.records.map(r=>({...r,week:1})),exercises,1).total:null;
 const energy=weeklyCalories([entry]);
 const key=activity?'activity:'+activity.activityType.trim().toLowerCase():session?'strength:'+session.day+':'+(session.gymId??''):null;
 return {entry,date,duration,load,energy,key};
}
export function evolutionSummary(entries,exercises,range){
 const rows=entries.filter(e=>!e.session||e.session.status==='finished').flatMap(e=>
  e.kind==='workout'&&!e.session?e.records.map(record=>measurements({...e,records:[record]},exercises)):[measurements(e,exercises)]);
 const [start,end]=range;
 const selected=rows.filter(r=>r.date&&r.date>=start&&r.date<=end);
 const prior=rows.filter(r=>r.date&&r.date<start&&r.duration>0&&!r.energy.partial&&r.energy.total>0);
 const valid=selected.filter(r=>r.duration>0&&!r.energy.partial&&r.energy.total!==null);
 const duration=selected.reduce((sum,r)=>sum+r.duration,0);
 const records=selected.flatMap(r=>r.entry.records);
 const calories=weeklyCalories(selected.map(r=>r.entry));
 const volume=weekly(records.map(r=>({...r,week:1})),exercises,1).total;
 const measuredTime=valid.reduce((sum,r)=>sum+r.duration,0);
 const rate=measuredTime?perHour(weeklyCalories(valid.map(r=>r.entry)).total,measuredTime):null;
 const historical=[];
 for(const r of valid){
  const peers=prior.filter(p=>p.key===r.key);
  if(!peers.length)continue;
  const energy=100*perHour(r.energy.total,r.duration)/mean(peers.map(p=>perHour(p.energy.total,p.duration)));
  const volumePeers=peers.filter(p=>p.load>0);
  const load=r.load!==null&&volumePeers.length?100*perHour(r.load,r.duration)/mean(volumePeers.map(p=>perHour(p.load,p.duration))):null;
  historical.push({duration:r.duration,energy,load,score:load===null?energy:0.7*energy+0.3*load});
 }
 const historicalTime=historical.reduce((sum,r)=>sum+r.duration,0);
 return {duration,volume,calories,rate,expected:rate===null?null:100*rate/400,
  historical:historicalTime?historical.reduce((sum,r)=>sum+r.score*r.duration,0)/historicalTime:null,
  historicalEnergy:historicalTime?historical.reduce((sum,r)=>sum+r.energy*r.duration,0)/historicalTime:null,
  volumeAdjusted:historical.filter(r=>r.load!==null).length,eligible:valid.length,compared:historical.length,selected:selected.length};
}
export function efficiencyBand(p){
 if(p===null)return '';
 if(p<50)return 'Muito abaixo do esperado';
 if(p<80)return 'Abaixo do esperado';
 if(p<110)return 'Boa';
 if(p<130)return 'Ótima';
 if(p<150)return 'Excelente';
 return 'Atleta';
}

export function evolutionPanel({mode,start,end,range,summary,profile,fmt,esc,metric}){
 const options=[['week','Esta semana'],['day','Último dia'],['previous','Semana passada'],['month','Este mês'],['custom','Customizado']];
 const pct=n=>n===null?'Sem dados':fmt(n)+'%';
 const note=summary?.calories.partial?'Total parcial de calorias. ':'';
 return `<section class="week-summary" aria-label="Resumo da evolução">
 <label>Período<select id="evolution-period">${options.map(([key,label])=>`<option value="${key}" ${key===mode?'selected':''}>${label}</option>`).join('')}</select></label>
 ${mode==='custom'?`<div class="evolution-dates"><label>Data inicial<input type="date" id="evolution-start" value="${esc(start)}"></label><label>Data final<input type="date" id="evolution-end" value="${esc(end)}"></label></div>`:''}
 ${range?`<p class="week-summary-note">${range.map(d=>d.split('-').reverse().join('/')).join(' – ')}</p>`:''}
 ${summary?`<div class="week-summary-grid">
 ${metric('flame','Calorias',fmt(summary.calories.total),'kcal ativas')}
 ${metric('arm','Volume total de treino',fmt(summary.volume),'kg × reps')}
 ${metric('clock','Tempo de treino',summary.duration?timeLabel(summary.duration):'—')}
 ${metric('activity','Eficiência',pct(summary.expected),efficiencyBand(summary.expected))}
 </div><p class="week-summary-note">${summary.rate===null?'':'Intensidade: '+fmt(summary.rate)+' kcal ativas/h · '}${note}Histórico pessoal: ${pct(summary.historical)}${summary.compared?' ('+summary.compared+' comparados · calorias '+pct(summary.historicalEnergy)+(summary.volumeAdjusted?' · '+summary.volumeAdjusted+' com ajuste de volume':'')+')':''}.</p>
 <p class="week-summary-note">${summary.selected===0?'Nenhum treino no período.':summary.eligible<summary.selected?'Eficiência calculada com '+summary.eligible+' de '+summary.selected+' registros com calorias e duração disponíveis.':''}</p>`:'<p role="status">Selecione datas válidas, com início até o fim do período.</p>'}
 </section>
 <details class="card"><summary>Perfil físico</summary><form id="body-profile">
 <label>Data<input name="date" type="date" required value="${localDate()}"></label>
 <label>Peso (kg)<input name="weight" type="number" min="0.1" step="0.1" required value="${profile?.weightKg??''}"></label>
 <label>Altura (cm)<input name="height" type="number" min="0.1" step="0.1" required value="${profile?.heightCm??''}"></label>
 <button type="submit">Salvar medidas</button></form></details>`;
}
