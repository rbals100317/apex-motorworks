import {serviceRoute} from './service-routing.js';
import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {buildWheelHousings} from './wheel-housings.js';

export function buildServiceSystems(ctx,engine){
 const {c,l,k,m,low,part}=ctx,p=precisionKit(k,m,low),{W,wb,R,floor,belt,frontBase,rearBase,engineZ:ez}=l;
 const fx=W*.53,fy=Math.min(belt-.14,l.deckY(fx,frontBase+.12)-.13),fz=frontBase+.15;
 if((!ctx.scope||ctx.scope==='chassis')&&c.body!=='formula'){
 const structure=part('chassis','Wheel tubs and compartment fittings');buildWheelHousings(ctx,structure);
 const services=p.assembly(structure,'service-equipment','브레이크 부스터 · 퓨즈 박스 · 보조 배터리');
 const bx=-W*.47,by=Math.min(belt-.16,l.deckY(-W*.47,frontBase+.12)-.16),bz=frontBase+.12;
 p.lathe(services,[[0,-.03],[.064,-.03],[.076,-.017],[.078,.015],[.068,.033],[0,.035]],m.darkMetal,[bx,by,bz],'z');
 k.cyl(services,.024,.135,m.cast,bx,by,bz+.085,'z');k.box(services,.07,.05,.075,m.reservoir,bx,by+.043,bz+.07,.012);k.cyl(services,.018,.012,m.dark,bx,by+.074,bz+.07,'y',16);
 for(const side of [-1,1]){
  const z=bz+side*.024; p.hose(services,[[bx+side*.021,by,z],[bx+side*.034,by-.055,z],[side*W*.53,floor+.12,wb/2-.08]],.0028,m.chrome,{clamps:false});
 }
 k.box(services,.14,.075,.17,m.dark,fx,fy,fz,.014);k.box(services,.148,.009,.178,m.darkMetal,fx,fy+.043,fz,.007);p.stamp(services,'FUSE',[fx,fy+.049,fz],.083,m.chrome);
 for(const side of [-1,1]){k.box(services,.01,.019,.033,m.chrome,fx+side*.074,fy+.025,fz,.003);p.fastener(services,[fx+side*.064,fy+.05,fz-.065],'y',.004);}
 // One compact low-voltage battery, separate from an EV traction pack.
 const batteryZ=Math.min(l.L-.18,fz+.23),batteryY=Math.min(fy-.025,l.deckY(fx,batteryZ)-.12);
 k.box(services,.145,.12,.18,m.dark,fx,batteryY,batteryZ,.012);k.box(services,.153,.012,.187,m.trim,fx,batteryY+.065,batteryZ,.007);
 for(const side of [-1,1]){const x=fx+side*.049;p.annulus(services,.014,.007,.006,m.chrome,[x,batteryY+.078,batteryZ+.05],'y');k.box(services,.027,.018,.024,side>0?m.caliper:m.dark,x,batteryY+.077,batteryZ+.05,.004);p.hose(services,[[x,batteryY+.082,batteryZ+.05],[x+side*.019,batteryY+.087,batteryZ-.03],[fx,fy+.01,fz+.086]],.005,side>0?m.caliper:m.hose,{clamps:false});}
 k.box(services,.019,.009,.19,m.darkMetal,fx,batteryY+.074,batteryZ,.002);
 const loom=p.assembly(structure,'wiring-loom','배선 하네스 · 커넥터 · 고정 클립');
 for(const side of [-1,1]){
  const x=side*W*.61,z0=frontBase+.1,z1=l.L-.32;
  const points=Array.from({length:9},(_,i)=>{const z=z0+(z1-z0)*i/8;return[x,Math.min(belt-.15,l.deckY(x,z)-.13),z];});p.hose(loom,points,.007,m.hose,{clamps:false});
  for(let i=1;i<8;i+=2){const pos=points[i];k.box(loom,.025,.013,.018,m.darkMetal,pos[0],pos[1]-.007,pos[2],.003);p.fastener(loom,[pos[0]+.009,pos[1]+.003,pos[2]],'y',.0035);}
  const end=points[8];k.box(loom,.025,.022,.036,m.dark,...end,.004);k.box(loom,.028,.009,.012,m.coupler,end[0],end[1]+.015,end[2],.002);
 }
 }
 if(!ctx.scope||ctx.scope==='suspension'){
 const steering=part('suspension','Steering hydraulics and tie rods'),rack=p.assembly(steering,'steering-rack','스티어링 랙 · 타이로드 · 컬럼 조인트'),ry=floor+.17,rz=wb/2-.09;
 p.sleeve(rack,[-.28,ry,rz],[.28,ry,rz],.027,m.cast,.016);
 for(const side of [-1,1]){
  p.bellows(rack,[side*.27,ry,rz],[side*.43,ry,rz],.034);
  const end=[side*(l.wheelX-l.tireWidth*.51),R-.025,wb/2-.07];k.rod(rack,[side*.43,ry,rz],end,.009,m.chrome);p.joint(rack,end,.019,'y');
  p.annulus(rack,.036,.028,.016,m.rubber,[side*.17,ry,rz],'x');k.box(rack,.055,.018,.065,m.cast,side*.17,ry-.032,rz,.005);
 }
 const column=[[-.18,ry+.035,rz],[-.24,ry+.15,frontBase+.05],[c.body==='formula'?0:-Math.min(.38,l.baseW*.51),belt-.08,frontBase-.12]];
 for(let i=0;i<column.length-1;i++)k.rod(rack,column[i],column[i+1],.012,m.darkMetal);for(const pos of column.slice(0,2))p.joint(rack,pos,.021,'z');
 }
 if(c.powertrain==='ev'||ctx.scope&&ctx.scope!=='engine')return;
 const {bottom,top,length:len,width:ew,core}=engine,driveSign=-l.mechanical.gearbox.dir;
 const accessories=p.assembly(core,'engine-accessories','발전기 · 스타터 · 필터 · 보조 배관');
 const sensors=p.assembly(accessories,'engine-sensors','압력·온도 센서 · 방수 커넥터 · 하네스 분기');
 for(const side of [-1,1]){
  const x=side*ew*.47,y=bottom+engine.height*.38,z=ez-len*.28;
  const socket=new THREE.Group();sensors.add(socket);socket.position.set(x,y,z);socket.rotation.z=-side*Math.PI/2;
  p.lathe(socket,[[.006,-.012],[.01,-.012],[.01,0],[.012,.003],[.012,.009],[.008,.013],[0,.013]],m.cast);
  k.cyl(socket,.012,.008,m.cast,0,.005,0,'y',6);
  p.panel(socket,.022,.022,.027,m.hose,[0,.024,0],.006);p.panel(socket,.025,.004,.03,m.coupler,[0,.034,0],.007);
  k.box(socket,.007,.004,.012,m.cast,0,.038,0,.001);
  p.bake(socket,sensors);
  const start=[x+side*.038,y,z],join=[side*(ew*.5+.031),bottom+engine.height*.62,ez+len*.31];
  p.hose(sensors,[start,[x+side*.055,y+.03,z+.05],join],.0038,m.hose,{clamps:false});
  p.hose(sensors,[join,[side*(ew*.5+.031),bottom+engine.height*.62,ez-len*.39]],.0055,m.hose,{clamps:false});
  const terminal=[side*(ew*.5+.031),bottom+engine.height*.62,ez-len*.39];p.panel(sensors,.022,.016,.033,m.coupler,terminal,.005);
  const junction=[ew*.5+.11,bottom+.154,ez+driveSign*(len*.56-.069)];
  p.hose(sensors,[join,[side*(ew*.5+.041),bottom+.15,ez+driveSign*len*.47],[ew*.5+.11,bottom+.15,ez+driveSign*len*.47],junction],.0055,m.hose,{clamps:false});
  for(const dz of [-.23,.18]){const zz=ez+len*dz;k.box(sensors,.018,.012,.016,m.coupler,side*(ew*.5+.031),bottom+engine.height*.62,zz,.004);}
 }
 let aux=p.assembly(accessories,'alternator','발전기 · 통풍 엔드 실드 · 구리 스테이터');
 const ax=ew*.5+.065,ay=bottom+.12,az=ez+driveSign*(len*.56-.044);
 // Ventilated alternator end shields expose a copper-coloured stator.
 k.cyl(aux,.036,.072,m.copper,ax,ay,az,'z',low?20:40);
 for(const dz of [-.037,.037]){
  const holes=Array.from({length:8},(_,i)=>{const a=i*Math.PI/4;return[Math.cos(a)*.031,Math.sin(a)*.031,.007];});
  p.annulus(aux,.045,.012,.009,m.cast,[ax,ay,az+dz],'z',holes);
 }
 for(let i=0;i<12;i++){const a=i*Math.PI/6;k.rod(aux,[ax+Math.cos(a)*.043,ay+Math.sin(a)*.043,az-.034],[ax+Math.cos(a)*.043,ay+Math.sin(a)*.043,az+.034],.003,m.cast);}
 k.box(aux,.035,.035,.026,m.dark,ax+.035,ay+.024,az-.025,.006);
 if(c.body!=='formula'){
  const harness=p.assembly(core.parent,'engine-harness','엔진 보조 배선 · 커넥터');
  const route=serviceRoute(l,[ax+.045,ay+.034,az-.025],[fx,fy,fz],1,-.5);
  p.hose(harness,route,.004,m.hose,{clamps:false});
 }

 p.extrusion(aux,[[-.065,-.015],[.025,-.015],[.014,-.04],[-.04,-.07]],.022,m.cast,[ax-.03,ay-.025,az],.004);
 for(const x of [-.045,.01])p.fastener(aux,[ax-.03+x,ay-.043,az+.016],'z',.006);
 aux=p.assembly(accessories,'starter','스타터 · 솔레노이드 · 단자');
 const sx=-ew*.5-.04,sy=bottom+.025,sz=l.mechanical.gearbox.face-l.mechanical.gearbox.dir*.05;
 p.lathe(aux,[[0,-.06],[.035,-.06],[.042,-.048],[.042,.042],[.031,.065],[0,.065]],m.darkMetal,[sx,sy,sz],'z');
 for(const side of [-1,1])p.annulus(aux,.042,.03,.009,m.cast,[sx,sy,sz+side*.041]);
 k.cyl(aux,.021,.07,m.cast,sx-.034,sy+.028,sz+.01,'z');p.fastener(aux,[sx-.04,sy+.027,sz+.05],'z',.006,m.copper);
 aux=p.assembly(accessories,'oil-filter','오일 필터 · 플랜지 · 유로');
 const filter=[-ew*.5-.065,bottom+.13,ez-len*.21];
 p.lathe(aux,[[0,-.045],[.038,-.045],[.041,-.036],[.041,.035],[.035,.049],[0,.049]],m.dark,filter,'y');p.annulus(aux,.044,.03,.009,m.chrome,[filter[0],filter[1]-.043,filter[2]],'y');
 p.stamp(aux,'OIL',[filter[0],filter[1]+.051,filter[2]],.04,m.chrome,'y');
 p.hose(aux,[[filter[0],filter[1]-.034,filter[2]],[filter[0]+.035,bottom+.04,filter[2]],[0,bottom+.02,ez]],.009,m.cast,{clamps:false});
 aux=accessories;
 const dip=[ew*.5+.023,bottom+.05,ez-len*.31];p.hose(aux,[dip,[dip[0]+.027,top-.04,dip[2]],[dip[0]+.04,top-.035,dip[2]+.025]],.0035,m.chrome,{clamps:false});k.ring(aux,.012,.003,m.damper,dip[0]+.04,top-.021,dip[2]+.025,'z');
 const shields=p.assembly(core,'exhaust-shields','배기 열 차폐판 · 스탠드오프');
 for(const side of c.engine[0]==='I'?[1]:[-1,1]){
  const x=side*(c.engine[0]==='F'?.44:c.engine[0]==='I'?.263:.355),y=bottom+engine.height*.3;
  k.grid(shields,low?12:24,6,(u,v)=>[x+side*Math.sin(v*Math.PI)*.019,y+(v-.5)*.096,ez+(u-.5)*len*.86],m.exhaust,side<0);
  for(const t of [-.3,.3]){k.rod(shields,[x-side*.035,y,ez+len*t],[x+side*.019,y,ez+len*t],.006,m.darkMetal);p.fastener(shields,[x+side*.019,y,ez+len*t],side>0?'x':'-x',.005);}
  for(let i=0;i<5;i++)k.rod(shields,[x+side*.021,y-.027,ez-len*.33+i*len*.66/4],[x+side*.021,y+.027,ez-len*.33+i*len*.66/4],.0018,m.darkMetal);
 }
}
