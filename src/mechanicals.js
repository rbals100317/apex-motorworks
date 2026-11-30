import * as THREE from 'three';
export function buildMechanicals(ctx){
 const {c,l,k,m,part,low}=ctx,{L,W,wb,R,floor,belt,engineZ:ez,frontBase,rearBase}=l;
 const {box,cyl,rod,pipe,ring,sphere,bolts,spring,grid}=k;
 const frame=part('chassis','Structural frame'),railX=W*.66,frameY=floor+.08;
 const tub=['carbonTub','raceTub','honeycomb','monocoque'].includes(c.chassis),carbon=['carbonTub','raceTub'].includes(c.chassis),fm=carbon?m.carbon:m.frame;
 box(frame,W*1.45,.045,wb+.18,fm,0,frameY,0,.035);
 if(c.chassis==='spaceframe'){
  for(const s of [-1,1]){const x=s*railX;for(const y of [frameY+.03,belt-.11])rod(frame,[x,y,-wb*.46],[x,y,wb*.46],.027,fm);
   for(let i=0;i<4;i++){const z=-wb*.46+i*wb*.23;rod(frame,[x,frameY+.03,z],[x,belt-.11,z+wb*.23],.022,fm);rod(frame,[x,belt-.11,z],[x,frameY+.03,z+wb*.23],.022,fm);}
   for(const z of [-wb*.46,wb*.46]){rod(frame,[x,frameY,z],[x,belt-.11,z],.025,fm);sphere(frame,.038,m.darkMetal,x,frameY,z);}
  }
 }else if(c.chassis==='backbone'){
  box(frame,.32,.21,wb+.15,fm,0,frameY+.07,0,.04);
  for(const z of [-wb*.39,wb*.39])for(const s of [-1,1])rod(frame,[0,frameY+.06,z*.8],[s*railX,frameY+.06,z],.055,fm);
 }else if(c.chassis==='ladder'||c.chassis==='perimeter'){
  for(const s of [-1,1]){const x=s*(c.chassis==='perimeter'?W*.76:W*.43);
   if(c.chassis==='perimeter')pipe(frame,[[s*W*.4,frameY,-L*.86],[x,frameY,-wb*.35],[x,frameY,wb*.35],[s*W*.4,frameY,L*.86]],.064,fm);
   else box(frame,.14,.14,L*1.8,fm,x,frameY,0,.018);
  }
  for(let i=0;i<6;i++){const z=-wb*.5+i*wb/5;box(frame,W*(c.chassis==='perimeter'?1.45:.95),.09,.1,fm,0,frameY,z,.014);}
 }else if(c.chassis==='extruded'){
  for(const s of [-1,1]){box(frame,.12,.17,wb+.22,fm,s*railX,frameY+.055,0,.012);for(const z of [-wb/2,0,wb/2]){box(frame,.19,.035,.19,m.chrome,s*railX,frameY+.15,z,.01);bolts(frame,[[-.05,-.05],[.05,.05],[-.05,.05],[.05,-.05]].map(([x,dz])=>[s*railX+x,frameY+.174,z+dz]),m.darkMetal);}}
 }else if(c.chassis==='skateboard'){
  box(frame,W*1.58,.12,wb-.35,m.frame,0,frameY+.03,0,.06);
  for(const s of [-1,1])box(frame,.11,.17,wb+.3,m.frame,s*W*.76,frameY+.045,0,.018);
  for(let i=0;i<8;i++)box(frame,W*1.4,.022,.035,m.chrome,0,frameY+.102,-wb*.38+i*wb*.76/7,.005);
 }else if(tub){
  for(const s of [-1,1])box(frame,c.chassis==='raceTub'?.18:.13,carbon?.3:.16,Math.max(.6,frontBase-rearBase),fm,s*railX,frameY+(carbon?.15:.07),(frontBase+rearBase)/2,.045);
  for(const z of [frontBase,rearBase])box(frame,W*1.43,carbon?.38:.25,.055,fm,0,frameY+(carbon?.19:.12),z,.025);
  if(c.chassis==='raceTub')for(const s of [-1,1])pipe(frame,[[s*railX,frameY+.2,frontBase],[s*.25,frameY+.2,L*.87],[s*.2,frameY+.14,L*.94]],.055,m.carbon);
  if(c.chassis==='honeycomb'){box(frame,W*1.38,.018,Math.max(.6,frontBase-rearBase),m.darkMetal,0,frameY+.039,(frontBase+rearBase)/2,.012);for(let i=0;i<(low?7:14);i++){const x=-W*.6+i*W*1.2/((low?7:14)-1);cyl(frame,.033,.024,m.chrome,x,frameY+.052,rearBase+.07,'y',6);}}
  for(let i=0;i<5;i++)box(frame,W*1.2,.018,.025,carbon?m.dark:m.frame,0,frameY+.031,-wb*.35+i*wb*.7/4,.004);
 }
 // Shared front/rear subframes and visible bolted suspension mounts.
 for(const z of [-wb/2,wb/2]){box(frame,W*1.22,.07,.12,m.frame,0,frameY+.055,z,.018);for(const s of [-1,1]){box(frame,.11,.12,.19,m.frame,s*W*.57,frameY+.09,z,.02);bolts(frame,[-.055,.055].map(dz=>[s*W*.57,frameY+.156,z+dz]),m.chrome);}}
 if(c.chassis!=='skateboard')box(frame,.19,.12,Math.max(.5,frontBase-rearBase),m.darkMetal,0,frameY+.07,(frontBase+rearBase)/2,.035);
 // Front/rear longitudinal rails and shock towers connect the visible hardware.
 for(const side of [-1,1]){
  for(const end of [-1,1]){const z=end*wb/2,tip=end*(L-.24);rod(frame,[side*W*.57,frameY+.06,z],[side*W*.48,frameY+.06,tip],.028,m.frame);rod(frame,[side*W*.48,frameY+.06,tip],[0,frameY+.06,tip],.025,m.frame);}
  for(const z of [-wb/2,wb/2]){const topY=Math.max(R+.15,belt-.12)+.08,x=side*W*.64;rod(frame,[side*W*.57,frameY+.1,z-.13],[x,topY,z],.021,m.frame);rod(frame,[side*W*.57,frameY+.1,z+.13],[x,topY,z],.021,m.frame);ring(frame,.063,.012,m.frame,x,topY,z,'y');}
  if(c.powertrain!=='ev'){const x=side*.29,y=floor+.155;rod(frame,[side*W*.48,frameY+.06,ez],[x,y,ez],.023,m.frame);cyl(frame,.039,.025,m.rubber,x,y,ez);}
 }
 // Reserve space above the cam covers for the intake and charge pipes. Check
 // both ends of the sloping bonnet, not only its height at the engine centre.
 const engine=part('engine','Engine and exhaust'),engineBottom=floor+.13,engineTop=Math.max(engineBottom+.17,Math.min(belt-.15,l.height(Math.min(L-.03,ez+.45))-.14,l.height(Math.max(-L+.03,ez-.45))-.14)),engineHeight=Math.max(.17,engineTop-engineBottom),cy={I3:3,I4:4,I6:6,F4:4,F6:6,V6:6,V8:8,V10:10,V12:12,V16:16,W16:16}[c.engine];
 if(c.powertrain!=='ev'){
  const flat=c.engine.startsWith('F'),inline=c.engine.startsWith('I'),banks=inline?1:c.engine==='W16'?4:2,count=cy/banks,bayLength=ez>0?L-frontBase:L+rearBase,len=Math.min(.88,.3+count*.065,Math.max(.27,bayLength-.12)),ew=flat?.68:inline?.27:.54;
  box(engine,ew,engineHeight*.63,len,m.cast,0,engineBottom+engineHeight*.36,ez,.04);
  box(engine,ew*.84,.075,len*.84,m.darkMetal,0,engineBottom-.012,ez,.035);
  for(let b=0;b<banks;b++){
   const s=banks===1?0:(b/(banks-1)*2-1),x=s*(flat?.28:banks===4?.2:.18),y=engineTop-(flat?.115:0);
   const cover=box(engine,inline?.24:.19,.075,len+.025,m.camCover,x,y,ez,.03);cover.rotation.z=flat?s*Math.PI*.48:s*.24;
   for(let i=0;i<count;i++){const z=ez-len*.39+(count>1?i/(count-1):0)*len*.78;const plug=box(engine,.048,.025,.045,m.dark,x,y+.049,z,.01);
    if(flat)plug.position.y-=.02;
    if(!low){bolts(engine,[-1,1].map(v=>[x+v*.065,y+.043,z]),m.chrome,'y',.008);pipe(engine,[[x,y+.05,z],[x+.025,y+.065,z+.025],[s*.055,y+.07,ez+len*.45]],.005,m.dark);}
    const out=s===0?.23:s*(flat?.4:.35),manY=engineBottom+engineHeight*.38;
    pipe(engine,[[out*.58,manY+.06,z],[out,manY-.02,z],[out*.94,engineBottom+.01,ez-len*.5]],.018,m.exhaust,low?8:18);
   }
   for(let rib=0;rib<3;rib++)box(engine,.014,.013,len*.77,m.chrome,x+(rib-1)*.035,y+.047,ez,.004);
  }
  // Plenum, cap and throttle housing; pulley belt follows two mounted pulleys.
  box(engine,inline?.16:.19,.07,len*.72,m.dark,0,engineTop+.045,ez,.025);
  cyl(engine,.033,.018,m.chrome,inline?.075:.19,engineTop+.055,ez+len*.3,'y');
  const pz=ez+len*.56;for(const [x,y,r]of [[0,engineBottom+.08,.075],[.17,engineBottom+.15,.052]]){const pulley=new THREE.Group();pulley.position.set(x,y,pz);engine.add(pulley);cyl(pulley,r,.03,m.darkMetal,0,0,0,'z');ring(pulley,r*.82,.007,m.chrome,0,0,.02);rod(pulley,[-r*.7,0,.022],[r*.7,0,.022],.007,m.chrome);ctx.rig.pulleys.push(pulley);}
  pipe(engine,[[0,engineBottom+.015,pz+.017],[.19,engineBottom+.1,pz+.017],[.17,engineBottom+.2,pz+.017],[-.05,engineBottom+.14,pz+.017],[0,engineBottom+.015,pz+.017]],.007,m.rubber);
  // Induction is genuinely different for superchargers, single/twin/quad turbos.
  if(c.aspiration==='super'){box(engine,.24,.11,len*.8,m.chrome,0,engineTop+.045,ez,.04);for(let i=0;i<7;i++)box(engine,.21,.008,.014,m.darkMetal,0,engineTop+.105,ez-len*.3+i*len*.1,.003);}
  else if(c.aspiration!=='na'){
   const n=c.aspiration==='quad'?4:c.aspiration==='twin'?2:1;
   for(let i=0;i<n;i++){const s=i%2===0?1:-1,x=s*.41,z=ez+(n>2?(i<2?-.16:.16):0),y=engineBottom+.14;
    ring(engine,.074,.028,m.cast,x,y,z,'x');cyl(engine,.043,.09,m.chrome,x+s*.045,y,z,'x');cyl(engine,.029,.006,m.dark,x+s*.095,y,z,'x');
    pipe(engine,[[x,y+.065,z],[s*.34,engineTop+.065,z+.1],[s*.12,engineTop+.07,ez+len*.32]],.028,m.chrome);
    for(const point of [[s*.34,engineTop+.065,z+.1],[s*.12,engineTop+.07,ez+len*.32]])sphere(engine,.033,m.coupler,...point);
   }
  }
  for(const s of (c.exhaust==='single'?[1]:[-1,1])){const outX=s*.43,ey=floor+.05,collector=inline?.23*.94:s*(flat?.4:.35)*.94;
   pipe(engine,[[collector,engineBottom+.01,ez-len*.5],[outX,ey,ez-.38],[outX,ey+.025,-L+.57]],.029,m.exhaust,36);
   if(banks===4)pipe(engine,[[s*.35*.94/3,engineBottom+.01,ez-len*.5],[collector,engineBottom+.01,ez-len*.5]],.021,m.exhaust,12);
   cyl(engine,.075,.34,m.chrome,outX,ey+.025,-L+.4,'z');ring(engine,.078,.008,m.darkMetal,outX,ey+.025,-L+.23);
  }
  const tips={single:[.53],twin:[-.53,.53],quad:[-.65,-.48,.48,.65],center:[-.1,.1]}[c.exhaust];
  for(const x of tips){const y=floor+.16,side=x<0?-1:1;pipe(engine,[[side*.43,floor+.075,-L+.23],[x,floor+.1,-L+.15],[x,y,-L+.005]],.029,m.exhaust,18);cyl(engine,.061,.16,m.exhaust,x,y,-L-.045,'z');cyl(engine,.047,.007,m.dark,x,y,-L-.127,'z');ring(engine,.055,.007,m.chrome,x,y,-L-.13);}
 }
 const cooling=part('cooling','Radiator, fan and coolant circuit'),radZ=L-.23,radY=Math.max(floor+.24,belt-.27),radW=Math.min(W*1.15,.84),radH=Math.min(.37,.19+c.radiator*.045),radD={single:.065,dual:.09,triple:.125}[c.radiatorCore];
 box(cooling,radW,radH,radD,m.darkMetal,0,radY,radZ,.018);
 for(const s of [-1,1]){box(cooling,.07,radH+.025,radD+.025,m.cast,s*(radW/2+.025),radY,radZ,.025);bolts(cooling,[-1,1].map(t=>[s*(radW/2+.025),radY+t*radH*.37,radZ+radD/2+.019]),m.chrome,'z',.009);}
 for(let i=0;i<(low?12:32);i++){const y=radY-radH*.44+i/((low?12:32)-1)*radH*.88;box(cooling,radW-.03,.005,radD+.003,m.chrome,0,y,radZ,.002);}
 if(c.fan)for(const s of [-1,1]){const x=s*radW*.25,fy=radY,fz=radZ-radD*.65,r=Math.min(.13,radH*.43);ring(cooling,r,.012,m.dark,x,fy,fz);cyl(cooling,.029,.032,m.darkMetal,x,fy,fz,'z');for(let i=0;i<7;i++){const a=i/7*Math.PI*2;pipe(cooling,[[x+Math.cos(a)*.03,fy+Math.sin(a)*.03,fz],[x+Math.cos(a+.2)*r*.65,fy+Math.sin(a+.2)*r*.65,fz],[x+Math.cos(a+.37)*r*.87,fy+Math.sin(a+.37)*r*.87,fz]],.012,m.dark);}}
 if(c.intercooler&&c.aspiration!=='na'&&c.powertrain!=='ev'){box(cooling,radW*.85,.105,.07,m.chrome,0,floor+.13,radZ+.02,.017);for(let i=0;i<7;i++)box(cooling,radW*.82,.006,.008,m.darkMetal,0,floor+.09+i*.012,radZ+.06,.002);}
 if(c.powertrain!=='ev')for(const s of [-1,1]){const x=s*W*.48;pipe(cooling,[[s*.27,engineBottom+.17,ez],[x,engineBottom+.13,ez+.13],[x,floor+.15,radZ-.3],[s*(radW/2),radY+s*.075,radZ]],.019,m.hose,48);ring(cooling,.023,.005,m.chrome,s*radW/2,radY+s*.075,radZ,'z');}
 box(cooling,.105,.15,.12,m.reservoir,W*.48,radY+.04,radZ-.1,.026);cyl(cooling,.031,.018,m.dark,W*.48,radY+.124,radZ-.1);
 if(c.oilCooler&&c.powertrain!=='ev'){box(cooling,.25,.14,.06,m.chrome,-W*.62,floor+.2,radZ,.015);for(let i=0;i<8;i++)box(cooling,.23,.006,.01,m.darkMetal,-W*.62,floor+.15+i*.014,radZ+.034,.002);pipe(cooling,[[-W*.6,floor+.18,radZ],[-W*.58,floor+.1,ez],[-.25,engineBottom+.06,ez]],.012,m.hose);}
 const elec=part('electric','Battery modules and drive motors');
 if(c.powertrain!=='ice'){
  const length=Math.min(wb-.65,1.8),thick=.075+c.battery*.0006,by=frameY+.025;
  box(elec,W*1.28,thick,length,m.battery,0,by+thick/2,-.04,.035);
  for(let i=0;i<6;i++){const z=-length*.4+i*length*.8/5;box(elec,W*1.19,.007,.016,m.darkMetal,0,by+thick+.004,z-.04,.002);for(const s of [-1,1])bolts(elec,[[s*W*.59,by+thick+.009,z-.04]],m.chrome,'y',.009);}
  for(let i=0;i<c.motorCount;i++){const z=c.motorCount===1?(c.drive==='FWD'?wb/2:-wb/2):i<2?wb/2:-wb/2,x=c.motorCount===1?0:(i%2===0?-.31:.31),r=c.motorType==='axial'?.145:.105,len=c.motorType==='axial'?.09:.23;
   cyl(elec,r,len,m.cast,x,R+.01,z,'x');for(let j=0;j<7;j++)ring(elec,r+.003,.004,m.chrome,x-len*.45+j*len*.15,R+.01,z,'x');cyl(elec,r*.75,.018,m.darkMetal,x+len*.54,R+.01,z,'x');
   box(elec,.13,.07,.15,m.battery,x,R+.15,z,.02);pipe(elec,[[x,R+.15,z],[x+.1,R+.16,z*.85],[W*.55,by+thick+.04,z*.6],[W*.55,by+thick+.015,0]],.012,m.cable,30);
  }
 }
 const transmission=part('transmission','Gearbox, final drive and CV joints');
 if(c.powertrain!=='ev'){
  const tz=ez+(ez>0?-.36:.36),ty=floor+.2;
  cyl(transmission,.13,.17,m.cast,0,ty,tz,'z',low?12:28,.095);cyl(transmission,.087,.3,m.cast,0,ty,tz+(ez>0?-.18:.18),'z');
  for(let i=0;i<6;i++)ring(transmission,.09,.008,m.chrome,0,ty,tz+(ez>0?-1:1)*(.05+i*.045));
  for(let i=0;i<8;i++){const a=i*Math.PI/4;bolts(transmission,[[Math.cos(a)*.111,ty+Math.sin(a)*.111,tz+.091]],m.chrome,'z',.009);}
 }
 for(const wz of [-wb/2,wb/2]){
  if((c.drive==='RWD'&&wz>0)||(c.drive==='FWD'&&wz<0))continue;
  const diff=box(transmission,.21,.19,.21,m.cast,0,R,wz,.06);
  for(const s of [-1,1]){rod(transmission,[s*.11,R,wz],[s*(l.wheelX-l.tireWidth*.3),R,wz],.022,m.chrome);for(const x of [s*.16,s*(l.wheelX-l.tireWidth*.5)]){cyl(transmission,.046,.075,m.rubber,x,R,wz,'x');for(let i=0;i<4;i++)ring(transmission,.047,.005,m.dark,x-.025+i*.016,R,wz,'x');}}
 }
 if(c.drive==='AWD'||(c.powertrain!=='ev'&&c.enginePosition==='front'&&c.drive==='RWD')){rod(transmission,[0,floor+.11,-wb/2],[0,floor+.11,wb/2-.2],.028,m.darkMetal);for(const z of [-wb/2+.12,wb/2-.26]){cyl(transmission,.042,.07,m.chrome,0,floor+.11,z,'z');}}
}
export function buildWheels(ctx){
 const {c,l,k,m,part,low,wheels}=ctx,{W,wb,R,floor,belt,tireWidth,arch,wheelX}=l;
 const {mesh,cyl,box,rod,pipe,ring,sphere,bolts,spring}=k,rim=c.rimSize*.0254/2,discR=Math.min(c.disc/2000,rim-.035),susp=part('suspension','Connected suspension');
 for(const wz of [-wb/2,wb/2])for(const side of [-1,1]){
  const wx=side*wheelX,g=part('wheels','Wheel and brake');g.position.set(wx,R,wz);
  const pivot=new THREE.Group(),spin=new THREE.Group();g.add(pivot);pivot.add(spin);pivot.rotation.z=-side*c.camber*Math.PI/180;
  const points=[[rim*.96,-tireWidth*.45],[R*.86,-tireWidth*.51],[R*.97,-tireWidth*.42],[R,-tireWidth*.28],[R,tireWidth*.28],[R*.97,tireWidth*.42],[R*.86,tireWidth*.51],[rim*.96,tireWidth*.45]];
  const tire=mesh(spin,new THREE.LatheGeometry(points.map(p=>new THREE.Vector2(...p)),low?32:c.quality==='ultra'?96:64),m.rubber);tire.rotation.z=Math.PI/2;
  const x=side*tireWidth*.46;
  // Open barrel: the rotor, hub, spokes and caliper occupy separate axial planes.
  const barrel=mesh(spin,new THREE.CylinderGeometry(rim*.91,rim*.91,tireWidth*.77,low?24:56,1,true),m.wheel);barrel.rotation.z=Math.PI/2;
  for(const f of [-1,1]){ring(spin,rim*.96,.012,m.chrome,f*tireWidth*.44,0,0,'x');ring(spin,rim*.9,.011,m.wheel,f*tireWidth*.45,0,0,'x');ring(spin,R*.85,.0018,m.sidewall,f*tireWidth*.505,0,0,'x');}
  cyl(spin,discR,.016,m.disc,side*tireWidth*.17,0,0,'x');cyl(spin,discR*.45,.025,m.cast,side*tireWidth*.2,0,0,'x');
  if(!low)for(let j=0;j<24;j++){const a=j/24*Math.PI*2;for(const frac of c.brakeDiscStyle==='drilled'?[.69,.86]:[]){const r=discR*frac;cyl(spin,.0055,.0018,m.dark,side*(tireWidth*.17+.009),Math.cos(a)*r,Math.sin(a)*r,'x',6);}if(c.brakeDiscStyle==='slotted')rod(spin,[side*(tireWidth*.17+.009),Math.cos(a)*discR*.62,Math.sin(a)*discR*.62],[side*(tireWidth*.17+.009),Math.cos(a+.14)*discR*.89,Math.sin(a+.14)*discR*.89],.0028,m.dark);}
  const counts={five:5,split:5,mesh:12,disc:0,turbine:12,deepdish:6},n=counts[c.wheelStyle];
  for(let j=0;j<n;j++){
   const a=j/n*Math.PI*2;
   for(const split of c.wheelStyle==='split'||c.wheelStyle==='mesh'?[-1,1]:[0]){
    const a2=a+split*.10+(c.wheelStyle==='turbine'?.19:0),r0=.044,r1=rim*.87;
    const coords=[[side*tireWidth*.36,Math.cos(a)*r0,Math.sin(a)*r0],[x-side*.018,Math.cos(a+.045)*rim*.52,Math.sin(a+.045)*rim*.52],[x,Math.cos(a2)*r1,Math.sin(a2)*r1]];
    pipe(spin,coords,c.wheelStyle==='mesh'?.009:c.wheelStyle==='five'?.018:.012,m.wheel,low?6:12);
   }
  }
  if(c.wheelStyle==='disc'){cyl(spin,rim*.88,.012,m.wheel,x,0,0,'x');for(let i=0;i<8;i++){const a=i/8*Math.PI*2;cyl(spin,.018,.002,m.dark,x+side*.008,Math.cos(a)*rim*.65,Math.sin(a)*rim*.65,'x');}}
  cyl(spin,.05,.024,m.wheel,x,0,0,'x');cyl(spin,.024,.026,m.chrome,x+side*.009,0,0,'x');
  for(let j=0;j<5;j++){const a=j/5*Math.PI*2;bolts(spin,[[x+side*.019,Math.cos(a)*.035,Math.sin(a)*.035]],m.chrome,'x',.007);}
  // A fixed caliper on the knuckle must not spin with the brake rotor.
  const calX=side*tireWidth*.22,calZ=-discR*.8;
  box(pivot,.075,discR*.9,.073,m.caliper,calX,0,calZ,.021);
  for(let i=0;i<c.caliperPistons/2;i++){const y=-discR*.27+i/(c.caliperPistons/2)*discR*.57;cyl(pivot,.022,.012,m.darkMetal,calX+side*.04,y,calZ,'x');}
  pipe(pivot,[[calX,discR*.4,calZ],[calX-side*.1,discR*.48,calZ],[ -side*tireWidth*.4,discR*.24,.03]],.004,m.hose);
  if(c.tire!=='slick'){
   const lines=c.tire==='offroad'?3:4;
   for(let j=0;j<lines;j++)ring(spin,R+.0008,.0025,m.tread,(j-(lines-1)/2)*tireWidth*.17,0,0,'x');
   for(let i=0;i<(low?24:48);i++){const a=i/(low?24:48)*Math.PI*2;
    if(c.tire==='offroad'){const o=box(spin,tireWidth*.75,.011,.036,m.tread,0,Math.cos(a)*R,Math.sin(a)*R,.004);o.rotation.x=a;}
    else for(const f of [-1,1])pipe(spin,[[f*tireWidth*.39,Math.cos(a)*R,Math.sin(a)*R],[f*tireWidth*.11,Math.cos(a+.06)*R,Math.sin(a+.06)*R]],.002,m.tread,4);
   }
  }
  const valveA=.45;rod(spin,[x,Math.cos(valveA)*rim*.8,Math.sin(valveA)*rim*.8],[x+side*.02,Math.cos(valveA)*rim*.8,Math.sin(valveA)*rim*.8],.004,m.dark);
  const uprightX=wx-side*tireWidth*.43,innerX=side*W*.43,lowerY=Math.max(floor+.055,R-.12),upperY=Math.max(R+.15,belt-.12);
  rod(susp,[uprightX,lowerY,wz],[uprightX,R+.13,wz],.025,m.cast);
  for(const dz of [-.19,.19]){rod(susp,[innerX,lowerY,wz+dz],[uprightX,R-.08,wz],.019,m.cast);sphere(susp,.028,m.darkMetal,innerX,lowerY,wz+dz);}
  if(['double','multilink','pushrod'].includes(c.suspension))for(const dz of [-.15,.15])rod(susp,[innerX,upperY,wz+dz],[uprightX,R+.1,wz],.014,m.cast);
  const bottom=[uprightX-side*.06,R-.01,wz],top=[side*W*.64,upperY+.08,wz];
  if(c.suspension==='pushrod'){
   const rocker=[side*W*.43,upperY+.02,wz],end=[side*W*.2,upperY+.05,wz+.25];rod(susp,bottom,rocker,.015,m.chrome);sphere(susp,.038,m.cast,...rocker);rod(susp,rocker,end,.018,m.chrome);spring(susp,rocker,end,.039,m.spring);
  }else{rod(susp,bottom,top,.019,m.chrome);const bodyEnd=bottom.map((v,i)=>v*.4+top[i]*.6);rod(susp,bottom,bodyEnd,.029,m.damper);const sa=bottom.map((v,i)=>v*.65+top[i]*.35);spring(susp,sa,top,.043,m.spring);cyl(susp,.063,.018,m.cast,top[0],top[1],top[2]);}
  if(c.suspension==='multilink')rod(susp,[innerX,lowerY+.09,wz-.28],[uprightX,R+.03,wz+.08],.013,m.cast);
  rod(susp,[side*.2,R+.02,wz+.12],[uprightX,R+.01,wz+.12],.011,m.chrome);
  pipe(susp,[[innerX,lowerY-.04,wz-.2],[side*.2,lowerY-.04,wz-.2],[0,lowerY-.04,wz-.2]],.01,m.darkMetal);
  wheels.push({group:g,pivot,spin,front:wz>0,side,discRadius:discR,rimRadius:rim});
 }
}
