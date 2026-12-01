import * as THREE from 'three';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const CRASH_PRESETS={mixed:'복합 충돌 코스',wall:'정면 벽 충돌',offset:'오프셋 장벽',slalom:'파괴형 슬라럼'};

// Swept point against an obstacle expanded by the oriented car footprint.
// This also catches a fast car crossing the complete obstacle in one frame.
export function sweepObstacle(from,to,obstacle,c,yaw){
 const hw=c.width*.5,hl=c.length*.5,ex=Math.abs(Math.cos(yaw))*hw+Math.abs(Math.sin(yaw))*hl,ez=Math.abs(Math.sin(yaw))*hw+Math.abs(Math.cos(yaw))*hl;
 let near=0,far=1,normal=null;
 for(const [axis,extent]of [['x',ex],['z',ez]]){
  const delta=to[axis]-from[axis],min=obstacle[axis]-obstacle[axis==='x'?'w':'d']/2-extent,max=obstacle[axis]+obstacle[axis==='x'?'w':'d']/2+extent;
  if(Math.abs(delta)<1e-9){if(from[axis]<min||from[axis]>max)return null;continue;}
  let a=(min-from[axis])/delta,b=(max-from[axis])/delta;const sign=delta>0?-1:1;if(a>b)[a,b]=[b,a];
  if(a>=near){near=a;normal={x:axis==='x'?sign:0,z:axis==='z'?sign:0};}far=Math.min(far,b);if(near>far)return null;
 }
 return normal&&near>=0&&near<=1?{t:near,normal}:null;
}
export function registerImpact(s,c,normal,hardness=1){
 const inward=-(s.vx*normal.x+s.vz*normal.z);if(inward<=.5)return 0;
 s.impactVelocity={x:s.vx,z:s.vz};s.impactNormal={x:normal.x,z:normal.z};
 const loss=hardness>.8?1.08:.42+hardness*.50;
 s.vx+=normal.x*inward*loss;s.vz+=normal.z*inward*loss;
 const f=normal.x*Math.sin(s.yaw)+normal.z*Math.cos(s.yaw),r=normal.x*Math.cos(s.yaw)-normal.z*Math.sin(s.yaw);
 const zone=Math.abs(f)>Math.abs(r)?f<0?'front':'rear':r<0?'right':'left';
 const severity=clamp(inward*inward/1000*hardness,0,.8);
 s.damageZones??={front:0,rear:0,left:0,right:0};s.damageZones[zone]=clamp(s.damageZones[zone]+severity,0,1);
 s.damage=clamp(s.damage+severity*55,0,100);s.impactCount=(s.impactCount||0)+1;s.impactSeverity=severity;s.impactZone=zone;
 s.speed=s.vx*Math.sin(s.yaw)+s.vz*Math.cos(s.yaw);s.yawRate*=.45;return severity;
}
export function resolveTrackBarrier(s,c,track){
 if(['skidpad','crashlab'].includes(track.type))return;
 const n=track.nearest(s.x,s.z),relative=s.yaw-n.yaw,extent=Math.abs(Math.cos(relative))*c.width*.5+Math.abs(Math.sin(relative))*c.length*.5,limit=track.halfWidth+(track.type==='dragstrip'?3.18:3.5)-extent;
 // Prevent the nose/tail clipping through a wall while sideways, even at rest.
 if(track.type==='dragstrip'&&(s.z<track.bounds.minZ||s.z>track.bounds.maxZ))return;
 if(n.distance<=limit)return;
 const dx=(s.x-n.x)/Math.max(.001,n.distance),dz=(s.z-n.z)/Math.max(.001,n.distance);
 registerImpact(s,c,{x:-dx,z:-dz});s.x=n.x+dx*limit;s.z=n.z+dz*limit;
}
export function buildCrashCourse(group,preset='mixed'){
 const obstacles=[],materials={wall:new THREE.MeshStandardMaterial({color:0xb9b6a9,roughness:.9}),tyres:new THREE.MeshStandardMaterial({color:0x222a2b,roughness:.98}),blocks:new THREE.MeshStandardMaterial({color:0xe58238,roughness:.65})};
 const add=(kind,x,z,w,d,h)=>{
  const g=new THREE.Group();g.position.set(x,0,z);group.add(g);const m=materials[kind];
  if(kind==='tyres'){const geo=new THREE.TorusGeometry(.32,.15,5,10);for(let i=0;i<Math.ceil(w/.7);i++)for(let j=0;j<3;j++){const mesh=new THREE.Mesh(geo,m);mesh.rotation.x=Math.PI/2;mesh.position.set(-w/2+.35+i*.7,.18+j*.30,0);g.add(mesh);}}
  else{const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);mesh.position.y=h/2;g.add(mesh);if(kind==='blocks')for(const side of [-1,1]){const stripe=new THREE.Mesh(new THREE.BoxGeometry(w,.13,.012),new THREE.MeshStandardMaterial({color:0xe7e6d7}));stripe.position.set(0,h*.65,side*(d/2+.01));g.add(stripe);}}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});obstacles.push({kind,x,z,w,d,h,group:g,hardness:kind==='wall'?1:kind==='tyres'?.45:.12,broken:false,age:0});
 };
 if(preset==='wall')add('wall',0,85,28,1.2,2.5);
 else if(preset==='offset'){add('wall',-2,55,4,2,2);add('tyres',15,90,10,1,1);}
 else if(preset==='slalom'){for(let i=0;i<10;i++)add('blocks',(i%2?1:-1)*4,-45+i*14,3,1,1.1);}
 else{for(let i=0;i<5;i++)add('blocks',(i%2?1:-1)*2,-45+i*15,3,1,1.1);add('tyres',0,53,10,1,1);add('wall',0,115,26,1.2,2.5);add('wall',-19,30,7,2,2);}
 const reset=()=>{for(const o of obstacles){o.broken=false;o.age=0;o.group.position.set(o.x,0,o.z);o.group.rotation.set(0,0,0);o.group.visible=true;}};
 const collide=(s,c,from,dt)=>{
  for(const o of obstacles){if(o.broken){o.age+=dt;o.group.rotation.x=Math.min(1.3,o.age*3);o.group.position.z=o.z+Math.min(8,o.age*5);o.group.position.y=Math.max(0,.6*Math.sin(Math.min(Math.PI,o.age*4)));continue;}
   const hit=sweepObstacle(from,s,o,c,s.yaw);if(!hit)continue;
   const severity=registerImpact(s,c,hit.normal,o.hardness);
   if(o.kind!=='wall'){o.broken=true;o.age=0;}else{s.x=from.x+(s.x-from.x)*Math.max(0,hit.t-.001);s.z=from.z+(s.z-from.z)*Math.max(0,hit.t-.001);}
   if(severity)s.impactPosition={x:s.x,z:s.z};
  }
 };
 return {obstacles,reset,collide};
}

