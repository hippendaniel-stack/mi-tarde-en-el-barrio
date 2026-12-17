'use strict';
const games=[
  {id:'direcciones',title:'¿Por dónde voy?',subtitle:'Guía a Leo a un lugar o haz un recorrido de varias paradas.',pic:8,render:directions,
   help:'Hay varios caminos. Elige una indicación y Leo camina hasta la próxima esquina o hasta su destino. Leo siempre mira hacia arriba. Puedes volver por la misma calle. Usa las tres calles y las dos avenidas del mapa. En «Varios lugares», visita las paradas en orden. Tú eliges el camino.'},
  ...classroomIds.map(id=>({id,...classroom[id],render:classroomGame})),
  {id:'frases',title:'Ordena la frase',subtitle:'Pon las palabras en orden.',pic:5,render:sentences,
   help:'Toca las palabras en orden. Toca una palabra de tu frase para quitarla. Después, toca «Comprobar».'}
];
function next(label='Siguiente',fn){
  return button($('continue'),label,fn,'primary');
}
function recordError(key){
  if(!state.misses.includes(key))state.misses.push(key);
  state.started=true;save();
}
function afterRound(n,last='Terminar'){
  const final=state.index+1===n;
  next(final?last:'Siguiente',()=>{
    if(final){finish();return}
    state.index++;state.solved=false;state.selected=[];state.order=[];save();renderGame();
  });
}
function solved(){state.solved=true;state.started=true;save()}
// Los dos planos tienen seis cruces. El destino puede ser un cruce o un punto
// dentro de una cuadra. Solo se para en cruces o al llegar al destino elegido.
const phrases={forward:'Sigue recto.',left:'Gira a la izquierda.',right:'Gira a la derecha.',back:'Da media vuelta y sigue.'};
const blocks=[[2,3],[1,0],[4,5],[2,1],[1,4],[3,0],[0,5]];
const alongBlock={
  6:[1,4],7:[2,3],8:[3,0],9:[1,0],10:[2,3],11:[2,3],12:[0,5],13:[2,3],14:[1,4]
};
function turnKey(from,to,heading){
  const delta=shortAngle(angle(pt[from],pt[to])-heading);
  if(Math.abs(delta)<Math.PI/4)return 'forward';
  if(Math.abs(delta)>3*Math.PI/4)return 'back';
  return delta>0?'right':'left';
}
function streetChoices(at,heading,goal){
  const exits=alongBlock[at]||blocks.filter(edge=>edge.includes(at)).map(([a,b])=>a===at?b:a);
  const options={};
  for(const next of exits){
    // En una misma cuadra, la entrada se alcanza desde cualquiera de sus extremos.
    const entrance=alongBlock[goal];
    const sameStreet=entrance&&entrance.includes(next)&&
      (entrance.includes(at)||alongBlock[at]?.every(n=>entrance.includes(n)));
    const beforeCorner=sameStreet&&distance(pt[goal],pt[next])<distance(pt[at],pt[next]);
    const end=beforeCorner?goal:next;
    options[turnKey(at,end,heading)]=end;
  }
  return options;
}
function headingAt(w,s,i){
  const here=s.path[i];
  if(i===0)return angle(pt[here],pt[w.face]);
  // Al salir de la floristería Leo mira hacia la calle por la que llegó.
  if(s.returnAt===i)return angle(pt[here],pt[s.path[i-1]]);
  return angle(pt[s.path[i-1]],pt[here]);
}
function routeGoal(w,s){return s.returnAt!=null?w.start:currentStop(w,s).goal}
function turnsTaken(w,s){
  return s.path.slice(1).map((to,i)=>turnKey(s.path[i],to,headingAt(w,s,i)));
}
// Solo para recuperar las partidas guardadas con la versión anterior.
function resumeWalk(w,s){
  if(s.path)return;
  if(w.stops){
    s.stage=0;s.path=[w.start];s.stamps=s.stamps||[];return;
  }
  const original={mural:[2,1,0],ferreteria:[4,1,2,10],tamales:[0,3,7],salon:[9,1,2,11],
    pescaderia:[2,1,0,12],iglesia:[5,0,3,13],bodega:[3,0,1,14],
    floristeria:[8,0,9,1,6,1,0,8],'santa-cecilia':[2,1,9]};
  const prior=original[w.id];
  s.path=prior.slice(0,(s.done?prior.length-1:s.index||0)+1);
  if(w.pic===6&&(s.back||s.index>4||s.done))s.returnAt=4;
  if(w.pic===6&&s.index>=4)s.visited=true;
  const used=turnsTaken(w,s);
  s.misses=[...new Set((s.misses||[]).map(i=>used[i]).filter(Boolean))];
  delete s.options;delete s.back;delete s.index;
}
function takeStreet(w,s,key){
  if(s.done||s.atStop)return false;
  const i=s.path.length-1,here=s.path[i],goal=routeGoal(w,s);
  const end=streetChoices(here,headingAt(w,s,i),goal)[key];
  if(end==null)return false;
  s.path.push(end);s.started=true;
  if(end===goal){
    s.visited=true;
    if(w.stops){
      s.atStop=true;
      const id=w.stops[s.stage];
      if(!s.stamps.includes(id))s.stamps.push(id);
      s.done=s.stage===w.stops.length-1;
    }else s.done=w.pic!==6||s.returnAt!=null;
  }
  return true;
}
function routeReview(title){
  const keys=[...new Set([...turnsTaken(walk,state),...state.misses])];
  review(keys.map(key=>phrases[key]),title,state.misses.map(key=>keys.indexOf(key)));
  const dest=$('continue').firstChild;
  dest.textContent=walk.stops?'Otro recorrido':'Otro destino';dest.href='#'+menuFor(walk);
}
function directions(){
  if(!walk){destinationList();return}
  setArea(!!walk.south);
  resumeWalk(walk,state);
  const i=state.path.length-1,here=state.path[i],isFlower=walk.pic===6,returning=state.returnAt!=null;
  pos=pt[here];yaw=headingAt(walk,state,i);moving=false;
  if(walk.stops&&state.atStop){stopCard(currentStop(walk,state));return}
  if(state.done){
    if(!isFlower){stopCard(walk);return}
    routeReview('¡Gracias por la flor!');
    button($('tools'),'Ver la floristería',()=>openTour(walk),'link');return;
  }
  if(isFlower&&!returning&&here===walk.goal){
    stopCard(walk,true);
    const back=next('Volver con Ana',()=>{
      if(moving)return;
      back.disabled=true;state.returnAt=i;save();
      travel(pos,headingAt(walk,state,i),0,renderGame);
    });
    return;
  }
  const goalText=returning?'Ana está en la Tercera Avenida, entre las calles 111 y 112.':currentStop(walk,state).request;
  const leg=walk.stops?'Parada '+(state.stage+1)+' de '+walk.stops.length:returning?'De vuelta con Ana':walk.title;
  promptFor(leg+' · Paso '+(i+1),'¿Por dónde voy?',goalText);
  const choices=el('div','options');$('exercise').append(choices);
  // Las opciones no indican qué calles están abiertas ni cuál es la ruta más corta.
  if(!state.commands){state.commands=mix(Object.keys(phrases));save()}
  for(const key of state.commands){
    const b=button(choices,phrases[key],()=>{
      if(moving)return;
      if(!takeStreet(walk,state,key)){
        recordError(key);
        feedback(alongBlock[here]?'Aquí no hay un cruce.':'Por ahí salimos del mapa.','Elige otra indicación.',false);
        return;
      }
      for(const option of choices.children)option.disabled=true;
      b.classList.add('correct');
      feedback(phrases[key]);clearTools();
      save();
      const end=pt[state.path[i+1]];
      travel(end,angle(pos,end),Math.max(1000,Math.min(2100,distance(pos,end)*7)),renderGame);
    });
  }
  if(i>0&&state.path.indexOf(here)<i&&i!==state.returnAt){
    const status=$('feedback');
    status.className='note';lines(status,'Ya pasamos por aquí.');
  }

  if(walk.stops)button($('tools'),'Mis paradas',()=>{
    const panel=modal(walk.title),list=el('ol','stops');
    for(const [j,id] of walk.stops.entries()){
      const li=el('li','',placeById(id).title);
      if(j===state.stage)li.setAttribute('aria-current','step');
      if(j<state.stage)li.append(el('span','note','Visitado'));
      list.append(li);
    }
    panel.append(list);
    button(panel,'Volver al paseo',()=>$('dialog').close(),'primary');
  },'link');
}

