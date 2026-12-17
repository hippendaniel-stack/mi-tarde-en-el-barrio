'use strict';
const stops=[
 [8,'El mural','E 111 St y Third Ave','Busca la bicicleta en el video.','¿De qué color es la bicicleta?',['Azul','Roja'],0],
 [0,'La ferretería','198 E 112 St','Busca la palabra HARDWARE.','¿De qué color es el fondo del letrero?',['Blanco','Azul'],1],
 [1,'Tamales Lupita','154 E 112 St','Di «Un tamal, por favor».','¿De qué color es el toldo?',['Rojo','Verde'],0],
 [2,'El salón','156 E 112 St','Está en la misma calle que Tamales Lupita.','En el salón me corto…',['El pelo','El papel'],0],
 [3,'La pescadería','2004 Third Ave','Busca la palabra FISH.','¿De qué color son las letras de FISH?',['Rojas','Azules'],1],
 [4,'La iglesia','174 E 112 St','Busca la cruz y la puerta.','¿De qué color es la puerta?',['Roja','Amarilla'],0],
 [5,'La bodega','1781 Lexington Ave','Busca la palabra GROCERY. Di «Agua, por favor».','¿Qué compro aquí?',['Flores','Comida'],1],
 [6,'La floristería','1774 Lexington Ave','Mira los colores. Di tu color favorito.','¿Qué compro aquí?',['Flores','Pescado'],0],
 [7,'Santa Cecilia','120 E 106 St','Mira la entrada y la puerta grande.','¿Qué es Santa Cecilia?',['Una tienda','Una iglesia'],1]
];
let idx=0;
const stamps=new Set();
function progress(){
  $('count').textContent='Mi paseo · '+stamps.size+' de 9 sellos';
  $('stampRow').replaceChildren();
  stops.forEach((s,i)=>{
    let b=button('stampRow',stamps.has(i)?'✓':String(i+1),()=>visit(i),stamps.has(i)?'stamped':'');
    b.setAttribute('aria-label',s[1]+(stamps.has(i)?', con sello':''));b.setAttribute('aria-current',i===idx?'step':'false');
  });
  $('feedback').textContent=stamps.size===9?'¡Nueve sellos! ¿Qué lugar te gusta más?':stamps.has(idx)?'¡Muy bien! Tienes el sello de este lugar.':'';
}
function tourMedia(){
  const [i,name]=stops[idx];
  return i===8?'<video controls playsinline preload="none" poster="fotos/8.jpg" aria-label="El mural de East Harlem" src="mural.mp4"></video>':'<img src="fotos/'+i+'.jpg" alt="'+name+'">';
}
function visit(n){
  idx=(n+stops.length)%stops.length;
  const [i,name,addr,task,q,opts,key]=stops[idx];
  $('media').innerHTML=tourMedia();$('stopTitle').textContent=name;$('address').textContent=addr;
  $('task').textContent=task;$('quiz').textContent=q;$('answers').replaceChildren();
  opts.forEach((s,j)=>{
    const b=button('answers',s,()=>{
      if(j===key){
        stamps.add(idx);progress();
        for(let el of $('answers').children)el.disabled=true;
        b.classList.add('correct');
      }else{b.disabled=true;b.classList.add('incorrect');$('feedback').textContent='Mira otra vez. Puedes intentarlo de nuevo.'}
    });
    if(stamps.has(idx)){b.disabled=true;if(j===key)b.classList.add('correct')}
  });
  const target=idx===0?'40.7947722,-73.9423542':addr+', Manhattan, New York';
  $('maps').href='https://www.google.com/maps/search/?api=1&hl=es&query='+encodeURIComponent(target);
  $('street').href='https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=40.7947722%2C-73.9423542&hl=es';
  $('street').hidden=idx!==0;progress();$('stops').scrollTop=0;
}
function setMode(m){
  if(mode===m)return;
  mode=m;const game=m==='play';
  $('play').setAttribute('aria-pressed',game);$('tour').setAttribute('aria-pressed',!game);
  $('game').hidden=!game;$('walk').hidden=game;$('stats').hidden=!game;
  if(!game){cancelAnimationFrame(anim);visit(idx)}
  else{
    $('media').replaceChildren();fit();
    if(moving&&!turn){last=performance.now();anim=requestAnimationFrame(advance)}
  }
  window.scrollTo(0,0);
}
$('tour').onclick=()=>setMode('tour');$('play').onclick=()=>setMode('play');
$('next').onclick=()=>visit(idx+1);$('prev').onclick=()=>visit(idx-1);
$('enlarge').onclick=()=>{
  $('media').querySelector('video')?.pause();
  modal(stops[idx][1],tourMedia(),'lightbox');
};
reset();
toggleMap();
new ResizeObserver(fit).observe($('world'));
document.fonts.ready.then(fit);fit();
