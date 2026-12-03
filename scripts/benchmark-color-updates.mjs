// Model-update CPU cost only. Excludes rendering, DOM work and GPU frame rate.
// node scripts/benchmark-color-updates.mjs /absolute/v20-checkout
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const rows=[];
for(const low of [true,false]){
 const variants=[];
 for(const [version,path]of [['before',resolve(process.argv[2]||'/tmp/apex-v20-baseline')],['after',resolve('.')]]){
  const load=name=>import(pathToFileURL(path+'/src/'+name+'.js'));
  const {VehicleScene}=await load('scene'),{makeCar,disposeCar}=await load('car'),{DEFAULT}=await load('config'),{calculate}=await load('physics'),{compileCarRender}=await load('render-batches');
  const car=makeCar(DEFAULT,low);compileCarRender(car);const scene=Object.create(VehicleScene.prototype);
  Object.assign(scene,{config:DEFAULT,car,p:calculate(DEFAULT),view:{exploded:0,wireframe:false,open:false,cutaway:false,isolate:null},renderer:{shadowMap:{}},setQuality(){},setLighting(){}});
  let visits=0;const traverse=car.traverse;car.traverse=function(fn){return traverse.call(this,o=>{visits++;fn(o);});};
  const update=()=>{for(let i=0;i<100;i++)scene.rebuild({...DEFAULT,color:i%2?'#abcdef':'#123456'});};
  update();variants.push({version,car,disposeCar,update,times:[],readVisits:()=>visits});
 }
 for(let round=0;round<5;round++)for(const v of round%2?[...variants].reverse():variants){const start=performance.now();v.update();v.times.push(performance.now()-start);}
 for(const v of variants){v.times.sort((a,b)=>a-b);rows.push({quality:low?'performance':'high',version:v.version,updates:100,medianMs:+v.times[2].toFixed(3),nodeVisitsPer100:v.readVisits()/6});v.disposeCar(v.car);}
}
console.log(JSON.stringify(rows,null,2));
