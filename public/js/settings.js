(function () {
  const { createEl, clearEl, apiRequest, showToast, getLocalDateStr, formatApiErrorMessage } = window.LingoApi;
  const { t, setInterfaceLanguage } = window.LingoI18n;

  function renderSettings(container, appState) {
    clearEl(container);
    const { profile, config } = appState;

    container.appendChild(createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: `⚙️ ${t('navSettings')}` }),
        createEl('p', { className: 'muted-text', text: 'Configure appearance, preferences, AI diagnostics, send feedback, or manage stored progress.' })
      ])
    ]));

    // Preferences Card
    const prefCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' }, [
      createEl('h3', { text: 'Application Preferences' })
    ]);

    const draft = {
      name: profile.name,
      nativeLanguage: profile.nativeLanguage,
      interfaceLanguage: profile.interfaceLanguage,
      targetLanguage: profile.targetLanguage,
      proficiencyLevel: profile.proficiencyLevel,
      dailyGoalMinutes: profile.dailyGoalMinutes,
      soundEnabled: profile.soundEnabled,
      notificationsEnabled: profile.notificationsEnabled,
      theme: profile.theme || 'light'
    };

    const nameInp = createEl('input', { className: 'input', type: 'text', value: draft.name });
    nameInp.addEventListener('input', (e) => { draft.name = e.target.value; });

    const themeSel = createEl('select', { className: 'select' }, [
      createEl('option', { value: 'light', text: 'Light Mode' }),
      createEl('option', { value: 'dark', text: 'Dark Mode' })
    ]);
    themeSel.value = draft.theme;
    themeSel.addEventListener('change', (e) => {
      draft.theme = e.target.value;
      document.documentElement.setAttribute('data-theme', draft.theme);
    });

    const ifaceSel = createEl('select', { className: 'select' });
    config.languages.forEach((l) => {
      const o = createEl('option', { value: l.code, text: `${l.flag} ${l.name} (${l.nativeName})` });
      if (l.code === draft.interfaceLanguage) o.selected = true;
      ifaceSel.appendChild(o);
    });
    ifaceSel.addEventListener('change', (e) => { draft.interfaceLanguage = e.target.value; });

    const soundCb = createEl('input', { type: 'checkbox' });
    soundCb.checked = draft.soundEnabled;
    soundCb.addEventListener('change', (e) => { draft.soundEnabled = e.target.checked; });

    const notifCb = createEl('input', { type: 'checkbox' });
    notifCb.checked = draft.notificationsEnabled;
    notifCb.addEventListener('change', (e) => { draft.notificationsEnabled = e.target.checked; });

    prefCard.appendChild(createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:14px;margin:12px 0' }, [
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Name' }), nameInp]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Interface Language' }), ifaceSel]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Theme' }), themeSel])
    ]));

    prefCard.appendChild(createEl('div', { style: 'display:flex;gap:20px;flex-wrap:wrap;margin-bottom:14px' }, [
      createEl('label', { style: 'display:flex;align-items:center;gap:8px;font-weight:600' }, [soundCb, createEl('span', { text: 'Sound effects & speech playback' })]),
      createEl('label', { style: 'display:flex;align-items:center;gap:8px;font-weight:600' }, [notifCb, createEl('span', { text: 'Daily reminder notifications' })])
    ]));

    prefCard.appendChild(createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: t('saveChanges'),
      onClick: async () => {
        try {
          const res = await apiRequest('/api/profile', {
            method: 'PUT',
            body: { ...draft, name: draft.name.trim() || 'Learner', localDate: getLocalDateStr() }
          });
          setInterfaceLanguage(res.profile.interfaceLanguage);
          await appState.refreshAll();
          showToast('Settings saved!', 'success');
          renderSettings(container, appState);
        } catch (err) {
          showToast(formatApiErrorMessage(err), 'error');
        }
      }
    }));
    container.appendChild(prefCard);

    // AI Service Diagnostics Card
    const diagCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' }, [
      createEl('h3', { text: '🩺 AI & Backend Diagnostics' }),
      createEl('p', { className: 'muted-text', text: 'Verify backend connectivity, .env configuration, and live OpenAI API authentication.' }),
      createEl('button', {
        type: 'button',
        className: 'btn btn-secondary',
        text: 'Run Live Diagnostics',
        onClick: () => appState.openDiagnosticsModal()
      })
    ]);
    container.appendChild(diagCard);

    // Send Feedback Card (inline working form)
    const fbCard = createEl('div', { className: 'card', style: 'margin-bottom:18px' });
    fbCard.appendChild(createEl('h3', { text: `💬 ${t('sendFeedback')}` }));
    fbCard.appendChild(buildFeedbackForm(config));
    container.appendChild(fbCard);

    // Danger Zone: Reset Progress
    const dangerCard = createEl('div', { className: 'card', style: 'border-color:rgba(239,68,68,0.4)' }, [
      createEl('h3', { style: 'color:var(--error)', text: '⚠️ Reset Learning Progress' }),
      createEl('p', { className: 'muted-text', text: 'This permanently clears your XP, streaks, completed lessons, quiz history, vocabulary mastery, and tutor chat history.' }),
      createEl('button', {
        type: 'button',
        className: 'btn btn-danger',
        text: 'Reset All Progress',
        onClick: () => openResetConfirmationModal(appState, () => renderSettings(container, appState))
      })
    ]);
    container.appendChild(dangerCard);
  }

  function buildFeedbackForm(config, onSubmitted) {
    const wrap = createEl('div');
    let category = config.feedbackCategories[0] || 'Bug Report';
    let message = '';
    let rating = '';
    let submitting = false;

    const catSel = createEl('select', { className: 'select' });
    config.feedbackCategories.forEach((c) => {
      catSel.appendChild(createEl('option', { value: c, text: c }));
    });
    catSel.addEventListener('change', (e) => { category = e.target.value; });

    const ratingSel = createEl('select', { className: 'select' }, [
      createEl('option', { value: '', text: 'Optional rating (1-5)' }),
      createEl('option', { value: '5', text: '5 — Excellent' }),
      createEl('option', { value: '4', text: '4 — Good' }),
      createEl('option', { value: '3', text: '3 — Average' }),
      createEl('option', { value: '2', text: '2 — Needs improvement' }),
      createEl('option', { value: '1', text: '1 — Poor' })
    ]);
    ratingSel.addEventListener('change', (e) => { rating = e.target.value; });

    const msgArea = createEl('textarea', {
      className: 'textarea',
      rows: '3',
      maxlength: '2000',
      placeholder: 'Describe your feedback, bug report, or suggestion (minimum 5 characters)...'
    });
    msgArea.addEventListener('input', (e) => { message = e.target.value; });

    const statusHolder = createEl('div', { style: 'margin-top:10px' });
    const submitBtn = createEl('button', {
      type: 'button',
      className: 'btn btn-primary',
      text: 'Submit Feedback',
      onClick: async () => {
        if (submitting) return;
        clearEl(statusHolder);
        if (message.trim().length < 5) {
          statusHolder.appendChild(createEl('div', { className: 'alert alert-warning', text: 'Please write at least 5 characters before submitting.' }));
          return;
        }
        submitting = true;
        submitBtn.disabled = true;
        submitBtn.textContent = 'Saving feedback...';
        try {
          const res = await apiRequest('/api/feedback', {
            method: 'POST',
            body: {
              category,
              message: message.trim(),
              rating: rating ? Number(rating) : null
            }
          });
          message = '';
          msgArea.value = '';
          ratingSel.value = '';
          statusHolder.appendChild(createEl('div', { className: 'alert alert-success', text: `✅ ${res.message} (Reference #${res.feedback.id})` }));
          if (onSubmitted) onSubmitted(res);
        } catch (err) {
          // Preserve message on failure
          statusHolder.appendChild(createEl('div', { className: 'alert alert-error', text: formatApiErrorMessage(err) }));
        } finally {
          submitting = false;
          submitBtn.disabled = false;
          submitBtn.textContent = 'Submit Feedback';
        }
      }
    });

    wrap.appendChild(createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-top:10px' }, [
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Category' }), catSel]),
      createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Rating' }), ratingSel])
    ]));
    wrap.appendChild(createEl('div', { className: 'form-group' }, [createEl('label', { className: 'form-label', text: 'Message' }), msgArea]));
    wrap.appendChild(submitBtn);
    wrap.appendChild(statusHolder);
    return wrap;
  }

  function openResetConfirmationModal(appState, onResetDone) {
    const modalRoot = document.getElementById('modal-root');
    clearEl(modalRoot);
    modalRoot.classList.remove('hidden');

    const closeModal = () => modalRoot.classList.add('hidden');
    const confirmInput = createEl('input', {
      className: 'input',
      type: 'text',
      placeholder: 'Type RESET to confirm'
    });

    const card = createEl('div', { className: 'modal-card' }, [
      createEl('div', { className: 'modal-header' }, [
        createEl('h3', { style: 'margin:0;color:var(--error)', text: 'Confirm Progress Reset' }),
        createEl('button', { type: 'button', className: 'icon-btn', text: '✕', onClick: closeModal })
      ]),
      createEl('p', { text: 'Are you sure you want to delete all XP, streaks, completed lessons, quizzes, and chat history? Type RESET below to confirm.' }),
      createEl('div', { className: 'form-group' }, [confirmInput]),
      createEl('div', { style: 'display:flex;justify-content:flex-end;gap:10px' }, [
        createEl('button', { type: 'button', className: 'btn btn-outline', text: 'Cancel', onClick: closeModal }),
        createEl('button', {
          type: 'button',
          className: 'btn btn-danger',
          text: 'Confirm Reset',
          onClick: async () => {
            if (confirmInput.value.trim() !== 'RESET') {
              showToast('Type RESET exactly to confirm.', 'warning');
              return;
            }
            try {
              await apiRequest('/api/profile/reset', {
                method: 'POST',
                body: { confirmReset: 'RESET_ALL_PROGRESS' }
              });
              closeModal();
              await appState.refreshAll();
              showToast('Progress has been reset.', 'info');
              onResetDone();
            } catch (err) {
              showToast(formatApiErrorMessage(err), 'error');
            }
          }
        })
      ])
    ]);
    modalRoot.appendChild(card);
  }

  window.LingoSettings = { renderSettings, buildFeedbackForm };
})();
