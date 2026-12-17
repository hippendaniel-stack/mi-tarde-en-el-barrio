'use strict';
// Shared controls for the five independent activities.
const stateKey='el-barrio-a1-v1';
function loadProgress(){
  try{return JSON.parse(localStorage.getItem(stateKey)||'{}')||{}}catch{return {}}
}
const progress=loadProgress();
let active='',state,frameId,reading=0;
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
  progress[active==='direcciones'&&walk?walkKey(walk):active]=state;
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
function stopVoice(){
  ++reading;
  if(window.speechSynthesis)window.speechSynthesis.cancel();
}
function speak(text){
  stopVoice();
  const ticket=reading,box=$('spoken');
  const unavailable=()=>{
    if(ticket!==reading)return;
    box.replaceChildren();box.hidden=false;lines(box,'Lee en voz alta. «'+text+'»','El audio no está disponible.');
  };
  box.replaceChildren();box.hidden=true;
  try{
    const synth=window.speechSynthesis;
    if(!synth||!window.SpeechSynthesisUtterance)return unavailable();
    const voices=synth.getVoices().filter(v=>/^es[-_]?/i.test(v.lang));
    const voice=voices.find(v=>/^es[-_]MX/i.test(v.lang))||voices.find(v=>/^es[-_]US/i.test(v.lang))||voices[0];
    const line=new SpeechSynthesisUtterance(text);
    if(voices.length===0&&synth.getVoices().length)return unavailable();
    if(voice)line.voice=voice;
    line.lang=voice?.lang||'es-MX';line.rate=.83;
    line.onerror=unavailable;
    $('scene').querySelector('video')?.pause();
    synth.speak(line);
  }catch{unavailable()}
}
function listen(parent,text,label='Escuchar'){
  const b=button(parent,label,()=>speak(typeof text==='function'?text():text),'link listen');
  b.insertAdjacentHTML('afterbegin','<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"><path d="M3 9h4l5-5v16l-5-5H3zM16 8q4 4 0 8M19 5q7 7 0 14"/></svg>');
  return b;
}
function clearTools(){
  for(const key of ['tools','spoken'])$(key).replaceChildren();
  $('spoken').hidden=true;
}
function feedback(es,note='',ok=true){
  const box=$('feedback');box.replaceChildren();box.className=ok?'right':'wrong';
  if(es)lines(box,es,note);
}
function resetPanel(){
  if(active!=='direcciones')stopVoice();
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
    const v=el('video');v.controls=true;v.playsInline=true;v.preload='none';v.poster='fotos/8.jpg';v.src='mural.mp4';v.setAttribute('aria-label',alt);$('scene').append(v);
  }else $('scene').append(photo(n,alt));
}
function resetGame(){
  stopVoice();
  const history=walk?{visited:arrived(walk),completedBefore:!!(state.done||state.completedBefore)}:{};
  state={index:0,done:false,misses:[],still:state.still,...history};
  save();renderGame();
}
function finish(){
  state.done=true;save();renderGame();
}
function review(words,heading='¡Muy bien!',extra=state.misses){
  const practice=new Set(extra);
  promptFor('Actividad completa',heading,'Escucha y repite.',practice.size?'Primero, practica las frases en azul.':'');
  const ordered=words.map((es,i)=>({es,again:practice.has(i)})).sort((a,b)=>Number(b.again)-Number(a.again));
  const panel=el('div','review');
  for(const {es,again} of ordered){
    const row=el('div','reviewRow'+(again?' again':''));lines(row,es);
    const b=listen(row,es,'');b.setAttribute('aria-label','Escuchar «'+es+'»');panel.append(row);
  }
  $('exercise').append(panel);
  link($('continue'),'Actividades','inicio','primary');
  button($('continue'),'Otra vez',resetGame);
}
function showMenu(){
  $('home').hidden=true;$('help').hidden=true;
  $('title').textContent='Nueva York · Español A1';
  $('lessons').replaceChildren();
  let count=0;
  games.forEach((g,i)=>{
    const item=link($('lessons'),'',g.id,'lessonLink');
    const img=photo(g.pic,'');item.append(img);
    lines(item,g.title,g.subtitle);
    const s=g.id==='direcciones'?walkSummary():progress[g.id];
    if(s?.done)count++;
    const label=el('span','start',s?.done?'Repasar':s?.started?'Seguir':'Empezar');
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
  $('destinations').hidden=!mapGame||!walk;
  $('activity').className=active+(state.done?' completed':'');
  resetPanel();g.render();
  if(mapGame)fit();
  if(!mapGame&&!$('scene').children.length){
    if(state.done)showPhoto(g.pic,g.title);
    else $('scene').hidden=true;
  }
  window.scrollTo(0,0);
}
function navigate(){
  cancelAnimationFrame(frameId);clearTransition();stopVoice();
  if($('dialog').open)$('dialog').close();
  $('scene').replaceChildren();
  Object.assign(progress,loadProgress());
  walk=walks.find(w=>'#'+walkAddress(w)===location.hash)||null;
  const g=walk?games[0]:games.find(g=>'#'+g.id===location.hash);
  active=g?.id||'';
  $('menu').hidden=!!g;$('activity').hidden=!g;
  document.title=(walk?walk.title+' · ':g?g.title+' · ':'')+'Mi tarde en El Barrio';
  if(!g){showMenu();window.scrollTo(0,0);return}
  $('home').hidden=$('help').hidden=false;
  $('title').textContent=['Indicaciones','Lugares','Colores','Compras','Frases'][games.indexOf(g)];
  state=progress[walk?walkKey(walk):active]||{index:0,done:false,misses:[]};
  if(active==='direcciones'&&!walk)state={index:0,done:false,misses:[]};
  renderGame();
}
$('help').onclick=()=>{
  const g=games.find(g=>g.id===active),box=modal(g.title);
  lines(box,g.help);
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
window.addEventListener('pagehide',stopVoice);

