(function () {
  const { apiRequest, createEl, clearEl, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { setInterfaceLanguage } = window.LingoI18n;
  const { loadVoices, stop: stopSpeech, isSynthesisSupported } = window.LingoSpeech;

  const appState = {
    config: null,
    profile: null,
    progress: null,
    health: null,
    currentRoute: 'dashboard',
    async refreshProfileOnly() {
      const res = await apiRequest(`/api/profile?localDate=${getLocalDateStr()}`);
      this.profile = res.profile;
      updateTopbar(this);
    },
    async refreshAll() {
      const [profRes, progRes] = await Promise.all([
        apiRequest(`/api/profile?localDate=${getLocalDateStr()}`),
        apiRequest(`/api/progress?localDate=${getLocalDateStr()}`)
      ]);
      this.profile = profRes.profile;
      this.progress = progRes;
      document.documentElement.setAttribute('data-theme', this.profile.theme || 'light');
      setInterfaceLanguage(this.profile.interfaceLanguage || 'en');
      updateTopbar(this);
    },
    navigate(route, options = {}) {
      this.currentRoute = route;
      document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-route') === route);
      });
      closeMobileMenu();

      // Stop any in-progress speech when navigating away
      stopSpeech();

      const container = document.getElementById('page-content');
      if (route === 'dashboard') {
        window.LingoDashboard.renderDashboard(container, this);
      } else if (route === 'learn') {
        window.LingoLessons.renderLearnHub(container, this, options);
      } else if (route === 'tutor') {
        window.LingoTutor.renderTutor(container, this);
      } else if (route === 'pronunciation') {
        window.LingoPronunciation.renderPronunciationLab(container, this);
      } else if (route === 'progress') {
        window.LingoProgress.renderProgress(container, this);
      } else if (route === 'profile') {
        window.LingoProfile.renderProfile(container, this);
      } else if (route === 'settings') {
        window.LingoSettings.renderSettings(container, this);
      }
    },
    openDiagnosticsModal() {
      openDiagnosticsModal(this);
    }
  };

  function updateTopbar(state) {
    if (!state.profile || !state.config) return;
    const langObj = state.config.languages.find((l) => l.code === state.profile.targetLanguage);
    document.getElementById('topbar-flag').textContent = langObj?.flag || '🌐';
    document.getElementById('topbar-target-lang').textContent = langObj?.name || state.profile.targetLanguage;
    document.getElementById('topbar-cefr').textContent = state.profile.proficiencyLevel;
    document.getElementById('topbar-hearts').textContent = String(state.profile.hearts);
    document.getElementById('topbar-streak').textContent = String(state.profile.currentStreak);
    document.getElementById('topbar-xp').textContent = String(state.profile.totalXp);
  }

  async function refreshHealthIndicator() {
  const dot = document.getElementById('ai-status-dot');
  const txt = document.getElementById('ai-status-text');

  try {
    const h = await apiRequest('/api/health');
    appState.health = h;
    dot.className = 'status-dot';

    if (h.aiServiceConfigured) {
      dot.classList.add('ok');
      txt.textContent = `AI: ${h.configuredModel}`;
    } else {
      dot.classList.add('warn');
      txt.textContent = 'Ollama Not Ready';
    }
  } catch {
    dot.className = 'status-dot err';
    txt.textContent = 'Server Offline';
  }
}

  function openFeedbackModal() {
    const modalRoot = document.getElementById('modal-root');
    clearEl(modalRoot);
    modalRoot.classList.remove('hidden');
    const close = () => modalRoot.classList.add('hidden');

    const card = createEl('div', { className: 'modal-card' }, [
      createEl('div', { className: 'modal-header' }, [
        createEl('h3', { style: 'margin:0', text: '💬 Send Feedback' }),
        createEl('button', { type: 'button', className: 'icon-btn', text: '✕', onClick: close })
      ]),
      window.LingoSettings.buildFeedbackForm(appState.config)
    ]);
    modalRoot.appendChild(card);
  }


async function openDiagnosticsModal(state) {
  const modalRoot = document.getElementById('modal-root');
  clearEl(modalRoot);
  modalRoot.classList.remove('hidden');
  const close = () => modalRoot.classList.add('hidden');

  const resultBox = createEl('div', {
    className: 'alert alert-info',
    text: 'Checking Ollama connection and model configuration...'
  });

  const card = createEl('div', { className: 'modal-card' }, [
    createEl('div', { className: 'modal-header' }, [
      createEl('h3', {
        style: 'margin:0',
        text: 'LingoAI System Diagnostics'
      }),
      createEl('button', {
        type: 'button',
        className: 'icon-btn',
        text: '×',
        onClick: close
      })
    ]),
    resultBox
  ]);

  const testLiveBtn = createEl('button', {
    type: 'button',
    className: 'btn btn-primary',
    text: 'Test Ollama Connection',
    onClick: async () => {
      testLiveBtn.disabled = true;
      testLiveBtn.textContent = 'Testing Ollama...';

      try {
        const res = await fetch('/api/diagnostics', { method: 'POST' });
        const data = await res.json();

        clearEl(resultBox);
        resultBox.className = `alert ${data.ok ? 'alert-success' : 'alert-error'}`;

        resultBox.appendChild(createEl('div', {}, [
          createEl('strong', {
            text: data.ok
              ? 'Ollama connection successful!'
              : 'Ollama connection failed.'
          }),
          createEl('pre', {
            text: JSON.stringify(data, null, 2),
            style: 'white-space:pre-wrap;overflow-wrap:anywhere;'
          })
        ]));
      } catch (err) {
        clearEl(resultBox);
        resultBox.className = 'alert alert-error';
        resultBox.textContent = formatApiErrorMessage(err);
      } finally {
        testLiveBtn.disabled = false;
        testLiveBtn.textContent = 'Test Ollama Connection';
      }
    }
  });

  card.appendChild(createEl('div', {
    style: 'display:flex;justify-content:flex-end;gap:10px'
  }, [
    testLiveBtn,
    createEl('button', {
      type: 'button',
      className: 'btn btn-outline',
      text: 'Close',
      onClick: close
    })
  ]));

  modalRoot.appendChild(card);

  try {
    const h = await apiRequest('/api/health');
    state.health = h;

    clearEl(resultBox);
    resultBox.className = `alert ${h.aiServiceConfigured ? 'alert-info' : 'alert-warning'}`;

    resultBox.appendChild(createEl('div', {}, [
      createEl('strong', {
        text: `Server v${h.version} is online.`
      }),
      createEl('div', {
        text: `AI Provider: ${h.provider || 'Ollama'}`
      }),
      createEl('div', {
        text: `Ollama Model: ${h.configuredModel || 'Not configured'}`
      }),
      createEl('small', {
        className: 'muted-text',
        text: 'Click "Test Ollama Connection" to verify the local AI service and model.'
      })
    ]));
  } catch (err) {
    clearEl(resultBox);
    resultBox.className = 'alert alert-error';
    resultBox.textContent = formatApiErrorMessage(err);
  }
}


  function openMobileMenu() {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebar-backdrop').classList.remove('hidden');
  }

  function closeMobileMenu() {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebar-backdrop').classList.add('hidden');
  }

  function bindGlobalEvents() {
    document.querySelectorAll('.nav-item, .bottom-nav-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const route = btn.getAttribute('data-route');
        if (route) appState.navigate(route);
      });
    });

    document.getElementById('mobile-menu-open').addEventListener('click', openMobileMenu);
    document.getElementById('mobile-menu-close').addEventListener('click', closeMobileMenu);
    document.getElementById('sidebar-backdrop').addEventListener('click', closeMobileMenu);
    document.getElementById('open-feedback-btn').addEventListener('click', openFeedbackModal);
    document.getElementById('ai-status-pill').addEventListener('click', () => openDiagnosticsModal(appState));

    document.getElementById('modal-root').addEventListener('click', (e) => {
      if (e.target.id === 'modal-root') {
        e.target.classList.add('hidden');
      }
    });
  }

  async function init() {
    bindGlobalEvents();

    // Pre-load browser voices (async in Chrome) so they are ready when first used
    if (isSynthesisSupported()) {
      loadVoices().then((voices) => {
        const pill = document.getElementById('topbar-tts-pill');
        const icon = document.getElementById('topbar-tts-icon');
        const label = document.getElementById('topbar-tts-text');
        if (pill && icon && label) {
          pill.style.display = '';
          const offline = voices.filter((v) => v.localService).length;
          if (voices.length === 0) {
            icon.textContent = '🔇';
            label.textContent = 'No TTS';
            pill.title = 'No text-to-speech voices found in this browser';
          } else {
            icon.textContent = '🔊';
            label.textContent = `${offline || voices.length} voices`;
            pill.title = `${voices.length} TTS voice(s) available (${offline} offline)`;
          }
        }
        if (voices.length === 0) {
          console.warn('[LingoAI] No speech synthesis voices available in this browser.');
        } else {
          console.info(`[LingoAI] ${voices.length} TTS voice(s) loaded (${voices.filter((v) => v.localService).length} offline).`);
        }
      }).catch(() => {});
    }

    try {
      const [configRes, profileRes] = await Promise.all([
        apiRequest('/api/config'),
        apiRequest(`/api/profile?localDate=${getLocalDateStr()}`)
      ]);
      appState.config = configRes;
      appState.profile = profileRes.profile;
      document.documentElement.setAttribute('data-theme', appState.profile.theme || 'light');
      setInterfaceLanguage(appState.profile.interfaceLanguage || 'en');

      if (!appState.profile.onboardingCompleted) {
        document.getElementById('onboarding-view').classList.remove('hidden');
        document.getElementById('app-shell').classList.add('hidden');
        window.LingoOnboarding.renderOnboarding(appState, async (savedProfile) => {
          appState.profile = savedProfile;
          document.getElementById('onboarding-view').classList.add('hidden');
          document.getElementById('app-shell').classList.remove('hidden');
          await appState.refreshAll();
          await refreshHealthIndicator();
          appState.navigate('dashboard');
        });
      } else {
        document.getElementById('onboarding-view').classList.add('hidden');
        document.getElementById('app-shell').classList.remove('hidden');
        await appState.refreshAll();
        await refreshHealthIndicator();
        appState.navigate('dashboard');
      }
    } catch (err) {
      showToast(formatApiErrorMessage(err), 'error');
      const onb = document.getElementById('onboarding-view');
      onb.classList.remove('hidden');
      const card = document.getElementById('onboarding-card');
      clearEl(card);
      card.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
