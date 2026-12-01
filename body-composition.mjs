import {localDate} from './calendar.mjs';
import {checkedBodyProfile,evolutionRange} from './evolution.mjs';

const metrics={weightKg:{label:'Peso',unit:'kg'},bodyFatPct:{label:'Gordura corporal',unit:'%'}};
const dateLabel=date=>date.slice(8)+'/'+date.slice(5,7);
const number=new Intl.NumberFormat('pt-BR',{maximumFractionDigits:3});
const display=(value,key)=>value===undefined?'—':number.format(value)+(key==='weightKg'?' kg':'%');

function readMeasurement(raw,label){
 const value=raw.trim().replace(',','.');
 if(value==='')return undefined;
 if(!/^\d+(\.\d+)?$/.test(value)||!Number.isFinite(Number(value))||Number(value)<=0)throw Error('Informe um valor válido em '+label+'.');
 return Number(value);
}

export function updateBodyMeasurement(profile,date,weight,fat,today=localDate()){
 if(date>today)throw Error('Selecione hoje ou uma data anterior.');
 const weightKg=readMeasurement(weight,'Peso');
 const bodyFatPct=readMeasurement(fat,'Gordura corporal');
 if(weightKg===undefined&&bodyFatPct===undefined)throw Error('Preencha pelo menos uma medida.');
 if(bodyFatPct>=100)throw Error('A gordura corporal deve ser menor que 100%.');
 const previous=profile.find(row=>row.date===date);
 return checkedBodyProfile([...profile.filter(row=>row.date!==date),{...previous,date,
  ...(weightKg===undefined?{}:{weightKg}),...(bodyFatPct===undefined?{}:{bodyFatPct})}]);
}

const periods=[
 ['week','Semana atual'],['previous','Semana passada'],['month','Este mês'],
 ['quarter','Últimos três meses'],['year','Este ano'],['custom','Customizado']
];

export function bodyCompositionRange(mode,start,end,today=localDate()){
 if(mode==='quarter'){
  const date=new Date(today+'T12:00:00Z'),day=date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth()-3);
  const limit=new Date(Date.UTC(date.getUTCFullYear(),date.getUTCMonth()+1,0)).getUTCDate();
  date.setUTCDate(Math.min(day,limit)+1);
  return [date.toISOString().slice(0,10),today];
 }
 if(mode==='year')return [today.slice(0,4)+'-01-01',today];
 const range=evolutionRange(mode,start,end,today);
 if(!range||range[0]>today||(mode==='custom'&&range[1]>today))return null;
 return [range[0],range[1]>today?today:range[1]];
}

export function bodyCompositionRows(profile,range){
 if(!range)return [];
 const [start,end]=range;
 return profile.filter(row=>(row.weightKg!==undefined||row.bodyFatPct!==undefined)&&row.date>=start&&row.date<=end);
}

export function evolutionTabs(active){
 return `<h1>Evolução</h1><div class="body-switch" role="group" aria-label="Seções de Evolução">
 <button type="button" data-evolution-tab="training" aria-pressed="${active==='training'}">Treinos</button>
 <button type="button" data-evolution-tab="body" aria-pressed="${active==='body'}">Composição corporal</button></div>`;
}

function measurementChart(rows,key){
 const points=rows.filter(row=>row[key]!==undefined);
 const {label,unit}=metrics[key];
 if(!points.length)return '<p class="muted">Nenhuma medição desta métrica no período.</p>';
 const values=points.map(row=>row[key]);
 const min=Math.min(...values),max=Math.max(...values),padding=Math.max((max-min)*0.15,0.1);
 const top=max+padding,bottom=Math.max(0,min-padding);
 const first=Date.parse(points[0].date),last=Date.parse(points.at(-1).date);
 const x=date=>last===first?190:49+305*(Date.parse(date)-first)/(last-first);
 const y=value=>120-100*(value-bottom)/(top-bottom);
 return `<svg class="body-chart" viewBox="0 0 374 150" role="group" aria-label="Evolução de ${label.toLowerCase()}">
 ${[top,(top+bottom)/2,bottom].map(value=>`<text x="2" y="${y(value)+4}">${number.format(value)}</text><path d="M49 ${y(value)}H354" class="body-gridline"/>`).join('')}
 <text x="2" y="142">${unit}</text>
 <polyline points="${points.map(row=>x(row.date)+','+y(row[key])).join(' ')}"/>
 ${points.map(row=>`<circle cx="${x(row.date)}" cy="${y(row[key])}" r="4" tabindex="0" data-body-point="${dateLabel(row.date)} · ${display(row[key],key)}" aria-label="${dateLabel(row.date)} · ${display(row[key],key)}"/>`).join('')}
 <text x="${x(points[0].date)}" y="142" text-anchor="middle">${dateLabel(points[0].date)}</text>
 ${first===last?'':`<text x="354" y="142" text-anchor="middle">${dateLabel(points.at(-1).date)}</text>`}
 </svg><p id="body-chart-point" class="muted" aria-live="polite">${dateLabel(points.at(-1).date)} · ${display(values.at(-1),key)}</p>`;
}

