'use strict';
const games=[
  {id:'direcciones',title:'¿Por dónde voy?',subtitle:'Give Leo directions to the flower shop and back.',pic:8,render:directions,
   help:'Guía a Leo hasta la floristería y vuelve con Ana. La flecha amarilla indica hacia dónde mira Leo. La línea azul marca el camino. Mira la señal y elige la frase.',
   helpEN:'The yellow arrow shows which way Leo faces. The blue line shows his next move. Read the blue turn sign as if you were Leo. On your way back, use Pista for a hint.'},
  {id:'lugares',title:'Los lugares del barrio',subtitle:'Match each place to a photo.',pic:1,render:places,
   help:'Toca una foto. Después, elige el nombre del lugar.',helpEN:'Choose a photo, then its Spanish name. Match three pairs in each group.'},
  {id:'colores',title:'¿De qué color es?',subtitle:'Find colors in the photos and video.',pic:4,render:colors,
   help:'Mira el objeto y completa la frase con un color.',helpEN:'Look for the object in each picture or video. Choose the word that completes the sentence.'},
  {id:'compras',title:'En la tienda',subtitle:'Fill a shopping order in Spanish.',pic:6,render:shopping,
   help:'Lee el pedido. Usa los botones + y −. Comprueba las cantidades.',helpEN:'Read or listen to the order. Add or remove items, then press Comprobar to check.'},
  {id:'frases',title:'Ordena la frase',subtitle:'Put the Spanish words in order.',pic:5,render:sentences,
   help:'Elige las palabras en orden. Toca una palabra para quitarla.',helpEN:'Build the sentence by choosing words. Tap a chosen word to put it back. Use Pista if you get stuck.'}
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
const signs={
  forward:['Sigue recto.','Go straight.','M12 21V3M5 10L12 3L19 10'],
  left:['Gira a la izquierda.','Turn left.','M19 21V12Q19 8 15 8H3M9 2L3 8L9 14'],
  right:['Gira a la derecha.','Turn right.','M5 21V12Q5 8 9 8H21M15 2L21 8L15 14']
};
function bearingAt(step){
  const n=step===0||step===4?step:step-1;
  return angle(pt[walkNodes[n]],pt[walkNodes[n+1]]);
}
function whichTurn(k){
  const d=angle(pt[walkNodes[k]],pt[walkNodes[k+1]])-bearingAt(k);
  const a=Math.atan2(Math.sin(d),Math.cos(d));
  return Math.abs(a)<Math.PI/4?'forward':a>0?'right':'left';
}
let firstMap=true;
function directions(){
  const i=state.index;
  walkingStep=i;pos=pt[walkNodes[i]];yaw=bearingAt(i);moving=false;
  if(firstMap){firstMap=false;toggleMap()}
  $('ana').classList.toggle('current',i>=4);$('shop').classList.toggle('current',i<4);
  if(state.done||i===7){
    if(!state.done){state.done=true;save()}
    const extra=state.misses.map(k=>Object.keys(signs).indexOf(whichTurn(k)));
    review(Object.values(signs),'¡Gracias por la flor!',extra);return
  }
  if(i===4&&!state.back){
    promptFor('La floristería','¡Una flor para Ana!','Ahora vuelve con Ana.','On the way back, try giving directions without English. Use Pista for a hint.');
    const img=photo(6,'Flores en la floristería');img.className='flower';$('exercise').append(img);
    next('Volver con Ana',()=>{state.back=true;save();renderGame()});
    listen($('tools'),'Una flor para Ana, por favor.');return;
  }
  const answer=whichTurn(i),[es,en,path]=signs[answer],guided=i<4;
  promptFor((guided?'A la floristería':'De vuelta con Ana')+' · '+(i+1)+' de 7','¿Por dónde voy?');
  const instruction=el('div','turn');
  instruction.innerHTML='<svg width="49" height="49" viewBox="0 0 26 26" role="img" aria-label="'+en+'"><path d="'+path+'" transform="translate(1 1)" stroke="currentColor" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" fill="none"/></svg>';
  lines(instruction,guided?'Mira la señal.':'Dilo en voz alta.',guided?(i===0?'Help Leo get a flower for Ana. Choose the direction shown.':'Tell Leo which way to go.'):'Say it first, then choose the phrase.');
  $('instructions').append(instruction);
  const choices=el('div','options');$('exercise').append(choices);
  const keys=guided?['left','forward','right']:['forward','right','left'];
  keys.forEach(key=>{
    const [label,meaning]=signs[key];
    const b=button(choices,label,()=>{
      if(moving)return;
      if(key!==answer){
        recordError(i);b.disabled=true;b.classList.add('incorrect');
        feedback('«'+label.slice(0,-1)+'»',meaning+' Look at the blue sign and try again.',false);
        return;
      }
      for(const o of choices.children)o.disabled=true;
      b.classList.add('correct');feedback('¡Bien! '+es,en);
      clearTools();listen($('tools'),es,'Repetir');
      state.started=true;state.index++;state.done=state.index===7;save();
      const start=pos,end=pt[walkNodes[i+1]],duration=Math.max(1200,Math.min(2050,distance(start,end)*7));
      moving=true;yaw=angle(start,end);
      const first=performance.now();
      const advance=t=>{
        if(active!=='direcciones'||!moving)return;
        const ratio=reduced.matches?1:Math.max(0,Math.min(1,(t-first)/duration));
        pos=start.map((v,j)=>v+(end[j]-v)*ratio);
        drawPeople(t);
        if(ratio<1){frameId=requestAnimationFrame(advance);return}
        moving=false;
        if(i===6){finish();return}
        renderGame();
      };
      frameId=requestAnimationFrame(advance);
    });
    if(guided)english(b,meaning);
  });
  listen($('tools'),es);
  hint(es,en);
}
const placeGroups=[
  [[6,'la floristería','the flower shop','flores','flowers'],[1,'el restaurante','the restaurant','tamales','tamales'],[4,'la iglesia','the church','una cruz','a cross']],
  [[3,'la pescadería','the fish market','pescado','fish'],[2,'el salón de belleza','the beauty salon','la palabra SALON','the word SALON'],[5,'la bodega','the grocery store','comida','food']]
];
function places(){
  if(state.done){review(placeGroups.flat().map(x=>x.slice(1,3)),'¡Seis lugares!',state.misses.map(k=>Number(k[0])*3+Number(k[2])));return}
  const group=placeGroups[state.index],matches=state.pairs||[];
  promptFor('Grupo '+(state.index+1)+' de 2 · '+matches.length+' de 3 parejas','¿Qué lugar es?','Elige la foto y el nombre.','Choose a photo, then its Spanish name.');
  const photos=el('div','photos'),choices=el('div','options');
  $('scene').append(photos);$('exercise').append(choices);
  if(!state.order?.length){state.order=mix([0,1,2]);if(state.order.join('')==='012')state.order=[1,2,0];save()}
  let selected=-1;
  function choose(j){
    selected=j;clearTools();feedback('');
    Array.from(photos.children).forEach((p,k)=>p.setAttribute('aria-pressed',String(k===j)));
    for(const b of choices.children)b.disabled=b.classList.contains('correct');
    const item=group[j];
    hint('Busca '+item[3]+'.','Look for '+item[4]+'.');
    listen($('tools'),item[1]);
  }
  group.forEach(([pic,name,en,feature],j)=>{
    const b=button(photos,'',()=>choose(j));
    b.append(photo(pic,'Foto '+(j+1)+', '+feature),el('span','',matches.includes(j)?name:String(j+1)));
    b.disabled=matches.includes(j);b.classList.toggle('matched',b.disabled);
  });
  state.order.forEach(j=>{
    const [,name,en]=group[j];
    const b=button(choices,name,()=>{
      if(selected===-1){feedback('Elige una foto.','Choose a photo first.',false);return}
      if(selected!==j){
        recordError(state.index+'-'+selected);
        feedback(name+' = '+en,'Look for '+group[selected][4]+'.',false);
        b.disabled=true;return;
      }
      matches.push(j);state.pairs=matches;state.started=true;save();
      b.classList.add('correct');b.disabled=true;
      const choice=photos.children[j];choice.classList.add('matched');choice.setAttribute('aria-pressed','false');choice.disabled=true;choice.lastChild.textContent=name;
      $('progress').textContent='Grupo '+(state.index+1)+' de 2 · '+matches.length+' de 3 parejas';
      selected=-1;clearTools();
      for(const o of choices.children)o.disabled=o.classList.contains('correct');
      feedback('¡Bien! '+name[0].toUpperCase()+name.slice(1)+'.',en);
      listen($('tools'),name);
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

// Visual comprehension: the questions refer only to details visible in the original photographs.
const colorTasks=[
  [8,'La bicicleta','The bicycle','azul','blue',['roja','azul','verde'],'Mira las ruedas.','Look at the wheels.'],
  [4,'La puerta','The door','roja','red',['roja','amarilla','blanca'],'Mira la entrada de la iglesia.','Look at the church entrance.'],
  [6,'Las hojas','The leaves','verdes','green',['blancas','negras','verdes'],'Mira las hojas debajo de las flores.','Look at the leaves below the flowers.'],
  [7,'El poste de luz','The lamppost','negro','black',['amarillo','negro','azul'],'Mira a la izquierda de la iglesia.','Look on the left side of the church.'],
  [3,'Las letras','The letters in FISH','azules','blue',['azules','rojas','negras'],'Busca la palabra FISH.','Find the word FISH above the window.']
];
const colorEN={negro:'black',roja:'red',azul:'blue',verde:'green',amarilla:'yellow',blanca:'white',verdes:'green',negras:'black',blancas:'white',amarillo:'yellow',rojo:'red',azules:'blue',rojas:'red'};
function colorLine(item){
  const [,obj,objEN,word,wordEN]=item;
  const plural=obj.startsWith('Las ');
  return [obj+(plural?' son ':' es ')+word+'.',objEN+(plural?' are ':' is ')+wordEN+'.'];
}
function colors(){
  if(state.done){review(colorTasks.map(colorLine),'¡Qué colores!');return}
  const i=state.index,task=colorTasks[i],[pic,obj,objEN,word,,options,clue,clueEN]=task;
  const [sentence,translation]=colorLine(task);
  const plural=obj.startsWith('Las ');
  const q='¿De qué color '+(plural?'son ':'es ')+obj.toLowerCase()+'?';
  promptFor('Color '+(i+1)+' de '+colorTasks.length,q,obj+(plural?' son…':' es…'),objEN+(plural?' are…':' is…'));
  showPhoto(pic,obj);
  const choices=el('div','options');$('exercise').append(choices);
  for(const answer of options){
    const b=button(choices,answer,()=>{
      if(answer!==word){
        recordError(i);b.classList.add('incorrect');b.disabled=true;
        feedback(clue,'“'+answer+'” means “'+colorEN[answer]+'”. '+clueEN,false);return;
      }
      solved();reveal();
    });
  }
  function reveal(){
    for(const b of choices.children){b.classList.toggle('correct',b.textContent===word);b.disabled=true}
    clearTools();feedback(sentence,translation);
    listen($('tools'),sentence);afterRound(colorTasks.length);
  }
  if(state.solved)reveal();
  else{listen($('tools'),q);hint(clue,clueEN)}
}
const items=['Tamales','Flores','Botellas de agua'];
const orders=[
  [1,'Dos tamales, por favor.','Two tamales, please.',[2,0,0]],
  [6,'Quiero tres flores.','I want three flowers.',[0,3,0]],
  [5,'Una botella de agua y un tamal, por favor.','One bottle of water and one tamal, please.',[1,0,1]],
  [6,'Quiero cuatro flores y dos botellas de agua.','I want four flowers and two bottles of water.',[0,4,2]],
  [1,'Cinco tamales y tres botellas de agua, por favor.','Five tamales and three bottles of water, please.',[5,0,3]]
];
function shopping(){
  if(state.done){review(orders.map(r=>r.slice(1,3)),'¡Todos los pedidos listos!');return}
  const [pic,es,en,quantities]=orders[state.index];
  showPhoto(pic,['','Tamales Lupita','','','','La bodega','La floristería'][pic]);
  promptFor('Pedido '+(state.index+1)+' de '+orders.length,'«'+es+'»','Prepara el pedido.','Use + and − to fill the order.');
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
      const enNoun=['tamales','flowers','bottles of water'][i];
      feedback('Revisa la cantidad de '+noun+'.', (fewer?'You have too many ':'You need more ')+enNoun+'. Try again.',false);
      return;
    }
    solved();reveal();
  }
  function reveal(){
    rows.forEach(fn=>fn());clearTools();$('continue').replaceChildren();
    feedback('¡Exacto! '+es,en);listen($('tools'),es);afterRound(orders.length);
  }
  if(state.solved)reveal();
  else{next('Comprobar',check);listen($('tools'),es);hint('1 = uno · 2 = dos · 3 = tres · 4 = cuatro · 5 = cinco',en)}
}
const builds=[
  [8,['La','bicicleta','es','azul'],'The bicycle is blue.'],
  [6,['Quiero','una','flor','roja'],'I want a red flower.'],
  [1,['Dos','tamales','por','favor'],'Two tamales, please.'],
  [4,['La','puerta','es','roja'],'The door is red.'],
  [5,['Gira','a','la','derecha'],'Turn right.'],
  [6,['Gira','a','la','izquierda'],'Turn left.']
];
function lineFor(row){return row[1].join(' ').replace(' por favor',', por favor')+'.'}
function sentences(){
  if(state.done){review(builds.map(r=>[lineFor(r),r[2]]),'¡Seis frases completas!');return}
  const i=state.index,row=builds[i],[pic,words,translation]=row,sentence=lineFor(row);
  promptFor('Frase '+(i+1)+' de '+builds.length,'Ordena las palabras.','',translation);
  showPhoto(pic,['','','','','La iglesia','La bodega','La floristería','','El mural'][pic]||'Tamales Lupita');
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
        const correct=state.selected.slice(0,bad);
        state.selected=correct;save();draw();
        feedback((bad?'Sigue con':'Empieza con')+' «'+words[bad]+'».',bad?'Keep the words that are in place and try the rest.':'Start with “'+words[0]+'”.',false);return;
      }
      solved();reveal();
    });
    check.disabled=state.selected.length!==words.length;
  }
  function reveal(){
    $('exercise').replaceChildren();$('continue').replaceChildren();clearTools();
    feedback(sentence,translation);listen($('tools'),sentence);afterRound(builds.length);
  }
  if(state.solved)reveal();
  else{
    draw();listen($('tools'),sentence);
    hint('Empieza con «'+words.slice(0,2).join(' ')+'…».','Tap a word in your sentence to put it back.');
  }
}
new ResizeObserver(fit).observe($('world'));
navigate();
