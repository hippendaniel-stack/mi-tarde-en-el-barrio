'use strict';
// Para las actividades breves usamos las mismas calles, con el mapa fijo.
const findSite=pic=>walks.find(w=>w.pic===pic);
function placeName(w){
  return w.title.replace(/^(El|La) /,x=>x.toLowerCase());
}
function streetPath(from,to){
  if(from===to)return [from];
  const edges=[];
  for(const [a,b] of blocks){
    const points=[a,b,...Object.keys(alongBlock).map(Number).filter(i=>pt[i]&&alongBlock[i].includes(a)&&alongBlock[i].includes(b))];
    points.sort((u,v)=>distance(pt[a],pt[u])-distance(pt[a],pt[v]));
    for(let i=1;i<points.length;i++)edges.push([points[i-1],points[i]]);
  }
  const queue=[{path:[from],length:0}],seen=new Set();
  while(queue.length){
    queue.sort((a,b)=>a.length-b.length);
    const {path,length}=queue.shift(),here=path.at(-1);
    if(here===to)return path;
    if(seen.has(here))continue;
    seen.add(here);
    for(const edge of edges){
      if(!edge.includes(here))continue;
      const next=edge[0]===here?edge[1]:edge[0];
      if(!seen.has(next))queue.push({path:[...path,next],length:length+distance(pt[here],pt[next])});
    }
  }
  throw Error('No hay camino');
}
function atPlace(){
  const w=findSite(state.at);
  return w&&!!w.south===south?w:null;
}
function placeLeo(){
  pos=pt[atPlace()?.goal??1];
}
function sendLeo(w,arrive){
  if(moving||!!w.south!==south)return;
  const path=streetPath(atPlace()?.goal??1,w.goal);
  const finishWalk=()=>{
    moving=false;tripBearing=0;state.at=w.pic;state.started=true;
    arrive(w);
  };
  if(noMotion()||path.length<2){finishWalk();return}
  const lengths=[0];
  for(let i=1;i<path.length;i++)lengths.push(lengths[i-1]+distance(pt[path[i-1]],pt[path[i]]));
  const total=lengths.at(-1),duration=clamp(total*2.3,460,1750);
  moving=true;
  $('lesson').inert=true;
  $('area').disabled=true;
  $('mapNames').replaceChildren();
  $('lesson').scrollTop=0;
  $('progress').textContent='Leo camina…';
  const start=performance.now();
  function step(now){
    if(!moving)return;
    const t=clamp((now-start)/duration,0,1);
    if(t>=1||noMotion()){finishWalk();return}
    const dist=total*t*t*(3-2*t);
    let i=1;
    while(i<path.length-1&&dist>lengths[i])i++;
    const a=pt[path[i-1]],b=pt[path[i]];
    const ratio=(dist-lengths[i-1])/(lengths[i]-lengths[i-1]);
    pos=a.map((v,j)=>v+(b[j]-v)*ratio);
    tripBearing=angle(a,b)-yaw;
    drawPeople(now);
    frameId=requestAnimationFrame(step);
  }
  frameId=requestAnimationFrame(step);
}
function commitTurn(){save();renderGame()}
// Ana usa una frase corta. La segunda frase da más información sin marcar el mapa.
const anaPlaces=[
  ['Estoy a la derecha de la iglesia.', 'Estoy en la calle 112.', '¿De qué color es la tienda?'],
  ['Como tamales.', 'Estoy en la calle 112.', '¿Te gustan los tamales?'],
  ['Aquí me corto el pelo.', 'Estoy al lado de Tamales Lupita.', '¿Tienes el pelo largo o corto?'],
  ['Aquí hay pescado.', 'Estoy en la Tercera Avenida.', '¿Te gusta el pescado?'],
  ['Estoy en la iglesia.', 'Veo una puerta roja.', '¿Hay una iglesia en tu barrio?'],
  ['Hay pan y leche.', 'Estoy al lado de la floristería.', '¿Qué hay en la tienda de tu barrio?'],
  ['Veo flores.', 'Estoy al lado de la bodega.', '¿De qué color son las flores?'],
  null,
  ['Veo arte en la calle.', 'Estoy en la calle 111.', 'Mira el video. ¿Hay arte en tu calle?']
];
function anaRounds(){
  // Empezar con un nombre del mapa y seguir con palabras de uso diario.
  return [4,1,...mix([3,5,6,8])];
}
const appointments=[
  [8,'Ana','3:00','las tres'],
  [2,'Luis','3:15','las tres y cuarto'],
  [6,'Sofía','3:30','las tres y media'],
  [4,'Pablo','4:00','las cuatro']
];
const examples={
  lugares:{title:'Los lugares',link:'Palabras',text:'Lee las palabras. Después, busca a Ana en el mapa.',
    rows:[['La iglesia','una puerta roja'],['La bodega','pan y leche'],['La floristería','flores'],['La pescadería','pescado'],['Tamales Lupita','tamales'],['El mural','arte en la calle'],['El salón de belleza','el pelo'],['La ferretería','a la derecha de la iglesia']],
    example:'Ana dice «Veo flores». Toca la floristería.'},
  horas:{title:'La hora',link:'Las horas',text:'Mira la hora. Lee las palabras.',
    rows:appointments.map(a=>[a[2],a[3]]),
    example:'Ana dice «A las tres y media». Elige 3:30.'},
  tamales:{title:'En Tamales Lupita',link:'Ejemplos',
    models:[
      'Me gusta más el sabor picante que el suave.',
      'El tamal de pollo es más grande que el de queso.',
      'El tamal de queso es más pequeño que el de pollo.'
    ]}
};
function guideContent(parent,g){
  if(g.models){
    const list=el('div','tamalModels');
    for(const model of g.models)list.append(el('p','',model));
    parent.append(list);
    return;
  }
  const list=el('dl','guide');
  for(const [a,b] of g.rows)list.append(el('dt','',a),el('dd','',b));
  parent.append(list,el('p','sample',g.example));
}
function learnFirst(){
  if(state.done)return false;
  const g=examples[active];
  if(!state.examplesRead){
    promptFor('Antes de jugar',g.title,g.text);
    guideContent($('exercise'),g);
    next('Empezar',()=>{state.examplesRead=true;commitTurn()});
    return true;
  }
  const link=$('destinations');
  link.hidden=false;link.href='#'+active;link.textContent=g.link;
  link.onclick=e=>{
    e.preventDefault();
    const box=modal(g.title);
    guideContent(box,g);
    button(box,'Volver',()=>$('dialog').close(),'primary');
  };
  return false;
}
function challenge(){
  if(learnFirst())return;
  // Una partida abierta sin respuestas también empieza por la frase más fácil.
  if(!state.deck||(!state.anaIntro&&!state.started&&!state.index&&!state.hit)){
    state.anaIntro=true;
    state.deck=anaRounds();state.lines=[];save();
  }
  const pic=state.deck[state.index],target=findSite(pic);
  if(state.done){review(state.lines,'¡Muy bien!');return}
  const label=(state.index+1)+' de '+state.deck.length;
  if(state.hit){
    sitePhoto(target,target.title);
    promptFor(label,'¡Aquí está Ana!',state.lines.at(-1));
    classQuestion(target);
    next(state.index+1===state.deck.length?'Terminar':'Siguiente',()=>{
      if(state.index+1===state.deck.length){finish();return}
      state.index++;state.hit=false;state.more=false;state.notice='';commitTurn();
    });return;
  }
  function visit(w){
    sendLeo(w,()=>{
      if(w.pic===pic){
        state.hit=true;
        state.lines.push('Ana está en '+placeName(w)+'.');
      }else{
        state.notice=true;
        state.more=true;
        recordError(state.index);
      }
      commitTurn();
    });
  }
  const [first,second]=anaPlaces[pic];
  const extra=state.more||!!state.notice;
  promptFor(label,'¿Dónde está Ana?', 'Ana dice «'+first+(extra?' '+second:'')+'»');
  lines($('exercise'),'Toca un lugar en el mapa.');
  if(!extra)button($('tools'),'Otra frase',()=>{state.more=true;commitTurn()},'link');
  mapChoice(visit,false);
  if(state.notice)feedback('Ana no está aquí.','Toca otro lugar.',false);
}
function meet(){
  if(learnFirst())return;
  if(state.done){
    review(appointments.map(([pic,name,time,words])=>time+' · '+name+' está en '+placeName(findSite(pic))+' a '+words+'.'),'¡Muy bien!');
    return;
  }
  const [pic,name,when,words]=appointments[state.index],w=findSite(pic);
  const status=(state.index+1)+' de '+appointments.length;
  const message=name+' dice «Nos vemos en '+placeName(w)+' a '+words+'.»';
  if(state.onTime){
    sitePhoto(w,w.title);
    promptFor(status,'¡A tiempo!',when+' · Son '+words+'.');
    classQuestion(w);
    next(state.index===appointments.length-1?'Terminar':'Siguiente',()=>{
      if(state.index===appointments.length-1){finish();return}
      state.index++;state.onTime=false;state.notice='';commitTurn();
    });return;
  }
  if(atPlace()!==w){
    promptFor(status,'¿Dónde está '+name+'?',message);
    lines($('exercise'),'Toca el lugar en el mapa.');
    if(state.notice)feedback(name+' no está aquí.','Toca otro lugar.',false);
    mapChoice(place=>sendLeo(place,()=>{
      state.notice=place!==w;
      if(state.notice)recordError(state.index);
      commitTurn();
    }),false);
    return;
  }
  promptFor(status,'¿A qué hora?',message);
  const opts=el('div','options timeOptions');
  $('exercise').append(opts);
  for(const [, ,time,spoken] of appointments){
    button(opts,time,()=>{
      if(time===when){state.onTime=true;commitTurn();return}
      recordError(state.index);
      feedback(time+' · Son '+spoken+'.',name+' dice «A '+words+'».',false);
    });
  }
}
// Preguntas abiertas sobre detalles de las imágenes de la visita.
const observe=[
  'Mira el letrero. ¿Cómo se llama este lugar en español? ¿Y en tu barrio?',
  '¿Qué palabras en español ves en el letrero? ¿Hay un lugar de tamales en tu barrio?',
  'Mira los peinados del letrero. ¿Cómo es el pelo de las personas?',
  'Hay fotos de peces en la puerta. ¿Qué tienda de tu barrio usa fotos en vez de palabras?',
  'Mira la cruz y la puerta. ¿Hay una iglesia parecida en tu barrio?',
  'En Nueva York, una bodega es también una tienda de barrio. ¿Cómo se llama una tienda así donde vives?',
  'Mira los ramos. ¿Para qué fiesta llevas flores en tu familia?',
  'Mira las puertas de Santa Cecilia. ¿En qué se parecen a la puerta de la iglesia de la calle 112?',
  'Mira el video. ¿Qué ves en la pared? ¿Hay arte en las calles de tu barrio?'
];
function classQuestion(w){
  const note=el('div','look');
  note.append(el('strong','','En clase'),el('p','',examples[active]?anaPlaces[w.pic][2]:observe[w.pic]));
  $('exercise').append(note);
}
// Ilustraciones de clase. Ambos dibujos usan la misma escala.
const fillings={
  pollo:['picante','pollo'],
  queso:['suave','queso'],
  frijoles:['salado','frijoles'],
  piña:['dulce','pina']
};
function showPair(pair){
  const scene=$('scene');
  const group=el('div','tamalesPair');
  for(const type of pair){
    const [flavor,sprite]=fillings[type];
    const card=el('figure'),drawing=el('div','drawing '+sprite);
    drawing.setAttribute('aria-hidden','true');
    const caption=el('figcaption');
    caption.append(el('strong','','De '+type),el('span','',flavor));
    card.append(drawing,caption);group.append(card);
  }
  scene.append(group);
}

