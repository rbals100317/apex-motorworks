// CPU animation/matrix updates only. No rendering or GPU FPS is measured.
// Usage: node scripts/benchmark-transforms.mjs [baseline-checkout]
import * as THREE from 'three';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const source=resolve(process.argv[2]||'.'),load=name=>import(pathToFileURL(resolve(source,'src',name+'.js')));
const {makeCar,animateCar,disposeCar}=await load('car'),{compileCarRender}=await load('render-batches'),{DEFAULT,sanitizeConfig}=await load('config'),{BASE_BUILDS}=await load('platforms');
const results=[];
for(const low of [true,false]){
 const car=makeCar(sanitizeConfig({...DEFAULT,...BASE_BUILDS[2].config}),low);compileCarRender(car);
 const scene=new THREE.Scene();scene.add(car);let nodes=0,automaticLocalTransforms=0;
 car.traverse(o=>{nodes++;automaticLocalTransforms+=!!o.matrixAutoUpdate;});
 const frames=[],s={speed:30,steer:.14,rpm:5500,braking:.2,throttle:.8,brakeTemp:300};
 for(let i=0;i<550;i++){
  const start=performance.now();car.position.set(i*.4,.1,i*.6);car.rotation.y=Math.sin(i*.01)*.2;animateCar(car,s,1/60);scene.updateMatrixWorld();
  if(i>=50)frames.push(performance.now()-start);
 }
 frames.sort((a,b)=>a-b);results.push({quality:low?'performance':'high',nodes,automaticLocalTransforms,medianMs:+frames[250].toFixed(4)});disposeCar(car);
}
console.log(JSON.stringify(results,null,2));
