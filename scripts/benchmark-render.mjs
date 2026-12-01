// Deterministic CPU raster benchmark; this is not a GPU or real-browser FPS test.
import * as THREE from 'three';
import {performance} from 'node:perf_hooks';
import {makeCar,disposeCar} from '../src/car.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const results=[];
for(const index of [0,2,7]){
 const base=BASE_BUILDS[index],start=performance.now(),car=makeCar(sanitizeConfig({...DEFAULT,...base.config}),true),buildMs=performance.now()-start;
 if(process.argv.includes('--compiled')){const {compileCarRender}=await import('../src/render-batches.js');compileCarRender(car);}
 const scene=new THREE.Scene();scene.background=new THREE.Color('#1e2932');scene.fog=new THREE.Fog('#1e2932',25,70);scene.add(car);
 const camera=new THREE.PerspectiveCamera(36,1.6,.08,70);camera.position.set(5.5,2.8,6.8);camera.lookAt(0,.6,0);
 const renderer=new SoftwareRenderer();renderer.setSize(640,400);const frames=[];let checksum=0;
 for(let i=0;i<9;i++){const t=performance.now();renderer.render(scene,camera);if(i>1)frames.push(performance.now()-t);}
 for(const value of renderer.frame.data)checksum=(checksum+value)>>>0;
 let meshes=0,triangles=0,bytes=0;const geometries=new Set();car.traverseVisible(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});car.traverse(o=>{if(o.geometry)geometries.add(o.geometry);});for(const g of geometries){bytes+=g.index?.array.byteLength||0;for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;}
 frames.sort((a,b)=>a-b);results.push({base:base.id,buildMs:Math.round(buildMs),medianRenderMs:Math.round(frames[3]*10)/10,meshes,triangles,renderedMeshes:renderer.info.render.calls,renderedTriangles:renderer.info.render.triangles,occludedMeshes:renderer.info.render.occluded||0,occludedTriangles:renderer.info.render.occludedTriangles||0,geometryMB:Math.round(bytes/104857.6)/10,checksum});disposeCar(car);
}
console.log(JSON.stringify({size:'640x400',compiled:process.argv.includes('--compiled'),results},null,2));
