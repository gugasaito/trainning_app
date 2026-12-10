import catalog from './photo-catalog.mjs';

const lists={exercise:catalog.exercise,rest:catalog.rest};
const key='fullbody.fb056.photo';
let current={exercise:0,rest:0},mode='exercise';
try {const saved=JSON.parse(localStorage.getItem(key)||'{}');for(const group of Object.keys(lists)) if(Number.isInteger(saved[group])) current[group]=saved[group]%lists[group].length;} catch {}
const image=group=>`url("${new URL(lists[group][current[group]],import.meta.url).href}")`;
function apply(){
 const app=document.querySelector('#app');if(!app)return;
 const immersive=app.querySelector('.exercise-immersive');
 mode=immersive?.querySelector('.is-resting')?'rest':'exercise';
 document.documentElement.style.setProperty('--fb-immersive-photo',image(mode));
 app.querySelectorAll('.session-sticky').forEach(el=>el.style.setProperty('--fb-photo',image('exercise')));
 app.querySelectorAll('.workout-tabs button').forEach((el,i)=>el.style.setProperty('--fb-photo',`url("${new URL(lists.exercise[i%lists.exercise.length],import.meta.url).href}")`));
 app.querySelectorAll('.history-workout').forEach((el,i)=>el.style.setProperty('--fb-photo',`url("${new URL(lists[i%2?'rest':'exercise'][i%lists[i%2?'rest':'exercise'].length],import.meta.url).href}")`));
 app.querySelectorAll('.history-activity').forEach((el,i)=>{const group=i%2?'rest':'exercise';el.style.setProperty('--fb-photo',`url("${new URL(lists[group][i%lists[group].length],import.meta.url).href}")`);});
}
function advance(){const group=mode;current[group]=(current[group]+1)%lists[group].length;try{localStorage.setItem(key,JSON.stringify(current));}catch{}apply();}
export function startPhotoRotation(){
 const app=document.querySelector('#app');if(!app)return;
 const observer=new MutationObserver(()=>queueMicrotask(apply));
 observer.observe(app,{childList:true,subtree:true});
 apply();
 setInterval(()=>{if(document.visibilityState==='visible'&&app.querySelector('.session-active'))advance();},30000);
}
