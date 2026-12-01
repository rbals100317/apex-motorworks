// Shared packaging hard points. Enclosures and pipes consume these same sizes;
// they must not independently guess where a neighbouring part finishes.
export function mechanicalLayout(c,l){
 const {L,W,wb,floor,R,frontBase,rearBase}=l;
 const count=Number(c.engine.slice(1))/(c.engine[0]==='I'?1:c.engine==='W16'?4:2),width=c.engine[0]==='F'?.68:c.engine[0]==='I'?.28:.53;
 const radiator={z:L-.275,depth:{single:.065,dual:.09,triple:.125}[c.radiatorCore]||.09,intercoolerZ:L-.09};
 let length=Math.min(.88,.3+count*.065,Math.max(.27,(l.engineZ>0?L-frontBase:L+rearBase)-.12)),engineZ=l.engineZ;
 if(c.enginePosition==='front'&&c.body!=='formula'){
  const limit=radiator.z-radiator.depth*.67-.065;
  length=Math.max(.23,Math.min(length,(limit-frontBase-.04)/1.16));
  engineZ=Math.min(engineZ,limit-length*.62);
 }
 if(c.body==='formula')engineZ=Math.min(engineZ,-.53-length*.62-.055);
 const engine={z:engineZ,length,width,crankY:floor+.115};
 const dir=c.enginePosition==='front'||c.body==='formula'?-1:1,face=engineZ+dir*(length*.5+.018);
 const gearbox={dir,z:face+dir*.10,y:engine.crankY,face,front:Math.max(face,face+dir*.54),rear:Math.min(face,face+dir*.54)};
 const cabinRear=c.body==='formula'?-.53:c.powertrain!=='ev'&&c.enginePosition!=='front'?Math.max(rearBase,engineZ+length*.62+.055):rearBase;
 const cabinY=Math.max(floor+.11,l.belt-.41)-.03;
 const packFront=Math.min(frontBase-.2,wb*.25,c.powertrain==='hybrid'&&c.body!=='formula'&&dir<0?gearbox.rear-.16:Infinity),packRear=Math.max(cabinRear+.14,-wb*.25,c.powertrain==='hybrid'&&dir>0?gearbox.front+.16:-Infinity),packLength=Math.max(.25,Math.min(c.body==='formula'?.78:1.4,packFront-packRear));
 const pack={outer:c.body==='formula'?.245:Math.min(W*.55,l.baseW*.81,c.chassis==='ladder'?W*.44-.09:Infinity),inner:c.body==='formula'?.045:c.powertrain==='hybrid'?.18:.12,z:(packFront+packRear)/2,length:packLength,bottom:floor+.027,thickness:c.body==='formula'?.052:Math.max(.042,Math.min(.075+c.battery*.00035,cabinY-floor-.066))};
 pack.top=pack.bottom+pack.thickness+.029;
 const motors=[];
 if(c.powertrain!=='ice')for(let i=0;i<c.motorCount;i++){
  const axle=c.motorCount===1?(c.drive==='FWD'?1:-1):c.motorCount===2?(c.drive==='AWD'?(i===0?1:-1):c.drive==='FWD'?1:-1):i<2?1:-1;
  const side=c.motorCount===1?1:c.motorCount===2&&c.drive==='AWD'?(i===0?-1:1):i%2===0?-1:1;
  const radius=c.motorType==='axial'?.145:.105,len=c.motorType==='axial'?.09:.23;
  motors.push({x:side*(c.body==='formula'?.27:.33),y:floor+radius+.018,z:axle*wb/2,axle,side,radius,len});
 }
 return {engine,radiator,gearbox,pack,motors,cabinRear};
}
const ramp=(v,inner,outer)=>{const t=Math.max(0,Math.min(1,(Math.abs(v)-inner)/(outer-inner)));return 1-t*t*(3-2*t);};
export function mechanicalFloorY(c,l,x,z){
 const {pack,motors,gearbox}=l.mechanical;let y=l.floor+.08;
 if(c.powertrain!=='ice'){
  const inPack=ramp(Math.abs(x)-(pack.inner+pack.outer)/2,(pack.outer-pack.inner)/2+.035,(pack.outer-pack.inner)/2+.085)*ramp(z-pack.z,pack.length/2+.055,pack.length/2+.105);
  y-=inPack*.067;
  for(const a of motors){const cover=a.y+a.radius+.025,span=a.len*.56+.026,w=ramp(x-a.x,span,span+.09)*ramp(z-a.z,a.radius+.025,a.radius+.13);if(w>0)y=Math.max(y,l.floor+.08+(cover-l.floor-.08)*w);}
 }
 if(c.powertrain!=='ev'){const w=ramp(x,.155,.24)*ramp(z-(gearbox.front+gearbox.rear)/2,(gearbox.front-gearbox.rear)/2+.025,(gearbox.front-gearbox.rear)/2+.13);if(w>0)y=Math.max(y,l.floor+.08+(gearbox.y+.155-l.floor-.08)*w);}
 return y;
}
export function cabinClearanceY(l,x,z){
 const {pack,motors,gearbox}=l.mechanical,c=l.config;let y=mechanicalFloorY(c,l,x,z)+.025;
 if(c.powertrain!=='ice'&&Math.abs(z-pack.z)<pack.length/2+.045&&Math.abs(x)<pack.outer+.045)y=Math.max(y,pack.top+.025);
 return y;
}
