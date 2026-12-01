import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function addCrashLabDetail(group){
 const palettes={concrete:0xa5aaa7,wall:0x34434a,glass:0x7396a6,white:0xe4e4db,orange:0xca7236},bins=new Map(),unit=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4();
 const box=(x,y,z,w,h,d,key)=>{if(!bins.has(key))bins.set(key,[]);matrix.makeScale(w,h,d).setPosition(x,y,z);bins.get(key).push(unit.clone().applyMatrix4(matrix));};
 // Low draw-call inspection hall with recessed roller doors and a control room.
 for(const side of [-1,1]){
  const x=side*48;
  box(x,-.10,0,22,.2,122,'concrete');box(x,3.1,0,18,6.2,88,'wall');box(x,6.25,0,20,.25,91,'white');
  for(let z=-32;z<=32;z+=16){box(x-side*9.03,2.2,z,.1,4.3,10,'concrete');for(let row=0;row<7;row++)box(x-side*9.10,.5+row*.55,z,.04,.055,9.8,'wall');box(x-side*10,4.7,z,2,.12,11,'orange');}
  box(x,7.3,25,14,2.1,14,'concrete');box(x-side*7.03,7.4,25,.1,1.2,12,'glass');box(x,8.5,25,15,.22,15,'white');
  for(let z=-145;z<=145;z+=29){box(side*34,2.3,z,.18,4.6,.18,'wall');box(side*33.5,4.65,z,1.4,.12,.4,'white');}
 }
 for(let z=-100;z<=140;z+=20){for(const side of [-1,1]){box(side*29,.035,z,4,.02,.20,'white');box(side*31,.06,z,1.8,.1,.7,'orange');}box(0,.035,z,.15,.02,4,'white');}
 for(const [key,geos]of bins){const geometry=mergeGeometries(geos);geos.forEach(g=>g.dispose());geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:palettes[key],roughness:key==='glass'?.35:.85}));mesh.name='Batched crash facility';mesh.castShadow=true;mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;group.add(mesh);}unit.dispose();
}

