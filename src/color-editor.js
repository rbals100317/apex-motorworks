export function hexToRgb(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return null;
 return [1,3,5].map(start=>parseInt(hex.slice(start,start+2),16));
}
export function normalizeHex(value){
 const raw=String(value).trim().replace(/^#/,'');
 if(!/^(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(raw))return null;
 return '#'+(raw.length===3?[...raw].map(c=>c+c).join(''):raw).toLowerCase();
}
export function rgbToHex(channels){
 if(channels.length!==3||channels.some(v=>v===null||String(v).trim()===''||!Number.isFinite(Number(v))))return null;
 return '#'+channels.map(v=>Math.max(0,Math.min(255,Math.round(Number(v)))).toString(16).padStart(2,'0')).join('');
}
export function colorEditorHTML(field,value){
 const {key,label}=field,rgb=hexToRgb(value),palette=key==='color'?['#ef6637','#e6e9e8','#233a4d','#b4cf53','#962c3c']:['#252b30','#e9ecef','#b79a62','#e64f31'];
 return `<div class="color-editor" data-color-editor="${key}"><div class="color-options"><input id="field-${key}" data-field="${key}" type="color" value="${value}" aria-label="${label}"><input class="hex" type="text" maxlength="7" value="${value.toUpperCase()}" data-hex-field="${key}" aria-label="${label} HEX" aria-describedby="rgb-hint-${key}" spellcheck="false" autocomplete="off">${palette.map(color=>`<button class="swatch" data-color="${color}" data-color-field="${key}" style="--swatch:${color}" aria-label="${color}"></button>`).join('')}</div><div class="rgb-inputs" role="group" aria-label="${label} RGB">${['R','G','B'].map((channel,i)=>`<label for="rgb-${key}-${channel}"><span>${channel}</span><input id="rgb-${key}-${channel}" type="number" inputmode="numeric" min="0" max="255" step="1" value="${rgb[i]}" data-rgb-field="${key}" data-channel="${i}" aria-label="${label} ${channel}" aria-describedby="rgb-hint-${key}"></label>`).join('')}</div><small class="rgb-hint" id="rgb-hint-${key}">RGB 0–255 · HEX #RRGGBB / #RGB · Enter로 확정</small></div>`;
}
export function readRgbEditor(container,key){return rgbToHex([...container.querySelectorAll(`[data-rgb-field="${key}"]`)].map(input=>input.value));}
export function syncColorEditor(container,key,value,{preserveActive=false}={}){
 const editor=container.querySelector(`[data-color-editor="${key}"]`);if(!editor)return;
 editor.querySelector('input[type=color]').value=value;
 const hex=editor.querySelector('.hex');if(!preserveActive||hex!==container.ownerDocument.activeElement){hex.value=value.toUpperCase();hex.removeAttribute('aria-invalid');}
 const rgb=hexToRgb(value);
 for(const input of editor.querySelectorAll('[data-channel]'))if(!preserveActive||input!==container.ownerDocument.activeElement)input.value=rgb[Number(input.dataset.channel)];
}
