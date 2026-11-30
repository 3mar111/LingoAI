const { VOCAB_ITEMS, VOCAB_CATEGORIES, GRAMMAR_TOPICS } = require('./phrasebook');
const { LANGUAGE_MAP } = require('../config/constants');

const UNIT_BLUEPRINTS = [
  {
    id: 'unit_1',
    order: 1,
    title: 'First Steps',
    description: 'Master essential greetings, introductions, numbers, and simple sentences.',
    lessons: [
      { id: 'u1_l1', title: 'Greetings', itemIds: ['greet_hello', 'greet_morning', 'greet_goodbye', 'greet_how_are_you'], focus: 'greetings' },
      { id: 'u1_l2', title: 'Introducing Yourself', itemIds: ['greet_hello', 'greet_how_are_you', 'fam_friend', 'expr_thank_you'], focus: 'introductions' },
      { id: 'u1_l3', title: 'Basic Vocabulary', itemIds: ['expr_please', 'expr_thank_you', 'expr_excuse_me', 'expr_understand'], focus: 'basics' },
      { id: 'u1_l4', title: 'Numbers', itemIds: ['num_one', 'num_two', 'num_five', 'num_ten'], focus: 'numbers' },
      { id: 'u1_l5', title: 'Simple Sentences', itemIds: ['greet_hello', 'food_water', 'sch_book', 'daily_study'], focus: 'sentences' },
      { id: 'u1_review', title: 'Unit 1 Review Quiz', itemIds: ['greet_hello', 'greet_goodbye', 'num_one', 'num_five', 'expr_thank_you'], isUnitReview: true }
    ]
  },
  {
    id: 'unit_2',
    order: 2,
    title: 'Everyday Communication',
    description: 'Talk about family, food, drinks, daily activities, and polite questions.',
    lessons: [
      { id: 'u2_l1', title: 'Family', itemIds: ['fam_mother', 'fam_father', 'fam_friend', 'greet_how_are_you'], focus: 'family' },
      { id: 'u2_l2', title: 'Food and Drinks', itemIds: ['food_water', 'food_bread', 'food_coffee', 'expr_please'], focus: 'food' },
      { id: 'u2_l3', title: 'Daily Activities', itemIds: ['daily_study', 'daily_sleep', 'food_coffee', 'sch_book'], focus: 'daily' },
      { id: 'u2_l4', title: 'Asking Questions', itemIds: ['greet_how_are_you', 'expr_excuse_me', 'trav_airport', 'food_water'], focus: 'questions' },
      { id: 'u2_l5', title: 'Common Expressions', itemIds: ['expr_thank_you', 'expr_please', 'expr_excuse_me', 'expr_understand'], focus: 'expressions' },
      { id: 'u2_review', title: 'Unit 2 Review Quiz', itemIds: ['fam_mother', 'food_bread', 'daily_study', 'expr_excuse_me', 'expr_understand'], isUnitReview: true }
    ]
  },
  {
    id: 'unit_3',
    order: 3,
    title: 'Grammar Foundations',
    description: 'Build strong grammar instincts with pronouns, present tense, articles, and negation.',
    lessons: [
      { id: 'u3_l1', title: 'Pronouns', itemIds: ['fam_friend', 'fam_mother', 'fam_father', 'expr_understand'], focus: 'pronouns' },
      { id: 'u3_l2', title: 'Present Tense', itemIds: ['daily_study', 'daily_sleep', 'work_office', 'food_coffee'], focus: 'present' },
      { id: 'u3_l3', title: 'Articles & Nouns', itemIds: ['sch_book', 'food_bread', 'trav_hotel', 'work_office'], focus: 'articles' },
      { id: 'u3_l4', title: 'Sentence Structure', itemIds: ['sch_teacher', 'tech_computer', 'trav_ticket', 'daily_study'], focus: 'structure' },
      { id: 'u3_l5', title: 'Negation & Clarity', itemIds: ['expr_understand', 'expr_please', 'food_water', 'work_meeting'], focus: 'negation' },
      { id: 'u3_review', title: 'Unit 3 Review Quiz', itemIds: ['daily_study', 'sch_book', 'sch_teacher', 'work_office', 'expr_understand'], isUnitReview: true }
    ]
  },
  {
    id: 'unit_4',
    order: 4,
    title: 'Real-World Situations',
    description: 'Practice travel, school, workplace meetings, and modern technology.',
    lessons: [
      { id: 'u4_l1', title: 'Travel & Airports', itemIds: ['trav_airport', 'trav_ticket', 'trav_hotel', 'expr_excuse_me'], focus: 'travel' },
      { id: 'u4_l2', title: 'School & Learning', itemIds: ['sch_book', 'sch_teacher', 'daily_study', 'num_ten'], focus: 'school' },
      { id: 'u4_l3', title: 'Workplace Communication', itemIds: ['work_meeting', 'work_office', 'num_five', 'expr_thank_you'], focus: 'work' },
      { id: 'u4_l4', title: 'Technology & Media', itemIds: ['tech_computer', 'tech_internet', 'daily_study', 'sch_book'], focus: 'technology' },
      { id: 'u4_l5', title: 'Fluency Synthesis', itemIds: ['trav_hotel', 'work_meeting', 'tech_internet', 'expr_understand'], focus: 'fluency' },
      { id: 'u4_review', title: 'Unit 4 Review Quiz', itemIds: ['trav_airport', 'trav_ticket', 'work_meeting', 'tech_computer', 'tech_internet'], isUnitReview: true }
    ]
  }
];

