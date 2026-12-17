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
const examples={
  lugares:{title:'El verbo ir',link:'El verbo ir',
    rows:[['Yo','voy'],['Nosotros','vamos'],['Ellos','van']],
    example:'Yo voy al salón de belleza. Nosotros vamos a la bodega. Ellos van a Tamales Lupita.'},
  verbos:{title:'Los verbos del barrio'},
  tamales:{title:'Compara los tamales',link:'Ejemplos',
    models:[
      'Más … que. El de pollo es más grande que el de queso.',
      'Menos … que. El de queso es menos picante que el de pollo.',
      'Tan … como. El de queso es tan grande como el de frijoles.',
      'Me gusta más el sabor dulce que el salado.',
      'Me gusta menos el sabor salado que el dulce.',
      'Me gusta tanto el sabor dulce como el salado.'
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
  note.append(el('strong','','En clase'),el('p','',observe[w.pic]));
  $('exercise').append(note);
}
// Los sabores y tamaños son ejemplos para la clase.
const fillings={
  pollo:['picante','pollo',3],
  queso:['suave','queso',1],
  frijoles:['salado','frijoles',1],
  piña:['dulce','pina',2]
};
// Cada comparación tiene dos huecos. El primer tamal es el sujeto de la frase.
const tamalRounds=[
  {pair:['pollo','queso'],word:'grande'},
  {pair:['queso','pollo'],word:'picante'},
  {pair:['queso','frijoles'],word:'grande'},
  {pair:['frijoles','piña'],word:'pequeño'},
  {pair:['pollo','queso']},
  {pair:['piña','frijoles']}
];
function comparison(round,pick){
  const taste=!round.word;
  const [a,b]=round.pair;
  const [x,y]=!taste&&pick===1?[b,a]:[a,b];
  let relation;
  if(taste)relation=pick===2?0:pick===0?1:-1;
  else if(round.word==='picante')relation=x==='pollo'?1:-1;
  else relation=(fillings[x][2]-fillings[y][2])*(round.word==='grande'?1:-1);
  const equal=taste?'tanto':'tan';
  const forms=[relation===0?equal:relation>0?'más':'menos',relation===0?'como':'que'];
  const chunks=taste?['Me gusta','el sabor '+fillings[a][0],'el '+fillings[b][0]+'.']:
    ['El de '+x+' es',round.word,'el de '+y+'.'];
  return {chunks,forms,choices:[['más','menos',equal],['que','como']],
    full:[chunks[0],forms[0],chunks[1],forms[1],chunks[2]].join(' ')};
}
function showPair(round,choose){
  const group=el('div','tamalesPair');
  group.setAttribute('role','group');
  group.setAttribute('aria-label',round.word?'Elige el primer tamal de la frase':'Elige tu sabor favorito');
  for(const [i,type] of round.pair.entries()){
    const [flavor,sprite]=fillings[type];
    const card=button(group,'',()=>choose(i),'tamalCard');
    card.setAttribute('aria-label','Tamal de '+type+', '+flavor);
    card.setAttribute('aria-pressed',String(state.pick===i||state.pick===2));
    const plate=el('span','tamalPlate');
    plate.setAttribute('aria-hidden','true');
    plate.append(el('span','drawing '+sprite));
    card.append(plate,el('strong','','De '+type),el('span','taste',flavor));
    card.disabled=!!state.lines[state.index];
  }
  $('exercise').append(group);
  if(!round.word&&!state.lines[state.index]){
    const both=button($('exercise'),'Los dos por igual',()=>choose(2),'bothFlavors link');
    both.setAttribute('aria-pressed',String(state.pick===2));
  }
}
function tamales(){
  const shop=findSite(1);
  button($('tools'),'Foto de Tamales Lupita',()=>openTour(shop),'link');
  if(state.done){review(state.lines,'Tus comparaciones');return}
  state.lines??=[];state.parts??=['',''];
  state.examplesRead=true;learnFirst();
  const round=tamalRounds[state.index],taste=!round.word,last=state.index===tamalRounds.length-1;
  const step=(state.index+1)+' de '+tamalRounds.length;
  const line=state.lines[state.index];
  if(!taste&&state.pick==null)state.pick=0;
  function choose(i){
    if(moving||line||state.pick===i)return;
    state.pick=i;state.parts=['',''];state.started=true;commitTurn();
  }
  const question=taste?'¿Qué sabor te gusta más?':round.word==='picante'?'Compara los sabores.':'Compara el tamaño.';
  const tip=taste?state.pick==null?'Toca tu favorito.':state.pick===2?'Te gustan los dos por igual.':'Tu favorito es el de '+round.pair[state.pick]+'.':
    'Elige una palabra de cada fila.';
  promptFor(step,line?'¡Muy bien!':question,line?'':tip);
  showPair(round,choose);
  if(line){
    $('exercise').append(el('p','tamalSentence ready',line));
    next(last?'Terminar':'Siguiente',()=>{
      if(last){finish();return}
      state.index++;delete state.pick;delete state.parts;commitTurn();
      $('question').focus({preventScroll:true});
    });return;
  }
  if(atPlace()!==shop){
    mapChoice(w=>sendLeo(w,()=>{
      state.notice=w!==shop;commitTurn();
    }),false);
    if(state.notice)feedback('Leo está en '+placeName(atPlace())+'.','Toca Tamales Lupita.',false);
  }
  if(state.pick==null)return;
  const {chunks,forms,choices,full}=comparison(round,state.pick);
  const sentence=el('p','compareLine');
  sentence.setAttribute('aria-live','polite');
  const blanks=[el('span','wordGap'),el('span','wordGap')];
  sentence.append(el('span','',chunks[0]+' '),blanks[0],el('span','',' '+chunks[1]+' '),blanks[1],el('span','',' '+chunks[2]));
  $('exercise').append(sentence);
  const controls=[];
  for(const [i,words] of choices.entries()){
    const bank=el('div','compareChoices');
    bank.setAttribute('role','group');
    bank.setAttribute('aria-label',i?'Segundo espacio':'Primer espacio');
    for(const word of words){
      const b=button(bank,word,()=>{
        state.parts[i]=word;state.started=true;save();feedback('');update();
      });
      controls.push({b,word,i});
    }
    $('exercise').append(bank);
  }
  const check=next('Comprobar',()=>{
    if(moving||!state.parts.every(Boolean))return;
    const [adverb,link]=state.parts;
    if(adverb!==forms[0]||link!==forms[1]){
      recordError(state.index);
      const equality=adverb==='tan'||adverb==='tanto';
      const hint=equality!==(link==='como')?
        (equality?'«'+adverb+'» va con «como».':'«'+adverb+'» va con «que».'):
        taste?tip:round.word==='picante'?'El de pollo es picante. El de queso es suave.':
        forms[1]==='como'?'Los dos tienen el mismo tamaño.':'Mira el tamaño y el orden de los tamales.';
      feedback('Prueba otra vez.',hint,false);
      blanks[adverb!==forms[0]?0:1].classList.add('retry');
      return;
    }
    const success=()=>{state.lines[state.index]=full;commitTurn();$('question').focus({preventScroll:true})};
    if(atPlace()===shop)success();else sendLeo(shop,success);
  });
  function update(){
    for(const [i,blank] of blanks.entries()){
      blank.textContent=state.parts[i]||' ';blank.classList.remove('retry');
    }
    for(const {b,word,i} of controls)b.setAttribute('aria-pressed',String(state.parts[i]===word));
    check.disabled=!state.parts.every(Boolean);
  }
  update();
}
// Minidiarios ficticios para practicar el presente con las fotos del barrio.
// En cada fila hay una forma que aparece en el minidiario.
const relatos=[
  {pic:6,name:'Rosa',other:'Ana',group:'Nosotras',
   text:'Ana vende flores rojas y blancas. Yo preparo los ramos. Las dos abrimos la floristería a las nueve.',
   rows:[['Abrir la tienda','abro','abre','abrimos',2],['Preparar ramos','preparo','prepara','preparamos',0],['Vender flores','vendo','vende','vendemos',1]],
   task:'Rosa y Ana ___ flores.',verb:'vender',answer:'venden'},
  {pic:5,name:'Luis',other:'Pablo',group:'Nosotros',
   text:'Trabajo con Pablo en la bodega. Por la mañana recibimos fruta. Pablo vende pan y leche.',
   rows:[['Vender pan','vendo','vende','vendemos',1],['Recibir fruta','recibo','recibe','recibimos',2],['Trabajar aquí','trabajo','trabaja','trabajamos',0]],
   task:'Pablo y Luis ___ en la bodega.',verb:'trabajar',answer:'trabajan'},
  {pic:1,name:'Eva',other:'José',group:'Nosotros',
   text:'José prepara los tamales de pollo. Yo hago los de queso. Al mediodía comemos juntos.',
   rows:[['Hacer tamales','hago','hace','hacemos',0],['Comer aquí','como','come','comemos',2],['Preparar tamales','preparo','prepara','preparamos',1]],
   task:'Eva y José ___ tamales.',verb:'preparar',answer:'preparan'},
  {pic:2,name:'Inés',other:'Lola',group:'Nosotras',
   text:'Lola y yo trabajamos en el salón. Yo corto el pelo. Lola lava el pelo y prepara café.',
   rows:[['Lavar el pelo','lavo','lava','lavamos',1],['Cortar el pelo','corto','corta','cortamos',0],['Trabajar aquí','trabajo','trabaja','trabajamos',2]],
   task:'Inés y Lola ___ en el salón.',verb:'trabajar',answer:'trabajan'},
  {pic:3,name:'Leo',other:'Sara',group:'Nosotros',
   text:'Yo escribo los precios. Sara limpia el pescado. Los dos vendemos pescado fresco en la Tercera Avenida.',
   rows:[['Vender pescado','vendo','vende','vendemos',2],['Limpiar el pescado','limpio','limpia','limpiamos',1],['Escribir precios','escribo','escribe','escribimos',0]],
   task:'Leo y Sara ___ los precios.',verb:'escribir',answer:'escriben'},
  {pic:0,name:'Clara',other:'Luis',group:'Nosotros',
   text:'Luis y yo abrimos la ferretería a las ocho. Luis vende herramientas. Yo hago copias de llaves.',
   rows:[['Vender herramientas','vendo','vende','vendemos',1],['Hacer copias','hago','hace','hacemos',0],['Abrir la tienda','abro','abre','abrimos',2]],
   task:'Clara y Luis ___ la ferretería a las ocho.',verb:'abrir',answer:'abren'}
];
function verbTable(parent,story,field){
  const table=el('table','diaryTable');
  table.setAttribute('aria-label','Las actividades de '+story.name+' y '+story.other);
  const head=el('thead'),body=el('tbody'),header=el('tr');
  const labels=['Acción','Yo',story.other,story.group];
  for(const text of labels){
    const th=el('th','',text);th.scope='col';header.append(th);
  }
  head.append(header);
  for(const [action,first,third,plural,gap] of story.rows){
    const row=el('tr'),heading=el('th','',action);
    heading.scope='row';row.append(heading);
    for(const [i,word] of [first,third,plural].entries()){
      const cell=el('td');
      if(i===gap)cell.append(field(word,labels[i+1]+' · '+action));
      else cell.textContent=word;
      row.append(cell);
    }
    body.append(row);
  }
  table.append(head,body);parent.append(table);
}
function verbPlaces(){
  state.pages??={};
  const count=relatos.filter(s=>state.pages[s.pic]?.right).length;
  const page=relatos.find(s=>s.pic===state.at)||relatos[0];
  const place=findSite(page.pic);
  const sheet=state.pages[page.pic]??={values:{}};
  const exercise=$('exercise');
  function go(target){
    if(moving)return;
    const story=relatos.find(s=>s.pic===target.pic);
    if(!story){feedback('Elige un negocio.','Por ejemplo, la floristería.',false);return}
    if(page.pic===target.pic)return;
    sendLeo(target,()=>{commitTurn();$('question').focus({preventScroll:true})});
  }
  function index(){
    const panel=modal('Los negocios'),list=el('div','options');
    for(const story of relatos){
      const shop=findSite(story.pic);
      const b=button(list,shop.title,()=>{$('dialog').close();go(shop)});
      if(state.pages[story.pic]?.right)b.append(el('span','note','Completo'));
    }
    panel.append(list);
  }
  if(state.done){
    review(relatos.map(s=>s.task.replace('___',s.answer)),'Los verbos del barrio');
    button($('tools'),'Ver las tablas',()=>{state.done=false;state.completedBefore=true;commitTurn()},'link');
    return;
  }
  state.at=place.pic;placeLeo();mapChoice(go,false);
  const menu=$('destinations');
  menu.hidden=false;menu.textContent='Lugares';menu.href='#verbos';
  menu.onclick=e=>{e.preventDefault();index()};
  promptFor(count+' de '+relatos.length+' lugares',place.title);
  const reading=el('div','placeReading');
  const open=button(reading,'',()=>openTour(place),'readingPhoto');
  open.setAttribute('aria-label','Ver foto de '+place.title);
  open.append(photo(page.pic,place.title));
  const diary=el('div');
  diary.append(el('strong','','Diario de '+page.name+' · Ficción'),el('p','',page.text));
  reading.append(diary);
  exercise.append(reading);
  const form=el('form','verbPractice'),fields=[];
  form.autocomplete='off';
  function field(answer,label){
    const input=el('input');
    input.type='text';input.maxLength=22;
    input.autocomplete='off';input.spellcheck=false;
    input.setAttribute('autocapitalize','none');
    input.setAttribute('autocorrect','off');
    input.setAttribute('aria-label',label);
    input.value=sheet.values[label]||'';
    if(sheet.right){input.readOnly=true;input.className='verified'}
    input.oninput=()=>{
      sheet.values[label]=input.value;
      input.removeAttribute('aria-invalid');input.className='';
      state.started=true;save();feedback('');
    };
    fields.push({input,answer});return input;
  }
  form.append(el('h2','','Busca en el diario los tres verbos que faltan.'));
  verbTable(form,page,field);
  form.append(el('h2','','Ahora escribe la frase en plural.'));
  const sentence=el('p','verbLine'),[lead,end]=page.task.split('___');
  sentence.append(el('span','',lead),field(page.answer,page.task+' ('+page.verb+')'),el('span','',end+' '),el('span','infinitive','('+page.verb+')'));
  form.append(sentence);exercise.append(form);
  function check(e){
    e?.preventDefault();
    if(moving||sheet.right)return;
    let first=null,wrong=0,empty=0;
    for(const {input,answer} of fields){
      const value=input.value.toLocaleLowerCase('es').trim();
      const good=value===answer;
      sheet.values[input.getAttribute('aria-label')]=input.value;
      input.className=good?'verified':'';
      input.setAttribute('aria-invalid',String(!good));
      if(!good){
        if(!first)first=input;
        if(value)wrong++;else empty++;
      }
    }
    if(first){
      if(wrong)recordError(relatos.indexOf(page));
      const isLine=first===fields.at(-1).input;
      feedback(empty&&!wrong?'Faltan palabras.':'Prueba otra vez.',isLine?'Son dos personas. Usa la forma de «ellos» o «ellas».':'Busca los verbos en el texto de '+placeName(place)+'.',false);
      first.focus();return;
    }
    sheet.right=true;state.started=true;commitTurn();
    $('continue').firstChild?.focus({preventScroll:true});
  }
  form.onsubmit=check;
  if(!sheet.right){
    next('Comprobar',check);
    button($('tools'),'Pista',()=>{
      const miss=fields.find(f=>f.input.value.trim().toLocaleLowerCase('es')!==f.answer);
      if(!miss){feedback('¡Muy bien!','Toca «Comprobar».');return}
      const hint=miss===fields.at(-1)?'Para «ellos» o «ellas», cambia «-'+page.verb.slice(-2)+'» por «-'+(page.verb.endsWith('ar')?'an':'en')+'».':'Busca en el texto una palabra que empieza por «'+miss.answer.slice(0,2)+'…».';
      feedback('Una pista',hint,false);miss.input.focus();
    },'link');
  }else{
    const nextPage=relatos.find(s=>!state.pages[s.pic]?.right);
    feedback('¡Muy bien!',nextPage?'Elige otro negocio en el mapa o toca «Siguiente lugar».':'Completaste las seis tablas.');
    next(nextPage?'Siguiente lugar':'Terminar',()=>{if(nextPage)go(findSite(nextPage.pic));else finish()});
  }
}
