export const escapeText=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function feedbackKind(text){
 if(/não foi possível|inválid|falh|erro|error|failed|invalid|denied|expired|exceeded|not allowed|indisponível|expir|diferentes|pausada|conflito|quota|limite|libere espaço/i.test(text))return 'error';
 if(/pendente|nenhum|nenhuma|aguard|confira|selecione|precisa|incomplet|desligad|tente novamente|autorize|entre na sua conta|antes de|não coincide|já está|já foi/i.test(text))return 'warning';
 if(/sucesso|concluí|concluíd|salv[ao]|atualizad|sincronizado|associad|desvinculad|restaurad|finalizado|retomado|adicionado|removido|liberado|preservad|solicitad/i.test(text))return 'success';
 return 'info';
}
export const feedbackIcon=kind=>({success:'✓',warning:'!',error:'×',info:'↻'}[kind]??'↻');
export function feedbackMarkup(text,kind=feedbackKind(text)){if(!text)return '';return `<p class="feedback feedback-${kind}" role="${kind==='error'?'alert':'status'}"><span aria-hidden="true">${feedbackIcon(kind)}</span><span>${escapeText(text)}</span></p>`;}

const cloudOutline='<path d="M7 19h11a4.3 4.3 0 1 0-.8-8.53A5.8 5.8 0 0 0 6 9.1 5 5 0 0 0 7 19Z"/>';
const cloudMarks={
 syncing:'<path d="M8.4 15.5h7.5a2.35 2.35 0 1 0-.3-4.68 3.35 3.35 0 0 0-6.35-.55 2.67 2.67 0 1 0-.85 5.23Z"/><g class="cloud-status-orbit"><path d="M3 10a9.3 9.3 0 0 1 16-4l1.5 2m.4-4-.4 4-4-.6M21 14a9.3 9.3 0 0 1-16 4l-1.5-2m-.4 4 .4-4 4 .6"/></g>',
 synced:cloudOutline+'<path class="cloud-status-check" d="m9 13.5 2 2 4-4"/>',
 pending:'<path d="M12.5 18.5H7a5 5 0 0 1-1-9.9 5.8 5.8 0 0 1 11.2 1.37 4.3 4.3 0 0 1 4.7 2.3"/><g class="cloud-status-clock"><circle cx="18.5" cy="17.5" r="4.5"/><path d="M18.5 15v2.5h2"/></g>',
 problem:cloudOutline+'<path class="cloud-status-warning" d="M12 10v3m0 3h.01"/>',
};

export function cloudStatusMarkup(text){
 let state,label;
 if(text==='Sincronizando…'||text==='Sincronizando com a nuvem'){
  state='syncing';
  label='Sincronizando com a nuvem';
 }else if(text==='Sincronizado com a nuvem'||text==='Conta atualizada'){
  state='synced';
  label='Sincronizado com a nuvem';
 }else if(text==='Sincronização pendente'){
  state='pending';
  label=text;
 }else if(text==='Problema de sincronização'||text.startsWith('Sincronização pendente · ')){
  state='problem';
  label=text==='Problema de sincronização'?text:text.replace('Sincronização pendente · ','Problema de sincronização · ');
 }else{
  return '';
 }
 const description=escapeText(label);
 return `<span class="cloud-status" role="img" tabindex="0" aria-label="${description}" title="${description}"><svg viewBox="0 0 24 24" aria-hidden="true">${cloudMarks[state]}</svg></span>`;
}
