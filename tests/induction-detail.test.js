import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig,fieldDisabled} from '../src/config.js';
import {makeCar,makeInspectionCar,setCarView,animateCar,disposeCar} from '../src/car.js';
import {componentInventory,isolateComponent,describeComponent} from '../src/part-info.js';
import {compileCarRender,renderStats} from '../src/render-batches.js';
import {enginePackaging} from '../src/engine-model.js';
import {modelKit} from '../src/model-kit.js';
import {precisionKit} from '../src/precision-kit.js';
const cfg=patch=>sanitizeConfig({...DEFAULT,...patch});
const find=(car,id)=>componentInventory(car,'engine').find(r=>r.id===id)?.object;
const hits=(g,origin,direction,far=.5)=>new THREE.Raycaster(new THREE.Vector3(...origin).applyMatrix4(g.matrixWorld),new THREE.Vector3(...direction).transformDirection(g.matrixWorld),0,far).intersectObject(g,true);

test('turbo layouts retain charge and exhaust port positions while exposing independent rotating parts',()=>{
 for(const [aspiration,count]of [['na',0],['super',0],['turbo',1],['twin',2],['quad',4]]){
  const c=cfg({aspiration}),car=makeInspectionCar(c,'engine'),pack=enginePackaging(c,car.userData.layout),roots=componentInventory(car,'engine').filter(r=>/^turbo-\d+$/.test(r.id));assert.equal(roots.length,count);car.updateMatrixWorld(true);
  for(let i=0;i<count;i++){
   const turbo=roots[i].object,port=new THREE.Vector3(...turbo.userData.ports.chargeOut).applyMatrix4(turbo.matrixWorld);assert(port.distanceTo(new THREE.Vector3(...pack.chargeOutlets[i]))<1e-8);
   assert.equal(find(car,'turbo-compressor-wheel-'+i).userData.bladeCount,12);assert.equal(find(car,'turbo-turbine-wheel-'+i).userData.bladeCount,10);
   assert.equal(find(car,'turbo-shaft-'+i).parent,find(car,'turbo-rotor-'+i));
   for(const part of ['compressor','center','turbine'])assert.equal(hits(find(car,`turbo-${part}-${i}`),[0,0,.15],[0,0,-1]).length,0,part+' central passage');
  }
  disposeCar(car);
 }
});
test('every injector has six genuinely open nozzle bores and metal between adjacent bores',()=>{
 const car=makeInspectionCar(cfg({engine:'I4',aspiration:'na'}),'engine');car.updateMatrixWorld(true);
 for(let i=0;i<4;i++){
  const nozzle=find(car,`injector-nozzle-0-${i}`);assert(nozzle);
  for(let n=0;n<6;n++){const a=n*Math.PI/3;assert.equal(hits(nozzle,[Math.cos(a)*.0019,-.09,Math.sin(a)*.0019],[0,1,0],.035).length,0,'nozzle bore');}
  const a=Math.PI/6;assert(hits(nozzle,[Math.cos(a)*.0019,-.09,Math.sin(a)*.0019],[0,1,0],.035).length>0,'perforated tip retains material');
 }
 disposeCar(car);
});
test('new precision leaves retain matching catalog paths but defer internal geometry in performance mode',()=>{
 const c=cfg({engine:'V8',turboBearing:'ball'}),high=makeInspectionCar(c,'engine'),low=makeCar(c,true,{category:'engine'}),a=componentInventory(high,'engine'),b=componentInventory(low,'engine');
 assert.deepEqual(a.map(r=>[r.id,r.parentId]),b.map(r=>[r.id,r.parentId]));assert.equal(a.filter(r=>r.id.startsWith('injector-unit-')).length,8);
 for(const row of a.filter(r=>/^(injector-|turbo-(?!\d)|throttle-)/.test(r.id))){assert(Array.isArray(describeComponent(row.id,c)),row.id);let meshes=0;row.object.traverse(o=>{if(o.isMesh){meshes++;for(const key of ['position','normal'])assert(o.geometry.attributes[key].array.every(Number.isFinite),row.id);}});assert(meshes,row.id);}
 for(const id of ['turbo-bearings-0','turbo-seals-0','injector-coil-0-0','injector-needle-0-0','injector-spring-0-0','throttle-gears','throttle-sensor']){let count=0;find(low,id).traverse(o=>count+=!!o.isMesh);assert.equal(count,0,id);assert(!find(high,id).visible);}
 disposeCar(high);disposeCar(low);
});
test('journal and ball bearing options change the cartridge and stay disabled without a turbo',()=>{
 const shapes=[];for(const turboBearing of ['journal','ball']){const car=makeInspectionCar(cfg({turboBearing}),'engine'),g=find(car,'turbo-bearings-0');let vertices=0;g.traverse(o=>{if(o.isMesh)vertices+=o.geometry.attributes.position.count;});shapes.push(vertices);disposeCar(car);}assert.notEqual(...shapes);
 for(const patch of [{powertrain:'ev'},{aspiration:'na'},{aspiration:'super'}])assert(fieldDisabled('turboBearing',cfg(patch)));assert(!fieldDisabled('turboBearing',DEFAULT));
});
test('throttle butterfly keeps its own animation anchor after render batching',()=>{
 const car=makeCar(DEFAULT,true),state=compileCarRender(car),plate=car.userData.rig.throttles[0],mesh=plate.children.find(o=>o.isMesh);assert(mesh&&!state.sources.has(mesh),'moving plate stays attached to its own pivot');car.updateMatrixWorld(true);
 const vertex=new THREE.Vector3().fromBufferAttribute(mesh.geometry.attributes.position,0),closed=vertex.clone().applyMatrix4(mesh.matrixWorld);
 animateCar(car,{speed:0,steer:0,rpm:1500,braking:0,throttle:1,brakeTemp:28},.01);car.updateMatrixWorld(true);assert(vertex.clone().applyMatrix4(mesh.matrixWorld).distanceTo(closed)>.001);assert(plate.rotation.x>1.4);
 setCarView(car,{isolate:'engine'});isolateComponent(car,'throttle-butterfly');let visible=0;car.traverseVisible(o=>visible+=!!o.isMesh);assert(visible);disposeCar(car);
});
test('local disassembly separates new shells and cartridges and restores exact assembly positions',()=>{
 const car=makeInspectionCar(DEFAULT,'engine'),ids=['turbo-compressor-0','turbo-turbine-0','turbo-bearings-0','injector-body-0-0','injector-seals-0-0','throttle-cover'],before=ids.map(id=>find(car,id).position.clone());
 setCarView(car,{exploded:1,isolate:'engine'});for(let i=0;i<ids.length;i++)assert(find(car,ids[i]).position.distanceTo(before[i])>.01,ids[i]);
 for(let repeat=0;repeat<5;repeat++){setCarView(car,{exploded:1});setCarView(car,{});}for(let i=0;i<ids.length;i++)assert(find(car,ids[i]).position.equals(before[i]));disposeCar(car);
});
test('small fastener heads scale with their diameter instead of protruding by a fixed height',()=>{
 for(const radius of [.0018,.003,.0045]){const root=new THREE.Group(),k=modelKit(false),material=new THREE.MeshStandardMaterial(),p=precisionKit(k,{chrome:material,seal:material},false);p.fastener(root,[0,0,0],'y',radius);const bounds=new THREE.Box3().setFromObject(root);assert(bounds.max.y<=radius*1.51);assert(bounds.min.y>=-radius*.1);disposeCar(root);}
});
