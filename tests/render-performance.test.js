import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {makeCar,setCarView,animateCar,disposeCar} from '../src/car.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {compileCarRender,setRenderBatching,renderStats} from '../src/render-batches.js';
import {canUpdateCar,updateCarConfig} from '../src/car-update.js';
import {createCarMaterials} from '../src/car-materials.js';
import {componentInventory,isolateComponent} from '../src/part-info.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
const config=x=>sanitizeConfig({...DEFAULT,...x});

test('render compilation preserves triangles, moving pivots, picking and inspection',()=>{
 const car=makeCar(config({...BASE_BUILDS[2].config,wing:'gt'}),true),before=renderStats(car),inventory=componentInventory(car,'body').map(x=>x.id),state=compileCarRender(car),after=renderStats(car);
 assert.equal(after.triangles,before.triangles);assert(after.calls<before.calls*.55,`${after.calls}/${before.calls}`);
 assert.deepEqual(componentInventory(car,'body').map(x=>x.id),inventory);
 const door=car.userData.doors[0].group,batch=state.batches.find(x=>x.parent===door);assert(batch,'door geometry needs its own anchor');
 const v=new THREE.Vector3().fromBufferAttribute(batch.geometry.attributes.position,0);car.updateMatrixWorld(true);const closed=v.clone().applyMatrix4(batch.matrixWorld);
 setCarView(car,{open:true});car.updateMatrixWorld(true);assert(v.clone().applyMatrix4(batch.matrixWorld).distanceTo(closed)>.05);
 animateCar(car,{speed:20,steer:.2,rpm:4500,braking:.8,throttle:.3,brakeTemp:100},.1);
 for(const w of car.userData.wheels){assert(state.batches.some(b=>b.parent===w.spin));assert(Math.abs(w.spin.rotation.x)>0);}
 setCarView(car,{});car.updateMatrixWorld(true);assert(v.clone().applyMatrix4(batch.matrixWorld).distanceTo(closed)<1e-7);
 setCarView(car,{cutaway:true});assert(state.batches.every(x=>!x.visible));assert(car.userData.parts.filter(p=>p.userData.category==='body').every(p=>!p.visible));
 setCarView(car,{});assert(isolateComponent(car,'dashboard'));assert(state.batches.every(x=>!x.visible));setCarView(car,{});assert.equal(renderStats(car).triangles,before.triangles);
 setRenderBatching(car,false);assert.equal(renderStats(car).calls,before.calls);disposeCar(car);
});

test('appearance and setup edits reuse geometry and match freshly-created material settings',()=>{
 const previous=config(BASE_BUILDS[0].config),car=makeCar(previous,true),geometries=[];car.traverse(o=>{if(o.geometry)geometries.push(o.geometry);});
 for(const finish of ['carbon','pearl','matte','metallic']){
  const next=config({...previous,finish,color:'#994455',wheelColor:'#dddddd',caliperColor:'#cc8822',windowTint:70,wingAngle:22,trimMaterial:'aluminum',material:'titanium',boost:1.4,redline:8500});
  assert(canUpdateCar(car.userData.config,next));assert(updateCarConfig(car,next));const fresh=createCarMaterials(next,true);
  for(const name of ['paint','trim','wheel','caliper','frame','glass','disc']){
   const a=car.userData.materials[name],b=fresh.m[name];assert(a.color.equals(b.color),name);for(const key of ['roughness','metalness','opacity','clearcoat','iridescence'])assert.equal(a[key],b[key],name+key);for(const key of ['map','normalMap','roughnessMap'])assert.equal(!!a[key],!!b[key],name+key);
  }
  Object.values(fresh.m).forEach(m=>m.dispose());Object.values(fresh.textures).filter(Boolean).forEach(t=>t.dispose());
 }
 const after=[];car.traverse(o=>{if(o.geometry)after.push(o.geometry);});assert.deepEqual(after,geometries);
 for(const change of [{body:'wagon'},{quality:'ultra'},{radiator:4},{gearbox:'auto'},{width:2.2}])assert.equal(canUpdateCar(car.userData.config,{...car.userData.config,...change}),false);
 disposeCar(car);
});

