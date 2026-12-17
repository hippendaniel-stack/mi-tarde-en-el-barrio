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
    rows:[['más … que','más grande que'],['tan … como','tan grande como'],['más … que','más pequeño que'],['Me gusta más.','Para mí, es mejor que…'],['Gracias por…','¡Gracias por la comida!']],
    example:'El tamal de pollo es más picante que el de queso.'}
};
function guideContent(parent,g){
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
  pollo:['picante',1,'#9c3919','#da6d2c','#ffd089'],
  queso:['suave',.65,'#cb8839','#ffe4a1','#fff9df'],
  frijoles:['salado',.65,'#50252a','#873e32','#d98459'],
  piña:['dulce',.84,'#cb7619','#ffbd20','#fff087']
};
function tamalArt(type){
  const [,scale,dark,mid,light]=fillings[type],key='masa'+type;
  let seed=13;
  const rnd=()=>((seed=seed*16807%2147483647)/2147483647);
  let silk='',grain='',food='';
  for(let i=0;i<35;i++){
    const y=-52+i*3.1;
    silk+='<path d="M-117 '+y+' Q-24 '+(y*.68+5)+' 116 '+(y*1.12-3)+'" fill="none" stroke="'+(i%2?'#ad6b22':'#fff9c9')+'" stroke-width="'+(.5+rnd())+'" opacity=".56"/>';
  }
  for(let i=0;i<125;i++){
    const x=rnd()*124-62,y=rnd()*49-25;
    grain+='<ellipse cx="'+x+'" cy="'+y+'" rx="'+(rnd()*1.4+.5)+'" ry=".9" opacity=".55" fill="'+(rnd()>.5?'#b87829':'#fff6c9')+'"/>';
  }
  for(let i=0;i<32;i++){
    const x=-51+i%16*6.6,y=(i<16?-11:-4)+rnd()*5;
    const shape=type==='pollo'?'<path d="M-7 0L3 -4L8 -2L-5 3Z"/><path d="M-5 1L6 -2" stroke="'+light+'" stroke-width="1.6"/>':
      type==='frijoles'?'<ellipse rx="5.8" ry="4"/><path d="M-3 -1Q-2 -3 1 -2" fill="none" stroke="'+light+'"/>':
      '<rect x="-5" y="-4" width="10" height="8" rx="2"/><path d="M-4 0V-3H3" fill="none" stroke="'+light+'" stroke-width="2"/>';
    food+='<g transform="translate('+x+' '+y+')rotate('+(rnd()*80-40)+')" fill="'+(i%3?mid:dark)+'" stroke="'+dark+'" stroke-width=".75">'+shape+'</g>';
  }
  return `<svg viewBox="-118 -79 236 158" aria-hidden="true" focusable="false">
  <defs>
   <linearGradient id="${key}" x2="0" y2="1"><stop stop-color="#ffe7a6"/><stop offset=".54" stop-color="#f9cc72"/><stop offset="1" stop-color="#c58a38"/></linearGradient>
   <linearGradient id="${key}leaf" x2=".1" y2="1"><stop stop-color="#f5dda2"/><stop offset=".5" stop-color="#ce9449"/><stop offset="1" stop-color="#fae4b1"/></linearGradient>
   <path id="${key}outline" d="M-101 -46Q-54 -34 -18 -41L72 -51 68 -46 102 -52 91 -35 107 -31 91 -11 98 0 90 25 103 43 77 39 82 46Q24 37 -42 46L-103 51 -95 38 -108 36 -97 19 -104 6 -96 -19Z"/>
   <clipPath id="${key}clip"><use href="#${key}outline"/></clipPath>
  </defs>
  <g transform="scale(${scale}) rotate(-12)" stroke-linejoin="round">
    <use href="#${key}outline" fill="#714510" opacity=".14" transform="translate(1 4)"/>
    <use href="#${key}outline" fill="url(#${key}leaf)" stroke="#b27e38" stroke-width="1.5"/>
    <g clip-path="url(#${key}clip)">${silk}</g>
    <path d="M-92 -30Q-41 -23 46 -32L94 -37 85 -26 34 -19Z" fill="#fff4c6" opacity=".72"/>
    <path d="M-74 -10Q-75 -28 -55 -29L51 -31Q75 -28 76 -9L74 12Q74 31 56 32L-55 33Q-76 30 -74 13Z" fill="#925f22" opacity=".55" transform="translate(3 4)"/>
    <path d="M-74 -9Q-74 -29 -54 -30L54 -31Q76 -29 75 -11L74 11Q74 30 55 31L-52 32Q-75 31 -74 12Z" fill="url(#${key})" stroke="#986526" stroke-width="1.7"/>
    <path d="M-71 -10Q-71 -25 -52 -26L54 -27Q67 -27 71 -16" fill="none" stroke="#fff0b0" stroke-width="4"/>
    <path d="M-71 13Q-66 19 -53 19L55 18Q69 17 73 9" fill="none" stroke="#ca8d36" stroke-width="2"/>
    ${grain}
    <path d="M-61 -8Q-57 -17 -38 -16L40 -17Q58 -16 60 -6Q56 4 32 5L-38 6Q-59 5 -61 -8" fill="${dark}"/>
    ${food}
    <path d="M-98 31Q-26 17 88 28L97 39Q26 33 -51 41L-101 48Z" stroke="#c18b44" fill="#f4d796"/>
    <path d="M-95 36Q-20 22 88 32M-93 41Q-25 28 91 35" fill="none" stroke="#d6aa65" stroke-width="1.5"/>
  </g></svg>`;
}
function showPair(pair){
  const scene=$('scene');
  const group=el('div','tamalesPair');
  for(const type of pair){
    const card=el('figure'),drawing=el('div','drawing');
    drawing.innerHTML=tamalArt(type);
    const caption=el('figcaption');
    caption.append(el('strong','','De '+type),el('span','',fillings[type][0]));
    card.append(drawing,caption);group.append(card);
  }
  scene.append(group);
}

