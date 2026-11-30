import * as THREE from 'three';
import {carbonTexture,microTexture,surfaceTextures} from './materials.js';
export function createCarMaterials(c,low){
 const std=(color,metalness=.2,roughness=.5,extra={})=>new THREE.MeshStandardMaterial({color,metalness,roughness,side:THREE.DoubleSide,...extra});
 const carbon=carbonTexture(),micro=low?null:microTexture();
 const paint=new THREE.MeshPhysicalMaterial({color:c.finish==='carbon'?'#a2a7aa':c.color,metalness:c.finish==='metallic'?.62:c.finish==='carbon'?.45:.24,roughness:c.finish==='matte'?.78:.27,clearcoat:c.finish==='matte'?0:1,clearcoatRoughness:.12,side:THREE.DoubleSide,map:c.finish==='carbon'?carbon:null,roughnessMap:c.finish==='carbon'?null:micro});
 if(c.finish==='pearl'){paint.iridescence=.42;paint.iridescenceIOR=1.33;paint.roughness=.22;}
 const m={paint,display:std('#132d39',.1,.18,{emissive:'#24586a',emissiveIntensity:.4}),opticGlass:std('#b9d3dd',.08,.08,{transparent:true,opacity:.18,depthWrite:false}),redGlass:std('#b51a28',.12,.12,{transparent:true,opacity:.24,depthWrite:false}),carbon:std('#757d83',.4,.36,{map:carbon}),trim:std(c.trimMaterial==='aluminum'?'#b5bec3':c.trimMaterial==='black'?'#11171b':'#727a83',.7,.32,{map:c.trimMaterial==='carbon'?carbon:null}),dark:std('#12191e',.1,.7),seal:std('#0b1013',0,.96),rubber:std('#15191c',0,.94),tread:std('#0a0d0f',0,.98),sidewall:std('#343a3d',0,.86),cast:std('#96a3ab',.72,.57,{roughnessMap:micro,bumpMap:micro,bumpScale:.0006}),weld:std('#6b6975',.8,.37),copper:std('#bf8356',.86,.32),fuelRail:std('#557c8d',.78,.32),chrome:std('#c1cbd0',.93,.23),darkMetal:std('#39454d',.83,.32),wheel:std(c.wheelColor,.86,.27),disc:std(c.brakeMaterial==='steel'?'#a0a6a8':c.brakeMaterial==='carbon'?'#363a3e':'#777d80',.72,.46),caliper:std(c.caliperColor,.5,.33),camCover:std(c.caliperColor,.55,.37),exhaust:std('#9a8d7c',.88,.31),coupler:std('#3b5777',.1,.65),hose:std('#24292a',0,.85),spring:std('#c8b064',.65,.3),damper:std('#996e3f',.65,.36),upholstery:std('#41484d',0,.95,{roughnessMap:micro}),leather:std('#252c30',0,.89,{roughnessMap:micro}),stitch:std('#b2a38a',0,.9),battery:std('#346875',.6,.4),cable:std('#df7934',.05,.65),reservoir:std('#c9d2cd',.08,.55),frame:std(({steel:'#6f7b85',aluminum:'#b1bfc9',carbon:'#323c41',titanium:'#89919e',magnesium:'#a3ada9',chromoly:'#6b7983',kevlar:'#8c805d'}[c.material]),.7,.4),stripe:std(c.stripeColor,.3,.34),lamp:std('#d3eff2',.12,.2,{emissive:'#b4d7df',emissiveIntensity:1.6}),rearLamp:std('#aa161e',.2,.24,{emissive:'#ff1a18',emissiveIntensity:1.3}),amber:std('#e5a34e',.1,.25,{emissive:'#ff6d12',emissiveIntensity:.6}),lens:std('#9fb5bc',.4,.13,{transparent:true,opacity:.65,depthWrite:false}),mirror:new THREE.MeshPhysicalMaterial({color:'#a1b3bf',metalness:1,roughness:.08,side:THREE.DoubleSide}),glass:new THREE.MeshPhysicalMaterial({color:new THREE.Color('#87a6b4').multiplyScalar(1-c.windowTint/160),metalness:.27,roughness:.11,clearcoat:1,transparent:true,opacity:.24+c.windowTint*.005,depthWrite:false,side:THREE.DoubleSide})};
 m.belt=std(c.beltColor||'#bd4d36',0,.96);
 const detail=low?{}:surfaceTextures();
 const textures={carbon,micro,...detail};applyMaterialConfig(m,textures,c);
 return{m,textures};
}

