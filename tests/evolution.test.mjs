import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bodyProfileAt,checkedBodyProfile,efficiencyBand,evolutionRange,evolutionSummary} from '../evolution.mjs';

test('evolution ranges use Monday and validate inclusive custom dates',()=>{
 const today='2026-11-30';
 assert.deepEqual(evolutionRange('week','','',today),['2026-11-30','2026-12-06']);
 assert.deepEqual(evolutionRange('day','','',today),['2026-11-29','2026-11-29']);
 assert.deepEqual(evolutionRange('previous','','',today),['2026-11-23','2026-11-29']);
 assert.deepEqual(evolutionRange('month','','',today),['2026-11-01','2026-11-30']);
 assert.equal(evolutionRange('custom','2026-11-31',today,today),null);
});

test('expected is calories only and history excludes the selected window and unrelated activities',()=>{
 const activity=(id,date,kcal,activityType='Futevôlei')=>{
  const startedAt=Date.parse(date+'T12:00:00Z');
  return {kind:'activity',records:[],activity:{id,startedAt,endedAt:startedAt+3600000,activeCaloriesKcal:kcal,activityType}};
 };
 const range=['2026-11-30','2026-12-06'];
 const results=evolutionSummary([activity('a','2026-11-23',200),activity('b','2026-11-30',400),
  activity('c','2026-11-23',1300,'Corrida'),activity('d','2026-12-01',null)],[],range);
 assert.equal(results.expected,100);
 assert.equal(results.historical,200);
 assert.equal(results.eligible,1);
 assert.equal(results.calories.partial,true);
 assert.equal(results.duration,7200000);
 assert.equal(efficiencyBand(109.9),'Boa');
 assert.equal(efficiencyBand(110),'Ótima');
});

test('dated measurements preserve the effective weight and height',()=>{
 const profile=checkedBodyProfile([{date:'2026-11-30',weightKg:91,heightCm:170},{date:'2026-11-23',weightKg:90.2,heightCm:170}]);
 assert.equal(bodyProfileAt(profile,'2026-11-29').weightKg,90.2);
 assert.equal(bodyProfileAt(profile,'2026-11-30').weightKg,91);
 assert.throws(()=>checkedBodyProfile([...profile,profile[0]]));
});

test('strength history combines 70% calories and 30% load on the same workout',()=>{
 const exercise={id:'A1',day:'A',unit:'kg'};
 const workout=(id,date,weight,kcal)=>{
  const startedAt=Date.parse(date+'T12:00:00Z'),finishedAt=startedAt+3600000;
  return {kind:'workout',id,day:'A',week:1,records:[{exercise:'A1',week:1,sets:[{value:weight,reps:10}]}],
   session:{id,day:'A',status:'finished',startedAt,finishedAt,elapsed:3600000,
    health:{provider:'apple-health',source:'Test',activityType:'Strength',workoutId:id,startedAt,endedAt:finishedAt,updatedAt:finishedAt,activeCaloriesKcal:kcal,heartRateAverageBpm:null,heartRateMinBpm:null,heartRateMaxBpm:null}}};
 };
 const result=evolutionSummary([workout('a','2026-11-23',20,400),workout('b','2026-11-30',100,400)],
  [exercise],['2026-11-30','2026-12-06']);
 assert.equal(result.expected,100);
 assert.equal(result.historical,220);
 assert.equal(result.volumeAdjusted,1);
});
