import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function interpolateFrame(a,b,t){
 const delta=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw)),yaw=a.yaw+delta*t;
 return {yaw,nx:Math.cos(yaw),nz:-Math.sin(yaw),grade:a.grade+(b.grade-a.grade)*t};
}
export function asphaltMaterial(wet=false){
 const size=128,data=new Uint8Array(size*size*4);let seed=87;
 for(let i=0;i<size*size;i++){seed=(seed*1664525+1013904223)>>>0;const value=170+(seed>>>26);data.set([value,value,value,255],i*4);}
 const texture=new THREE.DataTexture(data,size,size);texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.colorSpace=THREE.SRGBColorSpace;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;texture.generateMipmaps=true;texture.needsUpdate=true;
 return new THREE.MeshStandardMaterial({color:wet?0x424e57:0x50565b,map:texture,roughness:wet?.3:.94});
}

// Furniture is merged by material AND spatial cell to preserve frustum culling.
export function sceneryBatch(group,palette,cell=200){
 const unit=new THREE.BoxGeometry(),matrix=new THREE.Matrix4(),q=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0),bins=new Map();
 const mats=Object.fromEntries(Object.entries(palette).map(([key,color])=>[key,new THREE.MeshStandardMaterial({color,roughness:.8})]));
 return {
  box(x,y,z,w,h,d,key,angle=0){const id=`${Math.floor(x/cell)},${Math.floor(z/cell)}:${key}`;if(!bins.has(id))bins.set(id,{mat:mats[key],geos:[]});q.setFromAxisAngle(up,angle);matrix.compose(new THREE.Vector3(x,y,z),q,new THREE.Vector3(w,h,d));bins.get(id).geos.push(unit.clone().applyMatrix4(matrix));},
  finish(name){for(const {mat,geos}of bins.values()){const geo=mergeGeometries(geos);geos.forEach(g=>g.dispose());geo.computeBoundingSphere();const mesh=new THREE.Mesh(geo,mat);mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=true;group.add(mesh);}unit.dispose();for(const mat of Object.values(mats))if(![...bins.values()].some(b=>b.mat===mat))mat.dispose();return bins.size;}
 };
}

export function addDragVenue(group,length,low){
 const b=sceneryBatch(group,{white:0xe3e6df,dark:0x253039,rubber:0x20252a,concrete:0xa8aaa5,orange:0xe57e39,blue:0x42748e},180),end=length+1000;
 // Staging apron, lane edges, measured timing gates and a long braking area.
 b.box(0,-.055,-32,25,.1,60,'concrete');
 for(const x of [-8,0,8])b.box(x,.02,end/2-25,.15,.018,end+50,'white');
 for(const x of [-4,4])for(const dx of [-.72,.72])b.box(x+dx,.012,45,.34,.012,90,'rubber');
 for(const z of [0,18.288,100.584,201.168,402.336,1000].filter(z=>z<=length)){
  b.box(0,.028,z,16,.016,z===length?.6:.15,'white');
  for(const side of [-1,1]){b.box(side*8.8,.45,z,.25,.9,.25,'dark');b.box(side*8.8,.85,z,.42,.12,.25,'orange');}
 }
 for(let z=-40;z<end;z+=12)for(const side of [-1,1]){
  b.box(side*11.5,.48,z,.6,.96,11.95,'concrete');b.box(side*11.5,.99,z,.64,.08,11.95,'white');
  if(z%48===8){b.box(side*13,5,z,.15,10,.15,'dark');b.box(side*12.5,10,z,2,.2,.8,'white');}
 }
 for(let z=length+30;z<end-20;z+=50)for(const side of [-1,1])b.box(side*6,.024,z,2.7,.014,.5,'orange');
 // Stepped spectator seating, roof supports, timing tower and a paddock canopy.
 for(const side of [-1,1])for(let row=0;row<6;row++)b.box(side*(21+row*1.1),.5+row*.55,50,1.1,1+row*1.1,70,row%2?'blue':'concrete');
 for(const side of [-1,1]){b.box(side*24,5.4,50,10,.24,74,'white');for(const z of [18,50,82])b.box(side*28,2.7,z,.25,5.4,.25,'dark');}
 b.box(-22,4,-22,9,8,12,'concrete');b.box(-17.45,6,-22,.1,2,9,'blue');b.box(-22,8.2,-22,11,.3,14,'dark');
 b.box(24,4,-28,15,.22,25,'white');for(const x of [17,31])for(const z of [-39,-17])b.box(x,2,z,.18,4,.18,'dark');
 for(const x of [-10,10]){b.box(x,3.8,length,.22,7.6,.22,'dark');b.box(x,7.6,length,4.4,1.4,.3,'dark');}
 // Paired Christmas trees with separate lit lenses; no texture/text dependence.
 const lamps=[];for(const x of [-.65,.65]){
  b.box(x,1.75,3,.2,3.5,.18,'dark');
  for(let i=0;i<6;i++){
   const material=new THREE.MeshStandardMaterial({color:0x17212a,emissive:0,roughness:.4});
   const lamp=new THREE.Mesh(new THREE.SphereGeometry(.13,low?8:16,low?6:10),material);lamp.scale.z=.45;lamp.position.set(x,3.3-i*.43,2.86);group.add(lamp);lamps.push({lamp,i});
  }
 }
 const cells=b.finish('Drag strip · batched venue');let lastPhase;
 return {end,cells,update(phase){if(phase===lastPhase)return;lastPhase=phase;for(const {lamp,i}of lamps){const on=i===0||phase===`amber${i}`||phase==='green'&&i===4||phase==='red'&&i===5;const color=i===0?0xcbdfff:i<4?0xffaa25:i===4?0x55f890:0xff3636;lamp.material.color.setHex(on?color:0x17212a);lamp.material.emissive.setHex(on?color:0);lamp.material.emissiveIntensity=on?.8:0;}}};
}
