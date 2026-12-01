import {precisionKit} from './precision-kit.js';
import {serviceRoute} from './service-routing.js';

export function buildPlenum(ctx,parent,{width,length,top,z}){
 const {c,k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'intake-plenum','흡기 플리넘 · 분할 하우징'),w=width,d=length*.81,y=top+.03,mat=c.intakePlenum==='carbon'?m.carbon:m.cast;
 const shell=p.assembly(g,'intake-plenum-shell','플리넘 중공 하우징 · 장착 플랜지');
 const outline=[[-w*.5,-.019],[-w*.42,-.029],[w*.42,-.029],[w*.5,-.019],[w*.5,.014],[w*.4,.027],[-w*.4,.027],[-w*.5,.014]];
 const inside=[[-w*.5+.006,-.015],[-w*.38,-.022],[w*.38,-.022],[w*.5-.006,-.015],[w*.5-.006,.011],[w*.36,.020],[-w*.36,.020],[-w*.5+.006,.011]].reverse();
 p.plate(shell,outline,[inside],d,mat,[0,y,z],'z',.001);
 for(const side of [-1,1])p.plate(shell,outline,side>0?[[0,0,.020]]:[],.006,mat,[0,y,z+side*d*.5],'z',.001);
 const seal=p.assembly(g,'intake-plenum-seal','플리넘 가스켓 · 실링 레일');
 for(const side of [-1,1])k.rod(seal,[side*w*.37,y+.028,z-d*.46],[side*w*.37,y+.028,z+d*.46],.002,m.seal);
 const lid=p.assembly(g,'intake-plenum-lid','플리넘 상부 커버 · 체결 볼트');p.panel(lid,w*.86,.006,d*.94,mat,[0,y+.032,z],.025);
 for(const side of [-1,1])for(const q of [-.38,0,.38])p.fastener(lid,[side*w*.34,y+.037,z+q*d],'y',.0035);
 if(c.intakePlenum==='billet')for(let i=0;i<(low?5:9);i++)k.box(lid,w*.56,.0025,.003,m.chrome,0,y+.037,z+(i/(low?4:8)-.5)*d*.6,.001);
 if(c.intakePlenum==='carbon')p.stamp(lid,'APEX',[0,y+.037,z],w*.5,m.chrome);
 const vanes=p.assembly(g,'intake-plenum-vanes','플리넘 내부 유동 가이드');
 for(const q of [-.25,0,.25])p.panel(vanes,w*.55,.003,.018,m.cast,[0,y-.003,z+q*d],.005);
 return g;
}

export function buildAirFilter(ctx,parent,position){
 const {c,k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'intake-air-filter','에어 필터 · 여과재 · 하우징');g.position.set(...position);
 const shell=p.assembly(g,'intake-filter-shell','에어 필터 보호 하우징'),media=p.assembly(g,'intake-filter-media','필터 플리츠 여과재'),caps=p.assembly(g,'intake-filter-caps','필터 엔드캡 · 씰 · 클램프');
 if(c.airFilter==='panel'){
  p.panel(shell,.16,.012,.20,m.dark,[0,-.04,0],.022);for(const side of [-1,1]){p.panel(shell,.012,.075,.20,m.dark,[side*.076,0,0],.009);p.panel(shell,.15,.075,.012,m.dark,[0,0,side*.094],.009);}
  for(let i=0;i<(low?12:24);i++)p.panel(media,.135,.028,.0035,m.reservoir,[0,-.002,-.081+i*.162/(low?11:23)],.001);
  p.panel(caps,.16,.008,.20,m.carbon,[0,.042,0],.023);for(const side of [-1,1])for(const z of [-.065,.065])p.fastener(caps,[side*.065,.048,z],'y',.0035);
 }else{
  const rows=low?24:48;
  k.grid(media,rows*2,6,(u,v)=>{const a=u*Math.PI*2,r=(.056-v*.016)+(Math.round(u*rows*2)%2?.003:-.003);return[Math.cos(a)*r,Math.sin(a)*r,(v-.5)*.15];},m.reservoir);
  for(const side of [-1,1])p.annulus(caps,side<0?.058:.043,.027,.009,m.darkMetal,[0,0,side*.079],'z');
  if(c.airFilter==='canister')p.sleeve(shell,[0,0,-.089],[0,0,.088],.067,m.carbon,.061);
  else for(const side of [-1,1])p.annulus(shell,side<0?.061:.046,.032,.006,m.caliper,[0,0,side*.084],'z');
 }
 p.sleeve(caps,[0,.01,.088],[0,.01,.13],.033,m.hose,.028);p.collar(caps,[0,.01,.117],[0,0,1],.036,.009,m.chrome);
 return g;
}

