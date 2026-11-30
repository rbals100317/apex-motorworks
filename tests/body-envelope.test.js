import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS,BODY_PROFILES} from '../src/platforms.js';
import {vehicleLayout} from '../src/vehicle-layout.js';
import {makeCar,disposeCar} from '../src/car.js';
import {fasciaMap} from '../src/exterior-fascia.js';
import {lowerFasciaPoint} from '../src/lower-body.js';
import {underbodyPoint,lowerSidePoint,lowerBodySpans,wheelHouseInner,wheelHousePoint,floorHalfWidth,diffuserLift} from '../src/body-envelope.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});
const cases=[...BASE_BUILDS.map(b=>[b.id,b.config]),...Object.keys(BODY_PROFILES).filter(b=>b!=='formula').map(body=>[body,{body}]),['low wedge',{body:'wedge',rideHeight:6,roofHeight:.35,length:3.8,width:1.7,diffuser:4}]];
const near=(a,b,tol=1e-7)=>assert(Math.hypot(...a.map((x,i)=>x-b[i]))<tol,`${a} / ${b}`);
const detail=(car,id)=>{let found;car.traverse(o=>{if(o.userData.detail?.id===id)found=o;});assert(found,id);return found;};
const ray=(obj,a,b)=>new THREE.Raycaster(new THREE.Vector3(...a),new THREE.Vector3(...b)).intersectObject(obj,true);

test('lower bumper and rocker returns join the painted skin to the undertray across all bodies',()=>{
 for(const [name,c]of cases){const l=vehicleLayout(config(c));
  for(const front of [true,false])for(const q of [-1,-.8,-.4,0,.4,.8,1]){
   near(lowerFasciaPoint(l,front,q,0),fasciaMap(l,front)(q,0));
   near(lowerFasciaPoint(l,front,q,1),underbodyPoint(l,q,front?l.L:-l.L));
  }
  for(const side of [-1,1])for(const [a,b]of lowerBodySpans(l))for(const t of [0,.15,.5,.85,1]){
   const z=a+(b-a)*t;near(lowerSidePoint(l,z,0,side),l.sidePoint(z,0,side));
   const at=lowerSidePoint(l,z,1,side),floor=underbodyPoint(l,side,z);near(at,floor);
  }
  for(const wz of [-l.wb/2,l.wb/2])for(const sign of [-1,1]){
   const z=wz+sign*l.archReach,epsilon=1e-5;
   assert(Math.abs(l.archBottom(z+epsilon)-l.archBottom(z-epsilon))<.00001,name+' arch end continuity');
  }
 }
});

test('actual lower-body geometry closes the previously open strip even with the optional floor off',()=>{
 for(const base of [BASE_BUILDS[0],BASE_BUILDS[2]]){
  const car=makeCar(config({...base.config,flatFloor:false}),true),l=car.userData.layout,g=detail(car,'lower-body-shell');car.updateMatrixWorld(true);
  for(const side of [-1,1])for(const [a,b]of lowerBodySpans(l)){
   const z=(a+b)/2,p=lowerSidePoint(l,z,.5,side),hits=ray(g,[side*(l.W+.4),p[1],p[2]],[-side,0,0]);assert(hits.length,base.id+' lower side gap');
  }
  for(const front of [true,false])for(const q of [-.7,0,.7]){
   const p=lowerFasciaPoint(l,front,q,.5),sign=front?1:-1;
   assert(ray(g,[p[0],p[1],sign*(l.L+.4)],[0,0,-sign]).length,base.id+' lower bumper gap');
  }
  disposeCar(car);
 }
});

test('wheel houses block cabin sightlines to tyres and suspension with covered ends and roofs',()=>{
 for(const base of [BASE_BUILDS[0],BASE_BUILDS[2],BASE_BUILDS[7]]){
  const car=makeCar(config(base.config),true),l=car.userData.layout;car.updateMatrixWorld(true);
  for(const side of [-1,1])for(const wz of [-l.wb/2,l.wb/2]){
   const name='wheel-house-'+(wz>0?'front':'rear')+(side<0?'-left':'-right'),house=detail(car,name);
   for(const dz of [-.16,0,.16]){
    const z=wz+dz,cap=wheelHousePoint(l,wz,side,z,0),y=(l.floor+cap[1])*.5;
    assert(ray(house,[0,y,cap[2]],[side,0,0]).length,name+' opaque cabin wall');
   }
   const cap=wheelHousePoint(l,wz,side,wz,.4);assert(ray(house,[cap[0],l.roof+.4,cap[2]],[0,-1,0]).length,name+' roof');
   assert(cap[1]<l.deckY(cap[0],wz),name+' remains below exterior');
   for(const end of [-1,1]){const p=wheelHousePoint(l,wz,side,wz+end*l.archReach,.5);assert(ray(house,[p[0],l.floor+.025,p[2]+end*.2],[0,0,-end]).length,name+' splash shield');}
  }
  const trim=detail(car,'wheelhouse-cabin-trim');assert(trim.children.length>=2);
  if(base.id===BASE_BUILDS[0].id){const bench=detail(car,'rear-seating');for(const seat of bench.userData.seats)assert(Math.abs(seat.x)+seat.w*.5<wheelHouseInner(l),'seat clears inner wheel house');}
  disposeCar(car);
 }
});

test('rear exhaust canisters, bands and outlet pipes clear the highest diffuser ramp',()=>{
 for(const base of [BASE_BUILDS[0],BASE_BUILDS[2],BASE_BUILDS[7]]){
  const car=makeCar(config({...base.config,diffuser:3}),true),l=car.userData.layout,exhaust=detail(car,'exhaust'),p=new THREE.Vector3();car.updateMatrixWorld(true);let samples=0;
  exhaust.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){
   p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);if(p.z<=-l.L||p.z>-l.L+.58||Math.abs(p.x)>floorHalfWidth(l,p.z))continue;
   const floor=l.floor+.005+diffuserLift(l,p.x/floorHalfWidth(l,p.z),p.z);assert(p.y>floor+.004,base.id+' exhaust pierces diffuser');samples++;
  }});assert(samples>100);disposeCar(car);
 }
});
