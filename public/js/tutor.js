(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { t } = window.LingoI18n;
  const { isSynthesisSupported, createTtsControls } = window.LingoSpeech;

  async function renderTutor(container, appState) {
    clearEl(container);
    const { profile, config } = appState;

    const state = {
      targetLanguage: profile.targetLanguage,
      proficiencyLevel: profile.proficiencyLevel,
      topic: config.tutorTopics[0] || 'Introducing yourself',
      mode: config.tutorModes[0] || 'Free Conversation',
      difficulty: 'standard',
      correctionPreference: 'always',
      messages: [],
      loading: false,
      lastError: null,
      lastFailedText: ''
    };

    container.appendChild(createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: `🤖 ${t('navTutor')}` }),
        createEl('p', { className: 'muted-text', text: 'Practice natural conversations with real-time grammar corrections and level-adapted explanations.' })
      ])
    ]));

    const layout = createEl('div', { className: 'tutor-layout' });
    const setupCard = createEl('aside', { className: 'card' });
    const chatCard = createEl('section', { className: 'card chat-panel' });
    layout.appendChild(setupCard);
    layout.appendChild(chatCard);
    container.appendChild(layout);

    function buildSelect(labelText, options, currentVal, onChange) {
      const sel = createEl('select', { className: 'select' });
      options.forEach((opt) => {
        const val = typeof opt === 'string' ? opt : opt.value;
        const label = typeof opt === 'string' ? opt : opt.label;
        const optEl = createEl('option', { value: val, text: label });
        if (val === currentVal) optEl.selected = true;
        sel.appendChild(optEl);
      });
      sel.addEventListener('change', (e) => onChange(e.target.value));
      return createEl('div', { className: 'form-group' }, [
        createEl('label', { className: 'form-label', text: labelText }),
        sel
      ]);
    }

    function renderSetup() {
      clearEl(setupCard);
      setupCard.appendChild(createEl('h3', { text: 'Tutor Setup' }));

      setupCard.appendChild(buildSelect(
        'Target Language',
        config.languages.map((l) => ({ value: l.code, label: `${l.flag} ${l.name}` })),
        state.targetLanguage,
        async (val) => {
          state.targetLanguage = val;
          await loadHistory();
        }
      ));

      setupCard.appendChild(buildSelect(
        'Proficiency Level',
        config.levels.map((l) => ({ value: l.code, label: `${l.code} — ${l.label}` })),
        state.proficiencyLevel,
        (val) => { state.proficiencyLevel = val; }
      ));

      setupCard.appendChild(buildSelect(
        'Conversation Topic',
        config.tutorTopics,
        state.topic,
        (val) => { state.topic = val; }
      ));

      setupCard.appendChild(buildSelect(
        'Tutor Mode',
        config.tutorModes,
        state.mode,
        (val) => { state.mode = val; }
      ));

      setupCard.appendChild(buildSelect(
        'Difficulty',
        [
          { value: 'gentle', label: 'Gentle' },
          { value: 'standard', label: 'Standard' },
          { value: 'challenging', label: 'Challenging' }
        ],
        state.difficulty,
        (val) => { state.difficulty = val; }
      ));

      setupCard.appendChild(buildSelect(
        'Correction Preference',
        [
          { value: 'always', label: 'Correct mistakes immediately' },
          { value: 'gentle', label: 'Gentle inline hints' },
          { value: 'end', label: 'Focus on flow (minimal corrections)' }
        ],
        state.correctionPreference,
        (val) => { state.correctionPreference = val; }
      ));

      setupCard.appendChild(createEl('button', {
        type: 'button',
        className: 'btn btn-outline btn-full btn-sm',
        text: '🩺 Test AI Connection',
        onClick: () => appState.openDiagnosticsModal()
      }));
    }

    const msgContainer = createEl('div', { className: 'chat-messages' });
    const statusArea = createEl('div', { style: 'padding:0 16px' });
    const textInput = createEl('textarea', {
      className: 'textarea',
      rows: '2',
      maxlength: '1200',
      placeholder: 'Write a message in your target language or ask your tutor a question... (Enter to send, Shift+Enter for new line)'
    });
    const sendBtn = createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: 'Send'
    });

    function renderMessages() {
      clearEl(msgContainer);
      const targetLangObj = config.languages.find((l) => l.code === state.targetLanguage);
      const speechCode = targetLangObj?.speechCode || 'en-US';

      if (state.messages.length === 0) {
        msgContainer.appendChild(createEl('div', { className: 'alert alert-info' }, [
          createEl('div', {}, [
            createEl('strong', { text: `Ready to practice ${targetLangObj?.name || state.targetLanguage}!` }),
            createEl('div', { className: 'muted-text', text: `Topic: ${state.topic} • Mode: ${state.mode}. Say hello or introduce yourself to begin.` })
          ])
        ]));
      }

      state.messages.forEach((m) => {
        const bubble = createEl('div', { className: `chat-bubble ${m.role}` });
        bubble.appendChild(createEl('div', { text: m.content }));

        if (m.role === 'assistant' && isSynthesisSupported()) {
          bubble.appendChild(createTtsControls(m.content, speechCode, { compact: true, playLabel: '🔊 Listen' }));
        }

        if (m.correction && m.correction.corrected) {
          const c = m.correction;
          const corrBox = createEl('div', { className: 'correction-box' }, [
            createEl('strong', { text: '✏️ Tutor Correction' }),
            createEl('div', { text: `Original: ${c.original}` }),
            createEl('div', { style: 'color:var(--accent-dark);font-weight:700', text: `Corrected: ${c.corrected}` }),
            c.explanation ? createEl('div', { text: `Why: ${c.explanation}` }) : null,
            c.naturalAlternative ? createEl('div', { text: `Natural alternative: ${c.naturalAlternative}` }) : null,
            c.practiceExample ? createEl('div', { className: 'muted-text', text: `Example: ${c.practiceExample}` }) : null
          ]);
          bubble.appendChild(corrBox);
        }

        const ts = m.createdAt ? new Date(m.createdAt.endsWith('Z') ? m.createdAt : `${m.createdAt}Z`).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
        if (ts) {
          bubble.appendChild(createEl('div', { className: 'chat-meta', text: ts }));
        }
        msgContainer.appendChild(bubble);
      });

      if (state.loading) {
        msgContainer.appendChild(createEl('div', { className: 'chat-bubble assistant', text: 'LingoAI Tutor is thinking...' }));
      }

      msgContainer.scrollTop = msgContainer.scrollHeight;
    }

    function renderErrorArea() {
      clearEl(statusArea);
      if (!state.lastError) return;
      const err = state.lastError;
      statusArea.appendChild(createEl('div', { className: 'alert alert-error', style: 'margin:8px 0' }, [
        createEl('div', {}, [
          createEl('strong', { text: `AI Tutor Error (${err.code}): ` }),
          createEl('span', { text: formatApiErrorMessage(err) })
        ]),
        createEl('div', { style: 'display:flex;gap:6px;flex-shrink:0' }, [
          state.lastFailedText
            ? createEl('button', {
                type: 'button',
                className: 'btn btn-outline btn-sm',
                text: 'Retry',
                onClick: () => submitMessage(state.lastFailedText)
              })
            : null,
          createEl('button', {
            type: 'button',
            className: 'btn btn-outline btn-sm',
            text: 'Diagnose',
            onClick: () => appState.openDiagnosticsModal()
          })
        ])
      ]));
    }

    async function submitMessage(overrideText) {
      const content = (overrideText !== undefined ? overrideText : textInput.value).trim();
      if (!content || state.loading) return;

      state.lastError = null;
      state.lastFailedText = content;
      renderErrorArea();

      const pendingUserMsg = {
        role: 'user',
        content,
        createdAt: new Date().toISOString()
      };

      const conversationForApi = [
        ...state.messages.slice(-14).map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content }
      ];

      if (overrideText === undefined) textInput.value = '';
      state.messages.push(pendingUserMsg);
      state.loading = true;
      sendBtn.disabled = true;
      renderMessages();

      try {
        const res = await apiRequest('/api/chat', {
          method: 'POST',
          body: {
            messages: conversationForApi,
            targetLanguage: state.targetLanguage,
            nativeLanguage: profile.nativeLanguage,
            proficiencyLevel: state.proficiencyLevel,
            topic: state.topic,
            mode: state.mode,
            difficulty: state.difficulty,
            correctionPreference: state.correctionPreference,
            localDate: getLocalDateStr()
          }
        });

        state.lastFailedText = '';
        state.messages.push({
          role: 'assistant',
          content: res.reply,
          correction: res.correction,
          createdAt: new Date().toISOString()
        });
        await appState.refreshAll();
      } catch (err) {
        // Remove optimistic pending message so user can retry cleanly without duplicates
        state.messages.pop();
        if (overrideText === undefined) textInput.value = content;
        state.lastError = err;
        renderErrorArea();
      } finally {
        state.loading = false;
        sendBtn.disabled = false;
        renderMessages();
      }
    }

    async function loadHistory() {
      try {
        const res = await apiRequest(`/api/chat/history?language=${encodeURIComponent(state.targetLanguage)}`);
        state.messages = res.messages || [];
        renderMessages();
      } catch (err) {
        showToast(formatApiErrorMessage(err), 'error');
      }
    }

    // Assemble Chat Card
    chatCard.appendChild(createEl('div', { className: 'chat-header' }, [
      createEl('div', {}, [
        createEl('strong', { text: 'Conversation Session' }),
        createEl('div', { className: 'muted-text', text: 'History persists per language in SQLite' })
      ]),
      createEl('button', {
        type: 'button',
        className: 'btn btn-outline btn-sm',
        text: 'Clear Conversation',
        onClick: async () => {
          try {
            await apiRequest(`/api/chat/history?language=${encodeURIComponent(state.targetLanguage)}`, {
              method: 'DELETE'
            });
            state.messages = [];
            state.lastError = null;
            renderErrorArea();
            renderMessages();
            showToast('Conversation cleared.', 'info');
          } catch (err) {
            showToast(formatApiErrorMessage(err), 'error');
          }
        }
      })
    ]));

    chatCard.appendChild(msgContainer);
    chatCard.appendChild(statusArea);

    textInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        submitMessage();
      }
    });
    sendBtn.addEventListener('click', () => submitMessage());

    chatCard.appendChild(createEl('div', { className: 'chat-input-bar' }, [textInput, sendBtn]));

    renderSetup();
    await loadHistory();
  }

  window.LingoTutor = { renderTutor };
})();
