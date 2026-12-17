'use strict';
const $ = id => document.getElementById(id);
// Project the six NYC street centerline intersections to Web Mercator.
// Origin is the top left corner of tile 77228,98481 at zoom 18.
const corners=[[-73.942351166084,40.794763581966],[-73.943948996469,40.79544379778],[-73.943484525646,40.796081251285],[-73.94187733142,40.795414126685],[-73.944407927661,40.794816695399],[-73.942811358023,40.794139710018]];
function merc([lng,lat]){
  return [2**26*(lng+180)/360-77228*256,2**25*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-98481*256];
}
let pt=corners.map(merc);
function project([x,y],[u,v],[a,b]){
  let dx=a-u,dy=b-v,t=((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy);
  return [u+dx*t,v+dy*t];
}
pt.push(project(merc([-73.9442667,40.7950167]),pt[4],pt[1]), project(merc([-73.943241,40.7956969]),pt[2],pt[3]));
const angle=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]);
const distance=(p,q)=>Math.hypot(q[1]-p[1],q[0]-p[0]);
const base=$('map'),overlay=$('people'),map=base.getContext('2d'),people=overlay.getContext('2d');
// La cámara usa el rumbo de Leo. El eje vertical de la pantalla siempre apunta al frente.
const between=(i,j,k)=>pt[i].map((a,n)=>a+(pt[j][n]-a)*k);
pt.push(between(0,3,.64),between(0,1,.5));
// Las entradas son aproximaciones sobre el eje de la calle, no puntos de navegación peatonal.
pt.push(between(2,3,.94),between(2,3,.285),between(5,0,.1),between(2,3,.51),between(4,1,.48));
const northPoints=pt;
// Segunda vista de El Barrio, entre las avenidas Park y Lexington, calles 105 a 107.
const southPoints=[
  [-73.946280411651,40.792253642334],[-73.947756703241,40.792877881661],
  [-73.947272413388,40.793550010991],[-73.945785550181,40.792929704771],
  [-73.948258778164,40.792208982236],[-73.946773271439,40.791577712478]
].map(pair=>{const [x,y]=merc(pair);return [x+768,y-640]});
southPoints[9]=southPoints[0].map((v,i)=>(v+southPoints[1][i])/2);
let south=false;
let pos=pt[8],yaw=angle(pt[8],pt[0]),moving=false;
let W=0,H=0,D=1,S=1,ox=0,oy=0,rotation=0,cosR=1,sinR=0;
let aerial=true;
const maps=new Map(),pending=new Map();
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const noMotion=()=>reduced.matches||!!progress.direcciones?.still;
const shortAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const clamp=(v,low,high)=>Math.min(high,Math.max(low,v));
function screen([x,y]){
  return [ox+S*(x*cosR-y*sinR),oy+S*(x*sinR+y*cosR)];
}
// El plano queda fijo durante cada paso. Se incluyen las cinco calles aun en pantallas estrechas.
function framing(width,height){
  const scale=Math.min((width-38)/397,(height-54)/(south?413:394));
  const bias=10;
  const maxSpan=752*scale;
  let w=width,h=height;
  if(width>height){
    w=Math.min(width,Math.floor((maxSpan-.5*(height+2*bias))/.88));
  }else{
    h=Math.min(height,Math.floor((maxSpan-.5*width)/.88-2*bias));
  }
  return [w,h,scale];
}
function camera(){
  rotation=-Math.PI/2-yaw;
  cosR=Math.cos(rotation);sinR=Math.sin(rotation);
  const [cx,cy]=pt[9];
  ox=W/2-S*(cx*cosR-cy*sinR);
  oy=H/2+10-S*(cx*sinR+cy*cosR);
}
function drawCity(c){
  c.fillStyle='#e0e6de';c.fillRect(-4000,-4000,8000,8000);
  c.save();c.translate(...pt[2]);c.rotate(angle(pt[2],pt[3]));
  const block=distance(pt[2],pt[3]),street=distance(pt[2],pt[1]);
  for(let i=-8;i<=8;i++){
    for(let j=-6;j<=6;j++){
      c.fillStyle='#d4dcd4';c.fillRect(block*j+23,i*street+20,block-46,street-40);
      c.fillStyle='#e3e8e0';c.fillRect(block*j+25,i*street+22,block-50,street-44);
    }
  }
  for(const [border,color] of [[2,'#bdc7c0'],[0,'#fff']]){
    for(let i=-8;i<=8;i++){
      c.fillStyle=color;
      c.fillRect(-4000,street*i-12-border,8000,24+border*2);
      c.fillRect(block*i-17-border,-4000,34+border*2,8000);
    }
  }
  c.restore();
}
// Rótulos neutros. Se evita escribir encima de Leo o de la flecha.
function label(a,b,text){
  const onPhoto=aerial&&maps.has(south);
  const p=screen(pt[a]),q=screen(pt[b]),player=screen(pos);
  let dir=angle(p,q);
  if(dir>Math.PI/2+.025)dir-=Math.PI;
  if(dir<-Math.PI/2+.025)dir+=Math.PI;
  if(Math.abs(Math.abs(dir)-Math.PI/2)<.025&&dir>0)dir-=Math.PI;
  const u=Math.cos(dir),v=Math.sin(dir),vertical=Math.abs(v)>.7;
  const mid=[(p[0]+q[0])/2,(p[1]+q[1])/2];
  const dim=vertical?H:W,across=vertical?W:H;
  const center=vertical?mid[1]:mid[0],side=vertical?mid[0]:mid[1];
  if(side<8||side>across-8)return;
  const size=clamp(Math.min(W,H)/22,10.5,17);
  map.save();map.font='600 '+size+'px Arial, sans-serif';
  const half=map.measureText(text).width/2;
  let x=clamp(center,half+6,dim-half-6);
  const near=vertical?player[0]:player[1],along=vertical?player[1]:player[0];
  if(!vertical&&H<300&&Math.abs(side-near)>55&&Math.abs(center-along)<26){
    x=clamp(center+half+13,half+6,dim-half-6);
  }
  if(Math.abs(side-near)<32){
    const pad=clamp(S*.84,.78,1.15);
    const lo=along-(vertical?46:28)*pad-half,hi=along+28*pad+half;
    if(x>lo&&x<hi){
      x=lo>half+5&&(hi>dim-half-5||x-lo<hi-x)?lo:hi;
      if(x<half+4||x>dim-half-4){map.restore();return}
    }
  }
  const shift=(x-center)/(vertical?v:u);
  const sx=mid[0]+u*shift,sy=mid[1]+v*shift;
  streetText.push(box(sx,sy,vertical?size+3:2*half+3,vertical?2*half+3:size+3));
  map.translate(sx,sy);map.rotate(dir);
  map.textAlign='center';map.textBaseline='middle';map.lineWidth=3.6;map.lineJoin='round';
  map.strokeStyle=onPhoto?'#111e':'#fff';map.strokeText(text,0,0);
  map.fillStyle=onPhoto?'#fff':'#354445';map.fillText(text,0,0);map.restore();
}
// Todos los sitios del plano comparten el mismo estilo, incluido el destino.
// La posición no depende de la respuesta ni del itinerario elegido.
function mapPlaces(){
  const list=walks.filter(w=>!!w.south===south).map(w=>({
    id:w.goal,name:w.title,short:w.id==='salon'?'El salón':w.title
  }));
  if(walk?.id==='floristeria')list.push({id:walk.start,name:'Ana',short:'Ana'});
  return list;
}
function box(x,y,w,h){return {x,y,w,h}}
function intersects(a,b,gap=0){
  return Math.abs(a.x-b.x)<(a.w+b.w)/2+gap && Math.abs(a.y-b.y)<(a.h+b.h)/2+gap;
}
const streetText=[];
function planPlaces(places){
  const size=clamp(Math.min(W,H)/37,11,15),tight=Math.min(W,H)<420;
  map.font='bold '+size+'px Arial, sans-serif';
  const [px,py]=screen(pos),d=clamp(S*.84,.78,1.15);
  // Se reserva el espacio de Leo y de su flecha. Al andar, Leo sube en pantalla.
  const player=box(px,py-12*d,(mapTeam().length>1?59:41)*d,66*d);
  const path=box(px,py/2,41*d,py+40*d);
  const corners=pt.slice(0,6).map(p=>box(...screen(p),12,12));
  const roads=blocks.map(([i,j])=>{
    const [x,y]=screen(pt[i]),[u,v]=screen(pt[j]);
    return box((x+u)/2,(y+v)/2,Math.abs(u-x)+12,Math.abs(v-y)+12);
  });
  const anchors=places.map(p=>box(...screen(pt[p.id]),12,12));
  const pad=tight?4:7,margin=tight?3:6;
  const candidates=places.map(({id,name,short},index)=>{
    const {x,y}=anchors[index],road=alongBlock[id];
    const vertical=road&&Math.abs(Math.sin(angle(screen(pt[road[0]]),screen(pt[road[1]]))))>.7;
    const choices=[];
    const lines=[short];
    if(short==='Tamales Lupita')lines.push('Tamales\nLupita');
    if(name!==short&&!tight)lines.push(name);
    for(const text of lines){
      const rows=text.split('\n');
      const w=Math.ceil(Math.max(...rows.map(s=>map.measureText(s).width)))+pad*2;
      const h=Math.ceil((size+2)*rows.length)+(tight?5:8);
      for(const [u,v] of [[0,-1],[0,1],[-1,0],[1,0]]){
        const across=!road||vertical===!!u;
        for(const gap of (tight?[16,25,40,58]:[25,39,57,80])){
          for(const shift of [0,-.32,.32,-.55,.55,-.8,.8,-1.05,1.05,-1.4,1.4]){
            const a=x+u*(w/2+gap)+v*shift*w;
            const b=y+v*(h/2+gap)+u*shift*h;
            const card=box(clamp(a,w/2+margin,W-w/2-margin),clamp(b,h/2+margin,H-h/2-margin),w,h);
            const dx=clamp(x,card.x-w/2,card.x+w/2)-x;
            const dy=clamp(y,card.y-h/2,card.y+h/2)-y;
            const dist=Math.hypot(dx,dy);
            if(dist<12||intersects(card,player,2)||streetText.some(r=>intersects(r,card,2)))continue;
            let cost=dist*1.45+Math.hypot(card.x-x,card.y-y)*.45+(across?0:21);
            if(text!==name)cost+=text===short?8:7;
            if(!tight&&text!==name)cost+=14;
            if(intersects(card,path,1))cost+=3000;
            if(roads.some(r=>intersects(r,card)))cost+=37;
            if(corners.some(r=>intersects(r,card)))cost+=80;
            if(anchors.some(r=>intersects(r,card,1)))cost+=130;
            choices.push({...card,id,cost,rows,ax:x,ay:y,dx,dy,dist});
          }
        }
      }
    }
    return choices.sort((a,b)=>a.cost-b.cost);
  });
  // Colocar primero los sitios con menos espacio libre. Probar también el orden
  // inverso, para distribuir los dos pares de comercios que están casi juntos.
  const bySpace=candidates.slice().sort((a,b)=>(b[0]?.cost||0)-(a[0]?.cost||0));
  function cutsLine(c,other){
    for(const t of [.25,.5,.75,1]){
      if(Math.abs(c.ax+c.dx*t-other.x)<other.w/2+2&&Math.abs(c.ay+c.dy*t-other.y)<other.h/2+2)return true;
    }
    return false;
  }
  const conflict=(a,b)=>intersects(a,b,3)||cutsLine(a,b)||cutsLine(b,a);
  let best,score=Infinity;
  for(const order of [bySpace,candidates,candidates.slice().reverse(),bySpace.slice().reverse()]){
    const labels=[];let total=0;
    for(const choices of order){
      const card=choices.find(c=>!labels.some(other=>conflict(c,other)));
      if(!card){total=Infinity;break}
      labels.push(card);total+=card.cost;
    }
    if(total<score){score=total;best=labels}
  }
  if(best)return best;
  // En pantallas muy pequeñas, conservar los nombres aunque una línea deba acortarse.
  const fallback=[];
  for(const choices of bySpace){
    const card=choices.find(c=>!fallback.some(other=>intersects(c,other,1)));
    if(card)fallback.push(card);
  }
  return fallback;
}
// Una misma capa de botones para el plano y la vista aérea. Los nombres
// tienen idéntico aspecto, incluso cuando se espera una respuesta concreta.
let pickPlace=null,regionSouth=false;
function placeButtons(cards){
  const layer=$('mapNames');
  if(!layer)return;
  if(!pickPlace||moving){layer.replaceChildren();return}
  Object.assign(layer.style,{left:base.style.left,top:base.style.top,width:W+'px',height:H+'px'});
  const buttons=Array.from(layer.children);
  const available=walks.filter(w=>!!w.south===south);
  for(const w of available){
    const card=cards.find(c=>c.id===w.goal);
    if(!card)continue;
    let b=buttons.find(el=>el.dataset.place===w.id);
    if(!b){
      b=button(layer,'',()=>{if(pickPlace&&!moving)pickPlace(w)},'mapName');
      b.dataset.place=w.id;
      b.setAttribute('aria-label',w.title);
    }
    // El área táctil incluye un pequeño margen sin cubrir los otros nombres.
    Object.assign(b.style,{left:(card.x-card.w/2-1.4)+'px',top:(card.y-card.h/2-1.4)+'px',
      width:(card.w+2.8)+'px',height:(card.h+2.8)+'px'});
  }
  for(const b of buttons){
    if(!available.some(w=>w.id===b.dataset.place&&cards.some(c=>c.id===w.goal)))b.remove();
  }
}
function overview(w=null){
  if(w)regionSouth=!!w.south;
  setArea(regionSouth);
  moving=false;pos=pt[w?w.goal:1];yaw=angle(pt[1],pt[2]);
  $('area').textContent=south?'Calles 110–112':'Calle 106';
}
function mapChoice(handler,allowSouth=true){
  pickPlace=handler;
  $('area').hidden=!allowSouth;
  $('area').onclick=()=>{
    regionSouth=!regionSouth;
    if(active==='colores'){
      state.site=null;save();
    }
    if(active)renderGame();else showMenu();
  };
}