// Las dos frases de gusto son válidas. El tamaño se compara con el dibujo.
function tasteRound(a,b){
  const prefer=(x,y)=>'Me gusta más el sabor '+fillings[x][0]+' que el '+fillings[y][0]+'.';
  return {pair:[a,b],question:'¿Qué sabor te gusta más?',options:[prefer(a,b),prefer(b,a)]};
}
function compareSize(a,adjective,b){
  return 'El tamal de '+a+' es más '+adjective+' que el de '+b+'.';
}
const tamalRounds=[
  tasteRound('pollo','queso'),
  {pair:['pollo','queso'],question:'¿Cuál es más grande?',
   options:[compareSize('queso','grande','pollo'),compareSize('pollo','grande','queso')],answer:1},
  {pair:['frijoles','piña'],question:'¿Cuál es más pequeño?',
   options:[compareSize('frijoles','pequeño','piña'),compareSize('piña','pequeño','frijoles')],answer:0},
  tasteRound('frijoles','piña'),
  {pair:['pollo','frijoles'],question:'¿Cómo es el tamal de frijoles?',
   options:[compareSize('frijoles','grande','pollo'),compareSize('frijoles','pequeño','pollo')],answer:1}
];
function tamales(){
  const shop=findSite(1),g=examples.tamales;
  button($('tools'),'Foto de Tamales Lupita',()=>openTour(shop),'link');
  if(state.done){
    review(state.lines,'Tus frases');
    return;
  }
  const t=tamalRounds[state.index];
  showPair(t.pair);
  if(atPlace()!==shop){
    promptFor('Antes de jugar',g.title,'Toca Tamales Lupita en el mapa.');
    guideContent($('exercise'),g);
    if(state.notice)feedback('Leo está en '+placeName(atPlace())+'.','Toca Tamales Lupita.',false);
    mapChoice(w=>sendLeo(w,()=>{
      state.notice=w!==shop;state.examplesRead=w===shop;commitTurn();
    }),false);
    return;
  }
  if(learnFirst())return;
  const last=state.index===tamalRounds.length-1;
  const opinion=t.answer===undefined;
  const step=(state.index+1)+' de '+tamalRounds.length;
  const line=state.lines?.[state.index];
  if(line){
    promptFor(step,line,opinion?'Lee la frase y pregunta a tu pareja «¿Y a ti?».':'Lee la frase en voz alta.');
    next(last?'Terminar':'Siguiente',()=>{
      if(last){finish();return}
      state.index++;commitTurn();
    });
    if(opinion)button($('tools'),'Cambiar mi respuesta',()=>{
      state.lines.pop();commitTurn();
    },'link');
    return;
  }
  promptFor(step,t.question,opinion?'Elige tu respuesta.':'Mira los dibujos. Elige una frase.');
  const options=el('div','options tamalOptions');
  $('exercise').append(options);
  for(const [i,choice] of t.options.entries()){
    const b=button(options,choice,()=>{
      if(opinion||i===t.answer){
        if(!state.lines)state.lines=[];
        state.lines[state.index]=choice;commitTurn();return;
      }
      recordError(state.index);b.disabled=true;b.classList.add('incorrect');
      feedback('Mira otra vez.',t.options[t.answer],false);
    });
  }
}
