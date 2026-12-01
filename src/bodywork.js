import * as THREE from 'three';
import {V} from './model-kit.js';
import {surfaceKit} from './surface-kit.js';
import {precisionKit} from './precision-kit.js';
import {buildFascias} from './exterior-fascia.js';
import {detailDoor,detailMirror,finishBody} from './body-detail.js';
import {buildSideGlazing} from './greenhouse.js';
import {buildLowerBody} from './lower-body.js';
import {louverBlade} from './manufactured-forms.js';
import {buildPanelHinges} from './panel-joints.js';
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
   surface.grille(duct,opening,map,c.grilleStyle,{xStep:low?.07:.04,yStep:low?.12:.08,depth:.022,r:.0015,material:m.dark});
  }else grid(g,Math.max(8,Math.ceil((z1-z0)*(low?22:44))),low?16:32,(u,v)=>sidePoint(z0+(z1-z0)*u,v,side),m.paint,side<0);
  const a=Math.max(z0,rearBase),b=Math.min(z1,frontBase);if(b>a)grid(g,low?8:20,2,(u,v)=>{const z=a+(b-a)*u,out=sidePoint(z,1,side);return[side*baseW*(1-v)+out[0]*v,(belt+.045)*(1-v)+out[1]*v,z];},m.paint,side<0);
 }
 const {glassEase:ease,roofLine,doorFront,doorBack,doorMid}=l;
 function sideWindow(g,side,z0,z1){buildSideGlazing(ctx,g,side,z0,z1,g.name==='Hinged door');}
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
  if(shape.fourDoor)rod(cabin,[side*baseW,belt+.04,doorMid],[side*roofW,roof-.005,doorMid],.025,m.seal);
  const frontDoor=doors.find(d=>d.side===side&&!d.rear).group,mirror=new THREE.Group();
  detailMirror(ctx,mirror,side,doorFront-.1);mirror.position.sub(frontDoor.position);frontDoor.add(mirror);
  if(shape.spare){box(body,.18,.055,Math.max(.35,wb-arch*1.8),m.darkMetal,side*(W+.025),floor+.012,0,.016);for(let i=0;i<3;i++)box(body,.009,.008,Math.max(.3,wb-arch*1.9),m.chrome,side*(W-.025+i*.045),floor+.044,0,.003);}


 }
 function deck(z0,z1,label,hingeZ){
  const g=part('body',label),front=z0>0,id=front?'bonnet':'rear-deck',holes=[],vents=[];
  g.userData.detail={id,label:front?'보닛 · 이중 패널 · 루버':'리어 데크 · 패널 보강'};
  const map=(q,t,depth=0)=>{const z=z0+(z1-z0)*t,x=q*width(z)*.86;return[x,deckY(x,z)-depth,l.surfaceZ(x,z)];};
  if(['vented','louver','naca'].includes(c.hood)||(c.enginePosition==='rear'&&!front))for(const side of [-1,1]){
   const loop=c.hood==='naca'?surface.rounded([[side*.43,.75],[side*.37,.58],[side*.25,.25],[side*.65,.25],[side*.53,.58]],.08):surface.rounded([[side*.28,.26],[side*.28,.74],[side*.59,.74],[side*.63,.26]],.13);holes.push(loop);vents.push({loop,side,kind:c.hood==='naca'?'naca':'bonnet'});
  }
  if(c.body==='prototype'&&!front)for(const side of [-1,1])for(let i=0;i<5;i++){
   const zz=-wb/2-.16+i*.075,t=(zz-z0)/(z1-z0),dt=.025/(z1-z0);if(t-dt<.04||t+dt>.96)continue;
   const loop=surface.rounded([[side*.68,t-dt],[side*.68,t+dt],[side*.94,t+dt],[side*.94,t-dt]],.12);holes.push(loop);vents.push({loop,side,kind:'fender'});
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
  vents.forEach(({loop,side,kind},index)=>{const vent=precision.assembly(g,id+'-vent-'+index,kind==='fender'?'곡면 펜더 추출구 · 루버':kind==='naca'?'매립형 NACA 덕트 · 하강 램프':'관통 루버 · 배출 덕트');if(kind==='naca'){const ramp=(q,t,depth=0)=>map(q,t,.004+Math.max(0,(.75-t)/.5)*.045+depth);surface.skin(vent,loop,[],ramp,m.trim,low?1:3);surface.wall(vent,loop,map,.048,m.darkMetal,1);surface.loop(vent,loop,(q,t)=>map(q,t,-.001),.0015,m.seal);return;}surface.wall(vent,loop,map,.038,m.darkMetal,.96);surface.loop(vent,loop,map,.002,m.seal);
   const q0=Math.min(...loop.map(v=>v[0])),q1=Math.max(...loop.map(v=>v[0])),t0=Math.min(...loop.map(v=>v[1])),t1=Math.max(...loop.map(v=>v[1])),count=kind==='fender'?1:c.hood==='louver'?8:5;
   for(let i=0;i<count;i++){const t=count===1?(t0+t1)/2:t0+(i+.5)*(t1-t0)/count,depth=kind==='fender'?(t1-t0)*.55:Math.min(.026,(t1-t0)/count*.7),left=q0+(q1-q0)*.06,right=q1-(q1-q0)*.06;
    const blade=louverBlade(k,vent,m.paint,map,{q0:left,q1:right,t,chord:depth},low);blade.userData.fenderLouver=kind==='fender';
    for(const q of [left,right]){const a=map(q,t,-.012),b=map(q,t,.024);rod(vent,a,b,.003,m.darkMetal);}
   }
  });
  buildPanelHinges(ctx,body,g,id,hingeZ,map,front);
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

  for(const side of [-1,1]){const edge=Array.from({length:9},(_,i)=>{const t=i/8;return l.glassPoint(front,side>0?1:0,t);});pipe(cabin,edge,.024,m.paint);pipe(cabin,edge.map(([x,y,z])=>[x-side*.012,y+.003,z]),.007,m.seal);}
  seam(cabin,[[-baseW,belt+.045,z0],[0,belt+.047,z0],[baseW,belt+.045,z0]],.008);
 }
 windscreen(true);if(!shape.open)windscreen(false);
 const roofSurface=(z0,z1,material)=>{const panel=grid(cabin,low?8:18,low?5:12,(u,v)=>l.roofPoint(z0+(z1-z0)*u,v),material,true);panel.name='Crowned roof skin';panel.userData.keep=true;return panel;};
 if(!shape.open){if(shape.targa){roofSurface(roofRear,roofRear+.16,m.chrome);for(const s of [-1,1])rod(cabin,[s*roofW,roof,roofFront],[s*roofW*.96,roof,roofRear],.02,m.paint);}else roofSurface(roofRear,roofFront,m.paint);}
 else{for(const s of [-1,1]){ring(cabin,.15,.025,m.chrome,s*.35,belt+.13,rearBase+.12,'z',Math.PI);box(cabin,.3,.05,.24,m.leather,s*.35,belt-.02,rearBase+.15,.05);}rod(cabin,[-roofW,roof,roofFront],[roofW,roof,roofFront],.023,m.paint);}
 if(shape.rails)for(const side of [-1,1]){const x=side*roofW*.87;pipe(cabin,[[x,roof+.015,roofFront-.12],[x,roof+.07,roofFront-.25],[x,roof+.07,roofRear+.15],[x,roof+.02,roofRear+.06]],.015,m.chrome);}
 // Wipers follow the windscreen instead of hovering above the bonnet.
 for(const side of [-1,1]){rod(cabin,[side*baseW*.5,belt+.061,frontBase-.015],[side*baseW*.23,belt+.085,frontBase-.05],.006,m.dark);rod(cabin,[side*baseW*.23,belt+.085,frontBase-.05],[side*baseW*.72,belt+.11,frontBase-.075],.009,m.dark);}
 if(shape.bed){const bedY=belt-.23,bedLength=Math.max(.3,L+rearBase);box(body,W*1.7,.055,bedLength,m.dark,0,bedY,(-L+rearBase)/2,.02);for(let i=-5;i<=5;i++)box(body,.025,.018,bedLength-.1,m.darkMetal,i*W*.13,bedY+.037,(-L+rearBase)/2,.006);box(body,W*1.7,.28,.06,m.paint,0,bedY+.13,-L+.03,.02);}
 buildFascias(ctx,body);buildLowerBody(ctx,body);finishBody(ctx,body,cabin);
 if(shape.spare){const o=ring(body,R*.77,R*.21,m.rubber,0,belt+.05,-L-.18);cyl(body,R*.64,.08,m.wheel,0,belt+.05,-L-.29,'z');cyl(body,.06,.1,m.chrome,0,belt+.05,-L-.34,'z');}
 if(c.body==='prototype'){quad(cabin,[[0,roof,roofRear],[0,roof+.11,-L+.3],[0,belt+.05,-L+.13],[0,belt+.06,roofRear]],m.paint);}
 if(c.stripe==='side')for(const side of [-1,1])box(body,.008,.035,wb-arch*2,m.stripe,side*(W+.008),floor+.12,0,.003);
 // Hood geometry is converted to true hinge-local coordinates once complete.
 for(const g of hoods){const pivot=g.userData.hinge;g.position.copy(pivot);for(const o of g.children)o.position.sub(pivot);}
 return{body,cabin,bonnet,rearDeck};
}
