import * as THREE from 'three';
import {precisionKit} from './precision-kit.js';
export function buildMuffler(ctx,parent,side,pos){
 const {k,m,low}=ctx,p=precisionKit(k,m,low),g=p.assembly(parent,'exhaust-muffler-'+side,'머플러 · 외피 · 공명실');g.position.set(...pos);
 const shell=p.assembly(g,'exhaust-shell-'+side,'압연 외피 · 이중 벽 · 용접 립'),caps=p.assembly(g,'exhaust-caps-'+side,'엔드 캡 · 관통 보어'),inside=p.assembly(g,'exhaust-baffles-'+side,'공명실 배플 · 중앙 관통관');
 const a=low?g:shell,b=low?g:caps;
 const skin=p.lathe(a,[[.055,-.16],[.069,-.135],[.069,.135],[.055,.16],[.052,.16],[.066,.133],[.066,-.133],[.052,-.16],[.055,-.16]],m.exhaust,[0,0,0],'z');skin.scale.x=1.32;
 for(const z of [-.157,.157]){const cap=p.annulus(b,.055,.027,.006,m.cast,[0,0,z]);cap.scale.x=1.32;}
 if(!low){p.sleeve(inside,[0,0,-.165],[0,0,.165],.026,m.darkMetal,.023);for(const z of [-.075,.035,.095]){const plate=p.annulus(inside,.064,.028,.002,m.exhaust,[0,0,z], 'z', [[.04,0,.008],[-.04,0,.008],[0,.043,.007],[0,-.043,.007]]);plate.scale.x=1.32;}}
 return g;
}
export function exhaustMarker(ctx,parent,position){
 const tip=new THREE.Object3D();tip.name='Exhaust flame origin';tip.position.set(...position);parent.add(tip);(ctx.rig.exhaustTips??=[]).push(tip);return tip;
}
