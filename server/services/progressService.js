const { getDb } = require('../database/db');
const {
  HEART_CONFIG,
  ACHIEVEMENTS_CATALOG,
  getXpLevelInfo
} = require('../config/constants');
const { getLocalDateOrFallback } = require('../middleware/validation');

function getDailyChallengeTemplates() {
  return [
    {
      key: 'daily_lesson',
      title: 'Lesson Achiever',
      description: 'Complete 1 lesson today',
      targetCount: 1,
      xpReward: 20
    },
    {
      key: 'daily_vocab',
      title: 'Word Collector',
      description: 'Practice 5 vocabulary words today',
      targetCount: 5,
      xpReward: 15
    },
    {
      key: 'daily_speaking',
      title: 'Voice Builder',
      description: 'Complete 2 pronunciation lab checks today',
      targetCount: 2,
      xpReward: 15
    },
    {
      key: 'daily_tutor',
      title: 'AI Conversation',
      description: 'Send 3 messages in the AI Tutor today',
      targetCount: 3,
      xpReward: 20
    }
  ];
}

function getPrimaryUser(db = getDb()) {
  return db.prepare('SELECT * FROM users ORDER BY id ASC LIMIT 1').get();
}

function syncUserHeartsAndDailyXp(user, localDate) {
  const db = getDb();
  const today = getLocalDateOrFallback(localDate);
  let hearts = user.hearts;
  let heartsUpdatedAt = user.hearts_updated_at;

  // Recover hearts over time
  if (hearts < HEART_CONFIG.MAX_HEARTS && heartsUpdatedAt) {
    const lastMs = Date.parse(heartsUpdatedAt.endsWith('Z') ? heartsUpdatedAt : `${heartsUpdatedAt}Z`);
    if (!Number.isNaN(lastMs)) {
      const elapsedMinutes = Math.floor((Date.now() - lastMs) / 60000);
      const recovered = Math.floor(elapsedMinutes / HEART_CONFIG.RECOVERY_MINUTES);
      if (recovered > 0) {
        hearts = Math.min(HEART_CONFIG.MAX_HEARTS, hearts + recovered);
        heartsUpdatedAt = new Date().toISOString().replace('T', ' ').slice(0, 19);
        db.prepare('UPDATE users SET hearts = ?, hearts_updated_at = ? WHERE id = ?')
          .run(hearts, heartsUpdatedAt, user.id);
      }
    }
  }

  // Reset daily_xp if date changed
  let dailyXp = user.daily_xp;
  if (user.daily_xp_date !== today) {
    dailyXp = 0;
    db.prepare('UPDATE users SET daily_xp = 0, daily_xp_date = ? WHERE id = ?')
      .run(today, user.id);
  }

  return {
    ...user,
    hearts,
    hearts_updated_at: heartsUpdatedAt,
    daily_xp: dailyXp,
    daily_xp_date: today
  };
}

function previousDateString(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() - 1);
  return dt.toISOString().slice(0, 10);
}

