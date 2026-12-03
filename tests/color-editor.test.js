import test from 'node:test';import assert from 'node:assert/strict';
import {hexToRgb,rgbToHex} from '../src/color-editor.js';
import {DEFAULT,CATEGORIES,sanitizeConfig} from '../src/config.js';
test('RGB represents black, white and mixed channel values exactly',()=>{
 for(const [hex,rgb]of [['#000000',[0,0,0]],['#ffffff',[255,255,255]],['#00ff80',[0,255,128]],['#193aef',[25,58,239]]]){assert.deepEqual(hexToRgb(hex.toUpperCase()),rgb);assert.equal(rgbToHex(rgb),hex);}
});
test('RGB clamps and rounds channels but never turns an unfinished edit into black',()=>{
 assert.equal(rgbToHex(['300','-1','127.6']),'#ff0080');
 for(const values of [['',0,0],[' ',20,30],[null,20,30],[undefined,20,30],['e',20,30],[Infinity,0,0],[0,0],[0,0,0,1]])assert.equal(rgbToHex(values),null);
 for(const hex of ['#fff','#1234567','#zz0000','ff0000'])assert.equal(hexToRgb(hex),null);
});
test('every color setting round-trips through config save/import without changing other paint settings',()=>{
 for(const field of CATEGORIES.flatMap(c=>c.fields).filter(f=>f.type==='color')){
  const before=sanitizeConfig({...DEFAULT,[field.key]:rgbToHex([17,129,254])});
  const loaded=sanitizeConfig(JSON.parse(JSON.stringify(before)));
  assert.deepEqual(loaded,before);assert.deepEqual(hexToRgb(loaded[field.key]),[17,129,254],field.key);
 }
});