const starterBuilds=[
  ['la','bicicleta','es','azul'],
  ['quiero','una','flor','roja'],
  ['dos','tamales','por','favor'],
  ['la','puerta','es','roja'],
  ['gira','a','la','derecha'],
  ['gira','a','la','izquierda']
];
const extendedBuilds=[
  ['quiero','dos','botellas','de','agua','por','favor'],
  ['la','bodega','está','en','la','avenida','Lexington'],
  ['las','hojas','de','la','planta','son','verdes'],
  ['gira','a','la','izquierda','en','la','esquina'],
  ['hay','una','bicicleta','azul','en','el','mural'],
  ['la','puerta','de','la','iglesia','es','roja'],
  ['sigue','recto','hasta','la','calle','112'],
  ['quiero','una','flor','roja','para','Ana'],
  ['el','salón','está','cerca','de','la','avenida','Lexington'],
  ['la','pescadería','está','entre','las','calles','110','y','111']
];
const otherOrders={
  'dos tamales por favor':['por favor dos tamales'],
  'quiero dos botellas de agua por favor':['por favor quiero dos botellas de agua'],
  'la bodega está en la avenida Lexington':['en la avenida Lexington está la bodega'],
  'gira a la izquierda en la esquina':['en la esquina gira a la izquierda'],
  'hay una bicicleta azul en el mural':['en el mural hay una bicicleta azul'],
  'quiero una flor roja para Ana':['para Ana quiero una flor roja'],
  'el salón está cerca de la avenida Lexington':['cerca de la avenida Lexington está el salón'],
  'la pescadería está entre las calles 110 y 111':['la pescadería está entre las calles 111 y 110','entre las calles 110 y 111 está la pescadería','entre las calles 111 y 110 está la pescadería']
};
function validPhrase(words,selected){
  const goal=words.join(' '),text=selected.map(n=>words[n]).join(' ');
  return text===goal||!!otherOrders[goal]?.includes(text);
}
function lineFor(words){
  const text=words.join(' ').replace(' por favor',', por favor').replace(/^por favor /,'por favor, ');
  return text.charAt(0).toUpperCase()+text.slice(1)+'.';
}
function sentences(){
  const builds=extraPractice?extendedBuilds:starterBuilds;
  if(state.done){review(builds.map((w,i)=>state.answers?.[i]||lineFor(w)),extraPractice?'¡Diez frases completas!':'¡Seis frases completas!');return}
  const i=state.index,words=builds[i],sentence=lineFor(words);
  promptFor('Frase '+(i+1)+' de '+builds.length,'Ordena las palabras.');
  if(!state.order?.length){
    state.order=mix(words.map((w,j)=>j));
    if(validPhrase(words,state.order))state.order=words.map((_,i)=>words.length-i-1);
    state.selected=[];save();
  }
  const chosen=el('div','chosen'),bank=el('div','bank');
  chosen.setAttribute('aria-label','Tu frase');bank.setAttribute('aria-label','Palabras');
  $('exercise').append(chosen,bank);
  function select(j){
    state.selected.push(j);state.started=true;save();feedback('');draw();
  }
  function draw(){
    chosen.replaceChildren();bank.replaceChildren();$('continue').replaceChildren();
    if(!state.selected.length)chosen.append(el('span','placeholder','Toca las palabras en orden.'));
    state.selected.forEach((id,j)=>{
      const b=button(chosen,words[id],()=>{state.selected.splice(j,1);save();feedback('');draw()});
      b.setAttribute('aria-label','Quitar '+words[id]);
    });
    for(const id of state.order){
      const b=button(bank,words[id],()=>select(id));b.disabled=state.selected.includes(id);
    }
    const check=next('Comprobar',()=>{
      if(!validPhrase(words,state.selected)){
        recordError(i);
        state.selected=[];save();draw();
        feedback('Revisa el orden de las palabras.','Vuelve a formar la frase.',false);return;
      }
      state.answers??={};state.answers[i]=lineFor(state.selected.map(id=>words[id]));
      solved();reveal();
    });
    check.disabled=state.selected.length!==words.length;
  }
  function reveal(){
    $('exercise').replaceChildren();$('continue').replaceChildren();clearTools();
    feedback(state.answers?.[i]||sentence);afterRound(builds.length);
  }
  if(state.solved)reveal();
  else draw();
}
new ResizeObserver(fit).observe($('world'));
navigate();
