import test from 'node:test';import assert from 'node:assert/strict';
import {FrameLoop} from '../src/frame-loop.js';import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {drivingScene} from './support/driving-scene.js';
function run(hz,weather='dry',countdown=0){
 const scene=drivingScene(sanitizeConfig({...DEFAULT,weather}));scene.race.countdown=countdown;
 const loop=new FrameLoop((now,dt)=>{const time=now/1000-dt+1e-7;scene.keys={KeyW:time<6,KeyA:time>=2&&time<4,KeyS:time>=6};scene.drive(dt);return true;},{request:()=>1,cancel(){}});
 for(let i=0;i<=hz*8;i++)loop.run(i/hz*1000);return scene;
}
test('real driving advances at full simulation rate from 2 to 144 FPS, including a partial countdown frame',()=>{
 for(const weather of ['dry','wet'])for(const countdown of [0,1.25]){const baseline=run(120,weather,countdown);
  for(const hz of [2,5,15,30,60,144]){const scene=run(hz,weather,countdown),s=scene.s;
   assert(Math.abs(s.elapsed-(8-countdown))<1e-6,`${hz} FPS elapsed ${s.elapsed}`);assert(Math.abs(scene.race.time-s.elapsed)<1e-6);
   assert(Math.hypot(s.x-baseline.s.x,s.z-baseline.s.z)<.4,`${hz} FPS position`);assert(Math.abs(s.speed-baseline.s.speed)<.2);
  }
 }
});
test('long stalls stay bounded and idle/background resume never catches up missed minutes',()=>{
 const steps=[],loop=new FrameLoop((now,dt)=>{steps.push(dt);return true;},{request:()=>1,cancel(){}});
 loop.run(0);loop.run(2000);assert.equal(steps.at(-1),.5);loop.run(2100);assert(Math.abs(steps.at(-1)-.1)<1e-8);
 loop.stop();loop.run(60000);assert.equal(steps.at(-1),0);loop.run(59999);assert.equal(steps.at(-1),0);
});
test('a destroyed vehicle cannot drive backwards and its brake still stops residual motion',()=>{
 const scene=drivingScene(sanitizeConfig({...DEFAULT,powertrain:'ice'}));scene.s.exploded=true;scene.s.thermalStage='exploded';scene.breakupExploded=true;scene.car.userData.burned=true;
 scene.keys={KeyS:true};for(let i=0;i<240;i++)scene.drive(1/120);assert(Math.abs(scene.s.speed)<.001);
 scene.s.vz=scene.s.speed=10;scene.keys={};scene.drive(1/120);scene.keys={KeyS:true};for(let i=0;i<240;i++)scene.drive(1/120);assert(Math.abs(scene.s.speed)<.001);
});
