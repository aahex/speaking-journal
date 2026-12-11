/* Read-only analysis of the journal's existing records. */
const JournalDashboard = (() => {
  const judged = new Set(['正确', '部分正确', '不正确']);
  const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, ch => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]));
  let period = 'all';

  function dayKey(date) {
    return `${date.getFullYear()}-${String(date.getMonth()+1).padStart(2,'0')}-${String(date.getDate()).padStart(2,'0')}`;
  }

  function model(input, range = 'all', today = new Date()) {
    const todayKey = dayKey(today);
    const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    if (range !== 'all') start.setDate(start.getDate() - (Number(range) - 1));
    const startKey = range === 'all' ? '' : dayKey(start);
    const items = input.filter(r => r && typeof r.date === 'string' && (!startKey || (r.date >= startKey && r.date <= todayKey)));
    const known = items.filter(r => r.help === '独立回答' && judged.has(r.result));
    const summary = type => {
      const eligible = known.filter(r => r.type === type);
      const correct = eligible.filter(r => r.result === '正确').length;
      return { correct, total: eligible.length, percent: eligible.length ? Math.round(correct / eligible.length * 100) : null };
    };
    const counts = new Map();
    items.forEach(r => [...new Set(Array.isArray(r.categories) ? r.categories : [])].forEach(c => counts.set(c,(counts.get(c)||0)+1)));
    const categoryCounts = [...counts].sort((a,b) => b[1]-a[1] || a[0].localeCompare(b[0], 'zh-CN'));
    const dates = [...new Set(items.map(r => r.date).filter(Boolean))].sort();
    const daily = dates.slice(-14).map(date => {
      const rows = items.filter(r => r.date === date);
      const stats = type => {
        const answers = rows.filter(r => r.type === type && r.help === '独立回答' && judged.has(r.result));
        const correct = answers.filter(r => r.result === '正确').length;
        return {correct, total: answers.length, percent: answers.length ? Math.round(correct / answers.length * 100) : null};
      };
      return { date, count: rows.length, new: stats('新题'), review: stats('复习题') };
    });
    return {items, dates, daily, new:summary('新题'), review:summary('复习题'), categoryCounts,
      unclassified:items.filter(r => !Array.isArray(r.categories) || !r.categories.length).length,
      excluded:items.length-known.length,
      unknownExpression:items.filter(r=>r.expression_status==='不认识这个表达').length,
      retrievalExpression:items.filter(r=>r.expression_status==='认识但没及时想起').length};
  }

  function rateStat(title, x) {
    return `<div class="insight-rate"><span>${title}</span><strong>${x.percent === null ? '—' : x.percent+'%'}</strong><small>首次独立正确 ${x.correct} / ${x.total} 题</small></div>`;
  }

  function ratesChart(daily) {
    if (!daily.length) return '<p class="insight-empty">这个时间范围内还没有练习记录。</p>';
    const row = (x,type) => {
      const n=x[type];
      return `<div class="insight-track ${type}" aria-label="${type==='new'?'新题':'复习题'}：${n.percent===null?'无可统计记录':`${n.correct}/${n.total}，${n.percent}%`}"><i style="width:${n.percent===null?0:n.percent}%"></i><span>${n.percent===null?'—':`${n.percent}% · ${n.correct}/${n.total}`}</span></div>`;
    };
    return `<div class="insight-daily-head"><span>日期 / 题数</span><span>新题正确率</span><span>复习题正确率</span></div><div class="insight-daily">${daily.map(d=>`<div class="insight-day"><span class="insight-day-label"><b>${escapeHTML(d.date)}</b><small>${d.count} 题</small></span>${row(d,'new')}${row(d,'review')}</div>`).join('')}</div><p class="insight-note">仅显示最近 14 个有记录的日期；横条代表首次独立正确率。“—”表示没有符合条件的数据。</p>`;
  }

  function categoryChart(m) {
    if (!m.categoryCounts.length) return '<p class="insight-empty">这个时间范围内没有已标记的错误分类。</p>';
    const max = m.categoryCounts[0][1];
    return m.categoryCounts.map(([name,count])=>`<button type="button" class="insight-category" data-insight-category="${escapeHTML(name)}" aria-label="查看${escapeHTML(name)}的全部记录，当前范围内${count}题"><span>${escapeHTML(name)}</span><span class="insight-category-track"><i style="width:${count/max*100}%"></i></span><b>${count}</b></button>`).join('');
  }

  function render(m) {
    const periodText = period==='all'?'全部记录':`近 ${period} 天`;
    const n=m.items.length;
    let focus = '导入练习记录后，这里会根据已记录的结果和错误分类生成提示。';
    if (n && m.categoryCounts.length) focus = `已标记最多的是「${escapeHTML(m.categoryCounts[0][0])}」，涉及 ${m.categoryCounts[0][1]} 条记录。可以打开这些题目回看具体知识点。`;
    else if (n) focus = '已有练习记录，但当前范围内没有错误分类，暂时无法识别需要优先回看的类型。';
    const periodButtons = [['all','全部'],['7','近 7 天'],['30','近 30 天']].map(([key,label])=>`<button type="button" data-insight-period="${key}" aria-pressed="${period===key}">${label}</button>`).join('');
    return `<section class="insight-dashboard" aria-label="练习分析">
      <div class="insight-header"><div><h2>练习分析</h2><p>根据已保存的练习记录生成</p></div><div class="insight-period" aria-label="分析时间范围">${periodButtons}</div></div>
      <div class="insight-summary"><div class="insight-summary-copy"><span class="insight-kicker">${periodText} · ${n} 条记录</span><h3>本阶段的复习线索</h3><p>${focus}</p></div><div class="insight-rates">${rateStat('新题',m.new)}${rateStat('复习题',m.review)}</div></div>
      <div class="insight-panels"><section class="insight-panel"><div class="insight-panel-head"><div><h3>每日首次独立表现</h3><p>分开观察新题与复习题</p></div></div>${ratesChart(m.daily)}</section><section class="insight-panel"><div class="insight-panel-head"><div><h3>错误类型分布</h3><p>点击分类查看该类别的全部记录</p></div></div>${categoryChart(m)}<p class="insight-note">分类允许重叠；${m.unclassified} 条未标记分类，不能视作没有错误。</p></section></div>
      <div class="insight-bottom"><span>表达情况：不认识 ${m.unknownExpression} 条 · 认识但未及时想起 ${m.retrievalExpression} 条</span><span>${m.excluded} 条未纳入正确率（非独立或结果未记录）</span></div>
      <p class="insight-method">正确率 = 首次独立回答正确的题数 ÷ 首次独立回答且结果已记录的题数；部分正确单独记录，不计为完全正确。复述不计入。</p>
    </section>`;
  }

  function mount(records, openCategory) {
    const layout = document.querySelector('.overview-layout');
    if (!layout) return;
    let root = document.getElementById('journalInsights');
    if (!root) { root = document.createElement('div'); root.id = 'journalInsights'; layout.before(root); }
    root.innerHTML = render(model(records,period));
    root.querySelectorAll('[data-insight-period]').forEach(b => b.addEventListener('click', () => {period=b.dataset.insightPeriod;mount(records,openCategory)}));
    root.querySelectorAll('[data-insight-category]').forEach(b => b.addEventListener('click', () => openCategory(b.dataset.insightCategory)));
  }
  return {model, mount};
})();
if (typeof module !== 'undefined') module.exports = JournalDashboard;