function drawPlaces(){
  map.save();
  const places=mapPlaces();
  const cards=planPlaces(places);
  placeButtons(cards);
  const ink='#203643';
  map.lineJoin='round';map.lineCap='round';
  for(const {ax,ay,dx,dy,dist} of cards){
    const inset=Math.min(14,dist*.57);
    const x=ax+dx*inset/dist,y=ay+dy*inset/dist;
    map.beginPath();map.moveTo(x,y);map.lineTo(ax+dx,ay+dy);
    map.strokeStyle='#fff';map.lineWidth=3.6;map.stroke();
    map.strokeStyle=ink;map.lineWidth=1.4;map.stroke();
    map.beginPath();map.arc(x,y,3.2,0,Math.PI*2);
    map.fillStyle=ink;map.fill();map.strokeStyle='#fff';map.lineWidth=1.5;map.stroke();
  }
  map.textAlign='center';map.textBaseline='middle';
  for(const {x,y,w,h,rows} of cards){
    map.beginPath();map.roundRect(x-w/2,y-h/2,w,h,3);
    map.fillStyle='#fffffff5';map.fill();map.lineWidth=1;map.strokeStyle='#536874';map.stroke();
    map.fillStyle=ink;
    rows.forEach((s,i)=>map.fillText(s,x,y+.5+(i-(rows.length-1)/2)*13));
  }
  map.restore();
}
function paint(t=0){
  if(!W||!H)return;
  camera();
  const c=map;
  c.setTransform(D,0,0,D,0,0);c.save();
  c.translate(ox,oy);c.rotate(rotation);c.scale(S,S);
  if(aerial&&maps.has(south))c.drawImage(maps.get(south),-512,-256,1152,896);
  else drawCity(c);
  c.restore();
  streetText.length=0;
  const n=south?106:111,compact=Math.min(W,H)<350;
  label(0,1,'Calle '+n);label(2,3,'Calle '+(n+1));label(4,5,'Calle '+(n-1));
  label(4,2,south?'Av. Park':compact?'Lexington':'Av. Lexington');
  label(5,3,south?(compact?'Lexington':'Av. Lexington'):(compact?'3.ª Avenida':'Tercera Avenida'));
  drawPlaces();
  drawPeople(t);
}
function fit(){
  const world=$('world'),width=world.clientWidth,height=world.clientHeight-40;
  if(!width||height<1)return;
  [W,H,S]=framing(width,height);
  D=Math.min(window.devicePixelRatio||1,2);
  for(const cv of [base,overlay]){
    cv.style.width=W+'px';cv.style.height=H+'px';
    cv.style.left=Math.floor((width-W)/2)+'px';cv.style.top=Math.floor((height-H)/2)+'px';
    const w=Math.round(W*D),h=Math.round(H*D);
    if(cv.width!==w)cv.width=w;
    if(cv.height!==h)cv.height=h;
  }
  paint();
}
let turning=false,tripBearing=0;
function clearTransition(){
  $('oldMap')?.remove();turning=false;
}
function travel(end,heading,walkTime,done){
  const start=pos;
  // Fundido entre dos vistas fijas. Nunca se animan ángulos ni niveles de zoom.
  const turnTime=!noMotion()&&Math.abs(shortAngle(heading-yaw))>.03?320:0;
  if(turnTime){
    const previous=document.createElement('canvas');
    previous.id='oldMap';previous.setAttribute('aria-hidden','true');
    previous.width=base.width;previous.height=base.height;
    previous.style.cssText=base.style.cssText;
    previous.getContext('2d').drawImage(base,0,0);
    overlay.before(previous);
  }
  const ease=x=>x*x*(3-2*x);
  moving=true;turning=turnTime>0;
  yaw=heading;paint();
  const begin=performance.now();
  const advance=t=>{
    if(active!=='direcciones'||!moving)return;
    const elapsed=noMotion()?turnTime+walkTime:Math.max(0,t-begin);
    if(elapsed<turnTime){
      const prev=$('oldMap');
      if(prev)prev.style.opacity=1-ease(elapsed/turnTime);
      frameId=requestAnimationFrame(advance);return;
    }
    if(turning)clearTransition();
    const ratio=walkTime?ease(clamp((elapsed-turnTime)/walkTime,0,1)):1;
    pos=start.map((v,j)=>v+(end[j]-v)*ratio);
    if(ratio<1){drawPeople(t);frameId=requestAnimationFrame(advance);return}
    moving=false;done();
  };
  frameId=requestAnimationFrame(advance);
}
async function loadArea(area){
  let sources;
  if(area){
    const res=await fetch('calle106.json');
    if(!res.ok)throw new Error('No se pudo cargar la vista aérea.');
    sources=await res.json();
  }
  const tiles=[];
  for(let x=-4;x<=4;x++)for(let y=-2;y<=4;y++){
    const tile=new Image();
    tile.src=area?sources[tiles.length]:'aerial/'+x+'_'+y+'.jpg';
    tiles.push([tile,x,y]);
  }
  await Promise.all(tiles.map(([im])=>im.decode()));
  const mosaic=document.createElement('canvas');
  mosaic.width=9*256;mosaic.height=7*256;
  const ctx=mosaic.getContext('2d');
  for(const [tile,x,y] of tiles)ctx.drawImage(tile,(x+4)*256,(y+2)*256,256,256);
  ctx.fillStyle='rgba(252,250,239,.1)';ctx.fillRect(0,0,mosaic.width,mosaic.height);
  maps.set(area,mosaic);
}
function setArea(area){
  south=area;pt=south?southPoints:northPoints;
  const areaTitle=south?'Calles 105 a 107, entre las avenidas Park y Lexington':'Calles 110 a 112, entre la avenida Lexington y la Tercera Avenida';
  base.setAttribute('aria-label',areaTitle+'. '+mapPlaces().map(p=>p.name).join(', ')+'.');
  if(aerial&&!maps.has(area)&&!pending.has(area)){
    const task=loadArea(area).catch(()=>{if(south===area)aerial=false}).finally(()=>{
      pending.delete(area);
      if(south===area){layerControls();fit()}
    });
    pending.set(area,task);
  }
  layerControls();
}
function layerControls(){
  const ready=aerial&&maps.has(south);
  $('layer').disabled=aerial&&pending.has(south);
  $('layerName').textContent=$('layer').disabled?'Cargando…':ready?'Ver plano':'Vista aérea';
  $('credit').textContent=ready?'© Nueva York · CC BY 4.0':'Calles · NYC OTI';
}
$('layer').onclick=()=>{aerial=!aerial;setArea(south);fit()};