export function buildEngineEquipment(ctx,engine){
 const {c,l,k,m,low}=ctx;if(c.powertrain==='ev')return;
 const p=precisionKit(k,m,low),{core,bottom,top,width:ew,length:len}=engine,ez=l.engineZ;
 if(c.catchCan){
  // Package in the empty end of the engine bay, below the exterior deck.
  const x=-Math.min(l.W*.48,ew*.5+.10),z=ez-len*.31,y=Math.min(top-.03,l.deckY(x,z)-.15),g=p.assembly(core,'oil-catch-can','오일 캐치캔 조립체');g.position.set(x,y,z);
  const can=p.assembly(g,'oil-catch-can-shell','캐치캔 본체 · 밴드 · 브래킷');
  p.sleeve(can,[0,-.08,0],[0,.065,0],.041,m.cast,.037);p.panel(can,.083,.006,.083,m.cast,[0,-.082,0],.04);
  for(const h of [-.045,.035]){p.annulus(can,.045,.041,.012,m.darkMetal,[0,h,0],'y');k.box(can,.032,.024,.025,m.cast,-.05,h,0,.004);p.fastener(can,[-.055,h+.015,0],'y',.004);}
  const lid=p.assembly(g,'oil-catch-can-lid','캐치캔 상부 캡 · 피팅');p.annulus(lid,.043,.008,.008,m.cast,[0,.069,0],'y');
  for(const side of [-1,1]){k.cyl(lid,.009,.018,m.chrome,side*.022,.078,0,'y',6);p.sleeve(lid,[side*.022,.08,0],[side*.022,.095,0],.006,m.coupler,.0035);}
  const inside=p.assembly(g,'oil-catch-can-baffle','캐치캔 배플 · 분리 메쉬');
  p.annulus(inside,.036,.007,.003,m.cast,[0,.01,0],'y');for(let i=-3;i<=3;i++)k.rod(inside,[i*.008,.026,-.024],[i*.008,.026,.024],.0015,m.darkMetal);
  const drain=p.assembly(g,'oil-catch-can-drain','캐치캔 드레인 밸브');k.cyl(drain,.008,.018,m.chrome,0,-.093,0,'y',6);k.box(drain,.026,.004,.008,m.caliper,0,-.104,0,.002);
  const hoses=p.assembly(core,'oil-catch-can-lines','캐치캔 환기 라인 · 클램프');
  for(const side of [-1,1])p.hose(hoses,[[x+side*.022,y+.095,z],[x+side*.025,y+.12,z+.06],[side*ew*.28,top+.01,ez-len*.25]],.005,m.hose);
 }
 if(c.fuelSystem==='regulated'){
  const x=Math.min(l.W*.45,ew*.5+.085),y=bottom+(top-bottom)*.70,z=ez-len*.32,g=p.assembly(core,'fuel-regulator','연료압 조절기 · 게이지 · 리턴 라인');g.position.set(x,y,z);
  const shell=p.assembly(g,'fuel-regulator-body','조절기 하우징 · 다이어프램');
  p.lathe(shell,[[.007,-.025],[.025,-.025],[.029,-.014],[.029,.018],[.02,.026],[.007,.026]],m.cast);
  p.annulus(shell,.029,.008,.003,m.rubber,[0,0,0],'y');k.cyl(shell,.007,.018,m.chrome,0,.034,0,'y',6);
  const dial=p.assembly(g,'fuel-pressure-gauge','연료압 게이지 · 바늘');p.annulus(dial,.026,.021,.013,m.chrome,[0,.005,.039],'z');k.cyl(dial,.020,.003,m.dark,0,.005,.045,'z');
  for(let i=0;i<9;i++){const a=-2.4+i*4.8/8;k.rod(dial,[Math.sin(a)*.016,.005+Math.cos(a)*.016,.048],[Math.sin(a)*.020,.005+Math.cos(a)*.020,.048],.0008,m.chrome);}
  k.rod(dial,[0,.005,.049],[.010,.017,.049],.0012,m.caliper);
  const lines=p.assembly(core,'fuel-return-line','연료 리턴 배관 · AN 피팅');
  for(const side of [-1,1]){k.cyl(g,.009,.02,m.coupler,side*.035,-.012,0,'x',6);p.hose(lines,[[x+side*.043,y-.012,z],[x+side*.07,y-.015,z+.04],[side*ew*.24,top-.01,ez+len*.34]],.0045,m.hose,{braid:!low});}
 }
}

