(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.InsightsModel=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const results=['正确','部分正确','不正确'];
const ratio=(a,b)=>b?Math.round(a/b*100):null;
const validScore=r=>typeof r.score==='number'&&Number.isFinite(r.score)&&r.score>=0&&r.score<=10;
const knownResult=r=>results.includes(r.result);
// Category tags record observed errors; a missing tag is never evidence of correctness.
const issueCategories={structure:['句子结构'],grammar:['时态','句子结构','条件与假设','冠词与单复数'],collocation:['动词与介词搭配']};
function dimensionTrend(records,range={},type=''){
 const rows=records.filter(r=>r&&typeof r.date==='string'&&(!range.from||r.date>=range.from)&&(!range.to||r.date<=range.to)&&(!type||r.type===type));
 const days=new Map();
 for(const r of rows){let d=days.get(r.date);if(!d){d={date:r.date,records:0,eligible:[],scored:[],structure:[],grammar:[],collocation:[],unlabelled:0};days.set(r.date,d)}d.records++;
  if(r.help!=='独立回答'||!knownResult(r))continue;
  d.eligible.push(r);if(validScore(r))d.scored.push(r);const tags=Array.isArray(r.categories)?r.categories:[];if(!tags.length)d.unlabelled++;
  for(const [key,names] of Object.entries(issueCategories))if(names.some(name=>tags.includes(name)))d[key].push(r);
 }
 return [...days.values()].sort((a,b)=>a.date.localeCompare(b.date)).map(d=>({...d,correct:d.eligible.filter(r=>r.result==='正确'),avg:d.scored.length?d.scored.reduce((n,r)=>n+r.score,0)/d.scored.length:null}));
}
function dimensionSeries(days,metric){
 const labels={score:'表达评分',correct:'首次独立正确率',structure:'句子结构 · 已标注',grammar:'语法问题 · 已标注',collocation:'固定搭配 · 已标注'};
 if(!Object.hasOwn(labels,metric))throw Error('未知分析指标');
 const points=days.slice(-14).reverse().map(d=>({date:d.date,value:metric==='score'?d.avg:metric==='correct'?(d.eligible.length?Math.round(d.correct.length/d.eligible.length*100):null):(d.eligible.length?d[metric].length:null),sample:metric==='score'?d.scored.length:d.eligible.length}));
 const values=points.map(p=>p.value).filter(v=>v!==null);
 return {label:labels[metric],unit:metric==='score'?'分':metric==='correct'?'%':'题',max:metric==='score'?10:metric==='correct'?100:Math.max(1,...values),points};
}
function compute(records,range={}){
 const rows=records.filter(r=>r&&typeof r.date==='string'&&(!range.from||r.date>=range.from)&&(!range.to||r.date<=range.to));
 const independent=rows.filter(r=>r.help==='独立回答'&&knownResult(r));
 const correct=independent.filter(r=>r.result==='正确').length;
 const outcome=results.map(name=>({name,count:independent.filter(r=>r.result===name).length}));
 const scored=independent.filter(validScore),avg=scored.length?scored.reduce((s,r)=>s+r.score,0)/scored.length:null;
 const helps=rows.filter(r=>['独立回答','提示后回答','查看答案后回答'].includes(r.help));
 const prompted=helps.filter(r=>r.help!=='独立回答').length;
 const categories=new Map(),daily=new Map();
 for(const r of rows){
   for(const c of new Set(Array.isArray(r.categories)?r.categories:[]))if(typeof c==='string'&&c)categories.set(c,(categories.get(c)||0)+1);
   let d=daily.get(r.date);if(!d){d={date:r.date,records:0,new:0,review:0,independent:0,correct:0,newEligible:0,newCorrect:0,reviewEligible:0,reviewCorrect:0};daily.set(r.date,d)}
   d.records++;if(r.type==='新题')d.new++;else if(r.type==='复习题')d.review++;
   if(r.help==='独立回答'&&knownResult(r)){d.independent++;if(r.result==='正确')d.correct++;if(r.type==='新题'){d.newEligible++;if(r.result==='正确')d.newCorrect++}if(r.type==='复习题'){d.reviewEligible++;if(r.result==='正确')d.reviewCorrect++}}
 }
 const byType=type=>{const rs=independent.filter(r=>r.type===type),n=rs.filter(r=>r.result==='正确').length;return {correct:n,total:rs.length,percent:ratio(n,rs.length)}};
 return {rows,records:rows.length,independent:independent.length,correct,percent:ratio(correct,independent.length),outcome,scored:scored.length,avg,prompted,helpKnown:helps.length,unknownHelp:rows.length-helps.length,excluded:rows.length-independent.length,newCount:rows.filter(r=>r.type==='新题').length,reviewCount:rows.filter(r=>r.type==='复习题').length,newRate:byType('新题'),reviewRate:byType('复习题'),unclassified:rows.filter(r=>!Array.isArray(r.categories)||r.categories.length===0).length,categories:[...categories].map(([name,count])=>({name,count})).sort((a,b)=>b.count-a.count||a.name.localeCompare(b.name,'zh-CN')),daily:[...daily.values()].sort((a,b)=>a.date.localeCompare(b.date))};
}
return {compute,ratio,dimensionTrend,dimensionSeries,issueCategories};});
