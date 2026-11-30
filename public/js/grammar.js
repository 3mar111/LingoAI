(function () {
  const { createEl, clearEl, apiRequest, showToast, formatApiErrorMessage } = window.LingoApi;
  const { isSynthesisSupported, createTtsControls } = window.LingoSpeech;

  async function renderGrammarModule(stage, appState) {
    clearEl(stage);
    stage.appendChild(createEl('div', { className: 'card', text: 'Loading grammar lessons...' }));

    try {
      const lang = appState.profile.targetLanguage;
      const langObj = appState.config.languages.find((l) => l.code === lang);
      const speechCode = langObj?.speechCode || 'en-US';
      const data = await apiRequest(`/api/grammar?language=${encodeURIComponent(lang)}`);

      clearEl(stage);
      data.lessons.forEach((lesson) => {
        const card = createEl('section', { className: 'card', style: 'margin-bottom:18px' });
        card.appendChild(createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;margin-bottom:8px' }, [
          createEl('h2', { style: 'margin:0', text: `📐 ${lesson.title}` }),
          createEl('span', { className: 'badge badge-indigo', text: `Level ${lesson.minLevel} • Adapted for ${lesson.adaptedFor}` })
        ]));
        card.appendChild(createEl('p', { className: 'muted-text', text: lesson.summary }));

        const rulesList = createEl('ul', { style: 'margin:10px 0;padding-inline-start:20px' });
        lesson.rules.forEach((r) => rulesList.appendChild(createEl('li', { text: r })));
        card.appendChild(rulesList);

        card.appendChild(createEl('div', { className: 'alert alert-warning' }, [
          createEl('span', { text: `Common mistake to avoid: ${lesson.commonMistake}` })
        ]));

        // Examples
        const exList = createEl('div', { className: 'activity-list', style: 'margin-bottom:14px' });
        lesson.examples.forEach((ex) => {
          exList.appendChild(createEl('div', { className: 'activity-row' }, [
            createEl('div', {}, [
              createEl('strong', { text: ex.target }),
              createEl('div', { className: 'muted-text', text: `${ex.translation} • (${ex.pronunciation})` })
            ]),
            isSynthesisSupported()
              ? createTtsControls(ex.target, speechCode, { compact: true, playLabel: '🔊' })
              : null
          ]));
        });
        card.appendChild(exList);

        // Quick interactive check
        const qcBox = createEl('div', { style: 'padding:14px;border-radius:12px;background:var(--surface-alt);margin-bottom:12px' }, [
          createEl('strong', { text: `Quick Check: ${lesson.quickCheck.prompt}` })
        ]);
        const qcFeedback = createEl('div', { style: 'margin-top:8px' });
        const qcBtns = createEl('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:10px' });
        lesson.quickCheck.options.forEach((opt) => {
          qcBtns.appendChild(createEl('button', {
            type: 'button',
            className: 'btn btn-outline btn-sm',
            text: opt,
            onClick: () => {
              clearEl(qcFeedback);
              const ok = opt === lesson.quickCheck.correctAnswer;
              qcFeedback.appendChild(createEl('div', {
                className: `alert ${ok ? 'alert-success' : 'alert-error'}`,
                text: ok ? `✅ Correct! ${lesson.quickCheck.explanation}` : `❌ Not quite. Correct answer: ${lesson.quickCheck.correctAnswer}`
              }));
            }
          }));
        });
        qcBox.appendChild(qcBtns);
        qcBox.appendChild(qcFeedback);
        card.appendChild(qcBox);

        // Optional AI Examples expansion
        const aiExtraBox = createEl('div');
        const aiBtn = createEl('button', {
          type: 'button',
          className: 'btn btn-outline btn-sm',
          text: '✨ Ask AI for Extra Examples',
          onClick: async () => {
            aiBtn.disabled = true;
            aiBtn.textContent = 'Generating examples...';
            clearEl(aiExtraBox);
            try {
              const res = await apiRequest('/api/grammar/examples', {
                method: 'POST',
                body: { language: lang, topic: lesson.title }
              });
              if (res.tip) {
                aiExtraBox.appendChild(createEl('div', { className: 'alert alert-info', style: 'margin-top:10px', text: `AI Tip: ${res.tip}` }));
              }
              res.examples.forEach((ex) => {
                aiExtraBox.appendChild(createEl('div', { className: 'activity-row', style: 'margin-top:6px' }, [
                  createEl('div', {}, [
                    createEl('strong', { text: ex.target }),
                    createEl('div', { className: 'muted-text', text: `${ex.translation}${ex.note ? ' — ' + ex.note : ''}` })
                  ])
                ]));
              });
            } catch (err) {
              showToast(formatApiErrorMessage(err), 'error');
            } finally {
              aiBtn.disabled = false;
              aiBtn.textContent = '✨ Ask AI for Extra Examples';
            }
          }
        });
        card.appendChild(aiBtn);
        card.appendChild(aiExtraBox);

        stage.appendChild(card);
      });
    } catch (err) {
      clearEl(stage);
      stage.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
    }
  }

  window.LingoGrammar = { renderGrammarModule };
})();
