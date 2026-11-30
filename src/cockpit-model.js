import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';
import {buildSeat} from './interior-detail.js';

export function buildCockpit(ctx){
 const {c,l,k,m,part,low,rig}=ctx,p=precisionKit(k,m,low),s=surfaceKit(k,low),{floor,belt,roof,frontBase,rearBase,roofFront,roofRear,baseW,roofW,shape}=l;
 const g=part('interior','Sculpted cockpit, trim and controls'),floorY=Math.max(floor+.11,belt-.41),seatZ=Math.max(rearBase+.23,frontBase-.72),seatX=Math.min(.38,baseW*.51),dashZ=frontBase-.12,sx=-seatX,sy=belt+.035,sz=frontBase-.32;
 const shell=p.assembly(g,'cockpit-floor','성형 카펫 · 터널 · 풋레스트');
 k.grid(shell,low?18:32,low?12:22,(u,v)=>{const x=(u*2-1)*baseW*.96,z=rearBase+(frontBase-rearBase)*v,tunnel=.072*Math.exp(-((x/.115)**4));return[x,floorY-.03+tunnel+.025*Math.abs(u*2-1)**8,z];},m.leather);
 for(const side of [-1,1]){
  const x=side*seatX;const mat=k.box(shell,.31,.009,.47,m.dark,x,floorY-.015,seatZ+.26,.035);for(let i=0;i<5;i++)k.rod(shell,[x-.13+i*.065,floorY-.009,seatZ+.12],[x-.13+i*.065,floorY-.009,seatZ+.44],.001,m.darkMetal);
 }
 for(const side of [-1,1])buildSeat(g,k,m,low,c,[side*seatX,floorY+.1,seatZ],side<0?0:1);
 const dash=p.assembly(g,'dashboard','대시보드 · 송풍구 · 스티치 · 디스플레이');
 const top=(x,t)=>{const hood=.047*Math.exp(-(((x-sx)/.19)**4));return[x,belt+.027+hood*Math.sin(t*Math.PI)+.012*Math.cos(x/baseW*Math.PI*.5),dashZ+.13-t*.27];};
 k.grid(dash,low?24:48,low?12:22,(u,v)=>top((u*2-1)*baseW*.96,v),m.leather,true);
 const face=(q,t,depth=0)=>[q*baseW*.96,belt-.135+t*.172,dashZ-.14-.018*Math.sin(t*Math.PI)+depth];
 const vents=[[-.82,.66,.10,.22],[.82,.66,.10,.22],[.24,.35,.17,.11]],holes=vents.map(([x,y,w,h])=>s.rounded([[x-w,y-h],[x-w,y+h],[x+w,y+h],[x+w,y-h]],.22));
 s.skin(dash,[[-1,0],[1,0],[1,1],[-1,1]],holes,face,m.leather,low?2:3);
 vents.forEach(([cx,cy,w,h],i)=>{const loop=holes[i];s.wall(dash,loop,face,.032,m.dark,.92);s.skin(dash,loop,[],(q,t)=>face(q,t,.033),m.dark,0);s.loop(dash,loop,(q,t)=>face(q,t,-.002),.0025,m.chrome);
  for(let n=0;n<4;n++){const t=cy-h*.63+n*h*1.26/3;k.rod(dash,face(cx-w*.86,t,.009),face(cx+w*.86,t,.009),.002,m.darkMetal);}const knob=face(cx,cy,-.004);k.box(dash,.014,.009,.009,m.chrome,...knob,.002);
 });
 for(const t of [.08,.9])k.pipe(dash,Array.from({length:26},(_,i)=>{const a=top((-1+i/12.5)*baseW*.93,t);a[1]+=.002;return a;}),.0015,m.stitch,low?24:48);
 const screenPos=face(.25,.8,-.004);k.box(dash,.205,.075,.018,m.darkMetal,...screenPos,.01);k.box(dash,.181,.052,.002,m.display,screenPos[0],screenPos[1],screenPos[2]-.011,.006);
 for(let i=0;i<4;i++)k.rod(dash,[screenPos[0]-.07,screenPos[1]+.013-i*.009,screenPos[2]-.013],[screenPos[0]+.035+(i%2)*.025,screenPos[1]+.013-i*.009,screenPos[2]-.013],.0009,m.lamp);
 const instruments=p.assembly(g,'instruments','작동 계기 · 베젤 · 눈금 · 차광 후드');
 for(let i=0;i<2;i++){
  const x=sx+(i===0?-.067:.067),dial=new THREE.Group();dial.position.set(x,belt+.024,dashZ-.162);dial.rotation.y=Math.PI;instruments.add(dial);
  p.lathe(dial,[[.048,-.012],[.059,-.012],[.061,.005],[.056,.015],[.049,.015],[.048,-.012]],m.darkMetal,[0,0,0],'z');k.cyl(dial,.049,.004,m.dark,0,0,0,'z',low?32:64);p.annulus(dial,.056,.052,.003,m.chrome,[0,0,.016]);
  for(let n=0;n<31;n++){const a=-2.3+n*4.6/30,inner=n%3===0?.035:.04;k.rod(dial,[Math.sin(a)*inner,Math.cos(a)*inner,.006],[Math.sin(a)*.045,Math.cos(a)*.045,.006],n%3===0?.0011:.0006,m.lamp);}
  if(!low)for(let n=0;n<6;n++){const a=-2.15+n*.86;p.stamp(dial,String(i===0?n*2:n*60),[Math.sin(a)*.029,Math.cos(a)*.029,.007],i===0?.008:.014,m.chrome,'z');}
  const needle=new THREE.Group();dial.add(needle);k.rod(needle,[0,-.008,.01],[0,.038,.01],.0018,m.caliper);k.cyl(needle,.005,.004,m.chrome,0,0,.012,'z',12);rig.needles.push(needle);
 }
 k.grid(instruments,low?18:32,4,(u,v)=>{const a=u*Math.PI,x=sx+Math.cos(a)*.152,y=belt+.025+Math.sin(a)*.081;return[x,y,dashZ-.105-v*.105];},m.leather);
 const steering=p.assembly(g,'steering-controls','스티어링 휠 · 패들 · 다기능 스위치');steering.position.set(sx,sy,sz);rig.steering=steering;
 k.rod(g,[sx,belt-.08,dashZ],[sx,sy,sz],.024,m.darkMetal);
 const rim=Array.from({length:65},(_,i)=>{const a=i/64*Math.PI*2;return[Math.sin(a)*.131,Math.max(-.099,Math.cos(a)*.131),-.008];});k.pipe(steering,rim,.015,m.leather,low?72:128);
 for(const side of [-1,1]){
  p.extrusion(steering,[[side*.022,.015],[side*.116,.026],[side*.114,-.005],[side*.031,-.025]],.017,m.darkMetal,[0,0,-.004],.004);
  k.box(steering,.038,.035,.012,m.dark,side*.081,.01,-.018,.009);
  for(let n=0;n<3;n++)k.cyl(steering,.0045,.003,n===0?m.chrome:m.darkMetal,side*.081,-.001+n*.011,-.026,'z',10);
  p.extrusion(steering,[[side*.096,-.065],[side*.112,-.048],[side*.11,.062],[side*.094,.07]],.008,m.chrome,[0,0,.035],.004);
  const points=Array.from({length:14},(_,i)=>{const a=side*(.85+i*.06);return[Math.sin(a)*.132,Math.cos(a)*.132,-.023];});k.pipe(steering,points,.0015,m.stitch,20);
 }
 p.extrusion(steering,[[-.05,.026],[-.033,.048],[.033,.048],[.05,.026],[.04,-.029],[0,-.044],[-.04,-.029]],.035,m.leather,[0,0,-.011],.009);
 const crest=new THREE.Group();crest.position.set(0,.008,-.043);crest.rotation.y=Math.PI;steering.add(crest);p.stamp(crest,'APEX',[0,0,0],.047,m.chrome,'z');
 p.extrusion(steering,[[-.024,-.033],[.024,-.033],[.019,-.094],[-.019,-.094]],.012,m.darkMetal,[0,0,0],.003);
 for(const side of [-1,1]){k.rod(g,[sx+side*.03,sy-.027,sz+.04],[sx+side*.16,sy-.027,sz+.052],.005,m.darkMetal);k.box(g,.03,.018,.027,m.dark,sx+side*.15,sy-.027,sz+.052,.005);}
 rig.eye=[sx,Math.min(roof-.11,belt+.33),seatZ+.04];
 const console=p.assembly(g,'console','센터 콘솔 · 변속기 · 공조 · 컵홀더');
 k.grid(console,low?14:24,12,(u,v)=>{const z=seatZ-.18+u*.69,x=(v*2-1)*.088,y=floorY+.12+.085*Math.max(0,(u-.72)/.28)+.012*Math.cos(v*Math.PI*2);return[x,y,z];},m.leather);
 for(const side of [-1,1])k.pipe(console,[[side*.079,floorY+.126,seatZ-.17],[side*.079,floorY+.13,seatZ+.26],[side*.079,floorY+.2,seatZ+.5]],.0016,m.stitch,24);
 for(let n=0;n<3;n++){const x=(n-1)*.043,y=belt-.07,z=dashZ-.175;p.annulus(console,.015,.008,.009,m.chrome,[x,y,z]);k.cyl(console,.01,.012,m.dark,x,y,z-.003,'z',16);k.box(console,.0018,.006,.002,m.lamp,x,y+.006,z-.011,.001);}
 p.lathe(console,[[.04,0],[.033,.015],[.026,.03],[.019,.05],[.012,.065]],m.leather,[0,floorY+.13,seatZ+.26]);
 for(let n=0;n<4;n++)k.ring(console,.034-n*.006,.002,m.dark,0,floorY+.14+n*.014,seatZ+.26,'y');k.rod(console,[0,floorY+.18,seatZ+.26],[0,floorY+.235,seatZ+.26],.009,m.chrome);const knob=k.sphere(console,.026,m.leather,0,floorY+.24,seatZ+.26);knob.scale.y=.85;p.stamp(console,c.gearbox==='manual'?'135':'PRND',[0,floorY+.263,seatZ+.26],.03,m.chrome,'y');
 for(const side of [-1,1])p.annulus(console,.031,.026,.018,m.darkMetal,[side*.04,floorY+.136,seatZ-.03],'y');
 k.rod(console,[.095,floorY+.08,seatZ],[.095,floorY+.17,seatZ+.15],.009,m.chrome);k.rod(console,[.095,floorY+.17,seatZ+.15],[.095,floorY+.185,seatZ+.23],.014,m.leather);
 for(const [i,x]of [sx-.06,sx+.045].entries()){
  const pedal=p.assembly(g,'pedal-'+i,i===0?'브레이크 페달 · 링크':'가속 페달 · 힌지');pedal.position.set(x,floorY+.14,frontBase-.015);pedal.rotation.x=-.3;rig.pedals.push(pedal);k.rod(pedal,[0,.06,.016],[0,-.025,0],.008,m.darkMetal);k.box(pedal,.052,.075,.012,m.chrome,0,-.023,-.005,.009);for(let row=0;row<4;row++)for(const col of [-1,0,1])k.cyl(pedal,.003,.002,m.rubber,col*.013,-.048+row*.016,-.012,'z',6);
 }
 const belts=p.assembly(g,'restraints','안전벨트 · 버클 · 상부 고정부');
 for(const side of [-1,1]){
  const x=side*seatX,buckle=[x-side*.18,floorY+.16,seatZ+.08];k.box(belts,.029,.043,.025,m.dark,...buckle,.006);k.box(belts,.023,.006,.021,m.caliper,buckle[0],buckle[1]+.024,buckle[2],.003);
  if(c.seat!=='bucket'){
   const route=[[x+side*.17,floorY+.54,seatZ-.21],[x+side*.14,floorY+.48,seatZ-.14],[x-side*.07,floorY+.24,seatZ+.04],buckle];
   const curve=new THREE.CatmullRomCurve3(route.map(a=>new THREE.Vector3(...a)));k.grid(belts,low?16:28,1,(u,v)=>{const a=curve.getPoint(u);a.x+=(v-.5)*.03;return a.toArray();},m.seal);
   p.fastener(belts,route[0],'z',.007);
  }
 }
 if(shape.fourDoor){k.box(g,baseW*1.58,.11,.34,m.leather,0,floorY+.115,rearBase+.2,.05);k.box(g,baseW*1.58,.34,.10,m.leather,0,floorY+.3,rearBase+.045,.04);for(const side of [-1,1])k.box(g,.19,.10,.07,m.leather,side*seatX,floorY+.52,rearBase+.02,.025);}
 if(!shape.open){
  const overhead=p.assembly(g,'overhead-trim','헤드라이너 · 선바이저 · 룸미러');
  if(!shape.targa)k.grid(overhead,low?12:20,8,(u,v)=>[(v*2-1)*roofW*.94,roof-.024+.036*Math.sin(v*Math.PI),roofRear+(roofFront-roofRear)*u],m.leather,true);
  for(const side of [-1,1])k.box(overhead,.24,.012,.115,m.leather,side*baseW*.48,roof-.042,roofFront-.075,.018);
  const mirrorZ=frontBase+(roofFront-frontBase)*.8;k.rod(overhead,[0,roof-.035,mirrorZ],[0,roof-.11,mirrorZ-.025],.006,m.darkMetal);k.box(overhead,.17,.055,.024,m.dark,0,roof-.119,mirrorZ-.033,.015);k.box(overhead,.15,.039,.003,m.mirror,0,roof-.119,mirrorZ-.047,.01);
 }
}
