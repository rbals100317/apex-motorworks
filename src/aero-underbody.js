import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';
import {fasciaMap} from './exterior-fascia.js';
import {underbodyPoint,lowerSidePoint,smooth} from './body-envelope.js';

function closedSurface(k,g,nu,nv,map,material,thickness){
 for(const bottom of [false,true])k.grid(g,nu,nv,(u,v)=>{const a=map(u,v);if(bottom)a[1]-=thickness;return a;},material,bottom);
 for(let edge=0;edge<4;edge++)k.grid(g,edge<2?nv:nu,1,(u,v)=>{const a=map(...(edge===0?[0,u]:edge===1?[1,u]:edge===2?[u,0]:[u,1]));a[1]-=thickness*v;return a;},material);
}

export function buildUnderbodyAero(ctx,g){
 const {c,l,k,m,low}=ctx,p=precisionKit(k,m,low),s=surfaceKit(k,low);
 if(c.flatFloor||c.diffuser>0){
  const tray=p.assembly(g,'contoured-undertray','성형 언더트레이 · 휠 회피부 · 곡면 디퓨저'),z1=c.flatFloor?l.L:-l.L+.68;
  closedSurface(k,tray,low?8:16,low?64:104,(u,v)=>underbodyPoint(l,u*2-1,-l.L+(z1+l.L)*v),m.carbon,.012);
  if(c.flatFloor)for(const side of [-1,1])for(const z of [-l.wb*.25,l.wb*.25]){const a=underbodyPoint(l,side*.82,z);p.fastener(tray,[a[0],a[1]-.014,a[2]],'-y',.0045);}
 }
 if(c.splitter>0){
  const splitter=p.assembly(g,'front-splitter','라운드 스플리터 · 롤드 에지 · 범퍼 고정부'),projection=c.splitter/100,map=fasciaMap(l,true),half=Math.abs(underbodyPoint(l,1,l.L)[0]);
  const outline=Array.from({length:low?25:41},(_,i)=>{const q=-1+i*2/((low?25:41)-1),a=underbodyPoint(l,q,l.L);return[a[0]+q*projection*.16,-a[2]-projection*(1-.27*q*q)];});
  const rootZ=Math.max(l.wb/2+l.archReach+.008,l.L-.20);outline.push([half*.965,-rootZ],[-half*.965,-rootZ]);
  p.plate(splitter,s.rounded(outline,.18),[],.014,m.trim,[0,l.floor-.004,0],'y',.002);
  if(c.splitter>=8)for(const side of [-1,1]){
   const a=underbodyPoint(l,side*.56,l.L),b=map(side*.56,.10,-.002);a[1]=l.floor+.006;a[2]+=projection*.68;
   k.rod(splitter,a,b,.0045,m.darkMetal,low?8:12);for(const point of [a,b]){k.sphere(splitter,.007,m.chrome,...point);p.fastener(splitter,point,'y',.004);}
  }
 }
 if(c.sideSkirt!=='standard'){
  const skirts=p.assembly(g,'sculpted-side-skirts','곡면 사이드 스커트 · 테이퍼 팁 · 닫힌 단면'),a=-l.wb/2+l.archReach,b=l.wb/2-l.archReach;
  for(const side of [-1,1])closedSurface(k,skirts,low?32:56,4,(u,v)=>{
   const z=a+(b-a)*u,root=lowerSidePoint(l,z,1,side),taper=Math.sin(Math.PI*u)**.55,reach=(c.sideSkirt==='venturi'?.105:.065)*taper;
   return[root[0]+side*(-.018+v*(.018+reach)),root[1]-.003+.006*Math.sin(v*Math.PI)*taper,z];
  },m.trim,.012);
 }
 if(c.diffuser>0){
  const diffuser=p.assembly(g,'rear-diffuser','곡면 디퓨저 · 라운드 스트레이크 · 연속 하부 패널'),count=c.diffuser*2+1;
  for(let i=0;i<count;i++){
   const q=-.65+i*1.3/(count-1),x=underbodyPoint(l,q,-l.L)[0],top=[],bottom=[];
   for(let j=0;j<=12;j++){const t=j/12,z=-l.L+.65-t*.65,a=underbodyPoint(l,q,z),y=a[1]-.013;top.push([-a[2],y]);bottom.unshift([-a[2],y-(.02+.062*smooth(t))]);}
   p.plate(diffuser,s.rounded([...top,...bottom],.14),[],.005,m.trim,[x,0,0],'x',.001);
  }
 }
 for(const side of [-1,1])for(let i=0;i<c.canards;i++){
  const canard=p.assembly(g,`canard-${side}-${i}`,'스윕 카나드 · 곡면 블레이드'),z=l.L*.82,t=.22+i*.15;
  closedSurface(k,canard,low?12:20,4,(u,v)=>{const zz=z+(u-.5)*.25,a=l.sidePoint(zz,t,side),sweep=Math.sin(u*Math.PI)**.6;return[a[0]+side*v*.115*sweep,a[1]+v*.016+.009*Math.sin(v*Math.PI),a[2]+v*.055*sweep];},m.trim,.005);
 }
}
