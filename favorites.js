/* 收藏只保存题目引用，练习记录仍由原有存储管理。 */
const FAVORITES_KEY = 'speaking-journal-favorites-v1';
function loadFavorites() {
  try {
    const value = JSON.parse(localStorage.getItem(FAVORITES_KEY) || '[]');
    return new Set(Array.isArray(value) ? value.filter(x => typeof x === 'string') : []);
  } catch (_) { return new Set(); }
}
let favorites = loadFavorites();
async function persistFavorites(next) {
  const previous = favorites; favorites = next;
  try { await save(); } catch (err) { favorites = previous; throw err; }
}
function favoriteId(r) { return r.date + '#' + r.number; }
function favoriteButton(r) {
  const id = encodeURIComponent(favoriteId(r)), selected = favorites.has(favoriteId(r));
  return `<button type="button" class="favorite-btn${selected?' selected':''}" data-favorite="${id}" aria-label="${selected?'取消收藏':'收藏'}第 ${e(r.number)} 题" aria-pressed="${selected}" title="${selected?'取消收藏':'收藏句子'}">${uiIcon('star')}</button>`;
}
async function setFavorite(id, selected) {
  const next = new Set(favorites);
  if (selected) next.add(id); else next.delete(id);
  await persistFavorites(next);
}
function favoriteRecords() {
  return records.filter(r => favorites.has(favoriteId(r))).sort((a,b)=>b.number-a.number||b.date.localeCompare(a.date));
}
function downloadFavoritesJSON() {
  const selected = favoriteRecords();
  download('speaking-journal-favorites.json', JSON.stringify({version:1,records:selected,favorites:selected.map(favoriteId)},null,2));
}
function downloadFavoritesCSV() {
  const safe = value => {
    let text = String(value ?? '');
    if (/^[\s\u0000-\u001f]*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g,'""') + '"';
  };
  const data = [['题号','日期','中文原句','推荐表达','首次回答','错误类型'], ...favoriteRecords().map(r=>[r.number,r.date,r.prompt,r.recommended,r.first_answer,(r.categories||[]).join('、')])];
  download('speaking-journal-favorites.csv', '\ufeff'+data.map(row=>row.map(safe).join(',')).join('\r\n'), 'text/csv;charset=utf-8');
}
function favoritesPage() {
  const list = favoriteRecords();
  app.innerHTML = uiHeading('收藏夹','star','favorite-heading') + `<div class="favorite-page-head"><div><p>把想反复练习的句子放在一起。</p><span>共 ${list.length} 句</span></div><div class="favorite-exports"><button type="button" class="btn" id="favoritesCSV" ${list.length?'':'disabled'}>导出 CSV</button><button type="button" class="btn" id="favoritesJSON" ${list.length?'':'disabled'}>导出 JSON</button></div></div><p class="favorite-help">CSV 适合查看和打印；JSON 可在「导入与备份」中恢复记录及收藏。</p><div class="favorite-list">${list.length?list.map(r=>{
    const id=encodeURIComponent(favoriteId(r));
    return `<article class="favorite-item"><div class="favorite-meta"><span class="tag id">#${e(r.number)}</span><span class="tag">${e(r.date)}</span><button type="button" class="favorite-remove" data-unfavorite="${id}" aria-label="取消收藏第 ${e(r.number)} 题">取消收藏</button></div><p class="favorite-prompt">${e(r.prompt)}</p><div class="answer"><div class="answer-label">推荐表达</div><div class="favorite-sentence">${e(r.recommended||'未记录')}${r.recommended?` <button type="button" class="speak-btn" data-speak="${id}" aria-label="朗读第 ${e(r.number)} 题推荐表达" aria-pressed="false" title="朗读推荐表达">${uiIcon('volume')}</button>`:''}</div><div class="speech-message" role="status" aria-live="polite" hidden></div></div></article>`;
  }).join(''):blank('还没有收藏的句子','在「每日记录」中点击推荐表达旁的星标，即可收藏。')}</div><p id="favoritesMessage" role="status"></p>`;
  document.getElementById('favoritesCSV').onclick=downloadFavoritesCSV;
  document.getElementById('favoritesJSON').onclick=downloadFavoritesJSON;
  document.querySelectorAll('[data-unfavorite]').forEach(button=>button.onclick=async()=>{
    try { await setFavorite(decodeURIComponent(button.dataset.unfavorite),false); favoritesPage(); }
    catch (_) { document.getElementById('favoritesMessage').textContent='收藏状态保存失败，请检查浏览器存储空间。'; }
  });
}
document.addEventListener('click', async ev=>{
  const button=ev.target.closest('[data-favorite]');
  if (!button) return;
  const id=decodeURIComponent(button.dataset.favorite), selected=!favorites.has(id);
  try {
    await setFavorite(id,selected);
    button.classList.toggle('selected',selected);
    button.setAttribute('aria-pressed',String(selected));
    const r=records.find(x=>favoriteId(x)===id);
    button.setAttribute('aria-label',`${selected?'取消收藏':'收藏'}第 ${r?.number??''} 题`);
    button.title=selected?'取消收藏':'收藏句子';
  } catch (_) { alert('收藏状态保存失败，请检查浏览器存储空间。'); }
});