export function bodyCompositionPanel(profile,key,{mode,start,end},today=localDate()){
 const range=bodyCompositionRange(mode,start,end,today);
 const all=bodyCompositionRows(profile,['',today]),rows=bodyCompositionRows(profile,range);
 const customDate=value=>/^\d{4}-\d{2}-\d{2}$/.test(value)?value:'';
 return `<section aria-label="Composição corporal">
 <div class="body-metrics">${Object.entries(metrics).map(([metric,{label}])=>{
  const latest=all.findLast(row=>row[metric]!==undefined);
  return `<article class="card"><b>${label}</b><strong>${display(latest?.[metric],metric)}</strong><small>${latest?dateLabel(latest.date):'Sem medição'}</small></article>`;
 }).join('')}</div>
 <button type="button" class="body-primary" data-body-entry="+">+ Registrar medição</button>
 <article class="card body-chart-card"><div class="body-chart-controls">
 <div class="body-switch" role="group" aria-label="Métrica do gráfico">${Object.entries(metrics).map(([metric,{label}])=>`<button type="button" data-body-metric="${metric}" aria-pressed="${key===metric}">${label}</button>`).join('')}</div>
 <select id="body-period" aria-label="Período das medições">${periods.map(([value,label])=>`<option value="${value}" ${mode===value?'selected':''}>${label}</option>`).join('')}</select>
 </div>
 ${mode==='custom'?`<div class="evolution-dates"><label>Data inicial<input type="date" id="body-period-start" value="${customDate(start)}" max="${today}"></label><label>Data final<input type="date" id="body-period-end" value="${customDate(end)}" max="${today}"></label></div>`:''}
 ${range?measurementChart(rows,key):'<p role="status">Selecione uma data inicial e uma data final até hoje. A data final deve ser igual ou posterior à inicial.</p>'}</article>
 ${range?'<h2>Histórico de medições</h2>':''}
 ${rows.length?`<div class="card body-history">${rows.slice().reverse().map(row=>`<button type="button" data-body-entry="${row.date}" aria-label="Editar medição de ${row.date.split('-').reverse().join('/')}"><span>${row.date.split('-').reverse().join('/')}</span><span>${display(row.weightKg,'weightKg')}</span><span>${display(row.bodyFatPct,'bodyFatPct')}</span><span aria-hidden="true">›</span></button>`).join('')}</div>`:range?'<p class="muted">Nenhuma medição no período.</p>':''}</section>`;
}

export function bodyMeasurementDialog(date,row,today=localDate()){
 return `<dialog id="body-measurement-dialog" aria-labelledby="body-measurement-title">
 <div class="dialog-heading"><h2 id="body-measurement-title">${row?'Editar medição':'Registrar medição'}</h2><button type="button" data-close-dialog aria-label="Fechar">×</button></div>
 <form id="body-measurement"><label>Data<input name="date" type="date" value="${date}" max="${today}" required ${row?'readonly':''}></label>
 <label>Peso (kg)<input name="weight" inputmode="decimal" placeholder="Opcional" value="${row?.weightKg===undefined?'':String(row.weightKg).replace('.',',')}"></label>
 <label>Gordura corporal (%)<input name="fat" inputmode="decimal" placeholder="Opcional" value="${row?.bodyFatPct===undefined?'':String(row.bodyFatPct).replace('.',',')}"></label>
 <p id="body-measurement-error" role="alert"></p><button type="submit" class="body-primary">Salvar medição</button></form></dialog>`;
}
