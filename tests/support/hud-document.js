// Minimal instrumented DOM/canvas: count real call sites in the HUD, not FPS.
export function hudDocument(){
 const nodes=new Map(),canvases=[],counts={queries:0,text:0,html:0,properties:0,styles:0,paths:0,graph:0};
 const context=()=>new Proxy({},{get:(o,k)=>o[k]??((...args)=>{if(k==='lineTo')counts.paths++;if(k==='stroke')counts.graph++;}),set:(o,k,v)=>(o[k]=v,true)});
 function element(selector=''){
  const ctx=context(),classes=new Set(),target={selector,width:300,height:252,hidden:false,textContent:'',innerHTML:'',className:'',dataset:{light:selector.match(/data-light[=\s]+([^\]]+)/)?.[1]},getContext:()=>ctx,classList:{toggle(name,value){if(value)classes.add(name);else classes.delete(name);},contains:name=>classes.has(name)},style:new Proxy({},{set(o,k,v){counts.styles++;o[k]=v;return true;}})};
  return new Proxy(target,{set(o,k,v){if(k==='textContent')counts.text++;else if(k==='innerHTML')counts.html++;else counts.properties++;o[k]=v;return true;}});
 }
 const document={querySelector(selector){counts.queries++;if(!nodes.has(selector))nodes.set(selector,element(selector));return nodes.get(selector);},querySelectorAll(selector){if(selector==='#drag-tree [data-light]')return ['stage','amber1','amber2','amber3','green','red'].map(x=>document.querySelector('[data-light='+x+']'));return[];},createElement(){const el=element();canvases.push(el);return el;},body:{classList:{contains:()=>false}}};
 return {document,nodes,canvases,counts,resetCounts(){for(const key of Object.keys(counts))counts[key]=0;}};
}
