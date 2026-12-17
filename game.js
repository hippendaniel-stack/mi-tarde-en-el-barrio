'use strict';
// Shared controls for the five independent activities.
const stateKey='el-barrio-a1-v1';
function loadProgress(){
  try{return JSON.parse(localStorage.getItem(stateKey)||'{}')||{}}catch{return {}}
}
const progress=loadProgress();
let active='',state,frameId;
// Guardar los turnos de clase aparte de las actividades anteriores.
const exerciseKey=id=>id==='direcciones'?id:id==='colores'?'colores/mapa':id==='tamales'?'tamales/contrastes':id==='lugares'?'lugares/ir':id+'/leo';
const practiceKey=()=>active==='direcciones'&&walk?walkKey(walk):exerciseKey(active);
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
  if(!ok)box.scrollIntoView({block:'nearest'});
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
function resetGame(){
  const history=active!=='direcciones'?{completedBefore:!!(state.done||state.completedBefore)}:walk?{visited:arrived(walk),stamps:state.stamps,completedBefore:!!(state.done||state.completedBefore)}:{};
  state={index:0,done:false,misses:[],still:state.still,...history};
  save();renderGame();
}
function finish(){
  state.done=true;save();renderGame();
}
function review(words,heading='¡Muy bien!',extra=state.misses){
  const practice=new Set(extra);
  if(examples[active])promptFor('Fin',heading,'Lee las frases.');
  else promptFor('Actividad completa',heading,'Repasa las frases.',practice.size?'Primero, practica las frases en azul.':'');
  const ordered=words.map((es,i)=>({es,again:practice.has(i)})).sort((a,b)=>Number(b.again)-Number(a.again));
  const panel=el('div','review');
  for(const {es,again} of ordered){
    const row=el('div','reviewRow'+(again?' again':''));lines(row,es);
    panel.append(row);
  }
  $('exercise').append(panel);

  link($('continue'),'Actividades','inicio','primary');
  button($('continue'),'Otra vez',resetGame);
}
function showMenu(){
  $('home').hidden=true;$('help').hidden=true;
  $('activity').className='portada';$('lesson').hidden=true;$('world').hidden=false;
  $('menu').scrollTop=0;
  overview();mapChoice(w=>openTour(w));
  $('title').textContent='Nueva York · Español A1';
  $('lessons').replaceChildren();
  let count=0;
  games.forEach((g,i)=>{
    const prior=(g.id==='lugares'&&progress['lugares/leo']?.done)||(g.id==='tamales'&&(progress['tamales/leo']?.done||progress['tamales/comparar']?.done||progress['tamales/tocar']?.done))||[g.id,g.id+'/mas',g.id+'/concordancia',g.id+'/concordancia/mas',g.id+'/clase'].some(k=>progress[k]?.done);
    const item=link($('lessons'),'',g.id,'lessonLink');
    const img=photo(g.pic,'');item.append(img);
    lines(item,g.title,g.subtitle);
    const s=g.id==='direcciones'?walkSummary():progress[exerciseKey(g.id)];
    if(s?.done||s?.completedBefore||prior)count++;
    const label=el('span','start',s?.done?'Repasar':s?.started?'Seguir':'Empezar');
    if(prior&&!s?.started&&!s?.done)label.textContent='Nueva versión';
    if(g.id==='direcciones')label.textContent=s.started?'Mis paseos':'Ver destinos';
    item.append(label);
  });
  fit();
  $('overall').textContent=count===5?'¡Muy bien! Completaste las cinco actividades.':count+' de 5 actividades completas';
}
function renderGame(){
  cancelAnimationFrame(frameId);clearTransition();tripBearing=0;$('lesson').inert=false;$('area').disabled=false;
  const g=games.find(g=>g.id===active);
  const mapGame=active==='direcciones';
  pickPlace=null;moving=false;
  $('world').hidden=false;$('scene').hidden=false;$('lesson').hidden=false;
  $('area').hidden=true;
  $('destinations').onclick=null;
  $('destinations').hidden=!mapGame||!walk;
  $('destinations').href='#'+menuFor(walk);
  $('destinations').textContent=walk?.stops?'Recorridos':'Destinos';
  $('activity').className=active+(state.done?' completed':'')+(mapGame?'':' mission');
  resetPanel();
  if(!mapGame){overview();placeLeo()}
  g.render();
  $('scene').hidden=!$('scene').children.length;
  if(!mapGame&&!$('scene').hidden)$('activity').classList.add('withPhoto');
  fit();
  window.scrollTo(0,0);
}
function navigate(){
  cancelAnimationFrame(frameId);clearTransition();tripBearing=0;$('lesson').inert=false;$('area').disabled=false;
  if($('dialog').open)$('dialog').close();
  $('scene').replaceChildren();
  Object.assign(progress,loadProgress());
  walk=routes.find(w=>'#'+walkAddress(w)===location.hash)||null;
  const address=location.hash.slice(1).replace(/\/mas$/,'');
  const [kind,slug]=address.split('/');
  const chosen=kind==='colores'&&placeById(slug);
  const page=chosen?kind:['compras','horas'].includes(address)?'verbos':kind==='frases'?'tamales':address;
  const g=(walk||location.hash==='#'+longMenu)?games[0]:games.find(g=>g.id===page);
  active=g?.id||'';
  regionSouth=false;pickPlace=null;moving=false;
  $('lesson').scrollTop=0;
  $('menu').hidden=!!g;$('activity').hidden=false;
  document.title=(walk?walk.title+' · ':g?g.title+' · ':'')+'Mi tarde en El Barrio';
  if(!g){showMenu();window.scrollTo(0,0);return}
  $('home').hidden=$('help').hidden=false;
  $('title').textContent=['Indicaciones','El verbo ir','Colores','Tamales','El presente'][games.indexOf(g)];
  state=progress[practiceKey()]||{index:0,done:false,misses:[]};
  if(active==='colores'&&state.site!=null)state.at=state.site;
  if(chosen){
    history.replaceState(null,'','#'+page);
    if(!state.done)selectStation(chosen);
  }
  if(active==='direcciones'&&!walk)state={index:0,done:false,misses:[]};
  renderGame();
}
$('help').onclick=()=>{
  const g=games.find(g=>g.id===active),box=modal(g.title);
  lines(box,g.help);
  {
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


