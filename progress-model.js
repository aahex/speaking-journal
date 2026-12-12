/* Derive explainable observations from confirmed, eligible target evidence. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ProgressModel=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const bad=e=>e.outcome==='incorrect'||e.outcome==='partial';
function describe(target){
 const valid=target.valid||[],last=valid.at(-1),days=new Set(valid.map(e=>e.date));let improvement=null,relapse=null;
 if(last?.outcome==='correct'){const before=valid.findLast(e=>bad(e)&&e.date<last.date);if(before)improvement={before,after:last}}
 let firstBad=null,recovered=null;for(const e of valid){if(bad(e)){if(recovered)relapse={before:firstBad,recovered,after:e};firstBad=e;recovered=null}else if(e.outcome==='correct'&&firstBad)recovered=e}
 const insufficient=valid.length===0?'没有已确认且符合条件的首次独立表现':days.size<2?'只有 1 个练习日的有效表现':null;
 return {improvement,relapse,insufficient,last,validCount:valid.length,days:days.size};
}
function collect(targets){const groups={improved:[],relapsed:[],insufficient:[]};for(const target of targets){const observation=describe(target);if(observation.improvement)groups.improved.push({target,observation});if(observation.relapse)groups.relapsed.push({target,observation});if(observation.insufficient)groups.insufficient.push({target,observation})}return groups}
function exportProgress(targets){const groups=collect(targets),ref=e=>e?{record_id:e.record_id,date:e.date,number:e.number,outcome:e.outcome,stage:e.stage}:null;const common=({target,observation})=>({kind:target.kind,label:target.label,valid_count:observation.validCount,practice_days:observation.days});return {scope:'全部历史',improved:groups.improved.map(x=>({...common(x),before:ref(x.observation.improvement.before),after:ref(x.observation.improvement.after)})),relapsed:groups.relapsed.map(x=>({...common(x),before:ref(x.observation.relapse.before),recovered:ref(x.observation.relapse.recovered),after:ref(x.observation.relapse.after),latest:ref(x.observation.last)})),insufficient:groups.insufficient.map(x=>({...common(x),reason:x.observation.insufficient,related_records:x.target.questions}))}}
return {describe,collect,exportProgress};});
