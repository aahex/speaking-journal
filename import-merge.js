/* Prepare an atomic, reviewable import without changing existing records. */
(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./adaptive-core.js'):root.AdaptiveCore);if(typeof module==='object'&&module.exports)module.exports=api;else root.ImportMerge=api})(typeof globalThis!=='undefined'?globalThis:this,function(A){
'use strict';
// Same-target labels already match by normalized identity; spelling/case and provenance are metadata.
const ignored=new Set(['confirmed','source_fingerprint','source','kind','label']);
function evidenceComparable(x){const comparable=Object.fromEntries(Object.entries(x).filter(([k])=>!ignored.has(k)));comparable.context=typeof comparable.context==='string'?comparable.context.trim():'';return comparable}
function fieldsChanged(a,b,ignoredFields=new Set()){return [...new Set([...Object.keys(a),...Object.keys(b)])].filter(k=>!ignoredFields.has(k)&&A.stable(a[k])!==A.stable(b[k]));}
function plan(existing,incoming,updates,options={}){
 const rows=existing.slice(),index=new Map(rows.map((r,i)=>[A.id(r),i])),seen=new Set(),recordConflicts=[],evidenceConflicts=[],batches=[];let addedRecords=0,identicalRecords=0,updatedRecords=0,addedEvidence=0,updatedEvidence=0,metadataOnly=0,identicalEvidence=0,addedFirst=0,addedRepeat=0;
 for(const original of incoming){const id=A.id(original);if(seen.has(id))throw Error(`导入记录 ${id} 重复`);seen.add(id);const {analysis_evidence,...plain}=original;let pos=index.get(id),fingerprint=A.fingerprint(original);
  if(pos===undefined){pos=rows.length;index.set(id,pos);rows.push(plain);addedRecords++}
  else {const old=rows[pos],changes=Object.keys(plain).filter(k=>A.stable(old[k])!==A.stable(plain[k]));if(changes.length){recordConflicts.push({id,fields:changes,old,incoming:plain});if(options.applyRecords){let merged={...old,...plain};if(Array.isArray(old.analysis_evidence))merged.analysis_evidence=old.analysis_evidence.map(x=>({...x,source_fingerprint:x.source_fingerprint||A.fingerprint(old)}));rows[pos]=merged;updatedRecords++}}else identicalRecords++}
  if(analysis_evidence!==undefined)batches.push({id,evidence:analysis_evidence,fingerprint});
 }
 const updateSeen=new Set();for(const u of updates){if(!u||typeof u.date!=='string'||!Number.isInteger(Number(u.number)))throw Error('分析证据缺少有效日期或题号');const id=`${u.date}#${Number(u.number)}`;if(!index.has(id))throw Error(`分析证据 ${id} 找不到对应日期和题号`);if(updateSeen.has(id))throw Error(`分析证据 ${id} 重复`);updateSeen.add(id);batches.push({id,evidence:u.analysis_evidence})}
 for(const batch of batches){let pos=index.get(batch.id),row=rows[pos],items=(row.analysis_evidence||[]).slice();let incomingEvidence=A.normalizeEvidenceForRecord({analysis_evidence:batch.evidence}),firstSeen=new Map(),consumed=new Set();
  for(let x of incomingEvidence){const target=A.targetId(x),isFirst=x.stage==='first_independent',comparable=evidenceComparable(x),signature=A.stable(comparable);
   if(isFirst&&firstSeen.has(target)&&firstSeen.get(target)!==signature)throw Error(`分析证据 ${batch.id} 中“${x.label}”的首次独立结果存在不一致，请先核对`);
   if(isFirst)firstSeen.set(target,signature);
   x={...x,source_fingerprint:x.source_fingerprint||batch.fingerprint||A.fingerprint(row)};
   const exact=items.findIndex((y,i)=>A.targetId(y)===target&&A.stable(evidenceComparable(y))===signature&&(isFirst||!consumed.has(i)));
   if(exact>=0){if(!isFirst)consumed.add(exact);if(items[exact].source!==x.source)metadataOnly++;else identicalEvidence++;continue}
   // Only one first independent result can exist for a target in one question. Repeats and repairs may contain several distinct attempts.
   const j=isFirst?items.findIndex(y=>A.targetId(y)===target&&y.stage==='first_independent'):-1;
   if(j<0){items.push(x);if(!isFirst)consumed.add(items.length-1);addedEvidence++;if(isFirst)addedFirst++;else if(x.stage==='repeat')addedRepeat++;continue}
   const prior=items[j],fields=fieldsChanged(evidenceComparable(prior),comparable);
   evidenceConflicts.push({id:batch.id,label:x.label,kind:x.kind,fields,old:prior,incoming:x});
   if(options.applyEvidence){items[j]={...x,confirmed:false};updatedEvidence++}
  }
  rows[pos]={...row,analysis_evidence:items};
 }
 return {records:rows,recordConflicts,evidenceConflicts,addedRecords,identicalRecords,updatedRecords,addedEvidence,updatedEvidence,metadataOnly,identicalEvidence,addedFirst,addedRepeat};
}
return {plan,evidenceComparable};});
