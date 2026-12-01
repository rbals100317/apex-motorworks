import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {makeCar,disposeCar} from '../src/car.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {calculate,createState,stepVehicle} from '../src/physics.js';
import {componentInventory} from '../src/part-info.js';
import {VehicleBreakup} from '../src/vehicle-breakup.js';
import {compileCarRender,invalidateCarRender,renderStats} from '../src/render-batches.js';
import {visibleModelBounds} from '../src/inspection-framing.js';
import {deformBody} from '../src/vehicle-damage.js';
import {aeroForces} from '../src/driving-forces.js';

const state=(zone='front',severity=.8)=>({...createState(),impactZone:zone,impactSeverity:severity,impactVelocity:{x:0,z:28},impactNormal:{x:0,z:-1},damageZones:{front:zone==='front'?severity:0,rear:zone==='rear'?severity:0,left:zone==='left'?severity:0,right:zone==='right'?severity:0}});
test('breakup detaches actual damaged panels at their world positions and preserves the remaining GPU batches',()=>{
 const car=makeCar(DEFAULT,true),world=new THREE.Scene();world.add(car);car.position.set(12,.7,-8);car.rotation.y=.8;compileCarRender(car);
 assert(invalidateCarRender(car));deformBody(car,{front:.8,rear:0,left:0,right:0});
 const source=componentInventory(car,'body').find(r=>r.id==='fascia-front').object,before=visibleModelBounds(source),system=new VehicleBreakup(world,true),s=state();s.x=12;s.z=-8;s.yaw=.8;
 const names=system.impact(car,s);assert(names.length>=2);assert(!source.visible);assert(source.userData.detached);assert(car.userData.damaged);assert(s.detachedParts>=2);
 const piece=system.pieces.find(p=>p.id==='fascia-front'),after=visibleModelBounds(piece.group);assert(before.min.distanceTo(after.min)<1e-6);assert(before.max.distanceTo(after.max)<1e-6);
 const borrowed=new Set();source.traverse(o=>{if(o.isMesh)borrowed.add(o.geometry);});let disposed=0;for(const g of borrowed)g.addEventListener('dispose',()=>disposed++);
 compileCarRender(car);assert(car.userData.renderBatches.enabled);assert(!source.visible);assert([...car.userData.renderBatches.sources.keys()].every(o=>{for(let p=o;p;p=p.parent)if(p===source)return false;return true;}));assert(renderStats(car).calls<240);
 system.clear();assert.equal(disposed,0,'detached copies do not dispose vehicle-owned surfaces');assert.equal(system.pieces.length,0);disposeCar(car);
});

test('impact zone and severity select panels, mirrors and formula wings without repeated or unlimited fragments',()=>{
 const c=sanitizeConfig({...DEFAULT,body:'formula'}),car=makeCar(c,true),world=new THREE.Scene();world.add(car);const system=new VehicleBreakup(world,true);
 assert.equal(system.impact(car,state('front',.05)).length,0);assert(system.impact(car,state('front',.8)).length>=2);assert(system.pieces.some(p=>p.id==='formula-front-wing'));assert(!system.pieces.some(p=>p.id==='rear-wing-break'));
 const rear=state('rear',.8);system.impact(car,rear);assert(system.pieces.some(p=>p.id==='rear-wing-break'));assert(rear.aeroDamage.rear>0);assert.equal(system.impact(car,rear).length,0);
 for(const zone of ['left','right'])system.impact(car,state(zone,.8));assert(system.pieces.length<=6);assert(system.pieces.every(p=>p.group.parent===world));system.clear();disposeCar(car);
});

test('detached parts fall, rebound from a crash wall, settle on the ground and expire within a bounded lifetime',()=>{
 const car=makeCar(DEFAULT,true),world=new THREE.Scene();world.add(car);const system=new VehicleBreakup(world,true),s=state();system.impact(car,s);
 const p=system.pieces[0],wall={x:0,z:6,w:30,d:1,h:5,broken:false};p.group.position.set(0,2,0);p.v.set(0,0,30);p.omega.set(0,0,0);
 const track={nearest:()=>({y:0}),crashCourse:{obstacles:[wall]}};let bounced=false;
 for(let i=0;i<120;i++){system.update(1/60,track,s);bounced||=p.v.z<0;assert(p.group.position.z<wall.z);assert(p.group.position.y>=system.supportHeight(p)-1e-6);}
 assert(bounced);for(let i=0;i<480;i++)system.update(1/60,track,s);assert(p.sleeping);assert(p.v.length()<.12);
 for(let i=0;i<660;i++)system.update(1/60,track,s);assert.equal(system.pieces.length,0);assert.equal(p.group.parent,null);disposeCar(car);
});

test('engine destruction launches its cover once and R-state restoration clears lost aerodynamic load',()=>{
 const car=makeCar(DEFAULT,true),world=new THREE.Scene();world.add(car);const system=new VehicleBreakup(world,false),s=state('rear');const labels=system.impact(car,s,{explosion:true});assert(labels.length>0);assert(system.pieces.some(p=>p.id==='rear-deck'));assert.equal(system.impact(car,s,{explosion:true}).length,0);
 const c={...DEFAULT,activeAero:false},p=calculate(c),intact=aeroForces(c,p,55,0,0),broken=aeroForces(c,p,55,0,0,{rear:.62,drag:.05});assert(broken.rear<intact.rear*.4);assert.equal(broken.front,intact.front);assert(broken.drag>intact.drag);
 const a={...createState(),speed:55,vz:55},b={...createState(),speed:55,vz:55,aeroDamage:{front:0,rear:.62,drag:.05}};stepVehicle(a,{},c,p,.01,'road');stepVehicle(b,{},c,p,.01,'road');assert(b.downforce<a.downforce);assert(b.rearLoad<a.rearLoad);
 assert.deepEqual(createState().aeroDamage,{front:0,rear:0,drag:0});assert.equal(createState().detachedParts,0);system.clear();disposeCar(car);
});
