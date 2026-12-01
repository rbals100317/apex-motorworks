import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,CATEGORIES,sanitizeConfig} from '../src/config.js';
import {BODY_PROFILES} from '../src/platforms.js';
import {makeCar,setCarView,disposeCar} from '../src/car.js';
import {componentInventory,isolateComponent} from '../src/part-info.js';
const config=p=>sanitizeConfig({...DEFAULT,...p});
const find=(car,id)=>{let result;car.traverse(o=>{if(o.userData.detail?.id===id)result=o;});assert(result,id);return result;};
const box=o=>new THREE.Box3().setFromObject(o);
const ownBounds=o=>{const result=new THREE.Box3();o.updateWorldMatrix(true,true);for(const mesh of o.children)if(mesh.isMesh){mesh.geometry.computeBoundingBox();result.union(mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld));}return result;};

test('all 18 body profiles package engine / gearbox joints and cooling stacks in three engine positions',()=>{
 for(const body of Object.keys(BODY_PROFILES))for(const enginePosition of ['front','mid','rear']){
  const c=config({body,enginePosition,radiatorCore:'triple'}),car=makeCar(c,true),l=car.userData.layout;car.updateMatrixWorld(true);
  const gear=find(car,'gearbox'),flywheel=find(car,'flywheel-coupling'),bellFace=new THREE.Vector3(0,0,-.1).applyMatrix4(gear.matrixWorld),flyBounds=box(flywheel);
  assert(Math.abs(flyBounds.getCenter(new THREE.Vector3()).x-bellFace.x)<.001,body+' crank lateral alignment');
  assert(Math.abs(flyBounds.getCenter(new THREE.Vector3()).y-bellFace.y)<.001,body+' crank height');
  assert(bellFace.z>=flyBounds.min.z-.01&&bellFace.z<=flyBounds.max.z+.01,body+' flange contacts flywheel');
  if(body==='formula'){assert(box(gear).max.z<-.53,'formula gearbox stays behind survival cell');}
  else{
   const rad=ownBounds(find(car,'radiator')),ic=box(find(car,'intercooler'));
   assert(ic.min.z>rad.max.z+.025,body+' intercooler clears radiator');
   if(enginePosition==='front'){
    const fans=box(find(car,'radiator-fans')),engine=box(find(car,'engine-core'));
    assert(engine.max.z<fans.min.z-.008,body+' engine clears fan plane');
    setCarView(car,{exploded:1});car.updateMatrixWorld(true);assert(box(find(car,'engine-core')).min.z>box(find(car,'footwell-bulkhead')).max.z+.1,body+' exploded engine clears cabin');setCarView(car,{});car.updateMatrixWorld(true);
   }
   const bulkhead=find(car,'rear-cabin-bulkhead'),engine=ownBounds(find(car,'engine-core'));
   if(enginePosition!=='front')assert(box(bulkhead).min.z>l.engineZ+l.mechanical.engine.length/2,body+' rear cabin clears engine block');
  }
  disposeCar(car);
 }
});

test('traction battery clears the formed floor across all closed bodies, engine positions and chassis structures',()=>{
 const cases=Object.keys(BODY_PROFILES).filter(b=>b!=='formula').flatMap(body=>['front','mid','rear'].map(enginePosition=>({body,enginePosition})));
 for(const [chassis]of CATEGORIES[0].fields[0].options)cases.push({body:'supercar',chassis});
 for(const setup of cases){const body=[setup.body,setup.enginePosition,setup.chassis].filter(Boolean).join('/');
  const car=makeCar(config(setup),true),l=car.userData.layout,a=l.mechanical.pack;car.updateMatrixWorld(true);
  const floor=find(car,'chassis-floor'),battery=find(car,'battery'),ray=new THREE.Raycaster(),podX=(a.inner+a.outer)/2;
  for(const side of [-1,1])for(const xx of [a.inner+.015,podX,a.outer-.015])for(const dz of [-.46,0,.46]){
   const x=side*xx,z=a.z+a.length*dz;ray.set(new THREE.Vector3(x,2,z),new THREE.Vector3(0,-1,0));
   const floorHits=ray.intersectObject(floor,true),caseHits=ray.intersectObject(battery,true);
   assert(floorHits.length&&caseHits.length,body+' sampled floor and cell');
   assert(floorHits[0].point.y<a.bottom-.004,body+' floor remains below battery case');
  }
  for(const row of componentInventory(car,'electric').filter(a=>a.id.startsWith('motor-housing-')||a.id.startsWith('inverter-'))){
   const motor=box(row.object),cells=box(battery);assert(motor.max.z<cells.min.z||motor.min.z>cells.max.z,body+' axle motor separated from cells');
  }
  disposeCar(car);
 }
});

test('all engine layouts expose stable service assemblies, correctly counted valves and aligned cam sprockets',()=>{
 for(const engine of ['I3','I4','I6','F4','F6','V6','V8','V10','V12','V16','W16']){
  const c=config({engine}),low=makeCar(c,true),fine=makeCar(c,false),ids=componentInventory(low,'engine').map(p=>p.id),detailed=componentInventory(fine,'engine');
  assert.deepEqual(detailed.map(p=>p.id),ids,'detail selections persist when upgrading resolution');fine.updateMatrixWorld(true);
  const valves=detailed.filter(p=>p.id.startsWith('valvetrain-'));assert.equal(valves.reduce((n,p)=>n+p.object.userData.valveCount,0),Number(engine.slice(1))*4);
  for(const part of valves){assert(box(part.object).getSize(new THREE.Vector3()).length()>.1);}
  const flywheel=find(fine,'flywheel-coupling'),gearInv=find(fine,'gearbox').matrixWorld.clone().invert(),vertex=new THREE.Vector3();flywheel.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position;for(let i=0;i<a.count;i++){vertex.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(gearInv);assert(Math.hypot(vertex.x,vertex.y)<.117,'flywheel teeth clear bellhousing bore');}});
  const timing=find(fine,'timing-drive'),crank=find(fine,'crankshaft').getWorldPosition(new THREE.Vector3());assert(Math.abs(timing.userData.gears[0].y-crank.y)<1e-6);
  const camRows=detailed.filter(p=>p.id.startsWith('camshafts-'));
  assert.equal(timing.userData.gears.length,1+camRows.length*2);
  for(const part of camRows){const cam=box(part.object);assert(timing.userData.gears.some(g=>g.y>cam.min.y&&g.y<cam.max.y&&g.x>cam.min.x&&g.x<cam.max.x));}
  const original=new Map();fine.traverse(o=>original.set(o,o.position.clone()));setCarView(fine,{exploded:1});setCarView(fine,{});fine.traverse(o=>assert(o.position.distanceTo(original.get(o))<1e-8));
  assert(isolateComponent(fine,'timing-drive'));assert(find(fine,'timing-drive').visible);disposeCar(low);disposeCar(fine);
 }
});

test('EV has no prop shaft and formula battery sits below the seat, above its tray',()=>{
 const ev=makeCar(config({powertrain:'ev',drive:'AWD',motorCount:4}),true);assert(!componentInventory(ev,'transmission').some(p=>p.id==='prop-shaft'));assert.equal(componentInventory(ev,'electric').filter(p=>p.id.startsWith('drive-motor-')).length,4);disposeCar(ev);
 const car=makeCar(config({body:'formula'}),true);car.updateMatrixWorld(true);const cells=box(find(car,'battery')),seat=box(find(car,'formula-seat'));assert(cells.max.y<seat.min.y-.015);assert(cells.min.y>car.userData.layout.floor+.022);disposeCar(car);
});