// Damage changes only body/aero skins, only after an impact. No per-frame
// vertex deformation and no changes to the reusable undamaged source mesh.
export function deformBody(car,zones){
 car.updateMatrixWorld(true);const inv=car.matrixWorld.clone().invert(),v=new THREE.Vector3(),local=new THREE.Matrix4(),back=new THREE.Matrix4(),c=car.userData.config;
 car.traverseVisible(o=>{
  if(!o.isMesh||o.isInstancedMesh)return;let category=o.userData.category;for(let p=o.parent;!category&&p;p=p.parent)category=p.userData.category;
  if(!['body','aero'].includes(category)||o.material.transparent)return;
  if(!o.userData.undamaged){(car.userData.retiredDamageGeometries??=new Set()).add(o.geometry);o.geometry=o.geometry.clone();o.userData.undamaged=o.geometry.attributes.position.array.slice();}
  const pos=o.geometry.attributes.position,original=o.userData.undamaged;local.multiplyMatrices(inv,o.matrixWorld);back.copy(local).invert();
  for(let i=0;i<pos.count;i++){
   v.fromArray(original,i*3).applyMatrix4(local);const height=clamp((1.35-v.y)/.5,0,1),front=clamp((v.z-c.length*.22)/(c.length*.28),0,1),rear=clamp((-v.z-c.length*.22)/(c.length*.28),0,1),left=clamp((-v.x-c.width*.30)/(c.width*.20),0,1),right=clamp((v.x-c.width*.30)/(c.width*.20),0,1);
   const dent=(front*zones.front+rear*zones.rear)*height;
   v.z+=(rear*zones.rear-front*zones.front)*.48*height;v.x+=(left*zones.left-right*zones.right)*.26*height;
   v.y+=Math.sin(v.x*18+v.z*9)*dent*.055;v.applyMatrix4(back);pos.setXYZ(i,v.x,v.y,v.z);
  }
  pos.needsUpdate=true;o.geometry.computeVertexNormals();o.geometry.computeBoundingSphere();o.geometry.computeBoundingBox();
 });car.userData.damaged=true;
}
