import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {formedCover,perimeterGasket,roundedOutline} from './formed-cover.js';

export function buildCamCover(ctx,bank,b,{width,len,count}){
 const {c,k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(bank,'cam-cover-'+b,`뱅크 ${b+1} · 중공 캠 커버`);
 const leaf=(id,label,deferred=false)=>{const item=p.assembly(g,id+'-'+b,label);return deferred?item:low?g:item;};
 const shell=leaf('cam-shell','성형 외피 · 열린 안쪽 · 리턴 립'),gasket=leaf('cam-gasket','둘레 가스켓 · 플러그 웰 씰'),wells=leaf('cam-wells','플러그 웰 · 관통 슬리브'),hardware=leaf('cam-hardware','볼트 보스 · 고무 그로밋 · 체결부'),filler=leaf('oil-filler','오일 주입구 · 캡 · O링'),baffle=leaf('cam-baffle','오일 분리 배플 · 미로 통로',true);
 const style=c.engineCover||'ribbed',material=style==='carbon'?m.carbon:style==='pressed'?m.cast:m.camCover,roofWidth=Math.max(width*.84,width*.48+.042),wellR=Math.min(.011,width*.095),fillerX=width*.20,fillerZ=len*.30,fillerR=Math.min(.018,width*.10),mouth=-.0065;
 const centers=Array.from({length:count},(_,i)=>-len*.39+(count>1?i/(count-1):.5)*len*.78);
 const sections=style==='pressed'?[[mouth,width+.014,len+.028,.019],[.003,width+.01,len+.022,.024],[.034,width*.99,len+.012,.026],[.047,roofWidth,len-.016,.023]]:[[mouth,width+.014,len+.028,.025],[.004,width+.010,len+.026,.026],[.018,width,len+.020,.027],[.039,Math.max(roofWidth+.003,width*.94),len+.003,.026],[.047,roofWidth,len-.016,.025]];
 formedCover(k,shell,material,sections,{low,thickness:style==='pressed'?.0018:.0025,holes:[...centers.map(z=>[0,z,wellR]),[fillerX,fillerZ,fillerR]]});
 perimeterGasket(k,gasket,m.seal,width+.014,len+.028,.025,-.0085,.006,.004,low);
 for(const z of centers){
  p.sleeve(wells,[0,mouth,z],[0,.047,z],wellR+.0015,material,wellR);
  p.annulus(gasket,wellR+.002,wellR,.002,m.seal,[0,mouth-.001,z],'y');
  for(const side of [-1,1]){
   const x=side*(width*.5-.017),r=Math.min(.008,width*.075);
   p.sleeve(hardware,[x,mouth,z],[x,.027,z],r,material,r*.48);
   p.annulus(hardware,r*1.08,r*.5,.003,m.seal,[x,.029,z],'y');p.fastener(hardware,[x,.031,z],'y',Math.min(.0055,width*.052));
  }
 }
 // Ribs and embossing sit on the roof, stopping before the filler neck.
 if(style==='ribbed')for(const side of [-1,1])for(const dx of [.22,.32]){
  const x=side*width*dx,end=side>0?len*.17:len*.40;k.pipe(shell,[[x,.047,-len*.40],[x,.050,-len*.34],[x,.050,end-.015],[x,.047,end]],.0018,material,low?8:18);
 }
 if(style==='pressed')for(const side of [-1,1])k.pipe(shell,[[side*width*.30,.047,-len*.36],[side*width*.32,.049,-len*.30],[side*width*.32,.049,len*.14],[side*width*.30,.047,len*.18]],.0015,material,16);
 if(style==='carbon')for(const side of [-1,1])for(const z of [-len*.45,len*.45])p.fastener(hardware,[side*width*.26,.047,z],'y',.003);
 p.sleeve(filler,[fillerX,.044,fillerZ],[fillerX,.053,fillerZ],fillerR+.002,material,fillerR);
 p.annulus(filler,fillerR+.0028,fillerR,.002,m.seal,[fillerX,.054,fillerZ],'y');
 p.lathe(filler,[[fillerR*.85,0],[fillerR+ .004,0],[fillerR+.004,.005],[fillerR*.85,.008],[0,.008]],m.dark,[fillerX,.055,fillerZ],'y');
 k.box(filler,fillerR*1.5,.004,.006,m.darkMetal,fillerX,.064,fillerZ,.002);
 p.stamp(shell,style==='carbon'?'CF':'APEX',[-width*.24,.049,-len*.17],width*.25,m.chrome,'y',Math.PI/2);
 if(!low){
  const w=width*.23,z=len*.455;
  p.plate(baffle,roundedOutline(w,.040,.006),[[-w*.30,0,.003],[w*.30,0,.003]],.002,m.cast,[0,.032,z],'y',0);
  for(const side of [-1,1])k.box(baffle,.002,.009,.037,m.cast,side*w*.40,.037,z,.001);
  for(let j=0;j<4;j++)k.box(baffle,w*.65,.007,.002,m.cast,(j%2?1:-1)*w*.1,.038,z-.014+j*.009,.001);
 }
 g.userData.cover={style,mouth,roof:.047,wellR,centers,filler:[fillerX,fillerZ,fillerR]};return g;
}

export function buildOilSystem(ctx,core,{bottom,ez,len,ew,sign}){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(core,'oil-system','윤활 계통 · 오일 팬 · 펌프 · 픽업');
 const pan=p.assembly(g,'oil-pan','중공 오일 팬 · 플랜지 · 드레인');
 const shell=p.assembly(pan,'oil-pan-shell','리브 주조 팬 · 내부 섬프'),gasket=p.assembly(pan,'oil-pan-gasket','오일 팬 가스켓 · 접합 플랜지'),drain=p.assembly(pan,'oil-drain','드레인 플러그 · 크러시 와셔');
 const a=low?pan:shell,b=low?pan:gasket,d=low?pan:drain,shape=new THREE.Group();a.add(shape);shape.position.set(0,bottom-.021,ez);shape.rotation.x=Math.PI;
 formedCover(k,shape,m.darkMetal,[[0,ew*.88,len+.036,.024],[.009,ew*.86,len+.025,.024],[.056,ew*.73,len*.90,.026],[.070,ew*.68,len*.87,.025]],{low,thickness:.003,holes:[[0,0,.005]]});
 const seal=perimeterGasket(k,b,m.seal,ew*.88,len+.036,.024,0,.007,.004,low);seal.position.set(0,bottom-.018,ez);
 const lip=perimeterGasket(k,b,m.chrome,ew*.90,len+.040,.024,0,.010,.004,low);lip.position.set(0,bottom-.021,ez);
 for(let i=0;i<7;i++){const z=ez-len*.4+i*len*.8/6;k.box(a,ew*.65,.006,.010,m.cast,0,bottom-.094,z,.002);for(const side of [-1,1])p.fastener(b,[side*ew*.4,bottom-.022,z],'-y',.0045);}
 p.annulus(d,.009,.0045,.002,m.copper,[0,bottom-.093,ez],'y');p.fastener(d,[0,bottom-.095,ez],'-y',.007);
 const tray=p.assembly(g,'oil-windage','안티 서지 배플 · 슬롯형 윈디지 트레이'),pickup=p.assembly(g,'oil-pickup','오일 픽업 · 스트레이너 · 흡입관'),pump=p.assembly(g,'oil-pump','트로코이드 오일 펌프 · 릴리프 밸브');
 const pumpShell=p.assembly(pump,'oil-pump-housing','펌프 하우징 · 커버 · 씰'),rotors=p.assembly(pump,'oil-pump-rotors','내외측 로터 · 편심 구동부'),relief=p.assembly(pump,'oil-relief','유압 릴리프 · 스프링 · 플런저');
 if(low)return g;
 const slots=Array.from({length:7},(_,i)=>roundedOutline(ew*.31,.009,.003).map(([x,z])=>[x,z-len*.30+i*len*.60/6]));
 p.plate(tray,roundedOutline(ew*.62,len*.73,.018),slots,.002,m.cast,[0,bottom-.071,ez],'y',0);
 for(const z of [-len*.19,len*.19])k.box(tray,ew*.59,.013,.002,m.cast,0,bottom-.079,ez+z,.001);
 const x=ew*.24,y=bottom-.082,z=ez+len*.24;
 p.annulus(pickup,.023,.019,.004,m.cast,[x,y,z],'y');
 for(let i=-4;i<=4;i++){const q=i*.004,span=Math.sqrt(.019**2-q*q);k.rod(pickup,[x-span,y-.001,z+q],[x+span,y-.001,z+q],.0005,m.darkMetal,6);k.rod(pickup,[x+q,y-.001,z-span],[x+q,y-.001,z+span],.0005,m.darkMetal,6);}
 const pumpZ=ez+sign*len*.43;
 p.hose(pickup,[[x,y+.003,z],[x,bottom-.078,z-.035],[x,bottom+.012,pumpZ],[.037,bottom-.027,pumpZ]],.006,m.cast,{clamps:false});
 pump.position.set(0,bottom-.015,pumpZ);p.annulus(pumpShell,.044,.0355,.022,m.cast);p.annulus(pumpShell,.044,.015,.003,m.darkMetal,[0,0,-sign*.013]);
 for(let i=0;i<6;i++){const t=i*Math.PI/3;p.fastener(pumpShell,[Math.cos(t)*.039,Math.sin(t)*.039,sign*.014],sign>0?'z':'-z',.003);}
 const outer=[],inner=[],drive=[];for(let i=0;i<84;i++){const t=i/84*Math.PI*2;outer.push([Math.cos(t)*.035,Math.sin(t)*.035]);const r=.027+.0012*Math.cos(t*7);inner.push([Math.cos(t)*r,Math.sin(t)*r]);const q=.021+.0028*Math.cos(t*6);drive.push([.0014+Math.cos(t)*q,Math.sin(t)*q]);}
 p.plate(rotors,outer,[inner],.016,m.darkMetal,[0,0,0],'z',0);p.plate(rotors,drive,[[0,0,.0145]],.016,m.damper,[0,0,0],'z',0);
 p.sleeve(relief,[.039,-.022,0],[.039,.021,0],.008,m.cast,.0055);k.cyl(relief,.005,.013,m.chrome,.039,-.012,0,'y',12);
 const coil=[];for(let i=0;i<=48;i++){const t=i/48,a=t*Math.PI*10;coil.push([.039+Math.cos(a)*.0035,-.004+t*.018,Math.sin(a)*.0035]);}k.pipe(relief,coil,.0008,m.chrome,48);p.fastener(relief,[.039,.022,0],'y',.006);
 return g;
}
