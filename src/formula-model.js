import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';
import {castHousing,louverBlade} from './manufactured-forms.js';

// A shared packaging envelope keeps the survival cell, cooling ducts and skins
// on the same hard points. Wheels remain outside the sidepods and floor.
export function formulaEnvelope(l){return{cockpitFront:.38,cockpitRear:-.46,podFront:Math.min(.48,l.wb/2-l.arch-.13),podRear:-l.wb*.43,podX:l.W*.48,deck:l.floor+.55};}
function loft(k,s,g,sections,mat,low,{openFront=false}={}){
 const sample=(u)=>{const t=u*(sections.length-1),i=Math.min(sections.length-2,Math.floor(t)),f=t-i;return sections[i].map((b,j)=>{const a=sections[Math.max(0,i-1)][j],c=sections[i+1][j],d=sections[Math.min(sections.length-1,i+2)][j],v=(c-a)*.5,w=(d-b)*.5;return(2*f**3-3*f*f+1)*b+(f**3-2*f*f+f)*v+(-2*f**3+3*f*f)*c+(f**3-f*f)*w;});};
 const nu=low?32:64,nv=low?24:48,mesh=k.grid(g,nu,nv,(u,v)=>{const[z,x,y,rx,ry]=sample(u),a=v*Math.PI*2;return[x+Math.cos(a)*Math.max(.005,rx),y+Math.sin(a)*Math.max(.005,ry),z];},mat);
 const normals=mesh.geometry.attributes.normal,n=new THREE.Vector3(),b=new THREE.Vector3();for(let i=0;i<=nu;i++){const first=i*(nv+1),last=first+nv;n.fromBufferAttribute(normals,first).add(b.fromBufferAttribute(normals,last)).normalize();normals.setXYZ(first,n.x,n.y,n.z);normals.setXYZ(last,n.x,n.y,n.z);}
 for(const index of openFront?[sections.length-1]:[0,sections.length-1]){const[z,x,y,rx,ry]=sections[index];s.skin(g,s.oval(0,0,1,1),[],(u,v)=>[x+u*rx,y+v*ry,z],mat,0);}
 return mesh;
}

export function buildFormulaFrame(ctx){
 const{l,k,m,low,part}=ctx,p=precisionKit(k,m,low),root=part('chassis','Formula survival cell and subframes'),f=formulaEnvelope(l),cell=p.assembly(root,'formula-cell','포뮬러 생존 셀 · 벌크헤드 · 서스펜션 픽업');
 p.panel(cell,.58,.012,1.35,m.carbon,[0,l.floor+.014,.1],.13);
 for(const side of [-1,1]){
  k.pipe(cell,[[side*.25,l.floor+.11,-.53],[side*.29,l.floor+.4,-.4],[side*.28,l.floor+.43,.43],[side*.18,l.floor+.2,.8]],.028,m.carbon,32);
  for(const wz of [-l.wb/2,l.wb/2]){
   const x=side*l.W*.43,y=l.floor+.16;
   k.rod(cell,[side*.24,y,wz*.45],[x,y,wz],.022,m.frame);
   for(const dz of [-.18,.18]){p.joint(cell,[x,y,wz+dz],.022,'z');k.rod(cell,[side*.23,y+.1,wz*.65],[x,y,wz+dz],.017,m.frame);}
  }
 }
 for(const z of [-.53,.68])p.plate(cell,[[-.26,0],[-.26,.3],[-.17,.39],[.17,.39],[.26,.3],[.26,0]],[[0,.15,.06]],.025,m.carbon,[0,l.floor+.07,z]);
 const rear=p.assembly(root,'formula-cradle','리어 크래들 · 기어박스 지지대 · 크래시 구조');
 for(const side of [-1,1])for(const y of [l.floor+.12,l.floor+.34])k.pipe(rear,[[side*.24,y,-.53],[side*.31,y,-l.wb*.32],[side*.18,y,-l.wb/2],[side*.10,y,-l.L+.24]],.018,m.frame,32);
 for(const z of [-l.wb*.32,-l.wb/2])k.rod(rear,[-.3,l.floor+.14,z],[.3,l.floor+.14,z],.02,m.frame);
 p.panel(rear,.2,.07,.32,m.carbon,[0,l.floor+.18,-l.L+.28],.035);
}

