import {buildBrakeDuct} from './performance-parts.js';
import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {castHousing} from './manufactured-forms.js';
const vec=a=>new THREE.Vector3(...a);
export function buildWheels(ctx){
 const {c,l,k,m,part,low,wheels}=ctx,{W,wb,R,floor,belt,tireWidth:tw,wheelX}=l,p=precisionKit(k,m,low),rim=c.rimSize*.0254/2,discR=Math.min(c.disc/2000,rim-.05),susp=part('suspension','Connected suspension');
 for(const wz of [-wb/2,wb/2])for(const side of [-1,1]){
  const id=(wz>0?'front':'rear')+(side<0?'-left':'-right'),label=(wz>0?'앞':'뒤')+(side<0?' 왼쪽':' 오른쪽'),wx=side*wheelX,g=part('wheels',label+' 휠 · 브레이크');g.position.set(wx,R,wz);g.userData.detail={id:'wheel-'+id,label:label+' 휠 전체',focus:true};
  const pivot=new THREE.Group(),spin=new THREE.Group();g.add(pivot);pivot.add(spin);pivot.rotation.z=-side*c.camber*Math.PI/180;
  const tire=p.assembly(spin,'tire-'+id,label+' 타이어 · 비드 · 트레드'),profile=[[rim*.97,-tw*.45],[rim*1.025,-tw*.48],[R*.77,-tw*.515],[R*.86,-tw*.52],[R*.94,-tw*.465],[R*.978,-tw*.4],[R*.997,-tw*.32]];
  // Circumferential tread channels are recessed into the tyre surface itself.
  const grooves=['slick','endurance'].includes(c.tire)?[]:c.tire==='drag'?[-.18,.18]:[-.23,-.077,.077,.23];
  for(const f of grooves)profile.push([R,tw*f-.0035],[R-.004,tw*f-.002],[R-.004,tw*f+.002],[R,tw*f+.0035]);
  profile.push([R,tw*.32],[R*.978,tw*.4],[R*.94,tw*.465],[R*.86,tw*.52],[R*.77,tw*.515],[rim*1.025,tw*.48],[rim*.97,tw*.45],[rim*.95,tw*.4],[rim*.95,-tw*.4],[rim*.97,-tw*.45]);
  p.lathe(tire,profile,m.rubber,[0,0,0],'x',low?48:c.quality==='ultra'?112:80);
  for(const s of [-1,1])for(const frac of [.83,.9])k.ring(tire,R*frac,.0013,m.sidewall,s*tw*.514,0,0,'x');
  if(!['slick','endurance','drag'].includes(c.tire))for(let i=0;i<(low?32:56);i++){
   const a=i/(low?32:56)*Math.PI*2;
   if(c.tire==='offroad')for(const s of [-1,1]){const block=k.box(tire,tw*.34,.012,.035,m.rubber,s*tw*.22,Math.cos(a)*R,Math.sin(a)*R,.004);block.rotation.x=a;block.rotation.y=s*.18;}
   else for(const s of [-1,1])k.grid(tire,4,1,(u,v)=>{const angle=a+u*.055+(v-.5)*.006,r=R*(.979+.022*Math.min(1,u*2));return[s*tw*(.405-u*.155),Math.cos(angle)*r,Math.sin(angle)*r];},m.tread);
  }
  for(const s of [-1,1]){
   p.stamp(tire,'APEX',[s*tw*.52,R*.85,0],R*.47,m.sidewall,s>0?'x':'-x');
   p.stamp(tire,`${c.tireWidth} ${c.sidewall} R${c.rimSize}`,[s*tw*.52,-R*.84,0],R*.66,m.sidewall,s>0?'x':'-x');
  }
  const wheel=p.assembly(spin,'rim-'+id,label+' 단조 림 · 허브 · 체결부'),x=side*tw*.455;
  p.lathe(wheel,[[rim*.91,-tw*.43],[rim*.96,-tw*.43],[rim*.985,-tw*.465],[rim*.985,-tw*.43],[rim*.95,-tw*.4],[rim*.91,-tw*.3],[rim*.89,-tw*.19],[rim*.89,tw*.19],[rim*.92,tw*.36],[rim*.965,tw*.43],[rim*.985,tw*.465],[rim*.985,tw*.435],[rim*.95,tw*.42],[rim*.9,tw*.35],[rim*.86,tw*.19],[rim*.86,-tw*.19],[rim*.88,-tw*.3],[rim*.91,-tw*.43]],m.wheel,[0,0,0],'x',low?40:80);
  for(const s of [-1,1])k.ring(wheel,rim*.98,.0035,m.chrome,s*tw*.46,0,0,'x');
  const counts={five:5,split:5,mesh:10,disc:0,turbine:12,deepdish:6,yspoke:5,rally:0},n=counts[c.wheelStyle];
  for(let j=0;j<n;j++)for(const split of ['split','mesh','yspoke'].includes(c.wheelStyle)?[-1,1]:[0]){
   const r0=c.wheelStyle==='yspoke'?rim*.42:.035,r1=rim*.88,spread=split*(c.wheelStyle==='yspoke'?.065:.045),wide=c.wheelStyle==='five'?.019:c.wheelStyle==='turbine'?.021:.009,curve=c.wheelStyle==='turbine'?.036:0;
   const outline=[[-wide*.75,r0],[-wide, rim*.43],[spread-wide+curve,r1-.012],[spread+wide+curve,r1],[spread+wide*.8,r1+.007],[wide,rim*.43],[wide*.8,r0]];
   const spoke=p.extrusion(wheel,outline,.013,m.wheel,[0,0,0],.003);
   const attr=spoke.geometry.attributes.position;for(let i=0;i<attr.count;i++){const u=Math.max(0,Math.min(1,(attr.getY(i)-r0)/(r1-r0)));attr.setZ(i,attr.getZ(i)-(c.wheelStyle==='deepdish'?.064:.033)*(1-u)**1.5);}spoke.geometry.computeVertexNormals();
   spoke.position.x=x;spoke.rotation.set(j*Math.PI*2/n,side*Math.PI/2,0,'XYZ');
  }
  if(c.wheelStyle==='yspoke')for(let j=0;j<5;j++){const stem=p.extrusion(wheel,[[-.017,.03],[-.021,rim*.43],[.021,rim*.43],[.017,.03]],.022,m.wheel,[x-side*.02,0,0],.004);stem.rotation.set(j*Math.PI*2/5,side*Math.PI/2,0,'XYZ');}
  if(['disc','rally'].includes(c.wheelStyle)){
   const holes=[],count=c.wheelStyle==='rally'?8:10;for(let j=0;j<count;j++){const a=j*Math.PI*2/count;holes.push([Math.cos(a)*rim*.68,Math.sin(a)*rim*.68,c.wheelStyle==='rally'?rim*.135:.014]);}
   p.annulus(wheel,rim*.88,.046,.012,m.wheel,[x,0,0],'x',holes);
  }
  p.lathe(wheel,[[.018,-.035],[.052,-.035],[.062,-.022],[.059,.005],[.025,.012],[.018,.012],[.018,-.035]],m.wheel,[x-side*.015,0,0],'x');
  k.cyl(wheel,.024,.006,m.darkMetal,x+side*.012,0,0,'x',low?20:40);p.stamp(wheel,'A',[x+side*.017,0,0],.025,m.chrome,side>0?'x':'-x');
  const hardware=c.wheelHardware==='centerlock'?p.assembly(wheel,'wheel-hardware-'+id,label+' '+(c.wheelHardware==='centerlock'?'센터록 · 잠금 너트 · 세이프티 핀':'5 러그 · 볼트 시트 · 체결부')):wheel;
  if(c.wheelHardware==='centerlock'){
   p.annulus(hardware,.04,.018,.006,m.chrome,[x+side*.018,0,0],'x');k.cyl(hardware,.033,.019,m.darkMetal,x+side*.029,0,0,'x',6);p.annulus(hardware,.02,.012,.003,m.chrome,[x+side*.04,0,0],'x');
   k.pipe(hardware,[[x+side*.043,-.023,0],[x+side*.046,-.018,.018],[x+side*.046,.018,.018],[x+side*.043,.023,0]],.0022,m.caliper,20);k.rod(hardware,[x+side*.043,-.023,0],[x+side*.043,.023,0],.0018,m.chrome);
  }else for(let j=0;j<5;j++){const a=j*Math.PI*2/5;p.fastener(hardware,[x+side*.007,Math.cos(a)*.043,Math.sin(a)*.043],side>0?'x':'-x',.007);}
  const valveA=.45,valve=[x,Math.cos(valveA)*rim*.82,Math.sin(valveA)*rim*.82];p.sleeve(wheel,valve,[x+side*.019,valve[1],valve[2]],.004,m.rubber,.001);k.cyl(wheel,.0045,.009,m.chrome,x+side*.023,valve[1],valve[2],'x',6);
  const rotor=p.assembly(spin,'rotor-'+id,label+' 브레이크 디스크 · 통풍로'),rotorX=side*tw*.15;
  buildRotor(rotor,k,p,m,c,low,discR,rotorX);
  const caliper=p.assembly(pivot,'caliper-'+id,label+' 고정 캘리퍼 · 패드');
  buildCaliper(caliper,k,p,m,c,low,discR,rotorX,side);
  if(wz>0)buildBrakeDuct(ctx,pivot,{id,side,tw,discR,rotorX});
  const mountY=c.body==='formula'?Math.max(R+.15,belt-.12)+.08:l.suspensionTop(wz),uprightX=wx-side*tw*.43,innerX=side*W*.43,lowerY=Math.max(floor+.055,R-.12),upperY=Math.min(mountY-.08,R+.14),suspension=p.assembly(susp,'suspension-'+id,label+' 서스펜션 · 링크');
  // The bearing carrier connects both wishbones, track rod and drive shaft.
  p.extrusion(suspension,[[-.043,-.12],[-.064,-.065],[-.055,.05],[-.025,.145],[.027,.145],[.056,.052],[.047,-.09],[.027,-.12]],.047,m.cast,[uprightX,R,wz],.009).rotation.y=Math.PI/2;
  p.annulus(suspension,.053,.024,.038,m.darkMetal,[uprightX,R,wz],'x');
  // Wheel-speed pickup and its clipped flexible lead stay on the upright.
  const pickup=[uprightX-side*.028,R+.044,wz+.018];
  k.cyl(suspension,.007,.022,m.darkMetal,...pickup,'x',low?8:16);k.box(suspension,.016,.013,.023,m.rubber,pickup[0]-side*.009,pickup[1]+.008,pickup[2],.004);
  p.hose(suspension,[[pickup[0]-side*.013,pickup[1]+.011,pickup[2]],[uprightX-side*.045,R+.1,wz+.025],[innerX,upperY,wz+.15]],.003,m.rubber,{clamps:false});
  p.collar(suspension,[innerX,upperY,wz+.15],[1,0,0],.014,.009,m.darkMetal);
  for(const dz of [-.19,.19]){
   const a=[innerX,lowerY,wz+dz],b=[uprightX,R-.08,wz];forgedLink(suspension,k,p,m,a,b,.022);p.joint(suspension,a,.027,'z');
  }
  p.joint(suspension,[uprightX,R-.08,wz],.025,'y');
  if(['double','multilink','pushrod'].includes(c.suspension))for(const dz of [-.15,.15]){const a=[innerX,upperY,wz+dz],b=[uprightX,R+.1,wz];forgedLink(suspension,k,p,m,a,b,.016);p.joint(suspension,a,.021,'z');}
  const bottom=[uprightX-side*.06,R-.01,wz],top=[side*W*.64,mountY,wz],damper=p.assembly(suspension,'damper-'+id,label+' 코일오버 · 스프링 · 조절 링');
  if(c.suspension==='pushrod'){
   const rocker=[side*W*.43,upperY+.02,wz],end=[side*W*.2,upperY+.05,wz+.25];k.rod(suspension,bottom,rocker,.012,m.chrome);
   p.extrusion(suspension,[[-.045,-.027],[.035,-.025],[.055,.016],[-.02,.045]],.024,m.cast,rocker,.005);p.joint(suspension,rocker,.023,'z');buildDamper(damper,k,p,m,low,rocker,end);
  }else buildDamper(damper,k,p,m,low,bottom,top);
  if(c.suspension==='multilink')forgedLink(suspension,k,p,m,[innerX,lowerY+.09,wz-.28],[uprightX,R+.03,wz+.08],.013);
  const tieA=[side*.2,R+.02,wz+.12],tieB=[uprightX,R+.01,wz+.12];k.rod(suspension,tieA,tieB,.009,m.chrome);p.joint(suspension,tieB,.018,'y');p.bellows(suspension,tieA,[side*.34,R+.02,wz+.12],.023);
  k.pipe(suspension,[[innerX,lowerY-.04,wz-.2],[side*.2,lowerY-.04,wz-.2],[0,lowerY-.04,wz-.2]],.009,m.darkMetal);k.rod(suspension,[innerX,lowerY-.04,wz-.2],[innerX,lowerY+.075,wz-.18],.006,m.chrome);
  wheels.push({group:g,pivot,spin,caliper,rotor,damper,front:wz>0,side,discRadius:discR,rimRadius:rim});
 }
}
function buildRotor(g,k,p,m,c,low,r,x){
 const inner=r*.47,holes=[];
 if(c.brakeDiscStyle==='drilled')for(let i=0;i<(low?12:18);i++){const a=i/(low?12:18)*Math.PI*2;for(const [f,offset]of [[.67,0],[.84,.11]])holes.push([Math.cos(a+offset)*r*f,Math.sin(a+offset)*r*f,.0045]);}
 if(c.brakeDiscStyle==='slotted'){
  const outline=Array.from({length:low?48:96},(_,i)=>[Math.cos(i/(low?48:96)*Math.PI*2)*r,Math.sin(i/(low?48:96)*Math.PI*2)*r]),slots=[[0,0,inner]];
  for(let i=0;i<12;i++){const a=i*Math.PI/6,slot=[];for(const side of [-1,1])for(let j=0;j<=6;j++){const u=side>0?j/6:1-j/6,rad=r*(.58+u*.34),angle=a+u*.18+side*.0016/r;slot.push([Math.cos(angle)*rad,Math.sin(angle)*rad]);}slots.push(slot);}
  for(const side of [-1,1]){p.annulus(g,r,inner,.0025,m.darkMetal,[x+side*.011,0,0],'x');p.plate(g,outline,slots,.0015,m.disc,[x+side*.013,0,0],'x',0);}
 }else for(const offset of [-.012,.012])p.annulus(g,r,inner,.004,m.disc,[x+offset,0,0],'x',holes);
 // Open inner/outer edges expose a real ventilated gap and curved radial vanes.
 for(let i=0;i<(low?24:36);i++){const a=i/(low?24:36)*Math.PI*2;k.grid(g,3,1,(u,v)=>{const rr=inner+(r-inner)*u,theta=a+u*.14;return[x+(v-.5)*.021,Math.cos(theta)*rr,Math.sin(theta)*rr];},m.darkMetal);}
 p.lathe(g,[[r*.2,-.027],[r*.44,-.027],[r*.49,-.011],[r*.49,.011],[r*.43,.011],[r*.39,-.012],[r*.2,-.012],[r*.2,-.027]],m.darkMetal,[x,0,0],'x');
 for(let i=0;i<10;i++){const a=i*Math.PI/5;p.fastener(g,[x+.016,Math.cos(a)*r*.46,Math.sin(a)*r*.46],'x',.0045,m.damper);}
 for(const f of [.53,.94])k.ring(g,r*f,.0008,m.chrome,x+.0145,0,0,'x');

 g.userData.rotor={radius:r,ventGap:.02,holeCount:holes.length};
}
function buildCaliper(g,k,p,m,c,low,r,x,side){
 const z=-r*.77,h=r*.53;
 // Opposed halves and two bridges straddle the rotor without filling its gap.
 for(const s of [-1,1]){
  const half=castHousing(k,g,m.caliper,[[0,h*2.04,.061,.023],[.004,h*2.13,.067,.026],[.014,h*2.12,.065,.027],[.024,h*1.97,.055,.025],[.027,h*1.84,.044,.021]],[x+s*.024,0,z],low);half.rotation.z=-s*Math.PI/2;
  const pad=p.extrusion(g,[[-.021,-h*.83],[-.024,h*.83],[.024,h*.83],[.027,-h*.83]],.004,m.seal,[x+s*.021,0,z],.004);pad.rotation.y=Math.PI/2;
  for(let i=0;i<c.caliperPistons/2;i++){
   const y=(i-(c.caliperPistons/2-1)/2)*h*1.3/(c.caliperPistons/2),pr=Math.min(.021,h*.54/(c.caliperPistons/2));
   if(s===side){const boss=p.lathe(g,[[0,0],[pr,0],[pr*.98,.002],[pr*.76,.005],[0,.006]],m.caliper,[x+s*.047,y,z],'y',low?12:24);boss.rotation.z=-s*Math.PI/2;}
   else{k.cyl(g,pr,.007,m.caliper,x+s*.048,y,z,'x',low?14:28);p.annulus(g,pr*.73,pr*.57,.0015,m.darkMetal,[x+s*.052,y,z],'x');}
  }
 }
 for(const y of [-h*.65,h*.65]){const bridge=castHousing(k,g,m.caliper,[[-.009,.092,.049,.014],[.003,.094,.048,.015],[.009,.081,.037,.014]],[x,y,z-.004],low);p.fastener(g,[x+side*.054,y,z-.004],side>0?'x':'-x',.0055);}
 // Separate backing plates, retaining pins and a bowed anti-rattle spring.
 for(const s of [-1,1]){const plate=p.extrusion(g,[[-.019,-h*.8],[-.024,-h*.6],[-.024,h*.6],[-.019,h*.8],[.019,h*.8],[.024,h*.6],[.024,-h*.6],[.019,-h*.8]],.002,m.darkMetal,[x+s*.023,0,z],.003);plate.rotation.y=Math.PI/2;}
 for(const y of [-h*.43,h*.43]){k.rod(g,[x-.045,y,z+.019],[x+.046,y,z+.019],.0024,m.chrome);p.fastener(g,[x+side*.05,y,z+.019],side>0?'x':'-x',.0035);}
 k.grid(g,low?8:16,2,(u,v)=>[x+(v-.5)*.034,(u-.5)*h*.86,z+.021+.005*Math.sin(u*Math.PI)],m.chrome);
 p.hose(g,[[x+side*.05,-h*.73,z+.008],[x+side*.057,-h*.8,z-.01],[x+side*.057,h*.8,z-.01],[x+side*.05,h*.73,z+.008]],.0025,m.chrome,{clamps:false});
 k.cyl(g,.004,.016,m.chrome,x+side*.044,h*.99,z+.005,'y',6);k.sphere(g,.0048,m.rubber,x+side*.044,h*1.08,z+.005);
 p.stamp(g,'APEX',[x+side*.055,0,z],h*1.08,m.chrome,side>0?'x':'-x',Math.PI/2);
 const banjo=[x-side*.052,h*.6,z+.009];p.annulus(g,.008,.003,.005,m.chrome,banjo,'x');p.fastener(g,[banjo[0]-side*.004,banjo[1],banjo[2]],side>0?'-x':'x',.0045);
 p.hose(g,[banjo,[x-side*.09,h+.02,z+.025],[-side*.13,r*.3,.03]],.0038,m.hose,{clamps:true});
}
function forgedLink(g,k,p,m,a,b,r){
 const length=vec(a).distanceTo(vec(b)),link=p.extrusion(g,[[-r,0],[-r*.65,length*.22],[-r*.48,length*.78],[-r*.75,length],[r*.75,length],[r*.48,length*.78],[r*.65,length*.22],[r,0]],r*.6,m.cast,a,r*.15);link.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vec(b).sub(vec(a)).normalize());
}
function buildDamper(g,k,p,m,low,a,b){
 const length=vec(a).distanceTo(vec(b));g.position.copy(vec(a));g.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),vec(b).sub(vec(a)).normalize());
 p.lathe(g,[[.014,0],[.023,.035],[.025,length*.54],[.021,length*.59],[.009,length*.6],[.009,length*.94],[.014,length*.97]],m.damper);
 k.cyl(g,.009,length*.45,m.chrome,0,length*.73,0);
 for(let i=0;i<(low?12:22);i++){const y=length*.12+i*length*.39/((low?12:22)-1);p.annulus(g,.026,.024,.0015,m.chrome,[0,y,0],'y');}
 for(const y of [length*.26,length*.3]){const rim=[];for(let i=0;i<48;i++){const a=i/48*Math.PI*2,r=i%8<2?.035:.04;rim.push([Math.cos(a)*r,Math.sin(a)*r]);}p.plate(g,rim,[[0,0,.024]],.009,m.damper,[0,y,0],'y',low?0:.0007);}
 p.annulus(g,.048,.023,.012,m.cast,[0,length*.33,0],'y');p.annulus(g,.045,.014,.01,m.cast,[0,length*.88,0],'y');
 k.spring(g,[0,length*.35,0],[0,length*.86,0],.037,m.spring);
 p.bellows(g,[0,length*.7,0],[0,length*.91,0],.017);
 for(const y of [0,length]){p.annulus(g,.023,.009,.025,m.cast,[0,y,0]);p.annulus(g,.016,.008,.027,m.rubber,[0,y,0]);p.fastener(g,[0,y,.016],'z',.007);}
 p.annulus(g,.06,.012,.016,m.cast,[0,length*.96,0],'y');for(let i=0;i<3;i++){const a=i*Math.PI*2/3;p.fastener(g,[Math.cos(a)*.042,length*.972,Math.sin(a)*.042],'y',.005);}
 p.lathe(g,[[.009,0],[.012,.002],[.012,.009],[.008,.012],[0,.012]],m.coupler,[0,length+.004,0]);
 k.box(g,.012,.0015,.002,m.chrome,0,length+.017,0,.0005);
 for(let i=0;i<8;i++){const a=i*Math.PI/4;k.rod(g,[Math.cos(a)*.009,length+.006,Math.sin(a)*.009],[Math.cos(a)*.011,length+.011,Math.sin(a)*.011],.001,m.darkMetal);}
}
