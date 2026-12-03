import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,CATEGORIES,sanitizeConfig} from '../src/config.js';
import {calculate,createState,stepVehicle,updateThermalFailure} from '../src/physics.js';
import {PART_GUIDE} from '../src/guides.js';
import {getRecommendations} from '../src/recommendations.js';
import {createRoute,makeTrack,TRACKS} from '../src/tracks.js';
import {advanceProgress,RaceSession} from '../src/race.js';
import {VehicleEffects} from '../src/effects.js';
import {disposeCar,makeCar} from '../src/car.js';
const config=patch=>sanitizeConfig({...DEFAULT,...patch});
const fields=CATEGORIES.flatMap(c=>c.fields);

test('every offered part has a specific guide and valid performance values',()=>{
 for(const f of fields){assert(PART_GUIDE[f.key]?.length>15,f.key);
  for(const [value] of f.options||[]){const c=config({[f.key]:value}),stats=calculate(c);assert.equal(c[f.key],value,f.key);for(const [k,v] of Object.entries(stats))if(typeof v==='number')assert(Number.isFinite(v)&&v>=0,`${f.key}=${value}: ${k}`);}
 }
 assert(fields.length>=80);assert(fields.find(f=>f.key==='body').options.length>=11);
});
test('v1 saved designs migrate and invalid new options fall back safely',()=>{
 const old={name:'MY V1',engine:'V12',material:'carbon',body:'gt'};const c=sanitizeConfig(old);
 assert.equal(c.name,'MY V1');assert.equal(c.engine,'V12');assert.equal(c.radiatorCore,DEFAULT.radiatorCore);
 const bad=sanitizeConfig({raceLaps:500,opponents:-30,quality:'unknown',motorType:'wrong'});
 assert.equal(bad.raceLaps,10);assert.equal(bad.opponents,1);assert.equal(bad.quality,DEFAULT.quality);assert.equal(bad.motorType,DEFAULT.motorType);
});
test('cooling advice improves the deficient design without changing output',()=>{
 for(const powertrain of ['ice','hybrid','ev']){const c=config({powertrain,displacement:8,engine:'W16',aspiration:'quad',boost:2,radiator:1,radiatorCore:'single',duct:10,fan:false,motorPower:900});const tip=getRecommendations(c).find(t=>t.id==='cooling');assert(tip,powertrain);const changed=config({...c,...tip.patch});assert(calculate(changed).cooling>calculate(c).cooling);assert.equal(calculate(changed).hp,calculate(c).hp);if(powertrain==='ev')assert.equal(changed.oilCooler,false);}
});
test('wet tyre and pressure advice measurably improve the relevant grip',()=>{
 const c=config({weather:'wet',tire:'slick',tirePressure:3.3}),tips=getRecommendations(c);assert(tips.find(t=>t.id==='wet'));const patch=tips.find(t=>t.id==='pressure').patch;assert(calculate(config({...c,...patch})).grip>calculate(c).grip);
 assert(!getRecommendations(config({powertrain:'ice',motorPower:900,battery:8})).some(t=>t.id==='battery'));
});
test('persistent extreme overheating progresses through smoke, fire and explosion',()=>{
 const s=createState();s.temp=120;updateThermalFailure(s,.1);assert.equal(s.thermalStage,'smoke');s.temp=151;
 for(let i=0;i<1200;i++)updateThermalFailure(s,1/60);
 assert(s.exploded);assert.equal(s.thermalStage,'exploded');assert.equal(s.damage,100);
 const c=config({powertrain:'ice'}),p=calculate(c);for(let i=0;i<180;i++)stepVehicle(s,{gas:true},c,p,1/60);assert(Math.abs(s.speed)<.001);
 const reset=createState();assert(!reset.exploded);assert.equal(reset.thermalStage,'normal');assert.equal(reset.damage,0);
});
test('cooling before sustained heat damage prevents ignition',()=>{
 const s=createState();s.temp=140;for(let i=0;i<240;i++)updateThermalFailure(s,1/60);assert(!s.exploded);s.temp=95;
 for(let i=0;i<400;i++)updateThermalFailure(s,1/60);assert.equal(s.thermalStage,'normal');assert.equal(s.thermalStress,0);
});
test('overheating can arise from driving an undercooled high-power build',()=>{
 const c=config({powertrain:'ice',engine:'W16',displacement:8,aspiration:'quad',boost:2,radiator:1,radiatorCore:'single',duct:10,fan:false,oilCooler:false}),p=calculate(c),s=createState();
 // Allow five minutes: improved driveline efficiency reduces heat at the
 // rev-limited terminal speed, but cannot make inadequate cooling safe.
 for(let i=0;i<120*300&&!s.exploded;i++)stepVehicle(s,{gas:true},c,p,1/120);
 assert(s.exploded,'an extreme build should trigger the game failure sequence under sustained load');
});
test('smoke, tyre marks and explosion effects stay within their memory budget',()=>{
 for(const low of [false,true]){const scene=new THREE.Scene(),fx=new VehicleEffects(scene,low),s={...createState(),speed:40,slip:1};
 for(let i=0;i<2000;i++){s.x=i*.2;s.elapsed=i/60;fx.update(1/60,s,DEFAULT,0);}
 assert(fx.particles.length>0);assert(fx.marks.some(m=>m.visible));s.exploded=true;s.thermalStage='exploded';
 for(let i=0;i<1000;i++)fx.update(1/60,s,DEFAULT,0);
 assert(fx.particles.length+fx.pool.length<=(low?70:200));assert(fx.burst);fx.reset();assert.equal(fx.particles.length,0);assert(fx.marks.every(m=>!m.visible));assert(!fx.burst);disposeCar(fx.group);}
});
test('real circuit routes are closed, finite and match official lap distances within one metre',()=>{
 for(const key of ['yas','monza','nordschleife']){const route=createRoute(key);assert(route.closed);assert(Math.abs(route.length-TRACKS[key].length)<1);assert.equal(route.source.elevationResolution,90);
  const start=route.at(0),end=route.at(route.length);assert(Math.hypot(start.x-end.x,start.z-end.z)<.001);
  for(let i=0;i<300;i++){const p=route.at(route.length*i/300),n=route.nearest(p.x,p.z);assert(n.distance<.02,key);assert(n.road);for(const k of ['x','y','z','yaw','grade'])assert(Number.isFinite(p[k]),key+k);}
 }
});
test('track geometry has finite normals and batched kerbs on both sides',()=>{
 const t=makeTrack('nordschleife',false,true);let meshes=0,upward=0;
 t.group.traverse(o=>{if(!o.isMesh)return;meshes++;const p=o.geometry.attributes.position;for(const v of p.array)assert(Number.isFinite(v));if(o.geometry.attributes.color){const normals=o.geometry.attributes.normal;for(let i=0;i<normals.count;i++){assert(normals.getY(i)>0);upward++;}}});
 assert(upward>100);assert(meshes<900,'long track should not allocate thousands of kerb draw calls');disposeCar(t.group);
});
test('straight road remains navigable beyond either end of its reusable scene window',()=>{
 const route=createRoute('highway');assert.equal(route.length,Infinity);assert(!route.closed);
 for(const d of [-1e8,-10000,0,10000,1e8]){const p=route.at(d),n=route.nearest(p.x,p.z);assert.equal(p.z,d);assert(n.road);assert.equal(n.s,d);}
 const t=makeTrack('highway');t.update(1e7);assert(t.nearest(0,1e7).road);assert(t.group.children.some(o=>o.userData.endless&&Math.abs(o.position.z-1e7)<200));disposeCar(t.group);
});
test('lap gates reject reverse start-line crossing, teleportation and skipped sectors',()=>{
 const p={lastS:0,distance:0};advanceProgress(p,1590,1600,15);assert.equal(p.laps,0);advanceProgress(p,0,1600,15);assert.equal(p.laps,0);
 advanceProgress(p,1000,1600,15);advanceProgress(p,1595,1600,15);advanceProgress(p,2,1600,15);assert.equal(p.laps,0);
 const valid={lastS:0,distance:0};for(let d=5;d<=1600;d+=5)advanceProgress(valid,d%1600,1600,15,true);assert.equal(valid.laps,1);
 const cut={lastS:0,distance:0};for(let d=5;d<=1600;d+=5)advanceProgress(cut,d%1600,1600,15,d<100||d>220);assert.equal(cut.laps,0);
});
test('player and seven AI cars can finish all named circuits and stop at a result',()=>{
 for(const key of ['yas','monza','nordschleife']){const route=createRoute(key),c=config({track:key,raceLaps:1,opponents:7}),p=calculate(c),race=new RaceSession(route,c,p);let d=0;const s=createState();
 for(let i=0;i<Math.ceil(route.length/3)+100&&!race.finish;i++){if(race.countdown<=0)d+=3;s.speed=30;const pos=route.at(d);race.update(.1,s,{...pos,s:pos.s,road:true,signed:0});}
 assert(race.finish,key);assert.equal(race.player.laps,1);assert(race.finish.position>=1&&race.finish.position<=8);const time=race.time;race.update(.1,s,{s:0,road:true});assert.equal(race.time,time);
 const bots=new RaceSession(route,c,p);for(let i=0;i<20000&&!bots.bots.every(b=>b.finished!==null);i++)bots.update(.1,{...s,speed:0},{s:0,road:true,signed:5});
 assert(bots.bots.every(b=>b.finished!==null),key);for(const b of bots.bots)assert.equal(b.distance,route.length);
 }
});
test('extreme supported dimensions build finite body panels and wheel geometry',()=>{
 for(const body of ['formula','prototype','suv','pickup'])for(const upper of [false,true]){const dimensions=Object.fromEntries(fields.filter(f=>f.type==='range').map(f=>[f.key,upper?f.max:f.min]));const c=config({...dimensions,body,engine:'W16',aspiration:'quad',finish:'carbon',trimMaterial:'carbon'}),car=makeCar(c,true);car.traverse(o=>{if(o.isMesh)for(const v of o.geometry.attributes.position.array)assert(Number.isFinite(v),body);});disposeCar(car);}
});