export function buildFormulaCooling(ctx,engine,cooling){
 const{c,l,k,m,low}=ctx,p=precisionKit(k,m,low),f=formulaEnvelope(l);
 for(const side of [-1,1]){
  const g=p.assembly(cooling,'formula-radiator-'+side,`${side<0?'좌':'우'} 사이드포드 라디에이터 · 덕트 · 냉각 회로`),x=side*f.podX,y=l.floor+.31,z=f.podFront-.16;
  p.panel(g,.29,.048,.29,m.darkMetal,[x,y,z],.025).rotation.x=Math.PI/2;
  // Thin fin rows stay behind the open mouth; inlet/outlet hoses meet end tanks.
  for(let i=0;i<16;i++)k.rod(g,[x-.13,y-.12+i*.016,z+.027],[x+.13,y-.12+i*.016,z+.027],.0016,m.chrome);
  for(const s of [-1,1]){castHousing(k,g,m.cast,[[-.13,.035,.058,.012],[.12,.035,.058,.012],[.14,.027,.046,.011]],[x+s*.143,y,z],low);p.fastener(g,[x+s*.143,y+.11,z+.03],'z',.005);}
  if(c.fan){p.annulus(g,.109,.087,.018,m.darkMetal,[x,y,z-.041]);k.cyl(g,.025,.024,m.darkMetal,x,y,z-.04,'z',low?12:24);for(let i=0;i<7;i++){const a=i*Math.PI*2/7;k.grid(g,4,2,(u,v)=>{const r=.023+u*.06,t=a+u*.3+v*.38;return[x+Math.cos(t)*r,y+Math.sin(t)*r,z-.048+v*.01];},m.darkMetal);}}
  const target=engine.top?[side*.26,engine.bottom+.14,l.engineZ]:[side*.26,l.floor+.22,-l.wb*.3];
  p.hose(g,[[x+side*.143,y+.1,z],[x+side*.14,y+.09,z-.13],[side*.4,l.floor+.2,l.engineZ+.14],target],.014,m.hose);
 }
}

