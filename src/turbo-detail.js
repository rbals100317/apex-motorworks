import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';

// Dimensions retain the charge/exhaust ports used by enginePackaging.
export function buildTurboDetail(ctx,g,index){
 const {k,m,low,c}=ctx,p=precisionKit(k,m,low),groups={};
 const leaf=(key,label,offset=null,internal=false,parent=g)=>{const a=p.assembly(parent,`turbo-${key}-${index}`,label);if(offset)a.userData.explodeOffset=offset;if(internal)a.userData.inspectOnly=true;groups[key]=a;return a;};
 const compressor=leaf('compressor','컴프레서 스크롤 · 벨마우스',[0,0,.13]),turbine=leaf('turbine','터빈 스크롤 · 배기 출구',[0,0,-.15]);
 const center=leaf('center','중앙 베어링 하우징 · 오일 포트',[0,.09,0]),rotor=leaf('rotor','공통 축 · 컴프레서 휠 · 터빈 휠');
 const shaft=leaf('shaft','회전축 · 저널 · 축 너트',null,false,rotor),cold=leaf('compressor-wheel','주날개 · 스플리터 블레이드',null,false,rotor),hot=leaf('turbine-wheel','곡면 터빈 블레이드',null,false,rotor);
 const bearings=leaf('bearings',c.turboBearing==='ball'?'듀얼 볼 베어링 · 레이스 · 케이지':'저널 부싱 · 오일 홈 · 스러스트 와셔',[0,-.065,0],true),seals=leaf('seals','축 씰 링 · 오일 디플렉터',[0,-.115,0],true),shield=leaf('heatshield','터빈 차열판 · 중앙 통과 구멍',[0,0,-.07]);
 const actuator=leaf('wastegate','웨이스트게이트 액추에이터 · 링크',[.09,.045,0]),diaphragm=leaf('diaphragm','다이어프램 · 복귀 스프링',[0,.045,0],true,actuator),hardware=leaf('hardware','V 밴드 · 하우징 체결부',[0,.14,0]);
 g.userData.ports={compressorIn:[0,0,.072],chargeOut:[.091,.018,0],turbineIn:[.091,.018,-.092],exhaustOut:[0,0,-.145]};
 if(low){coarseTurbo(g,k,p,m,low);return;}
 for(const [target,z,scale,mat]of [[compressor,0,1,m.cast],[turbine,-.092,.87,m.exhaust]]){
  const point=(u,v,inner=false)=>{const a=.25+u*Math.PI*1.88,r=.045+u*.007,t=.013+u*.016-(inner?.003:0),b=v*Math.PI*2;return[Math.cos(a)*(r+Math.cos(b)*t),Math.sin(a)*(r+Math.cos(b)*t),z+Math.sin(b)*t*scale];};
  k.grid(target,56,12,(u,v)=>point(u,v),mat);k.grid(target,56,12,(u,v)=>point(u,v,true),mat,true);
  for(const u of [0,1])k.grid(target,1,12,(t,v)=>new THREE.Vector3(...point(u,v)).lerp(new THREE.Vector3(...point(u,v,true)),t).toArray(),mat,u===0);
  p.annulus(target,.057,.031,.009,mat,[0,0,z+.025]);p.sleeve(target,[.046,-.025,z],[.091,.018,z],.025,mat,.019);
 }
 p.lathe(compressor,[[.034,-.012],[.041,.018],[.034,.057],[.039,.062],[.039,.072],[.030,.072],[.027,.035],[.025,-.012],[.034,-.012]],m.cast,[0,0,0],'z');
 p.sleeve(turbine,[0,0,-.115],[0,0,-.145],.032,m.exhaust,.026);
 p.lathe(center,[[.024,-.078],[.027,-.071],[.022,-.059],[.022,-.035],[.027,-.021],[.027,-.016],[.014,-.016],[.014,-.078],[.024,-.078]],m.darkMetal,[0,0,0],'z');
 p.sleeve(center,[0,.022,-.045],[0,.039,-.045],.007,m.chrome,.003);p.annulus(center,.010,.003,.003,m.chrome,[0,.039,-.045],'y');
 p.sleeve(center,[0,-.022,-.045],[0,-.043,-.045],.008,m.cast,.004);p.flange(center,[0,-.040,-.045],[0,-1,0],.012);
 p.lathe(shaft,[[0,-.112],[.006,-.112],[.006,-.085],[.0045,-.078],[.0045,.025],[.003,.037],[0,.037]],m.chrome,[0,0,0],'z');
 k.cyl(shaft,.006,.006,m.chrome,0,0,.039,'z',6);
 const wheel=(target,z,reverse,count,splitter=false)=>{
  const profile=[[.004,z-.005],[.029,z-.005],[.0305,z],[.022,z+.006],[.009,z+.023],[.004,z+.026],[.004,z-.005]];
  p.lathe(target,profile.map(([r,a])=>[r,reverse?2*z-a:a]),reverse?m.exhaust:m.chrome,[0,0,0],'z');
  const blade=(angle,short)=>{const surface=(u,v,side)=>{u=short?.46+u*.54:u;const r=.008+u*.0225,a=angle+u*(reverse?-.65:.65)+side*.00055/r,zz=z+(1-u)*.024+v*(.006+.008*u);return[Math.cos(a)*r,Math.sin(a)*r,reverse?2*z-zz:zz];};
   for(const side of [-1,1])k.grid(target,8,3,(u,v)=>surface(u,v,side),m.chrome,side<0);
   for(const v of [0,1])k.grid(target,8,1,(u,t)=>new THREE.Vector3(...surface(u,v,-1)).lerp(new THREE.Vector3(...surface(u,v,1)),t).toArray(),m.chrome,v===0);
   for(const u of [0,1])k.grid(target,1,3,(t,v)=>new THREE.Vector3(...surface(u,v,-1)).lerp(new THREE.Vector3(...surface(u,v,1)),t).toArray(),m.chrome,u===1);
  };
  for(let i=0;i<count;i++){blade(i*Math.PI*2/count,false);if(splitter)blade((i+.5)*Math.PI*2/count,true);}
  target.userData.bladeCount=count*(splitter?2:1);
 };
 wheel(cold,.014,false,6,true);wheel(hot,-.086,true,10);
 for(const z of [-.065,-.03]){
  if(c.turboBearing==='ball'){
   p.annulus(bearings,.0065,.005,.008,m.chrome,[0,0,z]);p.annulus(bearings,.0128,.010,.008,m.chrome,[0,0,z]);
   for(let i=0;i<8;i++){const a=i*Math.PI/4;k.sphere(bearings,.0019,m.chrome,Math.cos(a)*.0083,Math.sin(a)*.0083,z);}
   p.annulus(bearings,.010,.0068,.001,m.copper,[0,0,z+.0033]);
  }else{p.lathe(bearings,[[.011,-.007],[.011,-.002],[.0095,-.002],[.0095,.002],[.011,.002],[.011,.007],[.0051,.007],[.0051,-.007],[.011,-.007]],m.copper,[0,0,z],'z');}
 }
 p.annulus(bearings,.017,.0052,.003,m.copper,[0,0,-.017], 'z',Array.from({length:4},(_,i)=>{const a=i*Math.PI/2;return[Math.cos(a)*.012,Math.sin(a)*.012,.0015];}));
 for(const z of [-.080,-.010]){p.annulus(seals,.007,.0046,.0015,m.darkMetal,[0,0,z]);p.annulus(seals,.014,.007,.001,m.chrome,[0,0,z+.002]);}
 p.lathe(shield,[[.007,-.080],[.024,-.080],[.036,-.074],[.038,-.074],[.038,-.076],[.024,-.082],[.007,-.082],[.007,-.080]],m.exhaust,[0,0,0],'z');
 p.lathe(actuator,[[.018,-.052],[.023,-.045],[.023,-.027],[.019,-.020],[.005,-.020],[.005,-.022],[.017,-.022],[.020,-.029],[.020,-.043],[.017,-.049],[.018,-.052]],m.damper,[.065,.064,0],'z');
 k.rod(actuator,[.065,.064,-.050],[.074,.017,-.09],.003,m.chrome);p.annulus(actuator,.007,.003,.003,m.chrome,[.074,.017,-.09]);
 p.plate(actuator,[[.047,.057],[.075,.057],[.074,.018],[.066,.015]],[[.070,.020,.0028]],.002,m.cast,[0,0,-.053],'z',0);
 k.cyl(diaphragm,.019,.002,m.rubber,.065,.064,-.037,'z',24);
 const coil=[];for(let j=0;j<=64;j++){const t=j/64,a=t*Math.PI*10;coil.push([.065+Math.cos(a)*.009,.064+Math.sin(a)*.009,-.047+t*.016]);}k.pipe(diaphragm,coil,.001,m.chrome,64);
 p.hose(actuator,[[0,.027,-.045],[.02,.045,-.045],[.059,.064,-.02]],.004,m.hose,{clamps:false});
 for(const z of [-.076,-.014]){p.collar(hardware,[0,0,z],[0,0,1],.030,.005,m.chrome);p.fastener(hardware,[.028,.015,z],'y',.003);}
 for(let i=0;i<6;i++){const a=i*Math.PI/3;p.fastener(hardware,[Math.cos(a)*.047,Math.sin(a)*.047,.033],'z',.0045);}
}

