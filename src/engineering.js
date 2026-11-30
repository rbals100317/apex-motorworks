import {sanitizeConfig} from './config.js';
import {calculate,createState,stepVehicle,enginePowerAtRpm} from './physics.js';

// Bench tests use the gameplay integrator at a fixed 120 Hz. Automatic shifts,
// fresh tyres and a level road make two designs directly comparable.
export function runBench(input){
 const c=sanitizeConfig({...input,gearbox:'auto'}),p=calculate(c),s=createState(),dt=1/120;
 const result={config:c,stats:p,zero100:null,zero200:null,quarterTime:null,quarterSpeed:null,brakeDistance:null,trace:[],brakeTrace:[]};
 for(let i=0;i<90*120;i++){
  const before={t:s.elapsed,speed:s.speed*3.6,d:s.distance};stepVehicle(s,{gas:true},c,p,dt);
  const kmh=s.speed*3.6;
  for(const [threshold,key]of [[100,'zero100'],[200,'zero200']])if(result[key]===null&&before.speed<threshold&&kmh>=threshold)result[key]=before.t+dt*(threshold-before.speed)/(kmh-before.speed);
  if(result.quarterTime===null&&s.distance>=402.336){const f=(402.336-before.d)/Math.max(.0001,s.distance-before.d);result.quarterTime=before.t+dt*f;result.quarterSpeed=before.speed+(kmh-before.speed)*f;}
  if(i%30===0)result.trace.push({time:s.elapsed,speed:kmh,temp:s.temp,battery:s.battery,gear:s.gear});
 }
 result.topSpeed=s.topSpeed;result.temp=s.temp;result.batteryUsed=100-s.battery;result.failed=s.exploded;
 // Start exactly at 100 km/h, independent of whether this design reaches 100.
 const b=createState();b.vz=b.speed=100/3.6;b.tireTemp=32;
 for(let i=0;i<20*120;i++){const oldSpeed=b.speed,oldDistance=b.distance;stepVehicle(b,{brake:true,noReverse:true},c,p,dt);if(i%8===0)result.brakeTrace.push({distance:b.distance,speed:Math.max(0,b.speed*3.6)});if(b.speed<=.01){const f=oldSpeed/(oldSpeed-b.speed||1);result.brakeDistance=oldDistance+(b.distance-oldDistance)*Math.min(1,f);break;}}
 result.power=Array.from({length:65},(_,i)=>{const rpm=900+(c.redline-900)*i/64,hp=enginePowerAtRpm(c,p,rpm);return{rpm,hp,torque:hp*7127/rpm};});
 result.gears=Array.from({length:c.gears},(_,i)=>({gear:i+1,speed:c.redline/60*2*Math.PI*p.radius/(c.finalDrive*3.25*Math.pow(.79/3.25,i/(c.gears-1)))*3.6}));
 return result;
}

export const BENCH_METRICS=[
 {key:'zero100',label:'0–100 km/h',unit:'s',digits:2,lower:true},
 {key:'zero200',label:'0–200 km/h',unit:'s',digits:2,lower:true},
 {key:'quarterTime',label:'402 m',unit:'s',digits:2,lower:true},
 {key:'brakeDistance',label:'100–0 km/h',unit:'m',digits:1,lower:true},
 {key:'topSpeed',label:'90초 시험 최고속도',unit:'km/h',digits:0,lower:false},
 {key:'temp',label:'90초 동력계 온도',unit:'°C',digits:0,lower:true}
];
export function metricDelta(current,baseline,metric){const a=current?.[metric.key],b=baseline?.[metric.key];if(!Number.isFinite(a)||!Number.isFinite(b))return null;const delta=a-b;return{delta,improved:metric.lower?delta<0:delta>0,equal:Math.abs(delta)<10**(-metric.digits)*.5};}
export function benchCSV(current,baseline){const header='metric,current,baseline,unit';return[header,...BENCH_METRICS.map(m=>[m.key,current[m.key]??'',baseline?.[m.key]??'',m.unit].join(','))].join('\n');}
