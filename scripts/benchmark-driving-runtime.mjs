// Measures CPU AI updates and instrumented HUD operations, not GPU frame rate.
// node scripts/benchmark-driving-runtime.mjs /path/to/v18
import {readFileSync} from 'node:fs';import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';import vm from 'node:vm';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {calculate,createState} from '../src/physics.js';import {RaceSession} from '../src/race.js';import {TRACKS,createRoute} from '../src/tracks.js';import {createDriveHUD} from '../src/drive-hud.js';import {drawTelemetry,thermalLabel} from '../src/ui-tools.js';import {hudDocument} from '../tests/support/hud-document.js';
const baseline=resolve(process.argv[2]||'/tmp/apex-v18-perf'),{RaceSession:OldRace}=await import(pathToFileURL(baseline+'/src/race.js'));
const median=a=>a.slice().sort((a,b)=>a-b)[Math.floor(a.length/2)];
const ai=[];for(const type of ['circuit','monza','yas','nordschleife']){
 const track=createRoute(type),c=sanitizeConfig({...DEFAULT,opponents:7,raceLaps:10}),p=calculate(c),times={before:[],after:[]};let maxError=0;
 for(let run=0;run<7;run++){const states={};for(const [label,Cls]of (run%2?[['after',RaceSession],['before',OldRace]]:[['before',OldRace],['after',RaceSession]])){const race=new Cls(track,c,p),state={speed:25},near={s:0,road:true,signed:3};const start=performance.now();for(let i=0;i<12000;i++){near.s=i*.3%track.length;race.update(1/60,state,near);}if(run>1)times[label].push(performance.now()-start);states[label]=race.bots;}for(let i=0;i<7;i++)maxError=Math.max(maxError,Math.abs(states.before[i].distance-states.after[i].distance),Math.abs(states.before[i].speed-states.after[i].speed),Math.abs(states.before[i].lane-states.after[i].lane));}
 ai.push({track:type,updates:12000,bots:7,beforeMs:+median(times.before).toFixed(2),afterMs:+median(times.after).toFixed(2),maxStateError:maxError});
}
const source=readFileSync(baseline+'/src/main.js','utf8'),functions=source.slice(source.indexOf('function drawDragMap('),source.indexOf('function renderRecommendations('))+source.slice(source.indexOf('function updateDrivePanels('),source.indexOf('function showRaceResult('));
const hud=[];for(const open of [false,true])for(const label of ['before','after']){
 const dom=hudDocument(),c=sanitizeConfig({...DEFAULT,opponents:7}),track=createRoute('nordschleife'),race=new RaceSession(track,c,calculate(c)),s=createState(),v={config:c,track,race,mode:'drive',lap:{count:0,best:null},samples:[],cameraMode:0,renderer:{isSoftware:false},renderActive:true,fps:60};let render;
 dom.document.body.classList.contains=()=>open;
 if(label==='after'){const h=createDriveHUD(dom.document);render=()=>h.render(s,v,open);}else{const ctx=vm.createContext({document:dom.document,$:selector=>dom.document.querySelector(selector),$$:selector=>dom.document.querySelectorAll(selector),config:c,studioTools:null,syncPause(){},TRACKS,drawTelemetry,thermalLabel,nfmt:n=>Math.round(n).toLocaleString('en-US'),time:t=>t==null?'—':`${Math.floor(t/60).toString().padStart(2,'0')}:${(t%60).toFixed(2).padStart(5,'0')}`});vm.runInContext(functions,ctx);render=()=>ctx.frame(s,v);}
 render();dom.resetCounts();for(let i=1;i<=600;i++){s.elapsed=i*.1;s.speed=30+Math.sin(i*.01)*5;s.rpm=4000+Math.sin(i*.01)*500;race.time=s.elapsed;for(const b of race.bots)b.distance+=b.skill*3;v.samples.push({time:s.elapsed,speed:s.speed*3.6,temp:s.temp,slip:s.slip});render();}hud.push({version:label,telemetry:open?'open':'closed',updates:600,...dom.counts});
}
console.log(JSON.stringify({ai,hud},null,2));
