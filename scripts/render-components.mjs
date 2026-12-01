// Deterministic component contact sheets for geometry review (CPU, not GPU).
// Usage: node scripts/render-components.mjs /tmp/output [baseline-checkout]
import * as THREE from 'three';
import {mkdirSync,writeFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {DEFAULT,sanitizeConfig,PRESETS} from '../src/config.js';
import {SoftwareRenderer} from '../src/software-renderer.js';
import {frameVisibleModel} from '../src/inspection-framing.js';
const source=resolve(process.argv[3]?.startsWith('--')?'.':process.argv[3]||'.'),out=resolve(process.argv[2]||'/tmp/apex-components');mkdirSync(out,{recursive:true});
const {makeCar,makeInspectionCar,disposeCar,setCarView}=await import(pathToFileURL(source+'/src/car.js'));
const {isolateComponent}=await import(pathToFileURL(source+'/src/part-info.js'));
globalThis.document={createElement:()=>({getContext:()=>({createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}})})};
const formula=process.argv.includes('--formula'),cutaway=process.argv.includes('--cutaway'),exploded=process.argv.includes('--exploded');
const arg=key=>process.argv.find(a=>a.startsWith('--'+key+'='))?.split('=').slice(1).join('=');
const c={...DEFAULT,...(formula?PRESETS.find(p=>p.name==='FORMULA / R').config:{engine:'V8',hood:'louver',headlights:'matrix'})};for(const key of ['body','engine','enginePosition','powertrain','engineCover','oilFilter','turboBearing','aspiration'])if(arg(key))c[key]=arg(key);
const car=arg('category')&&makeInspectionCar?makeInspectionCar(sanitizeConfig(c),arg('category')):makeCar(sanitizeConfig(c),!process.argv.includes('--high')),scene=new THREE.Scene();scene.background=new THREE.Color('#273139');scene.add(car);
const renderer=new SoftwareRenderer();renderer.setSize(640,480);
const views=arg('ids')?arg('ids').split(',').map(id=>[id,[2,3,2]]):arg('id')?[[arg('id'),[2,3,2]]]:cutaway||exploded?[['whole',[4,4,5]],['side',[5,.7,0]],['rear',[3,3,-5]]]:formula?[['whole',[4,2,5]],['side',[5,.7,0]],['rear',[3,2,-5]],['formula-monocoque',[1,4,1]],['formula-sidepod-1',[2,1,4]],['formula-halo',[2,2,4]],['formula-front-wing',[1,3,3]]]:[['cylinder-head-0',[2,3,2]],['caliper-front-right',[4,1,2]],['damper-front-right',[3,1,3]],['front-lamp-0',[-.3,.3,3]],['bonnet-vent-0',[.2,2,1]],['mirror--1',[-2,.6,-3]],['fascia-front',[1,1,4]],['intake',[2,3,2]]];
for(const [id,baseDirection]of views){
 const direction=process.argv.includes('--underside')?[2,-3,2]:baseDirection;
 setCarView(car,{cutaway,exploded:exploded?1:0});const component=['whole','side','rear'].includes(id)?car:isolateComponent(car,id);if(!component)continue;car.updateMatrixWorld(true);
 const camera=new THREE.PerspectiveCamera(34,4/3,.001,100),target=new THREE.Vector3();camera.position.set(...direction);frameVisibleModel(camera,target,car,1.06);renderer.render(scene,camera);
 const rgb=Buffer.alloc(640*480*3);for(let i=0;i<640*480;i++)for(let c=0;c<3;c++)rgb[i*3+c]=renderer.frame.data[i*4+c];writeFileSync(out+'/'+id+'.ppm',Buffer.concat([Buffer.from('P6\n640 480\n255\n'),rgb]));
}
disposeCar(car);console.log('Rendered '+views.length+' components to '+out);
