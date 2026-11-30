import * as THREE from 'three';
import {V} from './model-kit.js';
import {surfaceKit} from './surface-kit.js';
import {precisionKit} from './precision-kit.js';
import {buildFascias} from './exterior-fascia.js';
import {detailDoor,detailMirror,finishBody} from './body-detail.js';
export function buildBody(ctx){
 const {c,l,k,m,part,low,doors,hoods,brakeLights}=ctx;
 const {L,W,wb,R,floor,belt,roof,frontBase,rearBase,roofFront,roofRear,roofW,baseW,shape,width,height,deckY,sidePoint,arch}=l;
 const {box,grid,rod,pipe,cyl,ring,sphere,quad,bolts}=k;
 const body=part('body','Sculpted outer shell'),cabin=part('body','Roof and glazing'),surface=surfaceKit(k,low),precision=precisionKit(k,m,low);
 body.userData.detail={id:'body-shell',label:'외장 패널 · 범퍼 · 펜더'};cabin.userData.detail={id:'greenhouse',label:'루프 · 유리 · 필러'};
 function seam(g,points,r=.0017){return pipe(g,points,r,m.seal,points.length*3);}
 function sideSkin(g,z0,z1,side){
  const intake=g.name==='Hinged door'&&c.enginePosition!=='front'&&c.powertrain!=='ev'&&['supercar','prototype','classic','wedge'].includes(c.body);
  if(intake){
   const map=(u,v,depth=0)=>{const point=sidePoint(z0+(z1-z0)*u,v,side);point[0]-=side*depth;return point;},opening=surface.rounded([[.055,.25],[.065,.72],[.35,.69],[.29,.47]],.1);
   const skin=surface.skin(g,[[0,0],[1,0],[1,1],[0,1]],[opening],map,m.paint,low?2:4);skin.name='Perforated door intake skin';skin.userData.keep=true;
   const duct=precision.assembly(g,'side-intake-'+side,'측면 흡기구 · 깊은 덕트');surface.wall(duct,opening,map,.037,m.darkMetal,.78);surface.loop(duct,opening,map,.0025,m.seal);
   surface.honeycomb(duct,opening,map,{xStep:low?.07:.04,yStep:low?.12:.08,depth:.022,r:.0015,material:m.dark});
  }else grid(g,Math.max(8,Math.ceil((z1-z0)*(low?22:44))),low?16:32,(u,v)=>sidePoint(z0+(z1-z0)*u,v,side),m.paint,side<0);
  const a=Math.max(z0,rearBase),b=Math.min(z1,frontBase);if(b>a)grid(g,low?8:20,2,(u,v)=>{const z=a+(b-a)*u,out=sidePoint(z,1,side);return[side*baseW*(1-v)+out[0]*v,(belt+.045)*(1-v)+out[1]*v,z];},m.paint,side<0);
 }
 const roundGlass=!shape.angular&&!shape.boxy,windowBack=shape.fourDoor||c.body==='hatch'?rearBase+.06:Math.max(rearBase+.09,roofRear-.18);
 const ease=t=>roundGlass?Math.sin(Math.max(0,Math.min(1,t))*Math.PI/2):t;
 const roofLine=z=>roof+(shape.boxy?0:.036)*Math.sin(Math.max(0,Math.min(1,(z-roofRear)/(roofFront-roofRear)))*Math.PI);
 const doorFront=Math.min(frontBase-.06,wb/2-arch*.65),doorBack=Math.max(rearBase+.12,-wb/2+arch*.65),doorMid=doorFront+(doorBack-doorFront)*.53;
 // Window coordinates live on one continuous greenhouse, so trims and movable
 // glass meet the roof and belt line with the same endpoints.
 function sideWindow(g,side,z0,z1){z0=Math.max(z0,windowBack);if(z1<=z0)return;const topAt=z=>{if(z>roofFront){const t=(frontBase-z)/(frontBase-roofFront);return[side*(baseW+(roofW-baseW)*t),belt+.045+(roof-belt-.045)*ease(t),z];}if(z<roofRear){const t=(z-rearBase)/(roofRear-rearBase);return[side*(baseW+(roofW*.96-baseW)*t),belt+.045+(roof-belt-.045)*ease(t),z];}return[side*roofW,roofLine(z),z];};
 const zs=[z0,...[roofRear,roofFront].filter(z=>z>z0&&z<z1),z1].sort((a,b)=>a-b);
 for(let i=0;i<zs.length-1;i++){const a=zs[i],b=zs[i+1];grid(g,low?2:5,3,(u,v)=>{const z=a+(b-a)*u,top=topAt(z);return[side*baseW*(1-v)+top[0]*v+.006*side*Math.sin(v*Math.PI),belt+.045+(top[1]-belt-.045)*v,z];},m.glass,side>0);}
 seam(g,zs.map(z=>topAt(z)),.008);seam(g,[[side*baseW,belt+.046,z0],[side*baseW,belt+.046,z1]],.007);
 }
 for(const side of [-1,1]){
  sideSkin(body,-L,doorBack-.004,side);sideSkin(body,doorFront+.004,L,side);
  const spans=shape.fourDoor?[[doorMid+.004,doorFront],[doorBack,doorMid-.004]]:[[doorBack,doorFront]];
  for(const [z0,z1]of spans){const g=part('body','Hinged door');sideSkin(g,z0,z1,side);
   for(const z of [z0,z1])seam(g,[sidePoint(z,.05,side),sidePoint(z,.5,side),sidePoint(z,1,side)]);
   seam(g,[sidePoint(z0,0,side),sidePoint((z0+z1)/2,0,side),sidePoint(z1,0,side)]);
   if(!shape.open)sideWindow(g,side,Math.max(z0,rearBase+.02),Math.min(z1,frontBase-.02));
   const mid=(z0+z1)/2;detailDoor(ctx,g,z0,z1,side);
   if(shape.spare){
    for(const y of [belt-.2,floor+.2]){const x=side*(width(z1-.04)+.022);box(g,.045,.055,.10,m.paint,x,y,z1-.04,.01);cyl(g,.021,.065,m.darkMetal,x+side*.015,y,z1-.04,'y');bolts(g,[[x+side*.026,y,z1-.069],[x+side*.026,y,z1-.012]],m.chrome,'x',.006);}
    box(g,.018,.035,z1-z0-.06,m.trim,side*(width(mid)+.018),belt-.26,mid,.006);
   }
   const rear=shape.fourDoor&&z1<doorFront-.01;const pivot=c.doors==='gullwing'&&!rear?[side*roofW,roof,(z0+z1)/2]:[side*width(z1)*.98,belt-.1,z1];g.position.copy(V(pivot));
   for(const o of g.children)o.position.sub(g.position);
   doors.push({group:g,side,hinge:V(pivot),rear:shape.fourDoor&&z1<doorFront-.01});
  }
  if(!shape.open){sideWindow(cabin,side,rearBase+.012,doorBack-.01);sideWindow(cabin,side,doorFront+.01,frontBase-.012);}
  if(windowBack>rearBase+.07){grid(cabin,low?8:18,5,(u,v)=>{const z=rearBase+(windowBack-rearBase)*u,t=Math.min(1,(z-rearBase)/(roofRear-rearBase)),y=belt+.045+(roof-belt-.045)*ease(t),x=side*(baseW+(roofW*.96-baseW)*t),out=sidePoint(z,1,side);return[out[0]*(1-v)+x*v,out[1]*(1-v)+y*v,z];},m.paint,side<0);}
  if(shape.fourDoor)rod(cabin,[side*baseW,belt+.04,doorMid],[side*roofW,roof-.005,doorMid],.025,m.seal);
  const frontDoor=doors.find(d=>d.side===side&&!d.rear).group,mirror=new THREE.Group();
  detailMirror(ctx,mirror,side,doorFront-.1);mirror.position.sub(frontDoor.position);frontDoor.add(mirror);
  // Wheel openings have thickness, a recessed liner and a swept shoulder.
  for(const z of [-wb/2,wb/2]){const lip=[],inner=[];for(let i=0;i<=32;i++){const a=Math.PI*i/32,zz=z+Math.cos(a)*arch;lip.push([side*(width(zz)+.003),R+Math.sin(a)*arch,zz]);inner.push([side*(width(zz)-.06),R+Math.sin(a)*(arch+.007),zz]);}pipe(body,lip,c.fenderWidth>4?.018:.008,c.fenderWidth>4?m.trim:m.paint,low?24:64);grid(body,32,1,(u,v)=>{const a=Math.PI*u,zz=z+Math.cos(a)*arch;return[side*(width(zz)-.065*v),R+Math.sin(a)*arch,zz];},m.dark,side<0);}
  box(body,.09,.075,Math.max(.35,wb-arch*2),m.paint,side*(W*.97),floor+.048,0,.025);
  if(shape.spare){box(body,.18,.055,Math.max(.35,wb-arch*1.8),m.darkMetal,side*(W+.025),floor+.012,0,.016);for(let i=0;i<3;i++)box(body,.009,.008,Math.max(.3,wb-arch*1.9),m.chrome,side*(W-.025+i*.045),floor+.044,0,.003);}


 }
 function deck(z0,z1,label,hingeZ){
  const g=part('body',label),front=z0>0,id=front?'bonnet':'rear-deck',holes=[],vents=[];
  g.userData.detail={id,label:front?'보닛 · 이중 패널 · 루버':'리어 데크 · 패널 보강'};
  const map=(q,t,depth=0)=>{const z=z0+(z1-z0)*t,x=q*width(z)*.86;return[x,deckY(x,z)-depth,l.surfaceZ(x,z)];};
  if(['vented','louver'].includes(c.hood)||(c.enginePosition==='rear'&&!front))for(const side of [-1,1]){
   const loop=surface.rounded([[side*.28,.26],[side*.28,.74],[side*.59,.74],[side*.63,.26]],.13);holes.push(loop);vents.push(loop);
  }
  const skin=surface.skin(g,[[-1,0],[1,0],[1,1],[-1,1]],holes,map,m.paint,low?2:4);skin.name='Curved '+id+' outer skin';skin.userData.keep=true;
  surface.wall(g,[[-1,0],[1,0],[1,1],[-1,1]],map,.014,m.paint,.993);
  surface.loop(g,[[-.998,.001],[.998,.001],[.998,.999],[-.998,.999]],(q,t)=>map(q,t,-.001),.0015,m.seal);
  const liner=precision.assembly(g,id+'-liner','패널 안쪽 · 프레스 보강 · 잠금 고리');
  for(const side of [-1,1]){
   const points=Array.from({length:10},(_,i)=>map(side*.82,.08+i*.84/9,.023));pipe(liner,points,.01,m.frame,24);
   for(const t of [.08,.92])precision.fastener(liner,map(side*.82,t,.029),'-y',.005);
  }
  for(const t of [.08,.92])pipe(liner,Array.from({length:12},(_,i)=>map(-.81+i*1.62/11,t,.023)),.009,m.frame,24);
  const latch=map(0,front?.9:.1,.023);rod(liner,[latch[0]-.02,latch[1],latch[2]],[latch[0]-.02,latch[1]-.022,latch[2]],.004,m.chrome);rod(liner,[latch[0]-.02,latch[1]-.022,latch[2]],[latch[0]+.02,latch[1]-.022,latch[2]],.004,m.chrome);rod(liner,[latch[0]+.02,latch[1]-.022,latch[2]],[latch[0]+.02,latch[1],latch[2]],.004,m.chrome);
  vents.forEach((loop,index)=>{const vent=precision.assembly(g,id+'-vent-'+index,'관통 루버 · 배출 덕트');surface.wall(vent,loop,map,.038,m.darkMetal,.9);surface.loop(vent,loop,map,.002,m.seal);const side=index===0?-1:1;
   for(let i=0;i<(c.hood==='louver'?8:5);i++){const t=.29+i*.41/((c.hood==='louver'?8:5)-1);grid(vent,8,3,(u,v)=>{const pos=map(side*(.3+u*.29),t+(v-.5)*.026,-.006);pos[1]+=(1-v)*.012;return pos;},m.paint);}
  });
  hoodExtras(g,z0,z1);g.userData.hinge=V([0,height(hingeZ),hingeZ]);g.userData.hoodDirection=hingeZ===z0?-1:1;hoods.push(g);return g;
 }
 function hoodExtras(g,z0,z1){const z=(z0+z1)*.5,len=z1-z0;if(len<.22)return;
  if(c.hood==='scoop'&&z>0){box(g,.42,.07,.35,m.paint,0,deckY(0,z)+.035,z,.035);box(g,.34,.045,.015,m.dark,0,deckY(0,z)+.03,z+.17,.012);}
  if(['center','dual'].includes(c.stripe)){for(const x of c.stripe==='dual'?[-.15,.15]:[0])grid(g,18,1,(u,v)=>{const zz=z0+(z1-z0)*u,xx=x+(v-.5)*(c.stripe==='dual'?.11:.23);return[xx,deckY(xx,zz)+.004,l.surfaceZ(xx,zz)];},m.stripe,true);}
 }
 const bonnet=deck(frontBase+.006,L-.004,'Bonnet',frontBase+.006);
 let rearDeck=null;if(!shape.bed)rearDeck=deck(-L+.004,rearBase-.006,'Rear engine cover',rearBase-.006);
 // Curved front/rear glass; the edge coordinates are also used by the pillars.
 function windscreen(front){const z0=front?frontBase:rearBase,z1=front?roofFront:roofRear,rw=front?roofW:roofW*.96;
  const glazing=grid(cabin,low?12:24,low?8:16,(u,v)=>l.glassPoint(front,u,v),m.glass,front);glazing.name=front?'Curved windshield':'Curved rear glass';glazing.userData.keep=true;
  for(let edge=0;edge<4;edge++)grid(cabin,low?12:24,2,(u,v)=>{const border=.016,q=edge===0?border*v:edge===1?1-border*v:u,t=edge===2?border*v:edge===3?1-border*v:u,point=l.glassPoint(front,q,t);point[2]+=(front?1:-1)*.001;return point;},m.seal,front);

  for(const side of [-1,1]){const edge=Array.from({length:9},(_,i)=>{const t=i/8;return[side*(baseW*(1-t)+rw*t),belt+.045+(roof-belt-.045)*ease(t),z0+(z1-z0)*t];});pipe(cabin,edge,.024,m.paint);pipe(cabin,edge.map(([x,y,z])=>[x-side*.012,y+.003,z]),.007,m.seal);}
  seam(cabin,[[-baseW,belt+.045,z0],[0,belt+.047,z0],[baseW,belt+.045,z0]],.008);
 }
 windscreen(true);if(!shape.open)windscreen(false);
 const roofSurface=(z0,z1,material)=>{const panel=grid(cabin,low?8:18,low?5:12,(u,v)=>{const z=z0+(z1-z0)*u,w=roofW*(1-.04*((roofFront-z)/(roofFront-roofRear))),x=(v*2-1)*w;const crown=l.roofCrown(v);return[x,roofLine(z)+crown,z];},material,true);panel.name='Crowned roof skin';panel.userData.keep=true;return panel;};
 if(!shape.open){if(shape.targa){roofSurface(roofRear,roofRear+.16,m.chrome);for(const s of [-1,1])rod(cabin,[s*roofW,roof,roofFront],[s*roofW*.96,roof,roofRear],.02,m.paint);}else roofSurface(roofRear,roofFront,m.paint);}
 else{for(const s of [-1,1]){ring(cabin,.15,.025,m.chrome,s*.35,belt+.13,rearBase+.12,'z',Math.PI);box(cabin,.3,.05,.24,m.leather,s*.35,belt-.02,rearBase+.15,.05);}rod(cabin,[-roofW,roof,roofFront],[roofW,roof,roofFront],.023,m.paint);}
 if(shape.rails)for(const side of [-1,1]){const x=side*roofW*.87;pipe(cabin,[[x,roof+.015,roofFront-.12],[x,roof+.07,roofFront-.25],[x,roof+.07,roofRear+.15],[x,roof+.02,roofRear+.06]],.015,m.chrome);}
 // Wipers follow the windscreen instead of hovering above the bonnet.
 for(const side of [-1,1]){rod(cabin,[side*baseW*.5,belt+.061,frontBase-.015],[side*baseW*.23,belt+.085,frontBase-.05],.006,m.dark);rod(cabin,[side*baseW*.23,belt+.085,frontBase-.05],[side*baseW*.72,belt+.11,frontBase-.075],.009,m.dark);}
 if(shape.bed){const bedY=belt-.23,bedLength=Math.max(.3,L+rearBase);box(body,W*1.7,.055,bedLength,m.dark,0,bedY,(-L+rearBase)/2,.02);for(let i=-5;i<=5;i++)box(body,.025,.018,bedLength-.1,m.darkMetal,i*W*.13,bedY+.037,(-L+rearBase)/2,.006);box(body,W*1.7,.28,.06,m.paint,0,bedY+.13,-L+.03,.02);}
 buildFascias(ctx,body);finishBody(ctx,body,cabin);
 if(shape.spare){const o=ring(body,R*.77,R*.21,m.rubber,0,belt+.05,-L-.18);cyl(body,R*.64,.08,m.wheel,0,belt+.05,-L-.29,'z');cyl(body,.06,.1,m.chrome,0,belt+.05,-L-.34,'z');}
 if(c.body==='prototype'){for(const side of [-1,1])for(let i=0;i<6;i++)box(body,.28,.018,.035,m.dark,side*W*.76,deckY(side*W*.76,-wb/2)+.018,-wb/2-.2+i*.07,.004);quad(cabin,[[0,roof,roofRear],[0,roof+.11,-L+.3],[0,belt+.05,-L+.13],[0,belt+.06,roofRear]],m.paint);}
 if(c.stripe==='side')for(const side of [-1,1])box(body,.008,.035,wb-arch*2,m.stripe,side*(W+.008),floor+.12,0,.003);
 // Hood geometry is converted to true hinge-local coordinates once complete.
 for(const g of hoods){const pivot=g.userData.hinge;g.position.copy(pivot);for(const o of g.children)o.position.sub(pivot);}
 return{body,cabin,bonnet,rearDeck};
}