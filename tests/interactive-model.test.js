import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT,CATEGORIES,sanitizeConfig} from '../src/config.js';
import {makeCar,setCarView,disposeCar,animateCar} from '../src/car.js';
import {makeTrafficCar,animateTraffic} from '../src/traffic.js';
import {createState} from '../src/physics.js';
import {partInventory} from '../src/part-info.js';
const config=p=>sanitizeConfig({...DEFAULT,...p});
test('steering, gauges, pedals and pulleys retain their pivots through batching',()=>{
 const car=makeCar(DEFAULT,true),rig=car.userData.rig;
 assert(rig.steering.parent);assert.equal(rig.needles.length,2);assert(rig.needles.every(n=>n.parent));assert(rig.pedals.every(p=>p.parent));assert(rig.pulleys.length>0);
 const positions=[rig.steering,...rig.needles,...rig.pedals,...rig.pulleys].map(p=>p.position.clone());
 const s={...createState(),speed:40,rpm:5000,steer:.2,throttle:1,braking:.8,brakeTemp:900};animateCar(car,s,.1);
 assert(rig.steering.rotation.z<0);assert.notEqual(rig.needles[0].rotation.z,rig.needles[1].rotation.z);assert(rig.pedals.every(p=>p.rotation.x<-.3));assert(car.userData.materials.disc.emissiveIntensity>0);
 [rig.steering,...rig.needles,...rig.pedals,...rig.pulleys].forEach((p,i)=>assert(p.position.equals(positions[i])));assert(car.userData.wheels.every(w=>w.spin.rotation.x>0));disposeCar(car);
 const formula=makeCar(config({body:'formula'}),true);assert(formula.userData.rig.steering.parent);disposeCar(formula);
});
test('part isolation restores every assembly and hides empty combustion groups for EV',()=>{
 const car=makeCar(DEFAULT,true);for(const part of partInventory(car)){setCarView(car,{isolate:part.id});assert(car.userData.parts.every(p=>p.visible===(p.userData.category===part.id)));}setCarView(car,{});assert(car.userData.parts.every(p=>p.visible));disposeCar(car);
 const ev=makeCar(config({powertrain:'ev'}),true);assert(!partInventory(ev).some(p=>p.id==='engine'));assert(partInventory(ev).some(p=>p.id==='electric'));disposeCar(ev);
});
test('all traffic silhouettes stay finite and inexpensive with working wheel animations',()=>{
 for(const [body]of CATEGORIES.find(c=>c.id==='body').fields.find(f=>f.key==='body').options){const car=makeTrafficCar(config({body}));let triangles=0,draws=0;car.traverse(o=>{if(!o.isMesh)return;draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v));});assert(triangles<7000,body);assert(draws<25,body);animateTraffic(car,30,.2,.1);assert(car.userData.trafficWheels.every(w=>w.spin.rotation.x>0));assert(car.userData.trafficWheels.filter(w=>w.front).every(w=>w.pivot.rotation.y===.2));disposeCar(car);}
 const ghost=makeTrafficCar(DEFAULT,'#ffffff',true);ghost.traverse(o=>{if(o.isMesh){assert(o.material.transparent);assert(!o.material.depthWrite);assert(!o.castShadow);}});disposeCar(ghost);
});
