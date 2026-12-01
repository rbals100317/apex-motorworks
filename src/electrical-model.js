import {precisionKit} from './precision-kit.js';

export function buildElectrical(ctx,electric){
 const {c,l,k,m,low}=ctx;if(c.powertrain==='ice')return;
 const p=precisionKit(k,m,low),a=l.mechanical.pack,pack=p.assembly(electric,'battery','분할 배터리 · 밀폐 케이스 · 셀 모듈'),cases=p.assembly(pack,'battery-cases','좌우 배터리 케이스 · 중앙 구동축 통로'),cells=p.assembly(pack,'battery-modules','셀 모듈 · 절연 프레임 · 버스바'),terminals=p.assembly(electric,'hv-disconnect','고전압 정션 박스 · 서비스 차단 플러그');
 const width=a.outer-a.inner,cx=(a.outer+a.inner)/2;
 pack.userData.package={...a};
 for(const side of [-1,1]){
  const x=side*cx;
  k.box(cases,width,a.thickness,a.length,m.battery,x,a.bottom+a.thickness/2,a.z,.012);k.box(cases,width+.008,.006,a.length+.012,m.seal,x,a.bottom+a.thickness,a.z,.004);
  for(let i=0;i<6;i++){
   const z=a.z-a.length*.405+i*a.length*.81/5;
   k.box(cells,width-.025,.019,a.length*.138,m.cast,x,a.bottom+a.thickness+.011,z,.006);
   for(let j=0;j<3;j++)k.box(cells,width-.046,.002,.003,m.darkMetal,x,a.top-.004,z+(j-1)*a.length*.032,.001);
   k.box(cells,.024,.006,.033,m.copper,side*(a.inner+.026),a.top-.003,z,.003);
  }
  for(const end of [-1,1])for(let i=0;i<4;i++)p.fastener(cases,[x+end*(width*.5-.012),a.bottom+a.thickness+.008,a.z-a.length*.42+i*a.length*.28],'y',.0045);
 }
 const junction=[a.outer-.065,a.bottom+a.thickness*.5,a.z-a.length*.5-.042];
 k.box(terminals,.13,.061,.072,m.battery,...junction,.012);k.box(terminals,.096,.008,.06,m.seal,junction[0],junction[1]+.034,junction[2],.004);
 k.box(terminals,.051,.019,.042,m.cable,junction[0],junction[1]+.046,junction[2],.005);k.box(terminals,.034,.008,.009,m.dark,junction[0],junction[1]+.059,junction[2],.002);
 p.stamp(terminals,'HV',[junction[0]-.028,junction[1]+.041,junction[2]],.031,m.chrome);
 for(const side of [-1,1])p.hose(terminals,[[side*cx,a.bottom+.028,a.z-a.length*.5],[side*cx,a.bottom+.028,junction[2]],[junction[0]+side*.045,junction[1],junction[2]]],.006,m.cable,{clamps:false});
 for(const [i,b]of l.mechanical.motors.entries()){
  const {x,y,z,radius:r,len}=b,motor=p.assembly(electric,'drive-motor-'+i,`구동 모터 ${i+1} · 인버터 · 연결부`),housing=p.assembly(motor,'motor-housing-'+i,`모터 ${i+1} · 핀 케이스 · 엔드 캡 · 출력 커플링`),inverter=p.assembly(motor,'inverter-'+i,`인버터 ${i+1} · 냉각 플레이트 · 커버`),harness=p.assembly(motor,'hv-harness-'+i,`고전압 배선 ${i+1} · 방수 커넥터 · 고정 클립`);
  p.lathe(housing,[[0,-len*.54],[r*.75,-len*.54],[r,-len*.4],[r,len*.4],[r*.75,len*.54],[0,len*.54]],m.cast,[x,y,z],'x');
  for(let j=0;j<7;j++)p.annulus(housing,r+.006,r-.004,.004,m.cast,[x-len*.38+j*len*.76/6,y,z],'x');
  p.annulus(housing,r*.78,r*.24,.012,m.darkMetal,[x+b.side*len*.55,y,z],'x');
  for(let j=0;j<6;j++){const angle=j*Math.PI/3;p.fastener(housing,[x+b.side*len*.56,y+Math.cos(angle)*r*.78,z+Math.sin(angle)*r*.78],b.side>0?'x':'-x',.005);}
  const coupling=[b.side*.115,l.R,z];p.sleeve(housing,[x-b.side*len*.54,y,z],coupling,.026,m.cast,.016);p.collar(housing,coupling,[1,0,0],.029,.012,m.rubber);
  // Mount the inverter alongside the motor instead of stacking it through the floor.
  const iz=z-b.axle*(r+.095),iy=l.floor+.105;
  k.box(inverter,.15,.057,.15,m.battery,x,iy,iz,.014);k.box(inverter,.157,.006,.157,m.seal,x,iy+.032,iz,.004);
  k.box(inverter,.14,.012,.14,m.cast,x,iy-.034,iz,.005);
  for(const s of [-1,1])for(const t of [-1,1])p.fastener(inverter,[x+s*.062,iy+.039,iz+t*.062],'y',.0045);
  p.stamp(inverter,'APEX',[x,iy+.036,iz],.075,m.chrome);
  for(const sign of [-1,1]){
   const start=[x+sign*.035,iy,iz-b.axle*.083],end=[junction[0]+sign*.03,junction[1],junction[2]-b.axle*.038],routeX=a.outer+.022,routeY=l.floor+.048;
   // Descend within the motor bay and run through a low side service channel.
   const points=[start,[start[0],iy, start[2]-b.axle*.025],[start[0],routeY,start[2]-b.axle*.055],[routeX,routeY,start[2]-b.axle*.09],[routeX,routeY,end[2]],[end[0],routeY,end[2]],end];
   harness.userData.routes??=[];harness.userData.routes.push({points,radius:.0065});p.hose(harness,points,.0065,m.cable,{clamps:false});
   for(const [point,direction]of [[start,[0,0,-b.axle]],[end,[0,0,b.axle]]]){p.collar(harness,point,direction,.012,.025,m.dark);p.collar(harness,point,direction,.013,.009,m.seal);}
   for(const index of [3,4]){const q=points[index];k.box(harness,.033,.006,.019,m.dark,q[0],q[1]-.008,q[2],.004);p.fastener(harness,[q[0]+.012,q[1]-.002,q[2]],'y',.003);}
  }
  for(const side of [-1,1])p.hose(inverter,[[x+side*.038,iy+.015,iz+b.axle*.073],[x+side*.038,y,iz+b.axle*.09],[x+side*.038,y,z-b.axle*r]],.006,m.cable,{clamps:false});
 }
}
