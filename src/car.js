import * as THREE from 'three';
import {carbonTexture,microTexture} from './materials.js';
import {restoreComponentVisibility} from './part-info.js';
import {DEFAULT} from './config.js';
import {vehicleLayout} from './vehicle-layout.js';
import {modelKit} from './model-kit.js';
import {buildSeat,detailDashboard} from './interior-detail.js';
import {buildBody} from './bodywork.js';
import {buildMechanicals,buildWheels} from './mechanicals.js';
const vec=a=>new THREE.Vector3(...a);
export function makeCar(input,low=false){
 const c={...DEFAULT,...input},l=vehicleLayout(c),k=modelKit(low),root=new THREE.Group(),parts=[],wheels=[],doors=[],hoods=[],brakeLights=[],rig={needles:[],pedals:[],pulleys:[]};
 const std=(color,metalness=.2,roughness=.5,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,...extra});
 const carbon=carbonTexture(),micro=low?null:microTexture();
 const paint=new THREE.MeshPhysicalMaterial({color:c.finish==='carbon'?'#a2a7aa':c.color,metalness:c.finish==='metallic'?.62:c.finish==='carbon'?.45:.24,roughness:c.finish==='matte'?.78:.27,clearcoat:c.finish==='matte'?0:1,clearcoatRoughness:.12,side:THREE.DoubleSide,map:c.finish==='carbon'?carbon:null,roughnessMap:c.finish==='carbon'?null:micro});
 if(c.finish==='pearl'){paint.iridescence=.42;paint.iridescenceIOR=1.33;paint.roughness=.22;}
 const m={paint,carbon:std('#757d83',.4,.36,{map:carbon}),trim:std(c.trimMaterial==='aluminum'?'#b5bec3':c.trimMaterial==='black'?'#11171b':'#727a83',.7,.32,{map:c.trimMaterial==='carbon'?carbon:null}),dark:std('#12191e',.1,.7),seal:std('#0b1013',0,.96),rubber:std('#15191c',0,.94),tread:std('#0a0d0f',0,.98),sidewall:std('#343a3d',0,.86),cast:std('#96a3ab',.72,.57,{roughnessMap:micro,bumpMap:micro,bumpScale:.0006}),weld:std('#6b6975',.8,.37),copper:std('#bf8356',.86,.32),fuelRail:std('#557c8d',.78,.32),chrome:std('#c1cbd0',.93,.23),darkMetal:std('#39454d',.83,.32),wheel:std(c.wheelColor,.86,.27),disc:std(c.brakeMaterial==='steel'?'#a0a6a8':c.brakeMaterial==='carbon'?'#363a3e':'#777d80',.72,.46),caliper:std(c.caliperColor,.5,.33),camCover:std(c.caliperColor,.55,.37),exhaust:std('#9a8d7c',.88,.31),coupler:std('#3b5777',.1,.65),hose:std('#24292a',0,.85),spring:std('#c8b064',.65,.3),damper:std('#996e3f',.65,.36),upholstery:std('#41484d',0,.95,{roughnessMap:micro}),leather:std('#252c30',0,.89,{roughnessMap:micro}),stitch:std('#b2a38a',0,.9),battery:std('#346875',.6,.4),cable:std('#df7934',.05,.65),reservoir:std('#c9d2cd',.08,.55),frame:std(({steel:'#6f7b85',aluminum:'#b1bfc9',carbon:'#323c41',titanium:'#89919e',magnesium:'#a3ada9',chromoly:'#6b7983',kevlar:'#8c805d'}[c.material]),.7,.4),stripe:std(c.stripeColor,.3,.34),lamp:std('#d3eff2',.12,.2,{emissive:'#b4d7df',emissiveIntensity:1.6}),rearLamp:std('#aa161e',.2,.24,{emissive:'#ff1a18',emissiveIntensity:1.3}),amber:std('#e5a34e',.1,.25,{emissive:'#ff6d12',emissiveIntensity:.6}),lens:std('#9fb5bc',.4,.13,{transparent:true,opacity:.65,depthWrite:false}),mirror:new THREE.MeshPhysicalMaterial({color:'#a1b3bf',metalness:1,roughness:.08,side:THREE.DoubleSide}),glass:new THREE.MeshPhysicalMaterial({color:new THREE.Color('#87a6b4').multiplyScalar(1-c.windowTint/160),metalness:.27,roughness:.11,clearcoat:1,transparent:true,opacity:.24+c.windowTint*.005,depthWrite:false,side:THREE.DoubleSide})};
 function part(category,name){const g=new THREE.Group();g.name=name;g.userData.category=category;parts.push(g);root.add(g);return g;}
 const ctx={c,l,k,m,part,root,parts,wheels,doors,hoods,brakeLights,rig,low};
 if(low){m.contactShadow=new THREE.MeshBasicMaterial({color:'#000000',transparent:true,opacity:.025,depthWrite:false,side:THREE.DoubleSide});const shadow=part('shadow','Soft contact shadow');for(let i=0;i<8;i++){const o=k.mesh(shadow,new THREE.CircleGeometry(1,28),m.contactShadow,0,.009+i*.0001,0);o.rotation.x=-Math.PI/2;o.scale.set(l.W*(1.07-i*.025),l.L*(1.02-i*.027),1);o.castShadow=false;}}
 buildMechanicals(ctx);buildWheels(ctx);
 let body;if(c.body==='formula')buildFormula(ctx);else{body=buildBody(ctx);buildInterior(ctx);}
 const wing=buildAero(ctx,body);
 // Batch rigid details by material, preserving every hinge/pivot as a group.
 k.batch(root);
 root.traverse(g=>{if(g.userData.detail)g.userData.detailBase=g.position.clone();});
 parts.forEach(g=>{g.userData.base=g.position.clone();g.userData.baseRotation=g.rotation.clone();});
 root.userData={parts,wheels,doors,hoods,wing,brakeLights,config:c,layout:l,rig,materials:m,ownedMaterials:Object.values(m),ownedTextures:[carbon,micro].filter(Boolean)};
 setCarView(root,{});
 return root;
}
function buildInterior({c,l,k,m,part,low,rig}){
 const {W,floor,belt,roof,frontBase,rearBase,baseW,shape}=l,{box,rod,cyl,ring,pipe,bolts}=k,g=part('interior','Trim, seats and instruments');
 const floorY=Math.max(floor+.11,belt-.41),seatZ=Math.max(rearBase+.23,frontBase-.72),seatX=Math.min(.38,baseW*.51),dashZ=frontBase-.12;
 box(g,baseW*1.94,.05,frontBase-rearBase,m.dark,0,floorY-.04,(frontBase+rearBase)/2,.025);
 box(g,baseW*1.91,.14,.24,m.leather,0,belt-.02,dashZ,.05);box(g,.18,.11,Math.max(.4,frontBase-rearBase-.2),m.leather,0,floorY+.07,(frontBase+rearBase)/2,.035);
 for(const s of [-1,1])buildSeat(g,k,m,low,c,[s*seatX,floorY+.1,seatZ],s<0?0:1);
 if(shape.fourDoor){box(g,baseW*1.6,.1,.35,m.leather,0,floorY+.12,rearBase+.21,.04);box(g,baseW*1.6,.38,.1,m.leather,0,floorY+.32,rearBase+.06,.04);}
 const sx=-seatX,sy=belt+.035,sz=frontBase-.32;
 rod(g,[sx,belt-.08,dashZ],[sx,sy,sz],.024,m.darkMetal);
 const steering=new THREE.Group();steering.name='Steering wheel';steering.position.set(sx,sy,sz);g.add(steering);rig.steering=steering;rig.eye=[sx,Math.min(roof-.11,belt+.33),seatZ+.04];
 ring(steering,.132,.016,m.leather,0,0,0);for(const a of [0,Math.PI,Math.PI*1.5])rod(steering,[0,0,0],[Math.cos(a)*.114,Math.sin(a)*.114,0],.014,m.darkMetal);cyl(steering,.043,.025,m.dark,0,0,0,'z');
 for(const x of [sx-.075,sx+.075]){cyl(g,.055,.015,m.dark,x,belt+.045,dashZ-.133,'z');ring(g,.05,.004,m.chrome,x,belt+.045,dashZ-.144);for(let i=0;i<11;i++){const a=-2.3+i*.46;rod(g,[x+Math.sin(a)*.041,belt+.045+Math.cos(a)*.041,dashZ-.154],[x+Math.sin(a)*.047,belt+.045+Math.cos(a)*.047,dashZ-.154],.0018,m.lamp);}
 const needle=new THREE.Group();needle.position.set(x,belt+.045,dashZ-.157);g.add(needle);rod(needle,[0,0,0],[0,.035,0],.0027,m.caliper);rig.needles.push(needle);}
 box(g,.16,.095,.012,m.dark,0,belt+.015,dashZ-.134,.01);for(let i=0;i<3;i++)box(g,.11,.003,.003,m.lamp,0,belt+.034-i*.018,dashZ-.142,.001);
 for(const x of [-baseW*.79,baseW*.79]){box(g,.13,.05,.018,m.dark,x,belt+.007,dashZ-.131,.012);for(let i=0;i<3;i++)box(g,.105,.004,.005,m.darkMetal,x,belt-.009+i*.014,dashZ-.144,.001);}
 rod(g,[0,floorY+.1,seatZ+.26],[0,floorY+.22,seatZ+.26],.012,m.chrome);k.sphere(g,.027,m.leather,0,floorY+.23,seatZ+.26);
 detailDashboard(g,k,m,low,{sx,sy,sz,dashZ,belt,floorY,frontBase,seatZ});
 for(const x of [sx-.06,sx+.045]){const pedal=box(g,.055,.075,.016,m.chrome,x,floorY+.08,frontBase-.02,.01);pedal.rotation.x=-.3;pedal.userData.keep=true;rig.pedals.push(pedal);}
}
function buildAero(ctx,body){
 const {c,l,k,m,part}=ctx,{L,W,floor,belt,roof,roofRear,shape}=l,{box,rod,pipe,grid,bolts}=k,g=part('aero','Aero surfaces and mounts');
 if(c.flatFloor){box(g,W*1.63,.025,L*1.73,m.carbon,0,floor,0,.025);for(const s of [-1,1])for(const z of [-L*.7,0,L*.7])bolts(g,[[s*W*.7,floor-.016,z]],m.chrome,'y',.008);}
 if(c.splitter>0){grid(g,16,2,(u,v)=>{const x=(u*2-1)*W*.94,z=L-.18+v*(.19+c.splitter/100)-.1*Math.abs(x/W)**3;return[x,floor+.03,z];},m.trim,true);for(const s of [-1,1])rod(g,[s*W*.6,floor+.05,L+.04],[s*W*.6,floor+.19,L-.05],.006,m.chrome);}
 for(const s of [-1,1]){
  if(c.sideSkirt!=='standard')box(g,.12,.035,c.wheelbase-.72,m.trim,s*W,floor+.024,0,.018);
  for(let i=0;i<c.canards;i++){const z=L*.82,y=floor+.2+i*.09;grid(g,4,2,(u,v)=>[s*(l.width(z)+v*.13),y+v*.025,z+(u-.5)*.27],m.trim,s>0);}
 }
 if(c.diffuser>0){const dz=-L+.26;const plate=box(g,W*1.45,.025,.53,m.carbon,0,floor+.067,dz,.015);plate.rotation.x=-.17;for(let i=0;i<c.diffuser*2+1;i++){const x=-W*.64+i/(c.diffuser*2)*W*1.28;grid(g,1,1,(u,v)=>[x,floor+.03+v*.12+u*.05,-L+.48-u*.51],m.trim);}}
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
}
export function animateCar(car,s,dt){
 const d=car.userData,rig=d.rig||{};
 for(const w of d.wheels||[]){w.spin.rotation.x+=s.speed/d.layout.R*dt;w.pivot.rotation.y=w.front?s.steer:0;}
 if(rig.steering)rig.steering.rotation.z=-s.steer*7.5;
 rig.needles?.forEach((needle,i)=>{const value=i===0?s.rpm/d.config.redline:Math.abs(s.speed)*3.6/360;needle.rotation.z=2.3-Math.min(1,value)*4.6;});
 rig.pedals?.forEach((pedal,i)=>pedal.rotation.x=-.3-(i===0?s.braking:s.throttle)*.22);
 rig.pulleys?.forEach(p=>p.rotation.z=(p.rotation.z+s.rpm/60*Math.PI*2*dt)%(Math.PI*2));
 for(const light of d.brakeLights||[])light.material.emissiveIntensity=s.braking>.1?5:1.3;
 if(d.materials?.disc){d.materials.disc.emissive.set('#ff3b0a');d.materials.disc.emissiveIntensity=Math.max(0,(s.brakeTemp-520)/500)*.8;}
 if(d.config.activeAero&&d.wing)d.wing.rotation.x=-(s.braking>.1?30:Math.abs(s.steer)<.02&&s.speed>30?2:d.config.wingAngle)*Math.PI/180;
}
export function disposeCar(car){
 const geometries=new Set(),materials=new Set(car.userData.ownedMaterials||[]),textures=new Set(car.userData.ownedTextures||[]);
 car.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)(Array.isArray(o.material)?o.material:[o.material]).forEach(m=>materials.add(m));});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>{for(const key of ['map','normalMap','roughnessMap','bumpMap','clearcoatRoughnessMap'])if(m[key])textures.add(m[key]);m.dispose();});textures.forEach(t=>t.dispose());
}