function coarseTurbo(g,k,p,m,low){
 // Variable-section snail casting: the scroll grows into its tangential outlet.
 for(const [z,scale,mat]of [[0,1,m.cast],[-.092,.87,m.exhaust]]){
  k.grid(g,low?32:64,low?8:14,(u,v)=>{const a=.25+u*Math.PI*1.88,r=.045+u*.007,t=.013+u*.016,b=v*Math.PI*2;return[Math.cos(a)*(r+Math.cos(b)*t),Math.sin(a)*(r+Math.cos(b)*t),z+Math.sin(b)*t*scale];},mat);
  p.annulus(g,.057,.031,.009,mat,[0,0,z+.025]);
  p.sleeve(g,[.046,-.025,z],[.091,.018,z],.025,mat,.019);
 }
 p.lathe(g,[[.034,-.012],[.041,.018],[.034,.057],[.039,.062],[.039,.072],[.03,.072],[.027,.035],[.025,-.012]],m.chrome,[0,0,0],'z');
 k.cyl(g,.027,.061,m.darkMetal,0,0,-.047,'z');p.sleeve(g,[0,0,-.115],[0,0,-.145],.032,m.exhaust,.026);p.sleeve(g,[0,-.024,-.045],[0,-.043,-.045],.006,m.chrome,.003);
 p.annulus(g,.026,.008,.004,m.dark,[0,0,.016]);
 for(let i=0;i<11;i++){const a=i*Math.PI*2/11;k.grid(g,4,2,(u,v)=>{const r=.007+u*.022,theta=a+u*.6+v*.08;return[Math.cos(theta)*r,Math.sin(theta)*r,.042-u*.017+v*.01];},m.chrome);}
 p.lathe(g,[[0,0],[.008,.005],[.005,.025],[0,.033]],m.chrome,[0,0,.023],'z');
 for(let i=0;i<6;i++){const a=i*Math.PI/3;p.fastener(g,[Math.cos(a)*.047,Math.sin(a)*.047,.033],'z',.0045);}
 k.cyl(g,.021,.033,m.damper,.065,.064,-.035,'z');k.rod(g,[.065,.064,-.05],[.074,.017,-.09],.004,m.chrome);
 p.hose(g,[[0,.027,-.045],[.02,.045,-.045],[.059,.064,-.02]],.004,m.hose,{clamps:false});
}
