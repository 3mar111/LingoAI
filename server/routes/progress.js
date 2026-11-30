const express = require('express');
const { getDb } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const { getLocalDateOrFallback, sanitizeText } = require('../middleware/validation');
const {
  XP_REWARDS,
  HEART_CONFIG,
  ACHIEVEMENTS_CATALOG,
  getXpLevelInfo
} = require('../config/constants');
const {
  getCourseWithProgress,
  getLessonMeta,
  computeUnlockedLessonIds,
  generateExercisesForLesson
} = require('../data/curriculum');
const { normalizeAnswer } = require('../services/quizService');
const {
  getPrimaryUser,
  syncUserHeartsAndDailyXp,
  awardXpAndLog,
  ensureDailyChallenge,
  incrementDailyChallenge,
  checkAndUnlockAchievements
} = require('../services/progressService');

const router = express.Router();

function buildAnalytics(db, userId, targetLanguage, localDate) {
  const today = getLocalDateOrFallback(localDate);
  const completedLessons = db.prepare('SELECT COUNT(*) AS cnt FROM course_progress WHERE user_id = ? AND language = ? AND completed = 1')
    .get(userId, targetLanguage).cnt;

  const totalCompletedAllLanguages = db.prepare('SELECT COUNT(*) AS cnt FROM course_progress WHERE user_id = ? AND completed = 1')
    .get(userId).cnt;

  const avgLessonAccuracyRow = db.prepare('SELECT AVG(accuracy) AS avg_acc FROM course_progress WHERE user_id = ? AND completed = 1')
    .get(userId);

  const quizStats = db.prepare('SELECT COUNT(*) AS cnt, AVG(accuracy) AS avg_acc FROM quiz_results WHERE user_id = ?')
    .get(userId);

  const vocabStats = db.prepare("SELECT COUNT(*) AS cnt FROM vocabulary_progress WHERE user_id = ? AND language = ? AND status IN ('known', 'mastered')")
    .get(userId, targetLanguage);

  const speakingStats = db.prepare('SELECT COUNT(*) AS cnt FROM speaking_sessions WHERE user_id = ? AND language = ?')
    .get(userId, targetLanguage);

  const timeRow = db.prepare('SELECT COALESCE(SUM(duration_seconds), 0) AS total_sec FROM activity_log WHERE user_id = ?')
    .get(userId);

  const recentActivity = db.prepare(`
    SELECT id, language, activity_type, title, xp_earned, duration_seconds, local_date, created_at
    FROM activity_log
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT 12
  `).all(userId);

  const recentQuizzes = db.prepare(`
    SELECT id, language, level, topic, total_questions, correct_answers, accuracy, xp_earned, created_at
    FROM quiz_results
    WHERE user_id = ?
    ORDER BY id DESC
    LIMIT 10
  `).all(userId);

  // Build 7-day chart series ending on localDate
  const dailySeries = [];
  const [y, m, d] = today.split('-').map(Number);
  const baseDate = new Date(Date.UTC(y, m - 1, d));
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(baseDate);
    dt.setUTCDate(dt.getUTCDate() - offset);
    const dateKey = dt.toISOString().slice(0, 10);
    const agg = db.prepare(`
      SELECT COALESCE(SUM(xp_earned), 0) AS xp,
             COALESCE(SUM(duration_seconds), 0) AS sec,
             COUNT(*) AS actions
      FROM activity_log
      WHERE user_id = ? AND local_date = ?
    `).get(userId, dateKey);

    dailySeries.push({
      date: dateKey,
      xp: agg.xp,
      minutes: Math.round(agg.sec / 60),
      actions: agg.actions
    });
  }

  const weeklyTotals = dailySeries.reduce((acc, day) => {
    acc.xp += day.xp;
    acc.minutes += day.minutes;
    acc.actions += day.actions;
    return acc;
  }, { xp: 0, minutes: 0, actions: 0 });

  const weekStartDate = dailySeries[0]?.date || today;
  const weeklyLessons = db.prepare(`
    SELECT COUNT(*) AS cnt FROM activity_log
    WHERE user_id = ? AND activity_type = 'lesson' AND local_date >= ?
  `).get(userId, weekStartDate).cnt;

  // Category strength breakdown from real records
  const categoryScores = [
    { name: 'Lessons', score: Math.round(avgLessonAccuracyRow?.avg_acc || 0), count: totalCompletedAllLanguages },
    { name: 'Quizzes', score: Math.round(quizStats?.avg_acc || 0), count: quizStats?.cnt || 0 },
    { name: 'Speaking', score: Math.round(db.prepare('SELECT AVG(accuracy_score) AS avg_s FROM speaking_sessions WHERE user_id = ?').get(userId)?.avg_s || 0), count: speakingStats?.cnt || 0 },
    { name: 'Vocabulary', score: vocabStats?.cnt ? Math.min(100, vocabStats.cnt * 10) : 0, count: vocabStats?.cnt || 0 }
  ];

  const activeCategories = categoryScores.filter((c) => c.count > 0);
  const strongestCategory = activeCategories.length
    ? [...activeCategories].sort((a, b) => b.score - a.score)[0].name
    : 'Not enough data yet';
  const weakestCategory = activeCategories.length
    ? [...activeCategories].sort((a, b) => a.score - b.score)[0].name
    : 'Start a lesson or quiz';

  const unlockedRows = db.prepare('SELECT achievement_key, unlocked_at FROM achievements WHERE user_id = ?').all(userId);
  const unlockedMap = new Map(unlockedRows.map((r) => [r.achievement_key, r.unlocked_at]));
  const achievements = ACHIEVEMENTS_CATALOG.map((item) => ({
    ...item,
    unlocked: unlockedMap.has(item.key),
    unlockedAt: unlockedMap.get(item.key) || null
  }));

  const learningAccuracy = avgLessonAccuracyRow?.avg_acc
    ? Math.round(avgLessonAccuracyRow.avg_acc)
    : (quizStats?.avg_acc ? Math.round(quizStats.avg_acc) : 0);

  return {
    completedLessonsCurrentLang: completedLessons,
    totalCompletedLessons: totalCompletedAllLanguages,
    quizzesCompleted: quizStats?.cnt || 0,
    averageQuizAccuracy: Math.round(quizStats?.avg_acc || 0),
    learningAccuracy,
    wordsLearned: vocabStats?.cnt || 0,
    speakingSessions: speakingStats?.cnt || 0,
    totalLearningMinutes: Math.round((timeRow?.total_sec || 0) / 60),
    recentActivity,
    recentQuizzes,
    dailySeries,
    weeklySummary: {
      xpEarned: weeklyTotals.xp,
      studyMinutes: weeklyTotals.minutes,
      lessonsCompleted: weeklyLessons,
      strongestCategory,
      needsPracticeCategory: weakestCategory
    },
    achievements
  };
}

