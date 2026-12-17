'use strict';
const $ = id => document.getElementById(id);
// Project the six NYC street centerline intersections to Web Mercator.
// Origin is the top left corner of tile 77228,98481 at zoom 18.
const corners=[[-73.942351166084,40.794763581966],[-73.943948996469,40.79544379778],[-73.943484525646,40.796081251285],[-73.94187733142,40.795414126685],[-73.944407927661,40.794816695399],[-73.942811358023,40.794139710018]];
function merc([lng,lat]){
  return [2**26*(lng+180)/360-77228*256,2**25*(1-Math.asinh(Math.tan(lat*Math.PI/180))/Math.PI)-98481*256];
}
const pt=corners.map(merc);
function project([x,y],[u,v],[a,b]){
  let dx=a-u,dy=b-v,t=((x-u)*dx+(y-v)*dy)/(dx*dx+dy*dy);
  return [u+dx*t,v+dy*t];
}
pt.push(project(merc([-73.9442667,40.7950167]),pt[4],pt[1]), project(merc([-73.943241,40.7956969]),pt[2],pt[3]));
const angle=(p,q)=>Math.atan2(q[1]-p[1],q[0]-p[0]);
const distance=(p,q)=>Math.hypot(q[1]-p[1],q[0]-p[0]);
const base=$('map'),overlay=$('people'),map=base.getContext('2d'),people=overlay.getContext('2d');
let W=0,H=0,D=1,S=1,ox,oy,aerial=false,tiles=[],mapReady=false;
function screen([x,y]){return [ox+x*S,oy+y*S]}
function atPoint(el,[x,y]){el.style.left=x+'px';el.style.top=y+'px'}
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
function drawCity(c){
  c.fillStyle='#e0e6de';c.fillRect(-4000,-4000,8000,8000);
  c.save();c.translate(...pt[2]);c.rotate(.506);
  for(let i=-8;i<=8;i++){
    for(let j=-6;j<=6;j++){
      c.fillStyle='#d4dcd4';c.fillRect(341*j+23,i*178+20,295,138);
      c.fillStyle='#e3e8e0';c.fillRect(341*j+25,i*178+22,291,134);
    }
  }
  for(const [border,color] of [[2,'#bdc7c0'],[0,'#fff']]){
    for(let i=-8;i<=8;i++){
      c.fillStyle=color;
      c.fillRect(-4000,178*i-12-border,8000,24+border*2);
      c.fillRect(341*i-17-border,-4000,34+border*2,8000);
    }
  }
  c.restore();
}
function label(a,b,f,txt,offset=0){
  const p=pt[a],q=pt[b],x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f;
  if(screen([x,y])[1]>H-32||screen([x,y])[1]<15)return;
  let dir=angle(p,q);if(Math.abs(dir)>Math.PI/2)dir+=Math.PI;
  map.save();map.translate(...screen([x,y]));map.rotate(dir);map.textAlign='center';map.textBaseline='middle';
  map.font='600 '+Math.max(12,Math.min(16,11*S))+'px Arial, sans-serif';
  map.lineWidth=3.6;map.lineJoin='round';map.strokeStyle=aerial?'#111b':'#fff';map.strokeText(txt,0,offset);
  map.fillStyle=aerial?'#fff':'#4b5757';map.fillText(txt,0,offset);map.restore();
}
function paint(){
  if(!W||!H)return;
  const c=map;c.setTransform(D,0,0,D,0,0);c.save();c.translate(ox,oy);c.scale(S,S);
  if(aerial&&mapReady){
    c.fillStyle="#d6dcd7";c.fillRect(-5000,-5000,10000,10000);
    for(let [tile,x,y] of tiles)c.drawImage(tile,x*128,y*128,128.35,128.35);
    c.fillStyle="rgba(252,250,239,.13)";c.fillRect(-4000,-4000,8000,8000);
  }else drawCity(c);
  c.restore();
  label(0,1,.49,'E 111 St',-18);label(2,3,.64,'E 112 St');if(S>.8)label(4,5,.5,'E 110 St');
  if(S>.92){label(1,2,.48,'Lexington Ave');label(0,3,.28,'Third Ave',19)}
  else if(S>.5){label(1,2,.48,'Lexington')}
}
function fit(){
  W=base.clientWidth;H=base.clientHeight;if(!W||!H)return;
  D=Math.min(window.devicePixelRatio||1,2);
  for(const cv of [base,overlay]){cv.width=Math.round(W*D);cv.height=Math.round(H*D)}
  const small=W<550||H<440;

  S=Math.max(.2,Math.min((W-(small?108:165))/414,(H-(small?138:200))/178));
  ox=W/2-61*S;oy=(H-20)/2-254*S;
  paint();positionMarkers();drawPeople();
}
function setLayer(){
  $('layerName').textContent=aerial?'Ver plano':'Vista aérea';
  $('credit').textContent=aerial?'© City of New York · CC BY 4.0':'Calles · NYC OTI';
  fit();
}
async function toggleMap(){
  if(!mapReady){
    $('layer').disabled=true;$('layerName').textContent='Cargando…';tiles=[];
    for(let x=-4;x<=4;x++)for(let y=-2;y<=4;y++){
      let im=new Image();im.src='aerial/'+x+'_'+y+'.jpg';tiles.push([im,x,y]);
    }
    try{await Promise.all(tiles.map(([im])=>im.decode()));mapReady=true}
    catch{$('layerName').textContent='Volver a intentar';return}
    finally{$('layer').disabled=false}
  }
  aerial=!aerial;setLayer();
}
$('layer').onclick=toggleMap;

