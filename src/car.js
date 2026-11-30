import * as THREE from 'three';
import {calculate} from './physics.js';
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export function makeCar(c,low=false){
 const root=new THREE.Group(),p=calculate(c),parts=[],wheels=[],doors=[],hoods=[],brakeLights=[];
 const paint=new THREE.MeshPhysicalMaterial({color:c.finish==='carbon'?'#252b2c':c.color,metalness:c.finish==='metallic'?.65:c.finish==='carbon'?.45:.2,roughness:c.finish==='matte'?.82:.24,clearcoat:c.finish==='matte'?0:1,clearcoatRoughness:.16,side:THREE.DoubleSide});
 const black=new THREE.MeshStandardMaterial({color:'#141a1e',roughness:.65,metalness:.3,side:THREE.DoubleSide});
 const rubber=new THREE.MeshStandardMaterial({color:'#141617',roughness:.96});
 const metal=new THREE.MeshStandardMaterial({color:'#818d96',roughness:.34,metalness:.88});
 const darkMetal=new THREE.MeshStandardMaterial({color:c.wheelColor,roughness:.25,metalness:.85});
 const glass=new THREE.MeshPhysicalMaterial({color:new THREE.Color('#648b9e').multiplyScalar(1-c.windowTint/160),metalness:.52,roughness:.13,clearcoat:1,transparent:true,opacity:.72+c.windowTint*.002,side:THREE.DoubleSide});
 const caliper=new THREE.MeshStandardMaterial({color:c.caliperColor,roughness:.35,metalness:.65});
 const amber=new THREE.MeshStandardMaterial({color:'#ff783d',emissive:'#ff501a',emissiveIntensity:.6});
 const lamp=new THREE.MeshStandardMaterial({color:'#dbf8ff',emissive:'#c0eaff',emissiveIntensity:3});
 const rearLamp=new THREE.MeshStandardMaterial({color:'#ed2420',emissive:'#ff1500',emissiveIntensity:1.3});
 const seatMat=new THREE.MeshStandardMaterial({color:'#30373b',roughness:.92});
 const stripeMat=new THREE.MeshStandardMaterial({color:c.stripeColor,roughness:.33,metalness:.35,side:THREE.DoubleSide});
 const frameMat=new THREE.MeshStandardMaterial({color:({steel:'#67717a',aluminum:'#bbc4cb',carbon:'#242a30',titanium:'#8d8b9f'}[c.material]),metalness:.85,roughness:.4});
 const L=c.length/2,W=c.width/2,R=p.radius,dY=c.rideHeight/100-.12,Y=.79+dY;
 function part(category){const g=new THREE.Group();g.userData.category=category;parts.push(g);root.add(g);return g;}
 function mesh(g,geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
 function box(g,w,h,d,mat,x=0,y=0,z=0){return mesh(g,new THREE.BoxGeometry(w,h,d),mat,x,y,z);}
 function tube(g,a,b,r,mat){const av=V(...a),bv=V(...b),dir=bv.clone().sub(av);const m=mesh(g,new THREE.CylinderGeometry(r,r,dir.length(),low?5:8),mat);m.position.copy(av.add(bv).multiplyScalar(.5));m.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return m;}
 function surface(g,verts,mat){const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts.flat(),3));geo.setIndex([0,1,2,0,2,3]);geo.computeVertexNormals();return mesh(g,geo,mat);}
 function line(g,points,color='#111b20'){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points.map(v=>V(...v))),new THREE.LineBasicMaterial({color}));g.add(o);return o;}
 function cyl(g,r,h,mat,x,y,z,axis='x',segments=low?12:32){const m=mesh(g,new THREE.CylinderGeometry(r,r,h,segments),mat,x,y,z);if(axis==='x')m.rotation.z=Math.PI/2;else if(axis==='z')m.rotation.x=Math.PI/2;return m;}
 const chassis=part('chassis');
 box(chassis,W*1.42,.09,c.wheelbase+0.3,frameMat,0,.24+dY,0);
 for(const side of [-1,1]){tube(chassis,[side*W*.7,.32+dY,-L*.85],[side*W*.7,.32+dY,L*.85],.047,frameMat);}
 for(let z=-c.wheelbase/2;z<=c.wheelbase/2+.01;z+=c.wheelbase/3){tube(chassis,[-W*.7,.32+dY,z],[W*.7,.32+dY,z],.04,frameMat);}
 if(c.chassis==='spaceframe'){for(const side of [-1,1]){tube(chassis,[side*.7,.3+dY,-1],[side*.6,Y+.45,0],.035,frameMat);tube(chassis,[side*.6,Y+.45,0],[side*.7,.3+dY,1],.035,frameMat);tube(chassis,[side*.7,.3+dY,-1],[side*.7,.7+dY,1],.03,frameMat);}}
 if(c.chassis==='ladder')for(const side of [-1,1])box(chassis,.14,.17,L*1.7,frameMat,side*.48,.19+dY,0);
 const body=part('body');
 const sideCount=low?24:90;
 function profile(z){const t=z/L;const nose=Math.max(0,(t-.56)/.44);const tail=Math.max(0,(-t-.72)/.28);const w=W*(1-.15*nose-.05*tail-.035*Math.exp(-t*t*10));const h=Y-.18*Math.pow(nose,1.2)-tail*.03;return {w,h};}
 for(const side of [-1,1]){
 const vertices=[],indices=[];
 for(let i=0;i<=sideCount;i++){const z=-L+i/sideCount*L*2,{w,h}=profile(z);let bottom=.27+dY;for(const wz of [-c.wheelbase/2,c.wheelbase/2]){const dz=z-wz,arch=R+.045;if(Math.abs(dz)<arch)bottom=Math.max(bottom,R+Math.sqrt(arch*arch-dz*dz));}const top=Math.max(h,bottom+.025);vertices.push(side*w,bottom,z,side*w,top,z,side*w*.87,top+.055,z);if(i<sideCount)for(let j=0;j<2;j++){const a=i*3+j;indices.push(a,a+3,a+1,a+1,a+3,a+4);}}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geo.setIndex(indices);geo.computeVertexNormals();mesh(body,geo,paint);
 // Slim sills and sculpted side intakes.
 box(body,.11,.105,c.wheelbase-.78,black,side*(W+.015),.25+dY,0);
 const intake=box(body,.035,.19,.36,black,side*(W+.002),.56+dY,-.72);intake.rotation.x=-.2;
 for(let i=0;i<3;i++)box(body,.044,.012,.28,metal,side*(W+.02),.5+dY+i*.05,-.72);
 }
 // Deck and bonnet are separate removable panels.
 function deck(z0,z1,category){const g=part(category);const arr=[],idx=[];for(let i=0;i<=24;i++){const z=z0+(z1-z0)*i/24,{w,h}=profile(z);arr.push(-w*.87,h+.055,z,0,h+.082,z,w*.87,h+.055,z);if(i<24)for(let j=0;j<2;j++){const a=i*3+j;idx.push(a,a+3,a+1,a+1,a+3,a+4);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(arr,3));geo.setIndex(idx);geo.computeVertexNormals();mesh(g,geo,paint);hoods.push(g);return g;}
 const bonnet=deck(.68+c.cabinOffset,L,'body'),rearDeck=deck(-L,-.88+c.cabinOffset,'body');
 // Front bumper, lower grille, and rear valance.
 box(body,W*1.66,.14,.13,paint,0,.49+dY,L-.035);
 box(body,W*1.25,.16,.06,black,0,.35+dY,L+.01);
 for(let x=-W*.57;x<W*.6;x+=.065)box(body,.012,.12,.018,metal,x,.35+dY,L+.045);
 for(const side of [-1,1]){box(body,.25,.12,.04,black,side*W*.74,.36+dY,L-.006);if(c.bumper==='track')box(body,.09,.24,.12,black,side*W*.9,.38+dY,L);}
 box(body,W*1.86,.18,.14,paint,0,.63+dY,-L+.02);
 box(body,W*1.76,.2,.09,black,0,.38+dY,-L-.01);
 // Lamps follow the front profile.
 for(const side of [-1,1]){
 if(c.headlights==='round')for(let k=0;k<2;k++){cyl(body,.084,.05,black,side*(W*.55+k*.19),.66+dY,L-.025,'z');cyl(body,.063,.055,lamp,side*(W*.55+k*.19),.66+dY,L+.005,'z');}
 else if(c.headlights==='hidden'){const lid=box(body,.34,.09,.27,paint,side*W*.66,.76+dY,L-.27);lid.rotation.x=-.24;box(body,.28,.052,.03,lamp,side*W*.66,.74+dY,L-.11);}
 else {const housing=box(body,.4,.085,.08,black,side*W*.66,.64+dY,L-.025);housing.rotation.y=side*.12;const l=box(body,c.headlights==='laser'?.42:.32,.026,.085,lamp,side*W*.66,.661+dY,L+.009);l.rotation.y=side*.12;if(c.headlights==='laser')box(body,.025,.1,.07,lamp,side*W*.84,.62+dY,L);}
 const tail=box(body,W*.66,.032,.035,rearLamp,side*W*.53,.7+dY,-L-.06);brakeLights.push(tail);
 box(body,.08,.025,.027,amber,side*(W*.9),.63+dY,L-.18);
 }
 // Hood vents or scoop.
 if(c.hood==='vented')for(const side of [-1,1]){const z=L*.67,{h}=profile(z);box(bonnet,.25,.015,.43,black,side*.39,h+.078,z);for(let i=0;i<5;i++)box(bonnet,.24,.018,.018,paint,side*.39,h+.092,z-.17+i*.08);}
 if(c.hood==='scoop'){box(bonnet,.52,.12,.46,paint,0,Y+.07,L*.54);box(bonnet,.43,.07,.02,black,0,Y+.08,L*.54+.235);}
 const cabin=part('body'),offset=c.cabinOffset;
 const roofY=Y+c.roofHeight,roofFront=.13+offset,roofRear=(c.body==='hatch'?-1.2:c.body==='gt'?-.68:-.55)+offset;
 const frontBase=.76+offset,rearBase=(c.body==='hatch'?-1.63:-1.03)+offset,roofW=W*.67,baseW=W*.81;
 surface(cabin,[[-baseW,Y+.07,frontBase],[baseW,Y+.07,frontBase],[roofW,roofY,roofFront],[-roofW,roofY,roofFront]],glass);
 if(c.body!=='roadster'){
 surface(cabin,[[-roofW,roofY,roofFront],[roofW,roofY,roofFront],[roofW*.95,roofY-.015,roofRear],[-roofW*.95,roofY-.015,roofRear]],paint);
 surface(cabin,[[-roofW*.95,roofY-.015,roofRear],[roofW*.95,roofY-.015,roofRear],[baseW,Y+.065,rearBase],[-baseW,Y+.065,rearBase]],glass);
 }
 for(const side of [-1,1]){
 const door=part('body');doors.push({group:door,side});
 const zFront=.57+offset,zBack=-.61+offset;
 surface(door,[[side*(W*.978),.36+dY,zFront],[side*(W*.98),.36+dY,zBack],[side*(W*.962),Y+.015,zBack],[side*(W*.965),Y+.015,zFront]],paint);
 line(door,[[side*(W+.003),Y+.015,zFront],[side*(W+.003),.36+dY,zFront],[side*(W+.003),.36+dY,zBack],[side*(W+.003),Y+.015,zBack]],'#25292b');
 if(c.body!=='roadster')surface(door,[[side*baseW,Y+.08,frontBase-.08],[side*baseW,Y+.08,rearBase+.08],[side*roofW*.95,roofY-.04,roofRear+.06],[side*roofW,roofY-.035,roofFront-.055]],glass);
 tube(cabin,[side*baseW,Y+.07,frontBase],[side*roofW,roofY,roofFront],.027,paint);
 if(c.body!=='roadster'){tube(cabin,[side*roofW*.95,roofY,roofRear],[side*baseW,Y+.06,rearBase],.039,paint);tube(cabin,[side*roofW,roofY,roofFront],[side*roofW*.95,roofY,roofRear],.025,paint);}
 box(door,.025,.028,.15,metal,side*(W+.018),.71+dY,-.4+offset);
 tube(door,[side*.79,Y+.06,.55+offset],[side*(W+.16),Y+.14,.49+offset],.024,black);
 const mirror=box(door,.18,.09,.18,paint,side*(W+.16),Y+.15,.48+offset);mirror.rotation.y=side*.2;
 box(door,.15,.06,.01,glass,side*(W+.16),Y+.15,.383+offset);
 }
 // Visible cockpit, seats, dashboard and steering wheel.
 const interior=part('interior');box(interior,baseW*1.95,.11,1.5,black,0,.49+dY,-.08+offset);
 box(interior,1.38,.16,.27,black,0,.78+dY,.61+offset);
 for(const side of [-1,1]){box(interior,.4,.1,.45,seatMat,side*.38,.61+dY,-.14+offset);const seat=box(interior,.39,.52,.12,seatMat,side*.38,.88+dY,-.38+offset);seat.rotation.x=.13;box(interior,.22,.14,.1,seatMat,side*.38,1.17+dY,-.44+offset);}
 const steering=mesh(interior,new THREE.TorusGeometry(.14,.018,8,24),darkMetal,-.38,.88+dY,.43+offset);steering.rotation.x=.35;
 // Mechanicals.
 const engine=part('engine'),ez=c.enginePosition==='front'?L*.56:c.enginePosition==='rear'?-L*.66:-L*.46;
 if(c.powertrain!=='ev'){
 box(engine,.58,.31,.55+c.displacement*.025,metal,0,.57+dY,ez);
 const banks=c.engine==='I4'?1:2,cy={I4:4,F6:6,V6:6,V8:8,V10:10,V12:12,V16:16}[c.engine];
 for(let bank=0;bank<banks;bank++){const side=banks===1?0:bank===0?-1:1;const cover=box(engine,.21,.1,.55+c.displacement*.03,caliper,side*.22,.78+dY,ez);cover.rotation.z=side*.22;for(let i=0;i<cy/banks;i++){const z=ez-.22+i/(cy/banks-1)*.44;tube(engine,[side*.1,.84+dY,z],[side*.34,.66+dY,z],.025,metal);}}
 box(engine,.19,.08,.48,black,0,.88+dY,ez);
 if(c.aspiration!=='na')for(const side of c.aspiration==='twin'?[-1,1]:[1]){cyl(engine,.12,.12,metal,side*.4,.56+dY,ez);tube(engine,[side*.4,.57+dY,ez],[side*.32,.83+dY,ez+.3],.045,metal);}
 for(const side of [-1,1]){tube(engine,[side*.28,.4+dY,ez],[side*.6,.28+dY,-L],.04,metal);cyl(engine,.065,.18,metal,side*W*.67,.37+dY,-L-.07,'z');cyl(engine,.05,.19,black,side*W*.67,.37+dY,-L-.08,'z');}
 }
 const cooling=part('cooling');box(cooling,.75,.22+c.radiator*.025,.11,metal,0,.45+dY,L-.22);
 for(let i=0;i<16;i++)box(cooling,.008,.22,.12,black,-.35+i*.045,.45+dY,L-.22);
 if(c.intercooler&&c.powertrain!=='ev'&&c.aspiration!=='na')box(cooling,.65,.1,.12,metal,0,.29+dY,L-.25);
 if(c.fan){cyl(cooling,.13,.025,black,0,.46+dY,L-.3,'z');for(let i=0;i<4;i++){const blade=box(cooling,.2,.025,.015,metal,0,.46+dY,L-.315);blade.rotation.z=i*Math.PI/4;}}
 const electric=part('electric');
 if(c.powertrain!=='ice'){
 box(electric,1.05,.07+c.battery*.0013,1.5,new THREE.MeshStandardMaterial({color:'#3e7882',metalness:.65,roughness:.4}),0,.3+dY,-.1);
 for(let i=0;i<8;i++)box(electric,.012,.015,1.4,metal,-.45+i*.13,.385+dY+c.battery*.0005,-.1);
 for(let i=0;i<c.motorCount;i++){const mz=i<2?c.wheelbase/2:-c.wheelbase/2;const mx=c.motorCount===1?0:(i%2===0?-.42:.42);cyl(electric,.12,.25,metal,mx,.41+dY,mz);tube(electric,[mx,.43+dY,mz],[mx,.4+dY,0],.017,amber);}
 }
 const transmission=part('transmission');box(transmission,.23,.23,.48,metal,0,.37+dY,ez>.2?ez-.5:ez+.5);
 for(const wz of [-c.wheelbase/2,c.wheelbase/2]){if((c.drive==='RWD'&&wz>0)||(c.drive==='FWD'&&wz<0))continue;tube(transmission,[-W*.85,R,wz],[W*.85,R,wz],.025,metal);cyl(transmission,.1,.18,metal,0,R,wz);}
 if(c.drive==='AWD')tube(transmission,[0,.28,-c.wheelbase/2],[0,.28,c.wheelbase/2],.028,metal);
 const susp=part('suspension');
 for(const wz of [-c.wheelbase/2,c.wheelbase/2])for(const side of [-1,1]){
 const wx=side*(W-.08),wheelPart=part('wheels');wheelPart.position.set(wx,R,wz);const steerPivot=new THREE.Group();wheelPart.add(steerPivot);steerPivot.rotation.z=-side*c.camber*Math.PI/180;
 const spin=new THREE.Group();steerPivot.add(spin);
 const tireWidth=c.tireWidth/1000,rim=c.rimSize*.0254/2;
 // Lathed tire with rounded sidewalls; lathe axis is the axle.
 const tirePoints=[V(rim*.95,-tireWidth*.48,0),V(R*.86,-tireWidth*.52,0),V(R*.97,-tireWidth*.43,0),V(R,-tireWidth*.3,0),V(R,tireWidth*.3,0),V(R*.97,tireWidth*.43,0),V(R*.86,tireWidth*.52,0),V(rim*.95,tireWidth*.48,0)];
 const tire=mesh(spin,new THREE.LatheGeometry(tirePoints.map(v=>new THREE.Vector2(v.x,v.y)),low?12:48),rubber);tire.rotation.z=Math.PI/2;
 for(const face of [-1,1]){
 const tor=mesh(spin,new THREE.TorusGeometry(rim*.96,.018,low?4:8,low?12:40),darkMetal,face*tireWidth*.46,0,0);tor.rotation.y=Math.PI/2;
 cyl(spin,rim*.86,.035,black,face*tireWidth*.35,0,0);
 cyl(spin,c.disc/2000,.015,metal,face*tireWidth*.4,0,0);
 const count={five:5,split:10,mesh:18,disc:0}[c.wheelStyle];
 for(let j=0;j<count;j++){const a=j/count*Math.PI*2;const spoke=box(spin,.035,rim*.83,c.wheelStyle==='mesh'?.018:.032,darkMetal,face*tireWidth*.49,Math.cos(a)*rim*.48,Math.sin(a)*rim*.48);spoke.rotation.x=a;}
 if(c.wheelStyle==='disc')cyl(spin,rim*.9,.025,darkMetal,face*tireWidth*.49,0,0);
 cyl(spin,.052,.04,metal,face*tireWidth*.51,0,0);
 for(let j=0;j<(low?0:5);j++){const a=j/5*Math.PI*2;cyl(spin,.009,.046,black,face*tireWidth*.53,Math.cos(a)*.035,Math.sin(a)*.035,'x',6);}
 box(steerPivot,.07,.12,.085,caliper,face*tireWidth*.36,.015,c.disc/2000*.8);
 }
 if(!low&&c.tire!=='slick')for(let i=0;i<32;i++){const a=i/32*Math.PI*2;const tread=box(spin,tireWidth*.87,.006,c.tire==='offroad'?.044:.012,black,0,Math.cos(a)*(R+.001),Math.sin(a)*(R+.001));tread.rotation.x=a;}
 tube(susp,[side*W*.48,.3+dY,wz-.15],[wx,R,wz],.025,metal);tube(susp,[side*W*.48,.3+dY,wz+.15],[wx,R,wz],.025,metal);
 tube(susp,[wx*.86,R-.03,wz],[wx*.8,Y+.06,wz],.035,caliper);
 const curve=[];for(let j=0;j<=60;j++){const t=j/60;curve.push(V(wx*.82+Math.cos(t*Math.PI*12)*.055,R+.06+t*.27,wz+Math.sin(t*Math.PI*12)*.055));}mesh(susp,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(curve),low?12:60,.009,low?3:5,false),metal);
 wheels.push({group:wheelPart,pivot:steerPivot,spin,front:wz>0,side});
 }
 const aero=part('aero');
 if(c.flatFloor)box(aero,W*1.65,.028,L*1.65,black,0,.2+dY,0);
 if(c.splitter>0)box(aero,W*1.85,.035,.28+c.splitter/100,black,0,.235+dY,L-.07+c.splitter/200);
 for(const side of [-1,1])for(let i=0;i<c.canards;i++){const m=box(aero,.22,.025,.36,black,side*(W*.91),.4+dY+i*.11,L*.8);m.rotation.z=-side*.22;m.rotation.x=.12;}
 if(c.diffuser>0){const m=box(aero,W*1.5,.035,.48,black,0,.24+dY,-L+.12);m.rotation.x=-.2;for(let i=0;i<c.diffuser*2+1;i++){const fin=box(aero,.025,.16,.47,black,-W*.65+i/(c.diffuser*2)*W*1.3,.24+dY,-L+.1);fin.rotation.x=-.15;}}
 let wing=null;
 if(c.wing!=='none'){
 const wh=Y+.08+c.wingHeight/100,ww=c.wingWidth/100;
 for(const side of [-1,1]){const strut=box(aero,.045,c.wingHeight/100,.15,metal,side*.48,Y+.08+c.wingHeight/200,-L+.31);strut.rotation.x=.22;}
 wing=new THREE.Group();wing.position.set(0,wh,-L+.2);wing.rotation.x=-c.wingAngle*Math.PI/180;aero.add(wing);
 box(wing,ww,.045,c.wing==='street'?.22:.35,black);
 if(c.wing==='formula')box(wing,ww*.97,.028,.19,black,0,.11,-.13);
 for(const side of [-1,1])box(wing,.025,.18,.41,paint,side*ww/2,.01,0);
 }
 if(c.spoiler!=='none'){const m=box(aero,W*1.65,c.spoiler==='duck'?.15:.045,.1,paint,0,Y+.08,-L+.055);m.rotation.x=-.4;}
 if(c.bumper==='rally')for(let i=-1;i<=1;i++){cyl(aero,.12,.06,black,i*.3,.5+dY,L+.12,'z');cyl(aero,.09,.065,lamp,i*.3,.5+dY,L+.16,'z');}
 if(c.stripe==='center'||c.stripe==='dual'){
 const xs=c.stripe==='dual'?[-.18,.18]:[0],sw=c.stripe==='dual'?.14:.28;
 for(const x of xs){for(let i=0;i<18;i++){const z0=.78+offset+(L-.78-offset)*i/18,z1=.78+offset+(L-.78-offset)*(i+1)/18;surface(bonnet,[[x-sw/2,profile(z0).h+.086,z0],[x+sw/2,profile(z0).h+.086,z0],[x+sw/2,profile(z1).h+.086,z1],[x-sw/2,profile(z1).h+.086,z1]],stripeMat);}if(c.body!=='roadster')surface(cabin,[[x-sw/2,roofY+.007,roofFront],[x+sw/2,roofY+.007,roofFront],[x+sw/2,roofY-.008,roofRear],[x-sw/2,roofY-.008,roofRear]],stripeMat);}
 }else if(c.stripe==='side')for(const side of [-1,1])box(body,.012,.055,c.wheelbase-.8,stripeMat,side*(W+.025),.3+dY,0);
 parts.forEach(g=>g.userData.base=g.position.clone());
 root.userData={parts,wheels,doors,hoods,wing,brakeLights,config:c};
 return root;
}
export function setCarView(car,{exploded=0,wireframe=false,open=false,selected=null}={}){
 const d=car.userData;
 for(const g of d.parts){const b=g.userData.base;g.position.copy(b);const cat=g.userData.category;if(cat==='body')g.position.y+=exploded*1.7;else if(cat==='engine'||cat==='cooling')g.position.y+=exploded*.7;else if(cat==='wheels')g.position.x+=Math.sign(b.x)*exploded*.8;else if(cat==='aero')g.position.y-=exploded*.4;else if(cat==='electric')g.position.y+=exploded*.25;
 g.traverse(o=>{if(o.isMesh){o.material.wireframe=wireframe;}});}
 for(const {group,side} of d.doors){group.rotation.set(0,0,0);if(open){group.position.x+=side*.25;if(d.config.doors==='scissor'){group.rotation.x=-.75;group.position.y+=.6;}else if(d.config.doors==='gullwing'){group.rotation.z=-side*.8;group.position.y+=.4;}else group.rotation.y=side*.6;}}
 for(const g of d.hoods)if(open)g.position.y+=.65;
}
export function disposeCar(car){const geometries=new Set(),materials=new Set();car.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());}
