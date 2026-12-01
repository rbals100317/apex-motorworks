// Retained scene geometry buffers, not total process/GPU memory or FPS.
// Usage: node scripts/benchmark-session.mjs [baseline-checkout]
import * as THREE from 'three';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DEFAULT} from '../src/config.js';
import {makeTrack} from '../src/tracks.js';
import {makeTrafficCar} from '../src/traffic.js';
import {disposeCar} from '../src/car.js';
const source=resolve(process.argv[2]||'.'),{VehicleScene}=await import(pathToFileURL(source+'/src/scene.js'));
function geometry(root){const list=new Set();root.traverse(o=>{if(o.geometry)list.add(o.geometry);});let bytes=0;for(const g of list){bytes+=g.index?.array.byteLength||0;for(const a of Object.values(g.attributes))bytes+=a.array.byteLength;}return{count:list.size,mb:+(bytes/1048576).toFixed(2)};}
const results=[];
for(const type of ['monza','nordschleife']){
 const scene=Object.create(VehicleScene.prototype),world=new THREE.Scene(),track=makeTrack(type,false,true),bots=Array.from({length:7},()=>makeTrafficCar(DEFAULT,'#ef6637')),ghost=makeTrafficCar(DEFAULT,'#7acbdd',true),car=new THREE.Group();world.add(track.group,...bots,ghost,car);
 Object.assign(scene,{scene:world,config:DEFAULT,s:{},car,track,bots,ghostCar:ghost,race:{},trial:{},audio:{update(){}},headlightGroup:new THREE.Group(),ambient:{},effects:{group:new THREE.Group(),reset(){}},workshop:new THREE.Group(),controls:{target:new THREE.Vector3(),update(){}},camera:new THREE.PerspectiveCamera(),sun:new THREE.DirectionalLight(),renderer:{},updateShadowBounds(){},rebuild(){},cameraView(){}});
 const before=geometry(world);scene.stop();const after=geometry(world);results.push({track:type,before,after,trackReleased:scene.track===null,opponentsRemaining:scene.bots.length,ghostReleased:scene.ghostCar===null});
 if(track.group.parent){world.remove(track.group);disposeCar(track.group);}for(const object of [...bots,ghost])if(object.parent){world.remove(object);disposeCar(object);}
}
console.log(JSON.stringify(results,null,2));
