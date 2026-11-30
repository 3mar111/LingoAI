const express = require('express');
const { getDb } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const {
  sanitizeText,
  validateLanguageCode,
  validateLevelCode,
  getLocalDateOrFallback
} = require('../middleware/validation');
const {
  LEARNING_GOALS,
  DAILY_TARGETS,
  getXpLevelInfo
} = require('../config/constants');
const {
  getPrimaryUser,
  syncUserHeartsAndDailyXp
} = require('../services/progressService');

const router = express.Router();
const GOALS_SET = new Set(LEARNING_GOALS);

function formatUserProfile(user) {
  return {
    id: user.id,
    name: user.name,
    nativeLanguage: user.native_language,
    interfaceLanguage: user.interface_language,
    targetLanguage: user.target_language,
    proficiencyLevel: user.proficiency_level,
    learningGoals: JSON.parse(user.learning_goals || '[]'),
    dailyGoalMinutes: user.daily_goal_minutes,
    dailyXpTarget: user.daily_xp_target,
    totalXp: user.total_xp,
    dailyXp: user.daily_xp,
    hearts: user.hearts,
    currentStreak: user.current_streak,
    longestStreak: user.longest_streak,
    lastActiveDate: user.last_active_date,
    soundEnabled: Boolean(user.sound_enabled),
    notificationsEnabled: Boolean(user.notifications_enabled),
    theme: user.theme || 'light',
    onboardingCompleted: Boolean(user.onboarding_completed),
    levelInfo: getXpLevelInfo(user.total_xp || 0)
  };
}

router.get('/', (req, res, next) => {
  try {
    const db = getDb();
    const localDate = getLocalDateOrFallback(req.query.localDate);
    const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), localDate);
    res.json({ success: true, profile: formatUserProfile(user) });
  } catch (err) {
    next(err);
  }
});

router.put('/', (req, res, next) => {
  try {
    const db = getDb();
    const current = getPrimaryUser(db);
    const body = req.body || {};

    const name = body.name !== undefined ? sanitizeText(body.name, 60) : current.name;
    if (!name || name.length < 1) {
      throw new AppError(400, 'INVALID_NAME', 'Please enter a valid display name.');
    }

    const nativeLanguage = body.nativeLanguage !== undefined
      ? validateLanguageCode(body.nativeLanguage, 'nativeLanguage')
      : current.native_language;

    const interfaceLanguage = body.interfaceLanguage !== undefined
      ? validateLanguageCode(body.interfaceLanguage, 'interfaceLanguage')
      : current.interface_language;

    const targetLanguage = body.targetLanguage !== undefined
      ? validateLanguageCode(body.targetLanguage, 'targetLanguage')
      : current.target_language;

    const proficiencyLevel = body.proficiencyLevel !== undefined
      ? validateLevelCode(body.proficiencyLevel)
      : current.proficiency_level;

    let learningGoals = JSON.parse(current.learning_goals || '[]');
    if (body.learningGoals !== undefined) {
      if (!Array.isArray(body.learningGoals) || body.learningGoals.length === 0) {
        throw new AppError(400, 'INVALID_GOALS', 'Select at least one learning goal.');
      }
      learningGoals = body.learningGoals.filter((g) => GOALS_SET.has(g));
      if (learningGoals.length === 0) {
        throw new AppError(400, 'INVALID_GOALS', 'Selected learning goals are not recognized.');
      }
    }

    let dailyGoalMinutes = current.daily_goal_minutes;
    let dailyXpTarget = current.daily_xp_target;
    if (body.dailyGoalMinutes !== undefined) {
      const target = DAILY_TARGETS.find((d) => d.minutes === Number(body.dailyGoalMinutes));
      if (!target) {
        throw new AppError(400, 'INVALID_DAILY_GOAL', 'Daily goal must be 5, 10, 15, 20, or 30 minutes.');
      }
      dailyGoalMinutes = target.minutes;
      dailyXpTarget = target.xp;
    }

    const soundEnabled = body.soundEnabled !== undefined ? (body.soundEnabled ? 1 : 0) : current.sound_enabled;
    const notificationsEnabled = body.notificationsEnabled !== undefined ? (body.notificationsEnabled ? 1 : 0) : current.notifications_enabled;
    const theme = body.theme !== undefined && ['light', 'dark'].includes(body.theme) ? body.theme : current.theme;
    const onboardingCompleted = body.onboardingCompleted !== undefined
      ? (body.onboardingCompleted ? 1 : 0)
      : current.onboarding_completed;

    db.prepare(`
      UPDATE users
      SET name = ?,
          native_language = ?,
          interface_language = ?,
          target_language = ?,
          proficiency_level = ?,
          learning_goals = ?,
          daily_goal_minutes = ?,
          daily_xp_target = ?,
          sound_enabled = ?,
          notifications_enabled = ?,
          theme = ?,
          onboarding_completed = ?,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(
      name,
      nativeLanguage,
      interfaceLanguage,
      targetLanguage,
      proficiencyLevel,
      JSON.stringify(learningGoals),
      dailyGoalMinutes,
      dailyXpTarget,
      soundEnabled,
      notificationsEnabled,
      theme,
      onboardingCompleted,
      current.id
    );

    const updated = syncUserHeartsAndDailyXp(getPrimaryUser(db), getLocalDateOrFallback(body.localDate));
    res.json({ success: true, profile: formatUserProfile(updated) });
  } catch (err) {
    next(err);
  }
});

router.post('/reset', (req, res, next) => {
  try {
    const { confirmReset } = req.body || {};
    if (confirmReset !== 'RESET_ALL_PROGRESS') {
      throw new AppError(400, 'RESET_CONFIRMATION_REQUIRED', 'Please confirm progress reset explicitly.');
    }

    const db = getDb();
    const user = getPrimaryUser(db);

    db.prepare('DELETE FROM course_progress WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM quiz_results WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM active_quizzes WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM vocabulary_progress WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM speaking_sessions WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM tutor_messages WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM achievements WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM daily_challenges WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM activity_log WHERE user_id = ?').run(user.id);

    db.prepare(`
      UPDATE users
      SET total_xp = 0,
          daily_xp = 0,
          hearts = 5,
          hearts_updated_at = datetime('now'),
          current_streak = 0,
          longest_streak = 0,
          last_active_date = NULL,
          updated_at = datetime('now')
      WHERE id = ?
    `).run(user.id);

    const updated = getPrimaryUser(db);
    res.json({
      success: true,
      message: 'All learning progress has been reset.',
      profile: formatUserProfile(updated)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
module.exports.formatUserProfile = formatUserProfile;
