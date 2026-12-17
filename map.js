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
const flowerWalk=[8,0,9,1,6,1,0,8];
let walkNodes=flowerWalk,south=false;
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
  const scale=Math.min((width-38)/397,(height-54)/394);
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
  map.translate(mid[0]+u*shift,mid[1]+v*shift);map.rotate(dir);
  map.textAlign='center';map.textBaseline='middle';map.lineWidth=3.6;map.lineJoin='round';
  map.strokeStyle=onPhoto?'#111e':'#fff';map.strokeText(text,0,0);
  map.fillStyle=onPhoto?'#fff':'#354445';map.fillText(text,0,0);map.restore();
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
  const n=south?106:111,compact=Math.min(W,H)<350;
  label(0,1,'Calle '+n);label(2,3,'Calle '+(n+1));label(4,5,'Calle '+(n-1));
  label(4,2,south?'Av. Park':compact?'Lexington':'Av. Lexington');
  label(5,3,south?(compact?'Lexington':'Av. Lexington'):(compact?'3.ª Avenida':'Tercera Avenida'));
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
let turning=false;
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
  base.setAttribute('aria-label',south?'Calles 105 a 107, entre las avenidas Park y Lexington':'Calles 110 a 112, entre la avenida Lexington y la Tercera Avenida');
  if(aerial&&!maps.has(area)&&!pending.has(area)){
    const task=loadArea(area).catch(()=>{if(south===area)aerial=false}).finally(()=>{
      pending.delete(area);
      if(south===area&&active==='direcciones'){layerControls();fit()}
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

function drawPeople(t=0){
  if(!W||!H)return;
  const c=people;c.setTransform(D,0,0,D,0,0);c.clearRect(0,0,W,H);

  const ink='#273b36';
  function circle(x,y,r,color,stroke='',width=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill();
    if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke()}
  }
  function stroke(path,color,w=2){c.strokeStyle=color;c.lineWidth=w;c.stroke(new Path2D(path))}
  function shape(path,color,border=ink,w=2){const v=new Path2D(path);c.fillStyle=color;c.fill(v);if(border){c.lineWidth=w;c.strokeStyle=border;c.stroke(v)}}
  c.lineJoin='round';c.lineCap='round';
  const p=screen(pos);

  // Top view, as in the original TouchDesigner map. The bill points forward.
  function person(x,y){
    const phase=turning||!moving?0:Math.sin(t/80);
    c.save();c.translate(x,y);
    const scale=clamp(S*.84,.78,1.15);
    c.scale(scale,scale);
    function oval(x,y,a,b,fill){
      c.beginPath();c.ellipse(x,y,a,b,0,0,Math.PI*2);c.fillStyle=fill;c.fill();
    }
    circle(0,0,17.5,'#17252b','white',2.5);
    for(const j of [-1,1])oval(j*5,8+j*phase*3,4,6,'#f2e5d5');
    oval(0,2,14,9,'#208979');
    for(const j of [-1,1])oval(j*12,1-j*phase*2,3,4,'#cf946b');
    oval(0,-3,8,9,'#56322b');
    {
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

  person(...p);
}
const credits='<p class="fine">Calles basadas en la <a target="_blank" rel="noopener" href="https://data.cityofnewyork.us/d/inkn-q76z">red vial de NYC OTI</a>. El plano es un esquema. Vista aérea recortada con rótulos de juego sobre <a target="_blank" rel="noopener" href="https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f">NYC Orthos 2024</a>, © Ciudad de Nueva York, NYC OTI, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>';
$('credit').onclick=()=>{modal('El mapa').innerHTML=credits};
