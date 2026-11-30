// Stationary-camera CPU wind test: full solid render vs cached color/depth.
// Measures local frame work, not browser/GPU FPS or physical-fluid accuracy.
import * as THREE from 'three';
import {performance} from 'node:perf_hooks';
import {makeCar,disposeCar} from '../src/car.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {smokeField,SmokePool,SmokeCompositor} from '../src/wind-smoke.js';
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const c=sanitizeConfig({...DEFAULT,...BASE_BUILDS[2].config}),car=makeCar(c,true),scene=new THREE.Scene();scene.background=new THREE.Color('#101c26');scene.add(car);
const camera=new THREE.PerspectiveCamera(39,2,.08,60);camera.position.set(5.3,2.65,5.15);camera.lookAt(0,.67,-.55);
const renderer=new SoftwareRenderer();renderer.setSize(760,380);renderer.render(scene,camera);const background=renderer.frame.data.slice(),results=[];
for(const cached of [false,true]){
 const pool=new SmokePool(smokeField(c),2400),composite=new SmokeCompositor(),times=[];
 for(let i=0;i<17;i++){const start=performance.now();pool.step(1/30);if(!cached)renderer.render(scene,camera);composite.draw(renderer,camera,pool,background);if(i>=2)times.push(performance.now()-start);}
 times.sort((a,b)=>a-b);let checksum=0;for(const n of renderer.frame.data)checksum=(checksum+n)>>>0;results.push({mode:cached?'cached-solid-frame':'redraw-solid-every-frame',particles:pool.count,medianMs:Math.round(times[Math.floor(times.length/2)]*100)/100,checksum});
}
console.log(JSON.stringify({size:'760x380',base:BASE_BUILDS[2].id,results},null,2));disposeCar(car);
