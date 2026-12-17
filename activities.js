'use strict';
const games=[
  {id:'direcciones',title:'¿Por dónde voy?',subtitle:'Guía a Leo a un lugar o haz un recorrido de varias paradas.',pic:8,render:directions,
   help:'Hay varios caminos. Elige una indicación y Leo camina hasta la próxima esquina o hasta su destino. Leo siempre mira hacia arriba. Puedes volver por la misma calle. Usa las tres calles y las dos avenidas del mapa. En «Varios lugares», visita las paradas en orden. Tú eliges el camino.'},
  {id:'lugares',title:'Los lugares del barrio',subtitle:'Une cada foto con el nombre del lugar.',pic:1,render:places,
   moreHelp:'Elige una foto y una frase que describe lo que puedes hacer allí.',help:'Toca una foto. Después, elige el nombre del lugar. Hay tres fotos en cada grupo.'},
  {id:'colores',title:'¿De qué color es?',subtitle:'Completa las frases con el color y la forma correcta.',pic:4,render:colors,
   moreHelp:'¿Qué describes? En «las ventanas del edificio», el color describe las ventanas. Por eso decimos «las ventanas del edificio son blancas».',help:'Mira la foto o el video. Elige el color y fíjate en el género y el número. Decimos «el libro rojo», «la mesa roja», «los libros rojos» y «las mesas rojas».'},
  {id:'compras',title:'En la tienda',subtitle:'Lee los pedidos y elige las cantidades.',pic:6,render:shopping,
   moreHelp:'Lee todo el pedido. A veces ya hay productos en la cesta. Usa + y − para cambiar las cantidades.',help:'Lee el pedido. Toca + para añadir y − para quitar. Al final, toca «Comprobar».'},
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
    state.index++;state.solved=false;state.selected=[];state.order=[];state.cart=[];save();renderGame();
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

const starterPlaces=[
  [[6,'la floristería','flores','En la floristería venden flores.'],[1,'el restaurante','tamales','En el restaurante sirven tamales.'],[4,'la iglesia','una cruz','La iglesia tiene una cruz.']],
  [[3,'la pescadería','pescado','En la pescadería venden pescado.'],[2,'el salón de belleza','un salón','En el salón de belleza cortan el pelo.'],[5,'la bodega','comida','En la bodega venden comida.']]
];
const extendedPlaces=[
  [[5,'la bodega','una tienda','Compro pan y agua.'],[4,'la iglesia','una cruz','Veo una cruz sobre una puerta roja.'],[2,'el salón de belleza','un salón','Me corto el pelo.']],
  [[0,'la ferretería','herramientas','Necesito un martillo.'],[7,'Santa Cecilia','una iglesia de ladrillo','Visito una iglesia de ladrillo rojo.'],[8,'el mural','una pintura','Veo arte en la pared de la calle.']],
  [[3,'la pescadería','pescado','Busco pescado fresco.'],[1,'el restaurante','tamales','Pido dos tamales.'],[6,'la floristería','flores','Quiero un ramo de flores.']]
];
function places(){
  const placeGroups=extraPractice?extendedPlaces:starterPlaces;
  const groups=placeGroups.length;
  if(state.done){review(placeGroups.flat().map(x=>extraPractice?x[1][0].toUpperCase()+x[1].slice(1)+'. '+x[3]:x[3]),extraPractice?'¡Nueve lugares!':'¡Seis lugares!',state.misses.map(k=>Number(k[0])*3+Number(k[2])));return}
  const group=placeGroups[state.index],matches=state.pairs||[];
  promptFor('Grupo '+(state.index+1)+' de '+groups+' · '+matches.length+' de 3 parejas',extraPractice?'¿Qué hago aquí?':'¿Qué lugar es?',extraPractice?'Une cada foto con una frase.':'Elige una foto y después su nombre.');
  const photos=el('div','photos'),choices=el('div','options');
  $('scene').append(photos);$('exercise').append(choices);
  if(!state.order?.length){state.order=mix([0,1,2]);if(state.order.join('')==='012')state.order=[1,2,0];save()}
  let selected=-1;
  function choose(j){
    selected=j;clearTools();feedback('');
    Array.from(photos.children).forEach((p,k)=>p.setAttribute('aria-pressed',String(k===j)));
    for(const b of choices.children)b.disabled=b.classList.contains('correct');
  }
  group.forEach(([pic,name,feature],j)=>{
    const b=button(photos,'',()=>choose(j));
    b.append(photo(pic,'Foto '+(j+1)+', '+feature),el('span','',matches.includes(j)?name:String(j+1)));
    b.disabled=matches.includes(j);b.classList.toggle('matched',b.disabled);
  });
  state.order.forEach(j=>{
    const [,name,,sentence]=group[j];
    const b=button(choices,extraPractice?sentence:name,()=>{
      if(selected===-1){feedback('Primero, elige una foto.','',false);return}
      if(selected!==j){
        recordError(state.index+'-'+selected);
        feedback('Esa foto no corresponde.','Inténtalo otra vez.',false);
        b.disabled=true;return;
      }
      matches.push(j);state.pairs=matches;state.started=true;save();
      b.classList.add('correct');b.disabled=true;
      const choice=photos.children[j];choice.classList.add('matched');choice.setAttribute('aria-pressed','false');choice.disabled=true;choice.lastChild.textContent=name;
      $('progress').textContent='Grupo '+(state.index+1)+' de '+groups+' · '+matches.length+' de 3 parejas';
      selected=-1;clearTools();
      for(const o of choices.children)o.disabled=o.classList.contains('correct');
      feedback(extraPractice?name[0].toUpperCase()+name.slice(1)+'. '+sentence:'¡Bien! '+sentence);

      if(matches.length===3)completeSet();
    });
    if(matches.includes(j)){b.classList.add('correct');b.disabled=true}
  });
  function completeSet(){
    next(state.index+1<groups?'Siguiente grupo':'Terminar',()=>{
      if(state.index+1===groups){finish();return}
      state.pairs=[];state.order=[];state.index++;save();renderGame();
    });
  }
  if(matches.length===3)completeSet();
}

// La concordancia depende del primer sustantivo, también en «las ruedas de la bicicleta».
// Cada par ofrece dos colores posibles con las mismas variaciones de género y número.
const starterColors=[
  [4,'La puerta','rojo','blanco'],
  [7,'Los ladrillos','rojo','amarillo'],
  [6,'Las hojas','verde','azul'],
  [1,'El toldo','rojo','negro'],
  [5,'Las letras grandes','rojo','negro'],
  [4,'Los barrotes','negro','blanco'],
  [8,'La bicicleta','azul','verde'],
  [7,'El poste de luz','negro','amarillo']
];
const extendedColors=[
  [8,'Las ruedas de la bicicleta','negro','rojo'],
  [1,'Los números del toldo','blanco','rojo'],
  [4,'La cruz del letrero','negro','rojo'],
  [0,'El fondo del letrero','azul','verde'],
  [3,'Los marcos de las puertas','negro','blanco'],
  [7,'Las puertas de la iglesia','rojo','negro'],
  [8,'El asiento de la bicicleta','negro','amarillo'],
  [2,'La persiana del salón','gris','verde'],
  [4,'Los barrotes de la verja','negro','rojo'],
  [5,'El borde de las letras grandes','blanco','rojo'],
  [3,'Las letras grandes del letrero','azul','verde'],
  [6,'Las hojas del ramo','verde','azul']
];
function colorTask([pic,subject,base,other],advanced){
  const [article,noun]=subject.split(' ');
  const head=article.toLowerCase()+' '+noun;
  const feminine=article==='La'||article==='Las',plural=article==='Los'||article==='Las';
  const changes=base.endsWith('o');
  const stem=subject+(plural?' son ':' es ');
  const place=walks.find(w=>w.pic===pic).title;
  const gender=feminine?'femenino':'masculino',number=plural?'plural':'singular';
  const form=(color,f,p)=>{
    if(color.endsWith('o'))return color.slice(0,-1)+(f?'a':'o')+(p?'s':'');
    return color+(p?(color.endsWith('e')?'s':'es'):'');
  };
  const answer=form(base,feminine,plural);
  const choices=[];
  for(const color of [base,other]){
    for(const f of changes?[false,true]:[feminine]){
      for(const p of [false,true]){
        if(!advanced&&f!==feminine&&p!==plural)continue;
        const text=form(color,f,p);
        const problems=[];
        if(color!==base)problems.push('el color');
        if(f!==feminine)problems.push('el género');
        if(p!==plural)problems.push('el número');
        const what=problems.length===3?'el color, el género y el número':problems.join(' y ');
        const help=f!==feminine||p!==plural
          ?'Busca la forma en '+(changes?gender+' ':'')+number+' para «'+head+'».'
          :'Mira otra vez '+head+'.';
        choices.push({text,issue:what?'Revisa '+what+'.':'',help});
      }
    }
  }
  const note=changes?'«'+head+'» y «'+answer+'» van en '+gender+' '+number+'.'
    :'«'+base+'» tiene la misma forma en masculino y femenino. En plural se dice «'+form(base,false,true)+'».';
  return {pic,place,subject,stem,answer,choices,note};
}
function colorPhoto(task,video=false){
  const scene=$('scene'),caption=el('div','placeCaption',task.place);
  scene.replaceChildren();
  // La foto permite ver las ruedas sin que las tapen los controles.
  if(video)showPhoto(task.pic,task.subject);
  else scene.append(photo(task.pic,task.subject));
  if(task.pic===8){
    button(caption,video?'Ver la foto':'Ver el video',()=>colorPhoto(task,!video),'link');
  }
  scene.append(caption);
}
function colors(){
  const tasks=(extraPractice?extendedColors:starterColors).map(row=>colorTask(row,extraPractice));
  if(state.done){
    colorPhoto(tasks[state.misses[0]??0]);
    review(tasks.map(t=>t.place+' · '+t.stem+t.answer+'.'),'¡Qué colores!');
    return;
  }
  const i=state.index,task=tasks[i];
  promptFor('Frase '+(i+1)+' de '+tasks.length,task.stem+'___.','Elige el color y la forma correcta.');
  colorPhoto(task);
  const choices=el('div','options colorOptions');$('exercise').append(choices);
  // Se conserva el orden al volver a la misma pregunta.
  if(!state.order?.length){state.order=mix(task.choices.map((_,n)=>n));save()}
  for(const index of state.order){
    const {text,issue,help}=task.choices[index];
    const b=button(choices,text,()=>{
      if(issue){
        recordError(i);b.classList.add('incorrect');b.disabled=true;
        feedback(issue,help,false);return;
      }
      solved();reveal();
    });
  }
  function reveal(){
    for(const b of choices.children){b.classList.toggle('correct',b.textContent===task.answer);b.disabled=true}
    choices.classList.add('answered');
    feedback(task.stem+task.answer+'.',task.note);
    afterRound(tasks.length);
  }
  if(state.solved)reveal();
}
const items=['Tamales','Flores','Botellas de agua'];

const starterOrders=[
  ['Dos tamales, por favor.',[2,0,0]],
  ['Quiero tres flores.',[0,3,0]],
  ['Una botella de agua y un tamal, por favor.',[1,0,1]],
  ['Quiero cuatro flores y dos botellas de agua.',[0,4,2]],
  ['Cinco tamales y tres botellas de agua, por favor.',[5,0,3]]
];
const extendedOrders=[
  ['Ana quiere dos tamales y yo quiero uno. También queremos dos botellas de agua.',[3,0,2]],
  ['Quiero dos flores y un tamal. No quiero agua.',[1,2,0],[0,4,1]],
  ['Somos tres. Un tamal y una botella de agua para cada persona, por favor.',[3,0,3]],
  ['Quiero una flor para Ana y tres para mi madre. También quiero dos tamales.',[2,4,0]],
  ['No quiero tamales. Solo quiero cinco botellas de agua y una flor.',[0,1,5],[3,2,1]],
  ['Dos tamales para mí y dos para Leo. Una botella de agua para cada uno.',[4,0,2]],
  ['Quiero media docena de flores, tres tamales y una botella de agua.',[3,6,1],[2,3,2]],
  ['Somos dos. Cada persona quiere un tamal, dos flores y una botella de agua.',[2,4,2],[4,2,3]]
];
function shopping(){
  const orders=extraPractice?extendedOrders:starterOrders;
  if(state.done){review(orders.map(r=>r[0]),'¡Todos los pedidos listos!');return}
  const [es,quantities,initial]=orders[state.index];
  promptFor('Pedido '+(state.index+1)+' de '+orders.length,'«'+es+'»',extraPractice?'Revisa la cesta y completa el pedido.':'Prepara el pedido con + y −.');
  if(!state.cart?.length)state.cart=initial?initial.slice():[0,0,0];
  const rows=[];
  items.forEach((name,i)=>{
    const row=el('div','quantity'),label=el('span','',name);
    row.append(label);$('exercise').append(row);
    const less=button(row,'−',()=>change(-1));less.setAttribute('aria-label','Quitar · '+name);
    const count=el('output');count.setAttribute('aria-label',name);row.append(count);
    const more=button(row,'+',()=>change(1));more.setAttribute('aria-label','Añadir · '+name);
    function update(){
      const n=state.cart[i];count.textContent=String(n);
      less.disabled=state.solved||n===0;more.disabled=state.solved||n===6;
    }
    function change(delta){
      if(state.solved)return;
      state.cart[i]+=delta;state.started=true;save();feedback('');update();
    }
    rows.push(update);update();
  });
  function check(){
    const i=quantities.findIndex((n,j)=>n!==state.cart[j]);
    if(i>=0){
      const actual=state.cart[i],fewer=actual>quantities[i];
      recordError(state.index);
      const noun=['tamales','flores','botellas de agua'][i];
      feedback('Revisa la cantidad de '+noun+'.',fewer?'Hay demasiados productos.':'Faltan productos.',false);
      return;
    }
    solved();reveal();
  }
  function reveal(){
    rows.forEach(fn=>fn());clearTools();$('continue').replaceChildren();
    feedback('¡Exacto! '+es);afterRound(orders.length);
  }
  if(state.solved)reveal();
  else next('Comprobar',check);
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
