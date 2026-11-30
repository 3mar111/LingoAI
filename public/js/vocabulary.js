(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { isSynthesisSupported, createTtsControls } = window.LingoSpeech;

  async function renderVocabularyModule(stage, appState) {
    clearEl(stage);
    stage.appendChild(createEl('div', { className: 'card', text: 'Loading vocabulary...' }));

    try {
      const lang = appState.profile.targetLanguage;
      const langObj = appState.config.languages.find((l) => l.code === lang);
      const speechCode = langObj?.speechCode || 'en-US';
      const data = await apiRequest(`/api/vocabulary?language=${encodeURIComponent(lang)}`);

      let selectedCategory = 'all';
      let mode = 'cards'; // 'cards' | 'flashcards'
      let cardIndex = 0;
      let revealed = false;

      function draw() {
        clearEl(stage);
        const filtered = selectedCategory === 'all'
          ? data.items
          : data.items.filter((i) => i.category === selectedCategory);

        const knownCount = data.items.filter((i) => i.status === 'known' || i.status === 'mastered').length;
        const practicingCount = data.items.filter((i) => i.status === 'practicing').length;

        const controls = createEl('div', { className: 'card', style: 'margin-bottom:18px' }, [
          createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap' }, [
            createEl('div', {}, [
              createEl('h2', { style: 'margin-bottom:4px', text: `📚 Vocabulary Builder (${langObj?.name || lang})` }),
              createEl('span', { className: 'muted-text', text: `Known/Mastered: ${knownCount} • Practicing: ${practicingCount} • Total: ${data.items.length}` })
            ]),
            createEl('div', { style: 'display:flex;gap:8px' }, [
              createEl('button', {
                type: 'button',
                className: `btn btn-sm ${mode === 'cards' ? 'btn-primary' : 'btn-outline'}`,
                text: 'Word Cards',
                onClick: () => { mode = 'cards'; draw(); }
              }),
              createEl('button', {
                type: 'button',
                className: `btn btn-sm ${mode === 'flashcards' ? 'btn-primary' : 'btn-outline'}`,
                text: 'Interactive Flashcards',
                onClick: () => { mode = 'flashcards'; cardIndex = 0; revealed = false; draw(); }
              })
            ])
          ])
        ]);

        const catBar = createEl('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-top:14px' });
        catBar.appendChild(createEl('button', {
          type: 'button',
          className: `btn btn-sm ${selectedCategory === 'all' ? 'btn-secondary' : 'btn-outline'}`,
          text: 'All',
          onClick: () => { selectedCategory = 'all'; cardIndex = 0; draw(); }
        }));
        data.categories.forEach((cat) => {
          catBar.appendChild(createEl('button', {
            type: 'button',
            className: `btn btn-sm ${selectedCategory === cat.id ? 'btn-secondary' : 'btn-outline'}`,
            text: cat.label,
            onClick: () => { selectedCategory = cat.id; cardIndex = 0; draw(); }
          }));
        });
        controls.appendChild(catBar);
        stage.appendChild(controls);

        if (mode === 'flashcards') {
          if (filtered.length === 0) return;
          const item = filtered[cardIndex % filtered.length];
          const flash = createEl('div', { className: 'card flashcard-stage' }, [
            createEl('span', { className: 'badge badge-indigo', text: `${(cardIndex % filtered.length) + 1} / ${filtered.length} • ${item.status}` }),
            createEl('h2', { style: 'font-size:2rem;margin:18px 0 6px', text: item.targetWord }),
            createEl('p', { className: 'muted-text', text: item.pronunciation }),
            isSynthesisSupported()
              ? createTtsControls(item.targetWord, speechCode, { compact: true, playLabel: '🔊 Listen' })
              : null
          ]);

          if (revealed) {
            flash.appendChild(createEl('div', { className: 'alert alert-info', style: 'margin-top:16px;text-align:start' }, [
              createEl('div', {}, [
                createEl('strong', { text: item.nativeWord }),
                createEl('div', { style: 'margin-top:6px', text: item.targetSentence }),
                createEl('small', { className: 'muted-text', text: item.nativeSentence })
              ])
            ]));
          } else {
            flash.appendChild(createEl('div', { style: 'margin-top:16px' }, [
              createEl('button', {
                type: 'button',
                className: 'btn btn-primary',
                text: 'Reveal Translation',
                onClick: () => { revealed = true; draw(); }
              })
            ]));
          }

          flash.appendChild(createEl('div', { style: 'display:flex;justify-content:center;gap:10px;flex-wrap:wrap;margin-top:20px' }, [
            createEl('button', {
              type: 'button',
              className: 'btn btn-outline',
              text: '🔁 Mark for Revision',
              onClick: async () => {
                await updateWordStatus(item, 'practicing', false);
                cardIndex = (cardIndex + 1) % filtered.length;
                revealed = false;
                draw();
              }
            }),
            createEl('button', {
              type: 'button',
              className: 'btn btn-accent',
              text: '✅ Mark as Known',
              onClick: async () => {
                const nextStatus = item.status === 'known' ? 'mastered' : 'known';
                await updateWordStatus(item, nextStatus, true);
                cardIndex = (cardIndex + 1) % filtered.length;
                revealed = false;
                draw();
              }
            })
          ]));
          stage.appendChild(flash);
          return;
        }

        // Word cards grid
        const grid = createEl('div', { className: 'vocab-grid' });
        filtered.forEach((item) => {
          const badgeClass = item.status === 'mastered' || item.status === 'known' ? 'badge-green' : (item.status === 'practicing' ? 'badge-amber' : 'badge-indigo');
          grid.appendChild(createEl('div', { className: 'card' }, [
            createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:8px' }, [
              createEl('span', { className: `badge ${badgeClass}`, text: item.status }),
              isSynthesisSupported()
                ? createTtsControls(item.targetWord, speechCode, { compact: true, playLabel: '🔊' })
                : null
            ]),
            createEl('h3', { style: 'margin-bottom:2px', text: item.targetWord }),
            createEl('div', { style: 'font-weight:600;color:var(--primary);margin-bottom:4px', text: item.nativeWord }),
            createEl('small', { className: 'muted-text', text: `/${item.pronunciation}/` }),
            createEl('p', { style: 'margin:10px 0 4px;font-size:0.9rem', text: item.targetSentence }),
            createEl('p', { className: 'muted-text', style: 'font-size:0.84rem', text: item.nativeSentence }),
            createEl('div', { style: 'display:flex;gap:6px;margin-top:10px' }, [
              createEl('button', {
                type: 'button',
                className: 'btn btn-outline btn-sm',
                text: 'Practice',
                onClick: async () => { await updateWordStatus(item, 'practicing', false); draw(); }
              }),
              createEl('button', {
                type: 'button',
                className: 'btn btn-accent btn-sm',
                text: 'Known',
                onClick: async () => { await updateWordStatus(item, 'known', true); draw(); }
              })
            ])
          ]));
        });
        stage.appendChild(grid);
      }

      async function updateWordStatus(item, status, correct) {
        try {
          const res = await apiRequest('/api/vocabulary', {
            method: 'POST',
            body: {
              wordId: item.id,
              language: lang,
              status,
              correct,
              localDate: getLocalDateStr()
            }
          });
          item.status = res.status;
          showToast(`Saved "${item.targetWord}" as ${res.status} (+${res.xpEarned} XP)`, 'success');
          await appState.refreshAll();
        } catch (err) {
          showToast(formatApiErrorMessage(err), 'error');
        }
      }

      draw();
    } catch (err) {
      clearEl(stage);
      stage.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
    }
  }

  window.LingoVocabulary = { renderVocabularyModule };
})();
