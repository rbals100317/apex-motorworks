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
 const banner=new THREE.Mesh(new THREE.PlaneGeometry(12,1.5),new THREE.MeshBasicMaterial({map:labelTexture('A P E X   /   M O T O R W O R K S','#41535e','#202a30')}));banner.position.set(0,3,-12.83);g.add(banner);
 g.traverse(o=>{o.renderOrder=-10;});return g;}
export function makeTrack(type='circuit',wet=false){
 const g=new THREE.Group(),asphalt=mat(wet?'#3f4d54':'#41494c',wet?.23:.94),white=mat('#e9e7dd'),red=mat('#dc593d'),dark=mat('#2b3436'),grass=mat('#68765c');
 let curve=null,samples=[],halfWidth=type==='highway'?12:8;
 if(type==='circuit')curve=new THREE.CatmullRomCurve3([[0,-190],[0,80],[27,155],[100,178],[177,135],[180,57],[110,0],[110,-70],[184,-136],[162,-207],[73,-235],[0,-220]].map(([x,z])=>new THREE.Vector3(x,0,z)),true,'catmullrom',.3);
 else if(type==='highway')curve=new THREE.CatmullRomCurve3([[0,-700],[0,-300],[0,250],[30,750],[90,1300],[90,1900]].map(([x,z])=>new THREE.Vector3(x,0,z)),false,'catmullrom',.3);
 if(curve)for(let i=0;i<=800;i++){const t=i/800,pos=curve.getPointAt(t),tan=curve.getTangentAt(t),norm=new THREE.Vector3(tan.z,0,-tan.x);samples.push({x:pos.x,z:pos.z,nx:norm.x,nz:norm.z,yaw:Math.atan2(tan.x,tan.z)});}
 box(g,5000,.2,5000,grass,0,-.16,400).renderOrder=-30;
 function ribbon(a,b,material,raise=.01){const v=[],idx=[];for(let i=0;i<samples.length;i++){const p=samples[i];v.push(p.x+p.nx*a,raise,p.z+p.nz*a,p.x+p.nx*b,raise,p.z+p.nz*b);if(i<samples.length-1){const q=i*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();const o=new THREE.Mesh(geo,material);o.receiveShadow=true;o.renderOrder=-20+raise;g.add(o);}
 if(curve){
 ribbon(-halfWidth-3,halfWidth+3,mat('#92938a'),-.025);ribbon(-halfWidth,halfWidth,asphalt);
 for(const sign of [-1,1]){ribbon(sign*(halfWidth-.25),sign*(halfWidth-.1),white,.02);if(type==='circuit'){
 const verts=[[],[]];for(let i=0;i<samples.length-1;i++){const p=samples[i],q=samples[i+1],bucket=verts[Math.floor(i/4)%2];for(const [n,off]of [[p,halfWidth],[p,halfWidth+1],[q,halfWidth+1],[p,halfWidth],[q,halfWidth+1],[q,halfWidth]])bucket.push(n.x+n.nx*sign*off,.035,n.z+n.nz*sign*off);}verts.forEach((v,i)=>{const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.computeVertexNormals();const m=new THREE.Mesh(geo,i?white:red);m.receiveShadow=true;m.renderOrder=-18;g.add(m);});}
 ribbon(sign*(halfWidth+4),sign*(halfWidth+4.1),dark,.65);
 for(let i=0;i<samples.length;i+=9){const p=samples[i];box(g,.11,.7,.11,white,p.x+p.nx*sign*(halfWidth+4),.35,p.z+p.nz*sign*(halfWidth+4));}
 }
 if(type==='highway')for(let i=0;i<samples.length;i+=3){const p=samples[i];const m=box(g,.15,.02,5,white,p.x,.035,p.z);m.rotation.y=p.yaw;}
 }else{
 const ground=new THREE.Mesh(new THREE.CircleGeometry(140,100),asphalt);ground.rotation.x=-Math.PI/2;ground.position.y=.01;ground.receiveShadow=true;ground.renderOrder=-20;g.add(ground);
 for(const r of [25,50,90,135]){const ring=new THREE.Mesh(new THREE.RingGeometry(r-.1,r+.1,100),white);ring.rotation.x=-Math.PI/2;ring.position.y=.022;ring.renderOrder=-18;g.add(ring);}
 }
 // Start line and timing gantry.
 const spawn=type==='circuit'?{...samples[0]}:type==='highway'?{...samples[110]}:{x:0,z:-70,yaw:0};
 if(type==='circuit'){
 for(let i=0;i<16;i++)for(let j=0;j<3;j++)box(g,1,.018,.65,(i+j)%2?white:dark,-8+i+.5,.032,-190+j*.65);
 for(const side of [-1,1])box(g,.35,7,.35,dark,side*10,3.5,-188);
 const banner=new THREE.Mesh(new THREE.PlaneGeometry(20,1.8),new THREE.MeshStandardMaterial({map:labelTexture('A P E X    /    TEST CIRCUIT'),side:THREE.DoubleSide}));banner.position.set(0,6.8,-188);g.add(banner);
 // Pit building.
 box(g,14,7,62,mat('#babebc'),-29,3.5,-120);box(g,15,.3,65,dark,-29,7,-120);
 for(let i=0;i<10;i++){box(g,.12,2.3,4.4,mat('#445a65',.25),-21.92,5.15,-146+i*5.8);box(g,.13,2.7,4.2,dark,-21.88,1.5,-146+i*5.8);}
 const pitText=new THREE.Mesh(new THREE.PlaneGeometry(35,2),new THREE.MeshStandardMaterial({map:labelTexture('MOTORWORKS / PROVING GROUND')}));pitText.rotation.y=Math.PI/2;pitText.position.set(-21.8,7.8,-120);g.add(pitText);
 for(let step=0;step<6;step++)box(g,4,1.3,52,mat(step%2?'#6e868e':'#a3b4ba'),37+step*3,step*.7+.5,-60);
 }
 // Cones define the skidpad; each cone is intentionally visible at a distance.
 for(let i=0;i<(type==='skidpad'?60:22);i++){
 let x,z;if(type==='skidpad'){const a=i/60*Math.PI*2;x=Math.cos(a)*90;z=Math.sin(a)*90;}else{const s=samples[Math.floor(i/(22)*samples.length)];x=s.x+s.nx*(halfWidth+1.8);z=s.z+s.nz*(halfWidth+1.8);}
 const cone=new THREE.Mesh(new THREE.ConeGeometry(.27,.8,8),red);cone.position.set(x,.4,z);g.add(cone);box(g,.55,.05,.55,dark,x,.03,z);
 }
 // Sparse vegetation uses instancing to keep the driving scene inexpensive.
 const trunks=new THREE.InstancedMesh(new THREE.CylinderGeometry(.2,.32,3,6),mat('#655e50'),180),crowns=new THREE.InstancedMesh(new THREE.ConeGeometry(2.8,9,7),mat('#3e5947'),180),dummy=new THREE.Object3D();
 let seed=1337,placed=0;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<180;i++){let x,z;for(let attempt=0;attempt<30;attempt++){x=(rand()-.5)*950;z=type==='highway'?rand()*2700-700:(rand()-.5)*950;const near=nearest(x,z);if(near.distance>35&&Math.abs(x)>22)break;}const sc=.6+rand()*.9;dummy.position.set(x,1.5,z);dummy.scale.setScalar(sc);dummy.updateMatrix();trunks.setMatrixAt(placed,dummy.matrix);dummy.position.y=5*sc;dummy.updateMatrix();crowns.setMatrixAt(placed,dummy.matrix);placed++;}trunks.castShadow=true;crowns.castShadow=true;g.add(trunks,crowns);
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2;const mt=new THREE.Mesh(new THREE.ConeGeometry(150+i%3*50,100+i%4*25,5),mat(i%2?'#7a8c8a':'#8e9b97'));mt.position.set(Math.cos(a)*900,-5,Math.sin(a)*900+200);g.add(mt);}
 function nearest(x,z){if(type==='skidpad')return {distance:Math.max(0,Math.hypot(x,z)-137),index:0,x:0,z:0,nx:0,nz:0,road:Math.hypot(x,z)<140};let best=Infinity,idx=0;for(let i=0;i<samples.length;i++){const d=(x-samples[i].x)**2+(z-samples[i].z)**2;if(d<best){best=d;idx=i;}}return {...samples[idx],distance:Math.sqrt(best),index:idx,road:best<halfWidth*halfWidth};}
 return {group:g,type,samples,halfWidth,spawn,nearest,length:curve?curve.getLength():0};
}