// Static scenery is merged into spatial cells, never thousands of draw calls.
export function addTrackDetail(group,route,def,low){
 const bins=new Map(),unit=new THREE.BoxGeometry(1,1,1),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
 const palette={steel:0x798589,dark:0x26353d,white:0xdce1dc,red:0xad433c,blue:0x527e99,concrete:0xb6bab5,glass:0x526d79,seat:0x426b80,gravel:0xb9ae93};
 const materials=Object.fromEntries(Object.entries(palette).map(([k,color])=>[k,new THREE.MeshStandardMaterial({color,roughness:k==='steel'?.48:.85})]));
 const add=(p,offset,height,w,h,d,mat='steel',angle=0)=>{
  const x=p.x+p.nx*offset,z=p.z+p.nz*offset;
  // Keep stands, shelters and gravel clear of any neighbouring track section.
  if(Math.abs(offset)>def.width/2+5){const yaw=p.yaw+angle;for(const [dx,dz]of [[0,0],[-w/2,-d/2],[w/2,-d/2],[-w/2,d/2],[w/2,d/2]]){const px=x+Math.cos(yaw)*dx+Math.sin(yaw)*dz,pz=z-Math.sin(yaw)*dx+Math.cos(yaw)*dz;if(route.nearest(px,pz).distance<def.width/2+1.2)return;}}
  const key=Math.floor(x/280)+','+Math.floor(z/280)+':'+mat;
  if(!bins.has(key))bins.set(key,{material:materials[mat],geometries:[]});
  q.setFromAxisAngle(up,p.yaw+angle);matrix.compose(new THREE.Vector3(x,p.y+height,z),q,new THREE.Vector3(w,h,d));bins.get(key).geometries.push(unit.clone().applyMatrix4(matrix));
 };
 const half=def.width/2;
 // Posts, three-dimensional rail caps, fence supports and marshal shelters.
 for(let d=0;d<route.length;d+=low?32:16){const p=route.at(d);for(const side of [-1,1]){add(p,side*(half+3.5),.48,.12,.96,.16);if(!low)add(p,side*(half+3.65),1.65,.07,2.8,.07);}}
 for(let d=0;d<route.length;d+=Math.max(240,route.length/30)){
  const p=route.at(d);add(p,half+7,1.05,3,2.1,2,'concrete');add(p,half+7,2.2,3.6,.14,2.6,'red');add(p,half+5.46,1.45,.04,.8,1.4,'glass');
 }
 const sp=route.spawn;
 // Pit apron, open garage bays, pit wall and starting grid.
 add(sp,-half-8,-.035,9,.06,105,'concrete');add(sp,-half-3.8,.55,.45,1.1,82,'concrete');
 for(let i=0;i<10;i++){
  const dz=-72+i*6.3,p={...sp,x:sp.x+Math.sin(sp.yaw)*dz,z:sp.z+Math.cos(sp.yaw)*dz};
  add(p,-half-10.85,1.55,.12,2.9,4.5,'dark');add(p,-half-10.72,3.05,.15,.18,4.7,'blue');
 }
 for(let i=0;i<20;i++){const p=route.at(route.length-8-i*7),side=i%2?1:-1;add(p,side*half*.45,.025,2.4,.02,.14,'white');for(const edge of [-1,1])add(p,side*half*.45+edge*1.2,.025,.12,.02,1.8,'white');}
 // Grandstands use stepped seating with a continuous canopy and pillars.
 for(const distance of [45,route.length*.47]){const p=route.at(distance);for(let row=0;row<6;row++)add(p,half+12+row*1.1,.5+row*.65,1.1,1+row*1.3,48,row%2?'seat':'concrete');add(p,half+15,6,10,.25,51,'white');for(const dz of [-22,0,22]){const v={...p,x:p.x+Math.sin(p.yaw)*dz,z:p.z+Math.cos(p.yaw)*dz};add(v,half+19,3,.3,6,.3);}}
 // Braking boards precede isolated curvature peaks. Placement is illustrative,
 // not a claimed survey of the real circuit's braking distances.
 const corners=[];let last=-250;
 for(let d=100;d<route.length;d+=30){const a=route.at(d),b=route.at(d+24),turn=Math.abs(Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)));if(turn>.16&&d-last>260){corners.push(d);last=d;}}
 const digits={0:[0,1,2,3,4,5],1:[1,2],5:[0,5,6,2,3]};
 for(const d of corners.slice(0,low?24:70))for(const distance of [150,100,50]){const p=route.at(d-distance);add(p,half+2.5,1.15,1.55,1.1,.12,'white');add(p,half+2.5,.55,.1,1.1,.1);const text=String(distance);for(let i=0;i<text.length;i++)for(const seg of digits[Number(text[i])]){const horizontal=[0,3,6].includes(seg),x=seg===1||seg===2?.12:seg===4||seg===5?-.12:0,y=seg===0?.34:seg===3?-.34:seg===6?0:seg===1||seg===5?.17:-.17;const shifted={...p,x:p.x+Math.sin(p.yaw)*.075,z:p.z+Math.cos(p.yaw)*.075};add(shifted,half+2.5+(i-1)*.40+x,1.15+y,horizontal?.25:.055,horizontal?.055:.29,.02,'dark');}}
 // Surface drainage grates, fence mesh rails and subtle braking rubber.
 for(let d=20;d<route.length;d+=low?100:50){const p=route.at(d);for(const side of [-1,1]){add(p,side*(half+1.1),.014,.46,.028,.85,'dark');if(!low)for(let i=-2;i<=2;i++){const q={...p,x:p.x+Math.sin(p.yaw)*i*.14,z:p.z+Math.cos(p.yaw)*i*.14};add(q,side*(half+1.1),.032,.42,.012,.025,'steel');}}}
 if(!low)for(let d=8;d<route.length;d+=16){const p=route.at(d);for(const side of [-1,1])for(const h of [1.1,2.4])add(p,side*(half+3.65),h,.025,.025,16,'steel');}
 for(const d of corners.slice(0,low?24:70))for(let j=0;j<6;j++){const p=route.at(d-20+j*3.2);for(const side of [-1,1])add(p,side*.72,.006,.21,.008,2.6,'dark');}
 // Kerb-side gravel beds stay outside the existing racing surface.
 if(def.theme!=='forest')for(const d of corners.slice(0,8)){const p=route.at(d+25);add(p,half+14,-.055,18,.06,28,'gravel');}
 for(const {material,geometries}of bins.values()){const geo=mergeGeometries(geometries);geometries.forEach(g=>g.dispose());geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,material);mesh.name='Batched circuit furniture';mesh.castShadow=!low;mesh.receiveShadow=true;group.add(mesh);}unit.dispose();
 group.userData.trackDetail={cells:bins.size,brakingZones:corners.length,grandstands:2};
}
