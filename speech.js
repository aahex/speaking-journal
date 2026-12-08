/* Google UK English male voice provided by the visitor's browser, if available. */
(function () {
  'use strict';
  let activeUtterance = null;
  let activeButton = null;
  let requestNumber = 0;

  function statusFor(button, text, isError) {
    const answer = button.closest('.answer');
    if (!answer) return;
    const el = answer.querySelector('.speech-message');
    if (!el) return;
    el.hidden = !text;
    el.textContent = text || '';
    el.classList.toggle('error', !!isError);
  }
  function resetButton(button) {
    if (!button) return;
    button.classList.remove('playing');
    button.setAttribute('aria-pressed', 'false');
    button.setAttribute('title', '朗读推荐表达');
  }
  function matchVoice(voice) {
    const name = String(voice.name || '').toLowerCase();
    const lang = String(voice.lang || '').toLowerCase().replace('_', '-');
    return lang === 'en-gb' && /google/.test(name) && /\bmale\b/.test(name) && !/\bfemale\b/.test(name);
  }
  function getVoicesWhenReady(synth) {
    const found = synth.getVoices();
    if (found.some(matchVoice)) return Promise.resolve(found);
    return new Promise(resolve => {
      let timer;
      function finish() {
        clearTimeout(timer);
        synth.removeEventListener('voiceschanged', onChange);
        resolve(synth.getVoices());
      }
      function onChange() {
        if (synth.getVoices().some(matchVoice)) finish();
      }
      synth.addEventListener('voiceschanged', onChange);
      timer = setTimeout(finish, 2500);
      onChange();
    });
  }
  async function play(button) {
    if (!('speechSynthesis' in window) || !('SpeechSynthesisUtterance' in window)) {
      statusFor(button, '当前浏览器不支持语音朗读。', true);
      return;
    }
    const synth = window.speechSynthesis;
    if (activeButton === button && (activeUtterance || synth.speaking || synth.pending)) {
      requestNumber++;
      synth.cancel();
      resetButton(activeButton);
      activeButton = null;
      activeUtterance = null;
      statusFor(button, '', false);
      return;
    }
    const id = decodeURIComponent(button.dataset.speak || '');
    const record = records.find(r => r.date + '#' + r.number === id);
    if (!record || typeof record.recommended !== 'string' || !record.recommended.trim()) {
      statusFor(button, '这道题没有可朗读的推荐表达。', true);
      return;
    }
    requestNumber++;
    const thisRequest = requestNumber;
    synth.cancel();
    resetButton(activeButton);
    activeButton = button;
    statusFor(button, '正在查找 Google 英式男声…', false);
    const voices = await getVoicesWhenReady(synth);
    if (thisRequest !== requestNumber || !button.isConnected) return;
    const voice = voices.find(matchVoice);
    if (!voice) {
      resetButton(button);
      activeButton = null;
      statusFor(button, '当前浏览器没有可用的 Google 英式男声。', true);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(record.recommended);
    utterance.voice = voice;
    utterance.lang = 'en-GB';
    utterance.rate = 1;
    activeUtterance = utterance;
    button.classList.add('playing');
    button.setAttribute('aria-pressed', 'true');
    button.setAttribute('title', '停止朗读');
    statusFor(button, '', false);
    utterance.onend = () => {
      if (thisRequest !== requestNumber) return;
      resetButton(button);
      activeButton = null;
      activeUtterance = null;
    };
    utterance.onerror = event => {
      if (thisRequest !== requestNumber) return;
      resetButton(button);
      activeButton = null;
      activeUtterance = null;
      if (event.error !== 'canceled' && event.error !== 'interrupted') {
        statusFor(button, '语音播放失败，请检查浏览器声音设置后重试。', true);
      }
    };
    try { synth.speak(utterance); } catch (_) {
      resetButton(button);
      activeButton = null;
      activeUtterance = null;
      statusFor(button, '语音播放失败，请稍后重试。', true);
    }
  }
  document.addEventListener('click', event => {
    const button = event.target.closest('[data-speak]');
    if (button) play(button);
  });
  window.addEventListener('pagehide', () => {
    requestNumber++;
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    resetButton(activeButton);
    activeButton = null;
    activeUtterance = null;
  });
})();
