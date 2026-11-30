(function () {
  const { createEl, clearEl } = window.LingoApi;
  const { t } = window.LingoI18n;

  function renderBarChart(title, items, valueKey, unitSuffix, green = false) {
    const card = createEl('div', { className: 'card' }, [
      createEl('h3', { text: title })
    ]);
    const box = createEl('div', { className: 'chart-box' });
    const maxVal = Math.max(10, ...items.map((i) => Number(i[valueKey] || 0)));

    items.forEach((item) => {
      const val = Number(item[valueKey] || 0);
      const pct = Math.max(4, Math.round((val / maxVal) * 145));
      const shortLabel = item.label || (item.date ? item.date.slice(5) : '');
      box.appendChild(createEl('div', { className: 'bar-col' }, [
        createEl('span', { className: 'bar-value', text: `${val}${unitSuffix}` }),
        createEl('div', { className: `bar-fill ${green ? 'green' : ''}`, style: `height:${pct}px` }),
        createEl('span', { className: 'bar-label', text: shortLabel })
      ]));
    });

    card.appendChild(box);
    return card;
  }

  function renderProgress(container, appState) {
    clearEl(container);
    const { progress } = appState;
    const stats = progress.stats;
    const analytics = progress.analytics;
    const weekly = analytics.weeklySummary;

    container.appendChild(createEl('div', { className: 'page-header' }, [
      createEl('div', {}, [
        createEl('h1', { className: 'page-title', text: `📈 ${t('navProgress')}` }),
        createEl('p', { className: 'muted-text', text: 'All statistics and charts are computed directly from your saved SQLite records.' })
      ])
    ]));

    // 8 Overview Cards
    const cardsData = [
      { icon: '⚡', label: 'Total XP', value: `${stats.totalXp} XP` },
      { icon: '✅', label: 'Lessons Completed', value: `${analytics.totalCompletedLessons}` },
      { icon: '🧠', label: 'Quizzes Completed', value: `${analytics.quizzesCompleted}` },
      { icon: '📚', label: 'Words Learned', value: `${analytics.wordsLearned}` },
      { icon: '🎙️', label: 'Speaking Sessions', value: `${analytics.speakingSessions}` },
      { icon: '🔥', label: 'Daily Streak', value: `${stats.currentStreak} days` },
      { icon: '🎯', label: 'Avg Quiz Accuracy', value: `${analytics.averageQuizAccuracy}%` },
      { icon: '⏱️', label: 'Learning Time', value: `${analytics.totalLearningMinutes} min` }
    ];

    const grid = createEl('div', { className: 'stats-grid' });
    cardsData.forEach((c) => {
      grid.appendChild(createEl('div', { className: 'stat-card' }, [
        createEl('span', { className: 'stat-icon', text: c.icon }),
        createEl('div', { className: 'stat-value', text: c.value }),
        createEl('div', { className: 'stat-label', text: c.label })
      ]));
    });
    container.appendChild(grid);

    // Charts Grid (XP over time, Weekly learning activity, Quiz accuracy, Lesson completion per unit)
    const chartsGrid = createEl('div', { className: 'charts-grid' });
    chartsGrid.appendChild(renderBarChart('XP Over Last 7 Days', analytics.dailySeries, 'xp', ''));
    chartsGrid.appendChild(renderBarChart('Weekly Activity (Actions / Day)', analytics.dailySeries, 'actions', '', true));

    const quizItems = (analytics.recentQuizzes || []).slice(0, 6).reverse().map((q, idx) => ({
      label: `Q${idx + 1}`,
      accuracy: q.accuracy
    }));
    if (quizItems.length > 0) {
      chartsGrid.appendChild(renderBarChart('Recent Quiz Accuracy (%)', quizItems, 'accuracy', '%'));
    } else {
      chartsGrid.appendChild(createEl('div', { className: 'card' }, [
        createEl('h3', { text: 'Recent Quiz Accuracy (%)' }),
        createEl('p', { className: 'muted-text', text: 'Complete an AI quiz to see your accuracy trend here.' })
      ]));
    }

    const unitItems = progress.course.units.map((u) => ({
      label: `U${u.order}`,
      progressPercent: u.progressPercent
    }));
    chartsGrid.appendChild(renderBarChart('Lesson Completion by Unit (%)', unitItems, 'progressPercent', '%', true));
    container.appendChild(chartsGrid);

    // Weekly Summary
    container.appendChild(createEl('div', { className: 'card' }, [
      createEl('h3', { text: '📅 Weekly Summary' }),
      createEl('div', { style: 'display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin-top:12px' }, [
        createEl('div', { className: 'activity-row' }, [
          createEl('span', { text: 'Study Time' }),
          createEl('strong', { text: `${weekly.studyMinutes} min` })
        ]),
        createEl('div', { className: 'activity-row' }, [
          createEl('span', { text: 'XP Earned' }),
          createEl('strong', { text: `${weekly.xpEarned} XP` })
        ]),
        createEl('div', { className: 'activity-row' }, [
          createEl('span', { text: 'Lessons Completed' }),
          createEl('strong', { text: `${weekly.lessonsCompleted}` })
        ]),
        createEl('div', { className: 'activity-row' }, [
          createEl('span', { text: 'Strongest Area' }),
          createEl('strong', { text: weekly.strongestCategory })
        ]),
        createEl('div', { className: 'activity-row' }, [
          createEl('span', { text: 'Needs Practice' }),
          createEl('strong', { text: weekly.needsPracticeCategory })
        ])
      ])
    ]));
  }

  window.LingoProgress = { renderProgress };
})();
