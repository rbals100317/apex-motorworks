import {precisionKit} from './precision-kit.js';

export function buildOilFilter(ctx,parent,position){
 const {c,k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'oil-filter','오일 필터 · 하우징 · 여과 엘리먼트');g.position.set(...position);
 const leaf=(id,label,hidden=false)=>{const part=p.assembly(g,id,label);return hidden?part:low?g:part;};
 const shell=leaf('oil-filter-shell','중공 필터 하우징'),cap=leaf('oil-filter-cap','탈착 캡 · 체결부'),seals=leaf('oil-filter-seals','실링 O링 · 역류 방지 씰'),base=leaf('oil-filter-base','어댑터 플레이트 · 입출구 포트'),element=leaf('oil-filter-element','주름 여과지 · 타공 센터 튜브'),bypass=leaf('oil-filter-bypass','바이패스 스프링 · 팝핏 밸브');
 const cartridge=c.oilFilter==='cartridge';
 p.lathe(shell,[[.011,-.045],[.035,-.045],[.041,-.038],[.041,.034],[.038,.037],[.0365,.037],[.0365,-.039],[.011,-.039],[.011,-.045]],cartridge?m.cast:m.dark,[0,0,0],'y',low?20:48);
 if(cartridge)for(let i=0;i<10;i++){const a=i*Math.PI/5,x=Math.cos(a)*.041,z=Math.sin(a)*.041;k.rod(shell,[x,-.031,z],[x,.028,z],.0018,m.cast,low?6:10);}
 p.annulus(seals,.039,.0355,.0025,m.seal,[0,.037,0],'y');p.annulus(seals,.036,.012,.002,m.seal,[0,-.041,0],'y');
 p.lathe(cap,[[.009,.038],[.038,.038],[.041,.041],[.038,.047],[.026,.049],[0,.049],[0,.045],[.009,.045],[.009,.038]],cartridge?m.darkMetal:m.dark);
 if(cartridge)k.cyl(cap,.017,.008,m.darkMetal,0,.051,0,'y',6);
 else for(let i=0;i<8;i++){const a=i*Math.PI/4;k.box(cap,.006,.004,.010,m.darkMetal,Math.cos(a)*.031,.047,Math.sin(a)*.031,.002).rotation.y=-a;}
 const holes=Array.from({length:6},(_,i)=>{const a=i*Math.PI/3;return[Math.cos(a)*.024,Math.sin(a)*.024,.004];});
 p.annulus(base,.039,.010,.005,m.chrome,[0,-.043,0],'y',holes);
 p.sleeve(base,[0,-.047,0],[0,-.031,0],.012,m.cast,.009);
 if(!low){
  // Closed radial folds make the pleats visible from both sides and at the ends.
  const count=48,n=count*2,at=(i,r,y)=>{const a=i/n*Math.PI*2;return[Math.cos(a)*r,y,Math.sin(a)*r];};
  for(let i=0;i<n;i++){
   const r=i%2?.020:.031,rr=(i+1)%2?.020:.031,a=at(i,r,-.032),b=at(i+1,rr,-.032),cc=at(i+1,rr,.029),d=at(i,r,.029);
   k.quad(element,[a,b,cc,d],m.damper);
  }
  for(const y of [-.034,.031])p.annulus(element,.032,.012,.003,m.cast,[0,y,0],'y');
  // A perforated support cage leaves real gaps between its axial ribs and hoops.
  for(let i=0;i<12;i++){const a=i*Math.PI/6;k.rod(element,[Math.cos(a)*.013,-.032,Math.sin(a)*.013],[Math.cos(a)*.013,.029,Math.sin(a)*.013],.0011,m.darkMetal,6);}
  for(let i=0;i<7;i++)p.annulus(element,.014,.012,.0012,m.darkMetal,[0,-.029+i*.009,0],'y');
  p.annulus(bypass,.010,.006,.002,m.seal,[0,-.029,0],'y');k.cyl(bypass,.007,.003,m.chrome,0,-.026,0,'y',16);
  const coil=[];for(let i=0;i<=48;i++){const t=i/48,a=t*Math.PI*10;coil.push([Math.cos(a)*.0045,-.024+t*.021,Math.sin(a)*.0045]);}k.pipe(bypass,coil,.0007,m.chrome,48);
  p.sleeve(bypass,[0,-.026,0],[0,.001,0],.0018,m.chrome,.001);
 }
 return g;
}
