export function hexToRgb(hex){
 if(!/^#[0-9a-f]{6}$/i.test(hex))return null;
 return [1,3,5].map(start=>parseInt(hex.slice(start,start+2),16));
}
export function rgbToHex(channels){
 if(channels.length!==3||channels.some(v=>v===null||String(v).trim()===''||!Number.isFinite(Number(v))))return null;
 return '#'+channels.map(v=>Math.max(0,Math.min(255,Math.round(Number(v)))).toString(16).padStart(2,'0')).join('');
}
export function colorEditorHTML(field,value){
 const {key,label}=field,rgb=hexToRgb(value),palette=key==='color'?['#ef6637','#e6e9e8','#233a4d','#b4cf53','#962c3c']:['#252b30','#e9ecef','#b79a62','#e64f31'];
 return `<div class="color-editor" data-color-editor="${key}"><div class="color-options"><input id="field-${key}" data-field="${key}" type="color" value="${value}" aria-label="${label}"><span class="hex">${value.toUpperCase()}</span>${palette.map(color=>`<button class="swatch" data-color="${color}" data-color-field="${key}" style="--swatch:${color}" aria-label="${color}"></button>`).join('')}</div><div class="rgb-inputs" role="group" aria-label="${label} RGB">${['R','G','B'].map((channel,i)=>`<label for="rgb-${key}-${channel}"><span>${channel}</span><input id="rgb-${key}-${channel}" type="number" inputmode="numeric" min="0" max="255" step="1" value="${rgb[i]}" data-rgb-field="${key}" data-channel="${i}" aria-label="${label} ${channel}" aria-describedby="rgb-hint-${key}"></label>`).join('')}</div><small class="rgb-hint" id="rgb-hint-${key}">RGB · 각 채널 0–255</small></div>`;
}
export function readRgbEditor(container,key){return rgbToHex([...container.querySelectorAll(`[data-rgb-field="${key}"]`)].map(input=>input.value));}
export function syncColorEditor(container,key,value,{preserveActive=false}={}){
 const editor=container.querySelector(`[data-color-editor="${key}"]`);if(!editor)return;
 editor.querySelector('input[type=color]').value=value;editor.querySelector('.hex').textContent=value.toUpperCase();
 const rgb=hexToRgb(value);
 for(const input of editor.querySelectorAll('[data-channel]'))if(!preserveActive||input!==container.ownerDocument.activeElement)input.value=rgb[Number(input.dataset.channel)];
}
