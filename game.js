'use strict';
// Shared controls for the five independent activities.
const stateKey='el-barrio-a1-v1';
function loadProgress(){
  try{return JSON.parse(localStorage.getItem(stateKey)||'{}')||{}}catch{return {}}
}
const progress=loadProgress();
let active='',state,frameId,extraPractice=false;
// Guardar los turnos de clase aparte de las actividades anteriores.
const exerciseKey=(id,more)=>inClass(id)?id+'/clase':id+(more?'/mas':'');
const practiceKey=()=>active==='direcciones'&&walk?walkKey(walk):exerciseKey(active,extraPractice);
const el=(tag,cls='',text='')=>{
  const e=document.createElement(tag);if(cls)e.className=cls;e.textContent=text;return e;
};
function button(parent,label,fn,cls=''){
  const b=el('button',cls,label);b.type='button';b.onclick=fn;parent.append(b);return b;
}
function link(parent,label,id,cls=''){
  const a=el('a',cls,label);a.href='#'+id;parent.append(a);return a;
}
function lines(parent,text,note=''){
  const row=el('div','phrase');row.append(el('span','',text));
  if(note)row.append(el('span','note',note));
  parent.append(row);return row;
}
function save(){
  // Preserve progress in other games when more than one tab is open.
  Object.assign(progress,loadProgress());
  progress[practiceKey()]=state;
  try{localStorage.setItem(stateKey,JSON.stringify(progress))}catch{}
}
function mix(list){
  const a=list.slice();
  for(let j=a.length-1;j>0;j--){const i=Math.floor(Math.random()*(j+1));[a[i],a[j]]=[a[j],a[i]]}
  return a;
}
function modal(title){
  $('dialogTitle').textContent=title;$('details').replaceChildren();
  if(!$('dialog').open)$('dialog').showModal();
  return $('details');
}
$('close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{
  const d=$('dialog'),r=d.getBoundingClientRect();
  if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close();
};
$('dialog').onclose=()=>{$('details').replaceChildren();$('dialog').classList.remove('tour')};
function clearTools(){
  $('tools').replaceChildren();
}
function feedback(es,note='',ok=true){
  const box=$('feedback');box.replaceChildren();box.className=ok?'right':'wrong';
  if(es)lines(box,es,note);
}
function resetPanel(){
  clearTools();$('scene').replaceChildren();$('exercise').replaceChildren();$('continue').replaceChildren();
  $('instructions').replaceChildren();feedback('');$('lesson').scrollTop=0;
}
function promptFor(progressText,q,es='',note=''){
  $('progress').textContent=progressText;$('question').textContent=q;
  if(es||note)lines($('instructions'),es,note);
}
function photo(n,alt){
  const i=el('img');i.src='fotos/'+n+'.jpg';i.alt=alt;return i;
}
function showPhoto(n,alt){
  if(n===8){
    const v=el('video');v.muted=true;v.defaultMuted=true;v.controls=true;v.playsInline=true;v.preload='none';v.poster='fotos/8.jpg';v.src='mural.mp4?v=8';v.setAttribute('aria-label',alt);$('scene').append(v);
  }else $('scene').append(photo(n,alt));
}
function resetGame(){
  const history=inClass(active)?{completedBefore:!!(state.done||state.completedBefore)}:walk?{visited:arrived(walk),stamps:state.stamps,completedBefore:!!(state.done||state.completedBefore)}:{};
  state={index:0,done:false,misses:[],still:state.still,...history};
  save();renderGame();
}
function finish(){
  state.done=true;save();renderGame();
}
function review(words,heading='¡Muy bien!',extra=state.misses){
  const practice=new Set(extra);
  promptFor('Actividad completa',heading,'Repasa las frases.',practice.size?'Primero, practica las frases en azul.':'');
  const ordered=words.map((es,i)=>({es,again:practice.has(i)})).sort((a,b)=>Number(b.again)-Number(a.again));
  const panel=el('div','review');
  for(const {es,again} of ordered){
    const row=el('div','reviewRow'+(again?' again':''));lines(row,es);
    panel.append(row);
  }
  $('exercise').append(panel);
  if(active!=='direcciones'&&!extraPractice)link($('continue'),'Más práctica',active+'/mas','primary');
  link($('continue'),'Actividades','inicio',active==='direcciones'||extraPractice?'primary':'');
  button($('continue'),'Otra vez',resetGame);
}
function showMenu(){
  $('home').hidden=true;$('help').hidden=true;
  $('title').textContent='Nueva York · Español A1';
  $('lessons').replaceChildren();
  let count=0;
  games.forEach((g,i)=>{
    const additional=g.id==='frases'?progress[exerciseKey(g.id,true)]:null;
    const prior=inClass(g.id)&&[g.id,g.id+'/mas',g.id+'/concordancia',g.id+'/concordancia/mas'].some(k=>progress[k]?.done);
    const resumeExtra=additional?.started&&!additional.done;
    const item=link($('lessons'),'',resumeExtra?g.id+'/mas':g.id,'lessonLink');
    const img=photo(g.pic,'');item.append(img);
    lines(item,g.title,g.subtitle);
    const s=g.id==='direcciones'?walkSummary():progress[exerciseKey(g.id,false)];
    if(s?.done||s?.completedBefore||additional?.done||prior)count++;
    const label=el('span','start',s?.done?'Repasar':s?.started?'Seguir':'Empezar');
    if(prior&&!s?.started&&!s?.done)label.textContent='Nueva versión';
    if(resumeExtra)label.textContent='Seguir';
    if(g.id==='direcciones')label.textContent=s.started?'Mis paseos':'Ver destinos';
    item.append(label);
  });
  $('overall').textContent=count===5?'¡Muy bien! Completaste las cinco actividades.':count+' de 5 actividades completas';
}
function renderGame(){
  cancelAnimationFrame(frameId);clearTransition();
  const g=games.find(g=>g.id===active);
  const mapGame=active==='direcciones';
  $('world').hidden=!mapGame;$('scene').hidden=mapGame;
  $('destinations').hidden=mapGame&&!walk;
  $('destinations').href='#'+menuFor(walk);
  $('destinations').textContent=walk?.stops?'Recorridos':'Destinos';
  if(!mapGame){
    $('destinations').href='#'+active+(extraPractice?'':'/mas');
    $('destinations').textContent=extraPractice?'Práctica inicial':'Más práctica';
  }
  if(inClass(active))$('destinations').hidden=true;
  $('activity').className=active+(state.done?' completed':'')+(inClass(active)?' classroom':'');
  resetPanel();g.render();
  if(mapGame)fit();
  if(!mapGame&&!$('scene').children.length){
    if(state.done&&!inClass(active))showPhoto(g.pic,g.title);
    else $('scene').hidden=true;
  }
  window.scrollTo(0,0);
}
function navigate(){
  cancelAnimationFrame(frameId);clearTransition();
  if($('dialog').open)$('dialog').close();
  $('scene').replaceChildren();
  Object.assign(progress,loadProgress());
  walk=routes.find(w=>'#'+walkAddress(w)===location.hash)||null;
  extraPractice=location.hash==='#frases/mas';
  const g=(walk||location.hash==='#'+longMenu)?games[0]:games.find(g=>'#'+g.id+(extraPractice?'/mas':'')===location.hash||(inClass(g.id)&&location.hash==='#'+g.id+'/mas'));
  active=g?.id||'';
  $('menu').hidden=!!g;$('activity').hidden=!g;
  document.title=(walk?walk.title+' · ':g?g.title+' · ':'')+'Mi tarde en El Barrio';
  if(!g){showMenu();window.scrollTo(0,0);return}
  $('home').hidden=$('help').hidden=false;
  $('title').textContent=['Indicaciones','Lugares','Colores','Compras','Frases'][games.indexOf(g)];
  state=progress[practiceKey()]||{index:0,done:false,misses:[]};
  if(active==='direcciones'&&!walk)state={index:0,done:false,misses:[]};
  renderGame();
}
$('help').onclick=()=>{
  const g=games.find(g=>g.id===active),box=modal(g.title);
  lines(box,g.help);
  if(inClass(active)){
    if(state.solo)lines(box,g.solo);
    else lines(box,'Una pantalla para dos. Solo mira la tarjeta quien empieza la ronda. Después, pasen la pantalla y cambien de papel en la siguiente ronda.');
    if(active==='lugares')lines(box,'Lugares',riddles.map(row=>row[1]).join(' · '));
    if(active==='colores')lines(box,'Colores','amarillo · azul · blanco · negro · rojo · verde');
    if(active==='compras')lines(box,'Números',pricesInWords.slice(1).join(' · '));
  }
  if(active==='direcciones'){
    const label=el('label','motion'),check=el('input');
    check.type='checkbox';check.checked=noMotion();check.disabled=reduced.matches;
    check.onchange=()=>{
      const key='direcciones';
      const prefs=walk?.pic===6?state:progress[key]||{index:0,done:false,misses:[]};
      prefs.still=check.checked;progress[key]=prefs;
      try{localStorage.setItem(stateKey,JSON.stringify({...loadProgress(),[key]:prefs}))}catch{}
    };
    label.append(check,el('span','','Jugar sin animaciones'));box.append(label);
  }
  lines(box,'Tu progreso se guarda en este navegador.');
  button(box,'Volver al juego',()=>$('dialog').close(),'primary');
  if(active==='direcciones'&&!walk)return;
  button(box,'Empezar de nuevo',()=>{
    const prompt=modal('¿Empezar de nuevo?');
    lines(prompt,walk?'Solo se reinicia este paseo.':'Solo se reinicia este juego.');
    button(prompt,'Cancelar',()=>$('dialog').close());
    button(prompt,'Empezar de nuevo',()=>{$('dialog').close();resetGame()},'primary');
  },'link');
};
window.addEventListener('hashchange',navigate);