const tamalRounds=[
  {pair:['pollo','queso'], phrase:'El tamal de pollo es más grande ___ el de queso.', options:['como','por','que'], answer:'que',note:'El de pollo es más grande que el de queso.'},
  {pair:['queso','frijoles'],phrase:'El tamal de queso es tan grande ___ el de frijoles.',options:['como','que','por'],answer:'como',note:'Los dos son del mismo tamaño.'},
  {pair:['queso','pollo'],phrase:'El tamal de queso es ___ el de pollo.',options:['más grande que','más pequeño que','tan grande como'],answer:'más pequeño que',note:'El de queso es más pequeño que el de pollo.'},
  {pair:['pollo','queso'],context:'Leo dice «Me gusta más el tamal de pollo».',phrase:'Para Leo, el tamal de pollo es mejor ___ el de queso.',options:['por','como','que'],answer:'que',note:'Mejor que. Es la opinión de Leo.'},
  {pair:['piña','frijoles'],context:'A Ana le gusta el de piña. A Leo le gusta el de frijoles.',phrase:'Leo dice «¡Gracias ___ los tamales!».',options:['que','por','como'],answer:'por',note:'Gracias por. Por ejemplo, «¡Gracias por la comida!».'}
];
function tamales(){
  const shop=findSite(1),g=examples.tamales;
  const t=tamalRounds[state.index]||tamalRounds[0];
  showPair(t.pair);
  button($('tools'),'Foto de Tamales Lupita',()=>openTour(shop),'link');
  if(state.done){
    review(tamalRounds.map(t=>t.phrase.replace('___',t.answer)),'¡Muy bien!');
    return;
  }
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
  promptFor((state.index+1)+' de '+tamalRounds.length,state.hit?t.phrase.replace('___',t.answer):t.phrase,t.context);
  if(state.hit){
    feedback('¡Muy bien!',t.note);
    if(last)lines($('exercise'),'¿Qué tamal te gusta más?','Me gusta más el de…');
    next(last?'Terminar':'Siguiente',()=>{
      if(last){finish();return}
      state.index++;state.hit=false;commitTurn();
    });return;
  }
  const options=el('div','options tamalOptions');
  $('exercise').append(options);
  for(const choice of t.options){
    const b=button(options,choice,()=>{
      if(choice===t.answer){state.hit=true;commitTurn();return}
      recordError(state.index);b.disabled=true;b.classList.add('incorrect');
      feedback('Otra vez.',t.note,false);
    });
  }
}
