import * as THREE from 'three';
import {buildFormulaCooling} from './formula-model.js';
import {precisionKit} from './precision-kit.js';
export function buildAncillaries(ctx,engine){
 const {c,l,k,m,part,low}=ctx,{L,W,wb,R,floor,belt,engineZ:ez}=l,p=precisionKit(k,m,low),bottom=engine.bottom,frameY=floor+.08;
 const cooling=part('cooling','Radiator, fan and coolant circuit');
 if(c.body==='formula')buildFormulaCooling(ctx,engine,cooling);
 else{
 const radZ=L-.23,radW=Math.min(W*1.15,.84),radD={single:.065,dual:.09,triple:.125}[c.radiatorCore];
 const radCeiling=Math.min(...[-.6,-.4,0,.4,.6].flatMap(q=>[-1,1].map(s=>l.deckY(q*radW,radZ+s*(radD*.5+.025)))))-.025;
 const radH=Math.min(.37,.19+c.radiator*.045,Math.max(.12,(radCeiling-floor-.11)/1.12));
 const radY=Math.min(Math.max(floor+.24,belt-.27),radCeiling-radH*.55-.04);
 const radiator=p.assembly(cooling,'radiator','라디에이터 · 팬 슈라우드');
 k.box(radiator,radW,radH,radD,m.darkMetal,0,radY,radZ,.01);
 for(const s of [-1,1]){
  p.extrusion(radiator,[[-.035,-radH*.48],[-.029,-radH*.55],[.027,-radH*.55],[.038,-radH*.4],[.038,radH*.4],[.027,radH*.55],[-.029,radH*.55],[-.035,radH*.48]],radD+.022,m.cast,[s*(radW/2+.018),radY,radZ],.008);
  for(const t of [-1,1]){k.box(radiator,.11,.028,.023,m.cast,s*radW*.54,radY+t*radH*.55,radZ,.004);p.fastener(radiator,[s*radW*.59,radY+t*radH*.55,radZ+.017],'z',.008);}
 }
 const rows=low?22:40;
 for(let i=0;i<rows;i++){const y=radY-radH*.47+i/(rows-1)*radH*.94;k.box(radiator,radW-.02,.0025,radD+.002,m.chrome,0,y,radZ,.001);}
 // Corrugated fins are thin folded sheets, not opaque bars across the core.
 for(let i=0;i<(low?14:28);i++){const x=-radW*.47+i*radW*.94/((low?14:28)-1);k.grid(radiator,2,rows,(u,v)=>[x+u*.012,radY+(v-.5)*radH*.94,radZ+radD*.52+(Math.round(v*rows)%2?-.003:.003)],m.cast);}
 p.lathe(radiator,[[.019,0],[.019,.016],[.03,.019],[.03,.03],[0,.03]],m.chrome,[radW*.4,radY+radH*.53,radZ]);
 if(c.fan)for(const side of [-1,1]){
  const x=side*radW*.25,r=Math.min(.13,radH*.43),z=radZ-radD*.67;
  p.annulus(radiator,r+.018,r,.028,m.dark,[x,radY,z]);
  p.lathe(radiator,[[0,-.022],[.027,-.022],[.033,-.012],[.033,.012],[.027,.017],[0,.017]],m.darkMetal,[x,radY,z],'z');
  for(let i=0;i<7;i++){const a=i*Math.PI*2/7;k.grid(radiator,low?5:9,3,(u,v)=>{const rr=.026+u*(r-.033),angle=a+u*.4+(v-.5)*(.18+u*.3);return[x+Math.cos(angle)*rr,radY+Math.sin(angle)*rr,z+(v-.5)*.025];},m.dark);}
  for(let i=0;i<3;i++){const a=i*Math.PI*2/3;k.rod(radiator,[x+Math.cos(a)*.031,radY+Math.sin(a)*.031,z-.025],[x+Math.cos(a+.15)*r,radY+Math.sin(a+.15)*r,z-.025],.006,m.dark);}
  p.fastener(radiator,[x,radY,z-.026],'z',.007);
 }
 const plumbing=p.assembly(cooling,'coolant-circuit','냉각 호스 · 보조 탱크');
 if(c.powertrain!=='ev')for(const s of [-1,1]){const x=s*W*.48,points=[[s*.27,bottom+.17,ez],[x,bottom+.13,ez+.13],[x,floor+.15,radZ-.3],[s*(radW/2),radY+s*.075,radZ]];p.hose(plumbing,points,.019,m.hose);p.flange(plumbing,points[0],[s,0,0],.027);}
 k.box(plumbing,.105,.15,.12,m.reservoir,W*.48,radY+.04,radZ-.1,.025);k.box(plumbing,.107,.005,.122,m.chrome,W*.48,radY+.015,radZ-.1,.002);p.lathe(plumbing,[[.022,0],[.03,.008],[.03,.019],[.024,.023],[0,.023]],m.dark,[W*.48,radY+.115,radZ-.1]);
 for(let i=0;i<4;i++)k.box(plumbing,.025,.002,.002,m.darkMetal,W*.48+.055,radY+.01+i*.02,radZ-.08,.001);
 if(c.intercooler&&c.aspiration!=='na'&&c.powertrain!=='ev'){
  const ic=p.assembly(cooling,'intercooler','인터쿨러 · 엔드 탱크'),y=floor+.13;
  k.box(ic,radW*.72,.105,.065,m.darkMetal,0,y,radZ+.02,.01);
  for(let i=0;i<10;i++)k.box(ic,radW*.72,.003,.068,m.chrome,0,y-.047+i*.0105,radZ+.02,.001);
  for(const s of [-1,1]){p.extrusion(ic,[[-.04,-.05],[-.05,-.025],[-.05,.025],[-.035,.05],[.035,.05],[.035,-.05]],.07,m.cast,[s*radW*.42,y,radZ+.02],.007);p.sleeve(ic,[s*radW*.43,y,radZ],[s*radW*.57,y,radZ-.07],.027,m.chrome);p.collar(ic,[s*radW*.55,y,radZ-.06],[s,0,-.4],.029,.04,m.coupler);}
  const charge=p.assembly(cooling,'charge-circuit','과급 배관 · 인터쿨러 연결 · 바이패스 밸브'),inlet=[-radW*.57,y,radZ-.07],outlet=[radW*.57,y,radZ-.07],routeY=floor+.17,manifold=[-W*.48,routeY,ez+.06];
  for(const source of engine.chargeOutlets||[])p.hose(charge,[source,[source[0],routeY+.04,source[2]+.12],manifold],.024,m.chrome);
  if(engine.chargeOutlets?.length){p.hose(charge,[manifold,[-W*.48,routeY,radZ-.25],inlet],.027,m.chrome);p.hose(charge,[outlet,[W*.48,routeY,radZ-.28],[W*.48,routeY,ez+.12],[.14,engine.top+.025,engine.throttle[2]+.025],engine.throttle],.027,m.chrome);
   const valve=[W*.48,routeY+.041,ez+.12];p.lathe(charge,[[.018,0],[.018,.025],[.027,.035],[.027,.047],[0,.047]],m.fuelRail,valve);p.hose(charge,[[valve[0],valve[1]+.048,valve[2]],[.2,engine.top+.045,ez],[0,engine.top+.061,ez]],.003,m.hose,{clamps:false});
  }
 }
 if(c.oilCooler&&c.powertrain!=='ev'){const oil=p.assembly(cooling,'oil-cooler','오일 쿨러 · 피팅');k.box(oil,.25,.14,.06,m.cast,-W*.62,floor+.2,radZ,.012);for(let i=0;i<10;i++)k.box(oil,.23,.003,.01,m.darkMetal,-W*.62,floor+.14+i*.013,radZ+.034,.001);for(const s of [-1,1])p.hose(oil,[[-W*.6+s*.07,floor+.27,radZ],[-W*.58,floor+.1,ez+s*.07],[-.25,bottom+.06,ez+s*.05]],.01,m.hose,{braid:true});}
 }
 const electric=part('electric','Battery modules and drive motors');
 if(c.powertrain!=='ice'){
  const packW=c.body==='formula'?Math.min(W,.42):W,length=Math.min(wb-.65,c.body==='formula'?1.05:1.8),thick=c.body==='formula'?Math.min(.07,.055+c.battery*.00015):.075+c.battery*.0006,by=c.body==='formula'?floor+.035:frameY+.025,pack=p.assembly(electric,'battery','배터리 케이스 · 셀 모듈 · 고전압 버스');
  k.box(pack,packW*1.3,thick,length,m.battery,0,by+thick/2,-.04,.025);k.box(pack,packW*1.32,.008,length+.024,m.seal,0,by+thick,-.04,.008);
  // Individual recessed modules and raised sealing rail make the pack legible.
  for(let i=0;i<6;i++)for(const side of [-1,1]){const x=side*packW*.31,z=-length*.415+i*length*.83/5-.04;k.box(pack,packW*.56,.023,length*.145,m.cast,x,by+thick+.013,z,.009);for(let j=0;j<4;j++)k.box(pack,packW*.49,.003,.003,m.darkMetal,x,by+thick+.026,z+(j-1.5)*length*.024,.001);k.box(pack,.028,.008,.045,m.copper,side*.035,by+thick+.029,z,.003);}
  for(const side of [-1,1]){k.box(pack,.027,.025,length+.012,m.battery,side*packW*.645,by+thick+.007,-.04,.006);for(let i=0;i<9;i++)p.fastener(pack,[side*packW*.645,by+thick+.023,-length*.46+i*length*.92/8-.04],'y',.0055);}
  const disconnect=p.assembly(electric,'hv-disconnect','고전압 커넥터 · 서비스 플러그');k.box(disconnect,.11,.045,.09,m.cable,packW*.45,by+thick+.037,-length*.42,.01);p.stamp(disconnect,'HV',[packW*.45,by+thick+.061,-length*.42],.055,m.dark);k.box(disconnect,.065,.018,.012,m.dark,packW*.45,by+thick+.068,-length*.42,.004);
  for(let i=0;i<c.motorCount;i++){
   const z=c.motorCount===1?(c.drive==='FWD'?wb/2:-wb/2):i<2?wb/2:-wb/2,x=c.motorCount===1?0:(i%2===0?-.31:.31),r=c.motorType==='axial'?.145:.105,len=c.motorType==='axial'?.09:.23,motor=p.assembly(electric,'drive-motor-'+i,`구동 모터 ${i+1} · 인버터`);
   p.lathe(motor,[[0,-len*.54],[r*.75,-len*.54],[r,-len*.4],[r,len*.4],[r*.75,len*.54],[0,len*.54]],m.cast,[x,R+.01,z],'x');
   for(let j=0;j<7;j++)p.annulus(motor,r+.006,r-.004,.004,m.cast,[x-len*.38+j*len*.76/6,R+.01,z],'x');
   p.annulus(motor,r*.78,r*.24,.012,m.darkMetal,[x+len*.55,R+.01,z],'x');
   for(let j=0;j<6;j++){const a=j*Math.PI/3;p.fastener(motor,[x+len*.56,R+.01+Math.cos(a)*r*.78,z+Math.sin(a)*r*.78],'x',.005);}
   k.box(motor,.15,.062,.16,m.battery,x,R+r+.043,z,.018);k.box(motor,.157,.006,.166,m.seal,x,R+r+.075,z,.002);
   for(const s of [-1,1])for(const t of [-1,1])p.fastener(motor,[x+s*.065,R+r+.081,z+t*.069],'y',.005);
   for(const s of [-1,1])p.hose(motor,[[x+s*.045,R+r+.035,z+.08],[x+s*.045,R+r+.055,z+.12],[W*.55,by+thick+.04,z*.6],[W*.55,by+thick+.015,-.02+s*.03]],.009,m.cable);
   p.stamp(motor,'APEX',[x,R+r+.08,z],.09,m.chrome);
  }
 }
 const transmission=part('transmission','Gearbox, final drive and CV joints');
 if(c.powertrain!=='ev'){
  const tz=ez+(ez>0?-.36:.36),ty=floor+.2,dir=ez>0?-1:1,gear=p.assembly(transmission,'gearbox','변속기 · 벨 하우징 · 오일 팬');gear.position.set(0,ty,tz);if(dir<0)gear.rotation.y=Math.PI;
  p.lathe(gear,[[.133,-.1],[.14,-.085],[.14,-.062],[.129,-.052],[.09,.06],[.069,.083],[.05,.083],[.069,.04],[.114,-.06],[.119,-.1],[.133,-.1]],m.cast,[0,0,0],'z');
  p.annulus(gear,.144,.118,.012,m.chrome,[0,0,-.091]);p.annulus(gear,.055,.013,.007,m.darkMetal,[0,0,.062]);k.cyl(gear,.012,.11,m.chrome,0,0,.005,'z',12);for(let n=0;n<8;n++){const a=n*Math.PI/4;k.rod(gear,[Math.cos(a)*.012,Math.sin(a)*.012,-.052],[Math.cos(a)*.012,Math.sin(a)*.012,.025],.0018,m.chrome);}
  for(let i=0;i<10;i++){const a=i*Math.PI/5;p.fastener(gear,[Math.cos(a)*.13,Math.sin(a)*.13,-.1],'-z',.006);k.rod(gear,[Math.cos(a)*.126,Math.sin(a)*.126,-.058],[Math.cos(a)*.074,Math.sin(a)*.074,.08],.006,m.cast);}
  const outline=[[-.07,-.066],[-.09,-.025],[-.086,.054],[-.056,.082],[.056,.082],[.086,.054],[.09,-.025],[.07,-.066]];
  k.grid(gear,low?36:64,low?28:48,(u,v)=>{const z=.05+u*.26,flare=Math.sin(u*Math.PI),width=.063+.028*flare,height=.06+.018*flare,a=v*Math.PI*2,rib=1+.045*Math.cos(u*Math.PI*14)**8;return[Math.sign(Math.cos(a))*Math.abs(Math.cos(a))**.72*width*rib,Math.sign(Math.sin(a))*Math.abs(Math.sin(a))**.72*height*rib,z];},m.cast);
  p.plate(gear,outline,[[0,0,.027]],.008,m.cast,[0,0,.052]);p.annulus(gear,.057,.027,.008,m.cast,[0,0,.31]);
  p.extrusion(gear,[[-.033,0],[-.03,.037],[.025,.046],[.04,.026],[.04,0]],.075,m.cast,[0,.077,.195],.006);for(const side of [-1,1])p.fastener(gear,[side*.024,.122,.18],'y',.005);
  k.box(gear,.16,.006,.263,m.seal,0,-.068,.18,.004);k.box(gear,.155,.025,.255,m.darkMetal,0,-.084,.18,.01);
  for(let i=0;i<7;i++){const z=.065+i*.038;for(const s of [-1,1]){k.rod(gear,[s*.1,-.035,z],[s*.098,.055,z],.007,m.cast);p.fastener(gear,[s*.067,-.067,z],'y',.0045);}k.box(gear,.12,.006,.009,m.cast,0,.094,z,.002);}
  p.lathe(gear,[[.069,0],[.07,.02],[.046,.09],[.032,.13],[.029,.13],[.029,0]],m.cast,[0,0,.307],'z');p.annulus(gear,.038,.021,.014,m.darkMetal,[0,0,.43]);
  for(const side of [-1,1]){for(const y of [-.026,.038])k.rod(gear,[side*.1,y,.052],[side*.1,y,.305],.006,m.cast);for(const z of [.07,.27])p.fastener(gear,[side*.107,.006,z],side>0?'x':'-x',.007);}
  k.box(gear,.035,.05,.065,m.dark,.1,.015,.15,.008);p.hose(gear,[[.11,.04,.15],[.12,.08,.12],[.075,.1,.045]],.005,m.hose,{clamps:false});
 }
 for(const wz of [-wb/2,wb/2]){
  if((c.drive==='RWD'&&wz>0)||(c.drive==='FWD'&&wz<0))continue;
  const diff=p.assembly(transmission,'differential-'+(wz>0?'front':'rear'),`${wz>0?'전륜':'후륜'} 디퍼렌셜 · 등속 조인트`);
  p.extrusion(diff,[[-.075,-.083],[-.113,-.02],[-.1,.058],[-.06,.09],[.06,.09],[.1,.058],[.113,-.02],[.075,-.083]],.18,m.cast,[0,R,wz],.013);
  p.annulus(diff,.079,.029,.014,m.darkMetal,[0,R,wz+.101]);
  for(let i=0;i<8;i++){const a=i*Math.PI/4;p.fastener(diff,[Math.cos(a)*.077,R+Math.sin(a)*.077,wz+.113],'z',.006);}
  for(const s of [-1,1]){
   const outer=s*(l.wheelX-l.tireWidth*.48);k.rod(diff,[s*.1,R,wz],[outer,R,wz],.017,m.chrome);
   p.bellows(diff,[s*.12,R,wz],[s*.22,R,wz],.043);p.bellows(diff,[outer,R,wz],[outer-s*.1,R,wz],.042);
   p.collar(diff,[s*.108,R,wz],[1,0,0],.033,.022,m.darkMetal);
  }
 }
 if(c.drive==='AWD'||(c.powertrain!=='ev'&&c.enginePosition==='front'&&c.drive==='RWD')){
  const shaft=p.assembly(transmission,'prop-shaft','프로펠러 샤프트 · 유니버설 조인트'),y=floor+.11;
  k.rod(shaft,[0,y,-wb/2],[0,y,wb/2-.2],.025,m.darkMetal);
  for(const z of [-wb/2+.12,wb/2-.26]){p.annulus(shaft,.042,.021,.012,m.cast,[0,y,z]);for(const s of [-1,1])k.box(shaft,.018,.065,.055,m.cast,s*.029,y,z+.015,.007);k.rod(shaft,[-.043,y,z+.025],[.043,y,z+.025],.014,m.chrome);}
  p.annulus(shaft,.046,.027,.03,m.rubber,[0,y,0]);k.box(shaft,.16,.023,.045,m.cast,0,y-.043,0,.009);
 }
}
