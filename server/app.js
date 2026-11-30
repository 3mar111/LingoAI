
const path = require('path');
const express = require('express');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

const { initDatabase } = require('./database/db');
const { getAiConfigStatus, runAiDiagnostic } = require('./services/openai');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const {
  LANGUAGES,
  LEVELS,
  LEARNING_GOALS,
  DAILY_TARGETS,
  XP_REWARDS,
  HEART_CONFIG,
  ACHIEVEMENTS_CATALOG,
  TUTOR_TOPICS,
  TUTOR_MODES,
  FEEDBACK_CATEGORIES
} = require('./config/constants');

const profileRoutes = require('./routes/profile');
const progressRoutes = require('./routes/progress');
const chatRoutes = require('./routes/chat');
const quizRoutes = require('./routes/quiz');
const pronunciationRoutes = require('./routes/pronunciation');
const learningRoutes = require('./routes/learning');
const feedbackRoutes = require('./routes/feedback');

const pkg = require('../package.json');

function createApp(options = {}) {
  initDatabase(options.dbPath);

  const app = express();
  app.set('trust proxy', 1);

  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          imgSrc: ["'self'", 'data:'],
          connectSrc: ["'self'"],
          fontSrc: ["'self'", 'data:'],
          objectSrc: ["'none'"],
          frameAncestors: ["'none'"]
        }
      }
    })
  );

  app.use(express.json({ limit: '256kb' }));

  const aiLimiter = rateLimit({
    windowMs: 60 * 1000,
    max: 25,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many AI requests in a short period. Please wait a moment and try again.'
    }
  });

  // Health & diagnostics
  app.get('/api/health', (_req, res) => {
    const ai = getAiConfigStatus();

    res.json({
      success: true,
      status: 'ok',
      version: pkg.version,
      provider: ai.provider,
      ollamaConfigured: ai.ollamaConfigured,
      modelConfigured: ai.modelConfigured,
      configuredModel: ai.configuredModel,
      aiServiceConfigured: ai.readyForRequests,
      timestamp: new Date().toISOString()
    });
  });

  app.post('/api/diagnostics', aiLimiter, async (_req, res, next) => {
    try {
      const report = await runAiDiagnostic();

      res.status(report.ok ? 200 : 503).json({
        success: report.ok,
        ...report
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/config', (_req, res) => {
    res.json({
      success: true,
      languages: LANGUAGES,
      levels: LEVELS,
      learningGoals: LEARNING_GOALS,
      dailyTargets: DAILY_TARGETS,
      xpRewards: XP_REWARDS,
      heartConfig: HEART_CONFIG,
      achievements: ACHIEVEMENTS_CATALOG,
      tutorTopics: TUTOR_TOPICS,
      tutorModes: TUTOR_MODES,
      feedbackCategories: FEEDBACK_CATEGORIES
    });
  });

  // Feature API routes
  app.use('/api/profile', profileRoutes);
  app.use('/api/progress', progressRoutes);
  app.use('/api/chat', aiLimiter, chatRoutes);
  app.use('/api/quiz', aiLimiter, quizRoutes);
  app.use('/api/pronunciation', pronunciationRoutes);
  app.use('/api/feedback', feedbackRoutes);
  app.use('/api', learningRoutes);

  // Static frontend
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir));

  app.use(notFoundHandler);

  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api/')) return next();
    return res.sendFile(path.join(publicDir, 'index.html'));
  });

  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
