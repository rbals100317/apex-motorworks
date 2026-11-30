import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,CATEGORIES,sanitizeConfig,fieldDisabled} from '../src/config.js';
import {makeCar,disposeCar} from '../src/car.js';
import {updateCarConfig} from '../src/car-update.js';
import {modelKit} from '../src/model-kit.js';
import {precisionKit} from '../src/precision-kit.js';
import {surfaceKit} from '../src/surface-kit.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});
const component=(car,id)=>{let result;car.traverse(o=>{if(o.userData.detail?.id===id)result=o;});assert(result,id);return result;};
const geometrySignature=root=>{let n=0,sum=0;root.traverse(o=>{if(o.geometry){const a=o.geometry.attributes.position.array;n+=a.length;for(let i=0;i<a.length;i+=13)sum+=a[i]*(i+1);}});return n+':'+sum.toFixed(4);};

test('new atelier fields round-trip saved designs, migrate old saves and reject unknown choices',()=>{
 const changes={mirrorStyle:'classic',grilleStyle:'mesh',wheelStyle:'rally',wheelHardware:'centerlock',hood:'naca',upholstery:'quilted',interiorColor:'#cead83',stitchColor:'#ffffff',beltColor:'#aa2222'},c=config(changes);
 for(const [k,v]of Object.entries(changes))assert.equal(c[k],v);assert.deepEqual(sanitizeConfig(JSON.parse(JSON.stringify(c))),c);
 const old=sanitizeConfig({name:'OLD',body:'gt'});assert.equal(old.upholstery,'leather');assert.equal(old.mirrorStyle,'aero');assert.equal(sanitizeConfig({mirrorStyle:'bad',beltColor:'red'}).beltColor,DEFAULT.beltColor);
 assert(CATEGORIES.find(c=>c.id==='interior').fields.some(f=>f.key==='seat'));assert(fieldDisabled('mirrorStyle',config({body:'formula'})));
});

test('cached primitives survive repeated baking without corrupting earlier or future components',()=>{
 const k=modelKit(true),m={chrome:new THREE.MeshBasicMaterial(),seal:new THREE.MeshBasicMaterial()},p=precisionKit(k,m,true),root=new THREE.Group(),a=new THREE.Group(),b=new THREE.Group();root.add(a,b);a.position.x=2;b.position.z=3;
 const first=k.box(a,.1,.1,.1,m.chrome),other=k.box(b,.1,.1,.1,m.chrome),prototype=first.geometry,original=prototype.attributes.position.array.slice();assert.equal(first.geometry,other.geometry);
 p.bake(a,root);p.bake(b,root);const later=k.box(root,.1,.1,.1,m.chrome);assert.equal(later.geometry,prototype);assert.deepEqual(prototype.attributes.position.array,original);assert.notEqual(first.geometry,prototype);assert.notEqual(other.geometry,prototype);
 assert(Math.abs(first.geometry.attributes.position.getX(0)-original[0]-2)<1e-6);assert(Math.abs(other.geometry.attributes.position.getZ(0)-original[2]-3)<1e-6);
 const before=geometrySignature(root);k.batch(root);const stats=k.finish(root);assert(stats.primitiveHits>=2);assert(before);disposeCar(root);
});

test('mirror variants have open rear glass, distinct silhouettes and hinge with the door',()=>{
 const signatures=new Set();
 for(const style of ['aero','stalk','classic']){
  const car=makeCar(config({mirrorStyle:style}),true),mirror=component(car,'mirror-1');car.updateMatrixWorld(true);signatures.add(geometrySignature(mirror));
  const glass=[];mirror.traverse(o=>{if(o.material===car.userData.materials.mirror)glass.push(o);});assert(glass.length);const b=new THREE.Box3().setFromObject(glass[0]),center=b.getCenter(new THREE.Vector3());
  const ray=new THREE.Raycaster(center.clone().add(new THREE.Vector3(0,0,-.3)),new THREE.Vector3(0,0,1)),hit=ray.intersectObject(mirror,true)[0];assert.equal(hit?.object.material,car.userData.materials.mirror,style+' rear opening');
  let parent=mirror,hinged=false;while(parent){if(car.userData.doors.some(d=>d.group===parent))hinged=true;parent=parent.parent;}assert(hinged);disposeCar(car);
 }
 assert.equal(signatures.size,3);
});

test('Y spokes and rally apertures are distinct geometry; centerlocks and quilt seams are inspectable',()=>{
 const signatures=new Set();
 for(const wheelStyle of ['split','yspoke','rally']){
  const car=makeCar(config({wheelStyle,wheelHardware:'centerlock',upholstery:'quilted',hood:'naca'}),true);signatures.add(geometrySignature(component(car,'rim-front-left')));
  for(const id of ['wheel-hardware-front-left','wheel-hardware-rear-right','seat-quilting-0','seat-quilting-1','bonnet-vent-0'])assert(component(car,id).children.length>0);
  const vent=component(car,'bonnet-vent-0');assert(vent.userData.detail.label.includes('NACA'));car.updateMatrixWorld(true);
  const ramp=[];vent.traverse(o=>{if(o.material===car.userData.materials.trim)ramp.push(o);});assert(ramp.length);
  const v=new THREE.Vector3(),l=car.userData.layout;let min=Infinity,max=-Infinity;
  for(const mesh of ramp){const a=mesh.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);const depth=l.deckY(v.x,v.z)-v.y;min=Math.min(min,depth);max=Math.max(max,depth);}}
  assert(min>=0&&max>.025&&max<.065,'duct ramps descend into the hood');
  const original=[];car.traverse(o=>{if(o.geometry)original.push(o.geometry);});assert(updateCarConfig(car,config({...car.userData.config,interiorColor:'#cead83',stitchColor:'#ffffff',beltColor:'#aa2222'})));assert.equal(car.userData.materials.belt.color.getHexString(),'aa2222');assert.equal(car.userData.materials.stitch.color.getHexString(),'ffffff');const after=[];car.traverse(o=>{if(o.geometry)after.push(o.geometry);});assert.deepEqual(after,original);
  car.traverse(o=>{if(o.geometry)assert(o.geometry.attributes.position.array.every(Number.isFinite));});disposeCar(car);
 }
 assert.equal(signatures.size,3);
});

test('mesh and slatted grilles clip their curved wires to the intake aperture',()=>{
 const signatures=new Set(),outline=[[-.5,0],[.5,0],[.43,.35],[-.43,.35]],m=new THREE.MeshBasicMaterial();
 for(const style of ['honeycomb','mesh','slats']){
  const k=modelKit(true),s=surfaceKit(k,true),g=new THREE.Group();s.grille(g,outline,(x,y,d=0)=>[x,y,-d+x*x*.1],style,{material:m,depth:.03});assert(g.children.length);signatures.add(geometrySignature(g));
  g.updateMatrixWorld(true);g.traverse(o=>{if(o.geometry){const a=o.geometry.attributes.position,v=new THREE.Vector3();for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld);assert(v.x>=-.51&&v.x<=.51,style+' x');assert(v.y>=-.01&&v.y<=.36,style+' y');}}});k.finish(g);disposeCar(g);
 }
 assert.equal(signatures.size,3);
});
