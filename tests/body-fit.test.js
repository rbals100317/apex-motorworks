import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS,BODY_PROFILES} from '../src/platforms.js';
import {makeCar,disposeCar,setCarView} from '../src/car.js';
import {vehicleLayout} from '../src/vehicle-layout.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});
const get=(car,id)=>{let found;car.traverse(o=>{if(o.userData.detail?.id===id)found=o;});assert(found,id);return found;};
const ray=(object,origin,direction)=>new THREE.Raycaster(new THREE.Vector3(...origin),new THREE.Vector3(...direction)).intersectObject(object,true);

test('radiator brackets, filler neck and core fit below the bonnet across every body and base',()=>{
 const cases=[...BASE_BUILDS.map(b=>[b.id,b.config]),...Object.keys(BODY_PROFILES).filter(b=>b!=='formula').map(body=>[body,{body,radiator:4,radiatorCore:'triple'}]),['low wedge',{body:'wedge',rideHeight:6,roofHeight:.35,radiator:4,length:3.8,width:1.7}]];
 for(const [name,c]of cases){const car=makeCar(config(c),true),l=car.userData.layout,rad=get(car,'radiator'),p=new THREE.Vector3();car.updateMatrixWorld(true);rad.traverse(o=>{if(!o.isMesh)return;const pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){p.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld);assert(p.y<l.deckY(p.x,p.z)-.018,name+' bonnet clearance');assert(p.y>l.floor+.012,name+' floor clearance');}});disposeCar(car);}
});

test('rear cabin has a closed deck, bulkhead and a body-appropriate interior',()=>{
 for(const [base,kind]of [[BASE_BUILDS[0],'seating'],[BASE_BUILDS[2],'service'],[BASE_BUILDS[3],'storage'],[BASE_BUILDS[7],'seating'],[{config:{body:'prototype',enginePosition:'mid'}},'service']]){
  const car=makeCar(config(base.config),true),g=get(car,'rear-compartment'),d=g.userData.rearCabin,l=car.userData.layout;assert.equal(d.kind,kind);car.updateMatrixWorld(true);
  const z=(d.front+d.rear)*.5;for(const q of [-.8,-.2,.2,.8])assert(ray(g,[q*d.half,l.roof+.5,z],[0,-1,0]).length,'continuous rear deck');
  assert(ray(g,[0,(l.floor+d.deckY)*.5,d.front+.1],[0,0,-1]).length,'closed front bulkhead');
  const shell=get(car,'cabin-envelope');for(const side of [-1,1]){const y=(l.floor+l.belt)*.5;assert(ray(shell,[0,y,l.frontBase+.1],[0,0,-1]).length);assert(ray(shell,[0,y,l.rearBase-.1],[0,0,1]).length);}
  setCarView(car,{open:true});assert(g.visible);disposeCar(car);
 }
});

test('side glazing shares windshield and roof edges for all body profiles',()=>{
 for(const body of Object.keys(BODY_PROFILES).filter(k=>k!=='formula')){const l=vehicleLayout(config({body}));for(const side of [-1,1])for(const [z,p]of [[l.frontBase,l.glassPoint(true,side>0?1:0,0)],[l.roofFront,l.roofPoint(l.roofFront,side>0?1:0)],[l.roofRear,l.roofPoint(l.roofRear,side>0?1:0)],[l.rearBase,l.glassPoint(false,side>0?1:0,0)]])assert(new THREE.Vector3(...l.sideGlassPoint(z,1,side)).distanceTo(new THREE.Vector3(...p))<1e-8,body);}
});

test('prototype fender louvers are curved inserts in real apertures',()=>{
 const car=makeCar(config({body:'prototype',enginePosition:'mid',hood:'smooth'}),true),l=car.userData.layout,vents=[];car.updateMatrixWorld(true);car.traverse(o=>{if(o.userData.detail?.label==='곡면 펜더 추출구 · 루버')vents.push(o);});assert(vents.length>=4);
 for(const vent of vents){let blade;vent.traverse(o=>{if(o.isMesh&&o.material===car.userData.materials.paint)blade=o;});assert(blade);const a=blade.geometry.attributes.position,p=new THREE.Vector3(),offsets=[];for(let i=0;i<a.count;i++){p.fromBufferAttribute(a,i).applyMatrix4(blade.matrixWorld);offsets.push(p.y-l.deckY(p.x,p.z));}assert(a.count>=36,'subdivided curved blade');assert(Math.min(...offsets)>.0035&&Math.max(...offsets)<.0145,'every blade vertex follows the local curved fender with only the intended tilt');}
 disposeCar(car);
});


test('rear seat support stays behind the upholstered backrest and cushion',()=>{
 const car=makeCar(config(BASE_BUILDS[0].config),false),bench=get(car,'rear-seating'),l=car.userData.layout;
 const floorY=Math.max(l.floor+.11,l.belt-.41)-.03+.025,seatY=floorY+.075,seatZ=Math.max(l.rearBase+.23,l.frontBase-.72),front=seatZ-.34,rear=l.rearBase+.009,benchZ=Math.min(front-.49,rear+.55),seatX=Math.min(.38,l.baseW*.51);
 car.updateMatrixWorld(true);
 for(const side of [-1,1]){const x=side*seatX,height=Math.min(.40,Math.max(.24,l.windowTop(benchZ-.25,side)[1]-seatY-.16));
  for(const t of [.3,.6,.85]){const hits=ray(bench,[x,seatY+.06+t*height,benchZ+.5],[0,0,-1]);assert(hits.length);assert.equal(hits[0].object.material,car.userData.materials.upholstery,'upper upholstery must not be hidden by its support');}
  const hits=ray(bench,[x,seatY+.5,benchZ],[0,-1,0]);assert.equal(hits[0].object.material,car.userData.materials.upholstery,'cushion covers the seat base');
 }
 disposeCar(car);
});
