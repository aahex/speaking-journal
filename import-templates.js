/* Templates are instructions and examples, not practice records. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.ImportTemplates=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
'use strict';
const evidenceRules=[
 '为明确涉及的核心表达或细分知识点逐项记录；一道题可以有多个目标，但不能因整题有错就将所有知识点判错。',
 'kind 只能是 expression 或 knowledge；label 使用具体目标名称。同一目标确属相同知识点时尽量沿用历史名称；不要因为表面相似合并不同目标。',
 'stage 表示实际回答阶段：first_independent、prompted、self_corrected、repeat 或 unknown。纠错后的复述使用 repeat，不能视为首次独立正确。',
 'outcome 只能是 correct、incorrect、partial、unknown 或 disputed。只有该目标的表现有明确依据时才标记正误；缺失或有争议分别填 unknown 或 disputed。',
 'confirmed 只在该目标、阶段及结果均有明确可靠依据且无争议时填 true；不确定、争议或待核对时填 false。不要从整题评分推测知识点结果。',
 '相同题目同一目标的首次独立阶段最多一条；不同阶段及多次真实复述可以分别记录，不要虚构复测。context 只填明确记录的具体场景，未知填空字符串。'
];
const ev={kind:'knowledge',label:'第三类条件句',outcome:'partial',stage:'first_independent',context:'职场沟通',confirmed:true};
function daily(example,allowed){return {
  使用说明:'把整个模板发到练习对话，要求根据本次真实记录生成可直接导入的 JSON。下方字段示例仅说明格式，绝不可作为真实记录导入；仅将本次真实练习写入 records。输出合法 JSON，不添加注释，不编造数据。',
  填写规则:[
   '一题一条记录；日期和题号必须与真实练习一致，日期为 YYYY-MM-DD，题号为正整数。同一天同题号只出现一次。',
   'prompt 填中文原题，first_answer 原样保留用户首次真实回答（含有意义的自纠），recommended 填已有的推荐表达；未知文字留空，不要杜撰。',
   'type 只填新题或复习题；仅在有依据时判定。若题型无法确定，先向用户核实，不要猜测。',
   'help 和 result 记录首次回答方式及首次结果。无法确定时填未记录；score 只填真实的首次评分 0–10，未知填 null。复述和纠正后的答案不计首次得分或首次正确。',
   'categories 仅填写有明确依据的错误类型，可多选，名称必须完全来自允许值；未记录或不确定填空数组，不得将空数组解释为完全正确。',
   'error_spans 只列出首次回答中明确的真实语言错误原文片段；recommended_spans 仅列相应推荐表达中的原文片段；都必须是对应原句的连续子串。不确定或仅为正确替代表达时留空数组，不把普通文字差异当错误。',
   'gap、knowledge、repeat、retests、scenario 根据真实记录填写文字，未知留空；expression_status 从允许值中选择，未知为未记录。',
   '将目标级分析证据放入每条记录的 analysis_evidence 数组。若没有可靠依据，可填写未知/待核对证据或留空数组，不要杜撰分析。'
  ],
  分析证据规则:evidenceRules,允许值:allowed,
  字段示例:{...example,analysis_evidence:[ev,{...ev,outcome:'correct',stage:'repeat'}]},
  records:[]
 }}
function analysis(){return {
 使用说明:'仅用于为已导入的练习补充目标级分析。把整个模板发到练习对话，按真实记录填入 analysis_updates，输出合法 JSON。字段示例为虚构数据，不得当作练习结果导入。',
 填写规则:['date 和 number 必须与已导入的原始记录完全一致；每道题在 analysis_updates 中仅出现一次。','分析只针对有实际记录的目标和表现；不能将复述当成首次独立答对，也不能将整题判断套给所有知识点。',...evidenceRules],
 字段示例:{date:'2026-12-01',number:1,analysis_evidence:[ev,{...ev,outcome:'correct',stage:'repeat'}]},
 analysis_updates:[]
 }}
return {daily,analysis};});
