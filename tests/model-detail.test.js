import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,CATEGORIES,sanitizeConfig,fitLimits} from '../src/config.js';
import {BASE_BUILDS,getBodyProfile} from '../src/platforms.js';
import {makeCar,setCarView,disposeCar} from '../src/car.js';
import {calculate} from '../src/physics.js';
import {compileCarRender,renderStats} from '../src/render-batches.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});

test('all heritage bases load, simulate finite values, and preserve their geometry on import',()=>{
 const shapes=new Set();
 for(const base of BASE_BUILDS){const c=config(base.config),loaded=sanitizeConfig(JSON.parse(JSON.stringify(c)));assert.deepEqual(loaded,c,base.id);const car=makeCar(c,true);shapes.add([c.body,c.length,c.width,c.wheelbase,c.roofHeight].join(':'));assert.equal(car.userData.wheels.length,4);assert.equal(car.userData.doors.length,c.body==='formula'?0:getBodyProfile(c.body).fourDoor?4:2);
  for(const v of Object.values(calculate(c)))if(typeof v==='number')assert(Number.isFinite(v),base.id);
  // Separate inspectable items may grow; the actual driving draw-call and
  // triangle budgets stay unchanged for every old and new base.
  let triangles=0,draws=0;car.traverse(o=>{if(!o.isMesh)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v),base.id);});assert(triangles<300000,base.id+' fallback budget');assert(draws<750,base.id+' inspectable assembly budget');compileCarRender(car);assert(renderStats(car).calls<230,base.id+' compiled draw budget');disposeCar(car);
 }
 assert.equal(shapes.size,BASE_BUILDS.length);
});
test('all chassis structures produce different structural geometry and valid performance',()=>{
 const hashes=new Set();for(const [chassis] of CATEGORIES[0].fields[0].options){const car=makeCar(config({chassis}),true),frame=car.userData.parts.find(p=>p.userData.category==='chassis');let n=0,sum=0;frame.traverse(o=>{if(o.geometry){const a=o.geometry.attributes.position.array;n+=a.length;for(let i=0;i<a.length;i+=29)sum+=a[i]*(i+1);}});hashes.add(n+':'+sum.toFixed(3));assert(Number.isFinite(calculate(config({chassis})).mass));disposeCar(car);}assert.equal(hashes.size,10);
});
test('door and bonnet opening stays on hinges, lifts panels and closes without drift',()=>{
 for(const doors of ['standard','scissor','butterfly','gullwing']){const car=makeCar(config({doors}),true);car.updateMatrixWorld(true);const door=car.userData.doors[0].group,origin=door.getWorldPosition(new THREE.Vector3()).clone(),before=new THREE.Box3().setFromObject(door);setCarView(car,{open:true});car.updateMatrixWorld(true);assert(door.getWorldPosition(new THREE.Vector3()).distanceTo(origin)<1e-6,doors);const after=new THREE.Box3().setFromObject(door);if(doors!=='standard')assert(after.max.y>before.max.y+.05,doors+' must open upwards');for(const hood of car.userData.hoods){const hinge=hood.getWorldPosition(new THREE.Vector3());assert(hinge.distanceTo(hood.userData.base)<1e-6);}
  for(let i=0;i<5;i++){setCarView(car,{open:true,exploded:1});setCarView(car,{});}car.updateMatrixWorld(true);const closed=new THREE.Box3().setFromObject(door);assert(closed.min.distanceTo(before.min)<1e-6);assert(closed.max.distanceTo(before.max)<1e-6);disposeCar(car);
 }
});
test('oversized brake selection fits inside the rim and calipers do not spin with wheels',()=>{
 const car=makeCar(config({rimSize:16,disc:420}),true);for(const wheel of car.userData.wheels){assert(wheel.discRadius<wheel.rimRadius-.02);const stationary=wheel.caliper;assert(stationary);const q=stationary.quaternion.clone();wheel.spin.rotation.x=2;assert(stationary.quaternion.equals(q));}disposeCar(car);
});
test('cutaway reveals all mechanical groups and toggling it restores bodywork',()=>{
 const car=makeCar(DEFAULT,true);setCarView(car,{cutaway:true});for(const p of car.userData.parts){if(['body','aero'].includes(p.userData.category))assert(!p.visible);else assert(p.visible);}setCarView(car,{});assert(car.userData.parts.every(p=>p.visible));disposeCar(car);
});
test('intake pipes and cam covers stay below the closed bonnet on every base',()=>{
 for(const base of BASE_BUILDS){const car=makeCar(config(base.config),true),l=car.userData.layout;car.updateMatrixWorld(true);let maximum=-Infinity;
  car.userData.parts.filter(g=>g.userData.category==='engine').forEach(g=>g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);if(Math.abs(v.x)<.6&&Math.abs(v.z-l.engineZ)<.5)maximum=Math.max(maximum,v.y-l.deckY(v.x,v.z));}}));
  assert(maximum<-.01,base.id+' engine must clear its bonnet');disposeCar(car);
 }
});
test('saved extreme wheel selections respect brake and wheelbase fit limits',()=>{
 const c=config({length:3.5,wheelbase:3.3,rimSize:16,tireWidth:355,sidewall:65,disc:420}),limit=fitLimits(c);
 assert(c.wheelbase<=limit.wheelbase);assert(c.disc<=16*25.4-70);assert.deepEqual(sanitizeConfig(c),c);
 const l=makeCar(c,true);assert(l.userData.layout.wb/2+l.userData.layout.arch<l.userData.layout.L);disposeCar(l);
});
test('CPU depth rendering hides a rear panel regardless of scene insertion order',()=>{
 const previous=globalThis.document;
 globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 try{for(const reverse of [false,true]){const renderer=new SoftwareRenderer();renderer.setSize(40,40);const scene=new THREE.Scene();scene.background=new THREE.Color('black');const front=new THREE.Mesh(new THREE.PlaneGeometry(1.6,1.6),new THREE.MeshBasicMaterial({color:'red',side:THREE.DoubleSide}));front.position.z=1;const back=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:'blue',side:THREE.DoubleSide}));if(reverse)scene.add(back,front);else scene.add(front,back);const camera=new THREE.PerspectiveCamera(50,1,.1,20);camera.position.z=4;camera.lookAt(0,0,0);renderer.render(scene,camera);const offset=(20*40+20)*4;assert(renderer.frame.data[offset]>200);assert(renderer.frame.data[offset+2]<10);disposeCar(scene);}}
 finally{globalThis.document=previous;}
});
