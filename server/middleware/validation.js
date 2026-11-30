const { AppError } = require('./errorHandler');
const {
  LANGUAGE_MAP,
  LEVELS,
  FEEDBACK_CATEGORIES,
  TUTOR_MODES
} = require('../config/constants');

const LEVEL_CODES = new Set(LEVELS.map((l) => l.code));
const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeText(value, maxLength = 2000) {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function getLocalDateOrFallback(dateStr) {
  if (typeof dateStr === 'string' && DATE_REGEX.test(dateStr)) {
    return dateStr;
  }
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function validateLanguageCode(code, fieldName = 'language') {
  if (typeof code !== 'string' || !LANGUAGE_MAP[code]) {
    throw new AppError(400, 'INVALID_LANGUAGE', `Unsupported ${fieldName} code.`);
  }
  return code;
}

function validateLevelCode(level) {
  if (typeof level !== 'string' || !LEVEL_CODES.has(level)) {
    throw new AppError(400, 'INVALID_LEVEL', 'Proficiency level must be one of A0, A1, A2, B1, B2, C1, C2.');
  }
  return level;
}

function validateFeedbackPayload(req, _res, next) {
  const { category, message, rating } = req.body || {};

  if (typeof category !== 'string' || !FEEDBACK_CATEGORIES.includes(category)) {
    return next(new AppError(400, 'INVALID_FEEDBACK_CATEGORY', 'Please select a valid feedback category.'));
  }

  const cleanMessage = sanitizeText(message, 2000);
  if (!cleanMessage || cleanMessage.length < 5) {
    return next(new AppError(400, 'INVALID_FEEDBACK_MESSAGE', 'Feedback message must be at least 5 characters long.'));
  }

  let parsedRating = null;
  if (rating !== undefined && rating !== null && rating !== '') {
    const num = Number(rating);
    if (!Number.isInteger(num) || num < 1 || num > 5) {
      return next(new AppError(400, 'INVALID_RATING', 'Rating must be an integer between 1 and 5.'));
    }
    parsedRating = num;
  }

  req.validatedFeedback = {
    category,
    message: cleanMessage,
    rating: parsedRating
  };
  return next();
}

function validateChatPayload(req, _res, next) {
  const {
    messages,
    targetLanguage,
    nativeLanguage,
    proficiencyLevel,
    topic,
    mode,
    difficulty,
    correctionPreference
  } = req.body || {};

  if (!Array.isArray(messages) || messages.length === 0) {
    return next(new AppError(400, 'INVALID_MESSAGES', 'At least one chat message is required.'));
  }

  if (messages.length > 30) {
    return next(new AppError(400, 'TOO_MANY_MESSAGES', 'Conversation slice exceeds maximum allowed messages.'));
  }

  const cleanedMessages = [];
  for (const msg of messages) {
    if (!msg || !['user', 'assistant'].includes(msg.role)) {
      return next(new AppError(400, 'INVALID_MESSAGE_ROLE', 'Each message must have role "user" or "assistant".'));
    }
    const content = sanitizeText(msg.content, 1200);
    if (!content) {
      return next(new AppError(400, 'EMPTY_MESSAGE', 'Message content cannot be empty.'));
    }
    cleanedMessages.push({ role: msg.role, content });
  }

  if (cleanedMessages[cleanedMessages.length - 1].role !== 'user') {
    return next(new AppError(400, 'INVALID_TURN', 'The final message in the request must come from the user.'));
  }

  try {
    const cleanTarget = validateLanguageCode(targetLanguage || 'es', 'targetLanguage');
    const cleanNative = validateLanguageCode(nativeLanguage || 'en', 'nativeLanguage');
    const cleanLevel = validateLevelCode(proficiencyLevel || 'A1');
    const cleanTopic = sanitizeText(topic || 'Free conversation', 100) || 'Free conversation';
    const cleanMode = TUTOR_MODES.includes(mode) ? mode : 'Free Conversation';
    const cleanDifficulty = ['gentle', 'standard', 'challenging'].includes(difficulty) ? difficulty : 'standard';
    const cleanCorrection = ['always', 'gentle', 'end'].includes(correctionPreference) ? correctionPreference : 'always';

    req.validatedChat = {
      messages: cleanedMessages,
      targetLanguage: cleanTarget,
      nativeLanguage: cleanNative,
      proficiencyLevel: cleanLevel,
      topic: cleanTopic,
      mode: cleanMode,
      difficulty: cleanDifficulty,
      correctionPreference: cleanCorrection
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function validateQuizPayload(req, _res, next) {
  const { targetLanguage, level, unitId, topic, exerciseType, questionCount } = req.body || {};
  try {
    const cleanTarget = validateLanguageCode(targetLanguage || 'es', 'targetLanguage');
    const cleanLevel = validateLevelCode(level || 'A1');
    const cleanTopic = sanitizeText(topic || 'Everyday Communication', 120) || 'Everyday Communication';
    const cleanUnitId = unitId ? sanitizeText(String(unitId), 60) : null;
    const cleanType = sanitizeText(exerciseType || 'mixed', 40) || 'mixed';
    const count = Number(questionCount || 5);
    if (!Number.isInteger(count) || count < 3 || count > 10) {
      return next(new AppError(400, 'INVALID_QUESTION_COUNT', 'Question count must be an integer between 3 and 10.'));
    }

    req.validatedQuiz = {
      targetLanguage: cleanTarget,
      level: cleanLevel,
      unitId: cleanUnitId,
      topic: cleanTopic,
      exerciseType: cleanType,
      questionCount: count
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

function validatePronunciationPayload(req, _res, next) {
  const { expectedText, transcript, targetLanguage, confidence } = req.body || {};
  try {
    const cleanTarget = validateLanguageCode(targetLanguage || 'es', 'targetLanguage');
    const cleanExpected = sanitizeText(expectedText, 400);
    const cleanTranscript = sanitizeText(transcript, 400);

    if (!cleanExpected) {
      return next(new AppError(400, 'MISSING_EXPECTED_TEXT', 'Expected text is required.'));
    }
    if (!cleanTranscript) {
      return next(new AppError(400, 'MISSING_TRANSCRIPT', 'Recognized transcript or practice text is required.'));
    }

    let parsedConfidence = null;
    if (confidence !== undefined && confidence !== null && confidence !== '') {
      const c = Number(confidence);
      if (!Number.isNaN(c) && c >= 0 && c <= 1) {
        parsedConfidence = Number(c.toFixed(3));
      }
    }

    req.validatedPronunciation = {
      targetLanguage: cleanTarget,
      expectedText: cleanExpected,
      transcript: cleanTranscript,
      confidence: parsedConfidence
    };
    return next();
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  sanitizeText,
  getLocalDateOrFallback,
  validateLanguageCode,
  validateLevelCode,
  validateFeedbackPayload,
  validateChatPayload,
  validateQuizPayload,
  validatePronunciationPayload
};
