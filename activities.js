'use strict';
const games=[
  {id:'direcciones',title:'¿Por dónde voy?',subtitle:'Guía a Leo hasta la floristería y de vuelta con Ana.',pic:8,render:directions,
   help:'Leo mira hacia arriba. Lee lo que dice y busca las calles en el mapa. Elige una indicación. El mapa gira con Leo.'},
  {id:'lugares',title:'Los lugares del barrio',subtitle:'Une cada foto con el nombre del lugar.',pic:1,render:places,
   help:'Toca una foto. Después, elige el nombre del lugar. Hay tres fotos en cada grupo.'},
  {id:'colores',title:'¿De qué color es?',subtitle:'Busca los colores en las fotos y el video.',pic:4,render:colors,
   help:'Mira la foto o el video. Elige un color para completar la frase.'},
  {id:'compras',title:'En la tienda',subtitle:'Prepara cinco pedidos.',pic:6,render:shopping,
   help:'Lee o escucha el pedido. Toca + para añadir y − para quitar. Al final, toca «Comprobar».'},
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
// En cada cruce, solo se muestra el destino. La ruta se calcula a partir de las calles.
const phrases={forward:'Sigue recto.',left:'Gira a la izquierda.',right:'Gira a la derecha.'};
const requests=[
  'Estoy en la Tercera Avenida. Quiero llegar a la calle 111.',
  'Ya estoy en la calle 111. Quiero ir a la avenida Lexington.',
  'Todavía estoy en la calle 111. ¿Cómo llego a la avenida Lexington?',
  'Estoy en la avenida Lexington. La floristería está entre las calles 110 y 111.',
  'Salgo de la floristería. Quiero volver a la calle 111.',
  'Estoy en la calle 111. Quiero ir a la Tercera Avenida.',
  'Ana está en la Tercera Avenida, entre las calles 111 y 112.'
];
function bearingAt(step){
  const n=step===0||step===4?step:step-1;
  return angle(pt[walkNodes[n]],pt[walkNodes[n+1]]);
}
function whichTurn(k){
  const a=shortAngle(angle(pt[walkNodes[k]],pt[walkNodes[k+1]])-bearingAt(k));
  return Math.abs(a)<Math.PI/4?'forward':a>0?'right':'left';
}
let firstMap=true;
function directions(){
  const i=state.index,atShop=i===4&&!state.back;
  pos=pt[walkNodes[i]];yaw=atShop?angle(pt[1],pt[6]):bearingAt(i);
  moving=false;
  if(firstMap){firstMap=false;toggleMap()}
  if(state.done||i===7){
    if(!state.done){state.done=true;save()}
    const extra=state.misses.map(k=>Object.keys(phrases).indexOf(whichTurn(k)));
    review(Object.values(phrases),'¡Gracias por la flor!',extra);return;
  }
  if(atShop){
    promptFor('La floristería','¡Una flor para Ana!','Ahora vuelve con Ana.');
    const img=photo(6,'Flores en la floristería');img.className='flower';$('exercise').append(img);
    const back=next('Volver con Ana',()=>{
      if(moving)return;
      back.disabled=true;state.back=true;save();
      travel(pos,bearingAt(4),0,renderGame);
    });
    listen($('tools'),'Una flor para Ana, por favor.');return;
  }
  const answer=whichTurn(i);
  promptFor((i<4?'A la floristería':'De vuelta con Ana')+' · '+(i+1)+' de 7','¿Por dónde voy?',requests[i]);
  const choices=el('div','options');$('exercise').append(choices);
  if(!state.options||state.options.step!==i){
    state.options={step:i,items:mix(Object.keys(phrases))};save();
  }
  for(const key of state.options.items){
    const b=button(choices,phrases[key],()=>{
      if(moving)return;
      if(key!==answer){
        recordError(i);
        feedback('Por ahí no.','Lee el destino y vuelve a intentarlo.',false);
        return;
      }
      for(const o of choices.children)o.disabled=true;
      b.classList.add('correct');feedback('¡Bien! '+phrases[key]);
      clearTools();listen($('tools'),phrases[key],'Repetir');
      state.started=true;state.index++;state.done=state.index===7;save();
      const end=pt[walkNodes[i+1]];
      travel(end,angle(pos,end),Math.max(1100,Math.min(2000,distance(pos,end)*7)),renderGame);
    });
  }
  listen($('tools'),requests[i]);
}

const placeGroups=[
  [[6,'la floristería','flores','En la floristería venden flores.'],[1,'el restaurante','tamales','En el restaurante sirven tamales.'],[4,'la iglesia','una cruz','La iglesia tiene una cruz.']],
  [[3,'la pescadería','pescado','En la pescadería venden pescado.'],[2,'el salón de belleza','un salón','En el salón de belleza cortan el pelo.'],[5,'la bodega','comida','En la bodega venden comida.']]
];
function places(){
  if(state.done){review(placeGroups.flat().map(x=>x[3]),'¡Seis lugares!',state.misses.map(k=>Number(k[0])*3+Number(k[2])));return}
  const group=placeGroups[state.index],matches=state.pairs||[];
  promptFor('Grupo '+(state.index+1)+' de 2 · '+matches.length+' de 3 parejas','¿Qué lugar es?','Elige una foto y después su nombre.');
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
    const b=button(choices,name,()=>{
      if(selected===-1){feedback('Primero, elige una foto.','',false);return}
      if(selected!==j){
        recordError(state.index+'-'+selected);
        feedback('Esa foto no corresponde a «'+name+'».','Inténtalo otra vez.',false);
        b.disabled=true;return;
      }
      matches.push(j);state.pairs=matches;state.started=true;save();
      b.classList.add('correct');b.disabled=true;
      const choice=photos.children[j];choice.classList.add('matched');choice.setAttribute('aria-pressed','false');choice.disabled=true;choice.lastChild.textContent=name;
      $('progress').textContent='Grupo '+(state.index+1)+' de 2 · '+matches.length+' de 3 parejas';
      selected=-1;clearTools();
      for(const o of choices.children)o.disabled=o.classList.contains('correct');
      feedback('¡Bien! '+sentence);
      listen($('tools'),sentence);
      if(matches.length===3)completeSet();
    });
    if(matches.includes(j)){b.classList.add('correct');b.disabled=true}
  });
  function completeSet(){
    next(state.index===0?'Siguiente grupo':'Terminar',()=>{
      if(state.index===1){finish();return}
      state.pairs=[];state.order=[];state.index++;save();renderGame();
    });
  }
  if(matches.length===3)completeSet();
}


