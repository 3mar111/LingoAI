const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { createApp } = require('../server/app');
const { closeDatabase } = require('../server/database/db');
const { validateQuizQuestionsSchema } = require('../server/services/quizService');

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'lingoai-test-'));
const testDbPath = path.join(tmpDir, 'test.db');

let server;
let baseUrl;

async function startTestServer() {
  // Ensure clean env for missing-key tests
  delete process.env.OPENAI_API_KEY;
  delete process.env.OPENAI_MODEL;

  const app = createApp({ dbPath: testDbPath });
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      baseUrl = `http://127.0.0.1:${addr.port}`;
      resolve();
    });
  });
}

async function stopTestServer() {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
    server = null;
  }
  closeDatabase();
}

test.before(async () => {
  await startTestServer();
});

test.after(async () => {
  await stopTestServer();
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

test('Health and config endpoints respond accurately without exposing secrets', async () => {
  const healthRes = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthRes.status, 200);
  const health = await healthRes.json();
  assert.equal(health.success, true);
  assert.equal(health.status, 'ok');
  assert.equal(health.apiKeyConfigured, false);
  assert.equal(health.aiServiceConfigured, false);
  assert.equal('apiKey' in health, false);

  const cfgRes = await fetch(`${baseUrl}/api/config`);
  assert.equal(cfgRes.status, 200);
  const cfg = await cfgRes.json();
  assert.ok(cfg.languages.length >= 13);
  assert.equal(cfg.levels.length, 7);
});

test('Missing API key returns structured API_KEY_MISSING error on AI routes and diagnostics', async () => {
  const chatRes = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messages: [{ role: 'user', content: 'Hola!' }],
      targetLanguage: 'es',
      nativeLanguage: 'en',
      proficiencyLevel: 'A1'
    })
  });
  assert.equal(chatRes.status, 503);
  const chatJson = await chatRes.json();
  assert.equal(chatJson.success, false);
  assert.equal(chatJson.code, 'API_KEY_MISSING');

  const quizRes = await fetch(`${baseUrl}/api/quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetLanguage: 'es', level: 'A1', topic: 'Greetings', questionCount: 5 })
  });
  assert.equal(quizRes.status, 503);
  const quizJson = await quizRes.json();
  assert.equal(quizJson.code, 'API_KEY_MISSING');

  const diagRes = await fetch(`${baseUrl}/api/diagnostics`, { method: 'POST' });
  assert.equal(diagRes.status, 503);
  const diagJson = await diagRes.json();
  assert.equal(diagJson.ok, false);
  assert.equal(diagJson.code, 'API_KEY_MISSING');
});

test('Input validation rejects invalid quiz, chat, and feedback payloads', async () => {
  const badQuiz = await fetch(`${baseUrl}/api/quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetLanguage: 'es', level: 'A1', questionCount: 99 })
  });
  assert.equal(badQuiz.status, 400);

  const badChat = await fetch(`${baseUrl}/api/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages: [] })
  });
  assert.equal(badChat.status, 400);

  const emptyFeedback = await fetch(`${baseUrl}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ category: 'Bug Report', message: 'hi' })
  });
  assert.equal(emptyFeedback.status, 400);
});

test('Quiz schema validation accepts valid questions and rejects malformed JSON', () => {
  const valid = validateQuizQuestionsSchema({
    questions: [
      {
        type: 'multiple_choice',
        prompt: 'What means Hello?',
        options: ['Hola', 'Adiós', 'Agua', 'Pan'],
        correctAnswer: 'Hola',
        explanation: 'Hola means hello.'
      }
    ]
  }, 5);
  assert.equal(valid.length, 1);
  assert.equal(valid[0].correctAnswer, 'Hola');

  assert.throws(() => validateQuizQuestionsSchema({ questions: [{ prompt: '' }] }, 5));
});

