import {buildTowerBrace} from './performance-parts.js';
import {mechanicalFloorY} from './mechanical-layout.js';
import * as THREE from 'three';
import {buildFormulaFrame} from './formula-model.js';
import {precisionKit} from './precision-kit.js';
export function buildChassis(ctx){
 if(ctx.c.body==='formula')return buildFormulaFrame(ctx);
 const {c,l,k,m,part,low}=ctx,{W,L,wb,R,floor,belt,frontBase,rearBase,engineZ}=l,p=precisionKit(k,m,low),root=part('chassis','Structural chassis'),y=floor+.08,rail=W*.66,carbon=['carbonTub','raceTub'].includes(c.chassis),mat=carbon?m.carbon:m.frame;
 buildTowerBrace(ctx,root);
 const cockpit=p.assembly(root,'chassis-floor','성형 바닥판 · 크로스멤버 · 터널');
 const mono=['monocoque','carbonTub','raceTub','honeycomb','extruded','skateboard'].includes(c.chassis);
 // Pressed floor with footwells, an integrated transmission tunnel and stiffening beads.
 k.grid(cockpit,low?24:40,low?36:64,(u,v)=>{const x=(u*2-1)*W*.72,z=(v-.5)*wb,tunnel=c.chassis==='skateboard'?0:.055*Math.exp(-((x/.16)**4)),foot=-.014*Math.sin(v*Math.PI)**2*Math.sin(u*Math.PI*2)**2,bead=.006*Math.cos(v*Math.PI*28)**12;return[x,c.powertrain==='ice'?Math.max(mechanicalFloorY(c,l,x,z),y+tunnel+foot+bead):mechanicalFloorY(c,l,x,z)+bead*.12,z];},mat);
 for(const z of [-wb*.42,0,wb*.42])for(const side of [-1,1]){const inner=c.powertrain==='ice'?.24:l.mechanical.pack.outer+.04;beam(cockpit,k,p,mat,[side*inner,y-.025,z],[side*W*.7,y-.025,z],.048,.048);}
 const rails=p.assembly(root,'chassis-rails','사이드 실 · 중공 레일 · 결합부');
 if(c.chassis==='spaceframe'){
  for(const side of [-1,1]){
   const x=side*rail;for(const height of [y+.02,belt-.11])tube(rails,k,p,m,[x,height,-wb*.46],[x,height,wb*.46],.024);
   for(let i=0;i<4;i++){const z=-wb*.46+i*wb*.23,a=[x,y+.02,z],b=[x,belt-.11,z+wb*.23];tube(rails,k,p,m,a,b,.02);tube(rails,k,p,m,[x,belt-.11,z],[x,y+.02,z+wb*.23],.02);gusset(rails,p,m,[x,y+.025,z],side);}
   for(const z of [-wb*.46,wb*.46])tube(rails,k,p,m,[x,y+.02,z],[x,belt-.11,z],.022);
  }
 }else if(['ladder','perimeter'].includes(c.chassis)){
  const x=W*(c.chassis==='perimeter'?.73:.44);
  for(const side of [-1,1]){
   const pts=c.chassis==='perimeter'?[[side*W*.4,y,-L*.86],[side*x,y,-wb*.35],[side*x,y,wb*.35],[side*W*.4,y,L*.86]]:[[side*x,y,-L*.86],[side*x,y,L*.86]];
   for(let i=0;i<pts.length-1;i++)beam(rails,k,p,mat,pts[i],pts[i+1],.13,.115);
   for(let i=0;i<7;i++){const z=-wb*.44+i*wb*.88/6;p.fastener(rails,[side*(x+.06),y,z],side>0?'x':'-x',.009);}
  }
  const crossZ=c.powertrain==='ice'?Array.from({length:5},(_,i)=>-wb*.45+i*wb*.9/4):[-wb*.45,l.mechanical.pack.z-l.mechanical.pack.length/2-.12,l.mechanical.pack.z+l.mechanical.pack.length/2+.12,wb*.45];
  for(const z of crossZ)beam(rails,k,p,mat,[-x,y,z],[x,y,z],.07,.085);
 }else if(c.chassis==='backbone'){
  beam(rails,k,p,mat,[0,y+.05,-wb*.51],[0,y+.05,wb*.51],.29,.19);
  for(const z of [-wb*.4,wb*.4])for(const side of [-1,1])beam(rails,k,p,mat,[0,y+.04,z*.76],[side*rail,y+.04,z],.1,.08);
 }else if(carbon){
  // Four connected moulded surfaces describe each deep tub sill and return lip.
  for(const side of [-1,1]){
   const length=frontBase-rearBase;for(let surface=0;surface<4;surface++)k.grid(rails,low?20:36,3,(u,v)=>{const z=rearBase+u*length,bulge=Math.sin(u*Math.PI)*.025,inner=side*(rail-.09),outer=side*(rail+.075+bulge),bottom=y+.008,top=y+(c.chassis==='raceTub'?.31:.25)-.04*Math.cos(u*Math.PI*2);if(surface===0)return[inner+(outer-inner)*v,bottom,z];if(surface===1)return[outer,bottom+(top-bottom)*v,z];if(surface===2)return[outer+(inner-outer)*v,top,z];return[inner,top+(bottom-top)*v,z];},mat,surface>1);
   for(const z of [rearBase,frontBase])p.plate(rails,[[-.083,0],[.083,0],[.083,.25],[-.083,.25]],[],.013,mat,[side*rail,y,z]);
  }
 }else{
  const depth=c.chassis==='skateboard'?.15:c.chassis==='extruded'?.17:.115;
  for(const side of [-1,1]){beam(rails,k,p,mat,[side*rail,y+depth*.3,-wb*.5],[side*rail,y+depth*.3,wb*.5],.125,depth);for(const z of [-wb*.42,0,wb*.42]){const bracket=p.plate(rails,[[-.08,-.08],[.08,-.08],[.08,.08],[-.08,.08]],[[0,0,.027]],.012,m.cast,[side*rail,y+depth*.85,z],'y',.003);for(const dz of [-.052,.052])p.fastener(rails,[side*rail,y+depth*.87,z+dz],'y',.006);}}
 }
 if(mono){
  const walls=p.assembly(root,'bulkheads','벌크헤드 · 서비스 개구부');
  for(const z of [frontBase,l.mechanical.cabinRear]){
   const height=carbon?.36:.23,width=W*.67,holes=[[0,height*.58,.065],[-width*.58,height*.55,.043],[width*.58,height*.55,.043]],outline=[[-width,0],[-width,height*.73],[-width*.83,height],[width*.83,height],[width,height*.73],[width,0]];
   const lower=Array.from({length:25},(_,i)=>{const x=width-i*width*2/24;return[x,Math.max(0,mechanicalFloorY(c,l,x,z)-y+.012)];});
   const usable=holes.filter(([x,yy,r])=>yy-r>Math.max(...[-r,0,r].map(dx=>mechanicalFloorY(c,l,x+dx,z)-y))+.025);
   p.plate(walls,[...outline.slice(0,5),...lower],usable,.018,mat,[0,y,z],'z',.003);
   k.pipe(walls,lower.map(([x,yy])=>[x,y+yy+.003,z+.014]),.004,m.seal,40);
   for(const side of [-1,1])p.fastener(walls,[side*width*.82,y+height*.74,z+.015],'z',.007);
  }
  if(c.chassis==='honeycomb')for(let i=0;i<18;i++){const x=-W*.62+i*W*1.24/17;p.annulus(walls,.02,.015,.025,m.damper,[x,y+.035,rearBase+.025],'z');}
 }
 const cradles=p.assembly(root,'subframes','앞뒤 서브프레임 · 서스펜션 타워');
 for(const z of [-wb/2,wb/2]){
  for(const side of [-1,1]){
   const a=[side*W*.56,y+.06,z-.19],b=[side*W*.56,y+.06,z+.19];beam(cradles,k,p,m.frame,a,b,.065,.07);
   for(const end of [-1,1])beam(cradles,k,p,m.frame,[0,y+.04,z+end*.29],[side*W*.56,y+.06,z+end*.23],.065,.07);
   const topY=c.body==='formula'?Math.max(R+.15,belt-.12)+.08:l.suspensionTop(z),x=side*W*.64;
   const outline=[[-.09,0],[-.07,topY-y-.025],[-.025,topY-y+.015],[.025,topY-y+.015],[.07,topY-y-.025],[.09,0]];
   const bracket=p.plate(cradles,outline,[[0,(topY-y)*.55,.028]],.019,m.cast,[x,y,z]);
   for(const dz of [-.13,.13]){tube(cradles,k,p,m,[side*W*.56,y+.08,z+dz],[x,topY-.03,z],.017);p.joint(cradles,[side*W*.56,y+.08,z+dz],.024,'z');}
   p.annulus(cradles,.068,.032,.02,m.cast,[x,topY,z],'y');for(let i=0;i<3;i++){const a=i*Math.PI*2/3;p.fastener(cradles,[x+Math.cos(a)*.05,topY+.015,z+Math.sin(a)*.05],'y',.006);}
   const end=Math.sign(z)*(L-.25);beam(cradles,k,p,m.frame,[side*W*.56,y+.05,z],[side*W*.46,y+.05,end],.075,.065);
  }
 }
 const crash=p.assembly(root,'crash-structures','크래시 박스 · 크래시 빔');
 for(const side of [-1,1])for(const end of [-1,1]){const z=end*(L-.29);beam(crash,k,p,m.frame,[side*W*.46,y+.04,z-end*.1],[side*W*.46,y+.04,z+end*.05],.09,.075);for(let i=0;i<3;i++)k.box(crash,.1,.004,.005,m.darkMetal,side*W*.46,y+.08,z-end*.075+i*.045,.001);}
 for(const end of [-1,1])beam(crash,k,p,m.frame,[-W*.65,y+.04,end*(L-.23)],[W*.65,y+.04,end*(L-.23)],.1,.07);
 if(c.powertrain!=='ev'){
  const mounts=p.assembly(root,'engine-mounts','엔진 마운트 · 고무 절연 부싱 · 주조 브래킷'),ew=c.engine[0]==='F'?.68:c.engine[0]==='I'?.28:.53;
  for(const side of [-1,1]){
   const x=side*(ew*.5+.045),mountY=floor+.145;
   beam(mounts,k,p,m.cast,[side*W*.46,y+.04,engineZ],[x,mountY-.014,engineZ],.047,.035);
   // A lower cup, rubber isolator and inner crush sleeve form a sandwich;
   // the upper arm meets the engine casting rather than ending in free space.
   p.lathe(mounts,[[.012,-.009],[.034,-.009],[.038,-.003],[.038,.01],[.033,.013],[.032,.001],[.012,.001],[.012,-.009]],m.cast,[x,mountY,engineZ]);
   p.lathe(mounts,[[.012,0],[.031,0],[.034,.007],[.03,.014],[.033,.023],[.03,.03],[.012,.03],[.012,0]],m.rubber,[x,mountY,engineZ]);
   p.sleeve(mounts,[x,mountY-.01,engineZ],[x,mountY+.039,engineZ],.012,m.chrome,.006);
   p.panel(mounts,.065,.007,.065,m.cast,[x,mountY+.033,engineZ],.019);
   beam(mounts,k,p,m.cast,[x,mountY+.034,engineZ],[side*ew*.46,floor+.193,engineZ],.04,.022);
   p.fastener(mounts,[x,mountY+.039,engineZ],'y',.008);
   for(const dz of [-.022,.022])p.fastener(mounts,[side*ew*.46,floor+.204,engineZ+dz],'y',.005);
  }
 }
}
function beam(g,k,p,mat,a,b,width,height){
 const length=new THREE.Vector3(...a).distanceTo(new THREE.Vector3(...b)),wall=Math.min(width,height)*.16,outline=[[-width/2,-height/2],[width/2,-height/2],[width/2,height/2],[-width/2,height/2]],hole=[[-width/2+wall,-height/2+wall],[-width/2+wall,height/2-wall],[width/2-wall,height/2-wall],[width/2-wall,-height/2+wall]];
 const o=p.plate(g,outline,[hole],length,mat,new THREE.Vector3(...a).lerp(new THREE.Vector3(...b),.5).toArray(),'z',.0015);o.quaternion.setFromUnitVectors(new THREE.Vector3(0,0,1),new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).normalize());return o;
}
function tube(g,k,p,m,a,b,r){p.sleeve(g,a,b,r,m.frame,r*.76);for(const end of [a,b])p.collar(g,end,new THREE.Vector3(...b).sub(new THREE.Vector3(...a)).toArray(),r*1.08,.005,m.weld);}
function gusset(g,p,m,at,side){p.plate(g,[[-.055,0],[.055,0],[.055,.09]],[[-.0,.025,.012]],.006,m.frame,at,'x',.002);}
