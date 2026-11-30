import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS,BODY_PROFILES} from '../src/platforms.js';
import {calculate} from '../src/physics.js';
import {windResult,windStreamlines} from '../src/aerodynamics.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});
const near=(a,b)=>assert(Math.abs(a-b)<1e-8,`${a} / ${b}`);

test('wind forces share driving coefficients and obey speed squared, power cubed and yaw symmetry',()=>{
 for(const base of BASE_BUILDS){const c=config(base.config),a=windResult(c,100),b=windResult(c,200),p=calculate(c);
  near(b.downforce,p.downforce);near(b.drag,a.drag*4);near(b.downforce,a.downforce*4);near(b.power,a.power*8);near(b.frontLoad+b.rearLoad,b.downforce);
  assert.equal(windResult(c,0).drag,0);assert.equal(windResult(c,0).downforce,0);
  const left=windResult(c,200,-20),right=windResult(c,200,20);near(left.drag,right.drag);near(left.downforce,right.downforce);assert(right.drag>b.drag);
 }
});

test('aero adjustments change loads in the intended direction without non-finite results',()=>{
 const c=config({wing:'gt',wingAngle:4,splitter:0}),a=windResult(c),b=windResult({...c,wingAngle:24}),d=windResult({...c,splitter:24});
 assert(b.downforce>a.downforce);assert(b.drag>a.drag);assert(b.front<a.front);assert(d.downforce>a.downforce);assert(d.front>a.front);
 for(const yaw of [-30,0,30])for(const speed of [0,20,200,400]){const r=windResult(c,speed,yaw);assert(Object.values(r).every(Number.isFinite));assert(r.front>0&&r.front<1);}
});

test('every body generates bounded reusable flow buffers and meaningful underfloor changes',()=>{
 for(const body of Object.keys(BODY_PROFILES))for(const view of ['side','top']){
  const f=windStreamlines(config({body}),{view,yaw:20});assert(f.paths.length>=30);assert(f.start>f.end);
  for(const p of f.paths){assert(p instanceof Float32Array);assert.equal(p.length,448);assert(p.every(Number.isFinite));for(let i=4;i<p.length;i+=4)assert(p[i]<p[i-4]);}
 }
 const a=windStreamlines(config({flatFloor:false,diffuser:0})),b=windStreamlines(config({flatFloor:true,diffuser:4}));
 assert(b.paths[0][56*4+2]>a.paths[0][56*4+2]);assert.notDeepEqual(a.paths[0],b.paths[0]);
});