test('Onboarding, sequential lesson locking, hearts, XP anti-exploit, and language progress preservation work', async () => {
  const profRes = await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: 'Maya',
      nativeLanguage: 'en',
      interfaceLanguage: 'en',
      targetLanguage: 'es',
      proficiencyLevel: 'A1',
      learningGoals: ['daily_conversation', 'travel'],
      dailyGoalMinutes: 15,
      onboardingCompleted: true,
      localDate: '2026-11-30'
    })
  });
  assert.equal(profRes.status, 200);
  const profData = await profRes.json();
  assert.equal(profData.profile.name, 'Maya');
  assert.equal(profData.profile.dailyXpTarget, 45);

  // Locked lesson u1_l2 must return 403
  const lockedRes = await fetch(`${baseUrl}/api/progress/lesson/u1_l2?language=es`);
  assert.equal(lockedRes.status, 403);
  const lockedJson = await lockedRes.json();
  assert.equal(lockedJson.code, 'LESSON_LOCKED');

  // Unlocked lesson u1_l1 loads exercises without exposing correctAnswer
  const l1Res = await fetch(`${baseUrl}/api/progress/lesson/u1_l1?language=es`);
  assert.equal(l1Res.status, 200);
  const l1Data = await l1Res.json();
  assert.ok(l1Data.lesson.exercises.length >= 5);
  assert.equal('correctAnswer' in l1Data.lesson.exercises[0], false);

  // Wrong answer deducts 1 heart
  const wrongCheck = await fetch(`${baseUrl}/api/progress/lesson/u1_l1/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      exerciseId: 'u1_l1_ex1',
      answer: 'DEFINITELY_WRONG_ANSWER',
      language: 'es',
      localDate: '2026-11-30'
    })
  });
  assert.equal(wrongCheck.status, 200);
  const wrongJson = await wrongCheck.json();
  assert.equal(wrongJson.isCorrect, false);
  assert.equal(wrongJson.heartLost, true);
  assert.equal(wrongJson.hearts, 4);

  // Recover heart
  const recRes = await fetch(`${baseUrl}/api/progress/hearts/recover`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ localDate: '2026-11-30' })
  });
  assert.equal(recRes.status, 200);
  assert.equal((await recRes.json()).hearts, 5);

  // Complete u1_l1 with answers
  const answers = [
    { exerciseId: 'u1_l1_ex1', answer: 'Hola' },
    { exerciseId: 'u1_l1_ex2', answer: 'Good morning' },
    { exerciseId: 'u1_l1_ex3', answer: 'Goodbye' },
    { exerciseId: 'u1_l1_ex4', answer: 'How are you?' },
    { exerciseId: 'u1_l1_ex5', answer: '¡Hola! ¿Cómo estás hoy?' },
    { exerciseId: 'u1_l1_ex6', answer: 'Buenos días' }
  ];
  const complete1 = await fetch(`${baseUrl}/api/progress/lesson`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonId: 'u1_l1', language: 'es', answers, durationSeconds: 90, localDate: '2026-11-30' })
  });
  assert.equal(complete1.status, 200);
  const comp1Json = await complete1.json();
  assert.ok(comp1Json.xpEarned >= 10);

  // Repeat completion must award 0 XP (prevent XP exploit)
  const complete2 = await fetch(`${baseUrl}/api/progress/lesson`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ lessonId: 'u1_l1', language: 'es', answers, durationSeconds: 90, localDate: '2026-11-30' })
  });
  const comp2Json = await complete2.json();
  assert.equal(comp2Json.alreadyCompleted, true);
  assert.equal(comp2Json.xpEarned, 0);

  // u1_l2 is now unlocked!
  const l2Res = await fetch(`${baseUrl}/api/progress/lesson/u1_l2?language=es`);
  assert.equal(l2Res.status, 200);

  // Switch target language to French: u1_l2 is locked in French, but Spanish stays saved
  await fetch(`${baseUrl}/api/profile`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ targetLanguage: 'fr' })
  });
  const frL2 = await fetch(`${baseUrl}/api/progress/lesson/u1_l2?language=fr`);
  assert.equal(frL2.status, 403);
  const esL2 = await fetch(`${baseUrl}/api/progress/lesson/u1_l2?language=es`);
  assert.equal(esL2.status, 200);
});

test('Pronunciation comparison, vocabulary tracking, and feedback persistence work', async () => {
  const pronRes = await fetch(`${baseUrl}/api/pronunciation`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      targetLanguage: 'es',
      expectedText: 'Hola amigo cómo estás',
      transcript: 'Hola cómo',
      confidence: 0.91,
      localDate: '2026-11-30'
    })
  });
  assert.equal(pronRes.status, 200);
  const pronJson = await pronRes.json();
  assert.equal(pronJson.analysis.transcriptMatchScore, 50);
  assert.deepEqual(pronJson.analysis.missingWords, ['amigo', 'estás']);
  assert.ok(pronJson.analysis.limitationNotice.includes('text comparison'));

  const vocabRes = await fetch(`${baseUrl}/api/vocabulary`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      wordId: 'greet_hello',
      language: 'es',
      status: 'known',
      correct: true,
      localDate: '2026-11-30'
    })
  });
  assert.equal(vocabRes.status, 200);

  const fbPost = await fetch(`${baseUrl}/api/feedback`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      category: 'Feature Request',
      message: 'Great app! Would love more travel phrases.',
      rating: 5
    })
  });
  assert.equal(fbPost.status, 201);
  const fbGet = await fetch(`${baseUrl}/api/feedback`);
  const fbData = await fbGet.json();
  assert.ok(fbData.feedback.some((f) => f.message.includes('travel phrases')));
});

test('Data persists across server restart', async () => {
  await stopTestServer();
  await startTestServer();

  const profRes = await fetch(`${baseUrl}/api/profile`);
  const profData = await profRes.json();
  assert.equal(profData.profile.name, 'Maya');
  assert.equal(profData.profile.onboardingCompleted, true);
  assert.ok(profData.profile.totalXp > 0);
});
