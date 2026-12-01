import {roundedOutline} from './formed-cover.js';
import {precisionKit} from './precision-kit.js';

export function buildThrottle(ctx,parent,{position,length}){
 const {k,m,low,rig}=ctx,p=precisionKit(k,m,low),root=p.assembly(parent,'throttle-body','전자 스로틀 · 흡기 조절 밸브');root.position.set(...position);
 const leaf=(id,label,offset=null,internal=false)=>{const g=p.assembly(root,'throttle-'+id,label);if(offset)g.userData.explodeOffset=offset;if(internal)g.userData.inspectOnly=true;return g;};
 const shell=leaf('housing','관통 보어 · 가공 플랜지'),seal=leaf('gasket','흡기 플랜지 가스켓',[0,0,-.035]),plate=leaf('butterfly','버터플라이 · 관통 축 · 고정 나사',[0,0,.10]),actuator=leaf('actuator','모터 하우징 · 방수 커넥터',[.07,0,0]),cover=leaf('cover','액추에이터 커버 · 실링',[.10,0,0]),gears=leaf('gears','감속 기어 · 복귀 스프링',[.045,0,0],true),sensor=leaf('sensor','스로틀 위치 센서 · 접점',[.13,0,0],true),fasteners=leaf('hardware','장착 볼트 · 와셔',[0,.08,0]);
 const destination=g=>low?root:g;
 p.lathe(destination(shell),[[.039,0],[.041,.008],[.037,length-.008],[.039,length],[.031,length],[.031,0],[.039,0]],m.cast,[0,0,0],'z');
 p.annulus(destination(shell),.047,.031,.006,m.cast,[0,0,0]);p.annulus(destination(seal),.045,.0315,.0018,m.seal,[0,0,-.004]);
 for(let i=0;i<4;i++){const a=Math.PI*.25+i*Math.PI*.5;p.fastener(destination(fasteners),[Math.cos(a)*.041,Math.sin(a)*.041,.006],'z',.003);}
 plate.position.z=length*.5;plate.rotation.x=.12;
 k.cyl(plate,.0305,.0018,m.damper,0,0,0,'z',low?16:36);k.rod(plate,[-.039,0,0],[.046,0,0],.0025,m.chrome);
 if(!low)for(const x of [-.011,.011])p.fastener(plate,[x,0,.0013],'z',.0018);
 (rig.throttles??=[]).push(plate);
 k.box(destination(actuator),.027,.041,.046,m.dark,.054,0,length*.5,.007);
 if(low)return root;
 p.sleeve(actuator,[.038,0,length*.5],[.047,0,length*.5],.009,m.cast,.004);
 k.box(actuator,.018,.018,.020,m.dark,.056,.027,length*.5,.003);for(const y of [.024,.030])for(const z of [-.004,.004])k.box(actuator,.006,.0014,.0014,m.copper,.067,y,length*.5+z,.0002);
 // Thin perimeter case leaves the drive gears visible when the cover is isolated.
 p.plate(cover,roundedOutline(.040,.044,.005),[roundedOutline(.034,.038,.003)],.012,m.dark,[.069,0,length*.5],'x',.001);
 k.box(cover,.002,.040,.044,m.dark,.076,0,length*.5,.002);
 p.plate(cover,roundedOutline(.042,.046,.006),[roundedOutline(.038,.042,.004)],.001,m.seal,[.063,0,length*.5],'x',0);
 for(const [y,z,r,teeth]of [[0,0,.012,18],[-.015,.010,.006,10]]){
  p.annulus(gears,r,.0025,.004,m.coupler,[.069,y,length*.5+z],'x');
  for(let i=0;i<teeth;i++){const a=i*Math.PI*2/teeth;k.cyl(gears,.0013,.005,m.coupler,.069,y+Math.cos(a)*r,length*.5+z+Math.sin(a)*r,'x',5);}
 }
 k.box(sensor,.0014,.016,.018,m.coupler,.074,0,length*.5,.001);k.box(sensor,.0016,.004,.004,m.dark,.0752,0,length*.5,.0003);
 const spring=[];for(let i=0;i<=64;i++){const t=i/64,a=t*Math.PI*8;spring.push([.063+t*.004,Math.cos(a)*.008,length*.5+Math.sin(a)*.008]);}k.pipe(gears,spring,.0006,m.chrome,64);
 for(const y of [-.015,.015])for(const z of [-.016,.016])p.fastener(cover,[.078,y,length*.5+z],'x',.002);
 return root;
}
