import {sanitizeConfig} from './config.js';

export const GARAGE_KEY='apex-garage-v1',GARAGE_LIMIT=12;
const record=value=>value&&typeof value==='object'&&!Array.isArray(value);

// Keep the on-screen collection aligned with durable storage. A rejected write
// never removes or replaces an existing design in this session.
export class GarageStore{
 constructor(storage=()=>globalThis.localStorage){
  this.storage=storage;this.deleted=null;this.builds=[];
  try{
   const saved=JSON.parse(this.storage()?.getItem(GARAGE_KEY)||'[]');
   if(Array.isArray(saved))this.builds=saved.filter(b=>record(b)&&record(b.config)).slice(0,GARAGE_LIMIT).map((b,i)=>({id:typeof b.id==='string'?b.id:'legacy-'+i,config:sanitizeConfig(b.config),saved:Number.isFinite(b.saved)?b.saved:0}));
  }catch{}
 }
 commit(next){
  try{const storage=this.storage();if(!storage?.setItem)throw Error('Storage unavailable');storage.setItem(GARAGE_KEY,JSON.stringify(next));}
  catch{return{ok:false,reason:'storage'};}
  this.builds=next;return{ok:true};
 }
 save(input,stamp=Date.now()){
  const config=sanitizeConfig(input),same=this.builds.findIndex(b=>b.config.name===config.name);
  if(same<0&&this.builds.length>=GARAGE_LIMIT)return{ok:false,reason:'full'};
  const id=same>=0?this.builds[same].id:globalThis.crypto?.randomUUID?.()||String(stamp),item={id,config,saved:stamp},next=this.builds.slice();
  if(same>=0)next[same]=item;else next.unshift(item);
  return this.commit(next);
 }
 remove(id){
  const index=this.builds.findIndex(b=>b.id===id);if(index<0)return{ok:false,reason:'missing'};
  const item=this.builds[index],result=this.commit(this.builds.filter((_,i)=>i!==index));
  if(result.ok)this.deleted={item,index};return result;
 }
 restore(){
  if(!this.deleted)return{ok:false,reason:'missing'};
  if(this.builds.length>=GARAGE_LIMIT)return{ok:false,reason:'full'};
  const {item,index}=this.deleted;
  if(this.builds.some(b=>b.id===item.id||b.config.name===item.config.name))return{ok:false,reason:'duplicate'};
  const next=this.builds.slice();next.splice(Math.min(index,next.length),0,item);const result=this.commit(next);
  if(result.ok)this.deleted=null;return result;
 }
}
