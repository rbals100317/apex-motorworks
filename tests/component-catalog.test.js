import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {makeCar,makeInspectionCar,setCarView,disposeCar} from '../src/car.js';
import {componentInventory,isolateComponent,restoreComponentVisibility} from '../src/part-info.js';
import {filterComponents} from '../src/component-catalog.js';
const config=c=>sanitizeConfig({...DEFAULT,...c});
const categories=['engine','cooling','electric','transmission','chassis','wheels','suspension','body','interior','aero'];
function geometry(car,category){
 car.updateMatrixWorld(true);const box=new THREE.Box3(),v=new THREE.Vector3(),sum=new THREE.Vector3();let vertices=0,triangles=0;
 for(const g of car.userData.parts.filter(g=>g.userData.category===category))g.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position;triangles+=(o.geometry.index?.count||p.count)/3;vertices+=p.count;for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);box.expandByPoint(v);sum.add(v);}});
 return {vertices,triangles,bounds:box.isEmpty()?[]:[...box.min,...box.max],sum:sum.toArray()};
}
function bytes(car){const geos=new Set();car.traverse(o=>{if(o.geometry)geos.add(o.geometry);});return [...geos].reduce((n,g)=>n+(g.index?.array.byteLength||0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0),0);}

test('scoped inspectors match complete vehicle geometry and IDs in all ten systems',()=>{
 for(const c of [config({body:'supercar',engine:'V8'}),config({body:'formula',engine:'V6'}),config({powertrain:'ev',motorCount:4})]){
  const whole=makeCar({...c,quality:'high'},false),totalBytes=bytes(whole);
  for(const category of categories){
   const scoped=makeInspectionCar(c,category);assert(scoped.userData.parts.every(p=>p.userData.category===category));
   assert.deepEqual(componentInventory(scoped,category).map(r=>r.id),componentInventory(whole,category).map(r=>r.id),`${c.body}/${c.powertrain}/${category} identifiers`);
   const a=geometry(whole,category),b=geometry(scoped,category);assert.equal(b.vertices,a.vertices,category+' vertices');assert.equal(b.triangles,a.triangles,category+' triangles');
   for(const key of ['bounds','sum']){assert.equal(a[key].length,b[key].length);a[key].forEach((v,i)=>assert(Math.abs(v-b[key][i])<1e-5,category+' world geometry '+key));}
   assert(bytes(scoped)<totalBytes*.8,category+' retains only requested geometry');
   disposeCar(scoped);
  }
  disposeCar(whole);
 }
 assert.throws(()=>makeInspectionCar(DEFAULT,'invalid'),/Unknown inspection category/);
});

test('all engine layouts expose detailed piston, bearing, plug and valve leaves without adding driving meshes',()=>{
 for(const engine of ['I3','I4','I6','F4','F6','V6','V8','V10','V12','V16','W16']){
  const c=config({engine}),low=makeCar(c,true,{category:'engine'}),high=makeInspectionCar(c,'engine'),a=componentInventory(low,'engine'),b=componentInventory(high,'engine');
  assert.deepEqual(a.map(r=>r.id),b.map(r=>r.id),engine);
  assert.equal(b.filter(r=>r.id.startsWith('piston-unit-')).length,Number(engine.slice(1)));
  for(const prefix of ['piston-crown-','piston-rings-','piston-pin-','connecting-rod-','rod-cap-','rod-bearing-','spark-plugs-','coil-boots-','springs-','tappets-']){
   const leaves=b.filter(r=>r.id.startsWith(prefix));assert(leaves.length,prefix);
   for(const leaf of leaves){let meshes=0;leaf.object.traverse(o=>{if(o.isMesh){meshes++;for(const value of o.geometry.attributes.position.array)assert(Number.isFinite(value));}});assert(meshes,engine+'/'+leaf.id);const coarse=a.find(r=>r.id===leaf.id);let coarseMeshes=0;coarse.object.traverse(o=>{if(o.isMesh)coarseMeshes++;});assert.equal(coarseMeshes,0,'hidden precision leaves stay deferred');}
  }
  for(const row of b.filter(r=>r.id.startsWith('rod-bearing-')))assert(row.object.userData.journalRadius>.016,'bearing clears crank journal');
  disposeCar(low);disposeCar(high);
 }
});

test('catalog preserves exact parents and supports bank/cylinder, Korean and English searches',()=>{
 const car=makeInspectionCar(config({engine:'V8'}),'engine'),rows=componentInventory(car,'engine'),ring=rows.find(r=>r.id==='piston-rings-1-2');
 assert.equal(ring.parentId,'piston-unit-1-2');assert(rows.find(r=>r.id===ring.parentId).children.includes(ring.id));assert.equal(ring.family,'회전체 · 피스톤');
 assert(filterComponents(rows,{query:'뱅크 2 3번 압축 링'}).some(r=>r.id===ring.id));
 assert(filterComponents(rows,{query:'piston rings 1 2'}).some(r=>r.id===ring.id));
 assert(filterComponents(rows,{family:'점화 · 연료',query:'플러그'}).every(r=>r.id.startsWith('spark-plugs-')));
 assert.equal(filterComponents(rows,{query:'존재하지않는부품'}).length,0);
 assert.equal(new Set(rows.map(r=>r.id)).size,rows.length);assert.equal(componentInventory(car,'engine'),rows,'index reused');disposeCar(car);
});

test('pruned isolation shows every selected leaf and restores complete visibility and transforms',()=>{
 const car=makeInspectionCar(DEFAULT,'engine');setCarView(car,{exploded:1,isolate:'engine'});const before=new Map();car.traverse(o=>before.set(o,{visible:o.visible,position:o.position.clone()}));
 for(const id of ['piston-rings-0-0','rod-cap-0-0','springs-intake-0','spark-plugs-0','timing-chain','piston-unit-0-0','engine-core']){
  const selected=isolateComponent(car,id),descendants=new Set();selected.traverse(o=>descendants.add(o));let visible=0;
  car.traverseVisible(o=>{if(o.isMesh){visible++;assert(descendants.has(o),id+' leaked sibling geometry');}});assert(visible>0);
  if(id==='piston-rings-0-0')assert(car.userData.inspectionVisibility.size<before.size/3,'only changed branches saved');
  restoreComponentVisibility(car);car.traverse(o=>{assert.equal(o.visible,before.get(o).visible);assert(o.position.equals(before.get(o).position));});
 }
 setCarView(car,{});for(const row of componentInventory(car,'engine'))assert(row.object.position.equals(row.object.userData.detailBase));disposeCar(car);
});
