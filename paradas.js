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
const mapColors=[...starterColors,...extendedColors].map((t,i)=>colorTask(t,i>=starterColors.length));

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
  const tasks=mapColors;
  state.at=state.site=place.pic;
  const first=tasks.findIndex((t,i)=>t.pic===place.pic&&!state.work?.[i]?.line);
  state.index=first<0?tasks.findIndex(t=>t.pic===place.pic):first;
  state.started=true;
  save();
}
function stationActivity(){
  const tasks=mapColors;
  state.work??={};
  const row=i=>state.work[i]??={};
  const group=pic=>tasks.map((t,i)=>t.pic===pic?i:-1).filter(i=>i>=0);
  const pending=pic=>group(pic).filter(i=>!row(i).line);
  const count=tasks.filter((_,i)=>row(i).line).length;
  const w=walks.find(place=>place.pic===state.site);
  const progressLabel=count+' de '+tasks.length+' frases';
  function choose(place){
    if(place.pic===state.site)return;
    sendLeo(place,()=>{selectStation(place);renderGame()});
  }
  function leave(){
    state.site=null;save();renderGame();
  }
  if(state.done){
    review(tasks.map((t,i)=>walks.find(place=>place.pic===t.pic).title+' · '+row(i).line),'¡Álbum completo!');
    mapChoice(place=>{
      overview(place);fit();
      const panel=modal(place.title);
      for(const j of group(place.pic))lines(panel,row(j).line);
    });
    return;
  }
  mapChoice(choose);
  if(count){
    button($('tools'),'Mi álbum',()=>{
      const album=modal('Mi álbum');
      for(const place of walks){
        const linesHere=group(place.pic).map(i=>row(i).line).filter(Boolean);
        if(!linesHere.length)continue;
        const item=el('div','albumRow'),detail=el('div');
        detail.append(el('strong','',place.title));
        for(const line of linesHere)detail.append(el('p','',line));
        item.append(photo(place.pic,place.title),detail);album.append(item);
      }
    },'link');
  }
  if(!w){
    promptFor(progressLabel,'Los colores del barrio','Toca un lugar para llevar a Leo. Mira la foto y completa la frase.');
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
  const i=state.index,t=tasks[i],r=row(i);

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
  {
    sitePhoto(w,t.subject);
    promptFor(progressLabel,r.line||t.stem+'___.',r.line?'':'Elige el color y la forma correcta.');
    if(r.line){if(!remaining.length)classQuestion(w);feedback('¡Bien!',t.note);advance();return}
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
}
