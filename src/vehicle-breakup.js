import * as THREE from 'three';
import {componentInventory} from './part-info.js';
import {compileCarRender,invalidateCarRender} from './render-batches.js';
import {sweepObstacle} from './vehicle-damage.js';
import {visibleModelBounds} from './inspection-framing.js';

function visible(object){for(let o=object;o;o=o.parent)if(!o.visible)return false;return true;}
function copySurfaces(source){
 const copy=source.isMesh?new THREE.Mesh(source.geometry,source.material):new THREE.Group();
 copy.position.copy(source.position);copy.quaternion.copy(source.quaternion);copy.scale.copy(source.scale);
 copy.castShadow=source.castShadow;copy.receiveShadow=source.receiveShadow;
 if(source.userData.category)copy.userData.category=source.userData.category;
 copy.userData.occluder=source.userData.occluder;
 for(const child of source.children)if(child.visible&&!child.userData.renderBatch)copy.add(copySurfaces(child));
 return copy;
}

// Reuse the real exterior surfaces, hide their mounted originals and simulate
// a bounded number of rigid fragments. The source car owns shared materials.
export class VehicleBreakup{
 constructor(scene,low=false){this.scene=scene;this.low=low;this.pieces=[];this.rotation=new THREE.Matrix4();this.spin=new THREE.Quaternion();this.axis=new THREE.Vector3();}
 get limit(){return this.low?6:10;}
 candidates(car){
  const rows=[...componentInventory(car,'body'),...componentInventory(car,'aero')],parts=[];
  const add=(id,zone,threshold,loss={})=>{const row=rows.find(r=>r.id===id);if(row)parts.push({source:row.object,id,label:row.name,zone,threshold,loss});};
  add('fascia-front','front',.22,{drag:.04});add('fascia-rear','rear',.24,{drag:.03});
  add('bonnet','front',.52,{drag:.06});add('rear-deck','rear',.52,{drag:.06});
  add('formula-front-wing','front',.18,{front:.65});add('formula-nose','front',.48,{drag:.05});add('formula-engine-cover','rear',.48,{drag:.05});
  for(const side of [-1,1]){const zone=side<0?'left':'right';add('mirror-'+side,zone,.15);add('formula-mirror-'+side,zone,.15);add('formula-sidepod-'+side,zone,.62,{drag:.05});}
  for(const door of car.userData.doors||[])parts.push({source:door.group,id:'door-break-'+door.side+(door.rear?'-rear':''),label:door.side<0?'좌측 도어':'우측 도어',zone:door.side<0?'left':'right',threshold:.65,loss:{drag:.05}});
  if(car.userData.wing)parts.push({source:car.userData.wing,id:'rear-wing-break',label:'리어 윙',zone:'rear',threshold:.34,loss:{rear:.62}});
  return parts;
 }
 impact(car,state,{explosion=false}={}){
  const severity=explosion?.9:state.impactSeverity||0;if(severity<.12)return[];
  const zone=explosion?(car.userData.config.enginePosition==='front'?'front':'rear'):state.impactZone,broken=[];
  // Call with source render batches disabled so opaque and transparent pieces
  // use the exact same detached geometry on both renderers.
  car.updateMatrixWorld(true);
  for(const part of this.candidates(car)){
   if(part.zone!==zone||part.source.userData.detached||!visible(part.source))continue;
   const load=explosion?1:Math.max(severity,(state.damageZones?.[zone]||0)*.85);
   if(load<part.threshold)continue;
   if(this.pieces.length>=this.limit)this.remove(this.pieces[0]);
   const source=part.source,bounds=visibleModelBounds(source),center=bounds.getCenter(new THREE.Vector3()),half=bounds.getSize(new THREE.Vector3()).multiplyScalar(.5);
   if(bounds.isEmpty())continue;
   const group=new THREE.Group(),copy=copySurfaces(source);copy.matrixAutoUpdate=false;copy.matrix.copy(source.matrixWorld);copy.matrix.premultiply(new THREE.Matrix4().makeTranslation(-center.x,-center.y,-center.z));group.add(copy);group.position.copy(center);this.scene.add(group);compileCarRender(group);
   source.visible=false;source.userData.detached=true;car.userData.damaged=true;
   const normal=state.impactNormal||{x:-Math.sin(state.yaw),z:-Math.cos(state.yaw)},speed=state.impactVelocity||{x:state.vx,z:state.vz},index=(state.detachedParts||0)+1,jitter=Math.sin(index*2.399);
   const v=new THREE.Vector3(speed.x*.24+normal.x*(2+severity*5)+jitter*2,1.4+severity*(explosion?8:4),speed.z*.24+normal.z*(2+severity*5)-jitter*1.4);
   const omega=new THREE.Vector3(1.3+jitter*2,Math.cos(index*1.7)*2.3,-1.2-jitter);
   this.pieces.push({group,source,id:part.id,v,omega,half,radius:Math.max(.05,Math.min(.85,Math.hypot(half.x,half.z)*.65)),age:0,sleeping:false});
   state.detachedParts=index;state.aeroDamage??={front:0,rear:0,drag:0};for(const [key,value]of Object.entries(part.loss))state.aeroDamage[key]=Math.min(key==='drag'?.3:.85,(state.aeroDamage[key]||0)+value);broken.push(part.label);
  }
  return broken;
 }
 supportHeight(piece){this.rotation.makeRotationFromQuaternion(piece.group.quaternion);const e=this.rotation.elements,h=piece.half;return Math.abs(e[1])*h.x+Math.abs(e[5])*h.y+Math.abs(e[9])*h.z+.015;}
 update(dt,track,state){
  dt=Math.min(.12,Math.max(0,dt));
  for(let i=this.pieces.length-1;i>=0;i--){const p=this.pieces[i];p.age+=dt;
   if(p.age>20||Math.hypot(p.group.position.x-state.x,p.group.position.z-state.z)>250){this.remove(p);continue;}
   if(p.sleeping)continue;
   const floor=track?.nearest(p.group.position.x,p.group.position.z).y||0;
   let remain=dt;while(remain>0){const h=Math.min(remain,1/60);remain-=h;const from={x:p.group.position.x,z:p.group.position.z};p.v.y-=9.81*h;p.v.multiplyScalar(Math.exp(-.18*h));p.group.position.addScaledVector(p.v,h);
    const angular=p.omega.length();if(angular>0){this.axis.copy(p.omega).multiplyScalar(1/angular);this.spin.setFromAxisAngle(this.axis,angular*h);p.group.quaternion.premultiply(this.spin).normalize();}
    for(const o of track?.crashCourse?.obstacles||[]){if(o.broken||p.group.position.y-this.supportHeight(p)>floor+o.h)continue;const hit=sweepObstacle(from,p.group.position,o,{width:p.radius*2,length:p.radius*2},0);if(!hit)continue;const inward=p.v.x*hit.normal.x+p.v.z*hit.normal.z;if(inward>=0)continue;p.group.position.x=from.x+(p.group.position.x-from.x)*Math.max(0,hit.t-.002);p.group.position.z=from.z+(p.group.position.z-from.z)*Math.max(0,hit.t-.002);p.v.x-=hit.normal.x*inward*1.35;p.v.z-=hit.normal.z*inward*1.35;p.omega.multiplyScalar(.7);}
    const contact=floor+this.supportHeight(p);
    if(p.group.position.y<=contact){p.group.position.y=contact;p.v.y=Math.abs(p.v.y)>.55?Math.abs(p.v.y)*.23:0;p.v.x*=Math.exp(-5*h);p.v.z*=Math.exp(-5*h);p.omega.multiplyScalar(Math.exp(-4*h));if(p.v.length()<.12&&p.omega.length()<.12){p.v.set(0,0,0);p.omega.set(0,0,0);p.sleeping=true;break;}}
   }
  }
 }
 remove(piece){invalidateCarRender(piece.group);piece.group.removeFromParent();const i=this.pieces.indexOf(piece);if(i>=0)this.pieces.splice(i,1);}
 clear(){for(const p of [...this.pieces])this.remove(p);}
}
