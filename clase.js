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
function sendLeo(w,arrive,status='Leo camina…'){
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
  $('progress').textContent=status;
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
// Preguntas para las cuatro citas.
const timeQuestions={
  8:'Mira el video. ¿Hay arte en tu calle?',
  2:'¿Tienes el pelo largo o corto?',
  6:'¿De qué color son las flores?',
  4:'¿Hay una iglesia en tu barrio?'
};
const appointments=[
  [8,'Ana','3:00','las tres'],
  [2,'Luis','3:15','las tres y cuarto'],
  [6,'Sofía','3:30','las tres y media'],
  [4,'Pablo','4:00','las cuatro']
];
const examples={
  lugares:{title:'El verbo ir',link:'El verbo ir',
    rows:[['Yo','voy'],['Nosotros','vamos'],['Ellos','van']],
    example:'Yo voy al salón de belleza. Nosotros vamos a la bodega. Ellos van a Tamales Lupita.'},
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
// Cada equipo visita dos de los seis negocios. El alumno decide el orden.
const irShops=[5,1,2,0,3,6];
const irTeams=[
  {name:'Yo',verb:'voy',people:['Leo'],label:'Leo'},
  {name:'Nosotros',verb:'vamos',people:['Leo','Ana'],label:'Ana y yo'},
  {name:'Ellos',verb:'van',people:['Luis','Ana'],label:'Ana y Luis'}
];
const irIdeas={
  0:'¿De qué color es la tienda?',
  1:'¿Qué palabras en español ves?',
  2:'¿Tienes el pelo largo o corto?',
  3:'¿Qué ves en la foto?',
  5:'En Nueva York, una bodega es una tienda de barrio. ¿Hay una en tu calle?',
  6:'¿De qué color son las flores?'
};
function irTo(w){
  return ('a '+placeName(w)).replace(/^a el /,'al ');
}
function irActivity(){
  state.visits??=[];
  const visits=state.visits;
  const total=irShops.length;
  if(state.done){review(visits.map(v=>v.line),'Nuestro recorrido');return}
  state.examplesRead=true;
  learnFirst();
  const step=visits.length+' de '+total+' lugares';
  const team=irTeams[state.team],destination=findSite(state.destination);
  const visited=pic=>visits.some(v=>v.pic===pic);
  const left=irShops.filter(pic=>!visited(pic));
  function redraw(){
    commitTurn();
    $('question').focus({preventScroll:true});
  }
  if(state.arrived){
    sitePhoto(destination,destination.title);
    promptFor(step,visits.at(-1).line,'Lee la frase en voz alta.');
    const ask=el('div','look');
    ask.append(el('strong','','En parejas'),el('p','',irIdeas[destination.pic]));
    $('exercise').append(ask);
    next(left.length?'Otro lugar':'Terminar',()=>{
      if(!left.length){finish();return}
      delete state.destination;delete state.team;delete state.forms;
      state.arrived=false;redraw();
    });
    return;
  }
  function visit(w){
    if(!irShops.includes(w.pic)||visited(w.pic)){
      const lead=visited(w.pic)?'Ya visitamos este lugar.':'Elige una tienda o el salón.';
      feedback(lead,'Puedes ir '+irTo(findSite(left[0]))+'.',false);return;
    }
    state.destination=w.pic;state.started=true;redraw();
  }
  mapChoice(visit,false);
  if(!team){
    const q=destination?'¿Quién va '+irTo(destination)+'?':'¿Quién va?';
    promptFor(step,q,'Tú eres Leo. Elige una opción.');
    const list=el('div','options irTeams');
    $('exercise').append(list);
    irTeams.forEach((group,i)=>{
      const count=visits.filter(v=>v.team===i).length;
      const choice=button(list,'',()=>{
        state.team=i;state.started=true;state.forms=mix(irTeams.map(t=>t.verb));redraw();
      });
      const names=el('span','irNames');
      names.append(el('strong','',group.name),el('span','',group.label));
      choice.append(teamPortrait(group.people),names,el('span','irCount',count===2?'Listo':count+' de 2'));
      choice.disabled=count===2;
    });
    $('exercise').append(el('p','note irHint','Usa cada opción dos veces.'));
    if(destination)button($('tools'),'Cambiar de lugar',()=>{delete state.destination;redraw()},'link');
    return;
  }
  button($('tools'),'Cambiar de grupo',()=>{delete state.team;redraw()},'link');
  if(!destination){
    const questions=['¿Adónde voy?','¿Adónde vamos?','¿Adónde van?'];
    promptFor(step,questions[state.team],'Toca un lugar en el mapa o en la lista.');
    const list=el('div','irPlaces');
    $('exercise').append(list);
    for(const pic of irShops){
      const w=findSite(pic);
      const dest=button(list,'',()=>visit(w));
      dest.append(photo(pic,''),el('span','',w.title));
      if(visited(pic)){dest.disabled=true;dest.append(el('small','','Visitado'))}
    }
    return;
  }
  const to=irTo(destination);
  promptFor(step,team.name+' ___ '+to+'.','Elige la forma de «ir».');
  const options=el('div','options irVerbs');
  $('exercise').append(options);
  for(const verb of state.forms){
    const option=button(options,verb,()=>{
      if(moving)return;
      if(verb!==team.verb){
        recordError(visits.length);option.disabled=true;option.classList.add('incorrect');
        const other=irTeams.find(t=>t.verb===verb);
        feedback(other.name+' '+verb+'.','Prueba otra vez.',false);
        return;
      }
      const line=team.name+' '+verb+' '+to+'.';
      feedback('');option.classList.add('correct');
      $('question').textContent=line;
      sendLeo(destination,()=>{
        visits.push({team:state.team,pic:destination.pic,line});
        state.arrived=true;redraw();
      },team.name+' '+verb+'…');
    });
  }
  button($('tools'),'Cambiar de lugar',()=>{delete state.destination;redraw()},'link');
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
  note.append(el('strong','','En clase'),el('p','',active==='horas'?timeQuestions[w.pic]:observe[w.pic]));
  $('exercise').append(note);
}
// Los sabores y tamaños son ejemplos para la clase.
const fillings={
  pollo:['picante','pollo',3],
  queso:['suave','queso',1],
  frijoles:['salado','frijoles',1],
  piña:['dulce','pina',2]
};
const tamalRounds=[
  {pair:['pollo','queso'],task:'sabor',question:'¿Qué sabor te gusta más?'},
  {pair:['pollo','queso'],task:'grande',question:'¿Cuál es más grande?'},
  {pair:['frijoles','piña'],task:'pequeño',question:'¿Cuál es más pequeño?'},
  {pair:['frijoles','piña'],task:'sabor',question:'¿Qué sabor te gusta más?'},
  {pair:['pollo','frijoles'],task:'libre',question:'Compara los dos tamales.'}
];
function tamalParts(round,choice){
  const a=round.pair[choice],b=round.pair[1-choice];
  const size=fillings[a][2]>fillings[b][2]?'grande':'pequeño';
  const parts=round.task==='sabor'
    ?['Me gusta más','el sabor '+fillings[a][0],'que el '+fillings[b][0]]
    :['El tamal de '+a,'es más '+size,'que el de '+b];
  return {parts,size};
}
function showPair(round,choose){
  const group=el('div','tamalesPair');
  group.setAttribute('role','group');
  group.setAttribute('aria-label',round.question);
  for(const [i,type] of round.pair.entries()){
    const [flavor,sprite]=fillings[type];
    const card=button(group,'',()=>choose(i,card),'tamalCard');
    card.setAttribute('aria-label','Tamal de '+type+', '+flavor);
    card.setAttribute('aria-pressed',String(state.pick===i));
    const plate=el('span','tamalPlate');
    plate.setAttribute('aria-hidden','true');
    plate.append(el('span','drawing '+sprite));
    card.append(plate,el('strong','','De '+type),el('span','taste',flavor));
    if(state.pick!=null&&round.task!=='sabor'&&round.task!=='libre')card.disabled=true;
  }
  $('exercise').append(group);
}
function buildComparison(round){
  const {parts,size}=tamalParts(round,state.pick);
  const sentence=el('div','tamalSentence');
  sentence.setAttribute('role','status');
  const bank=el('div','tamalBank');
  $('exercise').append(sentence,bank);
  const buttons=[];
  function update(){
    sentence.textContent=state.pieces?parts.slice(0,state.pieces).join(' ')+' …':'Tu frase';
    sentence.classList.toggle('empty',!state.pieces);
    for(const {id,b} of buttons)b.disabled=id<state.pieces;
  }
  function add(id){
    if(id<state.pieces||state.lines[state.index])return;
    if(id!==state.pieces){
      recordError(state.index);
      const tip=id===3&&state.pieces===1?'Mira el tamaño de los dos tamales.':
        state.pieces===0?'Empieza con «'+parts[0]+'».':'Ahora toca «'+parts[state.pieces]+'».';
      feedback('Prueba otra vez.',tip,false);
      return;
    }
    feedback('');
    state.pieces++;
    if(state.pieces===parts.length){
      state.lines[state.index]=parts.join(' ')+'.';
      commitTurn();
      $('question').focus({preventScroll:true});
      return;
    }
    update();save();
    buttons.find(x=>!x.b.disabled).b.focus({preventScroll:true});
  }
  for(const id of state.order){
    const label=id===3?(size==='grande'?'es más pequeño':'es más grande'):parts[id];
    const b=button(bank,label,()=>add(id));
    buttons.push({id,b});
    b.draggable=true;
    b.ondragstart=e=>{
      e.dataTransfer.setData('text/plain',label);
      e.dataTransfer.effectAllowed='move';
      sentence.classList.add('drop');
    };
    b.ondragend=()=>sentence.classList.remove('drop');
  }
  sentence.ondragover=e=>{e.preventDefault();e.dataTransfer.dropEffect='move'};
  sentence.ondrop=e=>{
    e.preventDefault();sentence.classList.remove('drop');
    const item=buttons.find(x=>!x.b.disabled&&x.b.textContent===e.dataTransfer.getData('text/plain'));
    if(item)add(item.id);
  };
  update();
}
function tamales(){
  const shop=findSite(1);
  button($('tools'),'Foto de Tamales Lupita',()=>openTour(shop),'link');
  if(state.done){review(state.lines,'Tus frases');return}
  state.lines??=[];
  state.examplesRead=true;
  learnFirst();
  const t=tamalRounds[state.index],atShop=atPlace()===shop;
  const last=state.index===tamalRounds.length-1;
  const step=(state.index+1)+' de '+tamalRounds.length;
  const line=state.lines[state.index];
  function choose(i,card){
    if(moving||state.pick===i)return;
    const {size}=tamalParts(t,i);
    if(t.task!=='sabor'&&t.task!=='libre'&&size!==t.task){
      recordError(state.index);
      feedback('Ese es más '+size+'.','Toca el más '+t.task+'.',false);
      return;
    }
    card.setAttribute('aria-pressed','true');
    feedback('');
    function startPhrase(){
      state.pick=i;state.pieces=0;state.notice=false;
      state.lines.length=state.index;
      state.order=mix(last?[0,1,2,3]:[0,1,2]);
      if(state.order[0]===0&&state.order[1]===1)state.order.reverse();
      commitTurn();
      $('question').focus({preventScroll:true});
    }
    if(atShop)startPhrase();
    else sendLeo(shop,startPhrase);
  }
  showPair(t,choose);
  if(!atShop){
    mapChoice(w=>sendLeo(w,()=>{state.notice=w!==shop;commitTurn()}),false);
    if(state.notice)feedback('Leo está en '+placeName(atPlace())+'.','Toca Tamales Lupita o elige un tamal.',false);
  }
  if(line){
    promptFor(step,'¡Muy bien!',t.task==='sabor'?'Lee la frase y pregunta «¿Y a ti?».':'Lee la frase en voz alta.');
    $('exercise').append(el('p','tamalSentence ready',line));
    next(last?'Terminar':'Siguiente',()=>{
      if(last){finish();return}
      state.index++;delete state.pick;delete state.order;delete state.pieces;
      commitTurn();
      $('question').focus({preventScroll:true});
    });
  }else if(state.pick!=null){
    promptFor(step,'Forma la frase.','Toca las palabras en orden.');
    buildComparison(t);
  }else{
    const tip=!atShop?'Toca un tamal para llevar a Leo a Tamales Lupita.':
      last?'Toca un tamal para empezar.':'Toca un tamal.';
    promptFor(step,t.question,tip);
  }
}
