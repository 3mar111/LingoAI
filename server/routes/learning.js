const express = require('express');
const { getDb } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const { validateLanguageCode, getLocalDateOrFallback } = require('../middleware/validation');
const { getVocabularyCatalog, getGrammarLessons, getListeningExercises } = require('../data/curriculum');
const { generateGrammarExamples } = require('../services/openai');
const { XP_REWARDS } = require('../config/constants');
const {
  getPrimaryUser,
  awardXpAndLog,
  incrementDailyChallenge,
  checkAndUnlockAchievements
} = require('../services/progressService');

const router = express.Router();

const VALID_VOCAB_STATUSES = new Set(['new', 'practicing', 'known', 'mastered']);

router.get('/vocabulary', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const targetLang = validateLanguageCode(req.query.language || user.target_language, 'language');

    const progressRows = db.prepare('SELECT * FROM vocabulary_progress WHERE user_id = ? AND language = ?')
      .all(user.id, targetLang);

    const catalog = getVocabularyCatalog(targetLang, user.native_language, progressRows);
    res.json({ success: true, ...catalog });
  } catch (err) {
    next(err);
  }
});

router.post('/vocabulary', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const { wordId, language, status, correct, localDate } = req.body || {};

    if (!wordId || typeof wordId !== 'string') {
      throw new AppError(400, 'INVALID_WORD_ID', 'Word ID is required.');
    }
    const targetLang = validateLanguageCode(language || user.target_language, 'language');
    const cleanStatus = VALID_VOCAB_STATUSES.has(status) ? status : 'practicing';
    const isCorrect = Boolean(correct);
    const today = getLocalDateOrFallback(localDate);

    // Simple spaced repetition interval in days
    const intervalDays = cleanStatus === 'mastered' ? 7 : (cleanStatus === 'known' ? 3 : 1);
    const nextReviewDate = new Date(Date.now() + intervalDays * 86400000).toISOString();

    const existing = db.prepare('SELECT * FROM vocabulary_progress WHERE user_id = ? AND language = ? AND word_id = ?')
      .get(user.id, targetLang, wordId);

    if (existing) {
      db.prepare(`
        UPDATE vocabulary_progress
        SET status = ?,
            review_count = review_count + 1,
            correct_count = correct_count + ?,
            next_review_at = ?,
            last_reviewed_at = datetime('now')
        WHERE id = ?
      `).run(cleanStatus, isCorrect ? 1 : 0, nextReviewDate, existing.id);
    } else {
      db.prepare(`
        INSERT INTO vocabulary_progress (user_id, language, word_id, status, review_count, correct_count, next_review_at, last_reviewed_at)
        VALUES (?, ?, ?, ?, 1, ?, ?, datetime('now'))
      `).run(user.id, targetLang, wordId, cleanStatus, isCorrect ? 1 : 0, nextReviewDate);
    }

    const xpEarned = XP_REWARDS.VOCAB_REVIEW;
    const xpSummary = awardXpAndLog({
      userId: user.id,
      language: targetLang,
      activityType: 'vocabulary',
      title: `Vocabulary Review (${wordId})`,
      xpEarned,
      durationSeconds: 15,
      localDate: today
    });

    const challengeUpdate = incrementDailyChallenge(user.id, 'daily_vocab', 1, today, targetLang);
    const newlyUnlocked = checkAndUnlockAchievements(user.id);

    res.json({
      success: true,
      wordId,
      status: cleanStatus,
      nextReviewAt: nextReviewDate,
      xpEarned,
      xpSummary,
      challengeUpdate,
      newlyUnlocked
    });
  } catch (err) {
    next(err);
  }
});

router.get('/grammar', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const targetLang = validateLanguageCode(req.query.language || user.target_language, 'language');
    const lessons = getGrammarLessons(targetLang, user.native_language, user.proficiency_level);
    res.json({ success: true, lessons });
  } catch (err) {
    next(err);
  }
});

router.post('/grammar/examples', async (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const targetLang = validateLanguageCode(req.body?.language || user.target_language, 'language');
    const topic = String(req.body?.topic || 'Present Tense').slice(0, 120);

    const data = await generateGrammarExamples({
      targetLanguage: targetLang,
      nativeLanguage: user.native_language,
      level: user.proficiency_level,
      topic
    });

    res.json({ success: true, ...data });
  } catch (err) {
    next(err);
  }
});

router.get('/listening', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const targetLang = validateLanguageCode(req.query.language || user.target_language, 'language');
    const exercises = getListeningExercises(targetLang, user.native_language);
    res.json({
      success: true,
      audioSourceNote: 'Audio playback uses your browser built-in Web Speech Synthesis engine (not prerecorded studio audio).',
      exercises
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
