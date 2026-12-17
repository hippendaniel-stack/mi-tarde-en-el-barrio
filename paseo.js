'use strict';
// Nueve paseos independientes. El de la floristería conserva el recorrido de ida y vuelta.
const walks=[
  {id:'mural',face:3,pic:8,title:'El mural',address:'Calle 111 y Tercera Avenida',query:'40.7947722,-73.9423542',
   text:'En el mural hay una mujer y una bicicleta.',nodes:[2,1,0],
   prompts:['Estoy en la avenida Lexington. Quiero ir a la calle 111.','El mural está en la esquina de la calle 111 y la Tercera Avenida.']},
  {id:'ferreteria',face:5,pic:0,title:'La ferretería',address:'Calle 112 Este, 198',query:'198 E 112 St',
   text:'Necesito un martillo. Lo compro en la ferretería.',nodes:[4,1,2,10],
   prompts:['Estoy en la avenida Lexington, en la calle 110. Voy a la calle 111.','Ahora quiero llegar a la calle 112 por la avenida Lexington.','La ferretería está en la calle 112, cerca de la Tercera Avenida.']},
  {id:'tamales',pic:1,title:'Tamales Lupita',address:'Calle 112 Este, 154',query:'154 E 112 St',
   text:'Tengo hambre. Un tamal, por favor.',nodes:[0,3,7],
   prompts:['Estoy en la Tercera Avenida. Quiero ir a la calle 112.','Tamales Lupita está en la calle 112, cerca de la avenida Lexington.']},
  {id:'salon',pic:2,title:'El salón de belleza',address:'Calle 112 Este, 156',query:'156 E 112 St',
   text:'Me corto el pelo en el salón de belleza.',nodes:[9,1,2,11],
   prompts:['Estoy en la calle 111. Quiero llegar a la avenida Lexington.','Ya estoy en la esquina. Quiero ir a la calle 112 por la avenida Lexington.','El salón está en la calle 112, entre la avenida Lexington y la Tercera Avenida.']},
  {id:'pescaderia',pic:3,title:'La pescadería',address:'Tercera Avenida, 2004',query:'2004 Third Ave',
   text:'En la pescadería venden pescado fresco.',nodes:[2,1,0,12],
   prompts:['Estoy en la avenida Lexington. Quiero ir a la calle 111.','Ahora voy por la calle 111 hasta la Tercera Avenida.','La pescadería está en la Tercera Avenida, cerca de la calle 110.']},
  {id:'iglesia',face:4,pic:4,title:'La iglesia',address:'Calle 112 Este, 174',query:'174 E 112 St',
   text:'La iglesia tiene una cruz y una puerta roja.',nodes:[5,0,3,13],
   prompts:['Estoy en la Tercera Avenida, en la calle 110. Voy a la calle 111.','Ya estoy en la calle 111. Quiero llegar a la calle 112 por la Tercera Avenida.','La iglesia está en la calle 112, entre la Tercera Avenida y la avenida Lexington.']},
  {id:'bodega',face:2,pic:5,title:'La bodega',address:'Avenida Lexington, 1781',query:'1781 Lexington Ave',
   text:'Tengo sed. Compro una botella de agua en la bodega.',nodes:[3,0,1,14],
   prompts:['Estoy en la Tercera Avenida. Quiero ir a la calle 111.','Quiero llegar a la avenida Lexington por la calle 111.','La bodega está en la avenida Lexington, entre las calles 110 y 111.']},
  {id:'floristeria',pic:6,title:'La floristería',address:'Avenida Lexington, 1774',query:'1774 Lexington Ave',
   text:'Quiero una flor para Ana, por favor.',nodes:flowerWalk,
   prompts:['Estoy en la Tercera Avenida. Quiero llegar a la calle 111.','Ya estoy en la calle 111. Quiero ir a la avenida Lexington.','Todavía estoy en la calle 111. ¿Cómo llego a la avenida Lexington?','Estoy en la avenida Lexington. La floristería está entre las calles 110 y 111.','Salgo de la floristería. Quiero volver a la calle 111.','Estoy en la calle 111. Quiero ir a la Tercera Avenida.','Ana está en la Tercera Avenida, entre las calles 111 y 112.']},
  {id:'santa-cecilia',pic:7,title:'Santa Cecilia',address:'Calle 106 Este, 120',query:'120 E 106 St',
   text:'Santa Cecilia es una iglesia de la calle 106.',south:true,nodes:[2,1,9],
   prompts:['Estoy en la avenida Park, en la calle 107. Quiero ir a la calle 106.','Santa Cecilia está en la calle 106, entre las avenidas Park y Lexington.']}
];
let walk=null;
const walkKey=w=>w.pic===6?'direcciones':'direcciones/'+w.id;
const walkAddress=w=>'direcciones/'+w.id;
const arrived=w=>{const s=progress[walkKey(w)];return !!s?.done||!!s?.visited||(w.pic===6&&s?.index>=4)};
const totalVisited=()=>walks.filter(arrived).length;
function walkSummary(){
  return {done:walks.some(w=>progress[walkKey(w)]?.done||progress[walkKey(w)]?.completedBefore),started:walks.some(w=>progress[walkKey(w)]?.started||arrived(w))};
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
  if(w.pic===8){
    const video=el('video','tourMedia');video.src='mural.mp4';video.controls=true;video.playsInline=true;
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
  if(walk!==w){
    const action=link(box,progress[walkKey(w)]?.done?'Ver mi visita':'Ir con Leo',walkAddress(w),'primary');
    action.onclick=()=>$('dialog').close();
  }
  $('dialog').scrollTop=0;
}
function destinationList(){
  setArea(false);walkNodes=flowerWalk;pos=pt[8];yaw=angle(pos,pt[0]);moving=false;
  $('activity').classList.add('choosing');
  const count=totalVisited();
  promptFor(count+' de 9 lugares visitados','¿Adónde vamos?','Elige un lugar y guía a Leo.');
  const catalog=el('nav','catalog');catalog.setAttribute('aria-label','Destinos');
  for(const w of walks){
    const s=progress[walkKey(w)];
    const a=link(catalog,'',walkAddress(w),'placeLink');
    a.append(photo(w.pic,''),el('span','placeName',w.title));
    if(s?.done)a.append(el('span','visited','Visitado'));
    else if(s?.started)a.append(el('span','resume','Seguir'));
    else if(s?.visited)a.append(el('span','visited','Visitado'));
  }
  $('exercise').append(catalog);
  button($('instructions'),'Ver las fotos del barrio',()=>openTour(walks[0]),'link albumLink');
}
function stopCard(w,backToAna=false){
  const box=$('exercise');
  promptFor(backToAna?'¡Una flor para Ana!':'¡Llegaste! · '+totalVisited()+' de 9 lugares visitados',w.title,w.address);
  const info=el('div','arrival');
  const media=button(info,'',()=>openTour(w),'sceneButton');
  media.setAttribute('aria-label',w.pic===8?'Ver el video del mural':'Ampliar la foto de '+w.title);
  media.append(photo(w.pic,w.title));
  const details=el('div','arrivalInfo');details.append(el('p','',w.text));
  button(details,w.pic===8?'Ver el video':'Ampliar foto',()=>openTour(w),'link');
  info.append(details);box.append(info);mapLinks(box,w);
  listen($('tools'),w.text);
  if(!backToAna){
    link($('continue'),'Otro destino','direcciones','primary');
    button($('continue'),'Otra vez',resetGame);
    button($('tools'),'Repasar',()=>{
      resetPanel();
      const turns=w.prompts.map((_,i)=>whichTurn(i));
      const types=[...new Set(turns)];
      review(types.map(key=>phrases[key]),w.title,state.misses.map(i=>types.indexOf(turns[i])));
      $('continue').firstChild.href='#direcciones';$('continue').firstChild.textContent='Destinos';
    },'link');
  }
}
