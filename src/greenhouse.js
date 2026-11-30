import {surfaceKit} from './surface-kit.js';

export function buildSideGlazing(ctx,parent,side,z0,z1,moving=false){
 const {l,k,m,low}=ctx,s=surfaceKit(k,low),span=z1-z0;if(span<.005)return;
 const map=(u,v,depth=0)=>l.sideGlassPoint(z0+span*u,v,side,depth),quarter=!moving&&z1<=l.doorBack+.01,holes=[];
 if(span>.15){
  const margin=Math.min(.16,.024/span),rear=quarter&&!l.shape.fourDoor;
  const outline=rear?[[.28,.14],[.39,.89],[1-margin,.94],[1-margin,.1]]:[[margin,.09],[margin,.94],[1-margin,.94],[1-margin,.09]];
  holes.push(s.rounded(outline,l.shape.angular||l.shape.boxy?.025:.10));
 }
 // Sheet-metal sail panels, a solid window frame and recessed glass share one surface.
 const skin=s.skin(parent,[[0,0],[1,0],[1,1],[0,1]],holes,map,m.paint,low?2:3);skin.name='Continuous greenhouse frame';
 for(const loop of holes){
  s.wall(parent,loop,map,.013,m.seal,.997);s.loop(parent,loop,(u,v)=>map(u,v,.002),.004,m.seal);
  const glass=s.skin(parent,loop,[],(u,v)=>map(u,v,.007),m.glass,low?2:3);glass.name=moving?'Recessed door glass':'Recessed quarter glass';
 }
 k.pipe(parent,Array.from({length:17},(_,i)=>map(i/16,1)),.008,m.seal,low?20:40);
}