function updateStreak(userId, localDate) {
  const db = getDb();
  const today = getLocalDateOrFallback(localDate);
  const user = db.prepare('SELECT current_streak, longest_streak, last_active_date FROM users WHERE id = ?').get(userId);
  if (!user) return { currentStreak: 0, longestStreak: 0 };

  let current = user.current_streak || 0;
  let longest = user.longest_streak || 0;

  if (user.last_active_date === today) {
    return { currentStreak: current, longestStreak: longest };
  }

  const yesterday = previousDateString(today);
  if (user.last_active_date === yesterday) {
    current += 1;
  } else {
    current = 1;
  }

  if (current > longest) {
    longest = current;
  }

  db.prepare('UPDATE users SET current_streak = ?, longest_streak = ?, last_active_date = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(current, longest, today, userId);

  return { currentStreak: current, longestStreak: longest };
}

function awardXpAndLog({ userId, language, activityType, title, xpEarned, durationSeconds = 0, metadata = null, localDate }) {
  const db = getDb();
  const today = getLocalDateOrFallback(localDate);
  const user = syncUserHeartsAndDailyXp(getPrimaryUser(db), today);

  const safeXp = Math.max(0, Math.round(xpEarned || 0));
  const newTotalXp = (user.total_xp || 0) + safeXp;
  const newDailyXp = (user.daily_xp || 0) + safeXp;

  db.prepare(`
    UPDATE users
    SET total_xp = ?, daily_xp = ?, daily_xp_date = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(newTotalXp, newDailyXp, today, userId);

  const streakInfo = updateStreak(userId, today);

  db.prepare(`
    INSERT INTO activity_log (user_id, language, activity_type, title, xp_earned, duration_seconds, metadata_json, local_date)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    userId,
    language,
    activityType,
    title,
    safeXp,
    Math.max(0, Math.round(durationSeconds || 0)),
    metadata ? JSON.stringify(metadata) : null,
    today
  );

  return {
    totalXp: newTotalXp,
    dailyXp: newDailyXp,
    levelInfo: getXpLevelInfo(newTotalXp),
    ...streakInfo
  };
}

function ensureDailyChallenge(userId, localDate) {
  const db = getDb();
  const today = getLocalDateOrFallback(localDate);
  const existing = db.prepare('SELECT * FROM daily_challenges WHERE user_id = ? AND challenge_date = ?')
    .get(userId, today);

  if (existing) return existing;

  const templates = getDailyChallengeTemplates();
  // Deterministic pick based on date digits
  const dayNum = Number(today.replace(/-/g, '')) || 1;
  const pick = templates[dayNum % templates.length];

  db.prepare(`
    INSERT INTO daily_challenges (user_id, challenge_date, challenge_key, title, description, target_count, current_count, xp_reward)
    VALUES (?, ?, ?, ?, ?, ?, 0, ?)
  `).run(userId, today, pick.key, pick.title, pick.description, pick.targetCount, pick.xpReward);

  return db.prepare('SELECT * FROM daily_challenges WHERE user_id = ? AND challenge_date = ?')
    .get(userId, today);
}

function incrementDailyChallenge(userId, challengeKey, incrementBy = 1, localDate, language = 'es') {
  const db = getDb();
  const today = getLocalDateOrFallback(localDate);
  const challenge = ensureDailyChallenge(userId, today);

  if (!challenge || challenge.challenge_key !== challengeKey || challenge.completed) {
    return { challenge, newlyCompleted: false, bonusXp: 0 };
  }

  const nextCount = Math.min(challenge.target_count, challenge.current_count + incrementBy);
  const isNowCompleted = nextCount >= challenge.target_count ? 1 : 0;

  db.prepare(`
    UPDATE daily_challenges
    SET current_count = ?, completed = ?, completed_at = CASE WHEN ? = 1 THEN datetime('now') ELSE completed_at END
    WHERE id = ?
  `).run(nextCount, isNowCompleted, isNowCompleted, challenge.id);

  let bonusXp = 0;
  if (isNowCompleted && !challenge.completed) {
    bonusXp = challenge.xp_reward;
    awardXpAndLog({
      userId,
      language,
      activityType: 'daily_challenge',
      title: `Daily Challenge: ${challenge.title}`,
      xpEarned: bonusXp,
      durationSeconds: 0,
      localDate: today
    });
  }

  const updated = db.prepare('SELECT * FROM daily_challenges WHERE id = ?').get(challenge.id);
  return { challenge: updated, newlyCompleted: Boolean(isNowCompleted), bonusXp };
}

function checkAndUnlockAchievements(userId) {
  const db = getDb();
  const user = getPrimaryUser(db);
  if (!user) return [];

  const unlockedRows = db.prepare('SELECT achievement_key FROM achievements WHERE user_id = ?').all(userId);
  const already = new Set(unlockedRows.map((r) => r.achievement_key));

  const completedLessonsCount = db.prepare('SELECT COUNT(*) AS cnt FROM course_progress WHERE user_id = ? AND completed = 1').get(userId).cnt;
  const quizCount = db.prepare('SELECT COUNT(*) AS cnt FROM quiz_results WHERE user_id = ?').get(userId).cnt;
  const vocabKnownCount = db.prepare("SELECT COUNT(*) AS cnt FROM vocabulary_progress WHERE user_id = ? AND status IN ('known', 'mastered')").get(userId).cnt;
  const grammarDone = db.prepare("SELECT COUNT(*) AS cnt FROM course_progress WHERE user_id = ? AND completed = 1 AND unit_id = 'unit_3'").get(userId).cnt;
  const grammarQuizDone = db.prepare("SELECT COUNT(*) AS cnt FROM quiz_results WHERE user_id = ? AND lower(topic) LIKE '%grammar%'").get(userId).cnt;
  const speakingCount = db.prepare('SELECT COUNT(*) AS cnt FROM speaking_sessions WHERE user_id = ?').get(userId).cnt;
  const perfectLessonCount = db.prepare('SELECT COUNT(*) AS cnt FROM course_progress WHERE user_id = ? AND completed = 1 AND accuracy = 100').get(userId).cnt;

  const conditions = {
    first_lesson: completedLessonsCount >= 1,
    first_quiz: quizCount >= 1,
    xp_100: user.total_xp >= 100,
    xp_500: user.total_xp >= 500,
    streak_7: user.longest_streak >= 7 || user.current_streak >= 7,
    vocab_master: vocabKnownCount >= 15,
    grammar_explorer: grammarDone >= 1 || grammarQuizDone >= 1,
    speaking_practice: speakingCount >= 3,
    perfect_lesson: perfectLessonCount >= 1
  };

  const newlyUnlocked = [];
  const insertStmt = db.prepare('INSERT OR IGNORE INTO achievements (user_id, achievement_key) VALUES (?, ?)');

  for (const item of ACHIEVEMENTS_CATALOG) {
    if (!already.has(item.key) && conditions[item.key]) {
      insertStmt.run(userId, item.key);
      newlyUnlocked.push(item);
    }
  }

  return newlyUnlocked;
}

module.exports = {
  getPrimaryUser,
  syncUserHeartsAndDailyXp,
  updateStreak,
  awardXpAndLog,
  ensureDailyChallenge,
  incrementDailyChallenge,
  checkAndUnlockAchievements
};
