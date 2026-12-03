import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';
import {calculate,createState} from '../src/physics.js';
import {RaceSession,advanceProgress} from '../src/race.js';
import {createRoute} from '../src/tracks.js';
import {LapRecorder,readRecord,recordKey,validRecord,ghostPose,ghostDelta} from '../src/lap-recorder.js';
const config=patch=>sanitizeConfig({...DEFAULT,track:'circuit',raceMode:'practice',...patch});
const memory=()=>{const map=new Map();return{getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};};
const route={closed:true,length:1600,halfWidth:5};
function lap(race,recorder,{speed=50,invalid=false}={}){const state=createState(),dt=.1;let saved=false;for(let d=5;d<=1600;d+=5){const s=d%1600;Object.assign(state,{x:Math.sin(d/1600*Math.PI*2)*100,z:Math.cos(d/1600*Math.PI*2)*100,speed});race.update(5/speed,state,{s,road:!(invalid&&d>100&&d<200)});recorder?.update(race,state,0,{s});saved||=recorder?.saved;}return saved;}

test('invalid laps recover on the next start crossing and split times sum to the lap',()=>{
 const c=config(),race=new RaceSession(route,c,calculate(c));lap(race,null,{invalid:true});assert(!race.newLap.valid);assert.equal(race.player.laps,0);assert(!race.player.invalid);
 lap(race);assert(race.newLap.valid);assert.equal(race.player.laps,1);assert.equal(race.newLap.sectors.length,3);assert(Math.abs(race.newLap.sectors.reduce((a,b)=>a+b,0)-race.newLap.time)<1e-8);assert.equal(race.bestLap,race.newLap);
});
test('reverse crossings and teleports do not generate best laps',()=>{
 const p={lastS:0,distance:0};advanceProgress(p,1595,1600,15);advanceProgress(p,5,1600,15);assert.equal(p.laps,0);advanceProgress(p,900,1600,15);assert(p.invalid);assert.equal(p.lapEvent,null);
});
test('records save only valid improvements, separate weather, and load after a restart',()=>{
 const c=config(),storage=memory(),race=new RaceSession(route,c,calculate(c)),recorder=new LapRecorder(c,1600,storage);
 assert(!lap(race,recorder,{invalid:true}));assert.equal(readRecord(storage,c),null);
 assert(lap(race,recorder));const first=recorder.best;assert(validRecord(first));assert.equal(first.frames[0][0],0);assert.equal(first.frames.at(-1)[7],1600);
 assert(!lap(race,recorder,{speed:40}));assert.equal(recorder.best,first);assert(lap(race,recorder,{speed:60}));assert(recorder.best.time<first.time);
 const loaded=new LapRecorder(c,1600,storage);assert.deepEqual(loaded.best,recorder.best);assert.equal(readRecord(storage,{...c,weather:'wet'}),null);
});
test('blocked storage preserves the session record without claiming persistence',()=>{
 const c=config(),race=new RaceSession(route,c,calculate(c)),recorder=new LapRecorder(c,1600,{getItem:()=>null,setItem(){throw Error('quota');}});
 assert(!lap(race,recorder));assert(recorder.best);assert(recorder.newBest);assert(recorder.saveError);assert(!recorder.saved);
});
test('new physics records do not compete with v19 ghosts and preserve the old stored lap',()=>{
 const c=config(),storage=memory(),race=new RaceSession(route,c,calculate(c)),recorder=new LapRecorder(c,1600,storage);lap(race,recorder);
 const old={...recorder.best,version:5},oldKey=`apex-lap-v5-${c.track}-${c.weather}`,fresh=memory();fresh.setItem(oldKey,JSON.stringify(old));
 assert(!validRecord(old));assert.equal(readRecord(fresh,c),null);assert.equal(JSON.parse(fresh.getItem(oldKey)).time,old.time);assert.notEqual(recordKey(c),oldKey);
});
test('corrupt records are rejected and long samples stay bounded',()=>{
 const c=config(),storage=memory();for(const r of [{version:4,time:30,frames:[]},{version:4,time:30,sectors:[10,10,10],config:null,frames:[[0,0,0,0,0,0,0,0],[30,0,0,0,0,0,0,1600]]}]){storage.setItem(recordKey(c),JSON.stringify(r));assert.equal(readRecord(storage,c),null);}
 const rec=new LapRecorder(c,1600,storage),s=createState();for(let i=0;i<10000;i++)rec.capture(i*.1,s,0,i*.1);assert(rec.frames.length<=3600);assert(rec.interval>.1);assert(rec.frames.every((f,i)=>!i||f[0]>rec.frames[i-1][0]));
});
test('ghost interpolation follows the short yaw arc and delta compares equal distance',()=>{
 const r={time:10,frames:[[0,0,0,0,3.1,20,0,0],[10,100,10,200,-3.1,40,.2,1600]]};const p=ghostPose(r,5);assert.equal(p.x,50);assert.equal(p.y,5);assert(Math.abs(Math.abs(p.yaw)-Math.PI)<.001);assert.equal(p.speed,30);assert.equal(ghostDelta(r,6,800),1);assert.equal(ghostPose(r,11),null);
});
test('AI difficulty and wet conditions change pace while remaining on valid lanes',()=>{
 const track=createRoute('circuit');function run(difficulty,weather='dry'){const c=config({raceMode:'race',aiDifficulty:difficulty,weather,opponents:1}),race=new RaceSession(track,c,calculate(c));for(let i=0;i<600;i++)race.update(.1,{speed:0},{s:0,signed:5,road:true});assert(Number.isFinite(race.bots[0].distance));assert(Math.abs(race.bots[0].lane)<3);return race.bots[0].distance;}
 assert(run('expert')>run('rookie'));assert(run('expert','wet')<run('expert'));
});