export function buildFormulaBody(ctx){
 const{c,l,k,m,low,part,rig}=ctx,p=precisionKit(k,m,low),s=surfaceKit(k,low),f=formulaEnvelope(l),body=part('body','Formula sculpted body'),top=f.deck;
 const tub=p.assembly(body,'formula-monocoque','포뮬러 모노코크 · 열린 콕핏 · 패딩'),outer=s.rounded([[-.27,-.55],[.27,-.55],[.33,-.12],[.31,.44],[.19,.88],[-.19,.88],[-.31,.44],[-.33,-.12]],.18),opening=s.oval(0,-.035,.215,.385),map=(x,z,d=0)=>[x,top+.027*(z+.1)-.02*(x/.35)**2-d,z];
 s.skin(tub,outer,[opening],map,m.paint,low?1:3);s.wall(tub,outer,map,.52,m.paint,.86);s.skin(tub,outer,[],(x,z)=>map(x,z,.52),m.carbon,1);
 s.wall(tub,opening,map,.365,m.carbon,.85);s.loop(tub,opening,(x,z)=>map(x,z,-.003),.012,m.leather);
 const nose=p.assembly(body,'formula-nose','성형 노즈 · 분리선 · 프런트 윙 파일런');
 loft(k,s,nose,[[l.L-.13,0,l.floor+.27,.055,.055],[l.L-.37,0,l.floor+.33,.10,.085],[l.wb/2,0,l.floor+.37,.14,.11],[.78,0,l.floor+.40,.205,.17]],m.paint,low);
 for(const side of [-1,1]){const x=side*.075;k.pipe(nose,[[x,l.floor+.25,l.L-.3],[x,l.floor+.17,l.L-.36],[x,l.floor+.084,l.L-.04]],.011,m.carbon,18);p.fastener(nose,[side*.065,l.floor+.33+.085*Math.sqrt(1-.65**2),l.L-.37],'y',.004);}
 const seam=Array.from({length:33},(_,i)=>{const a=i/32*Math.PI*2;return[Math.cos(a)*.205,l.floor+.40+Math.sin(a)*.17,.78];});k.pipe(nose,seam,.0015,m.seal,40);
 for(const side of [-1,1]){
  const pod=p.assembly(body,'formula-sidepod-'+side,`${side<0?'좌':'우'} 사이드포드 · 관통 흡기구 · 언더컷`),x=side*f.podX,y=l.floor+.32;
  loft(k,s,pod,[[f.podFront,x,y,.19,.17],[f.podFront-.2,side*l.W*.49,y+.005,.225,.18],[-.45,side*l.W*.46,y-.015,.22,.17],[f.podRear,side*l.W*.31,l.floor+.22,.12,.095]],m.paint,low,{openFront:true});
  const mouth=s.oval(0,0,1,1),hole=s.oval(0,0,.76,.69),mouthMap=(u,v,d=0)=>[x+u*.19,y+v*.17,f.podFront-d];
  s.skin(pod,mouth,[hole],mouthMap,m.paint,0);s.wall(pod,hole,mouthMap,.13,m.carbon,.95);s.loop(pod,hole,mouthMap,.003,m.seal);
  // Folded upper gills follow the shrinking shoulder, leaving the wheel free.
  for(let i=0;i<5;i++){const z=-.19-i*.09,x=side*(l.W*.46+.08),y=l.floor+.475-i*.006;k.pipe(pod,[[x-side*.055,y,z],[x,y+.009,z-.006],[x+side*.05,y-.008,z-.015]],.004,m.darkMetal,12);}
 }
 const cover=p.assembly(body,'formula-engine-cover','엔진 커버 · 코크보틀 테일 · 배출부'),roof=Math.max(top+.11,(ctx.engine?.top||top)+.075);
 loft(k,s,cover,[[-.48,0,top-.02,.26,.13],[-.73,0,(roof+l.floor+.13)/2,.43,(roof-l.floor-.13)/2],[-l.wb*.45,0,l.floor+.36,.25,.20],[-l.L+.18,0,l.floor+.27,.09,.09]],m.paint,low);
 const airbox=p.assembly(body,'formula-airbox','롤오버 흡기구 · 리턴 립 · 흡기 덕트'),ax=0,ay=top+.27,az=-.48;
 loft(k,s,airbox,[[az,ax,ay,.103,.13],[az-.17,0,ay-.015,.10,.12],[az-.48,0,roof-.03,.066,.075]],m.paint,low,{openFront:true});
 const mouth=s.oval(0,0,1,1),aperture=s.oval(0,0,.75,.76),airMap=(u,v,d=0)=>[u*.103,ay+v*.13,az-d];s.skin(airbox,mouth,[aperture],airMap,m.paint,0);s.wall(airbox,aperture,airMap,.16,m.carbon,.86);s.loop(airbox,aperture,airMap,.003,m.seal);
 const rearMount=map(.27,-.37)[1],halo=p.assembly(body,'formula-halo','헤일로 · 3점 마운트 · 접합 플랜지'),hy=top+.30;
 k.pipe(halo,[[-.27,rearMount+.004,-.37],[-.285,hy-.04,-.32],[-.25,hy,.12],[0,hy-.025,.48],[.25,hy,.12],[.285,hy-.04,-.32],[.27,rearMount+.004,-.37]],.023,m.carbon,60);
 k.pipe(halo,[[0,hy-.025,.48],[0,top+.15,.48],[0,top+.018,.44]],.018,m.carbon,20);
 for(const a of [[-.27,rearMount+.004,-.37],[.27,rearMount+.004,-.37],[0,top+.014,.44]]){p.panel(halo,.069,.011,.073,m.carbon,a,.018);for(const dx of [-.021,.021])p.fastener(halo,[a[0]+dx,a[1]+.008,a[2]],'y',.0045);}
 for(const side of [-1,1]){const mirror=p.assembly(body,'formula-mirror-'+side,`${side<0?'좌':'우'} 포뮬러 미러 · 지지 브래킷`);k.pipe(mirror,[[side*.30,top-.01,.26],[side*.42,top+.03,.26],[side*.46,top+.08,.20]],.008,m.carbon,16);castHousing(k,mirror,m.paint,[[-.027,.14,.06,.022],[.021,.14,.06,.022],[.027,.12,.05,.02]],[side*.47,top+.10,.19],low);p.panel(mirror,.12,.002,.038,m.mirror,[side*.47,top+.1,.157],.014).rotation.x=Math.PI/2;}
 const cockpit=part('interior','Formula cockpit'),seat=p.assembly(cockpit,'formula-seat','포뮬러 버킷 · 헤드레스트 · 6점 벨트');
 castHousing(k,seat,m.leather,[[-.01,.32,.5,.1],[.045,.31,.49,.1],[.065,.26,.45,.09]],[0,l.floor+.15,-.02],low);
 const back=castHousing(k,seat,m.leather,[[0,.33,.05,.018],[.34,.30,.07,.025],[.43,.24,.09,.035]],[0,l.floor+.17,-.32],low);back.rotation.x=-.15;
 p.panel(seat,.33,.055,.13,m.leather,[0,top-.015,-.405],.045);
 for(const side of [-1,1]){k.pipe(seat,[[side*.11,top-.04,-.39],[side*.10,l.floor+.37,-.24],[side*.07,l.floor+.22,.03]],.013,m.belt,24);k.rod(seat,[side*.14,l.floor+.22,-.04],[side*.025,l.floor+.22,.04],.012,m.belt);}
 k.cyl(seat,.023,.008,m.chrome,0,l.floor+.235,.04,'y',8);
 const controls=p.assembly(cockpit,'formula-controls','포뮬러 스티어링 · 디스플레이 · 패들'),steering=new THREE.Group();controls.add(steering);steering.position.set(0,top-.12,.27);rig.steering=steering;rig.eye=[0,top+.23,-.10];
 p.extrusion(steering,[[-.14,-.055],[-.16,.02],[-.13,.07],[.13,.07],[.16,.02],[.14,-.055],[.07,-.065],[-.07,-.065]],.025,m.carbon,[0,0,0],.007);
 for(const side of [-1,1]){k.pipe(steering,[[side*.12,-.055,-.003],[side*.145,-.025,-.006],[side*.146,.035,-.003],[side*.12,.06,0]],.016,m.leather,20);k.box(steering,.026,.095,.008,m.chrome,side*.105,0,.024,.009);for(let i=0;i<3;i++)k.cyl(steering,.005,.004,i===0?m.caliper:m.lamp,side*.077,.023-i*.019,-.016,'z',low?8:16);}
 k.box(steering,.09,.04,.004,m.display,0,.013,-.016,.006);for(let i=0;i<7;i++)k.sphere(steering,.0027,i>4?m.caliper:m.lamp,-.033+i*.011,.045,-.017);
 const tail=p.assembly(body,'formula-tail-hardware','테일 레인 라이트 · 견인 고리 · 장착부');p.panel(tail,.095,.024,.105,m.carbon,[0,l.floor+.24,-l.L+.13],.018).rotation.x=Math.PI/2;
 for(let row=0;row<3;row++)for(let col=0;col<3;col++)k.cyl(tail,.006,.003,m.rearLamp,(col-1)*.022,l.floor+.24+(row-1)*.025,-l.L+.113,'z',low?8:16);
 p.annulus(tail,.028,.017,.008,m.caliper,[0,l.floor+.31,-l.L+.14]);
}

