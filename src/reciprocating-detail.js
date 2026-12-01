import * as THREE from 'three';

// Inspection leaves exist in both quality levels. Driving keeps the compact
// assembly geometry; the detailed moving parts are created only at high detail.
export function pistonDetail(parent,k,p,m,low,{b,i,bore,py,z,crank}){
 const suffix=`${b}-${i}`,unit=p.assembly(parent,'piston-unit-'+suffix,`뱅크 ${b+1} · ${i+1}번 피스톤 조립체`);
 const crown=p.assembly(unit,'piston-crown-'+suffix,'피스톤 크라운 · 밸브 릴리프 · 중공 스커트');
 const rings=p.assembly(unit,'piston-rings-'+suffix,'압축 링 2단 · 오일 링 · 익스팬더');
 const pin=p.assembly(unit,'piston-pin-'+suffix,'중공 피스톤 핀 · 부싱 · 서클립');
 const rod=p.assembly(unit,'connecting-rod-'+suffix,'단조 I형 커넥팅 로드 · 소단부');
 const cap=p.assembly(rod,'rod-cap-'+suffix,'분할 대단부 캡 · 볼트 · 접합면');
 const bearings=p.assembly(rod,'rod-bearing-'+suffix,'분할 베어링 셸 · 오일 홈');
 if(low)return false;
 unit.userData.cylinder={bank:b,index:i,bore,pin:[0,py-.031,z],journal:crank.toArray()};
 // Hollow skirt, stepped ring lands and a recessed crown with four valve pockets.
 p.lathe(crown,[[bore*.68,.008],[bore*.9,.008],[bore*.92,.003],[bore*.92,-.001],[bore*.84,-.003],[bore*.84,-.006],[bore*.92,-.008],[bore*.92,-.014],[bore*.84,-.016],[bore*.84,-.020],[bore*.92,-.022],[bore*.84,-.024],[bore*.84,-.030],[bore*.91,-.032],[bore*.91,-.043],[bore*.7,-.05],[bore*.67,-.048],[bore*.67,.008]],m.chrome,[0,py,z]);
 const circle=Array.from({length:40},(_,j)=>[Math.cos(j*Math.PI/20)*bore*.90,Math.sin(j*Math.PI/20)*bore*.90]);
 const pockets=[-1,1].flatMap(x=>[-1,1].map(y=>[x*bore*.34,y*bore*.30,bore*.18]));
 p.plate(crown,circle,pockets,.004,m.chrome,[0,py+.010,z],'y',0);
 k.cyl(crown,bore*.88,.002,m.cast,0,py+.007,z,'y',32);
 // Open ends distinguish compression rings from a solid decorative torus.
 for(const [y,height,phase] of [[-.004,.0025,.25],[-.018,.0025,2.4],[-.025,.0015,4.3],[-.029,.0015,4.3]]){
  const ring=new THREE.Mesh(new THREE.LatheGeometry([[bore*.80,-height/2],[bore*.93,-height/2],[bore*.93,height/2],[bore*.80,height/2],[bore*.80,-height/2]].map(v=>new THREE.Vector2(...v)),36,phase,Math.PI*2-.075),m.darkMetal);ring.position.set(0,py+y,z);rings.add(ring);
 }
 const wave=[];for(let j=0;j<=96;j++){const a=j/96*Math.PI*2;wave.push([Math.cos(a)*bore*.86,py-.027+Math.cos(a*24)*.0015,z+Math.sin(a)*bore*.86]);}k.pipe(rings,wave,.0007,m.damper,96);
 const pinY=py-.031,pinR=bore*.17;
 p.sleeve(pin,[0,pinY,z-bore*.84],[0,pinY,z+bore*.84],pinR,m.chrome,pinR*.62);
 for(const side of [-1,1]){p.annulus(pin,pinR*1.25,pinR,.003,m.copper,[0,pinY,z+side*bore*.54]);const clip=[];for(let j=0;j<=24;j++){const a=.3+j/24*(Math.PI*2-.6);clip.push([Math.cos(a)*pinR*1.18,pinY+Math.sin(a)*pinR*1.18,z+side*bore*.85]);}k.pipe(pin,clip,.0008,m.darkMetal,24);}
 const start=new THREE.Vector3(0,pinY,z),length=start.distanceTo(crank);
 rod.position.copy(start);rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,-1,0),crank.clone().sub(start).normalize());
 // The web and two flanges form an I section rather than three round rods.
 const end=Math.max(.024,length-.019),small=Math.max(.009,pinR*1.6),outline=[[-small,-.004],[-.008,-.019],[-.006,-end+.012],[-.018,-end],[-.012,-end-.005],[.012,-end-.005],[.018,-end],[.006,-end+.012],[.008,-.019],[small,-.004]];
 p.extrusion(rod,outline,.004,m.cast,[0,0,0],.001);
 for(const s of [-1,1])p.extrusion(rod,[[-.008,-.015],[-.006,-end+.011],[-.016,-end],[.016,-end],[.006,-end+.011],[.008,-.015]],.003,m.chrome,[0,0,s*.006],.0007);
 p.annulus(rod,small,pinR*1.06,.014,m.cast);p.annulus(rod,pinR*1.055,pinR*1.005,.0145,m.copper);
 function half(target,outer,inner,a0,a1,depth,material,at=[0,-length,0]){const shape=[];for(let j=0;j<=24;j++){const a=a0+(a1-a0)*j/24;shape.push([Math.cos(a)*outer,Math.sin(a)*outer]);}for(let j=24;j>=0;j--){const a=a0+(a1-a0)*j/24;shape.push([Math.cos(a)*inner,Math.sin(a)*inner]);}p.extrusion(target,shape,depth,material,at,0);}
 half(rod,.024,.019,.015,Math.PI-.015,.018,m.cast);
 half(cap,.024,.019,Math.PI+.015,Math.PI*2-.015,.018,m.cast);
 for(const side of [-1,1]){k.box(cap,.010,.013,.019,m.cast,side*.025,-length-.003,0,.002);p.fastener(cap,[side*.025,-length-.012,0],'-y',.0035);}
 for(const a of [0,Math.PI]){half(bearings,.0189,.0164,a+.035,a+Math.PI-.035,.017,m.copper);half(bearings,.01665,.0164,a+.06,a+Math.PI-.06,.0015,m.darkMetal);}
 bearings.userData.journalRadius=.0164;
 return true;
}
