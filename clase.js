'use strict';
// Para las actividades breves usamos las mismas calles, con el mapa fijo.
const findSite=pic=>walks.find(w=>w.pic===pic);
function placeName(w){
  return w.title.replace(/^(El|La) /,x=>x.toLowerCase());
}
function goPhrase(w){
  const name=placeName(w);
  return 'Ve '+(name.startsWith('el ')?'al '+name.slice(3):'a '+name)+'.';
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
  ['Estoy en la iglesia.', 'Estoy en la calle 112.', '¿Hay una iglesia en tu barrio?'],
  ['Hay pan y leche.', 'Estoy al lado de la floristería.', '¿Qué hay en la tienda de tu barrio?'],
  ['Veo muchas flores.', 'Estoy al lado de la bodega.', '¿De qué color son las flores?'],
  null,
  ['Veo arte en la calle.', 'Estoy en la calle 111.', 'Mira el video. ¿Hay arte en tu calle?']
];
function anaRounds(){
  // Empezar con un nombre del mapa y seguir con palabras de uso diario.
  return [4,1,...mix([3,5,6]),mix([0,2,8])[0]];
}
const phraseInfo=[
  ['Necesito herramientas para arreglar una silla.','En la ferretería hay herramientas.'],
  ['Quiero comer un tamal de queso.','En Tamales Lupita hay tamales.'],
  ['Quiero cortarme el pelo.','En el salón de belleza me corto el pelo.'],
  ['Quiero ver el pescado fresco.','En la pescadería hay pescado fresco.'],
  ['Quiero ver la cruz de la calle 112.','En la iglesia hay una cruz.'],
  ['Necesito pan y una botella de agua.','En la bodega hay pan y leche.'],
  ['Quiero oler las flores.','En la floristería hay flores.'],
  null,
  ['Quiero ver arte en la calle 111.','En el mural hay una mujer y una bicicleta.']
];
const mainStops=[0,1,2,3,4,5,6,8];
function challenge(){
  const search=active==='lugares';
  // Una partida abierta sin respuestas también empieza por la frase más fácil.
  if(!state.deck||(search&&!state.anaIntro&&!state.started&&!state.index&&!state.hit)){
    if(search)state.anaIntro=true;
    state.deck=search?anaRounds():mix(mainStops).slice(0,6);state.lines=[];save();
  }
  const pic=state.deck[state.index],target=findSite(pic);
  if(state.done){review(state.lines,search?'¡Muy bien!':'¡Leo llegó!');return}
  const label=(state.index+1)+' de '+state.deck.length;
  if(state.hit){
    sitePhoto(target,target.title);
    promptFor(label,search?'¡Aquí está Ana!':'¡Ya estoy aquí!',state.lines.at(-1));
    classQuestion(target);
    next(state.index+1===state.deck.length?'Terminar':'Siguiente',()=>{
      if(state.index+1===state.deck.length){finish();return}
      state.index++;state.hit=false;state.more=false;state.notice='';state.draft='';commitTurn();
    });return;
  }
  function visit(w){
    sendLeo(w,()=>{
      if(w.pic===pic){
        state.hit=true;
        state.lines.push(search?'Ana está en '+placeName(w)+'.':goPhrase(w));
      }else{
        state.notice=search?'Ana no está aquí.':'Estoy en '+placeName(w)+'. '+phraseInfo[w.pic][1];
        if(search)state.more=true;
        state.draft='';recordError(state.index);
      }
      commitTurn();
    });
  }
  if(search){
    const [first,second]=anaPlaces[pic];
    const extra=state.more||!!state.notice;
    promptFor(label,'¿Dónde está Ana?', 'Ana dice «'+first+(extra?' '+second:'')+'»');
    lines($('exercise'),'Toca un lugar en el mapa.');
    if(!extra)button($('tools'),'Otra frase',()=>{state.more=true;commitTurn()},'link');
    mapChoice(visit,false);
  }else{
    promptFor(label,'¿Adónde voy?', 'Leo dice «'+phraseInfo[pic][0]+'»');
    const form=el('form','command'),field=el('input','classInput');
    const prompt=el('label','','Escribe una frase con «Ve a…» o «Ve al…».');
    field.type='text';field.maxLength=70;field.autocomplete='off';field.spellcheck=false;
    field.value=state.draft||'';field.placeholder='Ve…';
    field.oninput=()=>{state.draft=field.value;save()};
    prompt.append(field);form.append(prompt);
    const send=el('button','primary','Enviar a Leo');send.type='submit';form.append(send);
    $('exercise').append(form);
    const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f.,!¡¿?]/g,'').trim().replace(/\s+/g,' ').replace(/^leo /,'').replace(/ por favor$/,'');
    form.onsubmit=e=>{
      e.preventDefault();if(moving)return;
      const answer=clean(field.value);
      const place=walks.find(w=>!w.south&&[goPhrase(w),...(w.pic===2?['Ve al salón.']:[])].some(s=>clean(s)===answer));
      if(place){visit(place);return}
      recordError(state.index);
      feedback('Revisa la frase.','Usa «Ve al» con «el» y «Ve a la» con «la». Con un nombre propio, usa «Ve a».',false);
      field.focus();
    };
    button($('tools'),'Ver un ejemplo',()=>{lines(modal('Un ejemplo'),'Quiero leer un libro.','Ve a la biblioteca.')},'link');
  }
  if(state.notice){
    if(search)feedback('Ana no está aquí.','Toca otro lugar.',false);
    else feedback(state.notice,'Necesito ir a otro lugar. Escribe otra frase.',false);
  }
}
const appointments=[
  [8,'Ana',15,'a las tres y cuarto'],
  [2,'Luis',30,'a las tres y media'],
  [6,'Sofía',45,'a las cuatro menos cuarto'],
  [4,'Pablo',60,'a las cuatro en punto']
];
const clockText=t=>String(3+Math.floor(t/60))+':'+String(t%60).padStart(2,'0');
function meet(){
  state.time??=5;
  if(state.done){
    review(appointments.map(([pic,name,time,words])=>name+' está en '+placeName(findSite(pic))+' '+words+'.'),'¡A tiempo!');
    return;
  }
  const [pic,name,when,words]=appointments[state.index],w=findSite(pic);
  const status='Cita '+(state.index+1)+' de '+appointments.length;
  const current=atPlace();
  if(state.time===when&&current===w){
    sitePhoto(w,w.title);
    promptFor(status,'¡Llegaste a tiempo!',name+' dice «¡Hola, Leo! Son las '+words.slice(6)+'.»');
    classQuestion(w);
    next(state.index===appointments.length-1?'Terminar':'Siguiente cita',()=>{
      if(state.index===appointments.length-1){finish();return}
      state.index++;commitTurn();
    });return;
  }
  if(state.time>=when){
    promptFor(status,'Se pasó la hora.',name+' te esperaba en '+placeName(w)+' '+words+'.');
    next('Repetir esta cita',()=>{
      const prior=appointments[state.index-1];
      state.at=prior?.[0]??null;state.time=prior?.[2]??5;commitTurn();
    });return;
  }
  promptFor(status,'Son las '+clockText(state.time)+'.',name+' dice «Nos vemos en '+placeName(w)+' '+words+'.»');
  const info=el('div','timing');
  if(current)info.append(el('strong','','Estoy en '+placeName(current)+'.'));
  info.append(el('p','','Toca un lugar del mapa o espera. Cada acción dura cinco minutos.'));
  $('exercise').append(info);
  function tick(){
    state.started=true;state.time+=5;
    if(state.time>=when&&state.at!==pic)recordError(state.index);
    commitTurn();
  }
  next('Esperar cinco minutos',tick);
  mapChoice(place=>sendLeo(place,tick),false);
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
  note.append(el('strong','','En clase'),el('p','',active==='lugares'?anaPlaces[w.pic][2]:observe[w.pic]));
  $('exercise').append(note);
}
