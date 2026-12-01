import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blank,checked,remoteEnvelope} from '../accounts.mjs';
import {bodyProfileAt} from '../evolution.mjs';
import {bodyCompositionPanel,bodyCompositionRows,bodyMeasurementDialog,updateBodyMeasurement} from '../body-composition.mjs';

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
 assert.deepEqual(bodyCompositionRows(profile,30,today),profile.slice(1));
 const html=bodyCompositionPanel(profile,'weightKg',30,today);
 assert.match(html,/data-body-point="29\/11 · 92 kg"/);
 assert.doesNotMatch(html,/data-body-point="01\/12/);
 assert.match(html,/<span>01\/12\/2026<\/span><span>—<\/span><span>25,8%<\/span>/);
 assert.match(bodyMeasurementDialog(today,profile.at(-1),today),/value="25,8"/);
});
