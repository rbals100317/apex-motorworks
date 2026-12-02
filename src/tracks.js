import * as THREE from 'three';
import {addTrackDetail,addCrashLabDetail} from './track-detail.js';
import {interpolateFrame,asphaltMaterial,addDragVenue} from './track-surfaces.js';
import {buildCrashCourse} from './vehicle-damage.js';
import circuitData from './data/circuits.json' with {type:'json'};
export const TRACKS={
 circuit:{name:'APEX 테스트 서킷',en:'APEX TEST CIRCUIT',short:'APEX',length:0,width:16,theme:'park',description:'기본 테스트 · 연속 코너'},
 yas:{name:'야스 마리나',en:'YAS MARINA',short:'YAS MARINA',length:5281,width:14,theme:'marina',description:'긴 직선 · 마리나 · 2021 이후 배치'},
 nordschleife:{name:'뉘르부르크링 노르트슐라이페',en:'NÜRBURGRING NORDSCHLEIFE',short:'NORDSCHLEIFE',length:20832,width:10,theme:'forest',description:'고도 변화 · 연속 코너'},
 monza:{name:'몬자',en:'AUTODROMO NAZIONALE MONZA',short:'MONZA',length:5793,width:12,theme:'park',description:'고속 직선 · 시케인'},
 dragstrip:{name:'APEX 드래그 레이스웨이',en:'APEX DRAG RACEWAY',short:'DRAG RACEWAY',length:402.336,width:16,theme:'industrial',description:'2레인 · 출발 신호 · 201 / 402 / 1,000 m'},
 highway:{name:'무한 직선로',en:'ENDLESS HIGHWAY',short:'INFINITY',length:Infinity,width:24,theme:'desert',description:'끝없는 직선 · 최고속 · 내구 테스트'},
 crashlab:{name:'파괴 테스트장',en:'CRASH TEST FACILITY',short:'CRASH LAB',length:0,width:64,theme:'industrial',description:'충돌 벽 · 타이어 장벽 · 브레이크어웨이 장애물'},
 skidpad:{name:'원형 테스트장',en:'DYNAMICS SKIDPAD',short:'SKIDPAD',length:0,width:280,theme:'park',description:'드리프트 · 접지력 테스트'}
};
const APEX=[[0,0,0],[0,0,270],[27,0,345],[100,0,368],[177,0,325],[180,0,247],[110,0,190],[110,0,120],[184,0,54],[162,0,-17],[73,0,-45],[0,0,-30]];
export function createRoute(type){
 const data=circuitData[type],def=TRACKS[type]||TRACKS.circuit;
 if(type==='dragstrip')return {type,length:402.336,closed:false,samples:[],spawn:{x:-4,y:0,z:-3,yaw:0},at:d=>({x:0,y:0,z:d,yaw:0,nx:1,nz:0,s:d,grade:0}),nearest:(x,z)=>({x:0,y:0,z,nx:1,nz:0,yaw:0,distance:Math.abs(x),signed:x,s:z,index:0,road:Math.abs(x)<8&&z>-60&&z<2002,grade:0}),bounds:{minX:-32,maxX:32,minZ:-60,maxZ:1402.336}};
 if(type==='highway')return {type,length:Infinity,closed:false,samples:[],spawn:{x:0,y:0,z:0,yaw:0},at:d=>({x:0,y:0,z:d,yaw:0,nx:1,nz:0,s:d,grade:0}),nearest:(x,z)=>({x:0,y:0,z,nx:1,nz:0,yaw:0,distance:Math.abs(x),signed:x,s:z,index:0,road:Math.abs(x)<12,grade:0}),bounds:{minX:-12,maxX:12,minZ:-100,maxZ:100}};
 if(type==='crashlab')return {type,length:0,closed:false,samples:[],spawn:{x:0,y:0,z:-110,yaw:0},at:d=>({x:0,y:0,z:d,nx:1,nz:0,yaw:0,s:d,grade:0}),nearest:(x,z)=>({x:0,y:0,z,nx:1,nz:0,yaw:0,s:z,signed:x,distance:Math.abs(x),road:Math.abs(x)<32&&Math.abs(z)<170,grade:0}),bounds:{minX:-32,maxX:32,minZ:-170,maxZ:170}};
 if(type==='skidpad')return {type,length:0,closed:false,samples:[],spawn:{x:0,y:0,z:-70,yaw:0},at:()=>({x:0,y:0,z:0,yaw:0}),nearest:(x,z)=>({x:0,y:0,z,nx:1,nz:0,yaw:0,distance:Math.max(0,Math.hypot(x,z)-137),s:0,index:0,road:Math.hypot(x,z)<140,grade:0}),bounds:{minX:-150,maxX:150,minZ:-150,maxZ:150}};
 const points=(data?data.points:APEX).map(p=>new THREE.Vector3(...p));
 const curve=new THREE.CatmullRomCurve3(points,true,'centripetal');curve.arcLengthDivisions=20000;curve.updateArcLengths();
 // Uniform horizontal correction keeps the playable lap at the published length.
 if(data){for(let iteration=0;iteration<3;iteration++){const k=data.officialLength/curve.getLength();points.forEach(p=>{p.x*=k;p.z*=k;});curve.updateArcLengths();}}
 const length=curve.getLength(),count=Math.ceil(length/3),samples=[];
 const bounds={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity};
 for(let i=0;i<count;i++){const t=i/count,p=curve.getPointAt(t),v=curve.getTangentAt(t),h=Math.hypot(v.x,v.z);const q={x:p.x,y:p.y,z:p.z,nx:v.z/h,nz:-v.x/h,yaw:Math.atan2(v.x,v.z),grade:v.y/h,s:i/count*length,index:i};samples.push(q);bounds.minX=Math.min(bounds.minX,p.x);bounds.maxX=Math.max(bounds.maxX,p.x);bounds.minZ=Math.min(bounds.minZ,p.z);bounds.maxZ=Math.max(bounds.maxZ,p.z);}
 const cell=60,grid=new Map();const tag=(x,z)=>Math.floor(x/cell)+','+Math.floor(z/cell);
 for(let i=0;i<count;i++){const p=samples[i],k=tag(p.x,p.z);if(!grid.has(k))grid.set(k,[]);grid.get(k).push(i);}
 // AI look-ahead only needs heading. Precompute the short angular arc once,
 // preserving the exact full-frame interpolation without allocating poses.
 const yawSteps=new Float64Array(count);
 for(let i=0;i<count;i++){const d=samples[(i+1)%count].yaw-samples[i].yaw;yawSteps[i]=Math.atan2(Math.sin(d),Math.cos(d));}
 function headingAt(distance){const s=((distance%length)+length)%length,f=s/length*count,i=Math.floor(f);return samples[i].yaw+yawSteps[i]*(f-i);}
 function at(distance){const s=((distance%length)+length)%length,f=s/length*count,i=Math.floor(f),a=samples[i],b=samples[(i+1)%count],t=f-i;const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t,z=a.z+(b.z-a.z)*t;return {...a,...interpolateFrame(a,b,t),x,y,z,s,index:i};}
 let cachedX=NaN,cachedZ=NaN,cachedNearest;
 function nearest(x,z){
  if(x===cachedX&&z===cachedZ)return cachedNearest;
  let best=Infinity,winner=0,amount=0,px=0,pz=0,blend=0;
  const gx=Math.floor(x/cell),gz=Math.floor(z/cell);
  const inspect=i=>{const a=samples[i],b=samples[(i+1)%count],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1))),qx=a.x+dx*t,qz=a.z+dz*t,d=(x-qx)**2+(z-qz)**2;if(d<best){best=d;winner=i;blend=t;px=qx;pz=qz;}};
  // Visit existing cell arrays directly; allocate only the winning result.
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){const ids=grid.get((gx+a)+','+(gz+b));if(ids){amount+=ids.length;for(const i of ids)inspect(i);}}
  if(!amount)for(let i=0;i<count;i++)inspect(i);
  const a=samples[winner],b=samples[(winner+1)%count];cachedX=x;cachedZ=z;
  const frame=interpolateFrame(a,b,blend);
  return cachedNearest={...a,...frame,x:px,z:pz,y:a.y+(b.y-a.y)*blend,s:(winner+blend)/count*length,signed:(x-px)*frame.nx+(z-pz)*frame.nz,distance:Math.sqrt(best),road:best<(def.width/2)**2};
 }

 return {type,closed:true,length,samples,spawn:at(0),at,headingAt,nearest,bounds,source:data};
}
const material=(color,roughness=.8)=>new THREE.MeshStandardMaterial({color,roughness});
function box(g,w,h,d,m,x,y,z){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);o.castShadow=true;o.receiveShadow=true;g.add(o);return o;}
function ribbon(group,points,a,b,material,raise=0,order=0){
 if(a>b)[a,b]=[b,a];
 // Spatial chunks allow both renderers to cull track sections behind the camera.
 for(let start=0;start<points.length-1;start+=160){const end=Math.min(points.length-1,start+160),v=[],idx=[];for(let i=start;i<=end;i++){const p=points[i];v.push(p.x+p.nx*a,p.y+raise,p.z+p.nz*a,p.x+p.nx*b,p.y+raise,p.z+p.nz*b);if(i<end){const q=(i-start)*2;idx.push(q,q+2,q+1,q+1,q+2,q+3);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.setAttribute('uv',new THREE.Float32BufferAttribute(v.flatMap((_,i)=>i%3===0?[v[i]*.5,v[i+2]*.5]:[]),2));geo.computeVertexNormals();const o=new THREE.Mesh(geo,material);o.receiveShadow=true;o.renderOrder=order;group.add(o);}
}
function barriers(group,points,offset,mat){
 for(let start=0;start<points.length-1;start+=160){const end=Math.min(points.length-1,start+160),v=[],idx=[];for(let i=start;i<=end;i++){const p=points[i],x=p.x+p.nx*offset,z=p.z+p.nz*offset;v.push(x,p.y,z,x,p.y+.75,z);if(i<end){const q=(i-start)*2;idx.push(q,q+1,q+2,q+1,q+3,q+2);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setIndex(idx);geo.computeVertexNormals();group.add(new THREE.Mesh(geo,mat));}
 ribbon(group,points,offset-.075,offset+.075,mat,.76);
}
function curbs(group,points,halfWidth,red,white){
 const mat=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9});
 for(let start=0;start<points.length-1;start+=160){const end=Math.min(points.length-1,start+160),v=[],colors=[],idx=[];
  for(let i=start;i<end;i++)for(const side of [-1,1]){
   const color=i%2?white.color:red.color;
   // A sloped inner face, raised rib and tapered outer edge.
   const profile=side<0?[[-halfWidth-.7,.008],[-halfWidth-.55,.07],[-halfWidth-.12,.04],[-halfWidth,.012]]:[[halfWidth,.012],[halfWidth+.12,.04],[halfWidth+.55,.07],[halfWidth+.7,.008]];
   for(let j=0;j<profile.length-1;j++){const base=v.length/3;for(const p of [points[i],points[i+1]])for(const [off,h]of [profile[j],profile[j+1]]){v.push(p.x+p.nx*off,p.y+h,p.z+p.nz*off);colors.push(color.r,color.g,color.b);}idx.push(base,base+2,base+1,base+1,base+2,base+3);}
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(v,3));geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,mat);mesh.name='Raised kerb profile';mesh.renderOrder=-17;mesh.receiveShadow=true;group.add(mesh);
 }
}
export function trackSurface(route,halfWidth,x,z){
 const n=route.nearest(x,z),d=n.distance;
 const surface=n.road?'road':route.closed&&d<halfWidth+.7?'kerb':route.closed&&d<halfWidth+3.35?'runoff':'grass';
 let kerbHeight=0;if(surface==='kerb'){const u=(d-halfWidth)/.7;kerbHeight=u<.17?.012+u/.17*.028:u<.79?.04+(u-.17)/.62*.03:.07-(u-.79)/.21*.062;}
 return {...n,surface,kerbHeight};
}

export function makeTrack(type='circuit',wet=false,low=false,crashPreset='mixed',dragDistance=402.336){
 if(!TRACKS[type])type='circuit';
 const route=createRoute(type),def=TRACKS[type],group=new THREE.Group(),halfWidth=def.width/2;
 const asphalt=asphaltMaterial(wet),white=material('#e4e5dd'),red=material(type==='yas'?'#48b3bb':'#b94c41'),barrier=material('#a1a6a5',.5),green=material(type==='yas'?'#b7a981':type==='highway'?'#8f8366':'#526447');
 group.userData.ownedTextures=[asphalt.map];
 let minY=route.samples.length?Math.min(...route.samples.map(p=>p.y))-30:-.2;
 const floor=box(group,20000,.1,20000,green,0,minY-.1,0);floor.renderOrder=-40;
 if(route.closed){
  const pts=[...route.samples,route.samples[0]];
  ribbon(group,pts,-110,110,green,-.18,-30);
  ribbon(group,pts,-halfWidth-4,halfWidth+4,material(type==='yas'?'#52a6b0':'#aaa28c'),-.025,-25);
  ribbon(group,pts,-halfWidth,halfWidth,asphalt,0,-20);
  for(const side of [-1,1]){
   ribbon(group,pts,side*(halfWidth-.3),side*(halfWidth-.13),white,.022,-18);
   const rail=barrier.clone();rail.side=THREE.DoubleSide;barriers(group,pts,side*(halfWidth+3.5),rail);
  }
  curbs(group,pts,halfWidth,red,white);
  const start=new THREE.Group();const sp=route.spawn;start.position.set(sp.x,sp.y,sp.z);start.rotation.y=sp.yaw;group.add(start);
  for(let i=0;i<12;i++)for(let j=0;j<2;j++)box(start,def.width/12,.014,.55,(i+j)%2?white:asphalt,-halfWidth+(i+.5)*def.width/12,.04,j*.55);
  for(const side of [-1,1])box(start,.3,6,.3,barrier,side*(halfWidth+2),3,0);box(start,def.width+4,.6,.5,material('#253238'),0,6,0);
  const pitMat=material('#b5bab9');box(start,12,7,80,pitMat,-halfWidth-17,3.5,-35);box(start,13,.25,82,material('#455560'),-halfWidth-17,7,-35);
  for(let i=0;i<12;i++)box(start,.1,2.7,4,material('#263942',.25),-halfWidth-10.9,4.8,-70+i*6);
  if(type==='yas'){
   const sea=box(start,200,.05,430,material('#245e6c',.22),-180,-.3,-190);sea.renderOrder=-28;
   for(let i=0;i<8;i++){box(start,8,2,24,white,-100-(i%2)*30,1,-100-i*26);box(start,4,2,10,material('#d3d9d6'),-100-(i%2)*30,3,-100-i*26);}
   const hotel=new THREE.Mesh(new THREE.SphereGeometry(1,24,12),new THREE.MeshPhysicalMaterial({color:'#829ba8',metalness:.5,roughness:.3,wireframe:true}));hotel.scale.set(58,23,90);hotel.position.set(-65,15,-290);start.add(hotel);
  }
  addTrackDetail(group,route,def,low);
  // Trackside forest/park trees follow the actual centreline corridor.
  const amount=low?140:type==='nordschleife'?1100:500,dummy=new THREE.Object3D(),cells=new Map(),trunkGeo=new THREE.CylinderGeometry(.25,.4,4,5),crownGeo=new THREE.ConeGeometry(type==='yas'?2:3.4,type==='yas'?5:11,7),trunkMat=material('#5a5144'),crownMat=material(type==='yas'?'#65734d':'#284c3b');
  let seed=42;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<amount;i++){const p=route.at(i/amount*route.length),offset=(i%2?1:-1)*(halfWidth+12+rand()*65),sc=.7+rand()*.6,x=p.x+p.nx*offset,z=p.z+p.nz*offset;if(route.nearest(x,z).distance<halfWidth+7)continue;const key=Math.floor(x/700)+','+Math.floor(z/700);if(!cells.has(key))cells.set(key,[]);cells.get(key).push({x,z,y:p.y,sc});}
  for(const trees of cells.values()){const trunks=new THREE.InstancedMesh(trunkGeo,trunkMat,trees.length),crowns=new THREE.InstancedMesh(crownGeo,crownMat,trees.length);trunks.name='Spatial tree trunks';crowns.name='Spatial tree crowns';trees.forEach(({x,y,z,sc},i)=>{dummy.position.set(x,y+1.5,z);dummy.scale.setScalar(sc);dummy.updateMatrix();trunks.setMatrixAt(i,dummy.matrix);dummy.position.y=y+6*sc;dummy.updateMatrix();crowns.setMatrixAt(i,dummy.matrix);});trunks.castShadow=crowns.castShadow=!low;group.add(trunks,crowns);}
  group.userData.treeCells=cells.size;
 }else if(type==='dragstrip'){
  route.length=[201.168,402.336,1000].includes(Number(dragDistance))?Number(dragDistance):402.336;route.bounds.maxZ=route.length+1000;
  const nearest=route.nearest;route.nearest=(x,z)=>({...nearest(x,z),road:Math.abs(x)<8&&z>-60&&z<route.bounds.maxZ});
  const points=Array.from({length:Math.ceil((route.length+1060)/12)+1},(_,i)=>({x:0,y:0,z:-60+i*12,nx:1,nz:0}));
  ribbon(group,points,-10,10,material('#8b9290'),-.03,-25);ribbon(group,points,-8,8,asphalt,0,-20);floor.position.y=-.2;
  route.dragVenue=addDragVenue(group,route.length,low);
 }else if(type==='highway'){
  // A finite reusable scene window, moved with the car. The road coordinate is unbounded.
  const moving=new THREE.Group();group.add(moving);floor.position.y=-.2;moving.userData.endless=true;
  const straight=Array.from({length:161},(_,i)=>({x:0,y:0,z:-1600+i*20,nx:1,nz:0}));
  ribbon(moving,straight,-halfWidth,halfWidth,asphalt,0,-20);
  for(const side of [-1,1]){ribbon(moving,straight,side*(halfWidth-.3),side*(halfWidth-.13),white,.015,-18);const rail=barrier.clone();rail.side=THREE.DoubleSide;barriers(moving,straight,side*(halfWidth+3.5),rail);}
  for(let i=-80;i<80;i++)for(const side of [-1,1])box(moving,.15,.015,7,white,side*4,.012,i*20);
  for(let i=-15;i<16;i++)for(const side of [-1,1]){box(moving,.18,8,.18,barrier,side*16,4,i*100);box(moving,3,.12,.4,white,side*15,8,i*100);}
  route.update=z=>{const next=Math.floor(z/200)*200;if(moving.position.z===next)return;moving.position.z=next;floor.position.z=next;floor.updateMatrix();};
 }else if(type==='crashlab'){
  floor.position.y=-.2;box(group,64,.06,340,asphalt,0,-.03,0);
  addCrashLabDetail(group);
  route.crashCourse=buildCrashCourse(group,crashPreset);
  for(const x of [-24,-8,8,24])box(group,.12,.016,320,white,x,.018,0);
 }else{
  floor.position.y=-.2;const disk=new THREE.Mesh(new THREE.CircleGeometry(140,96),asphalt);disk.rotation.x=-Math.PI/2;disk.receiveShadow=true;disk.position.y=.01;disk.renderOrder=-20;group.add(disk);for(const r of [25,50,90,135]){const ring=new THREE.Mesh(new THREE.RingGeometry(r-.1,r+.1,96),white);ring.rotation.x=-Math.PI/2;ring.position.y=.022;ring.renderOrder=-18;group.add(ring);}
 }
 if(type!=='crashlab')group.traverse(o=>{if(o!==group&&!o.userData.endless){o.updateMatrix();o.matrixAutoUpdate=false;}});
 return {...route,group,halfWidth,definition:def,surfaceAt:(x,z)=>trackSurface(route,halfWidth,x,z)};
}
