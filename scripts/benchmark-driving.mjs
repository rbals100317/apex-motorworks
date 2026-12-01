// Deterministic moving-camera CPU fallback benchmark, not real GPU/game FPS.
// Usage: node scripts/benchmark-driving.mjs [baseline-checkout]
import * as THREE from 'three';
import {createHash} from 'node:crypto';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const source=resolve(process.argv[2]||'.'),load=name=>import(pathToFileURL(resolve(source,'src',name+'.js')));
const {makeCar,animateCar,disposeCar}=await load('car'),{makeTrack}=await load('tracks'),{SoftwareRenderer}=await load('software-renderer'),{DEFAULT,sanitizeConfig}=await load('config');
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const results=[];
for(const type of ['monza','nordschleife','dragstrip','crashlab']){
 const track=makeTrack(type,false,true),car=makeCar(sanitizeConfig({...DEFAULT,track:type}),true),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(58,1.6,.1,1500),renderer=new SoftwareRenderer();renderer.setSize(640,400);
 scene.background=new THREE.Color('#b9ccd6');scene.fog=new THREE.Fog('#b9ccd6',180,550);scene.add(track.group,car);
 const times=[],digest=createHash('sha256');
 for(let frame=0;frame<11;frame++){
  const point=track.closed?track.at(frame*.35):{...track.spawn,z:track.spawn.z+frame*.35},sin=Math.sin(point.yaw),cos=Math.cos(point.yaw);
  car.position.set(point.x,point.y,point.z);car.rotation.y=point.yaw;
  animateCar(car,{speed:21,steer:0,rpm:4000,throttle:.5,braking:0,brakeTemp:100},1/60);
  camera.position.set(point.x-sin*7.5,point.y+2.8,point.z-cos*7.5);camera.lookAt(point.x+sin*10,point.y+.8,point.z+cos*10);
  const start=performance.now();renderer.render(scene,camera);if(frame>=2)times.push(performance.now()-start);digest.update(renderer.frame.data);
 }
 times.sort((a,b)=>a-b);results.push({track:type,medianRenderMs:+times[4].toFixed(2),frameDigest:digest.digest('hex')});disposeCar(car);disposeCar(track.group);
}
console.log(JSON.stringify(results,null,2));
