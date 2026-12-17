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
const loc=[0,6,7], crossings=['A','B','C','D','E','F'];
const links=[[0,1],[1,6],[6,4],[1,2],[2,7],[7,3],[3,0],[4,5],[5,0]];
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
function label(a,b,f,txt){
  const p=pt[a],q=pt[b],x=p[0]+(q[0]-p[0])*f,y=p[1]+(q[1]-p[1])*f;
  if(screen([x,y])[1]>H-32)return;
  let dir=angle(p,q);if(Math.abs(dir)>Math.PI/2)dir+=Math.PI;
  map.save();map.translate(...screen([x,y]));map.rotate(dir);map.textAlign='center';map.textBaseline='middle';
  map.font='600 '+Math.max(12,Math.min(16,11*S))+'px Arial, sans-serif';
  map.lineWidth=3.6;map.lineJoin='round';map.strokeStyle=aerial?'#111b':'#fff';map.strokeText(txt,0,0);
  map.fillStyle=aerial?'#fff':'#4b5757';map.fillText(txt,0,0);map.restore();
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
  label(0,1,.49,'E 111 St');label(2,3,.64,'E 112 St');if(S>.8)label(4,5,.5,'E 110 St');
  if(S>.92){label(1,2,.48,'Lexington Ave');label(0,3,.53,'Third Ave')}
  else if(S>.52){label(1,2,.48,'Lexington');label(0,3,.6,'Third Ave')}
}
function fit(){
  W=base.clientWidth;H=base.clientHeight;if(!W||!H)return;
  D=Math.min(window.devicePixelRatio||1,2);
  for(const cv of [base,overlay]){cv.width=Math.round(W*D);cv.height=Math.round(H*D)}
  const small=W<550||H<440;
  const gap=small?52:73;
  S=Math.max(.2,Math.min((W-(small?87:120))/446,(H-2*gap-22)/340));
  ox=W/2-74*S;oy=(H-24)/2-180*S;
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
