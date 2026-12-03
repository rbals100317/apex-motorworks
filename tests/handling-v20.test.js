import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {BASE_BUILDS} from '../src/platforms.js';
import {calculate,createState,stepVehicle} from '../src/physics.js';import {PlayerControls} from '../src/player-controls.js';
const models=[{name:'APEX 01',config:{}},...BASE_BUILDS];
const cfg=patch=>sanitizeConfig({...DEFAULT,...patch});
const beta=s=>Math.abs(Math.atan2(s.vx*Math.cos(s.yaw)-s.vz*Math.sin(s.yaw),Math.max(4,Math.abs(s.speed))));
test('all 19 bases stay controllable when braking mid-corner on dry and wet roads',()=>{
 for(const base of models)for(const weather of ['dry','wet']){
  const c=cfg({...base.config,weather,gearbox:'auto'}),p=calculate(c),s={...createState(),speed:30,vz:30,tireTemp:85},ctl=new PlayerControls();let peak=0,tail=0,turn=0;
  for(let i=0;i<720;i++){const t=i/120,keys={KeyA:t<3,KeyS:t>=1&&t<2,KeyW:t<1||t>=3};stepVehicle(s,ctl.update(keys,s,c,p,1/120),c,p,1/120);peak=Math.max(peak,beta(s));if(t>3)tail=Math.max(tail,beta(s));turn=Math.max(turn,Math.abs(s.yaw));assert(Number.isFinite(s.speed));}
  assert(peak<7*Math.PI/180,`${base.name} ${weather} peak ${peak}`);assert(tail<5*Math.PI/180);assert(turn>.2,'steering must still turn the vehicle');assert(s.speed>10);
 }
});
test('easy controls recover a disturbed car without input while hardware switches remain respected',()=>{
 for(const base of models){const c=cfg(base.config),p=calculate(c),s={...createState(),speed:30,vz:30,vx:8,yawRate:.6,tireTemp:85},ctl=new PlayerControls();
  for(let i=0;i<480;i++)stepVehicle(s,ctl.update({},s,c,p,1/120),c,p,1/120);
  assert(beta(s)<.01,base.name);assert(Math.hypot(s.vx,s.vz)<Math.hypot(30,8));
 }
 const c=cfg({tcs:false,abs:false,esc:false,drivingAssist:'direct'}),p=calculate(c),s={...createState(),speed:30,vz:30},ctl=new PlayerControls();
 for(let i=0;i<240;i++){stepVehicle(s,ctl.update({KeyW:i<120,KeyS:i>=120,KeyA:true},s,c,p,1/120),c,p,1/120);assert(!s.tcsActive&&!s.absActive&&!s.escActive);}
});
test('ICE, hybrid, EV and open-wheel acceleration improves on v19 without instant launch',()=>{
 const oldTimes={'APEX 01':3.892,'ROSSO T8':5.092,'SORA 2':7.467,'NORD AV':3.792,'VECTOR E':3.717,'SPRINT F3':4.075};
 for(const [name,before]of Object.entries(oldTimes)){const c=cfg({...models.find(m=>m.name===name).config,gearbox:'auto'}),p=calculate(c),s=createState();for(let i=0;i<1200;i++)stepVehicle(s,{gas:1},c,p,1/120);assert(s.zeroTime>2,name);assert(s.zeroTime<before*.95,name+' launch improvement');assert(s.speed*3.6<440,name+' bounded ten-second speed');}
});
