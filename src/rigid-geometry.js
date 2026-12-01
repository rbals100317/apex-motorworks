import * as THREE from 'three';
import {mergeVertices,deinterleaveGeometry} from 'three/addons/utils/BufferGeometryUtils.js';

// The model builder owns this temporary geometry. Weld in place using the
// same attribute quantization/first-vertex rule as THREE.mergeVertices, without
// allocating a string and a second full geometry for every vertex. All
// attributes participate, so UV seams and hard normals stay separate.
export function weldRigidGeometry(geometry){
 if(geometry.index)return geometry;
 deinterleaveGeometry(geometry);
 const entries=Object.entries(geometry.attributes),count=geometry.attributes.position?.count||0;
 if(!count)return geometry;
 if(Object.keys(geometry.morphAttributes).length||entries.some(([,a])=>a.isInterleavedBufferAttribute||a.normalized||!(a.array instanceof Float32Array)||a.itemSize>4)){
  const result=mergeVertices(geometry);geometry.dispose();return result;
 }
 let components=0;for(const [,a]of entries)components+=a.itemSize;
 const quantized=new Int32Array(count*components),indices=new Uint32Array(count),representatives=new Uint32Array(count);
 let capacity=1;while(capacity<count*2)capacity*=2;
 const buckets=new Int32Array(capacity),links=new Int32Array(count),mask=capacity-1;let unique=0;
 for(let i=0;i<count;i++){
  const offset=i*components;let k=offset,hash=2166136261;
  for(const [,a]of entries)for(let j=0;j<a.itemSize;j++){
   const value=(a.array[i*a.itemSize+j]*10000+.5)|0;
   quantized[k++]=value;hash=Math.imul(hash^value,16777619);
  }
  const bucket=hash&mask;let match=-1;
  // Hash collisions are verified against every quantized attribute.
  for(let candidate=buckets[bucket]-1;candidate>=0;candidate=links[candidate]-1){
   const other=representatives[candidate]*components;let j=0;
   for(;j<components&&quantized[offset+j]===quantized[other+j];j++);
   if(j===components){match=candidate;break;}
  }
  if(match<0){match=unique++;representatives[match]=i;links[match]=buckets[bucket];buckets[bucket]=match+1;}
  indices[i]=match;
 }
 for(const [name,a]of entries){
  const array=new Float32Array(unique*a.itemSize);
  for(let i=0;i<unique;i++)for(let j=0;j<a.itemSize;j++)array[i*a.itemSize+j]=a.array[representatives[i]*a.itemSize+j];
  geometry.setAttribute(name,new THREE.BufferAttribute(array,a.itemSize));
 }
 geometry.setIndex(new THREE.BufferAttribute(unique<=65535?new Uint16Array(indices):indices,1));
 return geometry;
}
