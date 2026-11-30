import * as THREE from 'three';
import {createCarMaterials} from './car-materials.js';
import {restoreComponentVisibility} from './part-info.js';
import {DEFAULT} from './config.js';
import {vehicleLayout} from './vehicle-layout.js';
import {modelKit} from './model-kit.js';
import {buildCockpit} from './cockpit-model.js';
import {buildBody} from './bodywork.js';
import {buildMechanicals,buildWheels} from './mechanicals.js';
import {setRenderBatching} from './render-batches.js';
import {buildUnderbodyAero} from './aero-underbody.js';
const vec=a=>new THREE.Vector3(...a);
export function makeCar(input,low=false){
 const c={...DEFAULT,...input},l=vehicleLayout(c),k=modelKit(low),root=new THREE.Group(),parts=[],wheels=[],doors=[],hoods=[],brakeLights=[],rig={needles:[],pedals:[],pulleys:[]};
 const {m,textures}=createCarMaterials(c,low);
 function part(category,name){const g=new THREE.Group();g.name=name;g.userData.category=category;parts.push(g);root.add(g);return g;}
 const ctx={c,l,k,m,part,root,parts,wheels,doors,hoods,brakeLights,rig,low};
 if(low){m.contactShadow=new THREE.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.025,depthWrite:false,side:THREE.DoubleSide});const shadow=part('shadow','Soft contact shadow');for(let i=0;i<8;i++){const o=k.mesh(shadow,new THREE.CircleGeometry(1,28),m.contactShadow,0,.009+i*.0001,0);o.rotation.x=-Math.PI/2;o.scale.set(l.W*(1.07-i*.025),l.L*(1.02-i*.027),1);o.castShadow=false;}}
 buildMechanicals(ctx);buildWheels(ctx);
 let body;if(c.body==='formula')buildFormula(ctx);else{body=buildBody(ctx);buildCockpit(ctx);}
 const wing=buildAero(ctx,body);
 // Batch rigid details by material, preserving every hinge/pivot as a group.
 k.batch(root);const buildStats=k.finish(root);
 root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))o.userData.occluder=[m.paint,m.leather,m.upholstery,m.rubber].includes(o.material);});
 root.traverse(g=>{if(g.userData.detail)g.userData.detailBase=g.position.clone();});
 parts.forEach(g=>{g.userData.base=g.position.clone();g.userData.baseRotation=g.rotation.clone();});
 root.userData={buildStats,parts,wheels,doors,hoods,wing,brakeLights,config:c,layout:l,rig,materials:m,ownedMaterials:Object.values(m),textures,ownedTextures:Object.values(textures).filter(Boolean)};
 setCarView(root,{});
 return root;
}
function buildAero(ctx,body){
 const {c,l,k,m,part}=ctx,{L,W,floor,belt,roof,roofRear,shape}=l,{box,rod,pipe,grid,bolts}=k,g=part('aero','Aero surfaces and mounts');
 if(c.body!=='formula')buildUnderbodyAero(ctx,g);
 else{
  // The open-wheel car retains its separate floor and front-wing extensions.
  if(c.flatFloor)box(g,W*1.63,.025,L*1.73,m.carbon,0,floor,0,.025);
  if(c.splitter>0){grid(g,16,2,(u,v)=>{const x=(u*2-1)*W*.94,z=L-.18+v*(.19+c.splitter/100)-.1*Math.abs(x/W)**3;return[x,floor+.03,z];},m.trim,true);for(const s of [-1,1])rod(g,[s*W*.6,floor+.05,L+.04],[s*W*.6,floor+.19,L-.05],.006,m.chrome);}
  for(const s of [-1,1]){if(c.sideSkirt!=='standard')box(g,.12,.035,c.wheelbase-.72,m.trim,s*W,floor+.024,0,.018);for(let i=0;i<c.canards;i++){const z=L*.82,y=floor+.2+i*.09;grid(g,4,2,(u,v)=>[s*(l.width(z)+v*.13),y+v*.025,z+(u-.5)*.27],m.trim,s>0);}}
  if(c.diffuser>0){const dz=-L+.26;const plate=box(g,W*1.45,.025,.53,m.carbon,0,floor+.067,dz,.015);plate.rotation.x=-.17;for(let i=0;i<c.diffuser*2+1;i++){const x=-W*.64+i/(c.diffuser*2)*W*1.28;grid(g,1,1,(u,v)=>[x,floor+.03+v*.12+u*.05,-L+.48-u*.51],m.trim);}}
 }
 let wing=null;
 if(c.wing!=='none'){
  const z=-L+.19-(c.wing==='longtail'?.15:0),mountY=l.deckY(0,-L+.27),wy=mountY+c.wingHeight/100,ww=Math.min(c.wingWidth/100,W*2.3),chord=c.wing==='street'?.22:.34;
  wing=new THREE.Group();g.add(wing);wing.position.set(0,wy,z);wing.rotation.x=-c.wingAngle*Math.PI/180;
  // Closed lenticular airfoil, with the trailing edge meeting at a thin seam.
  for(const side of [-1,1])grid(wing,8,16,(u,v)=>{const x=(u-.5)*ww,t=v,y=side*Math.sin(t*Math.PI)*.024;return[x,y,(t-.5)*chord];},m.trim,side<0);
  if(c.wing==='formula'){const flap=box(wing,ww*.97,.025,.13,m.trim,0,.074,-.12,.012);flap.rotation.x=-.1;}
  for(const s of [-1,1]){
   box(wing,.018,.14,chord+.04,m.paint,s*ww/2,.02,0,.015);
   const x=s*Math.min(.45,ww*.3);
   box(g,.11,.018,.17,m.darkMetal,x,mountY+.01,-L+.28,.01);
   if(c.wing==='swan')pipe(g,[[x,mountY+.02,-L+.28],[x,wy+.1,z-.1],[x,wy+.1,z+.04],[x,wy+.024,z+.04]],.019,m.carbon);
   else{const stand=box(g,.026,wy-mountY,.11,m.trim,x,(wy+mountY)/2,z,.008);}
   bolts(g,[-.04,.04].map(d=>[x,mountY+.025,-L+.28+d]),m.chrome,'y',.008);
  }
 }
 if(c.spoiler==='roof'&&body&&!shape.open)box(body.cabin,l.roofW*2,.045,.22,m.trim,0,roof+.03,roofRear-.035,.02);
 else if(c.spoiler!=='none'&&c.spoiler!=='roof'){
  grid(g,18,3,(u,v)=>{const x=(u*2-1)*W*.78,z=-L+.05+v*.13,y=l.deckY(x,z)+.015+(1-v)*(c.spoiler==='duck'?.12:.035);return[x,y,z];},m.paint,true);
 }
 return wing;
}
function buildFormula({c,l,k,m,part,rig}){
 const {L,W,floor,belt,wb}=l,{box,rod,pipe,grid}=k,g=part('body','Open wheel body');rig.eye=[0,floor+.8,-.08];
 box(g,.57,.34,wb*.72,m.paint,0,floor+.24,-.15,.11);
 grid(g,30,12,(u,v)=>{const z=-L+.25+u*(L*2-.32),w=z>.2?.12+(.5-z/L*.35)*.18:.24+Math.exp(-(((z+.7)/.8)**2))*.35,a=v*Math.PI*2;return[Math.cos(a)*w,floor+.3+Math.sin(a)*.16,z];},m.paint);
 for(const s of [-1,1]){box(g,.35,.31,1.2,m.paint,s*.48,floor+.23,-.4,.1);box(g,.26,.18,.018,m.dark,s*.48,floor+.26,.21,.04);}
 box(g,.32,.035,.48,m.dark,0,floor+.43,.03,.07);box(g,.3,.22,.1,m.leather,0,floor+.5,-.2,.04);
 pipe(g,[[-.24,floor+.47,-.2],[-.26,floor+.68,.12],[0,floor+.72,.38],[.26,floor+.68,.12],[.24,floor+.47,-.2]],.024,m.carbon,32);
 rod(g,[0,floor+.72,.38],[0,floor+.43,.49],.024,m.carbon);
 const controls=part('interior','Formula controls'),steering=new THREE.Group();controls.add(steering);steering.position.set(0,floor+.53,.18);rig.steering=steering;
 box(steering,.24,.075,.035,m.carbon,0,0,0,.02);for(const side of [-1,1]){box(steering,.045,.14,.055,m.leather,side*.13,0,0,.02);for(let i=0;i<3;i++)k.sphere(steering,.008,i===0?m.caliper:m.lamp,side*.075,.02-i*.022,-.025);}
 box(steering,.09,.042,.005,m.lamp,0,.005,-.021,.005);
 for(let i=0;i<7;i++)k.sphere(steering,.004,m.lamp,-.045+i*.015,.054,-.02);
 box(g,W*1.92,.04,.32,m.trim,0,floor+.07,L-.05,.015);box(g,W*1.85,.03,.16,m.paint,0,floor+.13,L-.12,.012);
 for(const s of [-1,1])box(g,.025,.19,.37,m.paint,s*W*.95,floor+.14,L-.05,.012);
}
export function setCarView(car,{exploded=0,wireframe=false,open=false,cutaway=false,isolate=null}={}){
 setRenderBatching(car,false);
 restoreComponentVisibility(car);
 const d=car.userData;
 car.traverse(g=>{if(!g.userData.detailBase)return;g.position.copy(g.userData.detailBase);const id=g.userData.detail.id;if(/^(pistons-|camshafts-|crankshaft$)/.test(id))g.visible=exploded>0||isolate==='engine';let lift=0;if(id.startsWith('cylinder-head-'))lift=.35;else if(id.startsWith('cylinder-block-'))lift=.12;else if(id.startsWith('camshafts-'))lift=.24;else if(id==='intake')lift=.56;else if(id==='crankshaft')lift=-.1;else if(id==='crankcase')lift=-.04;g.position.y+=exploded*lift;});
 for(const g of d.parts){g.position.copy(g.userData.base);g.rotation.copy(g.userData.baseRotation);const cat=g.userData.category;
  g.visible=isolate?cat===isolate:!(cutaway&&(cat==='body'||cat==='aero'));
  if(cat==='body')g.position.y+=exploded*1.7;else if(cat==='engine'||cat==='cooling')g.position.y+=exploded*.72;else if(cat==='interior')g.position.y+=exploded*.6;else if(cat==='wheels')g.position.x+=Math.sign(g.userData.base.x)*exploded*.8;else if(cat==='aero')g.position.y-=exploded*.35;else if(cat==='electric')g.position.y+=exploded*.3;
 }
 for(const material of d.ownedMaterials||[])material.wireframe=wireframe;
 for(const {group,side,rear}of d.doors){if(open){const kind=rear?'standard':d.config.doors;if(kind==='scissor')group.rotation.x=.95;else if(kind==='butterfly'){group.rotation.x=.55;group.rotation.z=side*.68;}else if(kind==='gullwing')group.rotation.z=side*1.0;else group.rotation.y=-side*1.05;}}
 for(const g of d.hoods)if(open)g.rotation.x=g.userData.hoodDirection*.72;
 setRenderBatching(car,!exploded&&!wireframe&&!cutaway&&!isolate);
}
export function animateCar(car,s,dt){
 const d=car.userData,rig=d.rig||{};
 for(const w of d.wheels||[]){w.spin.rotation.x+=s.speed/d.layout.R*dt;w.pivot.rotation.y=w.front?s.steer:0;}
 if(rig.steering)rig.steering.rotation.z=-s.steer*7.5;
 rig.needles?.forEach((needle,i)=>{const value=i===0?s.rpm/d.config.redline:Math.abs(s.speed)*3.6/360;needle.rotation.z=2.3-Math.min(1,value)*4.6;});
 rig.pedals?.forEach((pedal,i)=>pedal.rotation.x=-.3-(i===0?s.braking:s.throttle)*.22);
 rig.pulleys?.forEach(p=>p.rotation.z=(p.rotation.z+s.rpm/60*Math.PI*2*dt)%(Math.PI*2));
 if(d.materials?.rearLamp)d.materials.rearLamp.emissiveIntensity=s.braking>.1?5:1.3;
 if(d.materials?.disc){d.materials.disc.emissive.set('#ff3b0a');d.materials.disc.emissiveIntensity=Math.max(0,(s.brakeTemp-520)/500)*.8;}
 if(d.config.activeAero&&d.wing)d.wing.rotation.x=-(s.braking>.1?30:Math.abs(s.steer)<.02&&s.speed>30?2:d.config.wingAngle)*Math.PI/180;
}
export function disposeCar(car){
 const geometries=new Set(),materials=new Set(car.userData.ownedMaterials||[]),textures=new Set(car.userData.ownedTextures||[]);
 car.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>{for(const key of ['map','normalMap','roughnessMap','bumpMap','clearcoatRoughnessMap'])if(m[key])textures.add(m[key]);m.dispose();});textures.forEach(t=>t.dispose());
}
