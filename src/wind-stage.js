import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {makeCar,disposeCar} from './car.js';
import {updateCarConfig} from './car-update.js';
import {compileCarRender} from './render-batches.js';
import {SoftwareRenderer} from './software-renderer.js';
import {WindRenderCache} from './wind-render-cache.js';
import {smokeField,SmokePool,SmokeCompositor,smokeKernel} from './wind-smoke.js';

export class WindStage{
 constructor(container,config,{software=false,playing=true}={}){
  this.container=container;this.config={...config};this.playing=playing;this.settings={yaw:0,emitter:'all'};this.frame=0;this.last=0;this.stopped=false;this.dirty=true;this.stats={solidFrames:0,smokeFrames:0};
  if(!software){try{this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});}catch{software=true;}}
  if(software)this.renderer=new SoftwareRenderer();
  this.software=software;const r=this.renderer;r.setPixelRatio(Math.min(devicePixelRatio||1,config.quality==='low'?1:1.5));r.outputColorSpace=THREE.SRGBColorSpace;r.toneMapping=THREE.ACESFilmicToneMapping;r.toneMappingExposure=1.1;
  container.appendChild(r.domElement);r.domElement.setAttribute('aria-label','실제 차량 3D 모델과 연기 입자 풍동. 드래그로 회전하고 휠로 확대');
  this.scene=new THREE.Scene();this.scene.background=new THREE.Color('#101c26');this.camera=new THREE.PerspectiveCamera(39,1,.08,60);
  this.scene.add(new THREE.HemisphereLight('#dcecff','#30363c',2));const key=new THREE.DirectionalLight('#fff4e4',3.5);key.position.set(4,7,5);const rim=new THREE.DirectionalLight('#b9d9ff',2.7);rim.position.set(-5,4,-4);this.scene.add(key,rim);
  if(!software){const pmrem=new THREE.PMREMGenerator(r),room=new RoomEnvironment();this.environment=pmrem.fromScene(room,.04);this.scene.environment=this.environment.texture;this.scene.environmentIntensity=.65;room.dispose();pmrem.dispose();}
  this.chamber=new THREE.Group();this.scene.add(this.chamber);const floor=new THREE.Mesh(new THREE.PlaneGeometry(12,18),new THREE.MeshStandardMaterial({color:'#1b2932',roughness:.85}));floor.rotation.x=-Math.PI/2;floor.position.y=-.008;this.chamber.add(floor);
  const lineGeo=new THREE.BoxGeometry(.025,.003,14),lineMat=new THREE.MeshBasicMaterial({color:'#30424b'});
  for(let x=-5;x<=5;x++){const line=new THREE.Mesh(lineGeo,lineMat);line.position.set(x,-.004,0);this.chamber.add(line);}
  for(let z=-6;z<=6;z++){const line=new THREE.Mesh(lineGeo,lineMat);line.rotation.y=Math.PI/2;line.scale.z=.72;line.position.set(0,-.003,z);this.chamber.add(line);}
  this.car=makeCar(config,software||config.quality==='low');if(!software)compileCarRender(this.car);this.scene.add(this.car);
  this.pool=new SmokePool(smokeField(config,this.settings),software?2400:3600);this.compositor=software?new SmokeCompositor():null;
  if(!software){this.smokeScene=new THREE.Scene();if(r.extensions.has('EXT_color_buffer_float'))this.gpuCache=new WindRenderCache(r);this.createPoints();}
  this.controls=new OrbitControls(this.camera,r.domElement);this.controls.enableDamping=false;this.controls.minDistance=3;this.controls.maxDistance=18;this.controls.maxPolarAngle=Math.PI*.49;
  this.change=()=>{this.dirty=true;this.schedule();};this.controls.addEventListener('change',this.change);
  this.visibility=()=>{this.last=0;if(document.hidden){cancelAnimationFrame(this.frame);this.frame=0;}else this.schedule();};document.addEventListener('visibilitychange',this.visibility);
  this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(container);this.setView('three');this.resize();
 }
 createPoints(){
  const pool=this.pool,g=new THREE.BufferGeometry();
  for(const [name,array,size]of [['position',pool.positions,3],['color',pool.colors,3],['radius',pool.sizes,1],['alpha',pool.opacity,1],['tangent',pool.tangents,3],['stretch',pool.stretch,1]])g.setAttribute(name,new THREE.BufferAttribute(array,size).setUsage(THREE.DynamicDrawUsage));
  const kernel=smokeKernel(),pixels=new Uint8Array(32*32*4);for(let i=0;i<kernel.length;i++){pixels[i*4]=pixels[i*4+1]=pixels[i*4+2]=255;pixels[i*4+3]=Math.round(kernel[i]*255);}
  this.smokeTexture=new THREE.DataTexture(pixels,32,32,THREE.RGBAFormat);this.smokeTexture.magFilter=this.smokeTexture.minFilter=THREE.LinearFilter;this.smokeTexture.needsUpdate=true;
  const m=new THREE.ShaderMaterial({transparent:true,depthTest:!this.gpuCache,depthWrite:false,uniforms:{solidDepth:{value:this.gpuCache?.target.depthTexture||null},screenSize:{value:this.gpuCache?.size||new THREE.Vector2(1,1)},useSolidDepth:{value:!!this.gpuCache},height:{value:400},aspect:{value:1},mask:{value:this.smokeTexture}},vertexShader:`
   attribute float radius; attribute float alpha; attribute vec3 color; attribute vec3 tangent; attribute float stretch;
   uniform float height; uniform float aspect; varying vec3 tint; varying float opacity; varying vec2 axis; varying float elongation;
   void main(){
    vec4 v=modelViewMatrix*vec4(position,1.0);vec4 a=projectionMatrix*v;vec4 b=projectionMatrix*(v+modelViewMatrix*vec4(tangent,0.0));
    vec2 delta=vec2((b.x/b.w-a.x/a.w)*aspect,-(b.y/b.w-a.y/a.w));axis=length(delta)>.000001?normalize(delta):vec2(1.0,0.0);
    gl_Position=a;gl_PointSize=clamp(radius*stretch*height*projectionMatrix[1][1]/max(.01,-v.z),1.0,150.0);tint=color;opacity=alpha;elongation=stretch;
   }`,fragmentShader:`
   uniform sampler2D mask; uniform sampler2D solidDepth; uniform vec2 screenSize; uniform bool useSolidDepth; varying vec3 tint; varying float opacity; varying vec2 axis; varying float elongation;
   void main(){
    if(useSolidDepth && gl_FragCoord.z>texture2D(solidDepth,gl_FragCoord.xy/screenSize).r+.000001)discard;
    vec2 p=gl_PointCoord-.5;vec2 uv=vec2(dot(p,axis),dot(p,vec2(-axis.y,axis.x))*elongation)+.5;
    if(any(lessThan(uv,vec2(0.0)))||any(greaterThan(uv,vec2(1.0))))discard;
    float a=texture2D(mask,uv).a*opacity;if(a<.003)discard;gl_FragColor=vec4(tint,a);
    #include <colorspace_fragment>
   }`});
  this.points=new THREE.Points(g,m);this.points.frustumCulled=false;this.points.renderOrder=5;(this.gpuCache?this.smokeScene:this.scene).add(this.points);
 }
 resize(){
  if(this.stopped)return;const w=Math.max(1,this.container.clientWidth),h=Math.max(1,this.container.clientHeight);this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();
  this.gpuCache?.resize(this.renderer);
  if(this.points){this.points.material.uniforms.height.value=h*this.renderer.getPixelRatio();this.points.material.uniforms.aspect.value=w/h;}this.background=null;this.dirty=true;this.schedule();
 }
 setView(view){
  if(this.stopped)return;
  const L=this.pool.field.layout.L,scale=Math.max(1,L/2.3),positions={three:[5.3,2.65,5.15],side:[6.65,1.45,0],top:[0,8.2,.001],rear:[3.9,2.3,-6.25]};
  this.camera.position.fromArray(positions[view]||positions.three).multiplyScalar(scale);this.controls.target.set(0,.67,-.55);this.controls.update();this.dirty=true;this.schedule();
 }
 setConfig(config){
  if(this.stopped)return;
  if(!updateCarConfig(this.car,config)){this.scene.remove(this.car);disposeCar(this.car);this.car=makeCar(config,this.software||config.quality==='low');if(!this.software)compileCarRender(this.car);this.scene.add(this.car);}
  this.config={...config};this.pool.setField(smokeField(config,this.settings));this.dirty=true;this.schedule();
 }
 setFlow(values){
  if(this.stopped)return;
  let rebuild=false;for(const key of ['yaw','emitter'])if(values[key]!==undefined&&values[key]!==this.settings[key]){this.settings[key]=values[key];rebuild=true;}
  for(const key of ['speed','density','turbulence','layer'])if(values[key]!==undefined)this.pool[key]=values[key];
  if(rebuild)this.pool.setField(smokeField(this.config,this.settings));else this.pool.step(0);this.schedule();
 }
 setPlaying(playing){if(this.stopped)return;this.playing=playing;this.last=0;if(!playing){cancelAnimationFrame(this.frame);this.frame=0;}this.schedule();}
 schedule(){if(!this.stopped&&!document.hidden&&!this.frame)this.frame=requestAnimationFrame(now=>this.tick(now));}
 tick(now){
  this.frame=0;if(this.stopped)return;if(!this.container.isConnected)return this.dispose();if(document.hidden){this.last=0;return;}
  const elapsed=this.last?(now-this.last)/1000:0;
  if(this.playing&&!this.dirty&&this.last&&elapsed<1/30){this.schedule();return;}
  this.pool.step(this.playing?elapsed:0);this.last=now;
  if(this.software){
   if(this.dirty||!this.background){this.renderer.render(this.scene,this.camera);if(!this.background||this.background.length!==this.renderer.frame.data.length)this.background=new Uint8ClampedArray(this.renderer.frame.data.length);this.background.set(this.renderer.frame.data);this.stats.solidFrames++;}
   this.compositor.draw(this.renderer,this.camera,this.pool,this.background);
  }else{
   const g=this.points.geometry;g.setDrawRange(0,this.pool.count);for(const a of Object.values(g.attributes)){a.clearUpdateRanges();a.addUpdateRange(0,this.pool.count*a.itemSize);a.needsUpdate=true;}
   if(this.gpuCache){if(this.gpuCache.render(this.renderer,this.scene,this.camera,this.smokeScene,this.dirty))this.stats.solidFrames++;}
   else{this.renderer.render(this.scene,this.camera);this.stats.solidFrames++;}
  }
  this.stats.smokeFrames++;this.dirty=false;if(this.playing)this.schedule();
 }
 dispose(){
  if(this.stopped)return;this.stopped=true;cancelAnimationFrame(this.frame);this.frame=0;this.observer.disconnect();document.removeEventListener('visibilitychange',this.visibility);this.controls.removeEventListener('change',this.change);this.controls.dispose();disposeCar(this.car);
  const geometries=new Set(),materials=new Set();this.chamber.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
  this.gpuCache?.dispose();this.smokeScene?.clear();this.points?.geometry.dispose();this.points?.material.dispose();this.smokeTexture?.dispose();this.environment?.dispose();this.renderer.dispose?.();this.renderer.forceContextLoss?.();this.renderer.domElement.remove();this.background=null;this.scene.clear();this.chamber.clear();this.gpuCache=this.smokeScene=this.car=this.pool=this.points=this.compositor=this.renderer=this.controls=this.environment=this.smokeTexture=null;
 }
}
