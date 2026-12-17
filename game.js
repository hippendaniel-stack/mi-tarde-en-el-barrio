'use strict';
const places=['El mural','La floristería','Tamales Lupita'],pics=[8,6,1];
const names=['el mural','la floristería','Tamales Lupita'];
const descriptions=['Mural de una mujer con una bicicleta azul delante','Flores de colores en la floristería','Entrada de Tamales Lupita'];
const coats=['#208979','#e58036','#9858b7'];
let at,dest,pos,yaw,coat=0,energy,money,friend,flower,won,food,step,route,turn,relative,moving,wrong,mode='play',last=0,anim=0;
function button(parent,label,fn,kind=''){
  const el=document.createElement('button');el.className=kind;
  el.append(label);el.onclick=fn;$(parent).append(el);return el;
}
const markers=places.map((s,i)=>{
  const b=button('markers',s,()=>go(i),'marker m'+i);b.setAttribute('aria-label',i?'Ir a '+names[i]:'Ir al mural');return b;
});
function positionMarkers(){
  markers.forEach((b,i)=>{
    const [x,y]=screen(pt[loc[i]]);
    const narrow=W<550||H<440;
    const pad=b.offsetWidth/2+5;
    // Leave room between location labels and the player's direction arrow.
    const below=i!==2;
    let dy=(below?1:-1)*(narrow?37:48);
    if(i===1 && (at===1 || dest===1)) dy=narrow?52:68;
    if(i===0 && (at===0 || dest===0)) dy=narrow?42:55;
    atPoint(b,[Math.min(W-pad,Math.max(pad,x)),Math.min(H-36,Math.max(22,y+dy))]);
  });
}
function reset(){
  cancelAnimationFrame(anim);at=dest=0;pos=pt[0];yaw=angle(pos,pt[3]);energy=78;friend=12;money=8;flower='';won=food=moving=false;step=0;route=[];turn='';wrong=0;
  ui();
}
function getPath(a,b){
  const queue=[[0,[a]]],seen=new Set();
  while(queue.length){
    queue.sort((a,b)=>a[0]-b[0]);
    const [cost,p]=queue.shift(),n=p[p.length-1];
    if(n===b)return p.slice(1);
    if(seen.has(n))continue;seen.add(n);
    for(const [i,j] of links){
      const k=n===i?j:n===j?i:-1;
      if(k>=0&&!seen.has(k))queue.push([cost+distance(pt[n],pt[k]),[...p,k]]);
    }
  }
}
function go(d){
  if(moving||d===at)return;
  dest=d;moving=true;route=getPath(loc[at],loc[d]);ask();
}
function ask(){
  const bearing=angle(pos,pt[route[0]]),delta=Math.atan2(Math.sin(bearing-yaw),Math.cos(bearing-yaw));
  relative=step++%2===0;wrong=0;
  turn=relative?(Math.abs(delta)<Math.PI/4?'Recto':Math.abs(delta)>3*Math.PI/4?'Media vuelta':delta>0?'Derecha':'Izquierda'):['Este','Sur','Oeste','Norte'][(Math.round(bearing/(Math.PI/2))+4)%4];
  ui();
}
function answer(a,b){
  if(!turn||!moving)return;
  if(a!==turn){
    wrong++;b.classList.add('incorrect');b.disabled=true;
    $('msg').textContent=wrong===1?'Inténtalo otra vez.':relative?'Fíjate en la flecha amarilla.':'Mira la brújula del mapa.';
    return;
  }
  turn='';yaw=angle(pos,pt[route[0]]);last=performance.now();ui('¡Bien! Vamos.');anim=requestAnimationFrame(advance);
}
function advance(t){
  if(!moving||turn||mode!=='play')return;
  const p=pt[route[0]],r=distance(pos,p),v=reduced.matches?r:Math.min(.07,Math.max(0,(t-last)/1000))*152;last=t;
  if(r<=v){
    pos=p;const n=route.shift();
    if(!route.length){at=dest;moving=false;energy=Math.max(12,energy-9);ui();return}
    if(n<6){ask();return}
    yaw=angle(pos,pt[route[0]]);
  }else pos=pos.map((a,i)=>a+(p[i]-a)*v/r);
  drawPeople(t);anim=requestAnimationFrame(advance);
}
function ui(note=''){
  $('cash').textContent='$'+money;$('energy').value=energy;$('love').value=friend;
  $('strength').title='Energía '+energy+'%';$('friends').title='Amistad '+friend+'%';
  $('bag').textContent=flower?'Una flor '+flower:'Mochila vacía';
  $('goal').textContent=won?'¡Le diste una flor a Ana!':flower?'Vuelve al mural con la flor.':'Dale una flor a Ana.';
  $('where').textContent=moving?'Destino':'Estás en';$('place').textContent=places[dest];
  $('photo').src='fotos/'+pics[dest]+'.jpg';$('photo').alt=descriptions[dest];$('photo').className='photo'+dest;
  $('opts').replaceChildren();$('route').replaceChildren();$('msg').textContent=note;
  $('travel').hidden=moving;$('target').hidden=!turn;
  $('sidebar').classList.toggle('directing',moving);
  $('opts').className=moving?'choices':'';
  markers.forEach((b,i)=>{
    b.disabled=moving||i===at;b.classList.toggle('current',i===dest);
    b.hidden=moving&&dest!==i;
  });
  const action=(t,f,c='')=>button('opts',t,f,c);
  if(moving){
    $('ask').textContent=turn?(relative?'¿Qué hago ahora?':'¿Hacia dónde camino?'):'En camino…';
    if(turn){
      const next=route[0]===loc[dest]?names[dest]:'el cruce '+crossings[route[0]];
      $('target').textContent='Ve '+(next.startsWith('el ')?'al '+next.slice(3):'a '+next);
      const words=relative?['Izquierda','Derecha','Recto','Media vuelta']:['Norte','Sur','Este','Oeste'];
      words.forEach(s=>{let b=action(s,()=>answer(s,b))});
      $('msg').textContent=relative?'La flecha amarilla indica hacia dónde miro.':'Usa la brújula para elegir una dirección.';
    }
  }else{
    if(at===0){
      $('ask').textContent=won?'«¡Qué flor tan bonita!»':flower?'Ana está aquí. ¿Le das la flor?':'Ana te espera en el mural.';
      if(won)action('Jugar otra vez',reset,'primary');
      if(flower)action('Dar la flor',()=>{friend=100;flower='';won=true;ui()},'primary');
      if(!won)action('Hablar con Ana',()=>ui(flower?'«¡Me gusta mucho ese color!»':'«¡Hola! Me gustan mucho las flores».'));
      if(!flower)action('Descansar',()=>{energy=100;ui('¡Ya tengo energía!')});
    }else if(at===1){
      $('ask').textContent=flower?'Ya tienes una flor '+flower+'.':won?'¡Qué bonitas son las flores!':'¿Qué flor quieres para Ana?';
      if(!flower&&!won)for(let f of ['roja','amarilla'])action('Una '+f+' · $3',()=>{
        if(money<3)return ui('Necesito tres dólares.');
        money-=3;flower=f;ui();
      });
    }else{
      $('ask').textContent=food?'¡Qué rico el tamal!':'¿Tienes hambre?';
      if(!food)action('Un tamal, por favor · $2',()=>{
        if(money<2||(!flower&&!won&&money<5))return ui('Guardo mi dinero para la flor.');
        money-=2;energy=100;food=true;ui('¡Tengo energía!');
      });
    }
    const first=flower||won?0:1;
    [first,...[0,1,2].filter(i=>i!==first)].filter(i=>i!==at).forEach(i=>button('route',places[i],()=>go(i),i===first?'suggest':''));
  }
  if(mode==='play'){
    $('sidebar').scrollTop=0;positionMarkers();drawPeople();
    if(turn && $('world').getBoundingClientRect().top<0) $('world').scrollIntoView({block:'start'});
  }
}
function drawPeople(t=0){
  if(!W||!H)return;
  const c=people;c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  const points=pt.map(screen);
  const ink='#273b36';
  function circle(x,y,r,color,stroke='',width=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function stroke(path,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))}
  function shape(path,color,border=ink,w=2){const v=new Path2D(path);c.fillStyle=color;c.fill(v);if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke(v)}}
  c.lineJoin='round';c.lineCap='round';
  const p=screen(pos);
  for(const n of loc)circle(...points[n],6,'#1557aa','white',2);
  if(moving){
    const destPoint=points[route[0]];
    c.beginPath();c.moveTo(...p);c.lineTo(...destPoint);c.lineWidth=8;c.strokeStyle='#fffce9';c.stroke();
    c.setLineDash([3,10]);c.lineWidth=5;c.strokeStyle='#00775f';c.stroke();c.setLineDash([]);
    circle(...destPoint,13,'#f16a44','#fff9e8',3);
    if(route[0]!==loc[dest]){
      c.font='bold 15px Arial, sans-serif';c.textAlign='center';c.fillStyle='white';c.fillText(crossings[route[0]],destPoint[0],destPoint[1]+5);
    }else circle(...destPoint,5,'white');
  }
  // Top view, as in the original TouchDesigner map. The bill points forward.
  function person(x,y,dir,ana){
    const phase=ana||!moving||turn?0:Math.sin(t/80);
    c.save();c.translate(x,y);c.rotate(dir+Math.PI/2);
    const scale=ana ? .8 : Math.min(1.18,Math.max(.87,S*.84));
    c.scale(scale,scale);
    function oval(x,y,a,b,fill){
      c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    }
    circle(0,0,17.5,'#17252b','white',2.5);
    for(const j of [-1,1])oval(j*5,8+j*phase*3,4,6,'#f2e5d5');
    oval(0,2,14,9,ana?'#d65546':coats[coat]);
    for(const j of [-1,1])oval(j*12,1-j*phase*2,3,4,'#cf946b');
    oval(0,-3,8,9,'#56322b');
    if(ana){circle(0,3,4,'#854a38');circle(1,-7,4,'#854a38')}
    else{
      oval(0,-7,7,6,'#dc9e73');
      oval(0,-5,8,6,'#32639a');
      shape('M-8 -9 Q-9 -17 0 -20 Q9 -17 8 -9 Q0 -12 -8 -9Z','#ffcf27','#453021',1.3);
      // Keep the bearing visible in every game state, including between questions.
      const arrow='M-10 -22L0 -41 10 -22 0 -26Z';
      stroke(arrow,'white',5);
      shape(arrow,'#ffcd14','#152024',2.2);
    }
    c.restore();
  }
  person(points[0][0]+(W<550?37:52),points[0][1]-(W<550?7:12),-2.7,true);
  person(...p,yaw,false);
}
function modal(title,content,kind=''){
  $('dialogTitle').textContent=title;$('details').innerHTML=content;
  $('dialog').className=kind;$('dialog').showModal();
}
$('close').onclick=()=>$('dialog').close();
$('dialog').onclick=e=>{const d=$('dialog'),r=d.getBoundingClientRect();if(e.target===d&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))d.close()};
$('dialog').onclose=()=>{$('details').replaceChildren()};
$('look').onclick=()=>{
  modal('Mi ropa','<p>Elige el color de tu chaqueta.</p><div id="colors"></div>');
  ['Verde','Naranja','Morada'].forEach((s,i)=>{
    const b=button('colors',s,()=>{coat=i;$('dialog').close();drawPeople()},'');
    b.style.borderLeft='8px solid '+coats[i];b.setAttribute('aria-pressed',i===coat);
  });
};
$('restart').onclick=()=>{
  modal('¿Empezamos de nuevo?','<p>Volverás al mural con ocho dólares y la mochila vacía.</p><div id="confirm"></div>');
  button('confirm','Seguir jugando',()=>$('dialog').close());
  button('confirm','Empezar de nuevo',()=>{$('dialog').close();reset()},'primary');
};
$('see').onclick=()=>modal(places[dest],'<img src="'+$('photo').src+'" alt="'+descriptions[dest]+'">','lightbox');
const credits='<p class="fine">Calles basadas en la <a target="_blank" rel="noopener" href="https://data.cityofnewyork.us/d/inkn-q76z">red vial de NYC OTI</a>. El plano es un esquema. Vista aérea recortada con rótulos de juego sobre <a target="_blank" rel="noopener" href="https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f">NYC Orthos 2024</a>, © City of New York, NYC OTI, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>';
$('credit').onclick=()=>modal('El mapa',credits);
$('help').onclick=()=>modal('Cómo jugar',mode==='play'?'<p>Estás en el mural con Ana. Ve a la floristería, compra una flor y vuelve para dársela.</p><p>Toca un lugar en el mapa o elige su nombre. Sigue los puntos hasta el próximo cruce.</p><p><b>¿Qué hago ahora?</b> La flecha amarilla indica hacia dónde mira el chico. Elige izquierda, derecha, recto o media vuelta.</p><p><b>¿Hacia dónde camino?</b> Usa la brújula. El norte está arriba y el oeste está a la izquierda.</p><p>Come un tamal o descansa en el mural para recuperar energía.</p>'+credits:'<p>Mira las fotos y el video de El Barrio. Responde las preguntas para conseguir nueve sellos.</p><p>Elige un número para visitar otro lugar. Google Maps y Street View se abren en otra pestaña.</p><p>Para volver al juego, pulsa «Mi tarde».</p>');
