import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
import {surfaceKit} from './surface-kit.js';

export function fasciaMap(l,front){
 const sign=front?1:-1,z=sign*l.L,cache=new Map(),bottom=l.sidePoint(z,0,1)[1],top=l.sidePoint(z,1,1)[1];
 return(q,t,depth=0)=>{
  if(!cache.has(t)){let lo=0,hi=1;for(let i=0;i<16;i++){const mid=(lo+hi)/2;if(l.sidePoint(z,mid,1)[1]<bottom+(top-bottom)*t)lo=mid;else hi=mid;}cache.set(t,l.sidePoint(z,(lo+hi)/2,1));}
  const edge=cache.get(t),x=q*edge[0],blend=Math.max(0,(t-.68)/.32)**2;
  const y=edge[1]+(l.deckY(x,z)-edge[1]-q*q*(l.deckY(edge[0],z)-edge[1]))*blend;
  const bulge=(l.shape.boxy?.012:.052)*Math.sin(t*Math.PI)*(1-q*q)+(!l.shape.boxy?.022:0)*Math.sin(t*Math.PI*2)*(1-q*q)*Math.cos(q*Math.PI*1.4);
  return[x,y,l.surfaceZ(x,z)+sign*(bulge-depth)];
 };
}

export function buildFascias(ctx,body){
 const {c,l,k,m,low}=ctx,p=precisionKit(k,m,low),s=surfaceKit(k,low);
 const {L,W,floor,shape}=l;
 for(const front of [true,false]){
  const sign=front?1:-1,id=front?'front':'rear',g=p.assembly(body,'fascia-'+id,front?'프런트 범퍼 · 입체 흡기 덕트':'리어 범퍼 · 배출구'),map=fasciaMap(l,front),holes=[],ducts=[],lamps=[];
  const round=points=>s.rounded(points,shape.angular?.045:shape.boxy?.1:.24);
  const duct=(name,points)=>{const outline=round(points);holes.push(outline);ducts.push({name,outline});};
  if(front){
   const sports=!shape.boxy&&!shape.spare;
   const mouth=c.body==='roadster'?[[-.61,.27],[-.5,.48],[0,.53],[.5,.48],[.61,.27],[.4,.12],[-.4,.12]]:l.shape.angular?[[-.53,.2],[-.5,.43],[.5,.43],[.53,.2]]:l.shape.roundNose?[[-.5,.17],[-.47,.48],[.47,.48],[.5,.17]]:sports?[[-.52,.26],[-.39,.55],[.39,.55],[.52,.26],[.35,.12],[-.35,.12]]:[[-.58,.16],[-.55,.49],[.55,.49],[.58,.16]];
   duct('중앙 냉각 흡기구',mouth);
   if(c.body!=='roadster')for(const side of [-1,1])duct('브레이크 냉각 덕트',[[side*.66,.18],[side*.63,.52],[side*.87,.55],[side*.92,.23]]);
   if(shape.boxy||['sedan','suv','wagon'].includes(c.body))duct('상부 라디에이터 그릴',[[-.4,.66],[-.4,.88],[.4,.88],[.4,.66]]);
   for(const side of [-1,1]){
    let outline;
    if(c.headlights==='round')outline=s.oval(side*.74,.79,shape.spare?.14:.145,shape.spare?.17:.145);
    else outline=round([[side*.48,.68],[side*.53,.84],[side*.94,.92],[side*.92,.75],[side*.73,.64]]);
    // Hidden-lamp cars retain a flush lid; the lower clear module remains visible.
    if(c.headlights==='hidden')outline=round([[side*.54,.66],[side*.56,.73],[side*.92,.77],[side*.91,.67]]);
    holes.push(outline);lamps.push({side,outline});
   }
  }else{
   duct('리어 하부 배출구',[[-.72,.13],[-.66,.41],[.66,.41],[.72,.13]]);
   for(const side of [-1,1]){
    if(c.taillights==='round')for(let n=0;n<2;n++){const outline=s.oval(side*(.5+n*.24),.76,.1,.115);holes.push(outline);lamps.push({side,outline,round:true});}
    else{const outline=round([[side*.13,.68],[side*.13,.82],[side*.89,.86],[side*.94,.72],[side*.7,.67]]);holes.push(outline);lamps.push({side,outline});}
   }
  }
  const face=s.skin(g,[[-1,0],[1,0],[1,1],[-1,1]],holes,(q,t)=>map(q,t),m.paint,low?1:3);
  face.name='Perforated '+id+' bumper skin';face.userData.keep=true;face.userData.apertures=holes;face.userData.fascia=front?'front':'rear';
  // A folded lower lip follows the same surface, keeping the nose from ending
  // in a paper-thin vertical sheet.
  k.grid(g,low?28:56,3,(u,v)=>{const q=u*2-1,a=map(q,.055);return[a[0],a[1]-.012*v,a[2]-sign*.07*v];},m.trim,front);
  for(let n=0;n<ducts.length;n++){
   const d=ducts[n],vent=p.assembly(g,`${id}-duct-${n}`,d.name),depth=front?.105:.075;
   s.wall(vent,d.outline,map,depth,m.darkMetal,.88);s.loop(vent,d.outline,(q,t)=>map(q,t,-.001),.0035,m.trim);
   if(front&&shape.spare&&n===3){for(let q=-.32;q<=.33;q+=.105)k.pipe(vent,[map(q,.68,.04),map(q,.79,.03),map(q,.86,.04)],.008,m.chrome,10);}
   else s.honeycomb(vent,d.outline,map,{xStep:low?.09:.059,yStep:low?.13:.085,depth:depth*.53,r:low?.0021:.0017,material:m.darkMetal});
   // The duct remains open behind its grille and can be inspected separately.
   if(n===0){const lip=d.outline.filter((_,i)=>i%3===0);for(let i=0;i<lip.length;i+=2)p.fastener(vent,map(...lip[i],.014),front?'z':'-z',.004);}
  }
  for(let n=0;n<lamps.length;n++){
   const lamp=lamps[n],lg=p.assembly(g,`${id}-lamp-${n}`,`${front?'헤드램프':'테일램프'} ${n+1} · 렌즈 · 광학 모듈`),outline=lamp.outline;
   s.wall(lg,outline,map,.06,m.darkMetal,.9);
   s.skin(lg,outline,[],(q,t)=>map(q,t,.055),m.dark,low?1:2);
   s.loop(lg,outline,(q,t)=>map(q,t,-.001),.003,m.chrome);
   const minX=Math.min(...outline.map(p=>p[0])),maxX=Math.max(...outline.map(p=>p[0])),minY=Math.min(...outline.map(p=>p[1])),maxY=Math.max(...outline.map(p=>p[1])),cx=(minX+maxX)/2,cy=(minY+maxY)/2;
   const light=mesh=>mesh;
   if(front){
    const moduleCount=c.headlights==='matrix'?4:c.headlights==='round'?1:2;
    for(let i=0;i<moduleCount;i++){
     const q=cx+(i-(moduleCount-1)/2)*(maxX-minX)/(moduleCount+1),t=cy-.008,pos=map(q,t,.01),root=new THREE.Group();lg.add(root);root.position.set(...pos);root.rotation.y=lamp.side*(shape.boxy?.06:.24);root.rotation.x=-.13;
     const available=Math.abs(map(q,maxY-.025)[1]-map(q,minY+.025)[1])*.36;
     const radius=Math.max(.01,Math.min(available,c.headlights==='round'?.046:moduleCount===4?.022:.028));
     p.lathe(root,[[radius*1.1,-.027],[radius*1.33,-.009],[radius*1.3,0],[radius,0],[radius*.6,-.022],[radius*1.1,-.027]],m.chrome,[0,0,0],'z');
     const lens=k.sphere(root,radius,m.lamp,0,0,.003);lens.scale.z=.36;
     p.annulus(root,radius*1.22,radius*1.07,.004,m.darkMetal,[0,0,.005]);
    }
    const drl=c.headlights==='round'?s.oval(cx,cy,(maxX-minX)*.38,(maxY-minY)*.36):[[minX+.025,cy+.026],[cx,cy+.044],[maxX-.02,maxY-.025]];
    if(c.headlights==='round')s.loop(lg,drl,(q,t)=>map(q,t,-.008),.004,m.lamp);
    else k.pipe(lg,drl.map(v=>map(...v,-.01)),.0045,m.lamp,28);
    const turn=outline.filter((_,i)=>i<Math.min(6,outline.length));k.pipe(lg,turn.map(v=>map(...v,-.005)),.003,m.amber,12);
   }else if(lamp.round){
    light(s.loop(lg,s.oval(cx,cy,(maxX-minX)*.34,(maxY-minY)*.34),(q,t)=>map(q,t,-.006),.009,m.rearLamp));
    const pos=map(cx,cy,-.003);k.cyl(lg,.019,.009,m.chrome,...pos,'z',low?16:32);
   }else if(c.taillights==='segmented'){
    const count=c.body==='muscle'?3:6;
    for(let i=0;i<count;i++){const q=minX+(i+.6)/(count+.2)*(maxX-minX),points=[[q,cy-.025],[q+.015,cy+.025]];light(k.pipe(lg,points.map(v=>map(...v,-.006)),c.body==='muscle'?.009:.006,m.rearLamp,8));}
   }else{
    for(const offset of [-.018,.018])light(k.pipe(lg,[[minX+.025,cy+offset],[cx,cy+offset+.012],[maxX-.027,cy+offset+.018]].map(v=>map(...v,-.006)),.0055,m.rearLamp,28));
   }
   s.skin(lg,outline,[],(q,t)=>map(q,t,-.015-.008*Math.max(0,1-((q-cx)/(maxX-minX)*2)**2)),front?m.opticGlass:m.redGlass,low?1:2);
  }
  if(!front){
   const plate=p.assembly(g,'registration-panel','번호판 홈 · 후방 센서');const pos=map(0,.54,-.007);
   k.box(plate,.33,.075,.018,m.trim,...pos,.012);k.box(plate,.28,.054,.004,m.dark,pos[0],pos[1],pos[2]-.012,.006);
   const label=new THREE.Group();label.position.set(pos[0],pos[1],pos[2]-.016);label.rotation.y=Math.PI;plate.add(label);p.stamp(label,'APEX',[0,0,0],.17,m.chrome,'z');
   for(const side of [-1,1]){const pos=map(side*.8,.52,-.005);k.cyl(g,.012,.004,m.dark,...pos,'z',12);const lightPos=map(side*.78,.115,-.009);k.box(g,.095,.014,.008,m.rearLamp,...lightPos,.005);}
  }else{
   const badge=map(0,.89,-.005);p.extrusion(g,[[-.025,.015],[.025,.015],[.015,-.019],[0,-.028],[-.015,-.019]],.004,m.chrome,badge,.001);
   for(const side of [-1,1]){const pos=map(side*.94,.56,-.005);k.cyl(g,.01,.004,m.darkMetal,...pos,'z',12);}
  }
 }
 if(c.headlights==='hidden')for(const side of [-1,1]){
  const z=L-.34,x=side*l.width(z)*.66,y=l.deckY(x,z),g=p.assembly(body,'popup-lamp-'+side,'팝업 램프 커버 · 힌지');
  k.grid(g,10,8,(u,v)=>{const xx=x+(u-.5)*.31,zz=z+(v-.5)*.27;return[xx,l.deckY(xx,zz)+.003,l.surfaceZ(xx,zz)];},m.paint,true);
  const edge=[[-.155,-.135],[.155,-.135],[.155,.135],[-.155,.135]].map(([a,b])=>[x+a,l.deckY(x+a,z+b)+.004,l.surfaceZ(x+a,z+b)]);k.pipe(g,[...edge,edge[0]],.0018,m.seal,24);
 }
 if(c.bumper==='rally')for(const x of [-.25,0,.25]){const z=L+.04,y=floor+.27;k.cyl(body,.095,.07,m.dark,x,y,z,'z');p.annulus(body,.085,.072,.009,m.chrome,[x,y,z+.04]);const lens=k.sphere(body,.072,m.lamp,x,y,z+.044);lens.scale.z=.18;}
}
