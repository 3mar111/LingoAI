/**
 * LingoSpeech — Offline TTS & Speech Recognition Engine
 * Uses only the browser's built-in Web Speech API (window.speechSynthesis).
 * No external API calls, no API key required.
 */
(function () {
  'use strict';

  // ─── Support Checks ──────────────────────────────────────────────────────────

  function isSynthesisSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window;
  }

  function isRecognitionSupported() {
    return typeof window !== 'undefined' &&
      Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
  }

  // ─── Voice Management ────────────────────────────────────────────────────────

  let _voicesReady = false;
  let _voiceReadyCallbacks = [];

  /**
   * Returns a Promise that resolves to the full voice list.
   * Handles Chrome's async voice loading via onvoiceschanged.
   */
  function loadVoices() {
    return new Promise((resolve) => {
      if (!isSynthesisSupported()) { resolve([]); return; }

      const voices = window.speechSynthesis.getVoices();
      if (voices && voices.length > 0) {
        _voicesReady = true;
        resolve(voices);
        return;
      }

      // Chrome loads voices asynchronously
      function onChanged() {
        window.speechSynthesis.onvoiceschanged = null;
        _voicesReady = true;
        const v = window.speechSynthesis.getVoices();
        _voiceReadyCallbacks.forEach((cb) => cb(v));
        _voiceReadyCallbacks = [];
        resolve(v);
      }

      _voiceReadyCallbacks.push(resolve);
      if (_voiceReadyCallbacks.length === 1) {
        window.speechSynthesis.onvoiceschanged = onChanged;
        // Fallback: some browsers don't fire onvoiceschanged
        setTimeout(() => {
          if (!_voicesReady) onChanged();
        }, 1500);
      }
    });
  }

  /**
   * Synchronous voice getter — returns the cached list or empty array.
   */
  function getVoices() {
    if (!isSynthesisSupported()) return [];
    return window.speechSynthesis.getVoices() || [];
  }

  /**
   * Returns all voices whose .lang starts with the given BCP-47 prefix.
   * e.g. 'es' matches 'es-ES', 'es-MX', 'es-US', etc.
   * Prefers local/offline voices (localService: true) first.
   * @param {string} bcp47  — BCP-47 tag, e.g. 'es-ES' or 'es' or 'zh-CN'
   */
  function getVoicesForLang(bcp47) {
    if (!bcp47) return [];
    const prefix = bcp47.split('-')[0].toLowerCase();
    const all = getVoices();

    const matches = all.filter((v) =>
      v.lang && v.lang.toLowerCase().startsWith(prefix)
    );

    // Prefer exact tag match, then same-prefix, offline first within each group
    const exactMatch = matches.filter((v) => v.lang.toLowerCase() === bcp47.toLowerCase());
    const prefixOnly = matches.filter((v) => v.lang.toLowerCase() !== bcp47.toLowerCase());

    const sort = (arr) => {
      const local = arr.filter((v) => v.localService);
      const remote = arr.filter((v) => !v.localService);
      return [...local, ...remote];
    };

    return [...sort(exactMatch), ...sort(prefixOnly)];
  }

  /**
   * Returns the single best voice for a language, or null if none found.
   * @param {string} bcp47
   * @returns {SpeechSynthesisVoice|null}
   */
  function getBestVoiceForLang(bcp47) {
    return getVoicesForLang(bcp47)[0] || null;
  }

  // ─── Playback State ──────────────────────────────────────────────────────────

  let _currentUtterance = null;
  let _stateCallbacks = [];
  let _playState = { speaking: false, paused: false };

  function _setPlayState(speaking, paused) {
    _playState = { speaking, paused };
    _stateCallbacks.forEach((cb) => {
      try { cb({ ..._playState }); } catch (_) {}
    });
  }

  function onStateChange(callback) {
    if (typeof callback === 'function') _stateCallbacks.push(callback);
  }

  function isSpeaking() {
    return isSynthesisSupported() && window.speechSynthesis.speaking;
  }

  function isPaused() {
    return isSynthesisSupported() && window.speechSynthesis.paused;
  }

  // ─── Playback Controls ───────────────────────────────────────────────────────

  function stop() {
    if (!isSynthesisSupported()) return;
    window.speechSynthesis.cancel();
    _currentUtterance = null;
    _setPlayState(false, false);
  }

  function pause() {
    if (!isSynthesisSupported() || !window.speechSynthesis.speaking) return;
    window.speechSynthesis.pause();
    _setPlayState(true, true);
  }

  function resume() {
    if (!isSynthesisSupported() || !window.speechSynthesis.paused) return;
    window.speechSynthesis.resume();
    _setPlayState(true, false);
  }

  /**
   * Speak text. Returns the SpeechSynthesisUtterance on success, or false.
   * @param {string}  text
   * @param {string}  [speechLangCode='en-US']
   * @param {number}  [rate=1.0]
   * @param {SpeechSynthesisVoice|null} [voice]  — explicit voice override
   */
  function speakText(text, speechLangCode = 'en-US', rate = 1.0, voice = null) {
    if (!isSynthesisSupported() || !text) return false;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(String(text).trim());
      utterance.lang = speechLangCode;
      utterance.rate = Math.min(Math.max(Number(rate) || 1.0, 0.1), 10);

      // Assign best available voice
      const selectedVoice = voice || getBestVoiceForLang(speechLangCode);
      if (selectedVoice) utterance.voice = selectedVoice;

      utterance.onstart = () => _setPlayState(true, false);
      utterance.onend = () => { _currentUtterance = null; _setPlayState(false, false); };
      utterance.onerror = () => { _currentUtterance = null; _setPlayState(false, false); };
      utterance.onpause = () => _setPlayState(true, true);
      utterance.onresume = () => _setPlayState(true, false);

      _currentUtterance = utterance;
      window.speechSynthesis.speak(utterance);
      return utterance;
    } catch (err) {
      console.warn('[LingoSpeech] speakText error:', err);
      return false;
    }
  }

  // ─── TTS Control UI Factory ──────────────────────────────────────────────────

  /**
   * Creates a reusable Play / Pause / Resume / Stop toolbar.
   * Returns a <div class="tts-controls"> DOM element.
   *
   * @param {string}  text            — text to speak
   * @param {string}  speechLangCode  — BCP-47 language code
   * @param {object}  [opts]
   * @param {boolean} [opts.showSlow=false]   — add a Slow button (0.65× rate)
   * @param {boolean} [opts.compact=false]    — use btn-sm buttons
   * @param {boolean} [opts.showVoiceName=false] — show detected voice name
   * @param {string}  [opts.playLabel]        — custom Play button label
   */
  function createTtsControls(text, speechLangCode, opts = {}) {
    const { showSlow = false, compact = false, showVoiceName = false, playLabel } = opts;
    const szCls = compact ? ' btn-sm' : '';

    const wrapper = document.createElement('div');
    wrapper.className = 'tts-controls';

    if (!isSynthesisSupported()) {
      const warn = document.createElement('span');
      warn.className = 'tts-unavailable';
      warn.textContent = '⚠️ Speech synthesis not available in this browser.';
      wrapper.appendChild(warn);
      return wrapper;
    }

    // Show detected voice info
    if (showVoiceName) {
      const voiceLabel = document.createElement('div');
      voiceLabel.className = 'tts-voice-label';
      const v = getBestVoiceForLang(speechLangCode);
      if (v) {
        voiceLabel.textContent = `🎙️ Voice: ${v.name} (${v.lang}${v.localService ? ' • offline' : ''})`;
      } else {
        voiceLabel.textContent = `⚠️ No voice found for language code "${speechLangCode}". Using system default.`;
        voiceLabel.style.color = 'var(--warning)';
      }
      wrapper.appendChild(voiceLabel);
    }

    // ── Buttons ──────────────────────────────────────────────────────────────
    const playBtn = document.createElement('button');
    playBtn.type = 'button';
    playBtn.className = `btn btn-primary${szCls}`;
    playBtn.textContent = playLabel || '🔊 Listen';

    const pauseBtn = document.createElement('button');
    pauseBtn.type = 'button';
    pauseBtn.className = `btn btn-outline${szCls}`;
    pauseBtn.textContent = '⏸ Pause';
    pauseBtn.disabled = true;

    const resumeBtn = document.createElement('button');
    resumeBtn.type = 'button';
    resumeBtn.className = `btn btn-outline${szCls}`;
    resumeBtn.textContent = '▶ Resume';
    resumeBtn.style.display = 'none';

    const stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = `btn btn-outline${szCls}`;
    stopBtn.textContent = '⏹ Stop';
    stopBtn.disabled = true;

    function syncButtons(state) {
      if (state.speaking && !state.paused) {
        playBtn.disabled = true;
        pauseBtn.disabled = false;
        pauseBtn.style.display = '';
        resumeBtn.style.display = 'none';
        stopBtn.disabled = false;
        wrapper.classList.add('tts-playing');
        wrapper.classList.remove('tts-paused');
      } else if (state.speaking && state.paused) {
        playBtn.disabled = true;
        pauseBtn.style.display = 'none';
        resumeBtn.style.display = '';
        stopBtn.disabled = false;
        wrapper.classList.remove('tts-playing');
        wrapper.classList.add('tts-paused');
      } else {
        playBtn.disabled = false;
        pauseBtn.disabled = true;
        pauseBtn.style.display = '';
        resumeBtn.style.display = 'none';
        stopBtn.disabled = true;
        wrapper.classList.remove('tts-playing', 'tts-paused');
      }
    }


playBtn.addEventListener('click', () => {
  console.log('[LingoSpeech] Listen clicked');
  console.log('[LingoSpeech] Text:', text);
  console.log('[LingoSpeech] Language:', speechLangCode);

  if (!text || !String(text).trim()) {
    console.error('[LingoSpeech] No text provided!');
    return;
  }

  const result = speakText(
    text,
    speechLangCode || 'en-US',
    1.0
  );

  if (!result) {
    console.error('[LingoSpeech] Speech could not start.');
    return;
  }

  console.log('[LingoSpeech] Utterance submitted.');

  syncButtons({ speaking: true, paused: false });
});


    pauseBtn.addEventListener('click', () => {
      pause();
      syncButtons({ speaking: true, paused: true });
    });

    resumeBtn.addEventListener('click', () => {
      resume();
      syncButtons({ speaking: true, paused: false });
    });

    stopBtn.addEventListener('click', () => {
      stop();
      syncButtons({ speaking: false, paused: false });
    });

    // Listen for global state changes (other controls or programmatic stops)
    onStateChange(syncButtons);

    const btnRow = document.createElement('div');
    btnRow.className = 'tts-btn-row';
    btnRow.appendChild(playBtn);
    btnRow.appendChild(pauseBtn);
    btnRow.appendChild(resumeBtn);
    btnRow.appendChild(stopBtn);

    if (showSlow) {
      const slowBtn = document.createElement('button');
      slowBtn.type = 'button';
      slowBtn.className = `btn btn-outline${szCls}`;
      slowBtn.textContent = '🐢 Slow';
      slowBtn.addEventListener('click', () => speakText(text, speechLangCode, 0.65));
      btnRow.appendChild(slowBtn);
    }

    wrapper.appendChild(btnRow);
    return wrapper;
  }

  // ─── Speech Recognition ──────────────────────────────────────────────────────

  function createSpeechRecognition(speechLangCode = 'en-US') {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec) return null;
    const rec = new SpeechRec();
    rec.lang = speechLangCode;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.continuous = false;
    return rec;
  }

  // Kick off async voice loading as soon as the script runs
  if (isSynthesisSupported()) {
    loadVoices().catch(() => {});
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  window.LingoSpeech = {
    // Support
    isSynthesisSupported,
    isRecognitionSupported,

    // Voice management
    loadVoices,
    getVoices,
    getVoicesForLang,
    getBestVoiceForLang,

    // Playback
    speakText,
    pause,
    resume,
    stop,
    isSpeaking,
    isPaused,

    // State callbacks
    onStateChange,

    // UI factory
    createTtsControls,

    // Speech recognition
    createSpeechRecognition,
  };
})();
