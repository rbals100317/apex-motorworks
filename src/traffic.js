import * as THREE from 'three';
import {vehicleLayout} from './vehicle-layout.js';
import {modelKit} from './model-kit.js';
import {DEFAULT} from './config.js';

// Race opponents and ghosts use the same silhouette equations, with a small
// exterior-only mesh budget instead of seven complete mechanical assemblies.
export function makeTrafficCar(input,color=input.color,ghost=false){
 const c={...DEFAULT,...input},l=vehicleLayout(c),k=modelKit(true),g=new THREE.Group(),shell=new THREE.Group();g.add(shell);
 const mat=(col,metal=0)=>new THREE.MeshStandardMaterial({color:ghost?'#7acbdd':col,metalness:metal,roughness:.4,side:THREE.DoubleSide,transparent:ghost,opacity:ghost?.28:1,depthWrite:!ghost});
 const paint=mat(color,.5),dark=mat('#14212a'),glass=mat('#34505e',.25),chrome=mat('#acb7bf',.8),lamp=mat('#d7f3ff'),tail=mat('#ef343e');lamp.emissive.set('#c4e9ff');lamp.emissiveIntensity=1;tail.emissive.set('#ee3030');tail.emissiveIntensity=.8;
 const {L,W,floor,belt,roof,frontBase,rearBase,roofFront,roofRear,baseW,roofW,wb,R}=l;
 if(c.body==='formula'){
  k.box(shell,.55,.3,wb*.7,paint,0,floor+.22,-.18,.08);
  k.grid(shell,22,10,(u,v)=>{const z=-L+.25+u*(2*L-.32),w=z>.2?.12+(.5-z/L*.35)*.18:.24+Math.exp(-(((z+.7)/.8)**2))*.35,a=v*Math.PI*2;return[Math.cos(a)*w,floor+.3+Math.sin(a)*.16,z];},paint);
  for(const side of [-1,1]){k.box(shell,.35,.3,1.2,paint,side*.48,floor+.22,-.4,.07);k.box(shell,.25,.16,.02,dark,side*.48,floor+.26,.21,.03);for(const z of [-wb/2,wb/2])k.rod(shell,[side*.25,floor+.25,z*.6],[side*l.wheelX,R,z],.019,chrome);}
  k.box(shell,.31,.03,.46,dark,0,floor+.45,.02,.04);k.box(shell,.3,.2,.09,dark,0,floor+.52,-.2,.03);
  k.pipe(shell,[[-.24,floor+.47,-.2],[-.26,floor+.68,.12],[0,floor+.72,.38],[.26,floor+.68,.12],[.24,floor+.47,-.2]],.024,dark,16);
  k.box(shell,W*1.92,.04,.32,dark,0,floor+.07,L-.05,.01);k.box(shell,W*1.7,.04,.3,paint,0,floor+.7,-L+.22,.01);
  for(const side of [-1,1])k.box(shell,.025,.2,.35,paint,side*W*.95,floor+.14,L-.05,.01);
 }else{
 for(const side of [-1,1])k.grid(shell,44,5,(u,v)=>l.sidePoint(-L+u*2*L,v,side),paint,side<0);
 for(const [a,b]of [[frontBase,L],[-L,rearBase]])k.grid(shell,12,6,(u,v)=>{const z=a+(b-a)*u,x=(v*2-1)*l.width(z)*.86;return[x,l.deckY(x,z),l.surfaceZ(x,z)];},paint,true);
 for(const z of [-L,L])k.grid(shell,12,3,(u,v)=>{const x=(u*2-1)*l.width(z);return[x,floor+.06+(l.deckY(x,z)-floor-.06)*v,l.surfaceZ(x,z)];},paint,z>0);
 for(const side of [-1,1]){
  if(!l.shape.open)k.quad(shell,[[side*baseW,belt,frontBase],[side*baseW,belt,rearBase],[side*roofW,roof,roofRear],[side*roofW,roof,roofFront]],glass);
  for(const [zb,zr]of (l.shape.open?[[frontBase,roofFront]]:[[frontBase,roofFront],[rearBase,roofRear]]))k.rod(shell,[side*baseW,belt+.02,zb],[side*roofW,roof,zr],.02,paint);
 }
 for(const [zb,zr]of (l.shape.open?[[frontBase,roofFront]]:[[frontBase,roofFront],[rearBase,roofRear]]))k.quad(shell,[[-baseW,belt+.02,zb],[baseW,belt+.02,zb],[roofW,roof,zr],[-roofW,roof,zr]],glass);
 if(!l.shape.open)k.grid(shell,8,6,(u,v)=>[(v*2-1)*roofW,roof+Math.sin(v*Math.PI)*.04,roofRear+(roofFront-roofRear)*u],paint,true);
 else k.box(shell,baseW*1.8,.08,frontBase-rearBase,dark,0,belt-.16,(frontBase+rearBase)/2);
 for(const s of [-1,1]){k.box(shell,.36,.055,.04,lamp,s*W*.65,l.height(L)-.1,L+.018,.012);k.box(shell,.47,.045,.03,tail,s*W*.55,l.height(-L)-.1,-L-.018,.012);}
 k.box(shell,W*1.2,.12,.025,dark,0,floor+.17,L+.02);k.box(shell,W*1.5,.05,.27,dark,0,floor+.02,L-.05);
 if(c.wing!=='none'){k.box(shell,W*1.8,.035,.27,dark,0,belt+.3,-L+.2);for(const x of [-.4,.4])k.box(shell,.025,.29,.09,dark,x,belt+.15,-L+.2);}
 }
 const wheels=[];for(const z of [-wb/2,wb/2])for(const side of [-1,1]){const pivot=new THREE.Group(),spin=new THREE.Group();g.add(pivot);pivot.add(spin);pivot.position.set(side*l.wheelX,R,z);
  k.cyl(spin,R,l.tireWidth,dark,0,0,0,'x',16);k.cyl(spin,R*.65,.015,chrome,side*(l.tireWidth/2+.006),0,0,'x',12);k.cyl(spin,R*.49,.02,dark,side*(l.tireWidth/2+.016),0,0,'x',12);
  for(let i=0;i<5;i++){const a=i*Math.PI*.4;k.rod(spin,[side*(l.tireWidth/2+.028),0,0],[side*(l.tireWidth/2+.028),Math.cos(a)*R*.55,Math.sin(a)*R*.55],.012,chrome);}
  wheels.push({pivot,spin,front:z>0});
 }
 k.batch(g);g.userData={trafficWheels:wheels,radius:R,config:c,ghost};g.traverse(o=>{if(o.isMesh){o.castShadow=!ghost;o.receiveShadow=!ghost;}});return g;
}
export function animateTraffic(car,speed,steer,dt){for(const w of car.userData.trafficWheels){w.spin.rotation.x+=speed/car.userData.radius*dt;w.pivot.rotation.y=w.front?steer:0;}}
