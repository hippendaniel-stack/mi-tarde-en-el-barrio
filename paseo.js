'use strict';
// Nueve paseos independientes. El de la floristería conserva el recorrido de ida y vuelta.
const walks=[
  {id:'mural',pic:8,title:'El mural',address:'Calle 111 y Tercera Avenida',query:'40.7947722,-73.9423542',
   text:'En el mural hay una mujer y una bicicleta.',start:2,face:3,goal:0,
   request:'El mural está en la esquina de la calle 111 y la Tercera Avenida.'},
  {id:'ferreteria',pic:0,title:'La ferretería',address:'Calle 112 Este, 198',query:'198 E 112 St',
   text:'Necesito un martillo. Lo compro en la ferretería.',start:4,face:5,goal:10,
   request:'La ferretería está en la calle 112, cerca de la Tercera Avenida.'},
  {id:'tamales',pic:1,title:'Tamales Lupita',address:'Calle 112 Este, 154',query:'154 E 112 St',
   text:'Tengo hambre. Un tamal, por favor.',start:0,face:3,goal:7,
   request:'Tamales Lupita está en la calle 112, cerca de la avenida Lexington.'},
  {id:'salon',pic:2,title:'El salón de belleza',address:'Calle 112 Este, 156',query:'156 E 112 St',
   text:'Me corto el pelo en el salón de belleza.',start:9,face:1,goal:11,
   request:'El salón está en la calle 112, entre la avenida Lexington y la Tercera Avenida.'},
  {id:'pescaderia',pic:3,title:'La pescadería',address:'Tercera Avenida, 2004',query:'2004 Third Ave',
   text:'En la pescadería venden pescado fresco.',start:2,face:1,goal:12,
   request:'La pescadería está en la Tercera Avenida, entre las calles 110 y 111.'},
  {id:'iglesia',pic:4,title:'La iglesia',address:'Calle 112 Este, 174',query:'174 E 112 St',
   text:'La iglesia tiene una cruz y una puerta roja.',start:5,face:4,goal:13,
   request:'La iglesia está en la calle 112, entre la Tercera Avenida y la avenida Lexington.'},
  {id:'bodega',pic:5,title:'La bodega',address:'Avenida Lexington, 1781',query:'1781 Lexington Ave',
   text:'Tengo sed. Compro una botella de agua en la bodega.',start:3,face:2,goal:14,
   request:'La bodega está en la avenida Lexington, entre las calles 110 y 111.'},
  {id:'floristeria',pic:6,title:'La floristería',address:'Avenida Lexington, 1774',query:'1774 Lexington Ave',
   text:'Quiero una flor para Ana, por favor.',start:8,face:0,goal:6,
   request:'La floristería está en la avenida Lexington, entre las calles 110 y 111.'},
  {id:'santa-cecilia',pic:7,title:'Santa Cecilia',address:'Calle 106 Este, 120',query:'120 E 106 St',
   text:'Santa Cecilia es una iglesia de la calle 106.',south:true,start:2,face:1,goal:9,
   request:'Santa Cecilia está en la calle 106, entre las avenidas Park y Lexington.'}
];
// Cada recorrido continúa desde la última parada, con la misma orientación.
const circuits=[
  {id:'recados',title:'Los recados',start:3,face:0,stops:['bodega','tamales','mural']},
  {id:'de-compras',title:'Una tarde de compras',start:4,face:5,stops:['ferreteria','pescaderia','bodega','tamales','floristeria']},
  {id:'vuelta',title:'La vuelta al barrio',start:2,face:1,stops:['salon','pescaderia','ferreteria','bodega','iglesia','tamales','floristeria','mural']}
];
const routes=[...walks,...circuits];
const placeById=id=>walks.find(point=>point.id===id);
const currentStop=(w,s)=>w.stops?placeById(w.stops[s.stage]):w;
const longMenu='direcciones/recorridos';
const menuFor=w=>w?.stops?longMenu:'direcciones';
let walk=null;
const walkKey=w=>w.pic===6?'direcciones':'direcciones/'+w.id;
const walkAddress=w=>'direcciones/'+w.id;
function arrived(w){
  const s=progress[walkKey(w)];
  return !!s?.done||!!s?.visited||(w.pic===6&&!s?.path&&s?.index>=4)||
    circuits.some(c=>progress[walkKey(c)]?.stamps?.includes(w.id));
}
const totalVisited=()=>walks.filter(arrived).length;
function walkSummary(){
  return {done:routes.some(w=>progress[walkKey(w)]?.done||progress[walkKey(w)]?.completedBefore),started:routes.some(w=>progress[walkKey(w)]?.started||arrived(w))};
}
function mapLinks(container,w){
  const links=el('div','realLinks');
  function external(text,url){
    const a=el('a','',text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';links.append(a);
  }
  external('Ver en Google Maps','https://www.google.com/maps/search/?api=1&hl=es&query='+encodeURIComponent(w.pic===8?w.query:w.query+', Manhattan, New York'));
  if(w.pic===8)external('Vista de la calle','https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.7947722%2C-73.9423542&hl=es');
  container.append(links);
}
function openTour(w){
  const i=walks.indexOf(w),box=modal(w.title);
  $('dialog').classList.add('tour');
  const caption=el('p','tourAddress',w.address);
  box.append(caption);
  if(!active){
    const actions=el('div','realLinks');
    link(actions,'Ir con Leo',walkAddress(w));
    link(actions,'Practicar colores','colores/'+w.id);
    link(actions,'Formar frases','frases/'+w.id);
    box.append(actions);
  }
  if(w.pic===8){
    const video=el('video','tourMedia');video.muted=true;video.defaultMuted=true;video.src='mural.mp4?v=8';video.controls=true;video.playsInline=true;
    video.poster='fotos/8.jpg';video.setAttribute('aria-label','El mural de El Barrio');box.append(video);
  }else{
    const img=photo(w.pic,w.title);img.className='tourMedia';box.append(img);
  }
  box.append(el('p','tourText',w.text));
  mapLinks(box,w);
  const controls=el('div','tourControls');
  button(controls,'Anterior',()=>openTour(walks[(i+walks.length-1)%walks.length]));
  controls.append(el('span','', (i+1)+' de '+walks.length));
  button(controls,'Siguiente',()=>openTour(walks[(i+1)%walks.length]));
  box.append(controls);
  if(active&&walk!==w&&!walk?.stops){
    const action=link(box,progress[walkKey(w)]?.done?'Ver mi visita':'Ir con Leo',walkAddress(w),'primary');
    action.onclick=()=>$('dialog').close();
  }
  $('dialog').scrollTop=0;
}
function destinationList(){
  overview();
  $('activity').classList.add('choosing');
  const longer=location.hash==='#'+longMenu;
  const count=totalVisited();
  promptFor(count+' de 9 lugares visitados','¿Adónde vamos?');
  const tabs=el('nav','walkTabs');
  tabs.setAttribute('aria-label','Tipo de paseo');
  const single=link(tabs,'Un lugar','direcciones');
  const multiple=link(tabs,'Varios lugares',longMenu);
  (longer?multiple:single).setAttribute('aria-current','page');
  $('instructions').append(tabs);
  if(longer){
    const panel=el('nav','routeList');
    panel.setAttribute('aria-label','Recorridos');
    $('exercise').append(panel);
    for(const w of circuits){
      const s=progress[walkKey(w)];
      const a=link(panel,'',walkAddress(w),'routeEntry');
      const head=el('span','routeHeader');
      head.append(el('strong','',w.title),el('span','',w.stops.length+' paradas'));
      a.append(head);
      a.append(el('span','routeNames',w.stops.map(id=>placeById(id).title).join(' · ')));
      a.append(el('span','start',s?.done?'Repasar':s?.started?'Seguir · Parada '+(s.stage+1):'Empezar'));
    }
    return;
  }
  const catalog=el('nav','catalog');catalog.setAttribute('aria-label','Destinos');
  for(const w of walks){
    const s=progress[walkKey(w)];
    const a=link(catalog,'',walkAddress(w),'placeLink');
    a.append(photo(w.pic,''),el('span','placeName',w.title));
    if(s?.done)a.append(el('span','visited','Visitado'));
    else if(s?.started)a.append(el('span','resume','Seguir'));
    else if(arrived(w))a.append(el('span','visited','Visitado'));
  }
  $('exercise').append(catalog);
  button($('instructions'),'Ver las fotos del barrio',()=>openTour(walks[0]),'link albumLink');
}
function stopCard(w,backToAna=false){
  const box=$('exercise');
  const caption=walk.stops?(state.done?'¡Recorrido completo!':'¡Llegaste!')+' · '+(state.stage+1)+' de '+walk.stops.length+' paradas'
    :backToAna?'¡Una flor para Ana!':'¡Llegaste! · '+totalVisited()+' de 9 lugares visitados';
  promptFor(caption,w.title,w.address);
  const info=el('div','arrival');
  const media=button(info,'',()=>openTour(w),'sceneButton');
  media.setAttribute('aria-label',w.pic===8?'Ver el video del mural':'Ampliar la foto de '+w.title);
  media.append(photo(w.pic,w.title));
  const details=el('div','arrivalInfo');details.append(el('p','',w.text));
  button(details,w.pic===8?'Ver el video':'Ampliar foto',()=>openTour(w),'link');
  info.append(details);box.append(info);mapLinks(box,w);
  if(walk.stops&&!state.done){
    next('Siguiente parada',()=>{
      state.stage++;state.atStop=false;save();renderGame();
    });
  }else if(!backToAna){
    link($('continue'),walk.stops?'Otro recorrido':'Otro destino',menuFor(walk),'primary');
    button($('continue'),'Otra vez',resetGame);
    button($('tools'),'Repasar',()=>{
      resetPanel();
      routeReview(walk.title);
    },'link');
  }
}