// The short walk starts on Third Avenue, just north of E 111th Street.
const between=(i,j,k)=>pt[i].map((a,n)=>a+(pt[j][n]-a)*k);
pt.push(between(0,3,.64),between(0,1,.5));
const walkNodes=[8,0,9,1,6,1,0,8];
let pos=pt[8],yaw=angle(pt[8],pt[0]),moving=false,walkingStep=0,coat=0;
const coats=['#208979'];
function positionMarkers(){
  for(const [id,n,d] of [['ana',8,-1],['shop',6,1]]){
    const b=$(id),[x,y]=screen(pt[n]),pad=b.offsetWidth/2+6;
    atPoint(b,[Math.min(W-pad,Math.max(pad,x)),Math.max(24,Math.min(H-40,y+d*(W<560||H<440?56:74)))]);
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

  const end=walkingStep<4?4:7;
  const finishPoint=points[walkNodes[end]];
  if(walkingStep<7){
    const target=points[walkNodes[walkingStep+1]];
    const future=walkNodes.slice(walkingStep+1,end+1).map(n=>points[n]);
    const path=(pts,color,width,dash=[])=>{
      c.beginPath();c.moveTo(...pts[0]);for(const q of pts.slice(1))c.lineTo(...q);
      c.setLineDash(dash);c.lineWidth=width;c.strokeStyle=color;c.stroke();c.setLineDash([]);
    };
    if(future.length>1){
      path(future,'#ffffffe6',6);
      path(future,'#275b89',3,[4,6]);
    }
    path([p,target],'#fff',10);path([p,target],'#125bc4',6);
    circle(...finishPoint,7,'#145492','white',2.5);
    circle(...target,10,'#0a50ab','white',3);
    circle(...target,3,'white');
  }
  // Top view, as in the original TouchDesigner map. The bill points forward.
  function person(x,y,dir,ana){
    const phase=ana||!moving?0:Math.sin(t/80);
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

  person(points[8][0]+(W<550?33:45),points[8][1]+7,-2.7,true);
  person(...p,yaw,false);
}
const credits='<p class="fine">Calles basadas en la <a target="_blank" rel="noopener" href="https://data.cityofnewyork.us/d/inkn-q76z">red vial de NYC OTI</a>. El plano es un esquema. Vista aérea recortada con rótulos de juego sobre <a target="_blank" rel="noopener" href="https://nyc.maps.arcgis.com/home/item.html?id=423f15185bd04f8dad8d99fba736772f">NYC Orthos 2024</a>, © City of New York, NYC OTI, <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a>.</p>';
$('credit').onclick=()=>{modal('El mapa').innerHTML=credits};