function rasterScene(){
 globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 const renderer=new SoftwareRenderer();renderer.setSize(96,96);const scene=new THREE.Scene();scene.background=new THREE.Color('black');const camera=new THREE.PerspectiveCamera(50,1,.1,50);camera.position.z=5;camera.lookAt(0,0,0);return{renderer,scene,camera};
}
const pixel=(r,x,y)=>Array.from(r.frame.data.slice((y*r.width+x)*4,(y*r.width+x)*4+3));
test('CPU geometry buffers do not retain old instances, transforms or material colors',()=>{
 const {renderer:r,scene:s,camera:c}=rasterScene(),geo=new THREE.PlaneGeometry(1.4,1.4),red=new THREE.MeshBasicMaterial({color:'red'}),blue=new THREE.MeshBasicMaterial({color:'blue'}),a=new THREE.Mesh(geo,red),b=new THREE.Mesh(geo,blue);a.position.x=-.85;b.position.x=.85;s.add(a,b);r.render(s,c);
 assert(pixel(r,30,48)[0]>200);assert(pixel(r,66,48)[2]>200);const frame=r.frame; r.setSize(96,96);assert.equal(r.frame,frame);
 red.color.set('green');a.position.x=.85;b.position.x=-.85;r.render(s,c);assert(pixel(r,66,48)[1]>80);assert(pixel(r,30,48)[2]>200);
 s.clear();const inst=new THREE.InstancedMesh(geo,blue,2);inst.setMatrixAt(0,new THREE.Matrix4().makeTranslation(-.85,0,0));inst.setMatrixAt(1,new THREE.Matrix4().makeTranslation(.85,0,0));s.add(inst);r.render(s,c);assert(pixel(r,30,48)[2]>200);assert(pixel(r,66,48)[2]>200);
});
test('CPU near clipping, transparent ordering and scaled parent culling preserve visible surfaces',()=>{
 const {renderer:r,scene:s,camera:c}=rasterScene(),group=new THREE.Group(),plane=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({color:'red'}));group.position.x=4;group.scale.setScalar(8);group.add(plane);s.add(group);r.render(s,c);assert(pixel(r,70,48)[0]>200,'scaled surface intersects the view');
 s.clear();const back=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.MeshBasicMaterial({color:'blue'}));const front=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.MeshBasicMaterial({color:'red',transparent:true,opacity:.5}));front.position.z=1;s.add(front,back);r.render(s,c);assert(pixel(r,48,48)[0]>100);assert(pixel(r,48,48)[2]>100);
 s.clear();c.position.set(0,0,0);c.lookAt(0,0,-1);const tri=new THREE.BufferGeometry();tri.setAttribute('position',new THREE.Float32BufferAttribute([-.2,-.2,-1,.2,-.2,-1,0,.15,.1],3));tri.computeVertexNormals();s.add(new THREE.Mesh(tri,new THREE.MeshBasicMaterial({color:'green',side:THREE.DoubleSide})));r.render(s,c);assert(r.frame.data.some((v,i)=>i%4===1&&v>80));assert(r.depth.every(v=>v===Infinity||Number.isFinite(v)&&v>=.099));
});

test('CPU occlusion skips covered meshes with identical pixels and preserves holes, transparency and moving instances',()=>{
 const {renderer:r,scene:s,camera:c}=rasterScene(),wall=new THREE.Mesh(new THREE.PlaneGeometry(3.6,3.6),new THREE.MeshBasicMaterial({color:'#444444'})),geo=new THREE.SphereGeometry(.45,16,12),blue=new THREE.MeshBasicMaterial({color:'blue'}),hidden=new THREE.Mesh(geo,blue);
 wall.position.z=1;wall.userData.occluder=true;s.add(wall,hidden);
 const compare=()=>{r.occlusionCulling=false;r.render(s,c);const reference=r.frame.data.slice(),calls=r.info.render.calls;r.occlusionCulling=true;r.render(s,c);assert(Buffer.from(reference).equals(Buffer.from(r.frame.data)),'occlusion must not change a pixel');return calls-r.info.render.calls;};
 assert(compare()>0);assert(r.info.render.occluded>0);
 wall.material.transparent=true;wall.material.opacity=.45;assert.equal(compare(),0);assert(pixel(r,48,48)[2]>80);
 wall.material.transparent=false;wall.material.opacity=1;wall.visible=false;
 const left=wall.clone(),right=wall.clone();left.visible=right.visible=true;left.scale.x=right.scale.x=.45;left.position.x=-1.05;right.position.x=1.05;s.add(left,right);compare();assert(pixel(r,48,48)[2]>200,'central opening remains visible');
 left.visible=right.visible=false;wall.visible=true;hidden.visible=false;
 const instances=new THREE.InstancedMesh(geo,blue,2);s.add(instances);instances.setMatrixAt(0,new THREE.Matrix4());instances.setMatrixAt(1,new THREE.Matrix4().makeTranslation(2,0,0));compare();assert(r.info.render.occluded>0);
 instances.setMatrixAt(0,new THREE.Matrix4().makeScale(6,6,6));instances.setMatrixAt(1,new THREE.Matrix4().makeTranslation(-2,0,0));compare();assert(pixel(r,48,48)[2]>200,'scaled foreground cannot be rejected');
});
