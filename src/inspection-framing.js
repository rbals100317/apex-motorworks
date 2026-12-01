import * as THREE from 'three';

// Fit the visible layers in the current viewing direction, including the
// horizontal field of view of a narrow studio panel. No hidden parts affect it.
export function frameVisibleModel(camera,target,root,padding=1.14){
 root.updateMatrixWorld(true);const bounds=new THREE.Box3(),box=new THREE.Box3();
 root.traverseVisible(o=>{if(!o.isMesh)return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();box.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);bounds.union(box);});
 if(bounds.isEmpty())return null;
 const center=bounds.getCenter(new THREE.Vector3()),direction=camera.position.clone().sub(target).normalize();if(direction.lengthSq()<.1)direction.set(1,.5,1).normalize();
 const right=new THREE.Vector3().crossVectors(camera.up,direction).normalize();if(right.lengthSq()<.1)right.set(1,0,0);
 const up=new THREE.Vector3().crossVectors(direction,right).normalize(),vertical=Math.tan(THREE.MathUtils.degToRad(camera.fov)*.5),horizontal=vertical*camera.aspect;
 let distance=0;for(const x of [bounds.min.x,bounds.max.x])for(const y of [bounds.min.y,bounds.max.y])for(const z of [bounds.min.z,bounds.max.z]){const p=new THREE.Vector3(x,y,z).sub(center),depth=p.dot(direction);distance=Math.max(distance,Math.abs(p.dot(right))*padding/horizontal+depth,Math.abs(p.dot(up))*padding/vertical+depth,depth+camera.near*2);}
 target.copy(center);camera.position.copy(center).addScaledVector(direction,distance);camera.lookAt(center);camera.updateMatrixWorld(true);return{bounds,distance};
}
