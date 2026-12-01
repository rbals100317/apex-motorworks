import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeVertices,mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {weldRigidGeometry} from '../src/rigid-geometry.js';
import {removeDegenerateFaces} from '../src/geometry-cleanup.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {makeCar,setCarView,animateCar,disposeCar} from '../src/car.js';
import {DEFAULT} from '../src/config.js';
import {compileCarRender,setRenderBatching,invalidateCarRender} from '../src/render-batches.js';
import {makeTrack} from '../src/tracks.js';

function sameGeometry(a,b){
 assert.deepEqual(a.index.array,b.index.array);
 for(const name of Object.keys(a.attributes)){
  assert.deepEqual(a.attributes[name].array,b.attributes[name].array,name);
  assert.equal(a.attributes[name].normalized,b.attributes[name].normalized);
 }
 assert.deepEqual(a.groups,b.groups);
 for(const name of Object.keys(a.morphAttributes))for(let i=0;i<a.morphAttributes[name].length;i++)assert.deepEqual(a.morphAttributes[name][i].array,b.morphAttributes[name][i].array);
}
test('rigid welding exactly preserves reference indices, UV seams, hard normals and vertex colors',()=>{
 for(const segments of [1,2,3])for(const scale of [.001,1,8]){
  const g=new RoundedBoxGeometry(1.3,.9,2.1,segments,.06);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(-2.431,.025,12.8),new THREE.Quaternion().setFromEuler(new THREE.Euler(.23,-1.2,.71)),new THREE.Vector3(scale,scale*1.3,-scale*.7)));
  const colors=new Float32Array(g.attributes.position.count*3);for(let i=0;i<colors.length;i++)colors[i]=(i%7)/7;
  g.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const reference=mergeVertices(g),copy=g.clone(),actual=weldRigidGeometry(copy);
  assert.equal(actual,copy);sameGeometry(actual,reference);reference.dispose();actual.dispose();g.dispose();
 }
});
test('welding retains normalized and morph attribute semantics through the general path',()=>{
 const g=new THREE.BoxGeometry(1,1,1).toNonIndexed(),colors=new Uint8Array(g.attributes.position.count*3);colors.fill(127);
 g.setAttribute('color',new THREE.BufferAttribute(colors,3,true));
 g.morphAttributes.position=[g.attributes.position.clone()];g.morphAttributes.position[0].setX(0,.6);
 sameGeometry(weldRigidGeometry(g.clone()),mergeVertices(g));
 const interleaved=g.clone();delete interleaved.morphAttributes.position;
 interleaved.setAttribute('position',new THREE.InterleavedBufferAttribute(new THREE.InterleavedBuffer(g.attributes.position.array.slice(),3),3,0));
 const expected=interleaved.clone();expected.setAttribute('position',g.attributes.position.clone());
 sameGeometry(weldRigidGeometry(interleaved.clone()),mergeVertices(expected));
});
test('large rigid geometry keeps a 32-bit index and exact first-vertex ordering',()=>{
 const g=new THREE.BufferGeometry(),values=new Float32Array(66000*3);for(let i=0;i<66000;i++)values[i*3]=i*.001;
 g.setAttribute('position',new THREE.BufferAttribute(values,3));const reference=mergeVertices(g),actual=weldRigidGeometry(g);
 assert(actual.index.array instanceof Uint32Array);sameGeometry(actual,reference);
});
test('degenerate cleanup leaves valid indices untouched and removes only zero-area faces',()=>{
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([0,0,0,1,0,0,0,1,0,1e-7,1e-7,0],3));g.setIndex([0,1,2,0,1,3]);const indices=g.index;
 assert.equal(removeDegenerateFaces(g),0);assert.equal(g.index,indices);
 g.setIndex([0,0,1,0,1,2,0,1,3,3,3,3]);assert.equal(removeDegenerateFaces(g),2);assert.deepEqual([...g.index.array],[0,1,2,0,1,3]);
});
test('triangle occlusion preserves partial assemblies, transparency, wireframes, holes and moving views pixel-for-pixel',()=>{
 const previous=globalThis.document;globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
 try{
  const renderer=new SoftwareRenderer();renderer.setSize(160,120);const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,4/3,.1,50);camera.position.z=5;camera.lookAt(0,0,0);scene.background=new THREE.Color('black');
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(3,3,1,1),new THREE.MeshBasicMaterial({color:'#334455'}));panel.position.z=1;panel.userData.occluder=true;scene.add(panel);
  const geometry=mergeGeometries([new THREE.PlaneGeometry(1.8,1.8,18,18),new THREE.PlaneGeometry(.8,1,4,4).translate(2,0,0)]),mat=new THREE.MeshStandardMaterial({color:'#ccaa55',side:THREE.DoubleSide}),assembly=new THREE.Mesh(geometry,mat);scene.add(assembly);
  function compare(){renderer.occlusionCulling=false;renderer.render(scene,camera);const expected=renderer.frame.data.slice();renderer.occlusionCulling=true;renderer.render(scene,camera);assert.deepEqual(renderer.frame.data,expected);return renderer.info.render.occludedTriangles;}
  assert(compare()>100,'the partly visible assembly must reject its covered small faces');
  mat.transparent=true;mat.opacity=.4;assert(compare()>100);mat.transparent=false;mat.wireframe=true;assert(compare()>100);mat.wireframe=false;
  panel.material.transparent=true;panel.material.opacity=.5;assert.equal(compare(),0);
  panel.material.transparent=false;panel.scale.x=.2;compare();assembly.position.z=1.05;assert.equal(compare(),0);
  assembly.position.z=0;camera.position.set(2,.5,4);camera.lookAt(0,0,0);compare();renderer.setSize(127,93);compare();
 }finally{if(previous===undefined)delete globalThis.document;else globalThis.document=previous;}
});
test('compiled rigid transforms avoid repeated composition and restore inspection, movement and topology edits',()=>{
 const car=makeCar({...DEFAULT,wing:'gt',activeAero:true},true),original=new Map();car.traverse(o=>original.set(o,o.matrixAutoUpdate));
 const state=compileCarRender(car);let frozen=0;for(const [o,auto]of original)if(auto&&!o.matrixAutoUpdate)frozen++;assert(frozen>300);
 for(const open of [false,true,false]){
  setCarView(car,{open});car.position.set(11,2,6);car.rotation.y=.7;
  animateCar(car,{speed:25,steer:.23,rpm:4500,braking:.4,throttle:.8,brakeTemp:100,aeroOpen:true},.1);car.updateMatrixWorld(true);
  const expected=new Map([...original.keys()].map(o=>[o,o.matrixWorld.clone()]));
  setRenderBatching(car,false);car.updateMatrixWorld(true);
  for(const [o,auto]of original){assert.equal(o.matrixAutoUpdate,auto);assert(o.matrixWorld.equals(expected.get(o)),o.name);}
  setRenderBatching(car,true);
 }
 setCarView(car,{exploded:1});car.updateMatrixWorld(true);const unfolded=car.userData.parts.find(o=>o.userData.category==='engine').matrixWorld.clone();
 setCarView(car,{});car.updateMatrixWorld(true);assert(!car.userData.parts.find(o=>o.userData.category==='engine').matrixWorld.equals(unfolded));
 assert(invalidateCarRender(car));for(const [o,auto]of original)assert.equal(o.matrixAutoUpdate,auto);assert(state.batches.every(o=>!o.parent));disposeCar(car);
});
test('endless highway floor follows the recycled road window in both directions',()=>{
 const track=makeTrack('highway',false,true),moving=track.group.children.find(o=>o.userData.endless);
 const floor=track.group.children.find(o=>o.isMesh&&o.renderOrder===-40);assert(floor);
 for(const z of [450,460,2450,-420,0]){track.update(z);track.group.updateMatrixWorld(true);const expected=Math.floor(z/200)*200;assert.equal(moving.matrixWorld.elements[14],expected);assert.equal(floor.matrixWorld.elements[14],expected);}
 disposeCar(track.group);
});
