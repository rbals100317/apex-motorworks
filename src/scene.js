import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeCar,setCarView,disposeCar} from './car.js';
import {makeWorkshop,makeTrack} from './world.js';
import {calculate,createState,stepVehicle,clamp} from './physics.js';
import {EngineAudio} from './audio.js';
import {SoftwareRenderer} from './software-renderer.js';
export class VehicleScene{
 constructor(container,c,onFrame,onEvent){
 this.container=container;this.config=c;this.onFrame=onFrame;this.onEvent=onEvent;this.mode='build';this.paused=false;this.keys={};this.cameraMode=0;this.view={exploded:0,wireframe:false,open:false};this.autoRotate=false;this.s= createState();this.p=calculate(c);this.audio=new EngineAudio();this.lap={count:0,best:null,last:null,start:0,next:1};
 try{this.renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});}catch{this.renderer=new SoftwareRenderer();}this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;this.renderer.toneMapping=THREE.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.3;container.appendChild(this.renderer.domElement);this.renderer.domElement.setAttribute('aria-label','3D 차량 설계 및 주행 화면');
 this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#202a30');this.scene.fog=new THREE.Fog('#202a30',25,70);
 this.camera=new THREE.PerspectiveCamera(36,1,.08,2200);this.camera.position.set(6,3.2,7.6);
 this.controls=new OrbitControls(this.camera,this.renderer.domElement);this.controls.target.set(0,.6,0);this.controls.enableDamping=true;this.controls.minDistance=3.4;this.controls.maxDistance=17;this.controls.maxPolarAngle=Math.PI*.91;this.controls.autoRotateSpeed=.6;
 if(!this.renderer.isSoftware){const pmrem=new THREE.PMREMGenerator(this.renderer),room=new RoomEnvironment();this.env=pmrem.fromScene(room,.04).texture;this.scene.environment=this.env;room.dispose();pmrem.dispose();}
 this.ambient=new THREE.HemisphereLight('#dceaf4','#525249',2);this.scene.add(this.ambient);
 this.sun=new THREE.DirectionalLight('#fff2dd',4.2);this.sun.position.set(5,9,6);this.sun.castShadow=true;this.sun.shadow.mapSize.set(2048,2048);this.sun.shadow.camera.left=-12;this.sun.shadow.camera.right=12;this.sun.shadow.camera.top=12;this.sun.shadow.camera.bottom=-12;this.sun.shadow.camera.near=.5;this.sun.shadow.camera.far=60;this.sun.shadow.normalBias=.025;this.scene.add(this.sun,this.sun.target);
 const rim=new THREE.DirectionalLight('#b3d7f8',2.5);rim.position.set(-6,4,-4);this.scene.add(rim);
 this.workshop=makeWorkshop();this.scene.add(this.workshop);this.track=null;this.car=makeCar(c,this.renderer.isSoftware);this.scene.add(this.car);
 this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.resize();
 this.renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();this.onEvent('그래픽 연결이 끊겼어. 설계는 저장돼 있으니 페이지를 새로고침해줘.');});
 window.addEventListener('keydown',e=>this.key(e,true));window.addEventListener('keyup',e=>this.key(e,false));window.addEventListener('blur',()=>{this.keys={};if(this.mode==='drive'){this.paused=true;this.onEvent('pause');}});document.addEventListener('visibilitychange',()=>{if(document.hidden&&this.mode==='drive'){this.keys={};this.paused=true;this.onEvent('pause');}});
 this.last=performance.now();this.frames=0;this.fps=60;this.fpsTime=this.last;this.animate=this.animate.bind(this);requestAnimationFrame(this.animate);if(this.renderer.isSoftware)this.onEvent('호환 그래픽 모드로 실행 중이야. 하드웨어 가속을 켜면 화질과 성능이 좋아져.');
 }
 resize(){const w=this.container.clientWidth,h=this.container.clientHeight;if(w<1||h<1)return;this.renderer.setSize(w,h,false);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderDirty=true;}
 key(e,down){if(/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName)||document.querySelector('dialog[open]'))return;if(this.mode!=='drive')return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space','Escape','KeyR','KeyC','KeyQ','KeyE'].includes(e.code))e.preventDefault();this.keys[e.code]=down;if(!down||e.repeat)return;if(e.code==='Escape'){this.paused=!this.paused;this.keys={};this.onEvent('pause');}if(e.code==='KeyR')this.reset();if(e.code==='KeyC')this.cameraMode=(this.cameraMode+1)%3;if(e.code==='KeyE'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear+1,1,this.config.gears);this.s.shiftTimer=.12;}if(e.code==='KeyQ'&&this.config.gearbox!=='auto'){this.s.gear=clamp(this.s.gear-1,1,this.config.gears);this.s.shiftTimer=.12;}}
 rebuild(c){this.config=c;this.p=calculate(c);this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(c,this.renderer.isSoftware);this.scene.add(this.car);this.renderDirty=true;setCarView(this.car,this.view);this.renderer.setPixelRatio(c.quality==='low'?1:Math.min(devicePixelRatio,1.6));this.renderer.shadowMap.enabled=c.quality!=='low';}
 setView(key,value){this.view[key]=value;this.renderDirty=true;setCarView(this.car,this.view);}
 cameraView(name){this.autoRotate=false;const d=8;const poses={perspective:[6,3.2,7.6],front:[0,1.3,d],side:[d,1.3,0],rear:[0,1.4,-d],top:[.01,10,0],bottom:[.01,-5.5,3]};this.camera.position.set(...poses[name]);this.controls.target.set(0,name==='bottom'?.4:.6,0);this.workshop.visible=name!=='bottom';this.controls.update();}
 async start(){this.mode='drive';this.workshop.visible=false;this.controls.enabled=false;this.view={exploded:0,wireframe:false,open:false};setCarView(this.car,this.view);if(this.track){this.scene.remove(this.track.group);disposeCar(this.track.group);}this.track=makeTrack(this.config.track,this.config.weather==='wet');this.scene.add(this.track.group);this.scene.background.set(this.config.weather==='wet'?'#93a6b0':'#b9ccd6');this.scene.fog=new THREE.Fog(this.config.weather==='wet'?'#93a6b0':'#b9ccd6',180,this.renderer.isSoftware?400:this.config.weather==='wet'?650:1100);this.sun.intensity=this.config.weather==='wet'?2:3.2;this.renderer.toneMappingExposure=1.15;this.camera.fov=58;this.camera.updateProjectionMatrix();this.lap.best=null;this.reset();await this.audio.start();}
 reset(){this.s=createState();this.keys={};this.paused=false;const t=this.track;if(t){this.s.x=t.spawn.x;this.s.z=t.spawn.z;this.s.yaw=t.spawn.yaw;this.camera.position.set(this.s.x-Math.sin(this.s.yaw)*9,4,this.s.z-Math.cos(this.s.yaw)*9);}this.lap={count:0,best:this.lap.best,last:null,start:0,next:1};}
 stop(){this.mode='build';this.paused=false;this.keys={};if(this.track)this.track.group.visible=false;this.workshop.visible=true;this.controls.enabled=true;this.scene.background.set('#202a30');this.scene.fog=new THREE.Fog('#202a30',25,70);this.sun.position.set(5,9,6);this.sun.target.position.set(0,0,0);this.sun.intensity=4.2;this.renderer.toneMappingExposure=1.3;this.car.position.set(0,0,0);this.car.rotation.set(0,0,0);this.car.visible=true;this.camera.fov=36;this.camera.updateProjectionMatrix();this.cameraView('perspective');}
 animate(now){requestAnimationFrame(this.animate);let dt=Math.min((now-this.last)/1000,.2);this.last=now;this.frames++;if(now-this.fpsTime>800){this.fps=Math.round(this.frames*1000/(now-this.fpsTime));this.frames=0;this.fpsTime=now;}
 const s=this.s,c=this.config;
 if(this.mode==='drive'){
 if(!this.paused){const input={gas:this.keys.KeyW||this.keys.ArrowUp,brake:this.keys.KeyS||this.keys.ArrowDown,steer:(this.keys.KeyA||this.keys.ArrowLeft?1:0)-(this.keys.KeyD||this.keys.ArrowRight?1:0),handbrake:this.keys.Space};const nearest=this.track.nearest(s.x,s.z);let remain=dt;while(remain>0){const d=Math.min(remain,1/120);stepVehicle(s,input,c,this.p,d,nearest.road?'road':'grass');remain-=d;}
 const n=this.track.nearest(s.x,s.z);this.surface=n.road?'ASPHALT':'OFF TRACK';
 if(this.track.type!=='skidpad'&&n.distance>this.track.halfWidth+3.5&&n.distance<this.track.halfWidth+9){const dx=(s.x-n.x)/n.distance,dz=(s.z-n.z)/n.distance,out=s.vx*dx+s.vz*dz;if(out>0){s.damage=clamp(s.damage+Math.abs(out)*1.7,0,100);s.vx-=dx*out*1.35;s.vz-=dz*out*1.35;s.x=n.x+dx*(this.track.halfWidth+3.45);s.z=n.z+dz*(this.track.halfWidth+3.45);s.speed*=.65;}}
 if(this.track.type==='highway'&&n.index>=795){this.onEvent('직선 테스트를 완주했어. R 키로 다시 출발할 수 있어.');this.paused=true;}
 if(this.track.type==='skidpad'&&Math.hypot(s.x,s.z)>400){this.reset();this.onEvent('테스트 구역의 출발점으로 돌아왔어.');}
 if(this.track.type==='circuit'){const q=Math.min(3,Math.floor(n.index/200));if(q===this.lap.next){this.lap.next=(this.lap.next+1)%4;if(q===0){const time=s.elapsed-this.lap.start;this.lap.last=time;this.lap.best=this.lap.best===null?time:Math.min(this.lap.best,time);this.lap.count++;this.lap.start=s.elapsed;this.onEvent('lap');}}}
 }
 this.car.position.set(s.x,0,s.z);this.car.rotation.set(clamp(-s.throttle*.018+s.braking*.03,-.04,.04),s.yaw,clamp(s.yawRate*s.speed*.0017,-.06,.06));
 const forward=new THREE.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw));const pos=new THREE.Vector3(s.x,0,s.z);let targetPos,look;
 if(this.cameraMode===0){targetPos=pos.clone().addScaledVector(forward,-8.4-Math.abs(s.speed)*.025);targetPos.y=3.6;look=pos.clone().addScaledVector(forward,8);look.y=1;}
 else if(this.cameraMode===1){targetPos=pos.clone().addScaledVector(forward,1.15);targetPos.y=1.05+c.rideHeight/100;look=pos.clone().addScaledVector(forward,30);look.y=1.1;}
 else {targetPos=pos.clone().addScaledVector(forward,-7);targetPos.y=20;look=pos.clone().addScaledVector(forward,10);}
 this.camera.position.lerp(targetPos,this.cameraMode===1?1:1-Math.exp(-dt*7));this.camera.lookAt(look);this.sun.position.set(s.x+12,18,s.z+8);this.sun.target.position.set(s.x,0,s.z);
 for(const w of this.car.userData.wheels){w.spin.rotation.x+=s.speed/this.p.radius*dt;w.pivot.rotation.y=w.front?s.steer:0;}
 for(const l of this.car.userData.brakeLights)l.material.emissiveIntensity=s.braking>.1?5:1.3;
 if(c.activeAero&&this.car.userData.wing)this.car.userData.wing.rotation.x=-(s.braking>.1?30:Math.abs(s.steer)<.02&&s.speed>30?2:c.wingAngle)*Math.PI/180;
 }else{this.controls.autoRotate=this.autoRotate;this.controls.update();}
 this.audio.update(s,c,this.mode==='drive'&&!this.paused);if(!this.renderer.isSoftware||this.mode==='drive'||this.autoRotate||this.renderDirty||!this.previousCamera||this.previousCamera.distanceToSquared(this.camera.position)>.00001){this.renderer.render(this.scene,this.camera);this.previousCamera=this.camera.position.clone();this.renderDirty=false;}if(!this.lastUI||now-this.lastUI>70){this.onFrame(s,this);this.lastUI=now;}
 }
}
