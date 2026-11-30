import * as THREE from 'three';
const mat=(color,roughness=.85)=>new THREE.MeshStandardMaterial({color,roughness});
function box(g,w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function labelTexture(text,color='#f4f4f0',bg='#22292c'){const cv=document.createElement('canvas');cv.width=1024;cv.height=128;const ctx=cv.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,1024,128);ctx.fillStyle=color;ctx.font='bold 66px Arial';ctx.textAlign='center';ctx.fillText(text,512,88);return new THREE.CanvasTexture(cv);}
export function makeWorkshop(){const g=new THREE.Group();const floor=box(g,100,.1,100,mat('#1c2429',.65),0,-.16,0);const plinth=new THREE.Mesh(new THREE.CylinderGeometry(4.2,4.3,.12,100),mat('#252d33',.45));plinth.position.y=-.055;plinth.receiveShadow=true;g.add(plinth);
 const grid=new THREE.GridHelper(80,80,'#344149','#263239');grid.position.y=-.095;g.add(grid);
 const ring=new THREE.Mesh(new THREE.TorusGeometry(4.12,.009,5,140),new THREE.MeshBasicMaterial({color:'#64747c'}));ring.rotation.x=Math.PI/2;ring.position.y=.008;g.add(ring);
 for(let i=0;i<64;i++){const a=i/64*Math.PI*2;const tick=box(g,.008,.008,i%8===0?.18:.07,mat('#77868d'),Math.sin(a)*3.99,.012,Math.cos(a)*3.99);tick.rotation.y=a;}
 const orange=new THREE.MeshBasicMaterial({color:'#f57847'});for(const side of [-1,1])box(g,.025,.015,1.1,orange,side*4,.015,0);
 const wall=mat('#202a30');box(g,36,10,.2,wall,0,4,-13);
 for(let i=-4;i<=4;i++){box(g,.06,8,.1,mat('#34434a'),i*4,3,-12.84);box(g,2,.035,.08,new THREE.MeshBasicMaterial({color:'#9bbbc7'}),i*4,2.8,-12.7);}
 const banner=new THREE.Mesh(new THREE.PlaneGeometry(12,1.5),new THREE.MeshBasicMaterial({map:labelTexture('A P E X   /   M O T O R W O R K S','#41535e','#202a30')}));banner.userData.skipSoftware=true;banner.position.set(0,3,-12.83);g.add(banner);
 g.traverse(o=>{o.renderOrder=-10;});return g;}
export {makeTrack} from './tracks.js';
