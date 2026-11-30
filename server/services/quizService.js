const crypto = require('crypto');
const { getDb } = require('../database/db');
const { AppError } = require('../middleware/errorHandler');
const { XP_REWARDS } = require('../config/constants');
const { generateQuizQuestions } = require('./openai');
const {
  getPrimaryUser,
  awardXpAndLog,
  checkAndUnlockAchievements
} = require('./progressService');

const ALLOWED_QUESTION_TYPES = new Set([
  'multiple_choice',
  'translation',
  'fill_blank',
  'vocabulary',
  'grammar',
  'sentence_ordering'
]);

function normalizeAnswer(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[.,!?;:"'()¿¡،؟。、「」]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function validateQuizQuestionsSchema(parsed, expectedCount) {
  if (!parsed || !Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new AppError(502, 'INVALID_AI_RESPONSE', 'AI quiz response did not contain a valid questions array.');
  }

  const sanitized = [];
  for (let idx = 0; idx < parsed.questions.length; idx++) {
    const q = parsed.questions[idx];
    if (!q || typeof q !== 'object') {
      throw new AppError(502, 'INVALID_AI_RESPONSE', `Quiz question ${idx + 1} is malformed.`);
    }

    const type = ALLOWED_QUESTION_TYPES.has(q.type) ? q.type : 'multiple_choice';
    const prompt = typeof q.prompt === 'string' ? q.prompt.trim() : '';
    const correctAnswer = typeof q.correctAnswer === 'string' ? q.correctAnswer.trim() : '';

    if (!prompt || !correctAnswer) {
      throw new AppError(502, 'INVALID_AI_RESPONSE', `Quiz question ${idx + 1} is missing prompt or correctAnswer.`);
    }

    let options = Array.isArray(q.options)
      ? q.options.map((o) => String(o || '').trim()).filter(Boolean)
      : [];
    let tokens = Array.isArray(q.tokens)
      ? q.tokens.map((t) => String(t || '').trim()).filter(Boolean)
      : [];

    if (['multiple_choice', 'fill_blank', 'vocabulary', 'grammar'].includes(type)) {
      if (options.length < 2) {
        throw new AppError(502, 'INVALID_AI_RESPONSE', `Quiz question ${idx + 1} needs at least 2 options.`);
      }
      if (!options.some((o) => normalizeAnswer(o) === normalizeAnswer(correctAnswer))) {
        options[0] = correctAnswer;
      }
    }

    if (type === 'sentence_ordering' && tokens.length < 2) {
      tokens = correctAnswer.split(/\s+/).filter(Boolean);
      // Deterministic shuffle if sorted
      if (tokens.length >= 2) {
        tokens = [...tokens].reverse();
      }
    }

    sanitized.push({
      id: `q_${idx + 1}`,
      type,
      prompt,
      targetText: typeof q.targetText === 'string' ? q.targetText.trim() : '',
      options,
      tokens,
      correctAnswer,
      explanation: typeof q.explanation === 'string' && q.explanation.trim()
        ? q.explanation.trim()
        : `The correct answer is "${correctAnswer}".`
    });
  }

  return sanitized.slice(0, expectedCount);
}

async function createAiQuiz({ targetLanguage, nativeLanguage, level, unitId, topic, exerciseType, questionCount }) {
  const db = getDb();
  const user = getPrimaryUser(db);

  const { parsed, model } = await generateQuizQuestions({
    targetLanguage,
    nativeLanguage: nativeLanguage || user.native_language || 'en',
    level,
    topic,
    exerciseType,
    questionCount
  });

  const validatedQuestions = validateQuizQuestionsSchema(parsed, questionCount);
  const quizId = crypto.randomUUID();

  db.prepare(`
    INSERT INTO active_quizzes (id, user_id, language, level, unit_id, topic, questions_json, submitted)
    VALUES (?, ?, ?, ?, ?, ?, ?, 0)
  `).run(quizId, user.id, targetLanguage, level, unitId, topic, JSON.stringify(validatedQuestions));

  // Strip correctAnswer and explanation before returning to client
  const publicQuestions = validatedQuestions.map(({ correctAnswer: _ca, explanation: _ex, ...rest }) => rest);

  return {
    quizId,
    language: targetLanguage,
    level,
    unitId,
    topic,
    model,
    questions: publicQuestions
  };
}

function submitQuizAnswers({ quizId, answers, localDate }) {
  const db = getDb();
  const user = getPrimaryUser(db);

  if (!quizId || typeof quizId !== 'string') {
    throw new AppError(400, 'INVALID_QUIZ_ID', 'Quiz ID is required.');
  }

  const quizRow = db.prepare('SELECT * FROM active_quizzes WHERE id = ? AND user_id = ?').get(quizId, user.id);
  if (!quizRow) {
    throw new AppError(404, 'QUIZ_NOT_FOUND', 'Quiz session not found.');
  }
  if (quizRow.submitted) {
    throw new AppError(409, 'QUIZ_ALREADY_SUBMITTED', 'This quiz has already been submitted.');
  }

  if (!Array.isArray(answers)) {
    throw new AppError(400, 'INVALID_ANSWERS', 'Answers must be provided as an array.');
  }

  const questions = JSON.parse(quizRow.questions_json);
  const answerMap = new Map();
  for (const ans of answers) {
    if (ans && typeof ans.questionId === 'string') {
      answerMap.set(ans.questionId, String(ans.answer ?? '').trim());
    }
  }

  let correctCount = 0;
  const reviewItems = questions.map((q) => {
    const userAnswer = answerMap.get(q.id) || '';
    const isCorrect = normalizeAnswer(userAnswer) === normalizeAnswer(q.correctAnswer);
    if (isCorrect) correctCount += 1;

    return {
      questionId: q.id,
      type: q.type,
      prompt: q.prompt,
      targetText: q.targetText,
      userAnswer,
      correctAnswer: q.correctAnswer,
      isCorrect,
      explanation: q.explanation
    };
  });

  const totalQuestions = questions.length;
  const accuracy = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const xpEarned = (correctCount * XP_REWARDS.QUIZ_PER_CORRECT) + (correctCount > 0 ? XP_REWARDS.QUIZ_COMPLETION_BONUS : 0);

  db.prepare('UPDATE active_quizzes SET submitted = 1 WHERE id = ?').run(quizId);

  db.prepare(`
    INSERT INTO quiz_results (user_id, language, level, unit_id, topic, total_questions, correct_answers, accuracy, xp_earned, details_json)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    user.id,
    quizRow.language,
    quizRow.level,
    quizRow.unit_id,
    quizRow.topic,
    totalQuestions,
    correctCount,
    accuracy,
    xpEarned,
    JSON.stringify(reviewItems)
  );

  const xpSummary = awardXpAndLog({
    userId: user.id,
    language: quizRow.language,
    activityType: 'quiz',
    title: `AI Quiz: ${quizRow.topic}`,
    xpEarned,
    durationSeconds: totalQuestions * 25,
    metadata: { accuracy, totalQuestions, correctCount },
    localDate
  });

  const newlyUnlocked = checkAndUnlockAchievements(user.id);

  return {
    quizId,
    language: quizRow.language,
    level: quizRow.level,
    topic: quizRow.topic,
    totalQuestions,
    correctAnswers: correctCount,
    incorrectAnswers: totalQuestions - correctCount,
    accuracy,
    xpEarned,
    results: reviewItems,
    xpSummary,
    newlyUnlocked
  };
}

module.exports = {
  createAiQuiz,
  submitQuizAnswers,
  validateQuizQuestionsSchema,
  normalizeAnswer
};