export function buildCoolantTank(ctx,parent,{x,y,z}){
 const {c,k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'coolant-expansion-tank','냉각수 보조 탱크 · 압력 캡');g.position.set(x,y,z);
 const shell=p.assembly(g,'coolant-tank-shell','냉각수 탱크 외피'),lid=p.assembly(g,'coolant-tank-cap','냉각수 압력 캡 · 주입구');
 if(c.coolantTank==='alloy'){
  p.sleeve(shell,[0,-.075,0],[0,.065,0],.055,m.cast,.050);p.annulus(shell,.055,.011,.006,m.cast,[0,-.076,0],'y');p.annulus(shell,.055,.018,.006,m.cast,[0,.068,0],'y');
  for(const h of [-.071,.063])k.ring(shell,.055,.002,m.weld,0,h,0,'y');
  const baffle=p.assembly(g,'coolant-tank-baffle','탱크 내부 격벽');p.annulus(baffle,.05,.012,.003,m.cast,[0,0,0],'y');
  const gauge=p.assembly(g,'coolant-level-tube','냉각수 수위관 · 엘보');p.hose(gauge,[[.042,-.051,0],[.066,-.051,0],[.066,.048,0],[.042,.048,0]],.004,m.reservoir);
 }else{p.panel(shell,.105,.15,.12,m.reservoir,[0,0,0],.025);p.panel(shell,.107,.005,.122,m.chrome,[0,-.025,0],.02);}
 p.sleeve(lid,[0,.068,0],[0,.085,0],.021,m.cast,.016);p.lathe(lid,[[.022,0],[.03,.008],[.03,.019],[.024,.023],[0,.023]],m.dark,[0,.075,0]);
 for(let i=0;i<(low?6:12);i++){const a=i*Math.PI*2/(low?6:12);k.box(lid,.008,.010,.008,m.darkMetal,Math.cos(a)*.028,.088,Math.sin(a)*.028,.002);}
 const mount=p.assembly(g,'coolant-tank-mount','냉각수 탱크 브래킷 · 체결부');for(const side of [-1,1]){p.panel(mount,.026,.009,.05,m.cast,[side*.055,-.06,0],.007);p.fastener(mount,[side*.06,-.053,0],'y',.004);}
 return g;
}

