import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig,fieldDisabled} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {calculate,createState,stepVehicle} from '../src/physics.js';
import {createRoute,makeTrack,TRACKS} from '../src/tracks.js';
import {DragRun,DragSession} from '../src/drag-race.js';
import {resolveTrackBarrier} from '../src/vehicle-damage.js';
import {makeInspectionCar,disposeCar} from '../src/car.js';
const cfg=patch=>sanitizeConfig({...DEFAULT,...patch});
const angle=x=>Math.atan2(Math.sin(x),Math.cos(x));

test('route orientation is continuous across samples and the lap seam',()=>{
 for(const key of ['circuit','yas','monza','nordschleife']){
  const route=createRoute(key),step=route.length/route.samples.length;
  for(let i=0;i<route.samples.length;i+=17){const a=route.at(i*step-.0001),b=route.at(i*step+.0001);assert(Math.abs(angle(b.yaw-a.yaw))<.0003,key);assert(Math.abs(b.grade-a.grade)<.0003,key);assert(Math.abs(b.nx*b.nx+b.nz*b.nz-1)<1e-10);const n=route.nearest(b.x,b.z);assert(Math.abs(angle(n.yaw-b.yaw))<.002,key);}
 }
});
test('sideways and stationary car footprints cannot overlap a guardrail',()=>{
 const t=makeTrack('highway',false,true),c=cfg({length:5.2,width:2}),s=createState();s.x=14;s.yaw=Math.PI/2;s.vx=20;
 resolveTrackBarrier(s,c,t);assert(s.x+c.length/2<=15.5+1e-7);assert(s.damage>0);
 s.x=15;s.vx=0;const damage=s.damage;resolveTrackBarrier(s,c,t);assert(s.x+c.length/2<=15.5+1e-7);assert.equal(s.damage,damage);disposeCar(t.group);
});
test('drag venues honor every distance, lane extent, shutdown and signal state',()=>{
 for(const distance of [201.168,402.336,1000]){
  const c=cfg({track:'dragstrip',dragDistance:distance}),t=makeTrack(c.track,false,true,'mixed',c.dragDistance);
  assert.equal(t.length,distance);assert.equal(t.bounds.maxZ,distance+1000);assert(t.surfaceAt(-4,distance+900).road);assert(!t.surfaceAt(9,10).road);assert(!t.surfaceAt(-4,t.bounds.maxZ+1).road);
  t.dragVenue.update('green');let green=0,draws=0;t.group.traverse(o=>{if(!o.isMesh)return;draws++;assert(o.geometry.attributes.position.array.every(Number.isFinite));if(o.material.emissive?.getHex()===0x55f890)green++;});assert.equal(green,2);assert(draws<180);disposeCar(t.group);
 }
 assert.equal(cfg({dragDistance:999}).dragDistance,402.336);
});
test('drag split crossings interpolate ET, reaction and finish speed independent of frame rate',()=>{
 const run=new DragRun(402.336);run.advance({x:-4,z:-1,speed:10},{x:-4,z:1,speed:10},3.1,.2);assert(Math.abs(run.reaction-.2)<1e-9);
 run.advance({x:-4,z:1,speed:10},{x:-4,z:501,speed:60},3.3,10);
 assert(run.finish.valid);assert(Math.abs(run.finish.time-8.12672)<1e-8);assert(Math.abs(run.finish.speed-180.48096)<1e-7);assert.equal(run.splits.length,4);assert.equal(run.splits.at(-1).time,run.finish.time);
 const early=new DragRun();early.advance({x:-4,z:-1,speed:10},{x:-4,z:1,speed:10},2,.2);assert.equal(early.invalid,'부정 출발');assert(early.reaction<0);
 const cut=new DragRun();cut.advance({x:0,z:-1,speed:10},{x:0,z:10,speed:10},3,.2);assert.equal(cut.invalid,'레인 이탈');
});
test('two drag cars finish using vehicle physics, then the AI brakes and a new run resets',()=>{
 const c=cfg({track:'dragstrip',dragDistance:201.168}),drag=new DragSession(c),s=createState(),p=calculate(c);s.x=-4;s.z=-c.length/2-.25;
 for(let i=0;i<120*35;i++){const before={...s};stepVehicle(s,{gas:drag.time>=3.1&&!drag.player.finish,brake:!!drag.player.finish,noReverse:true},c,p,1/120);drag.update(1/120,s,before);}
 assert(drag.player.finish?.valid);assert(drag.opponent.finish?.valid);assert(drag.player.finish.time>4&&drag.player.finish.time<20);assert(drag.ai.speed<.1);assert(s.speed<.1);
 const next=new DragSession(c);assert.equal(next.player.finish,null);assert.equal(next.time,0);assert.equal(next.phase,'stage');
});
test('new equipment remains independently inspectable across engine positions and powertrains',()=>{
 const options={catchCan:true,fuelSystem:'regulated',brakeDucts:true,strutBrace:'triangulated',transCooler:true,coolantTank:'alloy',intakePlenum:'billet',airFilter:'cone',aspiration:'na'};
 for(const enginePosition of ['front','mid','rear']){
  const car=makeInspectionCar(cfg({...options,enginePosition}),'engine'),ids=new Set();car.traverse(o=>{if(o.userData.detail)ids.add(o.userData.detail.id);if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite));});
  for(const id of ['oil-catch-can-baffle','fuel-pressure-gauge','intake-filter-media','intake-plenum-seal'])assert(ids.has(id),id);disposeCar(car);
 }
 for(const [category,id]of [['chassis','strut-brace-tubes'],['cooling','coolant-level-tube'],['transmission','gearbox-cooler-lines'],['wheels','brake-duct-scoop-front-left']]){const car=makeInspectionCar(cfg(options),category);let found=false;car.traverse(o=>{found||=o.userData.detail?.id===id;if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite),category);});assert(found,id);disposeCar(car);}
 assert(fieldDisabled('catchCan',cfg({powertrain:'ev'})));assert(fieldDisabled('airFilter',cfg({aspiration:'turbo'})));assert(fieldDisabled('strutBrace',cfg({body:'formula'})));
});
test('brake ducts cool hot brakes and endurance tyres trade peak grip for life',()=>{
 function coast(patch){const c=cfg(patch),p=calculate(c),s={...createState(),speed:40,vz:40,brakeTemp:700,tireTemp:95};for(let i=0;i<1200;i++)stepVehicle(s,{},c,p,1/120);return s;}
 assert(coast({brakeDucts:true}).brakeTemp<coast({brakeDucts:false}).brakeTemp-30);
 assert(coast({tire:'endurance'}).tireWear<coast({tire:'slick'}).tireWear*.6);assert(calculate(cfg({tire:'endurance'})).grip<calculate(cfg({tire:'slick'})).grip);
 for(const tire of ['drag','endurance']){const s=coast({tire,weather:'wet'});assert(Number.isFinite(s.speed));}
 assert(BASE_BUILDS.length>=18);assert.equal(new Set(BASE_BUILDS.map(b=>b.id)).size,BASE_BUILDS.length);assert(TRACKS.dragstrip);
});

test('optional tower braces stay below every closed-body bonnet',()=>{
 for(const base of BASE_BUILDS.filter(b=>b.config.body!=='formula')){
  const car=makeInspectionCar(cfg({...base.config,strutBrace:'triangulated'}),'chassis'),l=car.userData.layout;car.updateMatrixWorld(true);
  car.traverse(g=>{if(g.userData.detail?.id!=='strut-brace')return;g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);assert(v.y<l.deckY(v.x,v.z)-.015,base.id+' brace clearance');}});});disposeCar(car);
 }
 assert(fieldDisabled('intakePlenum',cfg({aspiration:'super'})));
});
