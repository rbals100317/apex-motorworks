import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT} from '../src/config.js';
import {VehicleScene} from '../src/scene.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {frameInspectionModel} from '../src/inspection-framing.js';
import {GarageStore,GARAGE_KEY} from '../src/garage-store.js';

test('inspection fits millimetre parts and complete assemblies without clipping at different aspect ratios',()=>{
 for(const size of [.0004,.008,1,5])for(const aspect of [.65,1.8]){
  const root=new THREE.Group(),mesh=new THREE.Mesh(new THREE.BoxGeometry(size,size*.8,size*.6));root.add(mesh);root.position.set(2,1,-3);root.rotation.set(.3,-.6,.2);
  const hidden=new THREE.Mesh(new THREE.BoxGeometry(100,100,100));hidden.visible=false;root.add(hidden);
  const camera=new THREE.PerspectiveCamera(36,aspect,.08,3000),controls={target:new THREE.Vector3(),minDistance:1.05,maxDistance:17,enableDamping:true,update(){}};camera.position.set(1,.7,1);
  const fitted=frameInspectionModel(camera,controls,root),dist=camera.position.distanceTo(controls.target);assert(dist<size*8);assert(dist>controls.minDistance);assert(dist<controls.maxDistance);assert(camera.near<size*.01);
  for(const x of [fitted.bounds.min.x,fitted.bounds.max.x])for(const y of [fitted.bounds.min.y,fitted.bounds.max.y])for(const z of [fitted.bounds.min.z,fitted.bounds.max.z]){const p=new THREE.Vector3(x,y,z).project(camera);assert(Math.abs(p.x)<.84&&Math.abs(p.y)<.84);assert(p.z>-1&&p.z<1);}
  mesh.geometry.dispose();mesh.material.dispose();hidden.geometry.dispose();hidden.material.dispose();
 }
});