function getItemEntry(itemId, targetLang, nativeLang = 'en') {
  const raw = VOCAB_ITEMS.find((v) => v.id === itemId) || VOCAB_ITEMS[0];
  const tData = raw.t[targetLang] || raw.t.en;
  const nData = raw.t[nativeLang] || raw.t.en;
  return {
    id: raw.id,
    category: raw.category,
    targetWord: tData[0],
    pronunciation: tData[1],
    targetSentence: tData[2],
    nativeWord: nData[0],
    nativeSentence: nativeLang === 'en' ? tData[3] : (nData[3] || tData[3]),
    englishMeaning: raw.meaning
  };
}

function getDistractors(correctWord, allItems, targetLang, count = 3, useNative = false) {
  const seen = new Set([correctWord.toLowerCase()]);
  const result = [];
  for (const item of allItems) {
    const candidate = useNative
      ? (item.t[targetLang]?.[0] || item.meaning)
      : (item.t[targetLang]?.[0] || item.t.en[0]);
    if (!seen.has(candidate.toLowerCase())) {
      seen.add(candidate.toLowerCase());
      result.push(candidate);
      if (result.length >= count) break;
    }
  }
  return result;
}

function deterministicShuffle(arr, seedStr) {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i++) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) % 9973;
  }
  for (let i = copy.length - 1; i > 0; i--) {
    seed = (seed * 17 + 7) % 9973;
    const j = seed % (i + 1);
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function buildBlankSentence(sentence, word) {
  if (!sentence || !word) return null;
  const idx = sentence.toLowerCase().indexOf(word.toLowerCase());
  if (idx === -1) return null;
  return sentence.slice(0, idx) + '_____' + sentence.slice(idx + word.length);
}

function generateExercisesForLesson(lesson, targetLang, nativeLang = 'en') {
  const entries = lesson.itemIds.map((id) => getItemEntry(id, targetLang, nativeLang));
  const targetLangName = LANGUAGE_MAP[targetLang]?.name || targetLang;
  const exercises = [];

  // 1. Vocabulary (Multiple Choice)
  const e0 = entries[0];
  const d0 = getDistractors(e0.targetWord, VOCAB_ITEMS, targetLang, 3);
  exercises.push({
    id: `${lesson.id}_ex1`,
    type: 'vocabulary',
    prompt: `Which ${targetLangName} word or phrase means "${e0.nativeWord}"?`,
    hint: `Pronunciation guide: ${e0.pronunciation}`,
    audioText: e0.targetWord,
    options: deterministicShuffle([e0.targetWord, ...d0], `${lesson.id}_1`),
    correctAnswer: e0.targetWord,
    explanation: `"${e0.targetWord}" (${e0.pronunciation}) means "${e0.nativeWord}". Example: ${e0.targetSentence}`
  });

  // 2. Listening comprehension exercise
  const e1 = entries[1] || entries[0];
  const d1 = getDistractors(e1.nativeWord, VOCAB_ITEMS, nativeLang, 3, true);
  exercises.push({
    id: `${lesson.id}_ex2`,
    type: 'listening',
    prompt: `Listen carefully to the audio and select the correct meaning.`,
    audioText: e1.targetWord,
    hint: `Listen again at slower speed if needed.`,
    options: deterministicShuffle([e1.nativeWord, ...d1], `${lesson.id}_2`),
    correctAnswer: e1.nativeWord,
    explanation: `You heard "${e1.targetWord}", which means "${e1.nativeWord}".`
  });

  // 3. Translation (target sentence -> native meaning, or multiple choice for A0/non-Latin friendliness)
  const e2 = entries[2] || entries[0];
  const d2 = getDistractors(e2.nativeWord, VOCAB_ITEMS, nativeLang, 3, true);
  exercises.push({
    id: `${lesson.id}_ex3`,
    type: 'translation',
    prompt: `Translate this ${targetLangName} phrase: "${e2.targetWord}"`,
    audioText: e2.targetWord,
    hint: `Used in: "${e2.targetSentence}"`,
    options: deterministicShuffle([e2.nativeWord, ...d2], `${lesson.id}_3`),
    correctAnswer: e2.nativeWord,
    explanation: `"${e2.targetWord}" translates to "${e2.nativeWord}".`
  });

  // 4. Fill in the blanks OR Grammar focus
  const e3 = entries[3] || entries[0];
  const blanked = buildBlankSentence(e3.targetSentence, e3.targetWord);
  if (blanked) {
    const d3 = getDistractors(e3.targetWord, VOCAB_ITEMS, targetLang, 3);
    exercises.push({
      id: `${lesson.id}_ex4`,
      type: 'fill_blank',
      prompt: `Fill in the missing ${targetLangName} word:`,
      sentence: blanked,
      translationHint: e3.nativeSentence,
      audioText: e3.targetSentence,
      hint: `Meaning of missing word: "${e3.nativeWord}"`,
      options: deterministicShuffle([e3.targetWord, ...d3], `${lesson.id}_4`),
      correctAnswer: e3.targetWord,
      explanation: `Complete sentence: "${e3.targetSentence}" (${e3.nativeSentence}).`
    });
  } else {
    const d3 = getDistractors(e3.targetWord, VOCAB_ITEMS, targetLang, 3);
    exercises.push({
      id: `${lesson.id}_ex4`,
      type: 'grammar',
      prompt: `Choose the natural ${targetLangName} expression for: "${e3.nativeSentence}"`,
      audioText: e3.targetWord,
      hint: `Key word: ${e3.nativeWord}`,
      options: deterministicShuffle([e3.targetWord, ...d3], `${lesson.id}_4`),
      correctAnswer: e3.targetWord,
      explanation: `"${e3.targetWord}" fits naturally in "${e3.targetSentence}".`
    });
  }

  // 5. Sentence construction (word tiles) OR Multiple choice if single-token script
  const sentenceWords = e0.targetSentence.split(/\s+/).filter(Boolean);
  if (sentenceWords.length >= 3) {
    exercises.push({
      id: `${lesson.id}_ex5`,
      type: 'sentence_construction',
      prompt: `Build the ${targetLangName} sentence meaning: "${e0.nativeSentence}"`,
      tokens: deterministicShuffle(sentenceWords, `${lesson.id}_5`),
      audioText: e0.targetSentence,
      hint: `Starts with "${sentenceWords[0]}"`,
      correctAnswer: e0.targetSentence,
      explanation: `Correct sentence: "${e0.targetSentence}"`
    });
  } else {
    const d4 = getDistractors(e0.targetWord, VOCAB_ITEMS, targetLang, 3);
    exercises.push({
      id: `${lesson.id}_ex5`,
      type: 'multiple_choice',
      prompt: `Select the ${targetLangName} phrase for "${e0.nativeSentence}"`,
      audioText: e0.targetSentence,
      hint: `Focus on "${e0.nativeWord}"`,
      options: deterministicShuffle([e0.targetSentence, ...d4], `${lesson.id}_5`),
      correctAnswer: e0.targetSentence,
      explanation: `"${e0.targetSentence}" means "${e0.nativeSentence}".`
    });
  }

  // 6. Speaking OR Reading comprehension (alternating across lessons so every unit covers both!)
  const lessonIndexHint = lesson.id.endsWith('2') || lesson.id.endsWith('4') || lesson.isUnitReview;
  if (lessonIndexHint) {
    exercises.push({
      id: `${lesson.id}_ex6`,
      type: 'reading_comprehension',
      prompt: `Read this ${targetLangName} sentence and choose its meaning:`,
      passage: e2.targetSentence,
      audioText: e2.targetSentence,
      hint: `Key word "${e2.targetWord}" means "${e2.nativeWord}".`,
      options: deterministicShuffle([
        e2.nativeSentence,
        e0.nativeSentence,
        e1.nativeSentence,
        'I will see you next year at the museum.'
      ], `${lesson.id}_6`),
      correctAnswer: e2.nativeSentence,
      explanation: `"${e2.targetSentence}" means "${e2.nativeSentence}".`
    });
  } else {
    exercises.push({
      id: `${lesson.id}_ex6`,
      type: 'speaking',
      prompt: `Speak (or type) this ${targetLangName} phrase aloud:`,
      targetPhrase: e1.targetWord,
      translationHint: e1.nativeWord,
      pronunciation: e1.pronunciation,
      audioText: e1.targetWord,
      hint: `Pronunciation: ${e1.pronunciation}`,
      correctAnswer: e1.targetWord,
      explanation: `Great speaking practice! "${e1.targetWord}" (${e1.pronunciation}) means "${e1.nativeWord}".`
    });
  }

  return exercises;
}

function getLinearLessonOrder() {
  const list = [];
  for (const unit of UNIT_BLUEPRINTS) {
    for (const lesson of unit.lessons) {
      list.push({ unitId: unit.id, lessonId: lesson.id, isUnitReview: Boolean(lesson.isUnitReview) });
    }
  }
  return list;
}

function getLessonMeta(lessonId) {
  for (const unit of UNIT_BLUEPRINTS) {
    const found = unit.lessons.find((l) => l.id === lessonId);
    if (found) {
      return { unit, lesson: found };
    }
  }
  return null;
}

function computeUnlockedLessonIds(completedLessonIdsSet) {
  const linear = getLinearLessonOrder();
  const unlocked = new Set();
  for (let i = 0; i < linear.length; i++) {
    const item = linear[i];
    if (i === 0) {
      unlocked.add(item.lessonId);
    } else if (completedLessonIdsSet.has(linear[i - 1].lessonId)) {
      unlocked.add(item.lessonId);
    }
    if (completedLessonIdsSet.has(item.lessonId)) {
      unlocked.add(item.lessonId);
    }
  }
  return unlocked;
}

function getCourseWithProgress(completedProgressRows, targetLang, proficiencyLevel, learningGoals = []) {
  const completedMap = new Map();
  const completedSet = new Set();
  for (const row of completedProgressRows) {
    completedMap.set(row.lesson_id, row);
    if (row.completed) {
      completedSet.add(row.lesson_id);
    }
  }

  const unlockedSet = computeUnlockedLessonIds(completedSet);

  const units = UNIT_BLUEPRINTS.map((unit) => {
    const lessons = unit.lessons.map((lesson) => {
      const prog = completedMap.get(lesson.id);
      const completed = Boolean(prog && prog.completed);
      const unlocked = unlockedSet.has(lesson.id);
      return {
        id: lesson.id,
        unitId: unit.id,
        title: lesson.title,
        isUnitReview: Boolean(lesson.isUnitReview),
        unlocked,
        completed,
        accuracy: prog ? prog.accuracy : 0,
        attempts: prog ? prog.attempts : 0
      };
    });

    const completedCount = lessons.filter((l) => l.completed).length;
    return {
      id: unit.id,
      order: unit.order,
      title: unit.title,
      description: unit.description,
      completedCount,
      totalLessons: lessons.length,
      progressPercent: Math.round((completedCount / lessons.length) * 100),
      lessons
    };
  });

  // Determine recommended next lesson
  let nextLesson = null;
  for (const unit of units) {
    for (const lesson of unit.lessons) {
      if (lesson.unlocked && !lesson.completed) {
        nextLesson = { ...lesson, unitTitle: unit.title };
        break;
      }
    }
    if (nextLesson) break;
  }
  if (!nextLesson && units.length > 0) {
    const lastUnit = units[units.length - 1];
    nextLesson = { ...lastUnit.lessons[lastUnit.lessons.length - 1], unitTitle: lastUnit.title };
  }

  return {
    language: targetLang,
    languageName: LANGUAGE_MAP[targetLang]?.name || targetLang,
    proficiencyLevel,
    learningGoals,
    units,
    nextLesson
  };
}

function getVocabularyCatalog(targetLang, nativeLang = 'en', progressRows = []) {
  const progressMap = new Map(progressRows.map((r) => [r.word_id, r]));
  const items = VOCAB_ITEMS.map((item) => {
    const entry = getItemEntry(item.id, targetLang, nativeLang);
    const prog = progressMap.get(item.id);
    return {
      ...entry,
      status: prog ? prog.status : 'new',
      reviewCount: prog ? prog.review_count : 0,
      correctCount: prog ? prog.correct_count : 0,
      nextReviewAt: prog ? prog.next_review_at : null
    };
  });

  return {
    categories: VOCAB_CATEGORIES,
    items
  };
}

function getGrammarLessons(targetLang, nativeLang = 'en', level = 'A1') {
  return GRAMMAR_TOPICS.map((topic) => {
    const examples = topic.sampleKeys.map((key) => {
      const e = getItemEntry(key, targetLang, nativeLang);
      return {
        target: e.targetSentence,
        translation: e.nativeSentence,
        highlight: e.targetWord,
        pronunciation: e.pronunciation
      };
    });

    const firstEx = getItemEntry(topic.sampleKeys[0], targetLang, nativeLang);
    const distractors = getDistractors(firstEx.targetWord, VOCAB_ITEMS, targetLang, 3);

    return {
      id: topic.id,
      minLevel: topic.minLevel,
      adaptedFor: level,
      title: topic.title,
      summary: topic.summary,
      rules: topic.rules,
      commonMistake: topic.commonMistake,
      examples,
      quickCheck: {
        prompt: `Which ${LANGUAGE_MAP[targetLang]?.name || targetLang} phrase completes this pattern for "${firstEx.nativeWord}"?`,
        options: deterministicShuffle([firstEx.targetWord, ...distractors], topic.id),
        correctAnswer: firstEx.targetWord,
        explanation: `"${firstEx.targetWord}" appears in "${firstEx.targetSentence}".`
      }
    };
  });
}

function getListeningExercises(targetLang, nativeLang = 'en') {
  const selectedIds = [
    'greet_hello',
    'greet_how_are_you',
    'food_water',
    'food_coffee',
    'trav_airport',
    'trav_ticket',
    'work_meeting',
    'daily_study'
  ];

  return selectedIds.map((id, idx) => {
    const entry = getItemEntry(id, targetLang, nativeLang);
    const distractors = VOCAB_ITEMS
      .filter((v) => v.id !== id)
      .slice(idx % 5, (idx % 5) + 3)
      .map((v) => (v.t[nativeLang]?.[3] || v.t.en[3]));

    return {
      id: `listen_${id}`,
      category: entry.category,
      audioText: entry.targetSentence,
      transcript: entry.targetSentence,
      translation: entry.nativeSentence,
      pronunciation: entry.pronunciation,
      question: 'What did you hear in the audio?',
      options: deterministicShuffle([entry.nativeSentence, ...distractors], `listen_${id}`),
      correctAnswer: entry.nativeSentence
    };
  });
}

function getPronunciationPhrases(targetLang, nativeLang = 'en') {
  return VOCAB_ITEMS.slice(0, 14).map((item) => {
    const entry = getItemEntry(item.id, targetLang, nativeLang);
    return {
      id: item.id,
      category: item.category,
      text: entry.targetSentence,
      word: entry.targetWord,
      meaning: entry.nativeSentence,
      pronunciation: entry.pronunciation
    };
  });
}

module.exports = {
  UNIT_BLUEPRINTS,
  getLessonMeta,
  computeUnlockedLessonIds,
  generateExercisesForLesson,
  getCourseWithProgress,
  getVocabularyCatalog,
  getGrammarLessons,
  getListeningExercises,
  getPronunciationPhrases
};
