import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {makeCar,setCarView,animateCar,disposeCar} from '../src/car.js';
import {fasciaMap} from '../src/exterior-fascia.js';
import {componentInventory,isolateComponent} from '../src/part-info.js';
import {createState} from '../src/physics.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});
const get=(car,id)=>{let found;car.traverse(o=>{if(o.userData.detail?.id===id)found=o;});assert(found,id);return found;};
const hits=(mesh,point,direction)=>new THREE.Raycaster(new THREE.Vector3(...point),new THREE.Vector3(...direction)).intersectObject(mesh,true);

test('curved bumper skins have open ducts and join both side panels',()=>{
 for(const base of [BASE_BUILDS[0],BASE_BUILDS[3],BASE_BUILDS[9]]){
  const car=makeCar(config(base.config),true),l=car.userData.layout;car.updateMatrixWorld(true);
  for(const front of [true,false]){
   const sign=front?1:-1,face=get(car,'fascia-'+(front?'front':'rear')),map=fasciaMap(l,front);let skin;face.traverse(o=>{if(o.userData.fascia)skin=o;});assert(skin);
   const aperture=map(0,.3),panel=map(0,.61);assert.equal(hits(skin,[aperture[0],aperture[1],sign*(l.L+.5)],[0,0,-sign]).length,0,base.id+' duct must pass through the paint');
   assert(hits(skin,[panel[0],panel[1],sign*(l.L+.5)],[0,0,-sign]).length>0,base.id+' solid fascia must remain');
   for(const side of [-1,1])for(let i=0;i<=10;i++){
    const edge=l.sidePoint(sign*l.L,i/10,side),lo=l.sidePoint(sign*l.L,0,side)[1],hi=l.sidePoint(sign*l.L,1,side)[1],t=(edge[1]-lo)/(hi-lo),point=map(side,t);
    assert(new THREE.Vector3(...edge).distanceTo(new THREE.Vector3(...point))<.00005,base.id+' bumper seam');
   }
  }
  disposeCar(car);
 }
});

test('bonnet louvers are genuine apertures and remain attached through repeated opening',()=>{
 const car=makeCar(config({...BASE_BUILDS[2].config,hood:'louver'}),false),l=car.userData.layout,hood=get(car,'bonnet');car.updateMatrixWorld(true);
 let skin;hood.traverse(o=>{if(o.name==='Curved bonnet outer skin')skin=o;});assert(skin);
 const z=(l.frontBase+.006)*.6+(l.L-.004)*.4,x=-l.width(z)*.86*.43;
 assert.equal(hits(skin,[x,l.roof+1,l.surfaceZ(x,z)],[0,-1,0]).length,0);assert(hits(skin,[0,l.roof+1,z],[0,-1,0]).length>0);
 const vent=get(car,'bonnet-vent-0'),before=vent.getWorldPosition(new THREE.Vector3());for(let i=0;i<4;i++){setCarView(car,{open:true});setCarView(car,{});}car.updateMatrixWorld(true);assert(vent.getWorldPosition(new THREE.Vector3()).distanceTo(before)<1e-7);disposeCar(car);
});

test('bucket seat harness openings pass through both skins and curved edges are closed',()=>{
 const car=makeCar(config({seat:'bucket'}),false),back=get(car,'seat-back-0');car.updateMatrixWorld(true);
 const v=.81,width=.16+.045*Math.sin(v*Math.PI)-.02*v,point=new THREE.Vector3(width*.43,.04+v*.42,.4).applyMatrix4(back.matrixWorld);
 assert.equal(hits(back,point.toArray(),[0,0,-1]).length,0,'harness slot must stay open through front and back skins');
 const edgeV=.45,edgeWidth=.16+.045*Math.sin(edgeV*Math.PI)-.02*edgeV,edgeZ=-.165-edgeV*.075+.022*Math.sin(edgeV*Math.PI)+.072-.0175;
 const edgeRay=new THREE.Vector3(.5,.04+edgeV*.42,edgeZ).applyMatrix4(back.matrixWorld),hit=hits(back,edgeRay.toArray(),[-1,0,0])[0];assert(hit,'side return must close the curved upholstery');
 const local=back.worldToLocal(hit.point.clone());assert(Math.abs(local.x-edgeWidth)<.01,'edge must follow the shoulder curve');disposeCar(car);
});

test('new exterior, service, steering and cockpit assemblies isolate and restore',()=>{
 const car=makeCar(config({engine:'V8',aspiration:'twin',intercooler:true}),true);
 const ids=['fascia-front','fascia-rear','front-lamp-0','door-front-left-trim','greenhouse','bonnet','engine-accessories','alternator','starter','oil-filter','exhaust-shields','charge-circuit','wheel-tubs','service-equipment','wiring-loom','steering-rack','dashboard','instruments','steering-controls','restraints'];
 for(const id of ids){const g=get(car,id);let count=0;g.traverse(o=>{if(o.isMesh)count++;});assert(count>0,id);assert.equal(isolateComponent(car,id),g);setCarView(car,{});assert(car.userData.parts.every(p=>p.visible));}
 const inventory=componentInventory(car,'body');assert.equal(new Set(inventory.map(r=>r.id)).size,inventory.length,'component identifiers must be unique');
 animateCar(car,{...createState(),braking:.8,steer:.2,rpm:4500,speed:20},.1);assert.equal(car.userData.materials.rearLamp.emissiveIntensity,5);animateCar(car,{...createState(),braking:0},0);assert.equal(car.userData.materials.rearLamp.emissiveIntensity,1.3);disposeCar(car);
 const formula=makeCar(config({body:'formula'}),true);assert(!componentInventory(formula,'chassis').some(r=>r.id==='wheel-tubs'),'open wheels must not receive road-car tubs');disposeCar(formula);
});

test('front and rear glazing meet the actual double-bubble roof vertices',()=>{
 const car=makeCar(config(BASE_BUILDS[5].config),false);car.updateMatrixWorld(true);let roof;const glass=[];
 car.traverse(o=>{if(o.name==='Crowned roof skin')roof=o;if(['Curved windshield','Curved rear glass'].includes(o.name))glass.push(o);});assert(roof);assert.equal(glass.length,2);
 const l=car.userData.layout,rp=roof.geometry.attributes.position;
 for(const panel of glass){const gp=panel.geometry.attributes.position,z=panel.name==='Curved windshield'?l.roofFront:l.roofRear;let count=0;
  for(let i=0;i<rp.count;i++){if(Math.abs(rp.getZ(i)-z)>.00001)continue;let nearest=Infinity;for(let j=0;j<gp.count;j++)nearest=Math.min(nearest,Math.hypot(rp.getX(i)-gp.getX(j),rp.getY(i)-gp.getY(j),rp.getZ(i)-gp.getZ(j)));assert(nearest<.00001,'roof and glass must share their boundary');count++;}assert(count>=10);
 }
 disposeCar(car);
});
