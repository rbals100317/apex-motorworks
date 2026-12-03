import * as THREE from 'three';
import {VehicleScene} from '../../src/scene.js';
import {PlayerControls} from '../../src/player-controls.js';
import {RaceSession} from '../../src/race.js';
import {calculate,createState} from '../../src/physics.js';
// Real driving loop on an obstacle-free test plane, with rendering/effects omitted.
export function drivingScene(config){
 const scene=Object.create(VehicleScene.prototype),track={type:'highway',closed:false,halfWidth:1000,
  nearest:(x,z)=>({x:0,z,y:0,yaw:0,distance:Math.abs(x)}),
  surfaceAt:(x,z)=>({x,z,s:z,y:0,yaw:0,grade:0,road:true,surface:'road',signed:x})};
 const car=new THREE.Group();car.userData={config,rig:{}};
 Object.assign(scene,{mode:'drive',config,track,car,p:calculate(config),s:createState(),keys:{},playerControls:new PlayerControls(),
  camera:new THREE.PerspectiveCamera(),cameraMode:0,sun:new THREE.DirectionalLight(),bots:[],samples:[],lastSample:0,lastImpact:0,lastStage:'normal',
  effects:{update(){}},breakup:{update(){}},onEvent(){},updateHeadlights(){},_paused:false});
 scene.race=new RaceSession(track,config,scene.p);return scene;
}
