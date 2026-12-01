import * as THREE from 'three';

export function visibleModelBounds(root){
 root.updateMatrixWorld(true);const bounds=new THREE.Box3(),box=new THREE.Box3();
 root.traverseVisible(o=>{if(!o.isMesh)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);bounds.union(box);});
 return bounds;
}

// Fit the visible layers in the current viewing direction, including the
// horizontal field of view of a narrow studio panel. No hidden parts affect it.
export function frameVisibleModel(camera,target,root,padding=1.14,bounds=visibleModelBounds(root)){
 if(bounds.isEmpty())return null;
 const center=bounds.getCenter(new THREE.Vector3()),direction=camera.position.clone().sub(target).normalize();if(direction.lengthSq()<.1)direction.set(1,.5,1).normalize();
 const right=new THREE.Vector3().crossVectors(camera.up,direction).normalize();if(right.lengthSq()<.1)right.set(1,0,0);
 const up=new THREE.Vector3().crossVectors(direction,right).normalize(),vertical=Math.tan(THREE.MathUtils.degToRad(camera.fov)*.5),horizontal=vertical*camera.aspect;
 let distance=0;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).sub(center),depth=p.dot(direction);distance=Math.max(distance,Math.abs(p.dot(right))*padding/horizontal+depth,Math.abs(p.dot(up))*padding/vertical+depth,depth+camera.near*2);}
 target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);camera.lookAt(center);camera.updateMatrixWorld(true);return{bounds,distance};
}

// A nozzle and a whole engine need different clipping and orbit limits. Keep
// these proportional to the visible assembly, rather than imposing a 25 cm view.
export function frameInspectionModel(camera,controls,root){
 const bounds=visibleModelBounds(root);if(bounds.isEmpty())return null;
 const size=Math.max(.0001,bounds.getSize(new THREE.Vector3()).length());
 camera.near=Math.max(.000001,Math.min(.08,size*.002));
 camera.far=Math.max(2,size*100);
 camera.updateProjectionMatrix();
 // A previous drag must not carry residual damping into a newly selected part.
 const position=camera.position.clone(),target=controls.target.clone(),damping=controls.enableDamping;
 controls.enableDamping=false;controls.update();
 camera.position.copy(position);controls.target.copy(target);
 controls.enableDamping=damping;
 const fitted=frameVisibleModel(camera,controls.target,root,1.2,bounds);
 controls.minDistance=Math.max(size*.16,camera.near*4);
 controls.maxDistance=Math.max(fitted.distance*12,size*4);
 controls.update();return fitted;
}
