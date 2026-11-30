const express = require('express');
const { validateQuizPayload, getLocalDateOrFallback } = require('../middleware/validation');
const { createAiQuiz, submitQuizAnswers } = require('../services/quizService');

const router = express.Router();

router.post('/', validateQuizPayload, async (req, res, next) => {
  try {
    const quiz = await createAiQuiz({
      ...req.validatedQuiz,
      nativeLanguage: req.body?.nativeLanguage
    });

    res.json({
      success: true,
      quiz
    });
  } catch (err) {
    next(err);
  }
});

router.post('/submit', (req, res, next) => {
  try {
    const { quizId, answers, localDate } = req.body || {};
    const result = submitQuizAnswers({
      quizId,
      answers,
      localDate: getLocalDateOrFallback(localDate)
    });

    res.json({
      success: true,
      result
    });
  } catch (err) {
    next(err);
  }
});

module.exports = router;
