import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,PRESETS,sanitizeConfig,fieldDisabled} from '../src/config.js';
import {makeCar,setCarView,animateCar,disposeCar} from '../src/car.js';
import {componentInventory} from '../src/part-info.js';
import {formulaEnvelope} from '../src/formula-model.js';
import {frameVisibleModel} from '../src/inspection-framing.js';
import {VehicleScene} from '../src/scene.js';
import {removeDegenerateFaces,isStraightPath} from '../src/geometry-cleanup.js';
const cfg=p=>sanitizeConfig({...DEFAULT,...p});
const component=(car,category,id)=>{const row=componentInventory(car,category).find(p=>p.id===id);assert(row,id);return row.object;};

test('formula cockpit and intake mouths are open geometry, with packaged cooling and articulated controls',()=>{
 const preset=PRESETS.find(p=>p.name==='FORMULA / R');assert(preset);const c=cfg(preset.config),car=makeCar(c,true),l=car.userData.layout,f=formulaEnvelope(l);car.updateMatrixWorld(true);
 assert.equal(c.enginePosition,'mid');assert.equal(cfg({...c,enginePosition:'front'}).enginePosition,'mid');assert(fieldDisabled('enginePosition',c));assert.equal(car.userData.doors.length,0);
 for(const id of ['formula-monocoque','formula-nose','formula-sidepod-1','formula-airbox','formula-halo','formula-engine-cover','formula-tail-hardware'])assert(component(car,'body',id));
 assert(component(car,'chassis','formula-cell'));assert(component(car,'aero','formula-front-wing'));assert(component(car,'aero','formula-floor'));assert(component(car,'cooling','formula-radiator-1'));
 const tub=component(car,'body','formula-monocoque'),hit=new THREE.Raycaster(new THREE.Vector3(0,3,0),new THREE.Vector3(0,-1,0)).intersectObject(tub,true)[0];assert(hit);assert(hit.point.y<l.floor+.22,'cockpit must not have a painted roof');
 for(const side of [-1,1]){const pod=component(car,'body','formula-sidepod-'+side),hits=new THREE.Raycaster(new THREE.Vector3(side*f.podX,l.floor+.32,f.podFront+.01),new THREE.Vector3(0,0,-1)).intersectObject(pod,true);assert(!hits.length||hits[0].distance>.13,'radiator mouth remains open');}
 const steering=car.userData.rig.steering;animateCar(car,{speed:12,steer:.2,rpm:5000,braking:0,throttle:.4,brakeTemp:100},.1);assert(Math.abs(steering.rotation.z)>1);assert(car.userData.wheels.every(w=>w.spin.rotation.x!==0));
 let triangles=0,meshes=0;car.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert(o.geometry.attributes.position.array.every(Number.isFinite));}});assert(triangles<300000);assert(meshes<600);disposeCar(car);
});

test('formula sidepods and floor leave the inner wheel envelope unobstructed',()=>{
 for(const dimensions of [{},{length:3.8,wheelbase:2.3,width:1.7,rimSize:18,tireWidth:245,sidewall:40},{length:5.2,wheelbase:3.3,width:2.2}]){
  const car=makeCar(cfg({...dimensions,body:'formula',suspension:'pushrod'}),true),l=car.userData.layout,roots=[component(car,'body','formula-sidepod-1'),component(car,'body','formula-sidepod--1'),component(car,'aero','formula-floor')];car.updateMatrixWorld(true);
  for(const root of roots)root.traverse(o=>{if(!o.isMesh)return;const a=o.geometry.attributes.position,p=new THREE.Vector3();for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);for(const z of [-l.wb/2,l.wb/2])if(Math.abs(p.z-z)<l.R*.65)assert(Math.abs(p.x)<l.wheelX-l.tireWidth*.55,'body stays inside wheel');}});
  disposeCar(car);
 }
});

test('wider exploded layers fit all camera directions and return to their original transforms',()=>{
 const car=makeCar(DEFAULT,true),original=new Map();car.traverse(o=>original.set(o,o.position.clone()));setCarView(car,{exploded:1,open:true});
 for(const wheel of car.userData.wheels)assert(Math.abs(wheel.group.position.x-original.get(wheel.group).x)>=1.34);
 const shell=car.userData.parts.find(p=>p.userData.category==='body');assert.equal(shell.position.y-original.get(shell).y,2.8);
 for(const aspect of [.65,1,1.7])for(const direction of [[5,3,6],[0,1,8],[8,1,0],[.01,10,0],[.01,-8,3]]){
  const camera=new THREE.PerspectiveCamera(36,aspect,.08,100),target=new THREE.Vector3(0,.6,0);camera.position.fromArray(direction);const{bounds}=frameVisibleModel(camera,target,car);
  for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const point=new THREE.Vector3(x,y,z).project(camera);assert(Math.abs(point.x)<=.88&&Math.abs(point.y)<=.88,'all layers fit with a margin');assert(point.z>-1&&point.z<1);}
 }
 setCarView(car,{});car.traverse(o=>assert(o.position.distanceTo(original.get(o))<1e-8));
 const scene=Object.create(VehicleScene.prototype);Object.assign(scene,{mode:'build',car,config:DEFAULT,view:{},workshop:new THREE.Group(),renderer:{shadowMap:{}},camera:new THREE.PerspectiveCamera(36,1.4,.08,100),controls:{target:new THREE.Vector3(0,.6,0),update(){}}});scene.camera.position.set(5,3,6);const start=scene.camera.position.clone();
 scene.setView('exploded',1);assert.equal(scene.workshop.visible,false,'stage cannot hide lowered aero');scene.setView('exploded',0);assert(scene.workshop.visible);assert(scene.camera.position.distanceTo(start)<1e-8);
 scene.setView('exploded',1);scene.cameraView('side');assert.equal(scene.workshop.visible,false);scene.cameraView('bottom');scene.setView('exploded',0);assert.equal(scene.workshop.visible,false);scene.cameraView('perspective');assert(scene.workshop.visible);disposeCar(car);
});

test('geometry cleanup removes only zero-area faces and never flattens a curved or returning pipe',()=>{
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1e-7,1e-7,0],3));g.setIndex([0,1,2,0,0,1,0,1,3]);assert.equal(removeDegenerateFaces(g),1);assert.deepEqual([...g.index.array],[0,1,2,0,1,3]);
 assert(isStraightPath([[0,0,0],[.5,1,1.5],[1,2,3]]));assert(isStraightPath([[0,0,0],[1,2,3]]));assert(!isStraightPath([[0,0,0],[.5,1.02,1.5],[1,2,3]]));assert(!isStraightPath([[0,0,0],[2,0,0],[1,0,0]]));assert(!isStraightPath([[0,0,0],[0,0,0]]));g.dispose();
});
