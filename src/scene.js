import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {makeCar,setCarView,disposeCar} from './car.js';
import {makeWorkshop,makeTrack} from './world.js';
import {calculate,createState,stepVehicle,clamp} from './physics.js';
import {EngineAudio} from './audio.js';
import {SoftwareRenderer} from './software-renderer.js';
import {VehicleEffects} from './effects.js';
import {RaceSession} from './race.js';
function opponentCar(color){const g=new THREE.Group(),paint=new THREE.MeshStandardMaterial({color,metalness:.55,roughness:.26}),dark=new THREE.MeshStandardMaterial({color:'#151d23',roughness:.5});const add=(w,h,d,m,x,y,z)=>{const o=new THREE.Mesh(new RoundedBoxGeometry(w,h,d,1,.04),m);o.position.set(x,y,z);o.castShadow=true;g.add(o);return o;};add(1.85,.38,4.25,paint,0,.57,0);add(1.4,.43,1.65,dark,0,.96,-.1);add(1.85,.06,.35,dark,0,1.12,-1.7);for(const x of [-.9,.9])for(const z of [-1.35,1.35]){const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.25,16),dark);w.rotation.z=Math.PI/2;w.position.set(x,.34,z);g.add(w);}return g;}
export class VehicleScene{
 constructor(container,c,onFrame,onEvent){
  Object.assign(this,{container,config:c,onFrame,onEvent,mode:'build',paused:false,keys:{},cameraMode:0,view:{exploded:0,wireframe:false,open:false,cutaway:false},autoRotate:false,s:createState(),p:calculate(c),audio:new EngineAudio(),lap:{count:0,best:null,last:null,start:0},bots:[],samples:[]});
  try{this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{this.renderer=new SoftwareRenderer();}
  this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.outputColorSpace=THREE.SRGBColorSpace;container.appendChild(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','3D 차량 설계 및 주행 화면');
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#1e2932');this.scene.fog=new THREE.Fog('#1e2932',25,70);
  this.camera=new THREE.PerspectiveCamera(36,1,.08,3000);this.camera.position.set(5.5,2.8,6.8);
  this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,.6,0);this.controls.enableDamping=true;this.controls.minDistance=1.05;this.controls.maxDistance=17;this.controls.maxPolarAngle=Math.PI*.91;this.controls.autoRotateSpeed=.6;
  if(!this.renderer.isSoftware){const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.envTarget=pmrem.fromScene(room,.025);this.scene.environment=this.envTarget.texture;this.scene.environmentIntensity=.8;room.dispose();pmrem.dispose();}
  this.ambient=new THREE.HemisphereLight('#dceaf4','#333a3e',1.8);this.scene.add(this.ambient);
  this.sun=new THREE.DirectionalLight('#fff4e9',3.3);this.sun.position.set(5,9,6);this.sun.castShadow=true;this.sun.shadow.camera.left=-14;this.sun.shadow.camera.right=14;this.sun.shadow.camera.top=14;this.sun.shadow.camera.bottom=-14;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=80;this.sun.shadow.normalBias=.018;this.sun.shadow.bias=-.0001;this.scene.add(this.sun,this.sun.target);
  this.rim=new THREE.DirectionalLight('#b3d7f8',2);this.rim.position.set(-6,4,-4);this.scene.add(this.rim);this.fill=new THREE.DirectionalLight('#e4d7c9',1.2);this.fill.position.set(0,5,7);this.scene.add(this.fill);
  this.workshop=makeWorkshop();this.scene.add(this.workshop);this.track=null;this.car=makeCar(c,this.renderer.isSoftware||c.quality==='low');this.scene.add(this.car);this.effects=new VehicleEffects(this.scene,this.renderer.isSoftware);this.effects.group.visible=false;
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.setQuality(c.quality);this.setLighting(c.studioLight);this.resize();
  this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onEvent('그래픽 연결이 끊겼어. 자동 저장된 설계는 새로고침 후 복구할 수 있어.');});
  window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));window.addEventListener('blur',()=>this.pauseWhenHidden());document.addEventListener('visibilitychange',()=>{if(document.hidden)this.pauseWhenHidden();});
  this.last=performance.now();this.frames=0;this.fps=60;this.fpsTime=this.last;this.animate=this.animate.bind(this);requestAnimationFrame(this.animate);if(this.renderer.isSoftware)this.onEvent('호환 그래픽 모드 · 하드웨어 가속을 켜면 반사와 그림자까지 볼 수 있어.');
 }
 pauseWhenHidden(){this.keys={};if(this.mode==='drive'){this.paused=true;this.onEvent('pause');}}
 setQuality(q){this.renderer.setPixelRatio(q==='low'?1:Math.min(devicePixelRatio,q==='ultra'?2.5:1.75));this.renderer.shadowMap.enabled=q!=='low';const size=q==='ultra'?4096:2048;if(this.sun.shadow.mapSize.x!==size){this.sun.shadow.mapSize.set(size,size);this.sun.shadow.map?.dispose();this.sun.shadow.map=null;}this.resize();}
 setLighting(name){if(this.mode==='drive')return;const lights={softbox:{bg:'#1e2932',sun:3.3,rim:2,exposure:1.18},daylight:{bg:'#73838c',sun:4.2,rim:1.5,exposure:1.1},night:{bg:'#10151f',sun:1.4,rim:3,exposure:1.08}},l=lights[name]||lights.softbox;this.scene.background.set(l.bg);this.scene.fog.color.set(l.bg);this.sun.intensity=l.sun;this.rim.intensity=l.rim;this.renderer.toneMappingExposure=l.exposure;this.renderDirty=true;}
 resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderDirty=true;}
 key(e,down){if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||document.querySelector('dialog[open]'))return;if(this.mode!=='drive')return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','KeyR','KeyC','KeyQ','KeyE','KeyT'].includes(e.code))e.preventDefault();this.keys[e.code]=down;if(!down||e.repeat)return;
 if(e.code==='Escape'){this.paused=!this.paused;this.keys={};this.onEvent('pause');}if(e.code==='KeyR')this.reset();if(e.code==='KeyC')this.cameraMode=(this.cameraMode+1)%3;if(e.code==='KeyT')this.onEvent('telemetry');
 if(e.code==='KeyE'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear+1,1,this.config.gears);this.s.shiftTimer=.12;}if(e.code==='KeyQ'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear-1,1,this.config.gears);this.s.shiftTimer=.12;}}
 rebuild(c){this.config=c;this.p=calculate(c);this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(c,this.renderer.isSoftware||c.quality==='low');this.scene.add(this.car);this.renderDirty=true;setCarView(this.car,this.view);this.setQuality(c.quality);this.setLighting(c.studioLight);}
 setView(key,value){this.view[key]=value;this.renderDirty=true;setCarView(this.car,this.view);}
 cameraView(name){this.autoRotate=false;const l=this.car.userData.layout,powerZ=this.config.powertrain==='ev'?0:l.engineZ;const poses={perspective:[5.5,2.8,6.8],front:[0,1.3,8],side:[8,1.3,0],rear:[0,1.4,-8],top:[.01,10,0],bottom:[.01,-5.5,3],engine:[2.5,1.9,powerZ+2.3],wheel:[l.wheelX+1.7,l.R+.7,l.wb/2+1.6]};this.camera.position.set(...(poses[name]||poses.perspective));if(name==='engine'){this.setView('cutaway',true);this.controls.target.set(0,l.belt*.7,powerZ);}else if(name==='wheel'){this.setView('cutaway',false);this.controls.target.set(l.wheelX,l.R,l.wb/2);}else this.controls.target.set(0,name==='bottom'?.4:.65,0);this.workshop.visible=name!=='bottom';this.controls.update();this.renderDirty=true;}

 async start(){this.mode='drive';this.workshop.visible=false;this.effects.group.visible=true;this.controls.enabled=false;this.view={exploded:0,wireframe:false,open:false,cutaway:false};setCarView(this.car,this.view);if(this.track){this.scene.remove(this.track.group);disposeCar(this.track.group);}this.track=makeTrack(this.config.track,this.config.weather==='wet',this.renderer.isSoftware||this.config.quality==='low');this.scene.add(this.track.group);this.scene.background.set(this.config.weather==='wet'?'#93a6b0':this.config.track==='yas'?'#acc6d1':'#b9ccd6');this.scene.fog=new THREE.Fog(this.scene.background,180,this.renderer.isSoftware?550:this.config.weather==='wet'?850:1700);this.sun.intensity=this.config.weather==='wet'?1.9:3.2;this.renderer.toneMappingExposure=1.08;this.camera.fov=58;this.camera.updateProjectionMatrix();this.lap.best=null;this.reset();await this.audio.start();}
 reset(){
  if(this.s.exploded){this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(this.config,this.renderer.isSoftware||this.config.quality==='low');this.scene.add(this.car);}
  this.s=createState();this.keys={};this.paused=false;this.effects.reset();this.samples=[];this.lastSample=0;this.lastStage='normal';this.lastResult=false;const t=this.track;if(t){Object.assign(this.s,{x:t.spawn.x,z:t.spawn.z,yaw:t.spawn.yaw});this.camera.position.set(this.s.x-Math.sin(this.s.yaw)*9,t.spawn.y+4,this.s.z-Math.cos(this.s.yaw)*9);this.race=new RaceSession(t,this.config,this.p);this.cameraFollow={x:this.s.x,y:t.spawn.y,z:this.s.z};}
  this.bots.forEach(o=>{this.scene.remove(o);disposeCar(o);});this.bots=this.race?.bots.map(b=>{const model=opponentCar(b.color);this.scene.add(model);return model;})||[];this.lap={count:0,best:this.lap.best,last:null,start:0};this.onEvent('reset');
 }
 stop(){this.mode='build';this.paused=false;this.keys={};if(this.track)this.track.group.visible=false;this.bots.forEach(b=>b.visible=false);this.effects.group.visible=false;this.workshop.visible=true;this.controls.enabled=true;this.scene.fog=new THREE.Fog('#1e2932',25,70);this.sun.position.set(5,9,6);this.sun.target.position.set(0,0,0);this.car.position.set(0,0,0);this.car.rotation.set(0,0,0);this.camera.fov=36;this.camera.updateProjectionMatrix();this.rebuild(this.config);this.cameraView('perspective');}
 drive(dt){const s=this.s,c=this.config,t=this.track;let n=t.nearest(s.x,s.z);
  if(!this.paused){
   if(this.race.countdown<=0){const input={gas:this.keys.KeyW||this.keys.ArrowUp,brake:this.keys.KeyS||this.keys.ArrowDown,steer:(this.keys.KeyA||this.keys.ArrowLeft?1:0)-(this.keys.KeyD||this.keys.ArrowRight?1:0),handbrake:this.keys.Space};let remain=dt;while(remain>0){const d=Math.min(remain,1/120);stepVehicle(s,input,c,this.p,d,n.road?'road':'grass');const gravity=-9.81*(n.grade||0)*d;s.vx+=Math.sin(n.yaw||0)*gravity;s.vz+=Math.cos(n.yaw||0)*gravity;remain-=d;}}
   n=t.nearest(s.x,s.z);this.surface=n.road?'ASPHALT':'OFF TRACK';
   if(t.type!=='skidpad'&&n.distance>t.halfWidth+3.35&&n.distance<t.halfWidth+15){const dx=(s.x-n.x)/n.distance,dz=(s.z-n.z)/n.distance,out=s.vx*dx+s.vz*dz;if(out>0){s.damage=clamp(s.damage+Math.abs(out)*1.7,0,100);s.vx-=dx*out*1.35;s.vz-=dz*out*1.35;s.x=n.x+dx*(t.halfWidth+3.3);s.z=n.z+dz*(t.halfWidth+3.3);s.speed*=.65;}}
   if(t.type==='skidpad'&&Math.hypot(s.x,s.z)>400){this.reset();return;}
   this.race.update(dt,s,n);const lap=t.closed?(this.race.player.laps||0):0;if(lap>this.lap.count){const time=this.race.time-this.lap.start;this.lap.last=time;this.lap.best=this.lap.best===null?time:Math.min(this.lap.best,time);this.lap.count=lap;this.lap.start=this.race.time;this.onEvent('lap');}
   for(let i=0;i<this.race.bots.length;i++){const b=this.race.bots[i],q=t.at(b.distance),m=this.bots[i];m.position.set(q.x+q.nx*b.lane,q.y,q.z+q.nz*b.lane);m.rotation.set(-Math.atan(q.grade||0),q.yaw,0);m.visible=Math.hypot(m.position.x-s.x,m.position.z-s.z)<800;
    if(m.visible&&Math.hypot(m.position.x-s.x,m.position.z-s.z)<2.25&&Math.abs(q.y-n.y)<2){const dx=s.x-m.position.x,dz=s.z-m.position.z,dist=Math.max(.1,Math.hypot(dx,dz));s.vx+=dx/dist*dt*9;s.vz+=dz/dist*dt*9;s.damage=clamp(s.damage+dt*3,0,100);}}
   if(s.thermalStage!==this.lastStage){this.lastStage=s.thermalStage;this.onEvent('thermal');}
   if(this.race.finish&&!this.lastResult){this.lastResult=true;this.paused=true;this.keys={};this.onEvent('finish');}
   if(s.elapsed-this.lastSample>.15){this.lastSample=s.elapsed;this.samples.push({time:s.elapsed,speed:Math.abs(s.speed)*3.6,rpm:s.rpm,temp:s.temp,tire:s.tireTemp,brake:s.brakeTemp,slip:s.slip,battery:s.battery,gLong:s.gLong,gLat:s.gLat,throttle:s.throttle,braking:s.braking});if(this.samples.length>12000)this.samples.shift();}
  }
  this.groundY=n.y||0;this.grade=(n.grade||0)*Math.cos(s.yaw-(n.yaw||0));t.update?.(s.z);
  this.car.position.set(s.x,this.groundY,s.z);this.car.rotation.set(-Math.atan(this.grade)-s.throttle*.018+s.braking*.03,s.yaw,clamp(s.yawRate*s.speed*.0017,-.06,.06));
  if(s.exploded){const age=s.explosionAge;for(const g of this.car.userData.hoods){g.position.y=g.userData.base.y+Math.max(0,Math.sin(Math.min(1,age/2)*Math.PI)*2.7);g.rotation.z=Math.min(1,age/2)*.7;}if(!this.car.userData.burned){this.car.userData.burned=true;const mats=new Set();this.car.traverse(o=>{if(o.isMesh&&o.material.isMeshPhysicalMaterial&&!o.material.transparent)mats.add(o.material);});mats.forEach(m=>{m.color.multiplyScalar(.22);m.roughness=.95;});}}
  const forward=new THREE.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw)),pos=new THREE.Vector3(s.x,this.groundY,s.z);let targetPos,look;
  if(this.cameraMode===0){targetPos=pos.clone().addScaledVector(forward,-8.4-Math.abs(s.speed)*.025);targetPos.y+=3.6;look=pos.clone().addScaledVector(forward,9);look.y+=1.05;}
  else if(this.cameraMode===1){targetPos=pos.clone().addScaledVector(forward,1.15);targetPos.y+=1.05+c.rideHeight/100;look=pos.clone().addScaledVector(forward,30);look.y+=1.1+this.grade*30;}
  else{targetPos=pos.clone().addScaledVector(forward,-7);targetPos.y+=20;look=pos.clone().addScaledVector(forward,10);}
  const camGround=t.nearest(targetPos.x,targetPos.z).y||0;targetPos.y=Math.max(camGround+.5,targetPos.y);if(this.cameraFollow){this.camera.position.x+=s.x-this.cameraFollow.x;this.camera.position.y+=this.groundY-this.cameraFollow.y;this.camera.position.z+=s.z-this.cameraFollow.z;}this.cameraFollow={x:s.x,y:this.groundY,z:s.z};this.camera.position.lerp(targetPos,this.cameraMode===1?1:1-Math.exp(-dt*7));this.camera.lookAt(look);this.sun.position.set(s.x+12,this.groundY+18,s.z+8);this.sun.target.position.set(s.x,this.groundY,s.z);
  if(!this.paused){for(const w of this.car.userData.wheels){w.spin.rotation.x+=s.speed/this.p.radius*dt;w.pivot.rotation.y=w.front?s.steer:0;}this.effects.update(dt,s,c,this.groundY,this.camera);}
  for(const l of this.car.userData.brakeLights)l.material.emissiveIntensity=s.braking>.1?5:1.3;if(c.activeAero&&this.car.userData.wing)this.car.userData.wing.rotation.x=-(s.braking>.1?30:Math.abs(s.steer)<.02&&s.speed>30?2:c.wingAngle)*Math.PI/180;
 }
 animate(now){requestAnimationFrame(this.animate);const dt=Math.min((now-this.last)/1000,.12);this.last=now;this.frames++;if(now-this.fpsTime>800){this.fps=Math.round(this.frames*1000/(now-this.fpsTime));this.frames=0;this.fpsTime=now;}
  if(this.mode==='drive')this.drive(dt);else{this.controls.autoRotate=this.autoRotate;this.controls.update();}
  this.audio.update(this.s,this.config,this.mode==='drive'&&!this.paused&&!this.s.exploded);
  if(!this.renderer.isSoftware||this.mode==='drive'||this.autoRotate||this.renderDirty||!this.previousCamera||this.previousCamera.distanceToSquared(this.camera.position)>.00001){this.renderer.render(this.scene,this.camera);this.previousCamera=this.camera.position.clone();this.renderDirty=false;}if(!this.lastUI||now-this.lastUI>100){this.onFrame(this.s,this);this.lastUI=now;}
 }
}
