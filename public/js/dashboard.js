(function () {
  const { createEl, clearEl } = window.LingoApi;
  const { t } = window.LingoI18n;

  function renderDashboard(container, appState) {
    clearEl(container);
    const { profile, progress, config } = appState;
    const stats = progress.stats;
    const analytics = progress.analytics;
    const course = progress.course;
    const challenge = progress.dailyChallenge;
    const targetLangObj = config.languages.find((l) => l.code === profile.targetLanguage);

    // Welcome Banner
    const banner = createEl('section', { className: 'welcome-banner' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: t('welcomeBack', { name: profile.name }) }),
        createEl('p', {
          className: 'muted-text',
          text: `${t('learningTargetLabel')}: ${targetLangObj?.flag || ''} ${targetLangObj?.name || profile.targetLanguage} • Level ${profile.proficiencyLevel} • ${stats.levelInfo.title} (Lv.${stats.levelInfo.level})`
        })
      ]),
      createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [
        createEl('button', {
          type: 'button',
          className: 'btn btn-accent',
          text: `🧭 ${t('continueLearning')}`,
          onClick: () => appState.navigate('learn')
        }),
        createEl('button', {
          type: 'button',
          className: 'btn btn-outline',
          style: 'background:rgba(255,255,255,0.14);color:#fff;border-color:rgba(255,255,255,0.28);',
          text: `🤖 ${t('navTutor')}`,
          onClick: () => appState.navigate('tutor')
        })
      ])
    ]);
    container.appendChild(banner);

    // 6 Statistics Cards
    const statItems = [
      { icon: '🎖️', value: `Lv.${stats.levelInfo.level} (${stats.levelInfo.title})`, label: t('statLevel') },
      { icon: '⚡', value: `${stats.totalXp} XP`, label: t('statTotalXp') },
      { icon: '🔥', value: `${stats.currentStreak} d`, label: t('statStreak') },
      { icon: '✅', value: `${analytics.completedLessonsCurrentLang}`, label: t('statCompleted') },
      { icon: '🎯', value: `${analytics.learningAccuracy}%`, label: t('statAccuracy') },
      { icon: '⏱️', value: `${analytics.totalLearningMinutes} min`, label: t('statTime') }
    ];
    const statsGrid = createEl('section', { className: 'stats-grid' });
    statItems.forEach((s) => {
      statsGrid.appendChild(createEl('div', { className: 'stat-card' }, [
        createEl('span', { className: 'stat-icon', text: s.icon }),
        createEl('div', { className: 'stat-value', text: s.value }),
        createEl('div', { className: 'stat-label', text: s.label })
      ]));
    });
    container.appendChild(statsGrid);

    // Daily Goal + Continue Learning + Daily Challenge
    const grid = createEl('section', { className: 'dashboard-grid' });

    // Left: Continue Learning + Daily Goal
    const leftCol = createEl('div', { style: 'display:flex;flex-direction:column;gap:18px;' });

    const nextLesson = course.nextLesson;
    const currentUnit = course.units.find((u) => u.id === nextLesson?.unitId) || course.units[0];
    const continueCard = createEl('div', { className: 'card continue-card' }, [
      createEl('div', {}, [
        createEl('div', { className: 'section-title' }, [
          createEl('span', { text: `🧭 ${t('continueLearning')}` }),
          createEl('span', { className: 'badge badge-indigo', text: `${currentUnit?.progressPercent || 0}%` })
        ]),
        createEl('h3', { text: currentUnit ? `Unit ${currentUnit.order}: ${currentUnit.title}` : 'Unit 1' }),
        createEl('p', {
          className: 'muted-text',
          text: nextLesson ? `Next: ${nextLesson.title}` : 'All current lessons completed!'
        }),
        createEl('div', { className: 'progress-track', style: 'margin-top:10px' }, [
          createEl('div', { className: 'progress-fill', style: `width:${currentUnit?.progressPercent || 0}%` })
        ])
      ]),
      createEl('div', { style: 'display:flex;gap:10px;flex-wrap:wrap' }, [
        createEl('button', {
          type: 'button',
          className: 'btn btn-primary',
          text: nextLesson ? `${t('continueBtn')}: ${nextLesson.title}` : t('navLearn'),
          onClick: () => {
            if (nextLesson) {
              appState.navigate('learn', { openLessonId: nextLesson.id });
            } else {
              appState.navigate('learn');
            }
          }
        })
      ])
    ]);
    leftCol.appendChild(continueCard);

    const dailyPct = Math.min(100, Math.round(((stats.dailyXp || 0) / Math.max(1, stats.dailyXpTarget || 30)) * 100));
    const remaining = Math.max(0, (stats.dailyXpTarget || 30) - (stats.dailyXp || 0));
    const goalCard = createEl('div', { className: 'card' }, [
      createEl('div', { className: 'section-title' }, [
        createEl('span', { text: `🎯 ${t('dailyGoal')}` }),
        createEl('span', { className: `badge ${remaining === 0 ? 'badge-green' : 'badge-indigo'}`, text: `${stats.dailyXp} / ${stats.dailyXpTarget} XP` })
      ]),
      createEl('div', { className: 'progress-track', style: 'margin:10px 0' }, [
        createEl('div', { className: 'progress-fill', style: `width:${dailyPct}%` })
      ]),
      createEl('p', {
        className: 'muted-text',
        text: remaining === 0 ? t('goalReached') : `${t('xpEarnedToday')}: ${stats.dailyXp} • ${t('remainingXp', { xp: remaining })}`
      })
    ]);
    leftCol.appendChild(goalCard);
    grid.appendChild(leftCol);

    // Right: Daily Challenge + Recent Activity
    const rightCol = createEl('div', { style: 'display:flex;flex-direction:column;gap:18px;' });

    if (challenge) {
      const chPct = Math.min(100, Math.round((challenge.current_count / Math.max(1, challenge.target_count)) * 100));
      rightCol.appendChild(createEl('div', { className: 'card challenge-card' }, [
        createEl('div', {}, [
          createEl('div', { className: 'section-title' }, [
            createEl('span', { text: `🏆 ${t('dailyChallenge')}` }),
            createEl('span', { className: `badge ${challenge.completed ? 'badge-green' : 'badge-amber'}`, text: `+${challenge.xp_reward} XP` })
          ]),
          createEl('strong', { text: challenge.title }),
          createEl('p', { className: 'muted-text', text: challenge.description })
        ]),
        createEl('div', {}, [
          createEl('div', { className: 'progress-track progress-track-sm', style: 'margin-bottom:6px' }, [
            createEl('div', { className: 'progress-fill', style: `width:${chPct}%` })
          ]),
          createEl('small', {
            className: 'muted-text',
            text: challenge.completed
              ? 'Challenge completed! Bonus XP awarded.'
              : `Progress: ${challenge.current_count} / ${challenge.target_count}`
          })
        ])
      ]));
    }

    const recentCard = createEl('div', { className: 'card' }, [
      createEl('div', { className: 'section-title' }, [
        createEl('span', { text: `🕒 ${t('recentActivity')}` })
      ])
    ]);
    if (!analytics.recentActivity || analytics.recentActivity.length === 0) {
      recentCard.appendChild(createEl('p', { className: 'muted-text', text: t('noActivityYet') }));
    } else {
      const list = createEl('div', { className: 'activity-list' });
      analytics.recentActivity.slice(0, 6).forEach((item) => {
        list.appendChild(createEl('div', { className: 'activity-row' }, [
          createEl('div', {}, [
            createEl('div', { style: 'font-weight:600;font-size:0.9rem', text: item.title }),
            createEl('small', { className: 'muted-text', text: `${item.activity_type} • ${item.local_date}` })
          ]),
          createEl('span', { className: 'badge badge-green', text: `+${item.xp_earned} XP` })
        ]));
      });
      recentCard.appendChild(list);
    }
    rightCol.appendChild(recentCard);
    grid.appendChild(rightCol);
    container.appendChild(grid);
  }

  window.LingoDashboard = { renderDashboard };
})();