function mapTeam(){
  if(typeof active!=='undefined'&&active==='lugares'&&state?.team!=null)return irTeams[state.team].people;
  return ['Leo'];
}
function teamPortrait(names){
  const icon=el('canvas');
  icon.setAttribute('aria-hidden','true');
  icon.width=168;icon.height=126;
  const c=icon.getContext('2d');
  c.translate(84,63);c.scale(3,3);
  paintTeam(c,names,0,false);
  return icon;
}
function drawPeople(t=0){
  if(!W||!H)return;
  const c=people;c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);
  const [x,y]=screen(pos);
  const scale=clamp(S*.84,.78,1.15);
  const size=tripBearing?Math.min(scale,Math.min(x,W-x,y,H-y)/45):scale;
  c.save();c.translate(x,y);
  if(tripBearing)c.rotate(tripBearing);
  c.scale(size,size);
  paintTeam(c,mapTeam(),turning||!moving?0:Math.sin(t/80),true);
  c.restore();
}
function paintTeam(c,names,phase,arrow){
  const ink='#273b36';
  function circle(x,y,r,color,stroke='',width=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function stroke(path,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))}
  function shape(path,color,border=ink,w=2){const v=new Path2D(path);c.fillStyle=color;c.fill(v);if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke(v)}}
  function oval(x,y,a,b,fill){
    c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
  }
  c.lineJoin='round';c.lineCap='round';
  for(const [i,name] of names.entries()){
    c.save();
    if(names.length===2){c.translate(i?13:-13,0);c.scale(.69,.69)}
    const skin=name==='Luis'?'#a96945':'#cf946b';
    const stride=i?-phase:phase;
    circle(0,0,17.5,'#17252b','white',2.5);
    for(const j of [-1,1])oval(j*5,8+j*stride*3,4,6,'#f2e5d5');
    oval(0,2,14,9,name==='Ana'?'#c54664':name==='Luis'?'#e67d28':'#208979');
    for(const j of [-1,1])oval(j*12,1-j*stride*2,3,4,skin);
    oval(0,-3,8,9,'#56322b');
    if(name==='Ana'){
      oval(0,-8,7,6,skin);oval(0,-4,9,9,'#442727');
      circle(0,2,4,'#f1b99c');circle(0,7,5,'#673434');
    }else{
      oval(0,-7,7,6,name==='Leo'?'#dc9e73':skin);
      oval(0,-5,8,6,name==='Leo'?'#32639a':'#933420');
      shape('M-8 -9 Q-9 -17 0 -20 Q9 -17 8 -9 Q0 -12 -8 -9Z',name==='Leo'?'#ffcf27':'#fff4e0','#453021',1.3);
    }
    c.restore();
  }
  if(arrow){
    const tip='M-10 -22L0 -41 10 -22 0 -26Z';
    stroke(tip,'white',5);
    shape(tip,'#ffcd14','#152024',2.2);
  }
}
const credits='<p class="fine">Calles basadas en la <a target="_blank" rel="noopener" href="https://data.cityofnewyork.us/d/inkn-q76z">red vial de NYC OTI</a>. El plano es un esquema. Vista aérea recortada con rótulos de juego sobre <a target="_blank" rel="noopener" href="https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f">NYC Orthos 2024</a>, © Ciudad de Nueva York, NYC OTI, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>';
$('credit').onclick=()=>{modal('El mapa').innerHTML=credits};