export function buildTransmissionCooler(ctx,parent){
 const {c,l,k,m,low}=ctx;if(!c.transCooler||c.powertrain==='ev')return;const p=precisionKit(k,m,low),g=p.assembly(parent,'gearbox-oil-cooler','변속기 보조 오일 쿨러'),pack=l.mechanical.gearbox,x=l.W*.60,z=l.engineZ,y=Math.min(l.deckY(x,z)-.18,l.floor+.30);
 const core=p.assembly(g,'gearbox-cooler-core','적층 쿨러 코어 · 탱크');
 p.panel(core,.09,.16,.23,m.darkMetal,[x,y,z],.012);for(let i=0;i<(low?8:16);i++)p.panel(core,.10,.003,.22,m.cast,[x,y-.069+i*.138/(low?7:15),z],.004);
 for(const end of [-1,1])p.panel(core,.10,.16,.022,m.cast,[x,y,z+end*.12],.008);
 const mount=p.assembly(g,'gearbox-cooler-mount','쿨러 브래킷 · 절연 부싱');for(const end of [-1,1]){p.panel(mount,.15,.012,.035,m.cast,[x,y-.09,z+end*.09],.005);p.fastener(mount,[x+.06,y-.08,z+end*.09],'y',.005);}
 const lines=p.assembly(g,'gearbox-cooler-lines','변속기 쿨러 공급 · 회수 호스');for(const end of [-1,1]){const start=[x,y+.08,z+end*.1],target=[.085,pack.y,pack.z+end*.10];p.hose(lines,serviceRoute(l,target,start,1,-.3),.006,m.hose,{braid:!low});p.collar(lines,start,[0,1,0],.009,.015,m.coupler);}
}

export function buildTowerBrace(ctx,parent){
 const {c,l,k,m,low}=ctx;if(c.strutBrace==='none'||c.body==='formula')return;const p=precisionKit(k,m,low),g=p.assembly(parent,'strut-brace','전륜 타워 보강 바'),z=l.wb/2,x=l.W*.64;
 const ceiling=Math.min(...[-1,-.5,0,.5,1].flatMap(q=>[0,.12,.24].map(d=>l.deckY(q*(x+.075),z+d))))-.045,y=Math.min(l.suspensionTop(z)-.008,ceiling);
 const mounts=p.assembly(g,'strut-brace-mounts','보강 바 타워 플레이트');for(const side of [-1,1]){p.annulus(mounts,.074,.034,.009,m.cast,[side*x,y,z],'y');for(const dz of [-.04,.04])p.fastener(mounts,[side*x,y+.008,z+dz],'y',.005);}
 const bars=p.assembly(g,'strut-brace-tubes','보강 파이프 · 조절 너트');
 const midY=Math.min(ceiling,y+.04);p.hose(bars,[[-x,y+.012,z],[-x*.72,midY,z+.07],[0,midY,z+.12],[x*.72,midY,z+.07],[x,y+.012,z]],.012,m.carbon,{clamps:false});
 for(const side of [-1,1])k.cyl(bars,.018,.035,m.chrome,side*x*.7,midY,z+.07,'x',6);
 if(c.strutBrace==='triangulated')for(const side of [-1,1]){const end=[side*x*.4,Math.min(l.deckY(side*x*.4,z+.22)-.03,y),z+.22];p.hose(bars,[[side*x,y+.012,z],end],.010,m.cast,{clamps:false});p.panel(mounts,.065,.01,.06,m.cast,end,.012);p.fastener(mounts,[end[0],end[1]+.008,end[2]],'y',.005);}
}

export function buildBrakeDuct(ctx,pivot,{id,side,tw,discR,rotorX}){
 const {c,k,m,low}=ctx;if(!c.brakeDucts)return;const p=precisionKit(k,m,low),g=p.assembly(pivot,'brake-duct-'+id,'앞 브레이크 냉각 덕트 · 백플레이트');
 const plate=p.assembly(g,'brake-duct-plate-'+id,'브레이크 냉각 백플레이트');p.annulus(plate,discR*.85,.058,.004,m.carbon,[rotorX-side*.032,0,0],'x');
 const duct=p.assembly(g,'brake-duct-hose-'+id,'주름 냉각 호스 · 클램프'),a=[-side*tw*.38,-.075,.19],b=[rotorX-side*.05,-.045,.045];p.bellows(duct,a,b,.024);
 const scoop=p.assembly(g,'brake-duct-scoop-'+id,'냉각 흡입 스쿱');p.plate(scoop,[[-.045,-.027],[.045,-.027],[.038,.027],[-.038,.027]],[[[-.037,-.019],[-.03,.019],[.03,.019],[.037,-.019]]],.045,m.carbon,[-side*tw*.38,-.075,.21],'z',.003);p.fastener(scoop,[-side*tw*.38,-.043,.21],'y',.004);
}
