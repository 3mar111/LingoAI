const LANGUAGES = [
  { code: 'en', name: 'English', nativeName: 'English', dir: 'ltr', speechCode: 'en-US', flag: '🇬🇧' },
  { code: 'ar', name: 'Arabic', nativeName: 'العربية', dir: 'rtl', speechCode: 'ar-SA', flag: '🇸🇦' },
  { code: 'fr', name: 'French', nativeName: 'Français', dir: 'ltr', speechCode: 'fr-FR', flag: '🇫🇷' },
  { code: 'es', name: 'Spanish', nativeName: 'Español', dir: 'ltr', speechCode: 'es-ES', flag: '🇪🇸' },
  { code: 'de', name: 'German', nativeName: 'Deutsch', dir: 'ltr', speechCode: 'de-DE', flag: '🇩🇪' },
  { code: 'it', name: 'Italian', nativeName: 'Italiano', dir: 'ltr', speechCode: 'it-IT', flag: '🇮🇹' },
  { code: 'pt', name: 'Portuguese', nativeName: 'Português', dir: 'ltr', speechCode: 'pt-PT', flag: '🇵🇹' },
  { code: 'tr', name: 'Turkish', nativeName: 'Türkçe', dir: 'ltr', speechCode: 'tr-TR', flag: '🇹🇷' },
  { code: 'zh', name: 'Chinese', nativeName: '中文', dir: 'ltr', speechCode: 'zh-CN', flag: '🇨🇳' },
  { code: 'ja', name: 'Japanese', nativeName: '日本語', dir: 'ltr', speechCode: 'ja-JP', flag: '🇯🇵' },
  { code: 'ko', name: 'Korean', nativeName: '한국어', dir: 'ltr', speechCode: 'ko-KR', flag: '🇰🇷' },
  { code: 'ru', name: 'Russian', nativeName: 'Русский', dir: 'ltr', speechCode: 'ru-RU', flag: '🇷🇺' },
  { code: 'hi', name: 'Hindi', nativeName: 'हिन्दी', dir: 'ltr', speechCode: 'hi-IN', flag: '🇮🇳' }
];

const LANGUAGE_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.code, l]));

const LEVELS = [
  { code: 'A0', label: 'Complete Beginner', shortDesc: 'Brand new to the language. Start with basics, greetings, and core sounds.' },
  { code: 'A1', label: 'Beginner', shortDesc: 'Can understand and use familiar everyday expressions and very basic phrases.' },
  { code: 'A2', label: 'Elementary', shortDesc: 'Can communicate in simple routine tasks and describe immediate background.' },
  { code: 'B1', label: 'Intermediate', shortDesc: 'Can handle most travel situations and produce simple connected text.' },
  { code: 'B2', label: 'Upper Intermediate', shortDesc: 'Can interact with fluency and explain viewpoints on topical issues.' },
  { code: 'C1', label: 'Advanced', shortDesc: 'Can express ideas fluently and use language flexibly for academic or work goals.' },
  { code: 'C2', label: 'Proficient', shortDesc: 'Can understand virtually everything heard or read and express fine shades of meaning.' }
];

const LEARNING_GOALS = [
  'daily_conversation',
  'travel',
  'school_education',
  'professional_communication',
  'reading_writing',
  'listening_comprehension',
  'speaking_confidence'
];

const DAILY_TARGETS = [
  { minutes: 5, xp: 15 },
  { minutes: 10, xp: 30 },
  { minutes: 15, xp: 45 },
  { minutes: 20, xp: 60 },
  { minutes: 30, xp: 90 }
];

const XP_REWARDS = {
  LESSON_COMPLETE: 10,
  HIGH_ACCURACY_BONUS: 5,
  HIGH_ACCURACY_THRESHOLD: 80,
  UNIT_REVIEW_COMPLETE: 25,
  QUIZ_PER_CORRECT: 4,
  QUIZ_COMPLETION_BONUS: 5,
  PRONUNCIATION_PRACTICE: 5,
  TUTOR_PRACTICE: 3,
  VOCAB_REVIEW: 2
};

const HEART_CONFIG = {
  MAX_HEARTS: 5,
  RECOVERY_MINUTES: 5
};

const XP_LEVELS = [
  { level: 1, title: 'Beginner', minXp: 0 },
  { level: 2, title: 'Explorer', minXp: 100 },
  { level: 3, title: 'Learner', minXp: 250 },
  { level: 4, title: 'Communicator', minXp: 500 },
  { level: 5, title: 'Fluent Path', minXp: 1000 },
  { level: 6, title: 'Polyglot', minXp: 2000 }
];

const ACHIEVEMENTS_CATALOG = [
  { key: 'first_lesson', title: 'First Lesson', description: 'Complete your first interactive lesson', icon: '🎯' },
  { key: 'first_quiz', title: 'First Quiz', description: 'Complete your first AI-generated quiz', icon: '🧠' },
  { key: 'xp_100', title: '100 XP', description: 'Earn 100 total XP', icon: '⚡' },
  { key: 'xp_500', title: '500 XP', description: 'Earn 500 total XP', icon: '🏆' },
  { key: 'streak_7', title: '7-Day Streak', description: 'Maintain a 7-day learning streak', icon: '🔥' },
  { key: 'vocab_master', title: 'Vocabulary Master', description: 'Master or know at least 15 vocabulary words', icon: '📚' },
  { key: 'grammar_explorer', title: 'Grammar Explorer', description: 'Complete a Grammar Foundations lesson or grammar quiz', icon: '📐' },
  { key: 'speaking_practice', title: 'Speaking Practice', description: 'Complete 3 pronunciation lab sessions', icon: '🎙️' },
  { key: 'perfect_lesson', title: 'Perfect Lesson', description: 'Finish a lesson with 100% accuracy', icon: '💎' }
];

const TUTOR_TOPICS = [
  'Introducing yourself',
  'Daily life',
  'Food and restaurants',
  'Travel',
  'Shopping',
  'School',
  'Work',
  'Hobbies',
  'Family',
  'Technology',
  'Free conversation'
];

const TUTOR_MODES = [
  'Free Conversation',
  'Guided Conversation',
  'Grammar Practice',
  'Vocabulary Practice',
  'Roleplay',
  'Mistake Correction'
];

const FEEDBACK_CATEGORIES = [
  'Bug Report',
  'AI Problem',
  'Lesson Problem',
  'UI/UX Suggestion',
  'Feature Request',
  'Other'
];

function getXpLevelInfo(totalXp = 0) {
  let current = XP_LEVELS[0];
  let next = XP_LEVELS[1] || null;
  for (let i = 0; i < XP_LEVELS.length; i++) {
    if (totalXp >= XP_LEVELS[i].minXp) {
      current = XP_LEVELS[i];
      next = XP_LEVELS[i + 1] || null;
    }
  }
  const xpIntoLevel = totalXp - current.minXp;
  const xpSpan = next ? next.minXp - current.minXp : 1;
  const progressPercent = next ? Math.min(100, Math.round((xpIntoLevel / xpSpan) * 100)) : 100;
  return {
    level: current.level,
    title: current.title,
    minXp: current.minXp,
    nextLevelXp: next ? next.minXp : null,
    progressPercent
  };
}

module.exports = {
  LANGUAGES,
  LANGUAGE_MAP,
  LEVELS,
  LEARNING_GOALS,
  DAILY_TARGETS,
  XP_REWARDS,
  HEART_CONFIG,
  XP_LEVELS,
  ACHIEVEMENTS_CATALOG,
  TUTOR_TOPICS,
  TUTOR_MODES,
  FEEDBACK_CATEGORIES,
  getXpLevelInfo
};