router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const localDate = getLocalDateOrFallback(req.query.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    const targetLang = req.query.language || user.target_language;

    const progressRows = db.prepare('SELECT * FROM course_progress WHERE user_id = ? AND language = ?')
      .all(user.id, targetLang);

    const course = getCourseWithProgress(
      progressRows,
      targetLang,
      user.proficiency_level,
      JSON.parse(user.learning_goals || '[]')
    );

    const dailyChallenge = ensureDailyChallenge(user.id, localDate);
    const analytics = buildAnalytics(db, user.id, targetLang, localDate);

    res.json({
      success: true,
      stats: {
        totalXp: user.total_xp,
        dailyXp: user.daily_xp,
        dailyXpTarget: user.daily_xp_target,
        hearts: user.hearts,
        maxHearts: HEART_CONFIG.MAX_HEARTS,
        heartRecoveryMinutes: HEART_CONFIG.RECOVERY_MINUTES,
        currentStreak: user.current_streak,
        longestStreak: user.longest_streak,
        levelInfo: getXpLevelInfo(user.total_xp || 0)
      },
      dailyChallenge,
      course,
      analytics
    });
  } catch (err) {
    next(err);
  }
});

router.get('/lesson/:lessonId', (req, res, next) => {
  try {
    const db = getDb();
    const localDate = getLocalDateOrFallback(req.query.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    const targetLang = req.query.language || user.target_language;
    const { lessonId } = req.params;

    const meta = getLessonMeta(lessonId);
    if (!meta) {
      throw new AppError(404, 'LESSON_NOT_FOUND', `Lesson "${lessonId}" does not exist.`);
    }

    const progressRows = db.prepare('SELECT lesson_id, completed FROM course_progress WHERE user_id = ? AND language = ?')
      .all(user.id, targetLang);
    const completedSet = new Set(progressRows.filter((r) => r.completed).map((r) => r.lesson_id));
    const unlockedSet = computeUnlockedLessonIds(completedSet);

    if (!unlockedSet.has(lessonId)) {
      throw new AppError(403, 'LESSON_LOCKED', 'This lesson is locked. Complete the previous lesson first.');
    }

    const fullExercises = generateExercisesForLesson(meta.lesson, targetLang, user.native_language);
    // Do not expose correct answers or solution explanations before submission
    const clientExercises = fullExercises.map(({ correctAnswer: _ca, explanation: _ex, ...rest }) => rest);

    res.json({
      success: true,
      lesson: {
        id: meta.lesson.id,
        unitId: meta.unit.id,
        unitTitle: meta.unit.title,
        title: meta.lesson.title,
        isUnitReview: Boolean(meta.lesson.isUnitReview),
        alreadyCompleted: completedSet.has(lessonId),
        language: targetLang,
        exercises: clientExercises
      },
      hearts: user.hearts,
      maxHearts: HEART_CONFIG.MAX_HEARTS
    });
  } catch (err) {
    next(err);
  }
});

router.post('/lesson/:lessonId/check', (req, res, next) => {
  try {
    const db = getDb();
    const localDate = getLocalDateOrFallback(req.body?.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    const targetLang = req.body?.language || user.target_language;
    const { lessonId } = req.params;
    const { exerciseId, answer } = req.body || {};

    const meta = getLessonMeta(lessonId);
    if (!meta) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found.');
    }

    const progressRows = db.prepare('SELECT lesson_id, completed FROM course_progress WHERE user_id = ? AND language = ?')
      .all(user.id, targetLang);
    const completedSet = new Set(progressRows.filter((r) => r.completed).map((r) => r.lesson_id));
    const unlockedSet = computeUnlockedLessonIds(completedSet);

    if (!unlockedSet.has(lessonId)) {
      throw new AppError(403, 'LESSON_LOCKED', 'Cannot submit answers for a locked lesson.');
    }

    if (user.hearts <= 0) {
      throw new AppError(409, 'NO_HEARTS', 'You are out of hearts! Recover a heart through quick practice or wait for timer recovery.');
    }

    const exercises = generateExercisesForLesson(meta.lesson, targetLang, user.native_language);
    const exercise = exercises.find((e) => e.id === exerciseId);
    if (!exercise) {
      throw new AppError(404, 'EXERCISE_NOT_FOUND', 'Exercise not found in this lesson.');
    }

    const userAnswer = sanitizeText(String(answer ?? ''), 400);
    if (!userAnswer) {
      throw new AppError(400, 'EMPTY_ANSWER', 'Please provide an answer before submitting.');
    }

    const isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(exercise.correctAnswer);
    let heartsRemaining = user.hearts;
    let heartLost = false;

    if (!isCorrect) {
      heartsRemaining = Math.max(0, user.hearts - 1);
      heartLost = true;
      db.prepare("UPDATE users SET hearts = ?, hearts_updated_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
        .run(heartsRemaining, user.id);
    }

    res.json({
      success: true,
      isCorrect,
      correctAnswer: exercise.correctAnswer,
      explanation: exercise.explanation,
      heartLost,
      hearts: heartsRemaining,
      maxHearts: HEART_CONFIG.MAX_HEARTS
    });
  } catch (err) {
    next(err);
  }
});

router.post('/lesson', (req, res, next) => {
  try {
    const db = getDb();
    const body = req.body || {};
    const localDate = getLocalDateOrFallback(body.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    const targetLang = body.language || user.target_language;
    const lessonId = sanitizeText(body.lessonId, 60);
    const answers = Array.isArray(body.answers) ? body.answers : [];
    const durationSeconds = Math.min(3600, Math.max(10, Number(body.durationSeconds || 60)));

    const meta = getLessonMeta(lessonId);
    if (!meta) {
      throw new AppError(404, 'LESSON_NOT_FOUND', 'Lesson not found.');
    }

    const progressRows = db.prepare('SELECT lesson_id, completed FROM course_progress WHERE user_id = ? AND language = ?')
      .all(user.id, targetLang);
    const completedSet = new Set(progressRows.filter((r) => r.completed).map((r) => r.lesson_id));
    const unlockedSet = computeUnlockedLessonIds(completedSet);

    if (!unlockedSet.has(lessonId)) {
      throw new AppError(403, 'LESSON_LOCKED', 'This lesson is locked. Complete the previous lesson first.');
    }

    const exercises = generateExercisesForLesson(meta.lesson, targetLang, user.native_language);
    const ansMap = new Map(answers.map((a) => [a.exerciseId, String(a.answer ?? '')]));

    let correctCount = 0;
    for (const ex of exercises) {
      const given = ansMap.get(ex.id) || '';
      if (normalizeAnswer(given) === normalizeAnswer(ex.correctAnswer)) {
        correctCount += 1;
      }
    }

    const totalExercises = exercises.length;
    const accuracy = Math.round((correctCount / totalExercises) * 100);
    const existingRow = db.prepare('SELECT * FROM course_progress WHERE user_id = ? AND language = ? AND lesson_id = ?')
      .get(user.id, targetLang, lessonId);
    const wasAlreadyCompleted = Boolean(existingRow && existingRow.completed);

    // Award XP only once per completed lesson to prevent XP farming exploits
    let xpEarned = 0;
    if (!wasAlreadyCompleted) {
      xpEarned = meta.lesson.isUnitReview ? XP_REWARDS.UNIT_REVIEW_COMPLETE : XP_REWARDS.LESSON_COMPLETE;
      if (accuracy >= XP_REWARDS.HIGH_ACCURACY_THRESHOLD) {
        xpEarned += XP_REWARDS.HIGH_ACCURACY_BONUS;
      }
    }

    if (existingRow) {
      db.prepare(`
        UPDATE course_progress
        SET completed = 1,
            best_score = MAX(best_score, ?),
            accuracy = MAX(accuracy, ?),
            attempts = attempts + 1,
            xp_awarded = xp_awarded + ?,
            completed_at = COALESCE(completed_at, datetime('now')),
            updated_at = datetime('now')
        WHERE id = ?
      `).run(correctCount, accuracy, xpEarned, existingRow.id);
    } else {
      db.prepare(`
        INSERT INTO course_progress (user_id, language, unit_id, lesson_id, completed, best_score, accuracy, attempts, xp_awarded, completed_at)
        VALUES (?, ?, ?, ?, 1, ?, ?, 1, ?, datetime('now'))
      `).run(user.id, targetLang, meta.unit.id, lessonId, correctCount, accuracy, xpEarned);
    }

    const xpSummary = awardXpAndLog({
      userId: user.id,
      language: targetLang,
      activityType: 'lesson',
      title: `${meta.unit.title}: ${meta.lesson.title}`,
      xpEarned,
      durationSeconds,
      metadata: { lessonId, accuracy, alreadyCompleted: wasAlreadyCompleted },
      localDate
    });

    const challengeUpdate = !wasAlreadyCompleted
      ? incrementDailyChallenge(user.id, 'daily_lesson', 1, localDate, targetLang)
      : { newlyCompleted: false, bonusXp: 0 };

    const newlyUnlocked = checkAndUnlockAchievements(user.id);

    res.json({
      success: true,
      lessonId,
      unitId: meta.unit.id,
      correctCount,
      totalExercises,
      accuracy,
      xpEarned,
      alreadyCompleted: wasAlreadyCompleted,
      xpSummary,
      challengeUpdate,
      newlyUnlocked
    });
  } catch (err) {
    next(err);
  }
});

router.post('/hearts/recover', (req, res, next) => {
  try {
    const db = getDb();
    const localDate = getLocalDateOrFallback(req.body?.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    const nextHearts = Math.min(HEART_CONFIG.MAX_HEARTS, user.hearts + 1);

    db.prepare("UPDATE users SET hearts = ?, hearts_updated_at = datetime('now'), updated_at = datetime('now') WHERE id = ?")
      .run(nextHearts, user.id);

    res.json({
      success: true,
      hearts: nextHearts,
      maxHearts: HEART_CONFIG.MAX_HEARTS,
      message: 'Recovered +1 heart through practice!'
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