test('close-up CPU rendering keeps sub-millimetre objects whose projected size is visible',()=>{
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 try{
  const scene=new THREE.Scene(),mesh=new THREE.Mesh(new THREE.BoxGeometry(.0005,.0005,.0005),new THREE.MeshBasicMaterial({color:'white'}));scene.background=new THREE.Color('black');scene.add(mesh);
  const r=new SoftwareRenderer();r.setSize(96,96);const camera=new THREE.PerspectiveCamera(36,1,.000001,1);camera.position.z=.002;camera.lookAt(0,0,0);r.render(scene,camera);
  assert(r.info.render.calls>0);assert(r.frame.data.filter((v,i)=>i%4===0&&v>128).length>100);
  camera.position.z=10;r.render(scene,camera);assert.equal(r.info.render.calls,0);mesh.geometry.dispose();mesh.material.dispose();
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('pause, focused input and dialogs cannot retain driving keys or activate modified shortcuts',()=>{
 const previous=globalThis.document;let open=false;globalThis.document={activeElement:{tagName:'BODY'},querySelector:()=>open?{}:null};
 try{
  const scene=Object.create(VehicleScene.prototype);let reset=0;Object.assign(scene,{mode:'drive',keys:{},config:DEFAULT,s:{gear:1},audio:{update(){}},onEvent(){},reset(){reset++;}});
  const event=(code,extra={})=>({code,preventDefault(){this.prevented=true;},...extra});
  scene.key(event('KeyW'),true);assert(scene.keys.KeyW);open=true;scene.key(event('KeyW'),false);assert(!scene.keys.KeyW);open=false;
  scene.key(event('KeyW'),true);scene.paused=true;assert.deepEqual(scene.keys,{});
  const space=event('Space');scene.key(space,true);assert(!space.prevented,'paused focused buttons retain keyboard activation');scene.key(event('KeyR'),true);scene.key(event('KeyE'),true);assert.equal(reset,0);assert.equal(scene.s.gear,1);
  scene.paused=false;scene.key(event('KeyS',{ctrlKey:true}),true);scene.key(event('KeyA',{metaKey:true}),true);assert.deepEqual(scene.keys,{});
  scene.key(event('KeyW'),true);document.activeElement.tagName='INPUT';scene.key(event('KeyW'),false);scene.key(event('KeyD'),true);assert.deepEqual(scene.keys,{});
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});

test('leaving a drive releases track, opponents, ghost and render-list references exactly once',()=>{
 const scene=Object.create(VehicleScene.prototype),world=new THREE.Scene(),objects=Array.from({length:4},()=>new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial()));
 let geometryDisposals=0,materialDisposals=0,cacheDrops=0,resets=0;for(const object of objects){world.add(object);object.geometry.addEventListener('dispose',()=>geometryDisposals++);object.material.addEventListener('dispose',()=>materialDisposals++);}
 const car=new THREE.Group();world.add(car);Object.assign(scene,{scene:world,car,track:{group:objects[0]},bots:[objects[1],objects[2]],ghostCar:objects[3],race:{},trial:{},cameraFollow:{},effects:{reset(){resets++;}},renderer:{renderLists:{dispose(){cacheDrops++;}}}});
 scene.releaseDriveWorld();assert.deepEqual(world.children,[car]);assert.equal(geometryDisposals,4);assert.equal(materialDisposals,4);assert.equal(scene.track,null);assert.equal(scene.trial,null);assert.equal(scene.race,null);assert.deepEqual(scene.bots,[]);assert.equal(scene.ghostCar,null);assert.equal(scene.cameraFollow,null);assert.equal(cacheDrops,1);assert.equal(resets,1);
 scene.releaseDriveWorld();assert.equal(geometryDisposals,4);assert.equal(materialDisposals,4);
});

function memoryStore(){let value='[]',blocked=false;return{getItem(){return value;},setItem(key,next){assert.equal(key,GARAGE_KEY);if(blocked)throw Error('quota');value=next;},block(on=true){blocked=on;},snapshot(){return value;}};}
test('full garages retain all twelve designs and updating a name preserves its identity',()=>{
 const disk=memoryStore(),garage=new GarageStore(()=>disk);for(let i=0;i<12;i++)assert(garage.save({...DEFAULT,name:'CAR '+i},100+i).ok);
 const before=disk.snapshot();assert.deepEqual(garage.save({...DEFAULT,name:'13TH'}),{ok:false,reason:'full'});assert.equal(disk.snapshot(),before);assert.equal(garage.builds.length,12);assert(garage.builds.some(b=>b.config.name==='CAR 0'));
 const id=garage.builds[0].id;assert(garage.save({...garage.builds[0].config,color:'#123456'}).ok);assert.equal(garage.builds[0].id,id);assert.equal(garage.builds[0].config.color,'#123456');assert.equal(garage.builds.length,12);
});
test('failed garage writes preserve existing data, and deletion can be restored across a write failure',()=>{
 const disk=memoryStore(),garage=new GarageStore(()=>disk);garage.save({...DEFAULT,name:'A'},1);garage.save({...DEFAULT,name:'B'},2);const before=disk.snapshot(),original=garage.builds;
 disk.block();assert.equal(garage.save({...DEFAULT,name:'A',color:'#123456'}).reason,'storage');assert.equal(garage.remove(original[0].id).reason,'storage');assert.equal(garage.builds,original);assert.equal(disk.snapshot(),before);
 disk.block(false);assert(garage.remove(original[1].id).ok);assert.equal(garage.builds.length,1);disk.block();assert.equal(garage.restore().reason,'storage');assert(garage.deleted);disk.block(false);assert(garage.restore().ok);assert.deepEqual(garage.builds,original);assert.equal(garage.deleted,null);
 const reloaded=new GarageStore(()=>disk);assert.deepEqual(reloaded.builds,original);
});
test('garage recovery rejects malformed entries and never overwrites a replacement design',()=>{
 const disk=memoryStore();disk.setItem(GARAGE_KEY,JSON.stringify([null,{config:[]},{config:{...DEFAULT,name:'A'},id:'a',saved:1}]));const garage=new GarageStore(()=>disk);assert.equal(garage.builds.length,1);
 garage.remove('a');garage.save({...DEFAULT,name:'A',color:'#abcdef'});assert.equal(garage.restore().reason,'duplicate');assert.equal(garage.builds[0].config.color,'#abcdef');assert.equal(garage.builds.length,1);
});
