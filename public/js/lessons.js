(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { t } = window.LingoI18n;
  const { createTtsControls, isSynthesisSupported, isRecognitionSupported, createSpeechRecognition } = window.LingoSpeech;

  let activeSubTab = 'path';

  function renderLearnHub(container, appState, options = {}) {
    clearEl(container);
    if (options.subTab) activeSubTab = options.subTab;

    const header = createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: t('navLearn') }),
        createEl('p', { className: 'muted-text', text: 'Follow sequential lessons, practice AI quizzes, flashcards, grammar, and listening.' })
      ])
    ]);
    container.appendChild(header);

    const tabs = [
      { id: 'path', label: `🧭 ${t('tabPath')}` },
      { id: 'quizzes', label: `🧠 ${t('tabQuizzes')}` },
      { id: 'vocabulary', label: `📚 ${t('tabVocab')}` },
      { id: 'grammar', label: `📐 ${t('tabGrammar')}` },
      { id: 'listening', label: `🎧 ${t('tabListening')}` }
    ];

    const tabBar = createEl('div', { className: 'subtabs' });
    const stage = createEl('div', { id: 'learn-stage' });

    tabs.forEach((tab) => {
      tabBar.appendChild(createEl('button', {
        type: 'button',
        className: `subtab-btn ${activeSubTab === tab.id ? 'active' : ''}`,
        text: tab.label,
        onClick: () => {
          activeSubTab = tab.id;
          renderLearnHub(container, appState);
        }
      }));
    });

    container.appendChild(tabBar);
    container.appendChild(stage);

    if (options.openLessonId) {
      openLessonPlayer(stage, appState, options.openLessonId, () => renderLearnHub(container, appState));
      return;
    }

    if (activeSubTab === 'path') {
      renderLearningPath(stage, appState, (lessonId) => {
        openLessonPlayer(stage, appState, lessonId, () => renderLearnHub(container, appState));
      });
    } else if (activeSubTab === 'quizzes') {
      window.LingoQuiz.renderQuizModule(stage, appState);
    } else if (activeSubTab === 'vocabulary') {
      window.LingoVocabulary.renderVocabularyModule(stage, appState);
    } else if (activeSubTab === 'grammar') {
      window.LingoGrammar.renderGrammarModule(stage, appState);
    } else if (activeSubTab === 'listening') {
      window.LingoListening.renderListeningModule(stage, appState);
    }
  }

  function renderLearningPath(stage, appState, onOpenLesson) {
    clearEl(stage);
    const { course, stats } = appState.progress;

    if (stats.hearts <= 0) {
      const recoverBtn = createEl('button', {
        type: 'button',
        className: 'btn btn-accent btn-sm',
        text: '❤️ Recover +1 Heart (Quick Practice)',
        onClick: async () => {
          try {
            const res = await apiRequest('/api/progress/hearts/recover', {
              method: 'POST',
              body: { localDate: getLocalDateStr() }
            });
            showToast(res.message, 'success');
            await appState.refreshAll();
            renderLearningPath(stage, appState, onOpenLesson);
          } catch (err) {
            showToast(formatApiErrorMessage(err), 'error');
          }
        }
      });
      stage.appendChild(createEl('div', { className: 'alert alert-warning' }, [
        createEl('span', { text: `You have 0 hearts remaining. Hearts recover every ${stats.heartRecoveryMinutes} minutes, or recover one right now.` }),
        recoverBtn
      ]));
    }

    course.units.forEach((unit) => {
      const unitCard = createEl('section', { className: 'card unit-card' });
      unitCard.appendChild(createEl('div', { className: 'unit-header' }, [
        createEl('div', {}, [
          createEl('span', { className: 'badge badge-indigo', text: `Unit ${unit.order}` }),
          createEl('h2', { style: 'margin:6px 0 4px', text: unit.title }),
          createEl('p', { className: 'muted-text', text: unit.description })
        ]),
        createEl('div', { style: 'min-width:160px;text-align:end' }, [
          createEl('strong', { text: `${unit.completedCount} / ${unit.totalLessons} lessons` }),
          createEl('div', { className: 'progress-track progress-track-sm', style: 'margin-top:6px' }, [
            createEl('div', { className: 'progress-fill', style: `width:${unit.progressPercent}%` })
          ])
        ])
      ]));

      const grid = createEl('div', { className: 'lesson-path-grid' });
      unit.lessons.forEach((lesson, idx) => {
        const isCurrent = course.nextLesson && course.nextLesson.id === lesson.id && !lesson.completed;
        const cls = [
          'lesson-node',
          lesson.unlocked ? 'unlocked' : 'locked',
          lesson.completed ? 'completed' : '',
          isCurrent ? 'current' : '',
          lesson.isUnitReview ? 'review' : ''
        ].filter(Boolean).join(' ');

        const badgeText = lesson.completed
          ? `✅ ${lesson.accuracy}%`
          : (lesson.unlocked ? (lesson.isUnitReview ? '🏆 Review' : `▶ Lesson ${idx + 1}`) : '🔒 Locked');

        const node = createEl('button', {
          type: 'button',
          className: cls,
          disabled: !lesson.unlocked ? 'disabled' : null,
          onClick: () => {
            if (!lesson.unlocked) {
              showToast(t('lockedLessonMsg'), 'warning');
              return;
            }
            onOpenLesson(lesson.id);
          }
        }, [
          createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;width:100%' }, [
            createEl('span', { className: `badge ${lesson.completed ? 'badge-green' : (lesson.unlocked ? 'badge-indigo' : 'badge-amber')}`, text: badgeText })
          ]),
          createEl('strong', { text: lesson.title }),
          createEl('small', {
            className: 'muted-text',
            text: lesson.completed
              ? 'Completed (review anytime)'
              : (lesson.unlocked ? (lesson.isUnitReview ? '+25 XP reward' : '+10 XP reward') : t('lockedLessonMsg'))
          })
        ]);
        grid.appendChild(node);
      });

      unitCard.appendChild(grid);
      stage.appendChild(unitCard);
    });
  }

  async function openLessonPlayer(stage, appState, lessonId, onExit) {
    clearEl(stage);
    stage.appendChild(createEl('div', { className: 'card lesson-player-card', text: t('loading') }));

    try {
      const data = await apiRequest(`/api/progress/lesson/${encodeURIComponent(lessonId)}?language=${encodeURIComponent(appState.profile.targetLanguage)}&localDate=${getLocalDateStr()}`);
      const lesson = data.lesson;
      const targetLangObj = appState.config.languages.find((l) => l.code === lesson.language);
      const speechCode = targetLangObj?.speechCode || 'en-US';

      const state = {
        index: 0,
        answers: [],
        checked: false,
        lastCheck: null,
        selectedValue: '',
        builtTokens: [],
        hearts: data.hearts,
        startTime: Date.now()
      };

      function renderExercise() {
        clearEl(stage);
        const ex = lesson.exercises[state.index];
        const total = lesson.exercises.length;
        const pct = Math.round(((state.index + (state.checked ? 1 : 0)) / total) * 100);

        const card = createEl('div', { className: 'card lesson-player-card' });

        // Top bar inside lesson
        card.appendChild(createEl('div', { style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:14px' }, [
          createEl('button', { type: 'button', className: 'btn btn-outline btn-sm', text: `← ${t('back')}`, onClick: onExit }),
          createEl('span', { className: 'badge badge-indigo', text: `${lesson.title} (${state.index + 1}/${total})` }),
          createEl('span', { className: 'badge badge-red', text: `❤️ ${state.hearts}` })
        ]));

        card.appendChild(createEl('div', { className: 'progress-track', style: 'margin-bottom:18px' }, [
          createEl('div', { className: 'progress-fill', style: `width:${pct}%` })
        ]));

        card.appendChild(createEl('div', { className: 'badge badge-amber', style: 'margin-bottom:10px', text: ex.type.replace('_', ' ').toUpperCase() }));
        card.appendChild(createEl('h2', { text: ex.prompt }));

        if (ex.passage) {
          card.appendChild(createEl('div', { className: 'alert alert-info', text: ex.passage }));
        }
        if (ex.sentence) {
          card.appendChild(createEl('div', { className: 'card', style: 'background:var(--surface-alt);margin:10px 0;font-size:1.1rem;font-weight:600;', text: ex.sentence }));
          if (ex.translationHint) {
            card.appendChild(createEl('p', { className: 'muted-text', text: ex.translationHint }));
          }
        }
        if (ex.targetPhrase) {
          card.appendChild(createEl('div', { className: 'card', style: 'background:var(--surface-alt);margin:10px 0;text-align:center' }, [
            createEl('div', { style: 'font-size:1.35rem;font-weight:800', text: ex.targetPhrase }),
            createEl('div', { className: 'muted-text', text: `${ex.translationHint || ''} • (${ex.pronunciation || ''})` })
          ]));
        }

        // Audio + Hint toolbar
        const tools = createEl('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin:10px 0;align-items:flex-start' });
        if (ex.audioText && isSynthesisSupported()) {
          tools.appendChild(createTtsControls(ex.audioText, speechCode, { showSlow: true, compact: true }));
        } else if (ex.audioText && !isSynthesisSupported()) {
          tools.appendChild(createEl('span', { className: 'tts-unavailable', text: '⚠️ Speech synthesis unavailable in this browser.' }));
        }
        if (ex.hint) {
          tools.appendChild(createEl('button', {
            type: 'button',
            className: 'btn btn-outline btn-sm',
            text: `💡 ${t('hintBtn')}`,
            onClick: () => showToast(ex.hint, 'info')
          }));
        }
        if (tools.childNodes.length > 0) card.appendChild(tools);

        // Input widgets by exercise type
        if (ex.options && Array.isArray(ex.options)) {
          const list = createEl('div', { className: 'option-list' });
          ex.options.forEach((opt) => {
            let cls = 'option-btn';
            if (state.selectedValue === opt) cls += ' selected';
            if (state.checked && state.lastCheck) {
              if (opt.toLowerCase() === state.lastCheck.correctAnswer.toLowerCase()) cls += ' correct';
              else if (state.selectedValue === opt && !state.lastCheck.isCorrect) cls += ' wrong';
            }
            list.appendChild(createEl('button', {
              type: 'button',
              className: cls,
              disabled: state.checked ? 'disabled' : null,
              text: opt,
              onClick: () => {
                state.selectedValue = opt;
                renderExercise();
              }
            }));
          });
          card.appendChild(list);
        } else if (ex.type === 'sentence_construction' && Array.isArray(ex.tokens)) {
          const tray = createEl('div', { className: 'tile-tray' });
          if (state.builtTokens.length === 0) {
            tray.appendChild(createEl('span', { className: 'muted-text', text: 'Tap words below in the right order...' }));
          } else {
            state.builtTokens.forEach((tokObj, i) => {
              tray.appendChild(createEl('button', {
                type: 'button',
                className: 'word-tile',
                disabled: state.checked ? 'disabled' : null,
                text: tokObj.word,
                onClick: () => {
                  state.builtTokens.splice(i, 1);
                  state.selectedValue = state.builtTokens.map((b) => b.word).join(' ');
                  renderExercise();
                }
              }));
            });
          }
          card.appendChild(tray);

          const bank = createEl('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:12px 0' });
          ex.tokens.forEach((word, idx) => {
            const used = state.builtTokens.some((b) => b.idx === idx);
            bank.appendChild(createEl('button', {
              type: 'button',
              className: `word-tile ${used ? 'used' : ''}`,
              disabled: (used || state.checked) ? 'disabled' : null,
              text: word,
              onClick: () => {
                state.builtTokens.push({ idx, word });
                state.selectedValue = state.builtTokens.map((b) => b.word).join(' ');
                renderExercise();
              }
            }));
          });
          card.appendChild(bank);
        } else if (ex.type === 'speaking') {
          const textInput = createEl('input', {
            className: 'input',
            type: 'text',
            placeholder: 'Recognized speech will appear here (or type the phrase)...',
            value: state.selectedValue,
            disabled: state.checked ? 'disabled' : null
          });
          textInput.addEventListener('input', (e) => { state.selectedValue = e.target.value; });

          if (isRecognitionSupported()) {
            const micBtn = createEl('button', {
              type: 'button',
              className: 'btn btn-secondary',
              text: `🎙️ ${t('speakBtn')}`,
              onClick: () => {
                const rec = createSpeechRecognition(speechCode);
                if (!rec) return;
                micBtn.classList.add('recording-pulse');
                micBtn.textContent = '🔴 Listening...';
                rec.onresult = (event) => {
                  const transcript = event.results?.[0]?.[0]?.transcript || '';
                  state.selectedValue = transcript;
                  textInput.value = transcript;
                };
                rec.onerror = () => {
                  showToast('Microphone could not capture speech. You can also type the phrase below.', 'warning');
                };
                rec.onend = () => {
                  micBtn.classList.remove('recording-pulse');
                  micBtn.textContent = `🎙️ ${t('speakBtn')}`;
                };
                rec.start();
              }
            });
            card.appendChild(createEl('div', { style: 'margin:10px 0' }, [micBtn]));
          } else {
            card.appendChild(createEl('p', { className: 'muted-text', text: 'Browser speech recognition is unavailable here—type the phrase below to check your recall.' }));
          }
          card.appendChild(textInput);
        }

        // Check feedback
        if (state.checked && state.lastCheck) {
          const chk = state.lastCheck;
          card.appendChild(createEl('div', { className: `alert ${chk.isCorrect ? 'alert-success' : 'alert-error'}`, style: 'margin-top:14px' }, [
            createEl('div', {}, [
              createEl('strong', { text: chk.isCorrect ? '✅ Correct!' : `❌ Correct answer: ${chk.correctAnswer}` }),
              createEl('div', { text: chk.explanation })
            ])
          ]));
        }

        // Action footer
        const footer = createEl('div', { style: 'display:flex;justify-content:flex-end;gap:10px;margin-top:18px' });
        if (!state.checked) {
          const checkBtn = createEl('button', {
            type: 'button',
            className: 'btn btn-primary',
            text: t('checkAnswer'),
            onClick: async () => {
              if (!state.selectedValue.trim()) {
                showToast('Please choose or enter an answer first.', 'warning');
                return;
              }
              checkBtn.disabled = true;
              try {
                const res = await apiRequest(`/api/progress/lesson/${encodeURIComponent(lesson.id)}/check`, {
                  method: 'POST',
                  body: {
                    exerciseId: ex.id,
                    answer: state.selectedValue,
                    language: lesson.language,
                    localDate: getLocalDateStr()
                  }
                });
                state.checked = true;
                state.lastCheck = res;
                state.hearts = res.hearts;
                state.answers.push({ exerciseId: ex.id, answer: state.selectedValue });
                await appState.refreshProfileOnly();
                renderExercise();
              } catch (err) {
                showToast(formatApiErrorMessage(err), 'error');
                checkBtn.disabled = false;
              }
            }
          });
          footer.appendChild(checkBtn);
        } else {
          const isLast = state.index === total - 1;
          const nextBtn = createEl('button', {
            type: 'button',
            className: 'btn btn-accent',
            text: isLast ? t('finishLesson') : t('nextExercise'),
            onClick: async () => {
              if (!isLast) {
                state.index += 1;
                state.checked = false;
                state.lastCheck = null;
                state.selectedValue = '';
                state.builtTokens = [];
                renderExercise();
                return;
              }

              nextBtn.disabled = true;
              const durationSeconds = Math.max(15, Math.round((Date.now() - state.startTime) / 1000));
              try {
                const summary = await apiRequest('/api/progress/lesson', {
                  method: 'POST',
                  body: {
                    lessonId: lesson.id,
                    language: lesson.language,
                    answers: state.answers,
                    durationSeconds,
                    localDate: getLocalDateStr()
                  }
                });
                await appState.refreshAll();
                renderCompletionScreen(stage, summary, onExit);
              } catch (err) {
                showToast(formatApiErrorMessage(err), 'error');
                nextBtn.disabled = false;
              }
            }
          });
          footer.appendChild(nextBtn);
        }

        card.appendChild(footer);
        stage.appendChild(card);
      }

      renderExercise();
    } catch (err) {
      clearEl(stage);
      stage.appendChild(createEl('div', { className: 'alert alert-error' }, [
        createEl('span', { text: formatApiErrorMessage(err) }),
        createEl('button', { type: 'button', className: 'btn btn-outline btn-sm', text: t('back'), onClick: onExit })
      ]));
    }
  }

  function renderCompletionScreen(stage, summary, onExit) {
    clearEl(stage);
    const card = createEl('div', { className: 'card lesson-player-card', style: 'text-align:center' }, [
      createEl('div', { style: 'font-size:3rem;margin-bottom:8px', text: '🎉' }),
      createEl('h2', { text: 'Lesson Complete!' }),
      createEl('p', {
        className: 'muted-text',
        text: `Score: ${summary.correctCount} / ${summary.totalExercises} (${summary.accuracy}% accuracy)`
      }),
      createEl('div', { style: 'display:flex;justify-content:center;gap:12px;flex-wrap:wrap;margin:16px 0' }, [
        createEl('span', {
          className: 'badge badge-green',
          text: summary.alreadyCompleted
            ? 'Review complete (XP already claimed for this lesson)'
            : `+${summary.xpEarned} XP Earned`
        }),
        createEl('span', { className: 'badge badge-indigo', text: `🔥 Streak: ${summary.xpSummary.currentStreak} days` })
      ])
    ]);

    if (summary.newlyUnlocked && summary.newlyUnlocked.length > 0) {
      summary.newlyUnlocked.forEach((ach) => {
        card.appendChild(createEl('div', { className: 'alert alert-success' }, [
          createEl('span', { text: `${ach.icon} Achievement Unlocked: ${ach.title} — ${ach.description}` })
        ]));
      });
    }

    card.appendChild(createEl('button', {
      type: 'button',
      className: 'btn btn-primary btn-lg',
      text: 'Back to Learning Path',
      onClick: onExit
    }));
    stage.appendChild(card);
  }

  window.LingoLessons = { renderLearnHub };
})();
