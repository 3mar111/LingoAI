const express = require('express');
const { getDb } = require('../database/db');
const { validateFeedbackPayload } = require('../middleware/validation');
const { getPrimaryUser } = require('../services/progressService');

const router = express.Router();

router.get('/', (_req, res, next) => {
  try {
    const db = getDb();
    const rows = db.prepare(`
      SELECT id, category, message, rating, created_at
      FROM feedback
      ORDER BY id DESC
      LIMIT 20
    `).all();
    res.json({ success: true, feedback: rows });
  } catch (err) {
    next(err);
  }
});

router.post('/', validateFeedbackPayload, (req, res, next) => {
  try {
    const db = getDb();
    const user = getPrimaryUser(db);
    const { category, message, rating } = req.validatedFeedback;

    const info = db.prepare(`
      INSERT INTO feedback (user_id, category, message, rating)
      VALUES (?, ?, ?, ?)
    `).run(user.id, category, message, rating);

    const saved = db.prepare('SELECT id, category, message, rating, created_at FROM feedback WHERE id = ?')
      .get(info.lastInsertRowid);

    res.status(201).json({
      success: true,
      message: 'Thank you! Your feedback has been saved.',
      feedback: saved
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
