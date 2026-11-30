const express = require('express');
const { getDb } = require('../database/db');
const { validateChatPayload, getLocalDateOrFallback } = require('../middleware/validation');
const { generateTutorReply } = require('../services/openai');
const { XP_REWARDS } = require('../config/constants');
const {
  getPrimaryUser,
  awardXpAndLog,
  incrementDailyChallenge,
  checkAndUnlockAchievements
} = require('../services/progressService');

const router = express.Router();

router.get('/history', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const language = req.query.language || user.target_language;

    const rows = db.prepare(`
      SELECT id, language, topic, mode, role, content, correction_json, created_at
      FROM tutor_messages
      WHERE user_id = ? AND language = ?
      ORDER BY id ASC
      LIMIT 60
    `).all(user.id, language);

    const messages = rows.map((r) => ({
      id: r.id,
      language: r.language,
      topic: r.topic,
      mode: r.mode,
      role: r.role,
      content: r.content,
      correction: r.correction_json ? JSON.parse(r.correction_json) : null,
      createdAt: r.created_at
    }));

    res.json({ success: true, messages });
  } catch (err) {
    next(err);
  }
});

router.delete('/history', (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const language = req.query.language || user.target_language;

    db.prepare('DELETE FROM tutor_messages WHERE user_id = ? AND language = ?')
      .run(user.id, language);

    res.json({ success: true, message: 'Conversation history cleared.' });
  } catch (err) {
    next(err);
  }
});

router.post('/', validateChatPayload, async (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const localDate = getLocalDateOrFallback(req.body?.localDate);
    const params = req.validatedChat;

    const aiResult = await generateTutorReply(params);
    const latestUserMessage = params.messages[params.messages.length - 1];

    // Persist user message and assistant reply only after successful OpenAI response
    const insertStmt = db.prepare(`
      INSERT INTO tutor_messages (user_id, language, topic, mode, role, content, correction_json)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    insertStmt.run(
      user.id,
      params.targetLanguage,
      params.topic,
      params.mode,
      'user',
      latestUserMessage.content,
      null
    );

    const assistantInfo = insertStmt.run(
      user.id,
      params.targetLanguage,
      params.topic,
      params.mode,
      'assistant',
      aiResult.reply,
      aiResult.correction ? JSON.stringify(aiResult.correction) : null
    );

    const xpSummary = awardXpAndLog({
      userId: user.id,
      language: params.targetLanguage,
      activityType: 'tutor',
      title: `AI Tutor (${params.topic})`,
      xpEarned: XP_REWARDS.TUTOR_PRACTICE,
      durationSeconds: 30,
      metadata: { mode: params.mode },
      localDate
    });

    const challengeUpdate = incrementDailyChallenge(user.id, 'daily_tutor', 1, localDate, params.targetLanguage);
    const newlyUnlocked = checkAndUnlockAchievements(user.id);

    res.json({
      success: true,
      messageId: assistantInfo.lastInsertRowid,
      reply: aiResult.reply,
      correction: aiResult.correction,
      model: aiResult.model,
      xpEarned: XP_REWARDS.TUTOR_PRACTICE,
      xpSummary,
      challengeUpdate,
      newlyUnlocked
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
