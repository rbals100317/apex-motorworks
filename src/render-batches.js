import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// A render-only copy joins rigid opaque surfaces across semantic assemblies.
// Original geometry stays available for picking, inspection and exploded views.
// Every moving hinge/axle/control remains a separate transform anchor.
export function compileCarRender(car){
 if(car.userData.renderBatches)return car.userData.renderBatches;
 const d=car.userData,rig=d.rig||{},anchors=new Set([car,rig.steering,d.wing,...(rig.needles||[]),...(rig.pedals||[]),...(rig.pulleys||[]),...(rig.throttles||[]),...(d.doors||[]).map(x=>x.group),...(d.hoods||[]),...(d.wheels||[]).flatMap(x=>[x.pivot,x.spin])].filter(Boolean));
 car.updateMatrixWorld(true);const bins=new Map(),relative=new THREE.Matrix4();
 car.traverseVisible(o=>{
  if(!o.isMesh||anchors.has(o)||Array.isArray(o.material)||o.material.transparent||o.userData.renderBatch)return;
  let anchor=o.parent;while(anchor&&!anchors.has(anchor))anchor=anchor.parent;if(!anchor)return;
  let category=null;for(let p=o;p&&p!==car;p=p.parent)if(p.userData.category)category=p.userData.category;
  const signature=Object.keys(o.geometry.attributes).sort().join(','),key=[anchor.uuid,category,o.material.uuid,signature,o.castShadow,o.receiveShadow].join('|');
  if(!bins.has(key))bins.set(key,{anchor,category,items:[]});bins.get(key).items.push(o);
 });
 const batches=[],sources=new Map();
 for(const {anchor,category,items}of bins.values()){
  if(items.length<2)continue;
  const inverse=anchor.matrixWorld.clone().invert(),copies=items.map(o=>{
   const g=o.geometry.clone();relative.multiplyMatrices(inverse,o.matrixWorld);g.applyMatrix4(relative);
   if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));return g;
  });
  const geometry=mergeGeometries(copies,false);copies.forEach(g=>g.dispose());if(!geometry)continue;
  geometry.computeBoundingSphere();const mesh=new THREE.Mesh(geometry,items[0].material);mesh.name='Compiled '+category+' surfaces';mesh.castShadow=items[0].castShadow;mesh.receiveShadow=items[0].receiveShadow;
  mesh.userData.renderBatch=true;mesh.userData.category=category;mesh.userData.sourceMeshCount=items.length;mesh.matrixAutoUpdate=false;anchor.add(mesh);batches.push(mesh);items.forEach(o=>sources.set(o,o.visible));
 }
 // Rigid local transforms do not change while the compiled view is active.
 // Keep world transforms live so the car, hinges and rotating controls still
 // move. Inspection/deformation restores the original update flags first.
 const rigidTransforms=new Map();car.traverse(o=>{if(!anchors.has(o))rigidTransforms.set(o,o.matrixAutoUpdate);});
 d.renderBatches={batches,sources,rigidTransforms,enabled:false};setRenderBatching(car,true);return d.renderBatches;
}

export function setRenderBatching(car,enabled){
 const state=car.userData.renderBatches;if(!state||state.enabled===enabled)return;
 for(const [o,auto]of state.rigidTransforms){if(enabled){if(auto)o.updateMatrix();o.matrixAutoUpdate=false;}else o.matrixAutoUpdate=auto;}
 for(const [o,visible]of state.sources)o.visible=enabled?false:visible;
 for(const o of state.batches)o.visible=enabled;
 state.enabled=enabled;
}

// Rebuild only when topology changes (for example, a bumper breaks away).
// Materials belong to the source vehicle and must not be disposed here.
export function invalidateCarRender(car){
 const state=car.userData.renderBatches;if(!state)return false;
 setRenderBatching(car,false);
 for(const batch of state.batches){batch.removeFromParent();batch.geometry.dispose();}
 delete car.userData.renderBatches;return true;
}

export function renderStats(root){
 let calls=0,triangles=0;root.traverseVisible(o=>{if(!o.isMesh)return;const instances=o.isInstancedMesh?o.count:1;calls+=Array.isArray(o.material)?o.geometry.groups.length:1;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*instances;});return{calls,triangles};
}
