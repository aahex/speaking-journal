(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ChunksModel=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
function clean(value){if(typeof value!=='string')return '';return value.normalize('NFKC').replace(/[‘’]/g,"'").replace(/\s+/gu,' ').trim().replace(/^[\p{P}\p{S}\s]+|[\p{P}\p{S}\s]+$/gu,'').trim()}
function key(value){return clean(value).toLocaleLowerCase('en-GB')}
function valid(value){let text=clean(value);return !!text&&text.length<=200&&/[\p{L}\p{N}]/u.test(text)}
function word(c){return !!c&&/[\p{L}\p{N}\p{M}'’]/u.test(c)}
function contains(sentence,phrase){const hay=String(sentence||'').normalize('NFKC').replace(/[‘’]/g,"'").replace(/\s+/gu,' ').toLocaleLowerCase('en-GB'),needle=key(phrase);if(!needle)return false;let at=-1;while((at=hay.indexOf(needle,at+1))!==-1){const before=at?Array.from(hay.slice(0,at)).at(-1):'',after=Array.from(hay.slice(at+needle.length))[0]||'';if((!word(needle[0])||!word(before))&&(!word(Array.from(needle).at(-1))||!word(after)))return true}return false}
function merge(existing,incoming){if(!Array.isArray(existing)||!Array.isArray(incoming))throw Error('表达块数据格式无效');let out=existing.slice(),seen=new Set(existing.map(key));for(const item of incoming){if(!valid(item))throw Error('表达块必须是 1–200 个字符的文字');let value=clean(item),k=key(value);if(!seen.has(k)){out.push(value);seen.add(k)}}return out}
function matches(records,phrase){return records.filter(r=>contains(r.recommended,phrase)).sort((a,b)=>b.number-a.number||b.date.localeCompare(a.date))}
return {clean,key,valid,contains,merge,matches};});
