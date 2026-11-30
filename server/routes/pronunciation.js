const express = require('express');
const { getDb } = require('../database/db');
const { validatePronunciationPayload, getLocalDateOrFallback } = require('../middleware/validation');
const { analyzeTranscriptComparison } = require('../services/pronunciationService');
const { getPronunciationPhrases } = require('../data/curriculum');
const { XP_REWARDS } = require('../config/constants');
const {
  getPrimaryUser,
  awardXpAndLog,
  incrementDailyChallenge,
  checkAndUnlockAchievements
} = require('../services/progressService');

const router = express.Router();

router.get('/phrases', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const targetLang = req.query.language || user.target_language;
    const phrases = getPronunciationPhrases(targetLang, user.native_language);

    const recentSessions = db.prepare(`
      SELECT id, language, target_text, transcript, accuracy_score, confidence, created_at
      FROM speaking_sessions
      WHERE user_id = ? AND language = ?
      ORDER BY id DESC
      LIMIT 8
    `).all(user.id, targetLang);

    res.json({ success: true, phrases, recentSessions });
  } catch (err) {
    next(err);
  }
});

router.post('/', validatePronunciationPayload, (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const localDate = getLocalDateOrFallback(req.body?.localDate);
    const params = req.validatedPronunciation;

    const analysis = analyzeTranscriptComparison(params);

    db.prepare(`
      INSERT INTO speaking_sessions (user_id, language, target_text, transcript, accuracy_score, confidence)
      VALUES (?, ?, ?, ?, ?, ?)
    `).run(
      user.id,
      params.targetLanguage,
      params.expectedText,
      params.transcript,
      analysis.transcriptMatchScore,
      analysis.confidence
    );

    const xpSummary = awardXpAndLog({
      userId: user.id,
      language: params.targetLanguage,
      activityType: 'speaking',
      title: `Pronunciation Lab: ${params.expectedText.slice(0, 40)}`,
      xpEarned: XP_REWARDS.PRONUNCIATION_PRACTICE,
      durationSeconds: 30,
      metadata: { score: analysis.transcriptMatchScore },
      localDate
    });

    const challengeUpdate = incrementDailyChallenge(user.id, 'daily_speaking', 1, localDate, params.targetLanguage);
    const newlyUnlocked = checkAndUnlockAchievements(user.id);

    res.json({
      success: true,
      analysis,
      xpEarned: XP_REWARDS.PRONUNCIATION_PRACTICE,
      xpSummary,
      challengeUpdate,
      newlyUnlocked
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
