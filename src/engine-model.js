import {buildValveTrain,buildTimingDrive} from './engine-service-detail.js';
import * as THREE from 'three';
import {sculptCrankcase,boredBank,crankAssembly} from './engine-internals.js';
import {precisionKit} from './precision-kit.js';
import {diffuserLift} from './body-envelope.js';
import {castHousing} from './manufactured-forms.js';
// Geometry-free attachment points also serve scoped cooling/body inspectors.
export function enginePackaging(c,l){
 const {L,floor,belt,engineZ:ez}=l,bottom=floor+.13;
 if(c.powertrain==='ev')return {bottom};
 const top=Math.max(bottom+.17,Math.min(belt-.15,l.height(Math.min(L-.03,ez+.45))-.14,l.height(Math.max(-L+.03,ez-.45))-.14)),{length,width}=l.mechanical.engine;
 const n=['na','super'].includes(c.aspiration)?0:c.aspiration==='quad'?4:c.aspiration==='twin'?2:1;
 const turbos=Array.from({length:n},(_,i)=>{const s=i%2===0?1:-1;return{s,x:s*(c.engine[0]==='F'?.48:.4),y:bottom+.115,z:ez+(n>2?(i<2?-.135:.135):0)};});
 return{bottom,top,height:top-bottom,length,width,turbos,chargeOutlets:turbos.map(({s,x,y,z})=>[x,y+.018,z-s*.091]),throttle:[0,top+.027,ez+length*.57]};
}
export function buildEngine(ctx){
 const {c,l,k,m,part,low,rig}=ctx,{L,floor,belt,engineZ:ez,frontBase,rearBase}=l,p=precisionKit(k,m,low);
 const system=part('engine','Engine and exhaust');
 const packaging=enginePackaging(c,l);if(c.powertrain==='ev')return packaging;
 const {bottom,top,height:h,length:len,width:ew,chargeOutlets}=packaging;
 const cy={I3:3,I4:4,I6:6,F4:4,F6:6,V6:6,V8:8,V10:10,V12:12,V16:16,W16:16}[c.engine],flat=c.engine[0]==='F',inline=c.engine[0]==='I',banks=inline?1:c.engine==='W16'?4:2,count=cy/banks;
 const turboRoutes=[],timingCams=[],timingSign=-l.mechanical.gearbox.dir;
 const core=p.assembly(system,'engine-core','엔진 본체 · 흡기 매니폴드');
 // A stepped casting, gasket flange and ribbed sump form a continuous crankcase.
 sculptCrankcase(core,k,p,m,low,{ew,h,bottom,ez,len,count});
 crankAssembly(core,k,p,m,low,{bottom,ez,len,count,dir:l.mechanical.gearbox.dir});
 k.box(core,ew*.84,.014,len+.026,m.seal,0,bottom-.004,ez,.006);
 k.box(core,ew*.88,.018,len+.036,m.chrome,0,bottom-.015,ez,.006);
 p.extrusion(core,[[-ew*.43,0],[-ew*.35,-.068],[ew*.35,-.068],[ew*.43,0]],len*.89,m.darkMetal,[0,bottom-.026,ez],.008);
 for(let i=0;i<7;i++){const z=ez-len*.4+i*len*.8/6;k.box(core,ew*.7,.009,.012,m.cast,0,bottom-.094,z,.002);for(const s of [-1,1]){p.fastener(core,[s*ew*.4,bottom-.001,z],'y',.006);k.rod(core,[s*ew*.47,bottom+.025,z],[s*ew*.36,bottom+h*.49,z],.007,m.cast);}}
 p.fastener(core,[0,bottom-.09,ez-len*.46],'z',.012,m.damper);
 for(let b=0;b<banks;b++){
  const side=banks===1?0:b/(banks-1)*2-1,angle=flat?side*1.45:banks===4?[-.65,-.22,.22,.65][b]:side*.48,crankY=bottom-.015,by=flat?crankY+.265/Math.tan(1.45):top-.024,bx=flat?side*.265:(by-crankY)*Math.tan(angle)+(banks===4?(b<2?-.05:.05):0),width=inline?.245:banks===4?.09:.19;
  const bank=p.assembly(core,'cylinder-head-'+b,`실린더 헤드 ${b+1} · 캠 커버 · 점화부`);bank.position.set(bx,by,ez);bank.rotation.z=-angle;
  boredBank(core,k,p,m,low,{bank,b,width,len,count,h,bottom,ez});
  buildValveTrain(ctx,bank,b,{count,len,width});
  bank.updateMatrix();for(const side of [-1,1]){const at=new THREE.Vector3(side*width*.24,.025,0).applyMatrix4(bank.matrix);timingCams.push({x:at.x,y:at.y,r:Math.min(.028,width*.17)});}
  const cover=p.assembly(bank,'cam-cover-'+b,`뱅크 ${b+1} · 탈착식 캠 커버 · 실링 · 체결부`),ignition=p.assembly(bank,'ignition-'+b,`뱅크 ${b+1} · 점화 코일 · 커넥터 · 하네스`),fuel=p.assembly(bank,'fuel-rail-'+b,`뱅크 ${b+1} · 연료 레일 · 인젝터 · 피팅`);
  const detail=(parent,id,label)=>{const child=p.assembly(parent,id+'-'+b,label);return low?parent:child;};
  const coils=detail(ignition,'coil-packs','점화 코일 · 방수 커넥터'),wires=detail(ignition,'ignition-wiring','점화 배선 · 분기');
  const plugs=p.assembly(ignition,'spark-plugs-'+b,'스파크 플러그 · 절연체 · 전극'),boots=p.assembly(ignition,'coil-boots-'+b,'점화 코일 부츠 · 실링');
  const rail=detail(fuel,'fuel-tube','중공 연료 레일'),injectors=detail(fuel,'injectors','인젝터 · 씰 · 전기 커넥터'),fittings=detail(fuel,'fuel-fittings','연료 피팅 · 장착 클립');
  const headOutline=[[-width*.54,-len*.52],[width*.54,-len*.52],[width*.54,len*.52],[-width*.54,len*.52]],chambers=Array.from({length:count},(_,i)=>[0,-(-len*.39+(count>1?i/(count-1):.5)*len*.78),Math.min(.035,len*.3/count,width*.32)]);
  p.plate(bank,headOutline,chambers,.018,m.cast,[0,-.069,0],'y',.003);
  for(const side of [-1,1])k.box(bank,.019,.057,len+.015,m.cast,side*(width*.5+.003),-.039,0,.007);
  for(const end of [-1,1])k.box(bank,width,.057,.018,m.cast,0,-.039,end*len*.5,.007);
  k.box(cover,width+.014,.008,len+.028,m.seal,0,-.007,0,.004);
  castHousing(k,cover,m.camCover,[[-.003,width+.008,len+.024,.025],[.004,width+.01,len+.026,.026],[.012,width,len+.018,.028],[.031,width*.93,len+.003,.031],[.044,width*.77,len-.016,.032],[.047,width*.68,len-.029,.028]],[0,0,0],low);
  // Recessed ignition valley, mounting lands and a rolled perimeter replace
  // the old constant-section prism. The gasket remains below the cover lip.
  p.panel(cover,width*.22,.003,len*.8,m.dark,[0,.047,0],.012);
  for(let i=0;i<count;i++){
   const z=-len*.39+(count>1?i/(count-1):.5)*len*.78;
   castHousing(k,coils,m.dark,[[0,.029,.041,.007],[.004,.033,.044,.009],[.019,.028,.038,.008],[.023,.024,.034,.007]],[0,.046,z],low);k.box(coils,.015,.012,.025,m.coupler,width*.17,.053,z,.004);
   for(const s of [-1,1]){p.lathe(cover,[[.009,0],[.011,.002],[.01,.007],[0,.007]],m.camCover,[s*(width*.5-.017),.023,z]);p.fastener(cover,[s*(width*.5-.017),.031,z],'y',.0055);}
   p.hose(wires,[[width*.18,.06,z],[width*.35,.061,z+.01],[width*.35,.048,len*.46]],.0038,m.hose,{clamps:false});
   if(!low){
    // Insulator ribs and the electrode gap remain visible when isolated.
    const plugY=-.032,profile=[[.003,-.030],[.005,-.026],[.005,-.008],[.007,-.005],[.007,.006],[.004,.010]];
    for(let rib=0;rib<5;rib++){const y=.011+rib*.005;profile.push([.005,y],[.006,y+.002],[.0045,y+.004]);}profile.push([.004,.042],[0,.042]);
    p.lathe(plugs,profile,m.reservoir,[0,plugY,z],'y',20);
    k.cyl(plugs,.008,.009,m.chrome,0,plugY-.001,z,'y',6);p.annulus(plugs,.0085,.0045,.002,m.darkMetal,[0,plugY-.007,z],'y');
    const thread=[];for(let j=0;j<=80;j++){const t=j/80,a=t*Math.PI*14;thread.push([Math.cos(a)*.0053,plugY-.026+t*.018,z+Math.sin(a)*.0053]);}k.pipe(plugs,thread,.00065,m.chrome,80);
    k.cyl(plugs,.0012,.007,m.chrome,0,plugY-.032,z,'y',10);k.pipe(plugs,[[.0045,plugY-.027,z],[.0045,plugY-.037,z],[.001,plugY-.038,z]],.001,m.chrome,12);
    p.sleeve(boots,[0,.012,z],[0,.046,z],.009,m.rubber,.006);p.collar(boots,[0,.040,z],[0,1,0],.011,.005,m.seal);
   }
   // Cast intake runners converge into a plenum, individual exhaust primaries into a collector.
   bank.updateMatrix();const port=new THREE.Vector3((Math.sign(side)||1)*width*.51,-.045,z).applyMatrix4(bank.matrix),inlet=new THREE.Vector3(-(Math.sign(side)||1)*width*.51,-.04,z).applyMatrix4(bank.matrix),ex=side===0?.22:Math.sign(side)*(flat?.4:.32),sy=port.y-.04,zz=ez+z;
   k.pipe(core,[inlet.toArray(),[bx*.68,top+.014,zz],[0,top+.025,zz]],.017,m.cast,12);
   k.pipe(core,[port.toArray(),[ex,sy+.012,zz],[ex+.025,sy-.018,zz-.04],[ex*.96,bottom+.006,ez-len*.49]],.016,m.exhaust,22);
   p.collar(core,[ex,sy+.012,zz],[1,0,0],.018,.004,m.weld);
  }
  // Fuel rail, oil filler and raised lettering are visible even in the CPU renderer.
  p.sleeve(rail,[width*.59,-.015,-len*.42],[width*.59,-.015,len*.42],.009,m.fuelRail,.005);
  for(let i=0;i<count;i++){const z=-len*.39+(count>1?i/(count-1):.5)*len*.78;p.sleeve(injectors,[width*.59,-.015,z],[width*.49,-.075,z],.008,m.cast,.003);p.collar(injectors,[width*.52,-.06,z],[-.2,-1,0],.009,.009,m.seal);k.box(injectors,.015,.013,.018,m.dark,width*.63,-.039,z,.003);}
  for(const z of [-len*.42,len*.42])p.collar(fittings,[width*.59,-.015,z],[0,0,1],.012,.014,m.chrome);
  if(!low)for(let i=0;i<count;i++){const z=-len*.39+(count>1?i/(count-1):.5)*len*.78;p.collar(injectors,[width*.57,-.025,z],[-.2,-1,0],.009,.004,m.coupler);p.sleeve(injectors,[width*.49,-.075,z],[width*.475,-.085,z],.004,m.chrome,.0015);k.pipe(fittings,[[width*.57,-.020,z-.010],[width*.66,-.020,z-.010],[width*.66,-.035,z+.010],[width*.57,-.035,z+.010]],.0018,m.chrome,12);}
  p.lathe(cover,[[.025,0],[.027,.007],[.025,.016],[0,.016]],m.dark,[width*.23,.043,len*.26]);
  p.stamp(cover,'APEX',[-width*.24,.048,-len*.13],width*.31,m.chrome,'y',Math.PI/2);
  for(const s of [-1,1])k.pipe(cover,[[s*width*.28,.039,-len*.41],[s*width*.3,.046,-len*.33],[s*width*.3,.046,len*.33],[s*width*.28,.039,len*.41]],.002,m.chrome,20);

 }
 // Cylinder-wall bosses, core plugs and diagonal webs break up the cast faces.
 for(const side of [-1,1])for(let i=0;i<Math.min(count,6);i++){
  const z=ez-len*.36+i*len*.72/Math.max(1,Math.min(count,6)-1),x=side*ew*.48,y=bottom+h*.36;
  k.cyl(core,.03,.018,m.cast,x,y,z,'x',low?18:32);p.annulus(core,.024,.017,.003,m.darkMetal,[x+side*.011,y,z],'x');k.cyl(core,.017,.003,m.damper,x+side*.013,y,z,'x',low?14:28);
  k.rod(core,[x,bottom+.014,z-.023],[side*ew*.47,bottom+h*.57,z+.023],.009,m.cast);
  p.fastener(core,[side*ew*.5,bottom+.024,z],'x',.006);
 }
 buildTimingDrive(ctx,core,{crankY:bottom-.015,len,ez,cams:timingCams,sign:timingSign});
 const intake=p.assembly(core,'intake','흡기 · 스로틀 · 과급 배관');
 const plenumW=inline?.15:.18;
 castHousing(k,intake,m.carbon,[[-.029,plenumW*.72,len*.71,.035],[-.019,plenumW*.96,len*.78,.045],[.002,plenumW,len*.81,.048],[.023,plenumW*.9,len*.78,.043],[.032,plenumW*.68,len*.68,.035]],[0,top+.03,ez],low);
 for(const z of [-len*.3,len*.3])k.box(intake,.185,.012,.013,m.cast,0,top+.054,ez+z,.003);
 const throttle=[0,top+.027,ez+len*.45];p.sleeve(intake,throttle,[0,top+.027,ez+len*.57],.039,m.cast,.031);p.flange(intake,throttle,[0,0,1],.047);
 // The butterfly is set slightly open rather than capping the throttle tube.
 const butterfly=k.cyl(intake,.03,.003,m.damper,0,top+.027,ez+len*.5,'z',low?16:32);butterfly.rotation.y=.62;
 k.box(intake,.042,.04,.034,m.dark,.048,top+.024,ez+len*.48,.009);
 if(c.aspiration==='super'){
  p.extrusion(intake,[[-.115,-.025],[-.1,.03],[-.06,.047],[.06,.047],[.1,.03],[.115,-.025]],len*.72,m.cast,[0,top+.025,ez],.01);
  for(let i=0;i<8;i++)k.box(intake,.18,.008,.009,m.chrome,0,top+.079,ez-len*.31+i*len*.62/7,.002);
 }else if(c.aspiration==='na'){
  p.hose(intake,[[0,top+.027,ez+len*.57],[.18,top+.035,ez+len*.52],[.31,top-.035,ez+len*.25]],.033,m.hose);
  k.box(intake,.16,.09,.2,m.dark,.31,top-.045,ez+len*.12,.025);
 }else{
  for(const [i,{s,x,y,z}] of packaging.turbos.entries()){
   const turbo=p.assembly(core,'turbo-'+i,`터보차저 ${i+1} · 임펠러 · 배기 하우징`);turbo.position.set(x,y,z);turbo.rotation.y=s*Math.PI/2;
   buildTurbo(turbo,k,p,m,low);
   turboRoutes.push({side:s,inlet:[x-s*.092,y+.018,z-s*.091],outlet:[x-s*.145,y,z]});
   if(!c.intercooler)p.hose(intake,[[x,y+.018,z-s*.091],[x,y+.052,z-s*.13],[s*.34,top+.025,z+.06],[s*.16,top+.06,ez+len*.38],[0,top+.027,ez+len*.57]],.024,m.chrome);
   if(!c.intercooler)p.collar(intake,[s*.34,top+.025,z+.06],[s*.18,-.04,-.05],.026,.045,m.coupler);
   p.hose(system,[[x-s*.045,y-.043,z],[s*.29,bottom-.012,z],[s*.2,bottom+.01,ez]],.006,m.hose,{braid:true});
  }
 }
 const pulleyZ=ez+timingSign*len*.56,auxX=ew*.5+.065;
 for(const [x,y,r]of [[0,bottom-.015,.064],[auxX,bottom+.12,.042]]){
  const pulley=p.assembly(core,'accessory-'+x,x===0?'크랭크 풀리':'발전기 구동 풀리');pulley.position.set(x,y,pulleyZ);
  p.lathe(pulley,[[r*.5,-.01],[r,-.01],[r,.003],[r*.94,.007],[r,.011],[r,.022],[r*.5,.022],[r*.5,-.01]],m.darkMetal,[0,0,0],'z');
  for(let i=0;i<5;i++){const a=i*Math.PI*2/5;k.rod(pulley,[Math.cos(a)*r*.2,Math.sin(a)*r*.2,.021],[Math.cos(a)*r*.76,Math.sin(a)*r*.76,.021],.005,m.chrome);}
  p.fastener(pulley,[0,0,.027],'z',.009);rig.pulleys.push(pulley);
 }
 // The belt is a closed flat band tangent to both pulley profiles.
 const a=[0,bottom-.015],b=[auxX,bottom+.12],angle=Math.atan2(b[1]-a[1],b[0]-a[0]),theta=Math.acos((.064-.042)/Math.hypot(b[0]-a[0],b[1]-a[1]));
 const beltLoop=shrink=>{const out=[];for(let i=0;i<=20;i++){const t=angle+theta+(Math.PI*2-2*theta)*i/20;out.push([a[0]+Math.cos(t)*(.064-shrink),a[1]+Math.sin(t)*(.064-shrink)]);}for(let i=0;i<=16;i++){const t=angle-theta+2*theta*i/16;out.push([b[0]+Math.cos(t)*(.042-shrink),b[1]+Math.sin(t)*(.042-shrink)]);}return out;};
 p.plate(core,beltLoop(-.0015),[beltLoop(.002)],.009,m.rubber,[0,0,pulleyZ+.011],'z',0);

 const coupling=p.assembly(system,'flywheel-coupling','플라이휠 · 크랭크 플랜지 · 벨하우징 접합');
 const face=l.mechanical.gearbox.face,clutchY=l.mechanical.gearbox.y;
 p.annulus(coupling,.108,.018,.016,m.cast,[0,clutchY,face]);p.annulus(coupling,.112,.101,.009,m.darkMetal,[0,clutchY,face]);
 if(!low)for(let i=0;i<48;i++){const angle=i*Math.PI/24;k.cyl(coupling,.003,.012,m.darkMetal,Math.cos(angle)*.113,clutchY+Math.sin(angle)*.113,face,'z',6);}
 for(let i=0;i<8;i++){const angle=i*Math.PI/4;p.fastener(coupling,[Math.cos(angle)*.045,clutchY+Math.sin(angle)*.045,face],'z',.005);}
 const exhaust=p.assembly(system,'exhaust','배기 매니폴드 · 머플러 · 팁');
 if(c.body==='formula'){
  const merge=[0,floor+.40,-l.wb*.44],end=[0,floor+.41,-L+.065];
  for(const t of turboRoutes){const collector=inline?.22*.96:t.side*(flat?.4:.32)*.96;p.hose(exhaust,[[collector,bottom+.006,ez-len*.49],[collector,bottom+.055,t.inlet[2]-.05],t.inlet],.022,m.exhaust,{clamps:false});p.hose(exhaust,[t.outlet,[t.side*.22,bottom+.11,ez-len*.53],merge],.025,m.exhaust,{clamps:false});}
  if(!turboRoutes.length)for(const side of inline?[1]:[-1,1])p.hose(exhaust,[[side*(inline?.22:flat?.4:.32)*.96,bottom+.006,ez-len*.49],[side*.22,bottom+.10,ez-len*.58],merge],.025,m.exhaust,{clamps:false});
  p.hose(exhaust,[merge,[0,floor+.41,-L+.28],end],.029,m.exhaust,{clamps:false});p.collar(exhaust,[0,floor+.41,-L+.28],[0,0,1],.032,.014,m.weld);
  p.lathe(exhaust,[[.029,.06],[.034,.025],[.038,-.015],[.038,-.055],[.031,-.055],[.029,-.01],[.024,.04],[.029,.06]],m.exhaust,end,'z');
 }else{
 // Keep the rear exhaust above the curved diffuser, including the full length
 // of each rigid muffler and its retaining bands.
 const exhaustFloor=z=>floor+(c.body==='formula'?0:diffuserLift(l,0,z));
 const mufflerY=floor+(c.body==='formula'?0:Math.max(...[0,.5,.6,.7,.75,.8].map(q=>diffuserLift(l,q,-L+.25))))+.091;
 for(const s of (c.exhaust==='single'?[1]:[-1,1])){
  const x=s*.43,ey=exhaustFloor(ez-.25)+.05,collector=inline?.22*.96:s*(flat?.4:.32)*.96;
  const route=turboRoutes.length?[[x,ey,ez-.25],[x,mufflerY,-L+.58]]:[[collector,bottom+.006,ez-len*.49],[x,ey,ez-.25],[x,mufflerY,-L+.58]];
  p.hose(exhaust,route,.027,m.exhaust,{clamps:false});p.flange(exhaust,route[0],[0,-.4,-1],.039);
  const muffler=p.lathe(exhaust,[[0,-.16],[.055,-.16],[.069,-.135],[.069,.135],[.055,.16],[0,.16]],m.exhaust,[x,mufflerY,-L+.42],'z');muffler.scale.x=1.32;
  for(const dz of [-.13,.13]){const band=k.ring(exhaust,.07,.004,m.weld,x,mufflerY,-L+.42+dz);band.scale.x=1.32;}
  k.rod(exhaust,[x,mufflerY+.055,-L+.41],[x+s*.08,mufflerY+.115,-L+.41],.008,m.chrome);k.box(exhaust,.03,.035,.05,m.rubber,x+s*.08,mufflerY+.12,-L+.41,.008);
 }
 for(const t of turboRoutes){
  const s=t.side,collector=inline?.22*.96:s*(flat?.4:.32)*.96,source=[collector,bottom+.006,ez-len*.49];
  p.hose(exhaust,[source,[collector,bottom+.05,t.inlet[2]-.06],t.inlet],.022,m.exhaust,{clamps:false});p.flange(exhaust,t.inlet,[0,.6,-s],.031,m.exhaust);
  const output=c.exhaust==='single'?1:s;p.hose(exhaust,[t.outlet,[output*.43,exhaustFloor(ez-.2)+.07,ez-.2],[output*.43,exhaustFloor(ez-.25)+.05,ez-.25]],.027,m.exhaust,{clamps:false});p.flange(exhaust,t.outlet,[s,0,0],.038,m.exhaust);
 }
 if(!inline&&(c.exhaust==='single'||turboRoutes.length===1)){
  const from=[-(flat?.4:.32)*.96,bottom+.006,ez-len*.49],to=turboRoutes[0]?.inlet||[.43,exhaustFloor(ez-.25)+.05,ez-.25];p.hose(exhaust,[from,[0,bottom-.013,ez-len*.51],to],.024,m.exhaust,{clamps:false});
 }
 const tips={single:[.53],twin:[-.53,.53],quad:[-.65,-.48,.48,.65],center:[-.1,.1]}[c.exhaust];
 for(const x of tips){const y=Math.max(floor+.16,exhaustFloor(-L)+.075),s=x<0?-1:1;p.hose(exhaust,[[s*.43,mufflerY,-L+.26],[x,exhaustFloor(-L+.15)+.1,-L+.15],[x,y,-L-.005]],.027,m.exhaust,{clamps:false});p.lathe(exhaust,[[.031,.02],[.044,-.015],[.054,-.105],[.054,-.13],[.046,-.13],[.046,-.105],[.028,-.015],[.027,.02]],m.chrome,[x,y,-L],'z');p.sleeve(exhaust,[x,y,-L-.025],[x,y,-L-.117],.045,m.dark,.039);}
 }
 return {...packaging,core};
}
function buildTurbo(g,k,p,m,low){
 // Variable-section snail casting: the scroll grows into its tangential outlet.
 for(const [z,scale,mat]of [[0,1,m.cast],[-.092,.87,m.exhaust]]){
  k.grid(g,low?32:64,low?8:14,(u,v)=>{const a=.25+u*Math.PI*1.88,r=.045+u*.007,t=.013+u*.016,b=v*Math.PI*2;return[Math.cos(a)*(r+Math.cos(b)*t),Math.sin(a)*(r+Math.cos(b)*t),z+Math.sin(b)*t*scale];},mat);
  p.annulus(g,.057,.031,.009,mat,[0,0,z+.025]);
  p.sleeve(g,[.046,-.025,z],[.091,.018,z],.025,mat,.019);
 }
 p.lathe(g,[[.034,-.012],[.041,.018],[.034,.057],[.039,.062],[.039,.072],[.03,.072],[.027,.035],[.025,-.012]],m.chrome,[0,0,0],'z');
 k.cyl(g,.027,.061,m.darkMetal,0,0,-.047,'z');p.sleeve(g,[0,0,-.115],[0,0,-.145],.032,m.exhaust,.026);p.sleeve(g,[0,-.024,-.045],[0,-.043,-.045],.006,m.chrome,.003);
 p.annulus(g,.026,.008,.004,m.dark,[0,0,.016]);
 for(let i=0;i<11;i++){const a=i*Math.PI*2/11;k.grid(g,4,2,(u,v)=>{const r=.007+u*.022,theta=a+u*.6+v*.08;return[Math.cos(theta)*r,Math.sin(theta)*r,.042-u*.017+v*.01];},m.chrome);}
 p.lathe(g,[[0,0],[.008,.005],[.005,.025],[0,.033]],m.chrome,[0,0,.023],'z');
 for(let i=0;i<6;i++){const a=i*Math.PI/3;p.fastener(g,[Math.cos(a)*.047,Math.sin(a)*.047,.033],'z',.0045);}
 k.cyl(g,.021,.033,m.damper,.065,.064,-.035,'z');k.rod(g,[.065,.064,-.05],[.074,.017,-.09],.004,m.chrome);
 p.hose(g,[[0,.027,-.045],[.02,.045,-.045],[.059,.064,-.02]],.004,m.hose,{clamps:false});
}
