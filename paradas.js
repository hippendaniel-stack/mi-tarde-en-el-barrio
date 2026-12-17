'use strict';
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
// Dos frases por lugar. El último campo de la segunda frase es un distractor
// geográfico. Los dos órdenes habituales son válidos.
const locationPhrases=[
  [0,'la ferretería','en la calle 112','cerca de la Tercera Avenida','Segunda'],
  [1,'Tamales Lupita','en la calle 112','cerca de la avenida Lexington','Park'],
  [2,'el salón','en la calle 112','entre Tamales Lupita y la iglesia','bodega'],
  [3,'la pescadería','en la Tercera Avenida','entre las calles 110 y 111','112'],
  [4,'la iglesia','en la calle 112','entre el salón y la ferretería','bodega'],
  [5,'la bodega','en la avenida Lexington','entre las calles 110 y 111','112'],
  [6,'la floristería','en la avenida Lexington','cerca de la calle 110','112'],
  [7,'Santa Cecilia','en la calle 106','entre las avenidas Park y Lexington','Tercera'],
  [8,'el mural','en la calle 111','en la esquina de la calle 111 y la Tercera Avenida','112']
];
function phraseRow(pic,who,where,decoy=''){
  const variants=[who+' está '+where,where+' está '+who];
  if(where.startsWith('entre ')){
    const prefix=where.startsWith('entre las calles ')?'entre las calles ':where.startsWith('entre las avenidas ')?'entre las avenidas ':'entre ';
    const [a,b]=where.slice(prefix.length).split(' y ');
    const reverse=prefix+b+' y '+a;
    variants.push(who+' está '+reverse,reverse+' está '+who);
  }
  const words=variants[0].split(' ');
  const count=words.length;
  if(decoy)words.push(decoy);
  return {pic,who,variants,words,count,decoy};
}
const mapPhrases=locationPhrases.flatMap(([pic,who,where,detail,wrong])=>[
  phraseRow(pic,who,where),phraseRow(pic,who,detail,wrong)
]);
const mapColors=[...starterColors,...extendedColors].map((t,i)=>colorTask(t,i>=starterColors.length));
function capital(line){return line[0].toUpperCase()+line.slice(1)}
function sitePhoto(w,subject){
  const scene=$('scene');scene.replaceChildren();
  function enlarge(video){
    const info=modal(w.title);
    $('dialog').classList.add('tour');
    if(video){
      const movie=el('video','tourMedia');
      movie.muted=true;movie.defaultMuted=true;movie.controls=true;movie.playsInline=true;
      movie.src='mural.mp4?v=8';movie.poster='fotos/8.jpg';
      movie.setAttribute('aria-label',w.title);info.append(movie);
    }else{
      const image=photo(w.pic,subject);image.className='tourMedia';info.append(image);
    }
    info.append(el('p','tourAddress',w.address));
  }
  const view=button(scene,'',()=>enlarge(false),'enlarge');
  view.setAttribute('aria-label','Ampliar foto · '+w.title);
  view.append(photo(w.pic,subject));
  const caption=el('div','placeCaption',w.title);
  if(w.pic===8){
    button(caption,'Ver el video',()=>enlarge(true),'link');
  }
  scene.append(view,caption);
}
function selectStation(place){
  const tasks=active==='colores'?mapColors:mapPhrases;
  state.site=place.pic;
  const first=tasks.findIndex((t,i)=>t.pic===place.pic&&!state.work?.[i]?.line);
  state.index=first<0?tasks.findIndex(t=>t.pic===place.pic):first;
  state.started=true;
  save();
}
function stationActivity(){
  const colors=active==='colores',tasks=colors?mapColors:mapPhrases;
  state.work??={};
  const row=i=>state.work[i]??={};
  const group=pic=>tasks.map((t,i)=>t.pic===pic?i:-1).filter(i=>i>=0);
  const pending=pic=>group(pic).filter(i=>!row(i).line);
  const count=tasks.filter((_,i)=>row(i).line).length;
  const w=walks.find(place=>place.pic===state.site);
  const progressLabel=count+' de '+tasks.length+' frases';
  function choose(place){
    if(place.pic===state.site)return;
    selectStation(place);renderGame();
  }
  function leave(){
    state.site=null;save();renderGame();
  }
  if(state.done){
    review(tasks.map((t,i)=>walks.find(place=>place.pic===t.pic).title+' · '+row(i).line),colors?'¡Qué colores!':'¡Conoces el barrio!');
    mapChoice(place=>{
      overview(place);fit();
      const panel=modal(place.title);
      for(const j of group(place.pic))lines(panel,row(j).line);
    });
    return;
  }
  mapChoice(choose);
  if(!w){
    promptFor(progressLabel,colors?'¿De qué color es?':'Ordena la frase.',colors?
      'Toca un lugar en el mapa. Mira la foto y elige el color y la forma correcta.':
      'Toca un lugar en el mapa. Usa los nombres de las calles para decir dónde está.');
    if(count===tasks.length){next('Terminar',finish);return}
    const panel=el('div','placeProgress');
    const inArea=walks.filter(x=>!!x.south===regionSouth);
    panel.append(el('h2','',regionSouth?'Calle 106':'Calles 110–112'));
    for(const place of inArea){
      const all=group(place.pic).length,left=pending(place.pic).length;
      const item=el('div');
      item.append(el('span','',place.title),el('span','note',left?(all-left)+' de '+all:'Completo'));
      panel.append(item);
    }
    $('exercise').append(panel);
    const other=walks.filter(x=>!!x.south!==regionSouth);
    const waiting=other.reduce((n,place)=>n+pending(place.pic).length,0);
    if(waiting)button($('tools'),regionSouth?'Ver las calles 110–112':'Ver Santa Cecilia en la calle 106',()=>$('area').click(),'link');
    return;
  }
  overview(w);
  const i=state.index,t=tasks[i],r=row(i),ids=group(w.pic);
  const order=ids.indexOf(i)+1;
  const status=w.title+' · '+order+' de '+ids.length;
  $('destinations').hidden=false;$('destinations').textContent='Lugares';
  $('destinations').href='#'+active;
  $('destinations').onclick=e=>{e.preventDefault();leave()};
  const remaining=pending(w.pic);
  function advance(){
    if(count===tasks.length){next('Terminar',finish);return}
    if(remaining.length){
      next('Siguiente frase',()=>{state.index=remaining[0];save();renderGame()});
    }else next('Elegir otro lugar',leave);
  }
  function complete(line){r.line=line;save();renderGame()}
  if(colors){
    sitePhoto(w,t.subject);
    promptFor(progressLabel,r.line||t.stem+'___.',r.line?'':'Elige el color y la forma correcta.');
    if(r.line){feedback('¡Bien!',t.note);advance();return}
    if(!r.order){r.order=mix(t.choices.map((_,k)=>k));save()}
    const opts=el('div','options colorOptions');$('exercise').append(opts);
    for(const n of r.order){
      const choice=t.choices[n];
      const b=button(opts,choice.text,()=>{
        if(choice.issue){
          r.errors??=[];r.errors.push(n);recordError(i);
          b.disabled=true;b.classList.add('incorrect');feedback(choice.issue,choice.help,false);return;
        }
        complete(t.stem+t.answer+'.');
      });
      if(r.errors?.includes(n)){b.classList.add('incorrect');b.disabled=true}
    }
    return;
  }
  promptFor(status,r.line||'¿Dónde está '+t.who+'?',r.line?'':t.decoy?'Mira el mapa y ordena las palabras. Sobra una.':'Ordena las palabras con ayuda del mapa.');
  if(r.line){feedback('¡Bien!',progressLabel);advance();return}
  if(!r.order){
    r.order=mix(t.words.map((_,k)=>k));r.selected=[];
    if(t.variants.includes(r.order.map(k=>t.words[k]).join(' ')))r.order.reverse();
    save();
  }
  const chosen=el('div','chosen'),bank=el('div','bank');
  chosen.setAttribute('aria-label','Tu frase');bank.setAttribute('aria-label','Palabras');
  $('exercise').append(chosen,bank);
  function draw(){
    chosen.replaceChildren();bank.replaceChildren();$('continue').replaceChildren();
    if(!r.selected.length)chosen.append(el('span','placeholder','Toca las palabras en orden.'));
    r.selected.forEach((k,j)=>{
      const b=button(chosen,t.words[k],()=>{r.selected.splice(j,1);save();feedback('');draw()});
      b.setAttribute('aria-label','Quitar '+t.words[k]);
    });
    for(const k of r.order){
      const b=button(bank,t.words[k],()=>{r.selected.push(k);save();feedback('');draw()});
      b.disabled=r.selected.includes(k)||r.selected.length===t.count;
    }
    const check=next('Comprobar',()=>{
      const line=r.selected.map(k=>t.words[k]).join(' ');
      if(!t.variants.includes(line)){
        recordError(i);
        const extra=t.decoy&&r.selected.some(k=>t.words[k]===t.decoy);
        feedback(extra?'Revisa el mapa.':'Revisa el orden.','Toca una palabra de tu frase para quitarla.',false);return;
      }
      complete(capital(line)+'.');
    });
    check.disabled=r.selected.length!==t.count;
  }
  draw();
}
