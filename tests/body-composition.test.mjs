import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,checked,remoteEnvelope} from '../accounts.mjs';
import {bodyProfileAt} from '../evolution.mjs';
import {bodyCompositionRange,bodyCompositionPanel,bodyCompositionRows,bodyMeasurementDialog,updateBodyMeasurement} from '../body-composition.mjs';

const today='2026-12-01';
const previous={date:'2026-11-29',weightKg:92,heightCm:170};

test('individual measurements preserve other fields and historical profile values',()=>{
 const fatOnly=updateBodyMeasurement([previous],today,'','25,8',today);
 assert.deepEqual(fatOnly,[previous,{date:today,bodyFatPct:25.8}]);
 assert.equal(bodyProfileAt(fatOnly,today).weightKg,92);
 assert.equal(bodyProfileAt(fatOnly,today).heightCm,170);
 const both=updateBodyMeasurement(fatOnly,today,'91,400','',today);
 assert.deepEqual(both,[previous,{date:today,weightKg:91.4,bodyFatPct:25.8}]);
 assert.deepEqual(updateBodyMeasurement(both,previous.date,'91.9','26.2',today)[0],
  {...previous,weightKg:91.9,bodyFatPct:26.2});
});

test('account validation and remote envelopes retain partial rows and legacy backups',()=>{
 const profile=updateBodyMeasurement([previous],today,'','25,8',today);
 const data={...blank(),bodyProfile:profile};
 assert.deepEqual(checked(JSON.parse(JSON.stringify(data)),[]).bodyProfile,profile);
 assert.deepEqual(remoteEnvelope({state:data,revision:7},[]).data.bodyProfile,profile);
 assert.deepEqual(checked({...data,bodyProfile:[previous]},[]).bodyProfile,[previous]);
 assert.throws(()=>checked({...data,bodyProfile:[{date:today,bodyFatPct:100}]},[]));
});

test('entry validation covers invalid decimal, date and empty submission',()=>{
 for(const [date,weight,fat] of [
  [today,'',''],[today,'12x',''],[today,'-1',''],[today,'','100'],
  ['2026-12-02','91',''],['2026-11-31','91','']
 ])assert.throws(()=>updateBodyMeasurement([previous],date,weight,fat,today));
});

test('selected period and rendered points use only recorded measurements',()=>{
 const profile=[{date:'2026-09-01',weightKg:93},previous,{date:today,bodyFatPct:25.8}];
 const period={mode:'custom',start:'2026-11-29',end:today};
 assert.deepEqual(bodyCompositionRows(profile,bodyCompositionRange(period.mode,period.start,period.end,today)),profile.slice(1));
 const html=bodyCompositionPanel(profile,'weightKg',period,today);
 assert.match(html,/id="body-period-start" value="2026-11-29"/);
 assert.doesNotMatch(html,/>01\/09/);
 assert.match(html,/data-body-point="29\/11 · 92 kg"/);
 assert.doesNotMatch(html,/data-body-point="01\/12/);
 assert.match(html,/<span>01\/12\/2026<\/span><span>—<\/span><span>25,8%<\/span>/);
 assert.match(bodyMeasurementDialog(today,profile.at(-1),today),/value="25,8"/);
});


test('composition periods use inclusive local calendar dates',()=>{
 const range=(mode,at=today)=>bodyCompositionRange(mode,'','',at);
 assert.deepEqual(range('week'),['2026-11-30',today]);
 assert.deepEqual(range('previous'),['2026-11-23','2026-11-29']);
 assert.deepEqual(range('month'),[today,today]);
 assert.deepEqual(range('quarter'),['2026-09-02',today]);
 assert.deepEqual(range('quarter','2026-05-31'),['2026-03-01','2026-05-31']);
 assert.deepEqual(range('year'),['2026-01-01',today]);
 assert.equal(bodyCompositionRange('custom',today,'2026-11-30',today),null);
 assert.equal(bodyCompositionRange('custom','2026-11-30','2026-12-02',today),null);
 assert.deepEqual(bodyCompositionRange('custom',today,today,today),[today,today]);
});

test('invalid custom dates do not expose unfiltered history or chart points',()=>{
 const html=bodyCompositionPanel([previous],'weightKg',{mode:'custom',start:'',end:today},today);
 assert.match(html,/role="status"/);
 assert.doesNotMatch(html,/data-body-point|Editar medição de/);
 assert.match(html,/92 kg/); // The latest-weight card is independent of the filter.
});
