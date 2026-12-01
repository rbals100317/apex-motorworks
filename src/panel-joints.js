import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';

export function buildPanelHinges(ctx,fixed,panel,id,hingeZ,map,front){
 const {l,k,m,low,rig}=ctx,p=precisionKit(k,m,low),moving=p.assembly(panel,id+'-hinges',front?'보닛 힌지 · 핀 · 곡면 장착 플레이트':'리어 커버 힌지 · 핀 · 곡면 장착 플레이트');
 rig.panelHinges??=[];
 for(const side of [-1,1]){
  const q=side*.62,t=front?.075:.925,foot=map(q,t,.025),x=foot[0],y=l.height(hingeZ),z=hingeZ,axis=[x,y,z];
  const fixedAnchor=new THREE.Object3D(),movingAnchor=new THREE.Object3D();fixedAnchor.position.set(...axis);movingAnchor.position.set(...axis);fixed.add(fixedAnchor);moving.add(movingAnchor);rig.panelHinges.push({fixed:fixedAnchor,moving:movingAnchor,panel,id});
  // Interleaved knuckles share the exact opening axis. The pin is fixed to the
  // body; the centre sleeve and its leaf move with the panel, including explode.
  for(const sign of [-1,1]){
   const a=[x+sign*.017,y,z],b=[x+sign*.036,y,z];p.sleeve(fixed,a,b,.012,m.frame,.007);
   p.fastener(fixed,[x+sign*.039,y,z],sign>0?'x':'-x',.008);
  }
  k.rod(fixed,[x-.041,y,z],[x+.041,y,z],.006,m.chrome);
  p.sleeve(moving,[x-.015,y,z],[x+.015,y,z],.012,m.frame,.007);
  p.collar(moving,[x-.015,y,z],[1,0,0],.0125,.002,m.seal);p.collar(moving,[x+.015,y,z],[1,0,0],.0125,.002,m.seal);
  p.sleeve(moving,axis,foot,.011,m.frame,.007);
  k.grid(moving,4,4,(u,v)=>map(q+(u-.5)*.09,t+(v-.5)*.075,.023),m.frame);
  for(const dq of [-.027,.027])p.fastener(moving,map(q+dq,t,.028),'-y',.0045);
  const anchorZ=z+(front?-.045:.045);
  p.panel(fixed,.09,.007,.06,m.frame,[x,y-.026,anchorZ],.012);
  for(const dx of [-.026,.026]){k.rod(fixed,[x+dx,y-.022,anchorZ],[x+dx,y,z],.008,m.frame);p.fastener(fixed,[x+dx,y-.02,anchorZ],'y',.0045);}
 }
 return moving;
}
