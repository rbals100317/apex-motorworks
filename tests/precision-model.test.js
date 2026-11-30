import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {modelKit} from '../src/model-kit.js';
import {precisionKit} from '../src/precision-kit.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {makeCar,setCarView,disposeCar,animateCar} from '../src/car.js';
import {componentInventory,isolateComponent,restoreComponentVisibility} from '../src/part-info.js';
const cfg=p=>sanitizeConfig({...DEFAULT,...p});
test('machined annular holes and hollow rectangular rails transmit rays through their openings',()=>{
 const k=modelKit(true),material=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}),p=precisionKit(k,{chrome:material},true),g=new THREE.Group();
 const rotor=p.annulus(g,1,.3,.04,material,[0,0,0],'z',[[.65,0,.08]]);g.updateMatrixWorld(true);
 const shoot=(x,y,object)=>new THREE.Raycaster(new THREE.Vector3(x,y,1),new THREE.Vector3(0,0,-1)).intersectObject(object).length;
 assert.equal(shoot(.65,0,rotor),0);assert.equal(shoot(0,0,rotor),0);assert(shoot(.65,.15,rotor)>0);
 const rail=p.plate(g,[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]],[[[-.4,-.4],[-.4,.4],[.4,.4],[.4,-.4]]],.5,material);g.updateMatrixWorld(true);assert.equal(shoot(0,0,rail),0);assert(shoot(.45,0,rail)>0);disposeCar(g);
});
test('the new engine has physically bored cylinder decks, with matching piston counts',()=>{
 for(const engine of ['I4','V8','F6','W16']){
  const car=makeCar(cfg({engine}),true);car.updateMatrixWorld(true);const parts=componentInventory(car,'engine'),blocks=parts.filter(d=>d.id.startsWith('cylinder-block-')),pistons=parts.filter(d=>d.id.startsWith('pistons-'));
  assert(blocks.length>0);assert.equal(blocks.length,pistons.length);assert(parts.some(d=>d.id==='crankshaft'));
  for(const {object:block}of blocks){const inverse=block.matrixWorld.clone().invert();let min=Infinity,max=-Infinity;block.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).applyMatrix4(inverse);min=Math.min(min,v.z);max=Math.max(max,v.z);}});const z=(max-min)*-.39/1.06;const start=new THREE.Vector3(0,.1,z).applyMatrix4(block.matrixWorld),end=new THREE.Vector3(0,-1,z).applyMatrix4(block.matrixWorld);const hits=new THREE.Raycaster(start,end.sub(start).normalize()).intersectObject(block,true);assert.equal(hits.length,0,engine+' cylinder bore must be open');}
  disposeCar(car);
 }
});
test('nested component isolation restores sibling visibility and exploded engine returns without drift',()=>{
 const car=makeCar(DEFAULT,true),details=componentInventory(car,'engine');const original=new Map();car.traverse(o=>original.set(o,{position:o.position.clone(),visible:o.visible}));
 for(const id of ['engine-core','cylinder-block-0','pistons-0','turbo-0','crankshaft']){setCarView(car,{isolate:'engine'});const selected=isolateComponent(car,id);assert(selected);let meshes=0;selected.traverseVisible(o=>{if(o.isMesh)meshes++});assert(meshes>0);const sibling=details.find(d=>d.id==='exhaust').object;assert(!sibling.visible);restoreComponentVisibility(car);}
 for(let n=0;n<4;n++){setCarView(car,{exploded:1,isolate:'engine'});const head=details.find(d=>d.id==='cylinder-head-0').object;assert(head.position.y>original.get(head).position.y+.3);setCarView(car,{});}
 car.traverse(o=>{assert(o.position.distanceTo(original.get(o).position)<1e-8);assert.equal(o.visible,original.get(o).visible);});disposeCar(car);
});
test('calipers clear the barrel across rim sizes and stay fixed while the rotor spins',()=>{
 for(const rimSize of [16,18,20,22]){const car=makeCar(cfg({rimSize,disc:420}),true);car.updateMatrixWorld(true);for(const wheel of car.userData.wheels){const before=wheel.caliper.matrixWorld.clone();let radius=0;wheel.caliper.traverse(o=>{if(o.isMesh){const p=o.geometry.attributes.position;for(let i=0;i<p.count;i++)radius=Math.max(radius,Math.hypot(p.getY(i),p.getZ(i)));}});assert(radius<wheel.rimRadius*.89,`${rimSize} caliper clearance`);wheel.spin.rotation.x+=1;car.updateMatrixWorld(true);assert(wheel.caliper.matrixWorld.equals(before));assert(wheel.rotor.parent===wheel.spin);}
 disposeCar(car);}
});
test('model inspection resolves each wheel, seat, coilover and electrical subassembly',()=>{
 const car=makeCar(DEFAULT,true);for(const [category,id]of [['wheels','rotor-front-right'],['wheels','caliper-rear-left'],['suspension','damper-front-right'],['interior','seat-0'],['electric','drive-motor-0'],['chassis','subframes']])assert(componentInventory(car,category).some(d=>d.id===id),id);const high=makeCar(DEFAULT,false);assert(componentInventory(high,'engine').length===componentInventory(car,'engine').length);disposeCar(car);disposeCar(high);
});
