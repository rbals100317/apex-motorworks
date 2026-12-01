import {precisionKit} from './precision-kit.js';
import {cabinFloorPoint} from './cabin-shell.js';
import {wheelHouseInner} from './body-envelope.js';

// Close the volume behind the seats with a body-appropriate, serviceable cabin.
export function buildRearCabin(ctx,parent,seatZ,seatX){
 const {c,l,k,m,low}=ctx,p=precisionKit(k,m,low),{baseW,belt,shape}=l,rearBase=l.mechanical.cabinRear;
 const front=seatZ-.34,rear=rearBase+.009,depth=front-rear;if(depth<.04)return;
 const g=p.assembly(parent,'rear-compartment','후면 실내 · 격벽 · 수납 공간'),half=baseW*.96;
 const family=shape.fourDoor||['gt','hatch','muscle','jdm','rearCoupe','targa'].includes(c.body);
 const seating=family&&c.enginePosition!=='mid'&&depth>.95;
 const floorY=cabinFloorPoint(l,1,rear)[1],deckY=seating?belt-.015:Math.max(floorY+.18,belt-.055);
 const benchZ=seating?Math.min(front-.49,rear+.55):rear;
 const deckFront=seating?benchZ-.23:front;
 const deck=p.assembly(g,seating?'rear-parcel-shelf':'rear-service-deck',seating?'리어 선반 · 트렁크 격벽':c.enginePosition==='mid'?'엔진룸 방화 격벽 · 탈착식 정비 데크':'후면 수납함 · 커버 · 고정 고리');
 // Full top, front bulkhead and side returns stop the empty frame showing through.
 const top=(q,z)=>[q*half,deckY+.014*(1-q*q),z];
 k.grid(deck,low?18:30,8,(u,v)=>top(u*2-1,rear+(deckFront-rear)*v),m.leather);
 k.grid(deck,low?18:30,8,(u,v)=>{const q=u*2-1,a=cabinFloorPoint(l,q,deckFront),b=top(q,deckFront);return[a[0],a[1]+(b[1]-a[1])*v,deckFront];},m.leather,true);
 for(const side of [-1,1])k.grid(deck,12,4,(u,v)=>{const z=rear+(deckFront-rear)*u,a=cabinFloorPoint(l,side,z),b=top(side,z);return[side*half,a[1]+(b[1]-a[1])*v,z];},m.leather,side<0);
 k.pipe(deck,Array.from({length:21},(_,i)=>top(-1+i*.1,deckFront)),.006,m.seal,low?24:48);
 for(const side of [-1,1])k.pipe(deck,[[side*half,deckY,rear],[side*half,deckY,deckFront]],.006,m.seal,16);
 if(!seating&&c.enginePosition==='mid'&&depth>.4){
  const upper=p.assembly(g,'rear-firewall-upper','후석 뒤 방화벽 · 어깨 트림 · 엔진룸 차음재'),height=Math.min(l.roof-.12,belt+.22),run=Math.min(.23,depth*.35);
  const edge=(q,t)=>{const y=deckY+(height-deckY)*t,window=l.sideGlassPoint(front,Math.max(0,(y-belt-.045)/(l.windowTop(front,1)[1]-belt-.045)),1,.02);return[q*(half+(Math.min(half,window[0])-half)*t),y+.008*(1-q*q)*t,front-.025*t];};
  k.grid(upper,low?20:32,10,(u,v)=>edge(u*2-1,v),m.leather,true);
  k.grid(upper,low?20:32,6,(u,v)=>{const q=u*2-1,a=edge(q,1),b=top(q,front-run);return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v];},m.carbon);
  for(const side of [-1,1])k.grid(upper,8,6,(u,v)=>{const a=edge(side,u),b=top(side,front-run*u);return[a[0]+(b[0]-a[0])*v,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v];},m.leather,side<0);
  k.pipe(upper,Array.from({length:21},(_,i)=>edge(-1+i*.1,1)),.006,m.seal,low?24:48);
  // Keep lids behind the raised shoulder panel rather than intersecting it.
  deck.userData.coverFront=front-run-.025;
 }
 if(seating){
  const bench=p.assembly(g,'rear-seating','후석 · 성형 쿠션 · 헤드레스트 · 안전벨트'),seatY=floorY+.075;
  k.box(bench,half*1.94,.08,.44,m.dark,0,seatY-.015,benchZ,.025);
  for(const side of [-1,1]){
   const usable=Math.min(half-.035,wheelHouseInner(l)-.025),w=Math.min(.38,usable-.045),x=side*(usable-w*.5),height=Math.min(.40,Math.max(.24,l.windowTop(benchZ-.25,side)[1]-seatY-.16));
   (bench.userData.seats??=[]).push({x,w,seatY,height,benchZ});
   const cushion=(u,v)=>[x+(u-.5)*w,seatY+.04+.025*Math.sin(v*Math.PI)+.025*Math.abs(u*2-1)**4,benchZ+(v-.5)*.43];
   k.grid(bench,low?12:22,12,cushion,m.upholstery);
   k.box(bench,w,.065,.44,m.leather,x,seatY-.012,benchZ,.025);
   for(let edge=0;edge<4;edge++)k.grid(bench,low?12:22,2,(u,v)=>{const a=cushion(...(edge===0?[0,u]:edge===1?[1,u]:edge===2?[u,0]:[u,1]));return[a[0],a[1]+(seatY+.018-a[1])*v,a[2]];},m.leather);
   const back=(q,t,offset=0)=>[x+q*w*.47,seatY+.06+t*height,benchZ-.18-t*.07+offset+.027*Math.abs(q)**3];
   k.grid(bench,low?12:22,14,(u,v)=>back(u*2-1,v),m.upholstery,true);
   k.grid(bench,low?12:22,14,(u,v)=>back(u*2-1,v,-.035),m.leather);
   for(let edge=0;edge<4;edge++)k.grid(bench,low?14:24,2,(u,v)=>{const q=edge===0?-1:edge===1?1:u*2-1,t=edge===2?0:edge===3?1:u;return back(q,t,-.035*v);},m.leather);
   for(const q of [-.8,.8])k.pipe(bench,Array.from({length:15},(_,i)=>back(q,i/14,.002)),.0016,m.stitch,20);
   for(let i=1;i<5;i++)k.pipe(bench,Array.from({length:13},(_,j)=>back(-.8+j*1.6/12,i/6,.002)),.0012,m.stitch,16);
   const hrY=Math.min(seatY+height+.14,l.windowTop(benchZ-.25,side)[1]-.08);
   for(const dx of [-.045,.045])k.rod(bench,[x+dx,seatY+height+.04,benchZ-.25],[x+dx,hrY,benchZ-.25],.006,m.chrome);
   k.box(bench,.18,.10,.07,m.leather,x,hrY,benchZ-.25,.025);
   k.box(bench,.028,.033,.028,m.dark,x-side*w*.38,seatY+.08,benchZ+.04,.005);
   k.box(bench,.022,.006,.022,m.caliper,x-side*w*.38,seatY+.099,benchZ+.04,.002);
   k.grid(bench,1,16,(u,v)=>{const a=back(side*.83,.95),b=[x-side*w*.38,seatY+.09,benchZ+.04];return[a[0]+(b[0]-a[0])*v+(u-.5)*.025,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v+.008];},m.belt);
  }
 }else if(depth>.28){
  // Flush lids follow the deck; no loose boxes or brackets above the body.
  const service=c.enginePosition==='mid',cover=p.assembly(deck,'rear-access-panels',service?'분할 정비 커버 · 체결부':'분할 수납 커버 · 스트랩');
  const lidFront=deck.userData.coverFront??deckFront,coverDepth=Math.max(.12,(lidFront-rear-.12)*.79),cz=(rear+lidFront)*.5;
  for(const side of [-1,1]){
   const x=side*half*.48,w=half*.82,y=deckY+.013;
   p.panel(cover,w,.012,coverDepth,service?m.carbon:m.upholstery,[x,y,cz],.045);
   k.box(cover,.08,.006,.02,m.darkMetal,x,y+.008,cz+coverDepth*.32,.006);
   if(service)for(const dx of [-1,1])for(const dz of [-1,1])p.fastener(cover,[x+dx*w*.42,y+.009,cz+dz*coverDepth*.41],'y',.005);
   else for(const dz of [-1,1])k.ring(cover,.018,.003,m.chrome,x,y+.014,cz+dz*coverDepth*.38,'y');
  }
 }
 g.userData.rearCabin={kind:seating?'seating':c.enginePosition==='mid'?'service':'storage',front:deckFront,rear,deckY,half};
 return g;
}
