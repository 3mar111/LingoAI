(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;

  function renderQuizModule(stage, appState) {
    clearEl(stage);
    const { profile, progress, config } = appState;

    const setup = {
      unitId: progress.course.units[0]?.id || 'unit_1',
      topic: 'Everyday Communication',
      exerciseType: 'mixed',
      questionCount: 5
    };

    const card = createEl('div', { className: 'card' });
    card.appendChild(createEl('h2', { text: '🧠 AI-Generated Quizzes' }));
    card.appendChild(createEl('p', {
      className: 'muted-text',
      text: 'Generate a fresh 5-question quiz powered by the backend OpenAI service and validated on the server.'
    }));

    const unitSelect = createEl('select', { className: 'select' });
    progress.course.units.forEach((u) => {
      unitSelect.appendChild(createEl('option', { value: u.id, text: `Unit ${u.order}: ${u.title}` }));
    });
    unitSelect.addEventListener('change', (e) => {
      setup.unitId = e.target.value;
      const uObj = progress.course.units.find((u) => u.id === setup.unitId);
      if (uObj) {
        setup.topic = uObj.title;
        topicInput.value = uObj.title;
      }
    });

    const topicInput = createEl('input', {
      className: 'input',
      type: 'text',
      value: setup.topic,
      placeholder: 'e.g. Ordering food, Present tense, Travel...'
    });
    topicInput.addEventListener('input', (e) => { setup.topic = e.target.value; });

    const typeSelect = createEl('select', { className: 'select' }, [
      createEl('option', { value: 'mixed', text: 'Mixed Question Types' }),
      createEl('option', { value: 'multiple_choice', text: 'Multiple Choice' }),
      createEl('option', { value: 'translation', text: 'Translation' }),
      createEl('option', { value: 'fill_blank', text: 'Fill in the Blanks' }),
      createEl('option', { value: 'vocabulary', text: 'Vocabulary' }),
      createEl('option', { value: 'grammar', text: 'Grammar' }),
      createEl('option', { value: 'sentence_ordering', text: 'Sentence Ordering' })
    ]);
    typeSelect.addEventListener('change', (e) => { setup.exerciseType = e.target.value; });

    const formGrid = createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:14px;margin:16px 0' }, [
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Unit' }), unitSelect]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Topic' }), topicInput]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Exercise Type' }), typeSelect])
    ]);
    card.appendChild(formGrid);

    const errorHolder = createEl('div');
    card.appendChild(errorHolder);

    const startBtn = createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: '✨ Generate 5-Question AI Quiz',
      onClick: async () => {
        clearEl(errorHolder);
        startBtn.disabled = true;
        startBtn.textContent = 'Generating quiz via OpenAI...';
        try {
          const res = await apiRequest('/api/quiz', {
            method: 'POST',
            body: {
              targetLanguage: profile.targetLanguage,
              nativeLanguage: profile.nativeLanguage,
              level: profile.proficiencyLevel,
              unitId: setup.unitId,
              topic: setup.topic.trim() || 'Everyday Communication',
              exerciseType: setup.exerciseType,
              questionCount: setup.questionCount
            }
          });
          playQuiz(stage, appState, res.quiz, () => renderQuizModule(stage, appState));
        } catch (err) {
          const msg = formatApiErrorMessage(err);
          errorHolder.appendChild(createEl('div', { className: 'alert alert-error' }, [
            createEl('div', {}, [
              createEl('strong', { text: `Quiz Error (${err.code || 'ERROR'}): ` }),
              createEl('span', { text: msg })
            ])
          ]));
          startBtn.disabled = false;
          startBtn.textContent = '✨ Generate 5-Question AI Quiz';
        }
      }
    });

    card.appendChild(startBtn);
    stage.appendChild(card);

    // Recent Quizzes Table
    if (progress.analytics.recentQuizzes?.length > 0) {
      const hist = createEl('div', { className: 'card', style: 'margin-top:18px' }, [
        createEl('h3', { text: 'Recent Quiz Results' })
      ]);
      const list = createEl('div', { className: 'activity-list' });
      progress.analytics.recentQuizzes.slice(0, 5).forEach((q) => {
        const langObj = config.languages.find((l) => l.code === q.language);
        list.appendChild(createEl('div', { className: 'activity-row' }, [
          createEl('div', {}, [
            createEl('strong', { text: `${langObj?.flag || ''} ${q.topic} (${q.level})` }),
            createEl('div', { className: 'muted-text', text: `${q.correct_answers}/${q.total_questions} correct • ${q.accuracy}%` })
          ]),
          createEl('span', { className: 'badge badge-green', text: `+${q.xp_earned} XP` })
        ]));
      });
      hist.appendChild(list);
      stage.appendChild(hist);
    }
  }

  function playQuiz(stage, appState, quiz, onRestart) {
    let idx = 0;
    const answers = new Map();
    let tokenBuild = [];

    function drawQuestion() {
      clearEl(stage);
      const q = quiz.questions[idx];
      const total = quiz.questions.length;
      const pct = Math.round(((idx + 1) / total) * 100);
      const currentVal = answers.get(q.id) || '';

      const card = createEl('div', { className: 'card lesson-player-card' });
      card.appendChild(createEl('div', { style: 'display:flex;justify-content:space-between;align-items:center;margin-bottom:10px' }, [
        createEl('span', { className: 'badge badge-indigo', text: `Question ${idx + 1} of ${total}` }),
        createEl('span', { className: 'muted-text', text: `${quiz.topic} • ${quiz.level}` })
      ]));
      card.appendChild(createEl('div', { className: 'progress-track', style: 'margin-bottom:16px' }, [
        createEl('div', { className: 'progress-fill', style: `width:${pct}%` })
      ]));

      card.appendChild(createEl('h3', { text: q.prompt }));
      if (q.targetText) {
        card.appendChild(createEl('div', { className: 'card', style: 'background:var(--surface-alt);margin:10px 0;font-weight:700', text: q.targetText }));
      }

      if (q.type === 'sentence_ordering' && q.tokens?.length) {
        const tray = createEl('div', { className: 'tile-tray' });
        if (tokenBuild.length === 0) {
          tray.appendChild(createEl('span', { className: 'muted-text', text: 'Click words below to order the sentence...' }));
        } else {
          tokenBuild.forEach((b, i) => {
            tray.appendChild(createEl('button', {
              type: 'button',
              className: 'word-tile',
              text: b.word,
              onClick: () => {
                tokenBuild.splice(i, 1);
                answers.set(q.id, tokenBuild.map((x) => x.word).join(' '));
                drawQuestion();
              }
            }));
          });
        }
        card.appendChild(tray);

        const bank = createEl('div', { style: 'display:flex;flex-wrap:wrap;gap:8px;margin:10px 0' });
        q.tokens.forEach((w, ti) => {
          const used = tokenBuild.some((b) => b.ti === ti);
          bank.appendChild(createEl('button', {
            type: 'button',
            className: `word-tile ${used ? 'used' : ''}`,
            disabled: used ? 'disabled' : null,
            text: w,
            onClick: () => {
              tokenBuild.push({ ti, word: w });
              answers.set(q.id, tokenBuild.map((x) => x.word).join(' '));
              drawQuestion();
            }
          }));
        });
        card.appendChild(bank);
      } else if (q.options && q.options.length > 0) {
        const list = createEl('div', { className: 'option-list' });
        q.options.forEach((opt) => {
          list.appendChild(createEl('button', {
            type: 'button',
            className: `option-btn ${currentVal === opt ? 'selected' : ''}`,
            text: opt,
            onClick: () => {
              answers.set(q.id, opt);
              drawQuestion();
            }
          }));
        });
        card.appendChild(list);
      } else {
        const inp = createEl('input', {
          className: 'input',
          type: 'text',
          placeholder: 'Type your answer...',
          value: currentVal
        });
        inp.addEventListener('input', (e) => { answers.set(q.id, e.target.value); });
        card.appendChild(inp);
      }

      const isLast = idx === total - 1;
      const actionBtn = createEl('button', {
        type: 'button',
        className: 'btn btn-primary',
        text: isLast ? 'Submit Quiz' : 'Next Question',
        onClick: async () => {
          if (!(answers.get(q.id) || '').trim()) {
            showToast('Please select or enter an answer.', 'warning');
            return;
          }
          if (!isLast) {
            idx += 1;
            tokenBuild = [];
            drawQuestion();
            return;
          }
          actionBtn.disabled = true;
          actionBtn.textContent = 'Grading on server...';
          try {
            const payload = quiz.questions.map((item) => ({
              questionId: item.id,
              answer: answers.get(item.id) || ''
            }));
            const res = await apiRequest('/api/quiz/submit', {
              method: 'POST',
              body: {
                quizId: quiz.quizId,
                answers: payload,
                localDate: getLocalDateStr()
              }
            });
            await appState.refreshAll();
            renderQuizResults(stage, res.result, onRestart);
          } catch (err) {
            showToast(formatApiErrorMessage(err), 'error');
            actionBtn.disabled = false;
            actionBtn.textContent = 'Submit Quiz';
          }
        }
      });

      card.appendChild(createEl('div', { style: 'display:flex;justify-content:space-between;margin-top:18px' }, [
        createEl('button', {
          type: 'button',
          className: 'btn btn-outline',
          text: 'Cancel',
          onClick: onRestart
        }),
        actionBtn
      ]));
      stage.appendChild(card);
    }

    drawQuestion();
  }

  function renderQuizResults(stage, result, onRestart) {
    clearEl(stage);
    const card = createEl('div', { className: 'card lesson-player-card' }, [
      createEl('h2', { text: '📊 Quiz Results' }),
      createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap;margin:12px 0' }, [
        createEl('span', { className: 'badge badge-indigo', text: `Score: ${result.correctAnswers} / ${result.totalQuestions}` }),
        createEl('span', { className: 'badge badge-green', text: `Accuracy: ${result.accuracy}%` }),
        createEl('span', { className: 'badge badge-amber', text: `+${result.xpEarned} XP` })
      ])
    ]);

    result.results.forEach((item, i) => {
      card.appendChild(createEl('div', { className: `alert ${item.isCorrect ? 'alert-success' : 'alert-error'}` }, [
        createEl('div', {}, [
          createEl('strong', { text: `Q${i + 1}: ${item.prompt}` }),
          createEl('div', { text: `Your answer: ${item.userAnswer || '(blank)'} • Correct: ${item.correctAnswer}` }),
          createEl('small', { text: item.explanation })
        ])
      ]));
    });

    card.appendChild(createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: 'Take Another Quiz',
      onClick: onRestart
    }));
    stage.appendChild(card);
  }

  window.LingoQuiz = { renderQuizModule };
})();
