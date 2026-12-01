import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';

export function buildValveTrain(ctx,bank,b,{count,len,width}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(bank,'valvetrain-'+b,`뱅크 ${b+1} · 밸브 기구`);
 g.userData.valveCount=count*4;
 for(const side of [-1,1]){
  const kind=side<0?'intake':'exhaust',label=side<0?'흡기':'배기',root=p.assembly(g,`valve-set-${kind}-${b}`,`${label} 밸브 계통`),groups={};
  for(const [key,name] of [['valves','밸브 헤드 · 스템'],['guides','가이드 · 시트'],['springs','밸브 스프링'],['retainers','리테이너 · 분할 코터'],['tappets','버킷 태핏']])groups[key]=p.assembly(root,`${key}-${kind}-${b}`,`${label} · ${name}`);
  if(low)continue;
  for(let i=0;i<count;i++)for(const offset of [-1,1]){
   const z=-len*.39+(count>1?i/(count-1):.5)*len*.78,x=side*width*.24,zz=z+offset*.012,bore=Math.min(.037,len*.32/count,width*.32),headX=side*bore*.42,stem=new THREE.Vector3(x-headX,.074,0);
   const place=(target,build)=>{const valve=new THREE.Group();target.add(valve);valve.position.set(x,.001,zz);valve.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),stem.clone().normalize());valve.scale.y=stem.length()/.074;valve.scale.x=valve.scale.z=Math.min(1,bore*.27/.012);build(valve);p.bake(valve,target);};
   place(groups.valves,v=>p.lathe(v,[[0,-.074],[.010,-.074],[.012,-.070],[.010,-.066],[.0032,-.062],[.0032,0],[0,0]],m.chrome,[0,0,0],'y',16));
   place(groups.guides,v=>{p.sleeve(v,[0,-.062,0],[0,-.042,0],.0058,m.copper,.0035);p.annulus(v,.0108,.004,.003,m.darkMetal,[0,-.053,0],'y');});
   place(groups.springs,v=>{const coil=[];for(let j=0;j<=64;j++){const t=j/64,angle=t*Math.PI*10,y=-.050+.041*(t-Math.sin(t*Math.PI*2)*.08);coil.push([Math.cos(angle)*.008,y,Math.sin(angle)*.008]);}k.pipe(v,coil,.0015,m.chrome,72);});
   place(groups.retainers,v=>{p.annulus(v,.011,.0035,.003,m.darkMetal,[0,-.007,0],'y');for(const a of [0,Math.PI]){const shape=[];for(let j=0;j<=10;j++){const t=a+.08+j/10*(Math.PI-.16);shape.push([Math.cos(t)*.0048,Math.sin(t)*.0048]);}for(let j=10;j>=0;j--){const t=a+.08+j/10*(Math.PI-.16);shape.push([Math.cos(t)*.0033,Math.sin(t)*.0033]);}const o=p.extrusion(v,shape,.004,m.chrome,[0,-.004,0],0);o.rotation.x=Math.PI/2;}});
   place(groups.tappets,v=>p.lathe(v,[[.0105,-.004],[.012,-.004],[.012,.0035],[0,.0035],[0,.001],[.0105,.001],[.0105,-.004]],m.cast,[0,0,0],'y',20));
  }
 }
 return g;
}
function hull(points){
 const sorted=points.slice().sort((a,b)=>a[0]-b[0]||a[1]-b[1]),cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const half=items=>{const out=[];for(const p of items){while(out.length>1&&cross(out.at(-2),out.at(-1),p)<=0)out.pop();out.push(p);}return out;};
 return [...half(sorted).slice(0,-1),...half(sorted.reverse()).slice(0,-1)];
}
const envelope=(gears,pad)=>hull(gears.flatMap(a=>Array.from({length:20},(_,i)=>{const t=i*Math.PI/10;return[a.x+Math.cos(t)*(a.r+pad),a.y+Math.sin(t)*(a.r+pad)];})));
export function buildTimingDrive(ctx,parent,{crankY,len,ez,cams,sign}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'timing-drive','타이밍 체인 · 스프로킷 · 가이드 · 텐셔너'),cover=p.assembly(parent,'timing-cover','타이밍 커버 · 가스켓 · 장착 플랜지');
 const z=ez+sign*len*.52,gears=[{x:0,y:crankY,r:.045},...cams],outline=envelope(gears,.015);
 cover.userData.releaseSign=sign;g.userData.gears=gears;g.userData.chainZ=z;
 const leaf=(id,label)=>{const item=p.assembly(cover,id,label);return low?cover:item;},shell=leaf('timing-shell','중공 타이밍 하우징 · 리브 · 열린 후면'),seal=leaf('timing-gasket','둘레 가스켓 · 크랭크 오일 씰'),hardware=leaf('timing-hardware','커버 체결 볼트 · 장착부');
 const inset=distance=>outline.map((point,i)=>{const a=outline[(i+outline.length-1)%outline.length],b=outline[(i+1)%outline.length],edge1=new THREE.Vector2(point[0]-a[0],point[1]-a[1]).normalize(),edge2=new THREE.Vector2(b[0]-point[0],b[1]-point[1]).normalize(),n1=new THREE.Vector2(-edge1.y,edge1.x),n2=new THREE.Vector2(-edge2.y,edge2.x),v=n1.clone().add(n2).multiplyScalar(distance/(1+n1.dot(n2)));return[point[0]+v.x,point[1]+v.y];});
 p.plate(seal,outline,[inset(.0045)],.002,m.seal,[0,0,z+sign*.001],'z',0);
 p.plate(shell,outline,[inset(.003)],.022,m.cast,[0,0,z+sign*.013],'z',0);
 p.plate(shell,outline,[[0,crankY,.017]],.003,m.cast,[0,0,z+sign*.0255],'z',0);
 p.annulus(seal,.022,.0145,.005,m.seal,[0,crankY,z+sign*.025]);p.annulus(seal,.025,.021,.002,m.chrome,[0,crankY,z+sign*.028]);
 for(const cam of cams)k.rod(shell,[cam.x*.8,crankY+(cam.y-crankY)*.65,z+sign*.029],[cam.x,cam.y,z+sign*.029],.002,m.cast,low?6:10);
 const mount=inset(.007);for(let i=0;i<mount.length;i+=Math.max(1,Math.floor(mount.length/8))){const a=mount[i];p.fastener(hardware,[a[0],a[1],z+sign*.029],sign>0?'z':'-z',.0045);}
 const sprockets=p.assembly(g,'timing-sprockets','크랭크 · 캠 스프로킷 · 축 체결부'),chain=p.assembly(g,'timing-chain','롤러 체인 · 핀 · 천공 링크 플레이트'),tensioner=p.assembly(g,'timing-tensioner','유압 텐셔너 · 가이드 슈');
 if(low)return g;
 for(const a of gears){
  p.annulus(sprockets,a.r,.009,.009,m.cast,[a.x,a.y,z]);p.fastener(sprockets,[a.x,a.y,z+sign*.008],sign>0?'z':'-z',.006);
  p.sleeve(sprockets,[a.x,a.y,ez+sign*len*.45],[a.x,a.y,z],.009,m.chrome,.005);
  for(let j=0;j<16;j++){const angle=j*Math.PI/8;k.cyl(sprockets,.0025,.012,m.darkMetal,a.x+Math.cos(angle)*a.r,a.y+Math.sin(angle)*a.r,z,'z',6);}
 }
 // A closed roller chain follows the tangent envelope of the actual cam centres.
 const points=envelope(gears,.003).map(([x,y])=>new THREE.Vector3(x,y,z)),curve=new THREE.CatmullRomCurve3(points,true),length=curve.getLength(),rollers=Math.max(24,Math.ceil(length/.013));
 // One shared perforated link form is instanced during construction, then batched.
 const link=k.primitive('roller-chain-link',()=>{const shape=new THREE.Shape(),r=.0044,x=.0065;shape.absarc(-x,0,r,Math.PI/2,Math.PI*1.5,false);shape.absarc(x,0,r,-Math.PI/2,Math.PI/2,false);shape.closePath();for(const xx of [-x,x]){const hole=new THREE.Path();hole.absarc(xx,0,.0018,0,Math.PI*2,true);shape.holes.push(hole);}const geo=new THREE.ExtrudeGeometry(shape,{depth:.0018,bevelEnabled:false,curveSegments:4});geo.translate(0,0,-.0009);return geo;});
 for(let i=0;i<rollers;i++){
  const a=curve.getPointAt(i/rollers),b=curve.getPointAt((i+1)/rollers),angle=Math.atan2(b.y-a.y,b.x-a.x),span=a.distanceTo(b);
  k.cyl(chain,.003,.010,m.chrome,a.x,a.y,z,'z',8);
  for(const side of [-1,1]){const at=z+side*(i%2?.0072:.0053),plate=k.mesh(chain,link,m.darkMetal,(a.x+b.x)/2,(a.y+b.y)/2,at);plate.rotation.z=angle;plate.scale.x=span/.013;k.cyl(chain,.0017,.002,m.chrome,a.x,a.y,z+side*.0086,'z',8);}
 }
 const targetY=crankY+(Math.max(...cams.map(a=>a.y))-crankY)*.45,sample=Array.from({length:160},(_,i)=>({u:i/160,point:curve.getPointAt(i/160)})).filter(a=>a.point.x>0).sort((a,b)=>Math.abs(a.point.y-targetY)-Math.abs(b.point.y-targetY))[0];
 const point=sample.point,tangent=curve.getTangentAt(sample.u),shoe=point.clone().add(new THREE.Vector3(.007,0,0));
 p.sleeve(tensioner,[shoe.x+.03,shoe.y,z],shoe.toArray(),.009,m.cast,.005);
 k.rod(tensioner,shoe.clone().addScaledVector(tangent,-.023).toArray(),shoe.clone().addScaledVector(tangent,.023).toArray(),.004,m.rubber);
 return g;
}
