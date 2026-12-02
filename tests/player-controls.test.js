import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {BASE_BUILDS} from '../src/platforms.js';
import {calculate,createState,stepVehicle} from '../src/physics.js';import {PlayerControls} from '../src/player-controls.js';import {VehicleScene} from '../src/scene.js';
const cfg=patch=>sanitizeConfig({...DEFAULT,...patch});
function advance(c,s,ctl,keys,seconds){const p=calculate(c);for(let i=0;i<Math.round(seconds*120);i++)stepVehicle(s,ctl.update(keys,s,c,p,1/120),c,p,1/120);return s;}
test('held brake stops without selecting reverse; a fresh press reverses and W brakes before driving forward',()=>{
 for(const drivingAssist of ['easy','direct']){const c=cfg({drivingAssist}),s={...createState(),speed:30,vz:30},ctl=new PlayerControls();advance(c,s,ctl,{KeyS:true},8);assert(Math.abs(s.speed)<.01);assert(ctl.output.noReverse);advance(c,s,ctl,{},.1);advance(c,s,ctl,{KeyS:true},2);assert(s.speed< -1);assert(!ctl.output.noReverse);const input=ctl.update({KeyW:true},s,c,calculate(c),1/120);assert.equal(input.gas,0);assert.equal(input.brake,1);advance(c,s,ctl,{KeyW:true},4);assert(s.speed>1);}
});
test('easy controls reduce alternating-key sideslip across every base, dry and wet, with useful turning response',()=>{
 for(const base of BASE_BUILDS)for(const weather of ['dry','wet']){
  const results=[];
  for(const drivingAssist of ['direct','easy']){const c=cfg({...base.config,weather,drivingAssist}),p=calculate(c),s={...createState(),speed:35,vz:35,tireTemp:85},ctl=new PlayerControls();let slip=0,heading=0;
   for(let i=0;i<960;i++){const t=i/120,keys=t<2?{KeyW:true,KeyA:true}:t<4?{KeyW:true,KeyD:true}:t<6?{}:{KeyW:true};stepVehicle(s,ctl.update(keys,s,c,p,1/120),c,p,1/120);const beta=Math.abs(Math.atan2(s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw),Math.max(4,s.speed)));slip=Math.max(slip,beta);heading=Math.max(heading,Math.abs(s.yaw));assert(Number.isFinite(s.speed));}results.push({slip,heading});
  }
  assert(results[1].slip<results[0].slip*.5,base.name+' '+weather);assert(results[1].slip<.09);assert(results[1].heading>.1,base.name+' still turns');
 }
});
test('straight acceleration is unchanged, direct steering is raw, and handbrake retains full steering authority',()=>{
 const easy=cfg({}),direct=cfg({drivingAssist:'direct'}),a=createState(),b=createState();advance(easy,a,new PlayerControls(),{KeyW:true},10);advance(direct,b,new PlayerControls(),{KeyW:true},10);assert.deepEqual(a,b);
 const ctl=new PlayerControls(),s={...createState(),speed:40,vz:40},p=calculate(easy);assert.equal(ctl.update({ArrowLeft:true},s,direct,p,1/120).steer,1);assert.equal(ctl.update({ArrowRight:true},s,direct,p,1/120).steer,-1);
 ctl.reset();for(let i=0;i<240;i++)ctl.update({ArrowLeft:true,Space:true},s,easy,p,1/120);assert(ctl.output.steer>.99);assert(ctl.output.handbrake);
});
test('wet and off-road inputs reduce steering, low-speed manoeuvring stays available and steering recentres',()=>{
 const p=calculate(DEFAULT),s={...createState(),speed:40,vz:40,downforce:0};
 function limit(c,surface='road',state=s){const ctl=new PlayerControls();for(let i=0;i<240;i++)ctl.update({KeyA:true},state,c,p,1/120,surface);return ctl;}
 const dry=limit(cfg({})),wet=limit(cfg({weather:'wet'})),grass=limit(cfg({}),'grass');assert(wet.output.steer<dry.output.steer);assert(grass.output.steer<dry.output.steer);
 const slow=limit(cfg({}),'road',{...createState(),speed:3,vz:3});assert(slow.output.steer>.99);for(let i=0;i<120;i++)slow.update({},createState(),DEFAULT,p,1/120);assert(Math.abs(slow.output.steer)<.001);
});
test('physics substeps keep assisted driving consistent at 30, 60 and 144 display Hz',()=>{
 const c=cfg({}),p=calculate(c);function run(hz){const s=createState(),ctl=new PlayerControls();for(let frame=0;frame<hz*8;frame++){let remain=1/hz;while(remain>1e-8){const dt=Math.min(remain,1/120);stepVehicle(s,ctl.update({KeyW:true,KeyA:frame>=hz*3&&frame<hz*5},s,c,p,dt),c,p,dt);remain-=dt;}}return s;}
 const a=run(30);for(const hz of [60,144]){const b=run(hz);assert(Math.hypot(a.x-b.x,a.z-b.z)<.5);assert(Math.abs(a.speed-b.speed)<.15);}
});
test('pause clears steering smoothing and reverse latch, old configs default to easy and explicit direct mode persists',()=>{
 const controls=new PlayerControls();controls.steer=1;controls.reverse=true;controls.brakeHeld=true;const scene=Object.create(VehicleScene.prototype);Object.assign(scene,{keys:{KeyS:true},playerControls:controls});scene.paused=true;assert.equal(controls.steer,0);assert.equal(controls.reverse,false);assert.deepEqual(scene.keys,{});
 assert.equal(sanitizeConfig({}).drivingAssist,'easy');assert.equal(sanitizeConfig({drivingAssist:'direct'}).drivingAssist,'direct');assert.equal(sanitizeConfig({drivingAssist:'invalid'}).drivingAssist,'easy');
});
