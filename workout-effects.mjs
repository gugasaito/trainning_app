const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms));

const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;

export function fadeWorkout(element){
 if(!reducedMotion())element.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'translateY(0)'}],{duration:260,easing:'ease-out'});
}

export async function workoutCountdown(onFinish){
 const dialog=document.createElement('dialog');
 dialog.className='workout-countdown';
 dialog.setAttribute('aria-label','Contagem para iniciar treino');
 dialog.innerHTML='<div class="countdown-ring" role="status"></div>';
 dialog.addEventListener('cancel',event=>event.preventDefault());
 document.body.append(dialog);
 try{
  dialog.showModal();
  const ring=dialog.firstElementChild;
  for(const number of [3,2,1]){
   ring.textContent=number;
   await delay(1000);
  }
  if(reducedMotion())return onFinish();
  const scale=Math.hypot(dialog.clientWidth,dialog.clientHeight)/ring.offsetWidth+0.15;
  await ring.animate(
   [{transform:'scale(1)'},{transform:`scale(${scale})`,color:'transparent',backgroundColor:'#111918'}],
   {duration:440,easing:'cubic-bezier(.3,0,.2,1)',fill:'forwards'}
  ).finished;
  const result=onFinish();
  await dialog.animate([{opacity:1},{opacity:0}],{duration:280,easing:'ease-in',fill:'forwards'}).finished;
  return result;
 }finally{dialog.remove();}
}

export function startRestClock(){
 const clock=document.querySelector('[data-rest-clock]');
 if(!clock)return;
 const start=Number(clock.dataset.restClock);
 function tick(){
  if(!clock.isConnected)return;
  const elapsed=Math.max(0,Date.now()-start);
  clock.textContent=[Math.floor(elapsed/60000),Math.floor(elapsed/1000)%60].map(value=>String(value).padStart(2,'0')).join(':')+'.'+String(elapsed%1000).padStart(3,'0');
  requestAnimationFrame(tick);
 }
 tick();
}

export function bindSlideActions(root){
 let drag=null;
 root.addEventListener('pointerdown',event=>{
  const thumb=event.target.closest('.slide-thumb');
  const button=thumb?.closest('button[data-slide-action]:enabled');
  if(!button||event.button!==0||!event.isPrimary||drag)return;
  drag={button,id:event.pointerId,start:event.clientX,travel:Math.max(1,button.clientWidth-thumb.offsetWidth-8)};
  button.setPointerCapture(event.pointerId);
 });
 root.addEventListener('pointermove',event=>{
  if(drag?.id!==event.pointerId)return;
  const distance=Math.max(0,Math.min(drag.travel,event.clientX-drag.start));
  drag.button.style.setProperty('--slide-offset',distance+'px');
 });
 function end(event){
  if(drag?.id!==event.pointerId)return;
  const {button,start,travel}=drag;
  drag=null;
  button.style.removeProperty('--slide-offset');
  if(event.type==='pointerup'&&event.clientX-start>=travel*.9)button.click();
 }
 for(const type of ['pointerup','pointercancel','lostpointercapture'])root.addEventListener(type,end);
}
