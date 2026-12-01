import * as THREE from 'three';
import {createCarMaterials} from './car-materials.js';
import {restoreComponentVisibility} from './part-info.js';
import {DEFAULT} from './config.js';
import {vehicleLayout} from './vehicle-layout.js';
import {modelKit} from './model-kit.js';
import {buildCockpit} from './cockpit-model.js';
import {buildBody} from './bodywork.js';
import {buildMechanicals,buildWheels} from './mechanicals.js';
import {buildEngine,enginePackaging} from './engine-model.js';
import {buildAncillaries} from './powertrain-model.js';
import {buildServiceSystems} from './service-systems.js';
import {buildChassis} from './chassis-model.js';
import {setRenderBatching} from './render-batches.js';
import {buildUnderbodyAero} from './aero-underbody.js';
import {buildFormulaBody,buildFormulaAero,buildFormulaRearFoils} from './formula-model.js';
const vec=a=>new THREE.Vector3(...a);
export function makeInspectionCar(input,category){return makeCar({...input,quality:'high'},false,{category});}
export function makeCar(input,low=false,{category=null}={}){
 if(category&&!['engine','cooling','electric','transmission','chassis','wheels','suspension','body','interior','aero'].includes(category))throw new Error('Unknown inspection category: '+category);
 const c={...DEFAULT,...input},l=vehicleLayout(c),k=modelKit(low),root=new THREE.Group(),parts=[],wheels=[],doors=[],hoods=[],brakeLights=[],rig={needles:[],pedals:[],pulleys:[]};
 const {m,textures}=createCarMaterials(c,low);
 function part(category,name){const g=new THREE.Group();g.name=name;g.userData.category=category;parts.push(g);root.add(g);return g;}
 const ctx={c,l,k,m,part,root,parts,wheels,doors,hoods,brakeLights,rig,low,scope:category,engine:enginePackaging(c,l)};
 if(low&&!category){m.contactShadow=new THREE.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.025,depthWrite:false,side:THREE.DoubleSide});const shadow=part('shadow','Soft contact shadow');for(let i=0;i<8;i++){const o=k.mesh(shadow,new THREE.CircleGeometry(1,28),m.contactShadow,0,.009+i*.0001,0);o.rotation.x=-Math.PI/2;o.scale.set(l.W*(1.07-i*.025),l.L*(1.02-i*.027),1);o.castShadow=false;}}
 let body,wing=null;
 if(!category){
  buildMechanicals(ctx);buildWheels(ctx);
  if(c.body==='formula')buildFormulaBody(ctx);else{body=buildBody(ctx);buildCockpit(ctx);}
  wing=buildAero(ctx,body);
 }else{
  // Build the requested system, not an entire second high-detail vehicle.
  if(category==='engine'){const engine=buildEngine(ctx);ctx.engine=engine;buildServiceSystems(ctx,engine);}
  if(['cooling','electric','transmission'].includes(category)){buildAncillaries(ctx,ctx.engine);}
  if(category==='chassis'){buildChassis(ctx);buildServiceSystems(ctx,null);}
  if(['suspension','wheels'].includes(category)){if(category==='suspension')buildServiceSystems(ctx,null);buildWheels(ctx);}
  if(['body','interior'].includes(category)){
   if(c.body==='formula')buildFormulaBody(ctx);
   else if(category==='body'){body=buildBody(ctx);buildAero(ctx,body);}else buildCockpit(ctx);
  }
  if(category==='aero')wing=buildAero(ctx);
  // A few builders share mounts/hinges with a neighbouring system. Discard
  // those dependencies before batching, including their unshared geometry.
  const removed=parts.filter(g=>g.userData.category!==category);removed.forEach(g=>root.remove(g));
  const retained=new Set();root.traverse(o=>{if(o.geometry)retained.add(o.geometry);});
  const disposed=new Set();for(const g of removed)g.traverse(o=>{if(o.geometry&&!retained.has(o.geometry)&&!o.geometry.userData.sharedPrimitive&&!disposed.has(o.geometry)){o.geometry.dispose();disposed.add(o.geometry);}});
  const belongs=o=>{for(let n=o;n;n=n.parent)if(n===root)return true;return false;};
  parts.splice(0,parts.length,...parts.filter(belongs));wheels.splice(0,wheels.length,...wheels.filter(w=>belongs(w.pivot)));doors.splice(0,doors.length,...doors.filter(d=>belongs(d.group)));hoods.splice(0,hoods.length,...hoods.filter(belongs));
  for(const [key,value] of Object.entries(rig)){if(Array.isArray(value))rig[key]=value.filter(belongs);else if(value?.isObject3D&&!belongs(value))delete rig[key];}brakeLights.splice(0,brakeLights.length,...brakeLights.filter(belongs));
 }
 // Batch rigid details by material, preserving every hinge/pivot as a group.
 k.batch(root);const buildStats=k.finish(root);
 root.traverse(o=>{if(o.isMesh&&!Array.isArray(o.material))o.userData.occluder=[m.paint,m.leather,m.upholstery,m.rubber].includes(o.material);});
 root.traverse(g=>{if(g.userData.detail)g.userData.detailBase=g.position.clone();});
 parts.forEach(g=>{g.userData.base=g.position.clone();g.userData.baseRotation=g.rotation.clone();});
 root.userData={inspectionScope:category,buildStats,parts,wheels,doors,hoods,wing,brakeLights,config:c,layout:l,rig,materials:m,ownedMaterials:Object.values(m),textures,ownedTextures:Object.values(textures).filter(Boolean)};
 setCarView(root,{});
 return root;
}
function buildAero(ctx,body){
 const {c,l,k,m,part}=ctx,{L,W,floor,belt,roof,roofRear,shape}=l,{box,rod,pipe,grid,bolts}=k,g=part('aero','Aero surfaces and mounts');
 if(c.body!=='formula')buildUnderbodyAero(ctx,g);
 else buildFormulaAero(ctx,g);

 let wing=null;
 if(c.wing!=='none'){
  const z=-L+.19-(c.wing==='longtail'?.15:0),mountY=c.body==='formula'?floor+.34:l.deckY(0,-L+.27),wy=mountY+c.wingHeight/100,ww=Math.min(c.wingWidth/100,W*2.3),chord=c.wing==='street'?.22:.34;
  wing=new THREE.Group();g.add(wing);wing.position.set(0,wy,z);wing.rotation.x=-c.wingAngle*Math.PI/180;
  // Closed lenticular airfoil, with the trailing edge meeting at a thin seam.
  if(c.body==='formula')buildFormulaRearFoils(ctx,wing,ww,chord);
  else for(const side of [-1,1])grid(wing,8,16,(u,v)=>{const x=(u-.5)*ww,t=v,y=side*Math.sin(t*Math.PI)*.024;return[x,y,(t-.5)*chord];},m.trim,side<0);
  if(c.wing==='formula'&&c.body!=='formula'){const flap=box(wing,ww*.97,.025,.13,m.trim,0,.074,-.12,.012);flap.rotation.x=-.1;}
  for(const s of [-1,1]){
   if(c.body!=='formula')box(wing,.018,.14,chord+.04,m.paint,s*ww/2,.02,0,.015);
   const x=s*(c.body==='formula'?.065:Math.min(.45,ww*.3));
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
export function setCarView(car,{exploded=0,wireframe=false,open=false,cutaway=false,isolate=null}={}){
 setRenderBatching(car,false);
 restoreComponentVisibility(car);
 const d=car.userData;
 car.traverse(g=>{if(!g.userData.detailBase)return;g.position.copy(g.userData.detailBase);const id=g.userData.detail.id;if(g.userData.inspectOnly)g.visible=exploded>0||isolate==='engine';if(g.userData.explodeOffset)g.position.addScaledVector(vec(g.userData.explodeOffset),exploded);if(/^(pistons-|camshafts-|valvetrain-|oil-windage$|oil-pickup$|oil-pump$|oil-filter-element$|oil-filter-bypass$|exhaust-baffles-|timing-drive$|crankshaft$)/.test(id))g.visible=exploded>0||isolate==='engine';let lift=0;if(id.startsWith('cylinder-head-'))lift=.60;else if(id.startsWith('cylinder-block-'))lift=.24;else if(id.startsWith('camshafts-'))lift=.40;else if(id==='intake')lift=1.0;else if(id.startsWith('cam-cover-'))lift=.22;else if(id.startsWith('ignition-'))lift=.32;else if(id.startsWith('fuel-rail-'))lift=.12;else if(id.startsWith('valvetrain-'))lift=.07;else if(id==='crankshaft')lift=-.24;else if(id==='crankcase')lift=-.08;else if(id==='oil-pan')lift=-.28;g.position.y+=exploded*lift;if(id==='timing-cover')g.position.z+=exploded*.25*(g.userData.releaseSign||1);if(id.startsWith('suspension-'))g.position.x+=(id.endsWith('left')?-1:1)*exploded*.7;});
 for(const g of d.parts){g.position.copy(g.userData.base);g.rotation.copy(g.userData.baseRotation);const cat=g.userData.category;
  g.visible=isolate?cat===isolate:!(cutaway&&(cat==='body'||cat==='aero'));
  if(cat==='body')g.position.y+=exploded*2.8;else if(cat==='engine'){g.position.y+=exploded*1.15;g.position.z+=exploded*(d.layout.engineZ>0?.95:-.65);}else if(cat==='cooling'){g.position.y+=exploded*.75;g.position.z+=exploded*.85;}else if(cat==='interior'){g.position.y+=exploded*1.0;g.position.z+=exploded*.6;}else if(cat==='wheels')g.position.x+=Math.sign(g.userData.base.x)*exploded*1.35;else if(cat==='aero')g.position.y-=exploded*.8;else if(cat==='electric')g.position.y+=exploded*.5;else if(cat==='transmission')g.position.y-=exploded*.45;else if(cat==='suspension')g.position.y-=exploded*.22;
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
 rig.throttles?.forEach(p=>p.rotation.x=.12+Math.max(0,Math.min(1,s.throttle||0))*1.35);
 rig.pulleys?.forEach(p=>p.rotation.z=(p.rotation.z+s.rpm/60*Math.PI*2*dt)%(Math.PI*2));
 if(d.materials?.rearLamp)d.materials.rearLamp.emissiveIntensity=s.braking>.1?5:1.3;
 if(d.materials?.disc){d.materials.disc.emissive.set('#ff3b0a');d.materials.disc.emissiveIntensity=Math.max(0,(s.brakeTemp-520)/500)*.8;}
 if(d.config.activeAero&&d.wing)d.wing.rotation.x=-(s.aeroOpen?2:d.config.wingAngle)*Math.PI/180;
}
export function disposeCar(car){
 const geometries=new Set(car.userData.retiredDamageGeometries||[]),materials=new Set(car.userData.ownedMaterials||[]),textures=new Set(car.userData.ownedTextures||[]);
 car.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>{for(const key of ['map','normalMap','roughnessMap','bumpMap','clearcoatRoughnessMap'])if(m[key])textures.add(m[key]);m.dispose();});textures.forEach(t=>t.dispose());
}
