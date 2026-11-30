(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { t } = window.LingoI18n;
  const { createTtsControls, isSynthesisSupported, isRecognitionSupported, createSpeechRecognition } = window.LingoSpeech;

  async function renderPronunciationLab(container, appState) {
    clearEl(container);
    const { profile, config } = appState;

    const state = {
      targetLanguage: profile.targetLanguage,
      phrases: [],
      recentSessions: [],
      selectedIndex: 0,
      customText: '',
      transcript: '',
      confidence: null,
      recording: false,
      analysis: null
    };

    container.appendChild(createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: `🎙️ ${t('navPronunciation')}` }),
        createEl('p', { className: 'muted-text', text: 'Listen to examples, speak aloud, and review word-by-word transcript comparison and suggestions.' })
      ])
    ]));

    const body = createEl('div');
    container.appendChild(body);

    async function loadPhrases() {
      clearEl(body);
      body.appendChild(createEl('div', { className: 'card', text: 'Loading pronunciation phrases...' }));
      try {
        const res = await apiRequest(`/api/pronunciation/phrases?language=${encodeURIComponent(state.targetLanguage)}`);
        state.phrases = res.phrases || [];
        state.recentSessions = res.recentSessions || [];
        state.selectedIndex = 0;
        state.analysis = null;
        state.transcript = '';
        draw();
      } catch (err) {
        clearEl(body);
        body.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
      }
    }

    function draw() {
      clearEl(body);
      const langObj = config.languages.find((l) => l.code === state.targetLanguage);
      const speechCode = langObj?.speechCode || 'en-US';
      const currentPhrase = state.phrases[state.selectedIndex] || { text: '', meaning: '', pronunciation: '' };
      const expectedText = state.customText.trim() || currentPhrase.text;

      // Honest technical scope banner
      body.appendChild(createEl('div', { className: 'alert alert-info' }, [
        createEl('span', {
          text: 'Technical Note: LingoAI uses browser SpeechSynthesis for audio examples and Web SpeechRecognition for transcript comparison. Transcript matching highlights missed or misrecognized words—it is not a studio acoustic phoneme scorer.'
        })
      ]));

      if (!isRecognitionSupported()) {
        body.appendChild(createEl('div', { className: 'alert alert-warning' }, [
          createEl('span', {
            text: 'Browser speech recognition is not supported in this browser (Chrome and Microsoft Edge provide the best Web Speech API support). You can still listen to examples and use the text practice box below.'
          })
        ]));
      }

      // Selector Card
      const selectCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' });
      const langSel = createEl('select', { className: 'select' });
      config.languages.forEach((l) => {
        const opt = createEl('option', { value: l.code, text: `${l.flag} ${l.name}` });
        if (l.code === state.targetLanguage) opt.selected = true;
        langSel.appendChild(opt);
      });
      langSel.addEventListener('change', (e) => {
        state.targetLanguage = e.target.value;
        loadPhrases();
      });

      const phraseSel = createEl('select', { className: 'select' });
      state.phrases.forEach((p, idx) => {
        const opt = createEl('option', { value: String(idx), text: `${p.text} — ${p.meaning}` });
        if (idx === state.selectedIndex) opt.selected = true;
        phraseSel.appendChild(opt);
      });
      phraseSel.addEventListener('change', (e) => {
        state.selectedIndex = Number(e.target.value);
        state.customText = '';
        state.transcript = '';
        state.analysis = null;
        draw();
      });

      const customInput = createEl('input', {
        className: 'input',
        type: 'text',
        placeholder: 'Or type a custom sentence to practice...',
        value: state.customText
      });
      customInput.addEventListener('input', (e) => {
        state.customText = e.target.value;
        targetDisplay.textContent = state.customText.trim() || currentPhrase.text;
      });

      selectCard.appendChild(createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px' }, [
        createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Target Language' }), langSel]),
        createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Practice Sentence' }), phraseSel]),
        createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Custom Sentence (Optional)' }), customInput])
      ]));
      body.appendChild(selectCard);

      // Practice Card
      const practiceCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' });
      const targetDisplay = createEl('h2', { style: 'font-size:1.55rem;margin-bottom:6px', text: expectedText });
      practiceCard.appendChild(targetDisplay);
      if (!state.customText.trim()) {
        practiceCard.appendChild(createEl('p', { className: 'muted-text', text: `Meaning: ${currentPhrase.meaning} • Guide: /${currentPhrase.pronunciation}/` }));
      }

      const controls = createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin:14px 0' });
      if (isSynthesisSupported()) {
        controls.appendChild(createTtsControls(expectedText, speechCode, {
          showSlow: true,
          showVoiceName: true,
          playLabel: `🔊 ${t('listenBtn')}`
        }));
      }

      if (isRecognitionSupported()) {
        const micBtn = createEl('button', {
          type: 'button',
          className: `btn ${state.recording ? 'btn-danger recording-pulse' : 'btn-primary'}`,
          text: state.recording ? '🔴 Listening... Speak now' : '🎙️ Start Speaking',
          onClick: () => {
            if (state.recording) return;
            const rec = createSpeechRecognition(speechCode);
            if (!rec) return;
            state.recording = true;
            draw();
            rec.onresult = (event) => {
              const res = event.results?.[0]?.[0];
              state.transcript = res?.transcript || '';
              state.confidence = typeof res?.confidence === 'number' ? res.confidence : null;
              state.recording = false;
              evaluateTranscript(expectedText);
            };
            rec.onerror = (ev) => {
              state.recording = false;
              showToast(`Speech recognition error (${ev.error || 'mic'}). You can type your transcript below.`, 'warning');
              draw();
            };
            rec.onend = () => {
              if (state.recording) {
                state.recording = false;
                draw();
              }
            };
            rec.start();
          }
        });
        controls.appendChild(micBtn);
      }

      practiceCard.appendChild(controls);

      // Transcript & Text fallback input
      const transcriptInput = createEl('input', {
        className: 'input',
        type: 'text',
        placeholder: 'Recognized speech appears here — or type what you want to compare...',
        value: state.transcript
      });
      transcriptInput.addEventListener('input', (e) => { state.transcript = e.target.value; });

      const compareBtn = createEl('button', {
        type: 'button',
        className: 'btn btn-accent',
        text: 'Analyze & Compare',
        onClick: () => evaluateTranscript(expectedText)
      });

      practiceCard.appendChild(createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin-top:10px' }, [
        createEl('div', { style: 'flex:1;min-width:220px' }, [transcriptInput]),
        compareBtn
      ]));

      body.appendChild(practiceCard);

      // Analysis Feedback Card
      if (state.analysis) {
        const a = state.analysis;
        const fb = createEl('div', { className: 'card', style: 'margin-bottom:18px' }, [
          createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px' }, [
            createEl('h3', { style: 'margin:0', text: 'Pronunciation & Transcript Comparison' }),
            createEl('div', { style: 'display:flex;gap:8px' }, [
              createEl('span', {
                className: `badge ${a.transcriptMatchScore >= 80 ? 'badge-green' : 'badge-amber'}`,
                text: `Transcript Match: ${a.transcriptMatchScore}%`
              }),
              a.confidence !== null
                ? createEl('span', { className: 'badge badge-indigo', text: `Recognition Confidence: ${Math.round(a.confidence * 100)}%` })
                : null
            ])
          ]),
          createEl('p', { className: 'muted-text', style: 'margin-top:8px', text: `Recognized: "${a.transcript}"` })
        ]);

        const diffRow = createEl('div', { className: 'word-diff-row' });
        a.wordDiff.forEach((w) => {
          diffRow.appendChild(createEl('span', {
            className: `diff-chip ${w.status}`,
            text: w.status === 'matched' ? `✓ ${w.word}` : `✗ ${w.word}`
          }));
        });
        fb.appendChild(diffRow);

        if (a.missingWords.length > 0) {
          fb.appendChild(createEl('div', { className: 'muted-text', text: `Missing / unmatched expected words: ${a.missingWords.join(', ')}` }));
        }
        if (a.incorrectWords.length > 0) {
          fb.appendChild(createEl('div', { className: 'muted-text', text: `Unmatched spoken words: ${a.incorrectWords.join(', ')}` }));
        }
        if (a.wordOrderIssues.length > 0) {
          fb.appendChild(createEl('div', { className: 'muted-text', text: `Possible word order issues: ${a.wordOrderIssues.join(', ')}` }));
        }

        const sugList = createEl('ul', { style: 'margin:10px 0;padding-inline-start:20px' });
        a.suggestions.forEach((s) => sugList.appendChild(createEl('li', { text: s })));
        fb.appendChild(sugList);

        fb.appendChild(createEl('div', { className: 'alert alert-warning', text: a.limitationNotice }));
        fb.appendChild(createEl('button', {
          type: 'button',
          className: 'btn btn-outline btn-sm',
          text: '🔁 Repeat Practice',
          onClick: () => {
            state.transcript = '';
            state.analysis = null;
            state.confidence = null;
            draw();
          }
        }));
        body.appendChild(fb);
      }

      // Recent Speaking Sessions
      if (state.recentSessions.length > 0) {
        const hist = createEl('div', { className: 'card' }, [
          createEl('h3', { text: 'Recent Speaking Sessions' })
        ]);
        const list = createEl('div', { className: 'activity-list' });
        state.recentSessions.forEach((s) => {
          list.appendChild(createEl('div', { className: 'activity-row' }, [
            createEl('div', {}, [
              createEl('strong', { text: s.target_text }),
              createEl('div', { className: 'muted-text', text: `Heard: "${s.transcript}"` })
            ]),
            createEl('span', { className: 'badge badge-indigo', text: `${s.accuracy_score}%` })
          ]));
        });
        hist.appendChild(list);
        body.appendChild(hist);
      }
    }

    async function evaluateTranscript(expectedText) {
      if (!state.transcript.trim()) {
        showToast('Speak into the microphone or type text to analyze.', 'warning');
        return;
      }
      try {
        const res = await apiRequest('/api/pronunciation', {
          method: 'POST',
          body: {
            targetLanguage: state.targetLanguage,
            expectedText,
            transcript: state.transcript.trim(),
            confidence: state.confidence,
            localDate: getLocalDateStr()
          }
        });
        state.analysis = res.analysis;
        state.recentSessions.unshift({
          target_text: expectedText,
          transcript: state.transcript.trim(),
          accuracy_score: res.analysis.transcriptMatchScore
        });
        showToast(`Pronunciation check saved (+${res.xpEarned} XP)`, 'success');
        await appState.refreshAll();
        draw();
      } catch (err) {
        showToast(formatApiErrorMessage(err), 'error');
      }
    }

    await loadPhrases();
  }

  window.LingoPronunciation = { renderPronunciationLab };
})();
