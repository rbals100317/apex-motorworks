// Compare a prior checkout's CPU raster output to this checkout, pixel by pixel.
// No browser or GPU measurements are implied. Usage: node scripts/compare-render.mjs /absolute/baseline
import * as THREE from 'three';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {makeCar,setCarView,disposeCar} from '../src/car.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
if(!process.argv[2])throw new Error('Pass the baseline checkout directory');
const base=resolve(process.argv[2]),legacy=await import(pathToFileURL(resolve(base,'src/software-renderer.js'))),oldCar=await import(pathToFileURL(resolve(base,'src/car.js')));
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const oldRenderer=new legacy.SoftwareRenderer(),renderer=new SoftwareRenderer();oldRenderer.setSize(320,200);renderer.setSize(320,200);
const poses=[[[5.5,2.8,6.8],{}],[[8,1.3,0],{}],[[0,1.4,-8],{}],[[.01,-8,3],{}],[[4,3,5],{open:true}],[[4,3,5],{exploded:1}],[[4,3,5],{cutaway:true}]],results=[];
for(const base of BASE_BUILDS){
 const c=sanitizeConfig({...DEFAULT,...base.config}),a=oldCar.makeCar(c,true),b=makeCar(c,true),sa=new THREE.Scene(),sb=new THREE.Scene();sa.background=sb.background=new THREE.Color('#1e2932');sa.fog=new THREE.Fog('#1e2932',25,70);sb.fog=sa.fog.clone();sa.add(a);sb.add(b);
 const camera=new THREE.PerspectiveCamera(36,1.6,.08,70);
 for(const [pose,view]of poses){
  camera.position.fromArray(pose);camera.lookAt(0,.6,0);oldCar.setCarView(a,view);setCarView(b,view);oldRenderer.render(sa,camera);renderer.render(sb,camera);
  let changed=0,maxError=0,error=0;const before=oldRenderer.frame.data,after=renderer.frame.data;
  for(let i=0;i<before.length;i++){const d=Math.abs(before[i]-after[i]);changed+=d!==0;error+=d;maxError=Math.max(maxError,d);}
  results.push({base:base.id,view:Object.keys(view)[0]||pose.join(','),changed,maxError,meanError:error/before.length});
 }
 oldCar.disposeCar(a);disposeCar(b);
}
console.log(JSON.stringify({frames:results.length,exact:results.filter(x=>x.changed===0).length,worstChannelError:Math.max(...results.map(x=>x.maxError)),results},null,2));
if(results.some(x=>x.maxError>1||x.meanError>.0001))process.exitCode=1;
