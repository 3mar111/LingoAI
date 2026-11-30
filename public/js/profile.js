(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { t, setInterfaceLanguage } = window.LingoI18n;

  function renderProfile(container, appState) {
    clearEl(container);
    const { profile, progress, config } = appState;

    container.appendChild(createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: `👤 ${t('navProfile')}` }),
        createEl('p', { className: 'muted-text', text: 'Manage your learner profile and view earned achievements. Switching target language preserves progress in all courses.' })
      ])
    ]));

    // Summary Card
    const summary = createEl('div', { className: 'card', style: 'margin-bottom:18px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px' }, [
      createEl('div', {}, [
        createEl('h2', { style: 'margin-bottom:4px', text: profile.name }),
        createEl('p', { className: 'muted-text', text: `${profile.levelInfo.title} (Level ${profile.levelInfo.level}) • ${profile.totalXp} Total XP` })
      ]),
      createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [
        createEl('span', { className: 'badge badge-indigo', text: `🔥 Streak: ${profile.currentStreak} d` }),
        createEl('span', { className: 'badge badge-green', text: `🏅 Longest: ${profile.longestStreak} d` }),
        createEl('span', { className: 'badge badge-amber', text: `✅ Lessons: ${progress.analytics.totalCompletedLessons}` })
      ])
    ]);
    container.appendChild(summary);

    // Edit Preferences Card
    const formCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' }, [
      createEl('h3', { text: 'Learning Preferences' })
    ]);

    const draft = {
      name: profile.name,
      nativeLanguage: profile.nativeLanguage,
      interfaceLanguage: profile.interfaceLanguage,
      targetLanguage: profile.targetLanguage,
      proficiencyLevel: profile.proficiencyLevel,
      dailyGoalMinutes: profile.dailyGoalMinutes,
      learningGoals: [...profile.learningGoals]
    };

    const nameInp = createEl('input', { className: 'input', type: 'text', value: draft.name, maxlength: '60' });
    nameInp.addEventListener('input', (e) => { draft.name = e.target.value; });

    const makeLangSelect = (val, onChange) => {
      const s = createEl('select', { className: 'select' });
      config.languages.forEach((l) => {
        const o = createEl('option', { value: l.code, text: `${l.flag} ${l.name} (${l.nativeName})` });
        if (l.code === val) o.selected = true;
        s.appendChild(o);
      });
      s.addEventListener('change', (e) => onChange(e.target.value));
      return s;
    };

    const levelSel = createEl('select', { className: 'select' });
    config.levels.forEach((lv) => {
      const o = createEl('option', { value: lv.code, text: `${lv.code} — ${lv.label}` });
      if (lv.code === draft.proficiencyLevel) o.selected = true;
      levelSel.appendChild(o);
    });
    levelSel.addEventListener('change', (e) => { draft.proficiencyLevel = e.target.value; });

    const dailySel = createEl('select', { className: 'select' });
    config.dailyTargets.forEach((dt) => {
      const o = createEl('option', { value: String(dt.minutes), text: `${dt.minutes} min/day (${dt.xp} XP)` });
      if (dt.minutes === draft.dailyGoalMinutes) o.selected = true;
      dailySel.appendChild(o);
    });
    dailySel.addEventListener('change', (e) => { draft.dailyGoalMinutes = Number(e.target.value); });

    const formGrid = createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:14px 0' }, [
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Display Name' }), nameInp]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Native Language' }), makeLangSelect(draft.nativeLanguage, (v) => { draft.nativeLanguage = v; })]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Interface Language' }), makeLangSelect(draft.interfaceLanguage, (v) => { draft.interfaceLanguage = v; })]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Target Language' }), makeLangSelect(draft.targetLanguage, (v) => { draft.targetLanguage = v; })]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Proficiency Level' }), levelSel]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Daily Learning Target' }), dailySel])
    ]);
    formCard.appendChild(formGrid);

    const goalsWrap = createEl('div', { style: 'display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px' });
    config.learningGoals.forEach((g) => {
      const active = draft.learningGoals.includes(g);
      const btn = createEl('button', {
        type: 'button',
        className: `btn btn-sm ${active ? 'btn-primary' : 'btn-outline'}`,
        text: t(`goal_${g}`),
        onClick: () => {
          if (draft.learningGoals.includes(g)) {
            if (draft.learningGoals.length > 1) {
              draft.learningGoals = draft.learningGoals.filter((x) => x !== g);
              btn.className = 'btn btn-sm btn-outline';
            }
          } else {
            draft.learningGoals.push(g);
            btn.className = 'btn btn-sm btn-primary';
          }
        }
      });
      goalsWrap.appendChild(btn);
    });
    formCard.appendChild(createEl('div', { className: 'form-label', style: 'margin-bottom:8px', text: 'Learning Goals' }));
    formCard.appendChild(goalsWrap);

    const saveBtn = createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: t('saveChanges'),
      onClick: async () => {
        if (!draft.name.trim()) {
          showToast('Name cannot be empty.', 'warning');
          return;
        }
        saveBtn.disabled = true;
        try {
          const res = await apiRequest('/api/profile', {
            method: 'PUT',
            body: { ...draft, name: draft.name.trim(), localDate: getLocalDateStr() }
          });
          setInterfaceLanguage(res.profile.interfaceLanguage);
          await appState.refreshAll();
          showToast('Profile updated! Course progress for other languages remains saved.', 'success');
          renderProfile(container, appState);
        } catch (err) {
          showToast(formatApiErrorMessage(err), 'error');
        } finally {
          saveBtn.disabled = false;
        }
      }
    });
    formCard.appendChild(saveBtn);
    container.appendChild(formCard);

    // Achievements Grid
    const achCard = createEl('div', { className: 'card' }, [
      createEl('h3', { text: '🏆 Achievements' })
    ]);
    const achGrid = createEl('div', { className: 'achievements-grid', style: 'margin-top:12px' });
    progress.analytics.achievements.forEach((a) => {
      achGrid.appendChild(createEl('div', { className: `achievement-card ${a.unlocked ? '' : 'locked'}` }, [
        createEl('span', { className: 'achievement-icon', text: a.icon }),
        createEl('div', {}, [
          createEl('strong', { text: a.title }),
          createEl('div', { className: 'muted-text', style: 'font-size:0.82rem', text: a.description }),
          createEl('span', {
            className: `badge ${a.unlocked ? 'badge-green' : 'badge-indigo'}`,
            style: 'margin-top:6px',
            text: a.unlocked ? 'Unlocked' : 'Locked'
          })
        ])
      ]));
    });
    achCard.appendChild(achGrid);
    container.appendChild(achCard);
  }

  window.LingoProfile = { renderProfile };
})();
