// CPU construction and geometry storage only; not browser/GPU frame rate.
// Usage: node scripts/benchmark-inspection.mjs [baseline-checkout]
import {performance} from 'node:perf_hooks';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {BASE_BUILDS} from '../src/platforms.js';
const source=resolve(process.argv[2]||'.'),api=await import(pathToFileURL(source+'/src/car.js'));
function memory(car){const geos=new Set();car.traverse(o=>{if(o.geometry)geos.add(o.geometry);});return [...geos].reduce((n,g)=>n+(g.index?.array.byteLength||0)+Object.values(g.attributes).reduce((n,a)=>n+a.array.byteLength,0),0)/1048576;}
const results=[];
for(const category of ['engine','wheels','transmission']){
 const config=sanitizeConfig({...DEFAULT,...BASE_BUILDS[2].config,quality:'high'}),times=[],sizes=[];
 for(let run=0;run<4;run++){
  const start=performance.now(),car=api.makeInspectionCar?api.makeInspectionCar(config,category):api.makeCar(config,false);const elapsed=performance.now()-start;
  if(run){times.push(elapsed);sizes.push(memory(car));}api.disposeCar(car);
 }
 times.sort((a,b)=>a-b);results.push({category,medianBuildMs:Math.round(times[1]),geometryMB:+sizes[1].toFixed(2)});
}
console.log(JSON.stringify({scoped:!!api.makeInspectionCar,warmup:1,measured:3,results},null,2));
