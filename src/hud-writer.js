// HUD nodes live for the session. Avoid selector traversal and DOM mutations
// when their formatted display value has not changed.
export class HudWriter{
 constructor(document){this.document=document;this.nodes=new Map();this.values=new Map();}
 node(selector){if(!this.nodes.has(selector))this.nodes.set(selector,this.document.querySelector(selector));return this.nodes.get(selector);}
 set(selector,property,value){const key=selector+'|'+property;if(this.values.get(key)===value&&this.values.has(key))return false;this.node(selector)[property]=value;this.values.set(key,value);return true;}
 toggle(selector,name,value){const key=selector+'|class|'+name;value=!!value;if(this.values.get(key)===value&&this.values.has(key))return false;this.node(selector).classList.toggle(name,value);this.values.set(key,value);return true;}
 style(selector,property,value){const key=selector+'|style|'+property;if(this.values.get(key)===value&&this.values.has(key))return false;this.node(selector).style[property]=value;this.values.set(key,value);return true;}
}
