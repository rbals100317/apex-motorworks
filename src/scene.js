import {PlayerControls} from './player-controls.js';
import {DragSession} from './drag-race.js';
import {VehicleBreakup} from './vehicle-breakup.js';
import {registerImpact,deformBody,resolveTrackBarrier} from './vehicle-damage.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeCar,makeInspectionCar,setCarView,disposeCar,animateCar} from './car.js';
import {makeWorkshop,makeTrack} from './world.js';
import {calculate,createState,stepVehicle,clamp} from './physics.js';
import {EngineAudio} from './audio.js';
import {SoftwareRenderer} from './software-renderer.js';
import {VehicleEffects} from './effects.js';
import {RaceSession} from './race.js';
import {makeTrafficCar,animateTraffic} from './traffic.js';
import {isolateComponent} from './part-info.js';
import {BASE_BUILDS} from './platforms.js';
import {LapRecorder,ghostPose} from './lap-recorder.js';
import {compileCarRender,invalidateCarRender} from './render-batches.js';
import {updateCarConfig,isColorOnlyChange} from './car-update.js';
import {FrameLoop} from './frame-loop.js';
import {frameVisibleModel,frameInspectionModel} from './inspection-framing.js';
export class VehicleScene{
 constructor(container,c,onFrame,onEvent){
  Object.assign(this,{container,config:c,onFrame,onEvent,mode:'build',paused:false,keys:{},cameraMode:0,view:{exploded:0,wireframe:false,open:false,cutaway:false,isolate:null},autoRotate:false,s:createState(),p:calculate(c),audio:new EngineAudio(),lap:{count:0,best:null,last:null,start:0},bots:[],samples:[],playerControls:new PlayerControls()});
  try{this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{this.renderer=new SoftwareRenderer();}
  this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','3D 차량 설계 및 주행 화면');
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#1e2932');this.scene.fog=new THREE.Fog('#1e2932',25,70);
  this.camera=new THREE.PerspectiveCamera(36,1,.08,3000);this.camera.position.set(5.5,2.8,6.8);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,.6,0);this.controls.enableDamping=true;this.controls.minDistance=1.05;this.controls.maxDistance=17;this.controls.maxPolarAngle=Math.PI*.91;this.controls.autoRotateSpeed=.6;
  this.controls.addEventListener('change',()=>{this.renderDirty=true;});
  if(!this.renderer.isSoftware){const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.envTarget=pmrem.fromScene(room,.025);this.scene.environment=this.envTarget.texture;this.scene.environmentIntensity=.8;room.dispose();pmrem.dispose();}
  this.ambient=new THREE.HemisphereLight('#dceaf4','#333a3e',1.8);this.scene.add(this.ambient);
  this.sun=new THREE.DirectionalLight('#fff4e9',3.3);this.sun.position.set(5,9,6);this.sun.castShadow=true;this.sun.shadow.camera.left=-14;this.sun.shadow.camera.right=14;this.sun.shadow.camera.top=14;this.sun.shadow.camera.bottom=-14;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=80;this.sun.shadow.normalBias=.018;this.sun.shadow.bias=-.0001;this.scene.add(this.sun,this.sun.target);
  this.rim=new THREE.DirectionalLight('#b3d7f8',2);this.rim.position.set(-6,4,-4);this.scene.add(this.rim);this.fill=new THREE.DirectionalLight('#e4d7c9',1.2);this.fill.position.set(0,5,7);this.scene.add(this.fill);
  this.workshop=makeWorkshop();this.scene.add(this.workshop);this.track=null;this.car=makeCar(c,this.renderer.isSoftware||c.quality==='low');this.scene.add(this.car);animateCar(this.car,createState(),0);this.effects=new VehicleEffects(this.scene,this.renderer.isSoftware);this.effects.group.visible=false;this.breakup=new VehicleBreakup(this.scene,this.renderer.isSoftware||c.quality==='low');
  if(!this.renderer.isSoftware)compileCarRender(this.car);
  this.renderer.shadowMap.autoUpdate=false;this.updateShadowBounds();
  this.makeHeadlights();
  this.raycaster=new THREE.Raycaster();this.pointerStart=null;this.renderer.domElement.addEventListener('pointerdown',e=>{this.pointerStart=[e.clientX,e.clientY];});this.renderer.domElement.addEventListener('pointerup',e=>{if(this.inspectionEnabled&&this.mode==='build'&&this.pointerStart&&Math.hypot(e.clientX-this.pointerStart[0],e.clientY-this.pointerStart[1])<5)this.pickPart(e);this.pointerStart=null;});
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.setQuality(c.quality);this.setLighting(c.studioLight);this.resize();
  this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onEvent('그래픽 연결이 끊겼어. 자동 저장된 설계는 새로고침 후 복구할 수 있어.');});
  window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));window.addEventListener('blur',()=>this.pauseWhenHidden());document.addEventListener('visibilitychange',()=>{if(document.hidden){this.pauseWhenHidden();this.loop.stop();}else{this.renderDirty=true;}});
  this.last=performance.now();this.frames=0;this.fps=0;this.fpsTime=this.last;this.loop=new FrameLoop((now,dt)=>this.animate(now,dt));this.loop.wake();const modal=document.getElementById('modal');this.modalObserver=new MutationObserver(()=>{if(this.mode==='build'&&modal.open)this.loop.stop();else this.renderDirty=true;});this.modalObserver.observe(modal,{attributes:true,attributeFilter:['open']});if(this.renderer.isSoftware)this.onEvent('호환 그래픽 모드 · 하드웨어 가속을 켜면 반사와 그림자까지 볼 수 있어.');
 }
 get renderDirty(){return this._renderDirty;}
 set renderDirty(value){this._renderDirty=value;if(value)this.loop?.wake();}
 get autoRotate(){return this._autoRotate;}
 set autoRotate(value){this._autoRotate=value;this.renderDirty=true;}
 get paused(){return this._paused;}
 set paused(value){this._paused=value;if(value){this.keys={};this.playerControls?.reset();if(this.audio&&this.config)this.audio.update(this.s,this.config,false);}this.renderDirty=true;}
 pauseWhenHidden(){this.keys={};if(this.mode==='drive'){this.paused=true;this.onEvent('pause');}}
 setQuality(q){const ratio=q==='low'?1:Math.min(devicePixelRatio,q==='ultra'?2.5:1.75);if(q===this.appliedQuality&&ratio===this.appliedRatio)return;this.appliedQuality=q;this.appliedRatio=ratio;this.renderer.setPixelRatio(ratio);this.renderer.shadowMap.enabled=q!=='low';const size=q==='ultra'?4096:2048;if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.mapSize.set(size,size);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;}this.renderer.shadowMap.needsUpdate=true;this.resize();}
 updateShadowBounds(){const camera=this.sun.shadow.camera,extent=this.mode==='drive'?14:4.8;camera.left=camera.bottom=-extent;camera.right=camera.top=extent;camera.far=this.mode==='drive'?80:32;camera.updateProjectionMatrix();this.sun.shadow.normalBias=this.mode==='drive'?.018:.004;this.renderer.shadowMap.needsUpdate=true;}
 setLighting(name){if(this.mode==='drive')return;const lights={softbox:{bg:'#1e2932',sun:3.3,rim:2,exposure:1.18},daylight:{bg:'#73838c',sun:4.2,rim:1.5,exposure:1.1},night:{bg:'#10151f',sun:1.4,rim:3,exposure:1.08}},l=lights[name]||lights.softbox;this.scene.background.set(l.bg);this.scene.fog.color.set(l.bg);this.sun.color.set('#fff4e9');this.sun.intensity=l.sun;this.rim.intensity=l.rim;this.fill.intensity=1.2;this.ambient.intensity=1.8;this.renderer.toneMappingExposure=l.exposure;this.renderDirty=true;}
 resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();if(this.mode==='build'){if(this.view.isolate&&this.inspectionEnabled)this.frameInspection();else if(this.view.exploded)this.fitExplodedView();}this.renderDirty=true;}
 key(e,down){
  // Key releases must still clear held input when focus moved into a dialog.
  if(!down){delete this.keys[e.code];return;}
  if(this.mode!=='drive'||e.defaultPrevented||e.ctrlKey||e.metaKey||e.altKey||/INPUT|SELECT|TEXTAREA/.test(document.activeElement?.tagName)||document.activeElement?.isContentEditable||document.querySelector('dialog[open]'))return;
  if(!['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','KeyR','KeyC','KeyQ','KeyE','KeyT'].includes(e.code))return;
  if(e.code==='Escape'){e.preventDefault();if(!e.repeat){this.paused=!this.paused;this.onEvent('pause');}return;}
  if(this.paused&&!['KeyC','KeyT'].includes(e.code))return;
  e.preventDefault();this.keys[e.code]=true;this.renderDirty=true;if(e.repeat)return;
  if(e.code==='KeyR')this.reset();if(e.code==='KeyC'){this.cameraMode=(this.cameraMode+1)%4;this.camera.fov=this.cameraMode===2?72:58;this.camera.updateProjectionMatrix();}if(e.code==='KeyT')this.onEvent('telemetry');
  if(e.code==='KeyE'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear+1,1,this.config.gears);this.s.shiftTimer=.12;}if(e.code==='KeyQ'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear-1,1,this.config.gears);this.s.shiftTimer=.12;}
 }
 restoreStudioCameraLimits(){this.controls.minDistance=1.05;this.controls.maxDistance=17;this.camera.near=.08;this.camera.far=3000;this.camera.updateProjectionMatrix();}
 frameInspection(){return frameInspectionModel(this.camera,this.controls,this.inspectionCar||this.car);}
 releaseDriveWorld(){
  this.breakup?.clear();
  for(const object of new Set([this.track?.group,...(this.bots||[]),this.ghostCar].filter(Boolean))){this.scene.remove(object);disposeCar(object);}
  this.track=null;this.bots=[];this.ghostCar=null;this.race=null;this.drag=null;this.trial=null;this.cameraFollow=null;
  this.effects?.reset();this.renderer.renderLists?.dispose();
 }

 releaseInspectionModel(){if(this.inspectionCar){this.scene.remove(this.inspectionCar);disposeCar(this.inspectionCar);this.inspectionCar=null;}this.car.visible=true;}
 rebuild(c){if(!this.car.userData.burned&&!this.car.userData.damaged&&isColorOnlyChange(this.config,c)){this.config=c;updateCarConfig(this.car,c);if(this.inspectionCar)updateCarConfig(this.inspectionCar,{...c,quality:this.inspectionCar.userData.config.quality});this.renderDirty=true;return true;}this.config=c;this.p=calculate(c);const reused=!this.car.userData.burned&&!this.car.userData.damaged&&updateCarConfig(this.car,c);if(reused){if(this.inspectionCar)updateCarConfig(this.inspectionCar,{...c,quality:this.inspectionCar.userData.config.quality});}else{this.releaseInspectionModel();this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(c,this.renderer.isSoftware||c.quality==='low');this.scene.add(this.car);if(!this.renderer.isSoftware)compileCarRender(this.car);}animateCar(this.car,createState(),0);this.renderDirty=true;this.renderer.shadowMap.needsUpdate=true;setCarView(this.car,this.view);this.setQuality(c.quality);this.setLighting(c.studioLight);if(this.view.exploded&&!this.inspectionEnabled)this.fitExplodedView();return reused;}
 setView(key,value){
  if(key==='exploded'&&value&&!this.view.exploded)this.beforeExplode={position:this.camera.position.clone(),target:this.controls.target.clone()};
  this.view[key]=value;this.syncWorkshop();this.renderDirty=true;this.renderer.shadowMap.needsUpdate=true;setCarView(this.car,this.view);
  if(this.inspectionEnabled&&this.view.isolate)this.inspect(this.view.isolate,this.inspectionDetail);
  else if(this.view.exploded)this.fitExplodedView();
  else if(key==='exploded'&&this.beforeExplode){this.camera.position.copy(this.beforeExplode.position);this.controls.target.copy(this.beforeExplode.target);this.controls.maxDistance=17;this.controls.update();this.beforeExplode=null;}
 }
 syncWorkshop(){this.workshop.visible=this.mode==='build'&&!this.view.exploded&&!this.view.isolate&&this.studioView!=='bottom';}
 fitExplodedView(){const fitted=frameVisibleModel(this.camera,this.controls.target,this.car);if(fitted){this.controls.maxDistance=Math.max(17,fitted.distance*1.5);this.controls.update();}}
 cameraView(name){this.studioView=name;this.autoRotate=false;if(this.inspectionEnabled&&this.view.isolate){const directions={perspective:[1,.7,1],front:[0,0,1],side:[1,0,0],rear:[0,0,-1],top:[0,1,.001],bottom:[0,-1,.001],engine:[1,.7,1],wheel:[1,.26,.48]};this.camera.position.copy(this.controls.target).add(new THREE.Vector3(...(directions[name]||directions.perspective)));this.frameInspection();this.renderDirty=true;return;}const l=this.car.userData.layout,powerZ=this.config.powertrain==='ev'?0:l.engineZ;const poses={perspective:[5.5,2.8,6.8],front:[0,1.3,8],side:[8,1.3,0],rear:[0,1.4,-8],top:[.01,10,0],bottom:[.01,-Math.max(8,l.L*3.8),3],engine:[2.5,1.9,powerZ+2.3],wheel:[l.wheelX+1.7,l.R+.7,l.wb/2+1.6]};this.camera.position.set(...(poses[name]||poses.perspective));if(name==='engine'){this.setView('cutaway',true);this.controls.target.set(0,l.belt*.7,powerZ);}else if(name==='wheel'){this.setView('cutaway',false);this.controls.target.set(l.wheelX,l.R,l.wb/2);}else this.controls.target.set(0,name==='bottom'?.4:.65,0);this.syncWorkshop();this.controls.update();if(this.view.exploded)this.fitExplodedView();this.renderDirty=true;}

 async start(){this.releaseInspectionModel();this.restoreStudioCameraLimits();this.beforeExplode=null;this.autoRotate=false;this.mode='drive';this.updateShadowBounds();this.inspectionEnabled=false;this.workshop.visible=false;this.effects.group.visible=true;this.controls.enabled=false;this.view={exploded:0,wireframe:false,open:false,cutaway:false,isolate:null};setCarView(this.car,this.view);this.releaseDriveWorld();this.breakup.low=this.renderer.isSoftware||this.config.quality==='low';this.track=makeTrack(this.config.track,this.config.weather==='wet',this.renderer.isSoftware||this.config.quality==='low',this.config.crashPreset,this.config.dragDistance);this.scene.add(this.track.group);this.scene.background.set(this.config.weather==='wet'?'#93a6b0':this.config.track==='yas'?'#acc6d1':'#b9ccd6');this.scene.fog=new THREE.Fog(this.scene.background,180,this.renderer.isSoftware?550:this.config.weather==='wet'?850:1700);this.sun.intensity=this.config.weather==='wet'?1.9:3.2;this.renderer.toneMappingExposure=1.08;this.cameraMode=0;this.camera.fov=58;this.camera.updateProjectionMatrix();this.setDriveLighting();this.lap.best=null;this.reset();await this.audio.start();}
 reset(){
  this.breakup?.clear();this.breakupExploded=false;
  if(this.s.exploded||this.car.userData.damaged){this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(this.config,this.renderer.isSoftware||this.config.quality==='low');this.scene.add(this.car);if(!this.renderer.isSoftware)compileCarRender(this.car);}
  this.track?.crashCourse?.reset();this.lastImpact=0;this.renderDirty=true;this.s=createState();this.keys={};this.playerControls?.reset();this.paused=false;this.effects.reset();this.samples=[];this.lastSample=0;this.lastStage='normal';this.lastResult=false;this.recordErrorShown=false;const t=this.track;if(t){Object.assign(this.s,{x:t.spawn.x,z:t.spawn.z,yaw:t.spawn.yaw});this.drag=t.type==='dragstrip'?new DragSession(this.config):null;if(this.drag){this.s.z=-this.config.length/2-.25;t.dragVenue.update('stage');}this.camera.position.set(this.s.x-Math.sin(this.s.yaw)*9,t.spawn.y+4,this.s.z-Math.cos(this.s.yaw)*9);this.race=new RaceSession(t,this.config,this.p);this.cameraFollow={x:this.s.x,y:t.spawn.y,z:this.s.z};}
  this.bots.forEach(o=>{this.scene.remove(o);disposeCar(o);});this.bots=this.race?.bots.map((b,i)=>{const base=BASE_BUILDS[i%BASE_BUILDS.length];const model=makeTrafficCar({...this.config,...base.config},b.color);this.scene.add(model);return model;})||[];if(this.drag){const opponent=makeTrafficCar(this.config,'#60bad7');this.scene.add(opponent);this.bots.push(opponent);}this.lap={count:0,best:this.lap.best,last:null,start:0};let storage;try{storage=localStorage;}catch{}this.trial=t?.closed?new LapRecorder(this.config,t.length,storage):null;this.refreshGhost();this.onEvent('reset');
 }
 stop(){this.audio.update(this.s,this.config,false);this.mode='build';this.releaseDriveWorld();this.restoreStudioCameraLimits();this.updateShadowBounds();this.headlightGroup.visible=false;this.scene.userData.softwareLight=1;this.ambient.intensity=1.8;if(this.ghostCar)this.ghostCar.visible=false;this.paused=false;this.keys={};if(this.track)this.track.group.visible=false;this.bots.forEach(b=>b.visible=false);this.effects.group.visible=false;this.workshop.visible=true;this.controls.enabled=true;this.scene.fog=new THREE.Fog('#1e2932',25,70);this.sun.position.set(5,9,6);this.sun.target.position.set(0,0,0);this.car.position.set(0,0,0);this.car.rotation.set(0,0,0);this.camera.fov=36;this.camera.updateProjectionMatrix();this.rebuild(this.config);this.cameraView('perspective');}
 drive(dt){const s=this.s,c=this.config,t=this.track;let n=t.surfaceAt(s.x,s.z);
  if(!this.paused){
   if(dt>this.race.countdown){let remain=dt-this.race.countdown;while(remain>1e-8){const d=Math.min(remain,1/120),before={x:s.x,z:s.z,vx:s.vx,vz:s.vz,yaw:s.yaw};n=t.surfaceAt(s.x,s.z);const input=this.playerControls.update(this.keys,s,c,this.p,d,n.surface);stepVehicle(s,input,c,this.p,d,n.surface);t.crashCourse?.collide(s,c,before,d);resolveTrackBarrier(s,c,t);const gravity=-9.81*(n.grade||0)*d;s.vx+=Math.sin(n.yaw||0)*gravity;s.vz+=Math.cos(n.yaw||0)*gravity;if(this.drag){this.drag.update(d,s,before);if(this.drag.newFinish)this.onEvent('dragFinish');}remain-=d;}}
   if(this.drag){const ai=this.drag.ai,model=this.bots[0];model.position.set(ai.x,0,ai.z);model.rotation.set(0,ai.yaw,0);animateTraffic(model,ai.speed,0,dt);t.dragVenue.update(this.drag.phase);}
   n=t.surfaceAt(s.x,s.z);this.surface={road:'ASPHALT',kerb:'KERB',runoff:'RUNOFF',grass:'OFF TRACK'}[n.surface];

   if((t.type==='skidpad'||t.type==='crashlab')&&Math.hypot(s.x,s.z)>450){this.reset();return;}
   this.race.update(dt,s,n);if(this.race.newLap){const event=this.race.newLap;this.lap.count=this.race.player.laps;this.lap.last=event.valid?event.time:null;this.lap.best=this.race.bestLap?.time??null;this.lap.start=this.race.lapStart;this.onEvent(event.valid?'lap':'invalidLap');}
   if(this.trial){this.trial.update(this.race,s,n.y||0,n);if(this.trial.newBest)this.refreshGhost();if(this.trial.saved){this.onEvent('record');}else if(this.trial.saveError&&!this.recordErrorShown){this.recordErrorShown=true;this.onEvent('기록 저장 공간이 부족해. 이번 기록은 현재 세션에서 유지돼.');}}
   for(let i=0;i<this.race.bots.length;i++){const b=this.race.bots[i],q=t.at(b.distance),m=this.bots[i];m.position.set(q.x+q.nx*b.lane,q.y,q.z+q.nz*b.lane);m.rotation.set(-Math.atan(q.grade||0),q.yaw,0,'YXZ');const ahead=t.at(b.distance+5);animateTraffic(m,b.speed,Math.atan2(Math.sin(ahead.yaw-q.yaw),Math.cos(ahead.yaw-q.yaw))*.5,dt);m.visible=Math.hypot(m.position.x-s.x,m.position.z-s.z)<800;
    if(m.visible&&Math.hypot(m.position.x-s.x,m.position.z-s.z)<2.25&&Math.abs(q.y-n.y)<2){const dx=s.x-m.position.x,dz=s.z-m.position.z,dist=Math.max(.1,Math.hypot(dx,dz));s.vx+=dx/dist*dt*9;s.vz+=dz/dist*dt*9;s.damage=clamp(s.damage+dt*3,0,100);}}
   if(s.thermalStage!==this.lastStage){this.lastStage=s.thermalStage;this.onEvent('thermal');}
   if(this.race.finish&&!this.lastResult){this.lastResult=true;this.paused=true;this.keys={};this.onEvent('finish');}
   if(s.elapsed-this.lastSample>.15){this.lastSample=s.elapsed;this.samples.push({time:s.elapsed,speed:Math.abs(s.speed)*3.6,rpm:s.rpm,temp:s.temp,tire:s.tireTemp,tireWear:s.tireWear,gripFactor:s.gripFactor,brake:s.brakeTemp,brakeFade:s.brakeFade,slip:s.slip,battery:s.battery,gLong:s.gLong,gLat:s.gLat,downforce:s.downforce,frontLoad:s.frontLoad,rearLoad:s.rearLoad,heatRate:s.heatRate,throttle:s.throttle,braking:s.braking});if(this.samples.length>12000)this.samples.shift();}
  }
  const impact=s.impactCount!==this.lastImpact;
  this.groundY=(n.y||0)+(n.kerbHeight||0)*.4;this.grade=(n.grade||0)*Math.cos(s.yaw-(n.yaw||0));t.update?.(s.z);
  this.car.position.set(s.x,this.groundY,s.z);this.car.rotation.set(-Math.atan(this.grade)-s.throttle*.018+s.braking*.03,s.yaw,clamp(s.yawRate*s.speed*.0017,-.06,.06),'YXZ');
  const explosion=s.exploded&&!this.breakupExploded;
  if(impact||explosion){const batched=invalidateCarRender(this.car);if(impact){deformBody(this.car,s.damageZones);this.effects.impact?.(s,c,n.y||0);this.lastImpact=s.impactCount;}const broken=this.breakup.impact(this.car,s,{explosion});if(batched)compileCarRender(this.car);if(broken.length)this.onEvent('부품 이탈 · '+broken.join(' · '));if(explosion)this.breakupExploded=true;}
  if(!this.paused)this.breakup.update(dt,t,s);
  if(s.exploded){if(!this.car.userData.burned){this.car.userData.burned=true;const mats=new Set();this.car.traverse(o=>{if(o.isMesh&&o.material.isMeshPhysicalMaterial&&!o.material.transparent)mats.add(o.material);});mats.forEach(m=>{m.color.multiplyScalar(.22);m.roughness=.95;});}}
  const forward=new THREE.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw)),pos=new THREE.Vector3(s.x,this.groundY,s.z);let targetPos,look;
  if(this.cameraMode===0){targetPos=pos.clone().addScaledVector(forward,-8.4-Math.abs(s.speed)*.025);targetPos.y+=3.6;look=pos.clone().addScaledVector(forward,9);look.y+=1.05;}
  else if(this.cameraMode===1){targetPos=pos.clone().addScaledVector(forward,1.15);targetPos.y+=1.05+c.rideHeight/100;look=pos.clone().addScaledVector(forward,30);look.y+=1.1+this.grade*30;}
  else if(this.cameraMode===2){this.car.updateWorldMatrix(true,false);const eye=this.car.userData.rig.eye||[0,1.05,0];targetPos=new THREE.Vector3(...eye).applyMatrix4(this.car.matrixWorld);look=targetPos.clone().addScaledVector(forward,35);look.y+=this.grade*35-2.2;}
  else{targetPos=pos.clone().addScaledVector(forward,-7);targetPos.y+=20;look=pos.clone().addScaledVector(forward,10);}
  const camGround=t.nearest(targetPos.x,targetPos.z).y||0;targetPos.y=Math.max(camGround+.5,targetPos.y);if(this.cameraFollow){this.camera.position.x+=s.x-this.cameraFollow.x;this.camera.position.y+=this.groundY-this.cameraFollow.y;this.camera.position.z+=s.z-this.cameraFollow.z;}this.cameraFollow={x:s.x,y:this.groundY,z:s.z};this.camera.position.lerp(targetPos,this.cameraMode===1||this.cameraMode===2?1:1-Math.exp(-dt*7));this.camera.lookAt(look);this.sun.position.set(s.x+12,this.groundY+18,s.z+8);this.sun.target.position.set(s.x,this.groundY,s.z);
  if(!this.paused){animateCar(this.car,s,dt);this.effects.update(dt,s,c,this.groundY,this.camera,this.car.userData.rig.exhaustTips||[]);}
  this.updateHeadlights();
  if(this.ghostCar){const pose=this.trial&&ghostPose(this.trial.best,this.race.time-this.race.lapStart);this.ghostCar.visible=!!(c.ghost&&pose&&this.race.countdown<=0&&Math.hypot(pose.x-s.x,pose.z-s.z)>2.2);if(pose){this.ghostCar.position.set(pose.x,pose.y,pose.z);this.ghostCar.rotation.y=pose.yaw;if(!this.paused)animateTraffic(this.ghostCar,pose.speed,pose.steer,dt);}}

 }

 inspect(category,detailId=null,{preserveView=false}={}){
  this.inspectionDetail=detailId;this.view.isolate=category||null;this.view.cutaway=false;setCarView(this.car,this.view);this.autoRotate=false;this.syncWorkshop();
  let target=this.car;
  if(category&&(this.renderer.isSoftware||this.config.quality==='low')){
   if(this.inspectionCar?.userData.inspectionScope!==category)this.releaseInspectionModel();
   if(!this.inspectionCar){this.inspectionCar=makeInspectionCar(this.config,category);this.scene.add(this.inspectionCar);animateCar(this.inspectionCar,createState(),0);}
   target=this.inspectionCar;this.car.visible=false;setCarView(target,this.view);
  }else this.releaseInspectionModel();
  if(category){
   const detail=detailId?isolateComponent(target,detailId):null;
   if(!preserveView){
    const side=detailId?.includes('left')?-1:1,direction=new THREE.Vector3(side,category==='wheels'?.26:.7,category==='wheels'?.48:1);
    if(detail&&/^(cylinder-|camshafts-|pistons-|turbo-|damper-|gearbox)/.test(detailId))direction.set(.8,/^cylinder-|^camshafts-/.test(detailId)?1.65:.65,detailId==='gearbox'?-1.2:1.2).applyQuaternion(detail.getWorldQuaternion(new THREE.Quaternion()));
    if(detailId&&(/^(fascia-rear|rear-lamp|registration-panel)/.test(detailId)||['dashboard','instruments','steering-controls','console'].includes(detailId)))direction.set(.45,.35,-1.3);
    if(detailId?.startsWith('door-')&&detailId.endsWith('-trim'))direction.set(-side,.3,-.6);
    this.camera.position.copy(this.controls.target).add(direction.normalize());this.frameInspection();
   }
  }else this.restoreStudioCameraLimits();
  this.renderer.shadowMap.needsUpdate=true;this.renderDirty=true;
 }

 pickPart(e){const r=this.renderer.domElement.getBoundingClientRect();this.raycaster.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1),this.camera);const target=this.inspectionCar||this.car;target.updateMatrixWorld(true);
  for(const hit of this.raycaster.intersectObject(target,true)){let o=hit.object,part=null,visible=true;while(o&&o!==target){if(!o.visible)visible=false;if(o.userData.category)part=o.userData.category;o=o.parent;}if(visible&&part&&part!=='shadow'){this.onPart?.(part);return;}}
 }
 capturePhoto(){this.renderer.render(this.scene,this.camera);return new Promise((resolve,reject)=>this.renderer.domElement.toBlob(blob=>blob?resolve(blob):reject(new Error('PNG export failed')),'image/png'));}
 refreshGhost(){if(this.ghostCar){this.scene.remove(this.ghostCar);disposeCar(this.ghostCar);this.ghostCar=null;}if(this.trial?.best){this.ghostCar=makeTrafficCar(this.trial.best.config,'#7acbdd',true);this.ghostCar.visible=false;this.scene.add(this.ghostCar);}}
 makeHeadlights(){this.headlightGroup=new THREE.Group();this.scene.add(this.headlightGroup);this.headlights=[];for(const side of [-1,1]){const light=new THREE.SpotLight('#e4efff',180,75,.38,.6,1.25),target=new THREE.Object3D();light.target=target;this.headlightGroup.add(light,target);this.headlights.push({light,target,side});}
  const material=new THREE.MeshBasicMaterial({color:'#d9e7cc',transparent:true,opacity:.08,depthWrite:false,side:THREE.DoubleSide});this.lightPools=[];for(const side of [-1,1]){const pool=new THREE.Mesh(new THREE.CircleGeometry(1,24),material);pool.rotation.x=-Math.PI/2;pool.scale.set(3.5,17,1);pool.userData.skipSoftware=false;this.headlightGroup.add(pool);this.lightPools.push({pool,side});}this.headlightGroup.visible=false;
 }
 setDriveLighting(){const name=this.config.driveLight||'day',wet=this.config.weather==='wet';const light=name==='night'?{bg:'#111e30',sun:.25,ambient:.7,fill:.2,exposure:1.35,cpu:.5}:name==='sunset'?{bg:'#ae8b7e',sun:2.1,ambient:1.15,fill:.5,exposure:1.1,cpu:.84}:{bg:wet?'#93a6b0':'#b9ccd6',sun:wet?1.9:3.2,ambient:1.8,fill:1.2,exposure:1.08,cpu:1};this.scene.background.set(light.bg);this.scene.fog.color.set(light.bg);this.sun.color.set(name==='sunset'?'#ffb17b':'#fff4e9');this.sun.intensity=light.sun;this.ambient.intensity=light.ambient;this.fill.intensity=light.fill;this.rim.intensity=name==='night'?.3:1.1;this.scene.userData.softwareLight=light.cpu;this.renderer.toneMappingExposure=light.exposure;this.headlightGroup.visible=name!=='day';}
 updateHeadlights(){if(!this.headlightGroup.visible)return;const l=this.car.userData.layout;this.car.updateWorldMatrix(true,false);for(const h of this.headlights){h.light.position.set(h.side*l.W*.65,l.belt-.12,l.L+.08).applyMatrix4(this.car.matrixWorld);h.target.position.set(h.side*1.1,.06,l.L+38).applyMatrix4(this.car.matrixWorld);}for(const {pool,side}of this.lightPools){pool.position.set(side*.7,.035,l.L+15).applyMatrix4(this.car.matrixWorld);pool.rotation.set(-Math.PI/2,0,-this.s.yaw);pool.visible=this.renderer.isSoftware;}}
 animate(now,dt){this.last=now;if(document.hidden||this.mode==='build'&&document.getElementById('modal')?.open){this.renderActive=false;this.frames=0;this.fps=0;this.fpsTime=now;return;}
  const driving=this.mode==='drive'&&!this.paused;
  if(this.mode==='drive'){if(driving||this.renderDirty)this.drive(dt);}else{this.controls.autoRotate=this.autoRotate;this.controls.update();}
  this.audio.update(this.s,this.config,this.mode==='drive'&&!this.paused&&!this.s.exploded);
  const rendered=driving||this.autoRotate||this.renderDirty;
  if(rendered){if(driving)this.renderer.shadowMap.needsUpdate=true;const start=performance.now();this.renderer.render(this.scene,this.camera);this.renderMs=performance.now()-start;this.frames++;this.lastRenderAt=now;this.renderDirty=false;}
  if(now-this.fpsTime>800){this.fps=Math.round(this.frames*1000/(now-this.fpsTime));this.frames=0;this.fpsTime=now;}this.renderActive=!!rendered;
  if(!this.renderActive||!this.lastUI||now-this.lastUI>100){this.onFrame(this.s,this);this.lastUI=now;}
  return driving||this.autoRotate||!!rendered;
 }
}
