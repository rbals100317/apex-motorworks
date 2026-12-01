// Pure route-query CPU benchmark; no rendering or GPU FPS is measured.
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createRoute} from '../src/tracks.js';
const old=process.argv[2]?await import(pathToFileURL(resolve(process.argv[2],'src/tracks.js'))):null;
const output=[];
for(const type of ['monza','nordschleife']){
 const route=createRoute(type),baseline=old?.createRoute(type),points=Array.from({length:6000},(_,i)=>{const p=route.at(i/6000*route.length),offset=Math.sin(i*.19)*9;return [p.x+p.nx*offset,p.z+p.nz*offset];});
 if(baseline)for(const [x,z]of points){const a=baseline.nearest(x,z),b=route.nearest(x,z);for(const key of ['x','y','z','s','signed','distance'])if(Math.abs(a[key]-b[key])>1e-9)throw Error(type+' query mismatch: '+key);}
 for(const [version,t]of [['baseline',baseline],['current',route]]){
  if(!t)continue;const timings=[];
  for(let run=0;run<6;run++){const start=performance.now();for(const [x,z]of points)for(let repeat=0;repeat<3;repeat++)t.nearest(x,z);if(run)timings.push(performance.now()-start);}
  timings.sort((a,b)=>a-b);output.push({type,version,queries:points.length*3,medianMs:+timings[2].toFixed(2)});
 }
}
console.log(JSON.stringify(output,null,2));