const colorTasks=[
  [8,'La bicicleta','azul',['roja','azul','verde']],
  [4,'La puerta','roja',['roja','amarilla','blanca']],
  [6,'Las hojas','verdes',['blancas','negras','verdes']],
  [7,'El poste de luz','negro',['amarillo','negro','azul']],
  [3,'Las letras grandes','azules',['azules','rojas','negras']]
];
function colorLine([,obj,word]){
  return obj+(obj.startsWith('Las ')?' son ':' es ')+word+'.';
}
function colors(){
  if(state.done){review(colorTasks.map(colorLine),'¡Qué colores!');return}
  const i=state.index,task=colorTasks[i],[pic,obj,word,options]=task;
  const sentence=colorLine(task);
  const plural=obj.startsWith('Las ');
  const q='¿De qué color '+(plural?'son ':'es ')+obj.toLowerCase()+'?';
  promptFor('Color '+(i+1)+' de '+colorTasks.length,q,obj+(plural?' son…':' es…'));
  showPhoto(pic,obj);
  const choices=el('div','options');$('exercise').append(choices);
  for(const answer of options){
    const b=button(choices,answer,()=>{
      if(answer!==word){
        recordError(i);b.classList.add('incorrect');b.disabled=true;
        feedback(obj+(plural?' no son ':' no es ')+answer+'.','Prueba otra vez.',false);return;
      }
      solved();reveal();
    });
  }
  function reveal(){
    for(const b of choices.children){b.classList.toggle('correct',b.textContent===word);b.disabled=true}
    clearTools();feedback(sentence);
    listen($('tools'),sentence);afterRound(colorTasks.length);
  }
  if(state.solved)reveal();
  else listen($('tools'),q);
}
const items=['Tamales','Flores','Botellas de agua'];

const orders=[
  ['Dos tamales, por favor.',[2,0,0]],
  ['Quiero tres flores.',[0,3,0]],
  ['Una botella de agua y un tamal, por favor.',[1,0,1]],
  ['Quiero cuatro flores y dos botellas de agua.',[0,4,2]],
  ['Cinco tamales y tres botellas de agua, por favor.',[5,0,3]]
];
function shopping(){
  if(state.done){review(orders.map(r=>r[0]),'¡Todos los pedidos listos!');return}
  const [es,quantities]=orders[state.index];
  promptFor('Pedido '+(state.index+1)+' de '+orders.length,'«'+es+'»','Prepara el pedido con + y −.');
  if(!state.cart?.length)state.cart=[0,0,0];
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
    feedback('¡Exacto! '+es);listen($('tools'),es);afterRound(orders.length);
  }
  if(state.solved)reveal();
  else{next('Comprobar',check);listen($('tools'),es)}
}

const builds=[
  ['la','bicicleta','es','azul'],
  ['quiero','una','flor','roja'],
  ['dos','tamales','por','favor'],
  ['la','puerta','es','roja'],
  ['gira','a','la','derecha'],
  ['gira','a','la','izquierda']
];
function lineFor(words){
  const text=words.join(' ').replace(' por favor',', por favor');
  return text.charAt(0).toUpperCase()+text.slice(1)+'.';
}
function sentences(){
  if(state.done){review(builds.map(lineFor),'¡Seis frases completas!');return}
  const i=state.index,words=builds[i],sentence=lineFor(words);
  promptFor('Frase '+(i+1)+' de '+builds.length,'Ordena las palabras.');
  if(!state.order?.length){
    state.order=mix(words.map((w,j)=>j));
    if(state.order.every((x,j)=>x===j))state.order.push(state.order.shift());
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
      const bad=state.selected.findIndex((x,j)=>x!==j);
      if(bad!==-1){
        recordError(i);
        state.selected=[];save();draw();
        feedback('Revisa el orden de las palabras.','Vuelve a formar la frase.',false);return;
      }
      solved();reveal();
    });
    check.disabled=state.selected.length!==words.length;
  }
  function reveal(){
    $('exercise').replaceChildren();$('continue').replaceChildren();clearTools();
    feedback(sentence);listen($('tools'),sentence);afterRound(builds.length);
  }
  if(state.solved)reveal();
  else draw();
}
new ResizeObserver(fit).observe($('world'));
navigate();
