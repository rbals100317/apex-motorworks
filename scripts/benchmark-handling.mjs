// Deterministic game-physics comparison, not a claim about real vehicle data.
// node scripts/benchmark-handling.mjs /path/to/v19
import {pathToFileURL} from 'node:url';import {resolve} from 'node:path';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {BASE_BUILDS} from '../src/platforms.js';
const sources=[['before',resolve(process.argv[2]||'/tmp/apex-v19-baseline')],['after',resolve('.')]],models=[{name:'APEX 01',config:{}},...BASE_BUILDS],results=[];
for(const [version,path]of sources){const physics=await import(pathToFileURL(path+'/src/physics.js')), {PlayerControls}=await import(pathToFileURL(path+'/src/player-controls.js'));
 for(const base of models){const c=sanitizeConfig({...DEFAULT,...base.config,gearbox:'auto'}),p=physics.calculate(c),s=physics.createState(),controller=new PlayerControls();let zero200=null;
  for(let i=0;i<3600;i++){physics.stepVehicle(s,controller.update({KeyW:true},s,c,p,1/120),c,p,1/120);if(s.speed*3.6>=200&&zero200===null)zero200=s.elapsed;}
  const handling=[];
  for(const weather of ['dry','wet'])for(const scenario of ['power-turn','reversal','brake-turn','recovery']){
   const config={...c,weather},stats=physics.calculate(config),state={...physics.createState(),speed:30,vz:30,tireTemp:85},controls=new PlayerControls();if(scenario==='recovery'){state.vx=8;state.yawRate=.6;}
   let peakBeta=0,tailBeta=0,frontError=0,meanG=0;
   for(let i=0;i<720;i++){const t=i/120,keys=scenario==='power-turn'?{KeyA:t<3,KeyW:true}:scenario==='reversal'?{KeyA:t<1.5,KeyD:t>=1.5&&t<3,KeyW:true}:scenario==='brake-turn'?{KeyA:t<3,KeyS:t>=1&&t<2,KeyW:t<1||t>=3}:{};
    physics.stepVehicle(state,controls.update(keys,state,config,stats,1/120),config,stats,1/120);const lat=state.vx*Math.cos(state.yaw)-state.vz*Math.sin(state.yaw),v=state.vx*Math.sin(state.yaw)+state.vz*Math.cos(state.yaw),beta=Math.abs(Math.atan2(lat,Math.max(4,Math.abs(v))))*180/Math.PI;peakBeta=Math.max(peakBeta,beta);if(t>3)tailBeta=Math.max(tailBeta,beta);frontError=Math.max(frontError,Math.abs(state.steer-Math.atan2(lat+config.wheelbase*(1-stats.frontWeight)*state.yawRate,Math.max(2,Math.abs(v))))*180/Math.PI);if(t<3)meanG+=Math.abs(state.gLat)/360;
   }
   handling.push({weather,scenario,peakBeta,tailBeta,frontError,meanG});
  }
  results.push({version,name:base.name,zero100:s.zeroTime,zero200,speed30:s.speed*3.6,handling});
 }
}
const comparison=models.map(base=>{const a=results.find(x=>x.version==='before'&&x.name===base.name),b=results.find(x=>x.version==='after'&&x.name===base.name);return {name:base.name,zero100:[a.zero100,b.zero100],zero200:[a.zero200,b.zero200],handling:a.handling.map((x,i)=>({scenario:x.scenario,weather:x.weather,beta:[x.peakBeta,b.handling[i].peakBeta],tail:[x.tailBeta,b.handling[i].tailBeta],front:[x.frontError,b.handling[i].frontError],g:[x.meanG,b.handling[i].meanG]}))};});
console.log(JSON.stringify(comparison,null,2));
