import * as THREE from 'three';
function puffTexture(){const size=64,data=new Uint8Array(size*size*4);for(let y=0;y<size;y++)for(let x=0;x<size;x++){const d=Math.hypot((x-size/2)/(size/2),(y-size/2)/(size/2)),i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(Math.pow(Math.max(0,1-d),1.4)*255);}const t=new THREE.DataTexture(data,size,size);t.needsUpdate=true;t.userData.effectTexture=true;return t;}
export class VehicleEffects{
 constructor(scene,low=false){this.group=new THREE.Group();scene.add(this.group);this.low=low;this.particles=[];this.pool=[];this.accumulator=0;this.burst=false;this.flashAge=0;
 this.puff=puffTexture();this.smokeGeo=new THREE.PlaneGeometry(2,2);this.flameGeo=this.smokeGeo;this.markGeo=new THREE.PlaneGeometry(.21,.65);this.markMat=new THREE.MeshBasicMaterial({color:'#151718',transparent:true,opacity:.43,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});this.marks=[];this.markCursor=0;
 for(let i=0;i<(low?60:240);i++){const m=new THREE.Mesh(this.markGeo,this.markMat);m.rotation.x=-Math.PI/2;m.visible=false;this.group.add(m);this.marks.push(m);}
 this.light=new THREE.PointLight('#ff6425',0,15,2);this.group.add(this.light);
 }
 emit(x,y,z,type='smoke',burst=false){
 const limit=this.low?70:200;let p=this.pool.pop();if(!p&&this.particles.length>=limit)return;
 if(!p){const m=new THREE.Mesh(this.smokeGeo,new THREE.MeshBasicMaterial({map:this.puff,transparent:true,depthWrite:false,side:THREE.DoubleSide}));m.userData.effectParticle=true;this.group.add(m);p={mesh:m};}
 p.mesh.visible=true;p.mesh.geometry=type==='fire'?this.flameGeo:this.smokeGeo;p.mesh.material.blending=type==='fire'?THREE.AdditiveBlending:THREE.NormalBlending;p.mesh.material.color.set(type==='fire'?(Math.random()>.5?'#ffd166':'#ff4b16'):type==='steam'?'#c1d0d4':burst?'#3e4247':'#a5b0b4');p.type=type;p.burst=burst;p.life=0;p.max=type==='fire'?.35+Math.random()*.4:1.6+Math.random()*1.5;p.size=type==='fire'?.25+Math.random()*.25:.3+Math.random()*.2;p.mesh.position.set(x,y,z);p.velocity=new THREE.Vector3((Math.random()-.5)*(burst?10:1.5),type==='fire'?2+Math.random()*3:burst?2+Math.random()*5:.5+Math.random(),(Math.random()-.5)*(burst?10:1.5));this.particles.push(p);
 }
 update(dt,s,c,groundY,camera){
 if(s.exploded&&!this.burst){this.burst=true;this.flashAge=.65;for(let i=0;i<(this.low?25:80);i++)this.emit(s.x,groundY+.8,s.z,i%3?'fire':'smoke',true);}
 this.accumulator+=dt;const forward=new THREE.Vector3(Math.sin(s.yaw),0,Math.cos(s.yaw)),right=new THREE.Vector3(Math.cos(s.yaw),0,-Math.sin(s.yaw));
 if(this.accumulator>.055){this.accumulator=0;
 if(Math.abs(s.speed)>5&&s.slip>.25&&!s.exploded)for(const side of [-1,1]){const x=s.x-forward.x*c.wheelbase/2+right.x*side*c.width*.46,z=s.z-forward.z*c.wheelbase/2+right.z*side*c.width*.46;this.emit(x,groundY+.18,z);const m=this.marks[this.markCursor++%this.marks.length];m.position.set(x,groundY+.025,z);m.rotation.z=s.yaw;m.visible=true;}
 const ez=c.powertrain==='ev'?0:c.enginePosition==='front'?c.length*.28:-c.length*.25,x=s.x+forward.x*ez,z=s.z+forward.z*ez;
 if(['smoke','fire','exploded'].includes(s.thermalStage))this.emit(x,groundY+.85,z,s.thermalStage==='smoke'?'steam':'smoke');
 if(s.thermalStage==='fire'||s.exploded)for(let i=0;i<2;i++)this.emit(x+(Math.random()-.5)*.6,groundY+.65,z+(Math.random()-.5)*.7,'fire');
 }
 for(let i=this.particles.length-1;i>=0;i--){const p=this.particles[i];p.life+=dt;if(p.life>=p.max){p.mesh.visible=false;this.pool.push(p);this.particles.splice(i,1);continue;}p.mesh.position.addScaledVector(p.velocity,dt);const size=p.size+p.life*(p.type==='fire'?.55:.85);p.mesh.scale.set(size,size*(p.type==='fire'?1.65:1),size);if(camera)p.mesh.quaternion.copy(camera.quaternion);p.mesh.material.opacity=(1-p.life/p.max)*(p.type==='fire'?.95:.6);}
 this.flashAge=Math.max(0,this.flashAge-dt);this.light.position.set(s.x,groundY+1,s.z);this.light.intensity=this.flashAge>0?this.flashAge*60:s.thermalStage==='fire'||s.exploded?5+Math.sin(s.elapsed*22)*2:0;
 }
 reset(){this.particles.forEach(p=>{p.mesh.visible=false;this.pool.push(p);});this.particles=[];this.marks.forEach(m=>m.visible=false);this.burst=false;this.light.intensity=0;this.flashAge=0;this.accumulator=0;}
}
