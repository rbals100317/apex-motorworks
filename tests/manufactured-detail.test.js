import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {modelKit} from '../src/model-kit.js';
import {castHousing,louverBlade} from '../src/manufactured-forms.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {makeCar,disposeCar,setCarView} from '../src/car.js';
import {componentInventory} from '../src/part-info.js';
import {fasciaMap} from '../src/exterior-fascia.js';
import {surfaceKit} from '../src/surface-kit.js';
const component=(car,category,id)=>{const row=componentInventory(car,category).find(p=>p.id===id);assert(row,id);return row.object;};
const material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide});
function assertClosed(geometry){
 const p=geometry.attributes.position,index=geometry.index,edges=new Map(),key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(v=>Math.round(v*1e7)).join(',');
 for(let i=0;i<index.count;i+=3){const ids=[0,1,2].map(j=>key(index.getX(i+j)));assert.equal(new Set(ids).size,3,'nondegenerate triangle');for(let j=0;j<3;j++){const edge=[ids[j],ids[(j+1)%3]].sort().join('|');edges.set(edge,(edges.get(edge)||0)+1);}}
 assert([...edges.values()].every(n=>n===2),'every geometric edge has exactly two incident faces');assert(p.array.every(Number.isFinite));
}
test('cast covers and swept louver blades have closed seams, end caps and physical thickness',()=>{
 for(const low of [true,false]){
  const k=modelKit(low),g=new THREE.Group(),housing=castHousing(k,g,material,[[0,.2,.5,.025],[.006,.21,.51,.03],[.035,.18,.47,.04],[.04,.16,.45,.035]],[0,0,0],low);
  assertClosed(housing.geometry);housing.geometry.computeBoundingBox();assert(housing.geometry.boundingBox.max.y>.039);
  const blade=louverBlade(k,g,material,(q,t,d)=>[q,.02*q*q-d,t],{q0:-.2,q1:.2,t:.3,chord:.035},low);assertClosed(blade.geometry);g.updateMatrixWorld(true);
  const ray=new THREE.Raycaster(new THREE.Vector3(0,1,.3),new THREE.Vector3(0,-1,0)),hit=ray.intersectObject(blade);const heights=[...new Set(hit.map(h=>h.point.y.toFixed(6)))];assert(heights.length>=2,'top and bottom remain separate');assert(Number(heights[0])-Number(heights.at(-1))>.002);
  for(const mesh of [housing,blade])mesh.geometry.dispose();
 }
});

test('front light guides stay inside curved apertures, including hidden and matrix housings',()=>{
 for(const headlights of ['led','matrix','round','hidden']){
  const car=makeCar(sanitizeConfig({...DEFAULT,headlights}),true),map=fasciaMap(car.userData.layout,true),s=surfaceKit(modelKit(true),true);car.updateMatrixWorld(true);
  const fascia=component(car,'body','fascia-front');let skin;fascia.traverse(o=>{if(o.userData.fascia==='front')skin=o;});
  for(let n=0;n<2;n++){
   const lamp=component(car,'body','front-lamp-'+n),outline=skin.userData.apertures.at(-2+n);let checked=0;
   lamp.traverse(o=>{if(!o.isMesh||o.material!==car.userData.materials.lamp)return;const p=o.geometry.attributes.position,point=new THREE.Vector3();
    for(let i=0;i<p.count;i++){
     point.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);let lo=0,hi=1;
     for(let j=0;j<20;j++){const t=(lo+hi)/2,q=point.x/map(1,t)[0];if(map(q,t)[1]<point.y)lo=t;else hi=t;}
     const t=(lo+hi)/2,q=point.x/map(1,t)[0];assert(s.inside([q,t],outline),headlights+' emitter must stay behind its lens');checked++;
    }
   });assert(checked>0);
  }
  disposeCar(car);
 }
});

test('new covers and clips retain mechanical clearance with large brakes, and survive open/exploded states',()=>{
 for(const engine of ['I3','I6','F6','V12','W16']){
  const car=makeCar(sanitizeConfig({...DEFAULT,engine,hood:'louver',rimSize:16,disc:420}),true);car.updateMatrixWorld(true);
  for(const wheel of car.userData.wheels){const inverse=wheel.caliper.matrixWorld.clone().invert(),v=new THREE.Vector3();wheel.caliper.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);assert(Math.hypot(v.y,v.z)<wheel.rimRadius*.89,'caliper fits rim barrel');}});}
  const before=new Map();car.traverse(o=>before.set(o,o.position.clone()));for(let i=0;i<3;i++){setCarView(car,{open:true,exploded:1});setCarView(car,{});}car.traverse(o=>assert(o.position.distanceTo(before.get(o))<1e-8));
  disposeCar(car);
 }
});

test('panel hinge knuckles remain coaxial while opening and exploding, with inspectable service hardware',()=>{
 for(const body of ['gt','prototype','wedge','suv']){
  const car=makeCar(sanitizeConfig({...DEFAULT,body}),true),hinges=car.userData.rig.panelHinges;assert.equal(hinges.length,4);
  for(const [category,id]of [['body','bonnet-hinges'],['body','rear-deck-hinges'],['engine','engine-sensors'],['chassis','engine-mounts']])assert(component(car,category,id).children.length>0);
  for(const view of [{},{open:true},{open:true,exploded:1},{exploded:1},{}]){
   setCarView(car,view);car.updateMatrixWorld(true);
   for(const {fixed,moving}of hinges){const a=fixed.getWorldPosition(new THREE.Vector3()),b=moving.getWorldPosition(new THREE.Vector3()),x=new THREE.Vector3(1,0,0);assert(a.distanceTo(b)<1e-8,'mating knuckles must share their pin');assert(x.clone().transformDirection(fixed.matrixWorld).distanceTo(x.clone().transformDirection(moving.matrixWorld))<1e-8);}
  }
  disposeCar(car);
 }
 const ev=makeCar(sanitizeConfig({...DEFAULT,powertrain:'ev'}),true);assert(!componentInventory(ev,'engine').some(p=>p.id==='engine-sensors'));assert(!componentInventory(ev,'chassis').some(p=>p.id==='engine-mounts'));disposeCar(ev);
});
