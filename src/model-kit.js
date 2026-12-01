import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries,mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
import {assignPlanarUV} from './materials.js';
import {removeDegenerateFaces,isStraightPath} from './geometry-cleanup.js';
export const V=(v)=>new THREE.Vector3(...v);
export function modelKit(low){
 const seg=low?12:32;
 const primitives=new Map(),retired=new Set(),stats={primitiveHits:0,primitiveBuilds:0};
 function primitive(key,create){if(primitives.has(key)){stats.primitiveHits++;return primitives.get(key);}const geo=create();geo.userData.sharedPrimitive=true;primitives.set(key,geo);stats.primitiveBuilds++;return geo;}
 function retire(geo){if(!retired.has(geo)){geo.dispose();retired.add(geo);}}
 function finish(root){const retained=new Set();root.traverse(o=>{if(o.geometry)retained.add(o.geometry);});for(const geo of primitives.values())if(!retained.has(geo))retire(geo);primitives.clear();retired.clear();let removedFaces=0;for(const geo of retained)removedFaces+=removeDegenerateFaces(geo);return{...stats,removedFaces};}
 function mesh(g,geo,mat,x=0,y=0,z=0){const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;g.add(m);return m;}
 function box(g,w,h,d,m,x=0,y=0,z=0,r=.025){const geo=primitive(['box',w,h,d,r].join(':'),()=>low&&Math.min(w,h,d)<.12?new THREE.BoxGeometry(Math.max(.001,w),Math.max(.001,h),Math.max(.001,d)):new RoundedBoxGeometry(Math.max(.001,w),Math.max(.001,h),Math.max(.001,d),low?1:2,Math.min(r,w/4,h/4,d/4)));return mesh(g,geo,m,x,y,z);}
 function cyl(g,r,h,m,x=0,y=0,z=0,axis='y',s=seg,r2=r){const geo=primitive(['cylinder',r,r2,h,s].join(':'),()=>new THREE.CylinderGeometry(r2,r,Math.max(.001,h),s)),o=mesh(g,geo,m,x,y,z);if(axis==='x')o.rotation.z=Math.PI/2;if(axis==='z')o.rotation.x=Math.PI/2;return o;}
 function rod(g,a,b,r,m,segments=r<=.004?(low?6:10):r<.015?(low?8:16):seg){const d=V(b).sub(V(a)),o=cyl(g,r,d.length(),m,0,0,0,'y',segments);o.position.copy(V(a).add(V(b)).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());return o;}
 function pipe(g,points,r,m,steps=24){return mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(V)),isStraightPath(points)?1:low?Math.max(8,Math.floor(steps*.5)):steps,r,low?5:8,false),m);}
 function sphere(g,r,m,x,y,z){return mesh(g,primitive('sphere:'+r,()=>new THREE.SphereGeometry(r,low?8:16,low?6:12)),m,x,y,z);}
 function ring(g,r,t,m,x,y,z,axis='z',arc=Math.PI*2){const geo=primitive(['ring',r,t,arc].join(':'),()=>new THREE.TorusGeometry(r,t,low?4:8,low?20:56,arc)),o=mesh(g,geo,m,x,y,z);if(axis==='x')o.rotation.y=Math.PI/2;if(axis==='y')o.rotation.x=Math.PI/2;return o;}
 function grid(g,nu,nv,point,m,flip=false){const a=[],ix=[];for(let u=0;u<=nu;u++)for(let v=0;v<=nv;v++)a.push(...point(u/nu,v/nv));for(let u=0;u<nu;u++)for(let v=0;v<nv;v++){const i=u*(nv+1)+v;if(flip)ix.push(i,i+1,i+nv+1,i+1,i+nv+2,i+nv+1);else ix.push(i,i+nv+1,i+1,i+1,i+nv+1,i+nv+2);}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(a,3));geo.setIndex(ix);geo.computeVertexNormals();assignPlanarUV(geo);return mesh(g,geo,m);}
 function quad(g,pts,m){return grid(g,1,1,(u,v)=>V(pts[0]).lerp(V(pts[1]),u).lerp(V(pts[3]).lerp(V(pts[2]),u),v).toArray(),m);}
 function bolts(g,points,m,axis='y',r=.012){for(const [x,y,z]of points){cyl(g,r*1.35,.003,m,x,y,z,axis,seg);cyl(g,r,.012,m,x,y,z,axis,6);}}
 function spring(g,a,b,r,m){const length=V(a).distanceTo(V(b)),pts=[];for(let i=0;i<=100;i++){const t=i/100;pts.push(new THREE.Vector3(Math.cos(t*Math.PI*13)*r,length*t,Math.sin(t*Math.PI*13)*r));}const o=mesh(g,new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),low?100:170,.0065,low?6:10,false),m);o.position.copy(V(a));o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),V(b).sub(V(a)).normalize());return o;}
 // Each rigid part is batched independently. Hinges, steering pivots and wheel
 // rotation groups stay separate, while repeated bolts/fins share draw calls.
 function batch(group){for(const child of [...group.children])if(child.isGroup)batch(child);const sets=new Map();for(const o of group.children){if(!o.isMesh||o.userData.keep||Array.isArray(o.material))continue;const key=o.material.uuid;if(!sets.has(key))sets.set(key,[]);sets.get(key).push(o);}for(const list of sets.values()){if(list.length<2)continue;const copies=list.map(o=>{o.updateMatrix();const geo=o.geometry.clone();geo.applyMatrix4(o.matrix);if(geo.index)return geo;const indexed=mergeVertices(geo);geo.dispose();return indexed;});const geo=mergeGeometries(copies,false);copies.forEach(g=>g.dispose());if(!geo)continue;const merged=mesh(group,geo,list[0].material);merged.name='Batched rigid detail';merged.userData.sourceMeshCount=list.length;for(const o of list){group.remove(o);retire(o.geometry);}}}
 return{primitive,mesh,box,cyl,rod,pipe,sphere,ring,grid,quad,bolts,spring,batch,finish};
}