export function buildFormulaAero(ctx,g){
 const{c,l,k,m,low}=ctx,p=precisionKit(k,m,low),f=formulaEnvelope(l),wing=p.assembly(g,'formula-front-wing','3단 프런트 윙 · 둥근 끝단 · 장착 스트럿');
 for(let i=0;i<3;i++)louverBlade(k,wing,i===0?m.paint:m.carbon,(x,z,d)=>[x,l.floor+.055+i*.047+.025*(Math.abs(x)/l.W)**2-d,z-.055*(Math.abs(x)/l.W)**2],{q0:-l.W*.94,q1:l.W*.94,t:l.L-.04-i*.08,chord:i===0?.21:.12,rise:.025,camber:.012,thickness:.006},low);
 for(const side of [-1,1]){const plate=p.extrusion(wing,[[-.27,0],[-.29,.10],[-.19,.21],[.14,.18],[.18,.025],[.08,0]],.012,m.paint,[side*l.W*.955,l.floor+.035,l.L-.15],.012);plate.rotation.y=Math.PI/2;for(const z of [l.L-.27,l.L-.06])p.fastener(wing,[side*l.W*.966,l.floor+.09,z],side>0?'x':'-x',.004);}
 const floor=p.assembly(g,'formula-floor','휠 회피형 플로어 · 벤투리 입구 · 디퓨저');
 const half=z=>{const between=Math.min(1,Math.max(0,(l.wb/2-l.arch-.05-Math.abs(z))/.22));return .22+between*(l.W*.74-.22);},rise=z=>Math.max(0,(-z-l.wb*.36)/Math.max(.2,l.L-l.wb*.36))*(.035+c.diffuser*.024);
 const point=(u,v,d=0)=>{const z=(u-.5)*(l.L*2-.3),x=(v*2-1)*half(z);return[x,l.floor+.014+rise(z)+d,z];};
 for(const y of [-.008,.008])k.grid(floor,low?56:96,low?6:12,(u,v)=>point(u,v,y),m.carbon,y<0);
 for(const side of [0,1])k.grid(floor,low?56:96,1,(u,v)=>point(u,side,(v-.5)*.016),m.carbon,side===0);
 for(const end of [0,1])k.grid(floor,1,12,(u,v)=>point(end,v,(u-.5)*.016),m.carbon,end===0);
 for(const side of [-1,1])for(const dx of [.04,.16]){const x=side*(l.W*.46+dx);k.pipe(floor,[[x,l.floor+.025,f.podFront+.13],[x,l.floor+.08,f.podFront],[x,l.floor+.065,f.podFront-.18]],.008,m.carbon,20);}
 for(let i=-2;i<=2;i++)k.grid(floor,8,1,(u,v)=>{const z=-l.wb*.4-u*(l.L-.16-l.wb*.4);return[i*.075,l.floor+.01+rise(z)+v*.05,z];},m.carbon);
}

export function buildFormulaRearFoils(ctx,wing,width,chord){
 const{k,m,low}=ctx,p=precisionKit(k,m,low);
 louverBlade(k,wing,m.carbon,(x,z,d)=>[x,-d,z],{q0:-width/2,q1:width/2,t:0,chord,rise:0,camber:.015,thickness:.009},low);
 louverBlade(k,wing,m.carbon,(x,z,d)=>[x,.075-d,z],{q0:-width*.49,q1:width*.49,t:-.12,chord:.14,rise:.018,camber:.009,thickness:.005},low);
 for(const side of [-1,1]){const plate=p.extrusion(wing,[[-chord*.56,-.045],[-chord*.58,.11],[-chord*.39,.16],[chord*.49,.13],[chord*.57,-.025],[chord*.35,-.055]],.012,m.paint,[side*width*.505,0,0],.012);plate.rotation.y=Math.PI/2;for(const z of [-.11,.09])p.fastener(wing,[side*(width*.505+.009),.015,z],side>0?'x':'-x',.004);}
}
