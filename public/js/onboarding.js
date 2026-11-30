(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr } = window.LingoApi;
  const { t, setInterfaceLanguage } = window.LingoI18n;

  function renderOnboarding(appState, onComplete) {
    const root = document.getElementById('onboarding-card');
    const stepLabel = document.getElementById('onboarding-step-label');
    const progressFill = document.getElementById('onboarding-progress-fill');
    const config = appState.config;

    const draft = {
      step: 1,
      name: appState.profile.name && appState.profile.name !== 'Learner' ? appState.profile.name : '',
      nativeLanguage: appState.profile.nativeLanguage || 'en',
      interfaceLanguage: appState.profile.interfaceLanguage || 'en',
      targetLanguage: appState.profile.targetLanguage || 'es',
      allowSameLanguage: false,
      proficiencyLevel: appState.profile.proficiencyLevel || 'A0',
      learningGoals: appState.profile.learningGoals?.length ? [...appState.profile.learningGoals] : ['daily_conversation'],
      dailyGoalMinutes: appState.profile.dailyGoalMinutes || 10,
      nativeSearch: '',
      targetSearch: ''
    };

    function draw() {
      clearEl(root);
      stepLabel.textContent = `${draft.step} / 9`;
      progressFill.style.width = `${Math.round((draft.step / 9) * 100)}%`;

      if (draft.step === 1) {
        root.appendChild(createEl('div', { className: 'brand-lockup', style: 'margin-bottom:16px' }, [
          createEl('img', { src: '/assets/icons/logo.svg', alt: 'LingoAI', className: 'brand-logo' }),
          createEl('span', { className: 'brand-name', text: 'LingoAI' })
        ]));
        root.appendChild(createEl('h1', { className: 'page-title', text: t('onbWelcomeTitle') }));
        root.appendChild(createEl('p', { className: 'muted-text', text: t('onbWelcomeDesc') }));
        root.appendChild(createEl('div', { className: 'alert alert-info' }, [
          createEl('span', { text: 'Interactive sequential courses, AI tutor conversations, smart quizzes, vocabulary flashcards, grammar lessons, and pronunciation feedback — all saved locally in SQLite.' })
        ]));
        root.appendChild(createEl('div', { className: 'onboarding-actions' }, [
          createEl('span', {}),
          createEl('button', {
            className: 'btn btn-primary btn-lg',
            type: 'button',
            text: t('getStarted'),
            onClick: () => { draft.step = 2; draw(); }
          })
        ]));
        return;
      }

      if (draft.step === 2) {
        root.appendChild(createEl('h2', { text: t('onbNameTitle') }));
        root.appendChild(createEl('p', { className: 'muted-text', text: t('onbNameHint') }));
        const input = createEl('input', {
          className: 'input',
          type: 'text',
          maxlength: '60',
          placeholder: 'e.g. Alex, Sara, Omar...',
          value: draft.name
        });
        input.addEventListener('input', (e) => { draft.name = e.target.value; });
        root.appendChild(createEl('div', { className: 'form-group' }, [input]));
        addNavButtons(() => {
          const clean = draft.name.trim();
          if (!clean) {
            showToast('Please enter your name to continue.', 'warning');
            return false;
          }
          draft.name = clean;
          return true;
        });
        return;
      }

      if (draft.step === 3) {
        root.appendChild(createEl('h2', { text: t('onbNativeTitle') }));
        const searchInput = createEl('input', {
          className: 'input',
          type: 'search',
          placeholder: t('searchLanguage'),
          value: draft.nativeSearch
        });
        const grid = createEl('div', { className: 'choice-grid' });
        const fillGrid = () => {
          clearEl(grid);
          const q = draft.nativeSearch.trim().toLowerCase();
          config.languages
            .filter((l) => !q || l.name.toLowerCase().includes(q) || l.nativeName.toLowerCase().includes(q))
            .forEach((lang) => {
              const card = createEl('button', {
                type: 'button',
                className: `choice-card ${draft.nativeLanguage === lang.code ? 'selected' : ''}`,
                onClick: () => {
                  draft.nativeLanguage = lang.code;
                  draw();
                }
              }, [
                createEl('strong', { text: `${lang.flag} ${lang.name}` }),
                createEl('span', { className: 'muted-text', text: lang.nativeName })
              ]);
              grid.appendChild(card);
            });
        };
        searchInput.addEventListener('input', (e) => {
          draft.nativeSearch = e.target.value;
          fillGrid();
        });
        fillGrid();
        root.appendChild(searchInput);
        root.appendChild(grid);
        addNavButtons();
        return;
      }

      if (draft.step === 4) {
        root.appendChild(createEl('h2', { text: t('onbInterfaceTitle') }));
        root.appendChild(createEl('p', { className: 'muted-text', text: t('onbInterfaceHint') }));
        const grid = createEl('div', { className: 'choice-grid' });
        config.languages.forEach((lang) => {
          grid.appendChild(createEl('button', {
            type: 'button',
            className: `choice-card ${draft.interfaceLanguage === lang.code ? 'selected' : ''}`,
            onClick: () => {
              draft.interfaceLanguage = lang.code;
              setInterfaceLanguage(lang.code);
              draw();
            }
          }, [
            createEl('strong', { text: `${lang.flag} ${lang.name}` }),
            createEl('span', { className: 'muted-text', text: `${lang.nativeName} (${lang.dir.toUpperCase()})` })
          ]));
        });
        root.appendChild(grid);
        addNavButtons();
        return;
      }

      if (draft.step === 5) {
        root.appendChild(createEl('h2', { text: t('onbTargetTitle') }));
        const searchInput = createEl('input', {
          className: 'input',
          type: 'search',
          placeholder: t('searchLanguage'),
          value: draft.targetSearch
        });
        const grid = createEl('div', { className: 'choice-grid' });
        const fillGrid = () => {
          clearEl(grid);
          const q = draft.targetSearch.trim().toLowerCase();
          config.languages
            .filter((l) => !q || l.name.toLowerCase().includes(q) || l.nativeName.toLowerCase().includes(q))
            .forEach((lang) => {
              grid.appendChild(createEl('button', {
                type: 'button',
                className: `choice-card ${draft.targetLanguage === lang.code ? 'selected' : ''}`,
                onClick: () => {
                  draft.targetLanguage = lang.code;
                  draw();
                }
              }, [
                createEl('strong', { text: `${lang.flag} ${lang.name}` }),
                createEl('span', { className: 'muted-text', text: lang.nativeName })
              ]));
            });
        };
        searchInput.addEventListener('input', (e) => {
          draft.targetSearch = e.target.value;
          fillGrid();
        });
        fillGrid();
        root.appendChild(searchInput);
        root.appendChild(grid);

        if (draft.targetLanguage === draft.nativeLanguage) {
          const cb = createEl('input', { type: 'checkbox' });
          cb.checked = draft.allowSameLanguage;
          cb.addEventListener('change', (e) => { draft.allowSameLanguage = e.target.checked; });
          root.appendChild(createEl('div', { className: 'alert alert-warning' }, [
            createEl('div', {}, [
              createEl('div', { text: t('onbSameLangWarn') }),
              createEl('label', { style: 'display:flex;align-items:center;gap:8px;margin-top:6px;font-weight:600;' }, [
                cb,
                createEl('span', { text: t('onbAllowSameLang') })
              ])
            ])
          ]));
        }

        addNavButtons(() => {
          if (draft.targetLanguage === draft.nativeLanguage && !draft.allowSameLanguage) {
            showToast('Please choose a different target language or confirm the option below.', 'warning');
            return false;
          }
          return true;
        });
        return;
      }

      if (draft.step === 6) {
        root.appendChild(createEl('h2', { text: t('onbLevelTitle') }));
        const grid = createEl('div', { className: 'option-list' });
        config.levels.forEach((lvl) => {
          grid.appendChild(createEl('button', {
            type: 'button',
            className: `choice-card ${draft.proficiencyLevel === lvl.code ? 'selected' : ''}`,
            onClick: () => { draft.proficiencyLevel = lvl.code; draw(); }
          }, [
            createEl('strong', { text: `${lvl.label} (${lvl.code})` }),
            createEl('span', { className: 'muted-text', text: lvl.shortDesc })
          ]));
        });
        root.appendChild(grid);
        addNavButtons();
        return;
      }

      if (draft.step === 7) {
        root.appendChild(createEl('h2', { text: t('onbGoalsTitle') }));
        const grid = createEl('div', { className: 'choice-grid' });
        config.learningGoals.forEach((goal) => {
          const isSelected = draft.learningGoals.includes(goal);
          grid.appendChild(createEl('button', {
            type: 'button',
            className: `choice-card ${isSelected ? 'selected' : ''}`,
            onClick: () => {
              if (isSelected && draft.learningGoals.length > 1) {
                draft.learningGoals = draft.learningGoals.filter((g) => g !== goal);
              } else if (!isSelected) {
                draft.learningGoals.push(goal);
              }
              draw();
            }
          }, [
            createEl('strong', { text: t(`goal_${goal}`) })
          ]));
        });
        root.appendChild(grid);
        addNavButtons();
        return;
      }

      if (draft.step === 8) {
        root.appendChild(createEl('h2', { text: t('onbDailyTitle') }));
        const grid = createEl('div', { className: 'choice-grid' });
        config.dailyTargets.forEach((dt) => {
          grid.appendChild(createEl('button', {
            type: 'button',
            className: `choice-card ${draft.dailyGoalMinutes === dt.minutes ? 'selected' : ''}`,
            onClick: () => { draft.dailyGoalMinutes = dt.minutes; draw(); }
          }, [
            createEl('strong', { text: `${dt.minutes} min / day` }),
            createEl('span', { className: 'muted-text', text: `${dt.xp} XP daily target` })
          ]));
        });
        root.appendChild(grid);
        addNavButtons();
        return;
      }

      if (draft.step === 9) {
        const targetLangObj = config.languages.find((l) => l.code === draft.targetLanguage);
        root.appendChild(createEl('h2', { text: t('onbPathTitle') }));
        root.appendChild(createEl('p', {
          className: 'muted-text',
          text: `Prepared for ${draft.name} • ${targetLangObj?.flag || ''} ${targetLangObj?.name || draft.targetLanguage} (${draft.proficiencyLevel}) • ${draft.dailyGoalMinutes} min/day`
        }));

        const unitsPreview = [
          'Unit 1: First Steps (Greetings, Introductions, Basics, Numbers, Simple Sentences)',
          'Unit 2: Everyday Communication (Family, Food & Drinks, Daily Activities, Questions)',
          'Unit 3: Grammar Foundations (Pronouns, Present Tense, Articles, Structure, Negation)',
          'Unit 4: Real-World Situations (Travel, School, Workplace, Technology)'
        ];
        const list = createEl('div', { className: 'activity-list', style: 'margin:16px 0' });
        unitsPreview.forEach((u, idx) => {
          list.appendChild(createEl('div', { className: 'activity-row' }, [
            createEl('span', { text: `${idx === 0 ? '🔓' : '🧭'} ${u}` })
          ]));
        });
        root.appendChild(list);

        const finishBtn = createEl('button', {
          type: 'button',
          className: 'btn btn-accent btn-lg',
          text: t('finishSetup'),
          onClick: async () => {
            finishBtn.disabled = true;
            finishBtn.textContent = t('loading');
            try {
              const res = await apiRequest('/api/profile', {
                method: 'PUT',
                body: {
                  name: draft.name,
                  nativeLanguage: draft.nativeLanguage,
                  interfaceLanguage: draft.interfaceLanguage,
                  targetLanguage: draft.targetLanguage,
                  proficiencyLevel: draft.proficiencyLevel,
                  learningGoals: draft.learningGoals,
                  dailyGoalMinutes: draft.dailyGoalMinutes,
                  onboardingCompleted: true,
                  localDate: getLocalDateStr()
                }
              });
              onComplete(res.profile);
            } catch (err) {
              showToast(window.LingoApi.formatApiErrorMessage(err), 'error');
              finishBtn.disabled = false;
              finishBtn.textContent = t('finishSetup');
            }
          }
        });

        root.appendChild(createEl('div', { className: 'onboarding-actions' }, [
          createEl('button', {
            type: 'button',
            className: 'btn btn-outline',
            text: t('back'),
            onClick: () => { draft.step = 8; draw(); }
          }),
          finishBtn
        ]));
      }
    }

    function addNavButtons(onNextValidate) {
      root.appendChild(createEl('div', { className: 'onboarding-actions' }, [
        createEl('button', {
          type: 'button',
          className: 'btn btn-outline',
          text: t('back'),
          onClick: () => { draft.step = Math.max(1, draft.step - 1); draw(); }
        }),
        createEl('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: t('next'),
          onClick: () => {
            if (onNextValidate && !onNextValidate()) return;
            draft.step = Math.min(9, draft.step + 1);
            draw();
          }
        })
      ]));
    }

    draw();
  }

  window.LingoOnboarding = { renderOnboarding };
})();
