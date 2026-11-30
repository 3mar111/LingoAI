(function () {
  const { createEl, clearEl, apiRequest, formatApiErrorMessage } = window.LingoApi;
  const { createTtsControls, isSynthesisSupported } = window.LingoSpeech;

  async function renderListeningModule(stage, appState) {
    clearEl(stage);
    stage.appendChild(createEl('div', { className: 'card', text: 'Loading listening practice...' }));

    try {
      const lang = appState.profile.targetLanguage;
      const langObj = appState.config.languages.find((l) => l.code === lang);
      const speechCode = langObj?.speechCode || 'en-US';
      const data = await apiRequest(`/api/listening?language=${encodeURIComponent(lang)}`);

      clearEl(stage);
      stage.appendChild(createEl('div', { className: 'alert alert-info' }, [
        createEl('span', { text: `🎧 ${data.audioSourceNote}` })
      ]));

      data.exercises.forEach((ex, idx) => {
        const card = createEl('div', { className: 'card', style: 'margin-bottom:14px' });
        let showTranscript = false;
        let showTranslation = false;
        let selected = '';

        const body = createEl('div');
        function drawCard() {
          clearEl(body);
          body.appendChild(createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px' }, [
            createEl('strong', { text: `Clip ${idx + 1}: ${ex.question}` }),
            createEl('span', { className: 'badge badge-indigo', text: ex.category })
          ]));

          const controls = createEl('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:12px 0' });
          if (isSynthesisSupported()) {
            controls.appendChild(createTtsControls(ex.audioText, speechCode, {
              showSlow: true,
              playLabel: '🔊 Play Audio'
            }));
          } else {
            controls.appendChild(createEl('span', { className: 'tts-unavailable', text: 'Speech synthesis unavailable in this browser — use Reveal Transcript.' }));
          }

          controls.appendChild(createEl('button', {
            type: 'button',
            className: 'btn btn-outline btn-sm',
            text: showTranscript ? 'Hide Transcript' : 'Reveal Transcript',
            onClick: () => { showTranscript = !showTranscript; drawCard(); }
          }));
          controls.appendChild(createEl('button', {
            type: 'button',
            className: 'btn btn-outline btn-sm',
            text: showTranslation ? 'Hide Translation' : 'Reveal Translation',
            onClick: () => { showTranslation = !showTranslation; drawCard(); }
          }));
          body.appendChild(controls);

          if (showTranscript) {
            body.appendChild(createEl('div', { className: 'alert alert-info', text: `Transcript: ${ex.transcript} (${ex.pronunciation})` }));
          }
          if (showTranslation) {
            body.appendChild(createEl('div', { className: 'alert alert-success', text: `Translation: ${ex.translation}` }));
          }

          const opts = createEl('div', { className: 'option-list' });
          ex.options.forEach((opt) => {
            let cls = 'option-btn';
            if (selected) {
              if (opt === ex.correctAnswer) cls += ' correct';
              else if (selected === opt) cls += ' wrong';
            }
            opts.appendChild(createEl('button', {
              type: 'button',
              className: cls,
              text: opt,
              onClick: () => { selected = opt; drawCard(); }
            }));
          });
          body.appendChild(opts);
        }

        drawCard();
        card.appendChild(body);
        stage.appendChild(card);
      });
    } catch (err) {
      clearEl(stage);
      stage.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
    }
  }

  window.LingoListening = { renderListeningModule };
})();
