import test from 'node:test';import assert from 'node:assert/strict';
import {DEFAULT,sanitizeConfig} from '../src/config.js';import {createState,calculate} from '../src/physics.js';import {createRoute} from '../src/tracks.js';import {RaceSession} from '../src/race.js';import {createDriveHUD} from '../src/drive-hud.js';import {hudDocument} from './support/hud-document.js';
function fixture(type='circuit'){const c=sanitizeConfig({...DEFAULT,track:type}),track=createRoute(type),s=createState(),race=new RaceSession(track,c,calculate(c));return {s,v:{config:c,track,race,mode:'drive',lap:{count:0,best:null},samples:[],cameraMode:0,renderer:{isSoftware:false},renderActive:true,fps:60}};}
test('rounding behind the start line cannot put a stationary player a whole lap ahead',()=>{
 const {s,v}=fixture();v.race.countdown=0;v.race.update(1/60,s,{s:v.track.length-.00001,road:true,signed:0});const standings=v.race.standings(),player=standings.find(x=>x.player);assert.equal(player.distance,0);assert(standings.findIndex(x=>x.player)>0);v.race.update(1/60,s,{s:1,road:true,signed:0});assert(v.race.standings().find(x=>x.player).distance<1.01);
});
test('scalar route heading exactly matches full poses including negative distance and wraparound',()=>{
 for(const type of ['circuit','monza','yas','nordschleife']){const t=createRoute(type);for(let i=-30;i<5000;i++){const d=i*t.length/1237+.173;assert.equal(t.headingAt(d),t.at(d).yaw,type);}}
});
test('heading-only AI keeps speed, passing lanes and finish order identical to full route queries',()=>{
 for(const type of ['circuit','monza','yas','nordschleife'])for(const weather of ['dry','wet']){
  const t=createRoute(type),c=sanitizeConfig({...DEFAULT,weather,opponents:7,raceLaps:1}),p=calculate(c),a=new RaceSession(t,c,p),b=new RaceSession({...t,headingAt:undefined},c,p);
  for(let i=0;i<6000;i++){const state={speed:30},nearest={s:i*.5%t.length,road:true,signed:i%80<40?1.4:-1.4};a.update(.05,state,nearest);b.update(.05,state,nearest);}assert.deepEqual(a.bots,b.bots);
 }
});
test('HUD skips hidden telemetry and unchanged markup, yet reveals current values immediately',()=>{
 const dom=hudDocument(),hud=createDriveHUD(dom.document),{s,v}=fixture();hud.render(s,v,false);assert(!dom.nodes.has('#temp'));assert(!dom.nodes.has('#telemetry-graph'));
 dom.resetCounts();for(let i=0;i<30;i++)hud.render(s,v,false);assert.equal(dom.counts.text,0);assert.equal(dom.counts.html,0);assert.equal(dom.counts.queries,0);
 s.temp=123;s.thermalStage='warning';s.speed=25;v.samples.push({time:1,speed:90,temp:123,slip:0});hud.render(s,v,false);assert.equal(dom.nodes.get('#thermal-banner').hidden,false);assert.equal(dom.nodes.get('#speed').textContent,'090');assert(!dom.nodes.has('#temp'));
 hud.render(s,v,true);assert.equal(dom.nodes.get('#temp').textContent,'123°C');assert.equal(dom.nodes.get('#telemetry-alert').hidden,false);assert(dom.nodes.has('#telemetry-graph'));
 const graph=dom.counts.graph;hud.render(s,v,true);assert.equal(dom.counts.graph,graph,'unchanged graph is not redrawn');
 s.thermalStage='normal';hud.render(s,v,true);assert.equal(dom.nodes.get('#thermal-banner').hidden,true);assert.equal(dom.nodes.get('#telemetry-alert').hidden,true);
});
test('leaderboard reuses rows through position changes and minimap invalidates damaged obstacles and new sessions',()=>{
 const dom=hudDocument(),hud=createDriveHUD(dom.document),{s,v}=fixture();hud.render(s,v);const markup=dom.nodes.get('#race-board').innerHTML;dom.resetCounts();v.race.bots[0].distance=10000;hud.render(s,v);assert.equal(dom.nodes.get('#race-name-0').textContent,'NOVA');assert.equal(dom.nodes.get('#race-board').innerHTML,markup);assert.equal(dom.counts.html,0);
 const crash=fixture('crashlab');crash.v.track.crashCourse={obstacles:[{x:0,z:0,w:2,d:2,broken:false}]};hud.render(crash.s,crash.v);const paths=dom.counts.graph;hud.render(crash.s,crash.v);assert.equal(dom.counts.graph,paths);crash.v.track.crashCourse.obstacles[0].broken=true;hud.render(crash.s,crash.v);assert.equal(dom.counts.graph,paths+1);hud.release();hud.render(crash.s,crash.v);assert.equal(dom.counts.graph,paths+2);
});
