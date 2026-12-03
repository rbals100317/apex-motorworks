// Sleep when nothing changes. A wake during a frame is coalesced into one more
// frame, including OrbitControls damping; resumed physics never inherits idle time.
export class FrameLoop{
 constructor(tick,{request=fn=>requestAnimationFrame(fn),cancel=id=>cancelAnimationFrame(id)}={}){
  this.tick=tick;this.request=request;this.cancel=cancel;this.frame=0;this.last=null;this.pending=false;this.running=false;
  this.run=now=>{
   this.frame=0;this.pending=false;this.running=true;
   // Catch up through 2 FPS in bounded physics substeps. Discard longer stalls
   // instead of accumulating a backlog; stop()/idle still reset the clock.
   const dt=this.last===null?0:Math.max(0,Math.min((now-this.last)/1000,.5));this.last=now;
   let active=false;try{active=this.tick(now,dt)===true;}finally{this.running=false;}
   if(active||this.pending)this.wake();else this.last=null;
  };
 }
 wake(){if(this.running){this.pending=true;return;}if(!this.frame)this.frame=this.request(this.run);}
 stop(){if(this.frame)this.cancel(this.frame);this.frame=0;this.pending=false;this.last=null;}
}