export function applyMaterialConfig(m,t,c){
 const texture=(mat,key,value)=>{if(mat[key]!==value){const structural=!!mat[key]!==!!value;mat[key]=value;if(structural)mat.needsUpdate=true;}};
 m.paint.color.set(c.finish==='carbon'?'#a2a7aa':c.color);m.paint.metalness=c.finish==='metallic'?.62:c.finish==='carbon'?.45:.24;
 m.paint.roughness=c.finish==='matte'?.78:c.finish==='pearl'?.22:.27;m.paint.clearcoat=c.finish==='matte'?0:1;m.paint.iridescence=c.finish==='pearl'?.42:0;m.paint.iridescenceIOR=1.33;
 texture(m.paint,'map',c.finish==='carbon'?t.carbon:null);texture(m.paint,'roughnessMap',c.finish==='carbon'?null:t.micro);
 texture(m.paint,'normalMap',(c.finish==='carbon'?t.weave:t.flake)||null);m.paint.normalScale.setScalar(c.finish==='carbon'?.24:.12);
 texture(m.carbon,'normalMap',t.weave||null);m.carbon.normalScale.setScalar(.24);
 m.trim.color.set(c.trimMaterial==='aluminum'?'#b5bec3':c.trimMaterial==='black'?'#11171b':'#727a83');m.trim.roughness=c.trimMaterial==='black'?.6:.32;
 texture(m.trim,'map',c.trimMaterial==='carbon'?t.carbon:null);texture(m.trim,'normalMap',(c.trimMaterial==='carbon'?t.weave:c.trimMaterial==='aluminum'?t.brushed:null)||null);m.trim.normalScale.setScalar(.2);
 for(const name of ['leather','upholstery']){texture(m[name],'normalMap',t.grain||null);m[name].normalScale.setScalar(.16);}
 for(const name of ['wheel','chrome','darkMetal']){texture(m[name],'normalMap',t.brushed||null);m[name].normalScale.setScalar(name==='chrome'?.04:.11);}
 m.upholstery.color.set(c.interiorColor||'#41484d');m.leather.color.set(c.interiorColor||'#41484d').multiplyScalar(.58);m.stitch.color.set(c.stitchColor||'#b2a38a');m.belt.color.set(c.beltColor||'#bd4d36');
 m.upholstery.roughness=c.upholstery==='suede'?1:.91;m.upholstery.normalScale.setScalar(c.upholstery==='suede'?.32:.16);
 m.wheel.color.set(c.wheelColor);m.caliper.color.set(c.caliperColor);m.camCover.color.set(c.caliperColor);m.stripe.color.set(c.stripeColor);
 m.disc.color.set(c.brakeMaterial==='steel'?'#a0a6a8':c.brakeMaterial==='carbon'?'#363a3e':'#777d80');m.disc.roughness=c.brakeMaterial==='steel'?.46:.63;
 m.frame.color.set(({steel:'#6f7b85',aluminum:'#b1bfc9',carbon:'#323c41',titanium:'#89919e',magnesium:'#a3ada9',chromoly:'#6b7983',kevlar:'#8c805d'})[c.material]);
 m.glass.color.set('#87a6b4').multiplyScalar(1-c.windowTint/160);m.glass.opacity=.24+c.windowTint*.005;
}
