
const { AppError } = require('../middleware/errorHandler');
const { LANGUAGE_MAP } = require('../config/constants');

const AI_TIMEOUT_MS = 120000;

function getOllamaConfig() {
  const baseUrl = (process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434')
    .trim()
    .replace(/\/+$/, '');

  const model = (process.env.OLLAMA_MODEL || 'llama3.2:1b').trim();

  return { baseUrl, model };
}

function getAiConfigStatus() {
  const { baseUrl, model } = getOllamaConfig();

  return {
    provider: 'ollama',
    ollamaConfigured: Boolean(baseUrl),
    modelConfigured: Boolean(model),
    configuredModel: model || null,
    baseUrl,
    readyForRequests: Boolean(baseUrl && model)
  };
}

function mapOllamaError(err) {
  if (err instanceof AppError) return err;

  const message = String(err?.message || '').toLowerCase();

  if (err?.name === 'TimeoutError' || err?.name === 'AbortError' ||
      message.includes('timeout') || message.includes('timed out')) {
    return new AppError(
      504,
      'AI_TIMEOUT',
      'Ollama took too long to respond. Please try again.'
    );
  }

  if (message.includes('fetch failed') || message.includes('econnrefused') ||
      message.includes('connect')) {
    return new AppError(
      503,
      'OLLAMA_UNREACHABLE',
      'Cannot connect to Ollama. Make sure Ollama is running on your computer.'
    );
  }

  if (message.includes('not found') || message.includes('pull model')) {
    return new AppError(
      400,
      'MODEL_NOT_FOUND',
      'The selected Ollama model was not found. Download it with ollama pull.'
    );
  }

  return new AppError(
    502,
    'OLLAMA_ERROR',
    'Ollama returned an unexpected error. Check that the model is running and try again.'
  );
}

async function ollamaRequest(endpoint, body = null) {
  const { baseUrl } = getOllamaConfig();

  let response;

  try {
    response = await fetch(`${baseUrl}${endpoint}`, {
      method: body ? 'POST' : 'GET',
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
      signal: AbortSignal.timeout(AI_TIMEOUT_MS)
    });
  } catch (err) {
    throw mapOllamaError(err);
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(data.error || `Ollama HTTP ${response.status}`);
    throw mapOllamaError(error);
  }

  return data;
}

async function callOllama(messages, options = {}) {
  const { model } = getOllamaConfig();

  if (!model) {
    throw new AppError(503, 'MODEL_NOT_CONFIGURED', 'OLLAMA_MODEL is missing.');
  }

  const result = await ollamaRequest('/api/chat', {
    model,
    messages,
    stream: false,
    format: 'json',
    options: {
      temperature: options.temperature ?? 0.5,
      num_predict: options.maxTokens ?? 700
    }
  });

  const content = result?.message?.content;

  if (typeof content !== 'string' || !content.trim()) {
    throw new AppError(
      502,
      'INVALID_AI_RESPONSE',
      'Ollama returned an empty response.'
    );
  }

  return { content, model };
}

function parseJsonResponse(raw, label) {
  try {
    return JSON.parse(raw);
  } catch {
    const match = raw.match(/\{[\s\S]*\}/);

    if (match) {
      try {
        return JSON.parse(match[0]);
      } catch {
        // Continue to the error below.
      }
    }

    throw new AppError(
      502,
      'INVALID_AI_RESPONSE',
      `The AI ${label} response could not be parsed as JSON.`
    );
  }
}

async function runAiDiagnostic() {
  const status = getAiConfigStatus();

  const checks = {
    backendRunning: true,
    provider: 'ollama',
    ollamaConfigured: status.ollamaConfigured,
    modelConfigured: status.modelConfigured,
    configuredModel: status.configuredModel,
    ollamaReachable: false,
    modelVerified: false
  };

  try {
    const tags = await ollamaRequest('/api/tags');
    checks.ollamaReachable = true;

    const models = Array.isArray(tags.models) ? tags.models : [];
    const modelExists = models.some(
      (item) => item.name === status.configuredModel ||
        item.name?.startsWith(`${status.configuredModel}:`)
    );

    if (!modelExists) {
      return {
        ok: false,
        code: 'MODEL_NOT_FOUND',
        message: `Model "${status.configuredModel}" is not installed in Ollama. Run: ollama pull ${status.configuredModel}`,
        checks
      };
    }

    const result = await callOllama(
      [{ role: 'user', content: 'Reply with a JSON object containing {"answer":"OK"}' }],
      { temperature: 0, maxTokens: 30 }
    );

    const parsed = parseJsonResponse(result.content, 'diagnostic');

    if (parsed.answer !== 'OK') {
      return {
        ok: false,
        code: 'INVALID_AI_RESPONSE',
        message: 'Ollama responded, but the diagnostic response was unexpected.',
        checks
      };
    }

    checks.modelVerified = true;

    return {
      ok: true,
      code: 'AI_READY',
      message: `Ollama is connected and model "${status.configuredModel}" is working.`,
      checks
    };
  } catch (err) {
    const mapped = mapOllamaError(err);

    return {
      ok: false,
      code: mapped.code,
      message: mapped.message,
      checks
    };
  }
}



async function generateTutorReply(params) {
  console.log("🔥 GENERATE TUTOR REPLY STARTED");
  const targetLangName =
    LANGUAGE_MAP[params.targetLanguage]?.name || params.targetLanguage;
  const nativeLangName =
    LANGUAGE_MAP[params.nativeLanguage]?.name || params.nativeLanguage;

  const messages = Array.isArray(params.messages) ? params.messages : [];

  const latestUserMessage = [...messages]
    .reverse()
    .find(message =>
      message.role === 'user' &&
      typeof message.content === 'string' &&
      message.content.trim()
    );

  if (!latestUserMessage) {
    throw new AppError(
      400,
      'INVALID_CHAT',
      'No user message was provided.'
    );
  }

  const latestText = latestUserMessage.content.trim();

  const recentMessages = messages
    .slice(-14)
    .filter(message => message !== latestUserMessage);

 
const systemPrompt = `You are an expert English grammar correction tutor.

Target language: ${targetLangName}.
Learner's native language: ${nativeLangName}.
CEFR level: ${params.proficiencyLevel}.

YOUR MAIN TASK:
Carefully check the learner's latest message for grammar, spelling, and vocabulary mistakes.

IMPORTANT GRAMMAR RULES:
- With he, she, and it in the present simple, regular verbs normally end in s or es.
- Examples:
  "He go" is incorrect. Correct: "He goes".
  "She play" is incorrect. Correct: "She plays".
  "He watch" is incorrect. Correct: "He watches".
  "They goes" is incorrect. Correct: "They go".
  "She don't" is incorrect. Correct: "She doesn't".

CORRECTION RULES:
- Evaluate ONLY the exact latest user message.
- Ignore previous messages when checking grammar.
- Never repeat an incorrect sentence as its own correction.
- If a genuine mistake exists, correction MUST be an object, NOT null.
- If the sentence is correct, correction MUST be null.
- Do not invent mistakes in correct sentences.
- Preserve the learner's original meaning.
- The correction.original must match the exact original message.
- Do not replace a correction with a natural alternative.


REPLY RULES:
- Answer the learner naturally and helpfully.
- If the learner's sentence is grammatically correct, ALWAYS start your reply with "Correct!" or "Exactly right!".
- Clearly tell the learner that their sentence is correct.
- Give a short positive explanation when appropriate.
- If the learner's sentence contains mistakes, ALWAYS start your reply with "Not quite!" or "There is a small mistake.".
- Show the corrected sentence clearly.
- If the learner asks whether a sentence is correct, answer that question directly.
- Explain mistakes briefly in ${nativeLangName}.
- Use language suitable for CEFR level ${params.proficiencyLevel}.
- Never say a sentence is correct if it contains a genuine grammar mistake.

Return ONLY valid JSON:
{
  "reply": "Natural tutor response",
  "correction": null OR {
    "hasMistakes": true,
    "original": "Exact original sentence",
    "corrected": "Correct sentence",
    "explanation": "Brief grammar explanation in ${nativeLangName}",
    "naturalAlternative": "",
    "practiceExample": "One example in ${targetLangName} with translation"
  }
}`;

  try {
    const result = await callOllama(
      [
        { role: 'system', content: systemPrompt },
        ...recentMessages,
        {
          role: 'user',
          content: `Evaluate ONLY this latest sentence/message. Do not evaluate previous messages.

Exact latest message:
${latestText}`
        }
      ],
      { temperature: 0.2, maxTokens: 700 }
    );

    const parsed = parseJsonResponse(result.content, 'tutor');
    console.log('[LingoAI Tutor] Latest message:', latestText);
console.log('[LingoAI Tutor] Raw AI response:', result.content);
console.log('[LingoAI Tutor] Parsed correction:', parsed.correction);
    if (!parsed || typeof parsed.reply !== 'string' || !parsed.reply.trim()) {
      throw new AppError(
        502,
        'INVALID_AI_RESPONSE',
        'The AI tutor response did not contain a reply.'
      );
    }

    let correction = null;

    if (
      parsed.correction &&
      typeof parsed.correction === 'object' &&
      parsed.correction.corrected &&
      parsed.correction.hasMistakes !== false
    ) {
      correction = {
        hasMistakes: true,
        original: latestText,
        corrected: String(parsed.correction.corrected),
        explanation: String(parsed.correction.explanation || ''),
        naturalAlternative: String(
          parsed.correction.naturalAlternative || ''
        ),
        practiceExample: String(
          parsed.correction.practiceExample || ''
        )
      };
    }

        // Fallback correction for common present-simple mistakes
    if (!correction) {
      const match = latestText.match(
        /^(\s*)(he|she|it)(\s+)go(\s+.*[.!?]?)$/i
      );
      console.log('[DEBUG] Fallback entered. Latest:', latestText);

      if (match) {
        const corrected =
          `${match[1]}${match[2]}${match[3]}goes${match[4]}`;

console.log('[DEBUG] Fallback matched:', corrected);
        correction = {
          hasMistakes: true,
          original: latestText,
          corrected,
          explanation:
            'مع He أو She أو It نستخدم goes بدل go في المضارع البسيط.',
          naturalAlternative: '',
          practiceExample: 'He goes to school every day.'
        };
      }
    }



let reply = parsed.reply.trim();

if (correction) {
  reply = reply.replace(
    /^(?:(?:Correct|Exactly right|That's right|Excellent|You're right)[!.]?\s*)+/i,
    ''
  );

  reply = `Not quite! ${reply}`;
} else if (
  !latestText.includes('?') &&
  latestText.trim().split(/\s+/).length >= 3 &&
  !/^(Correct!|That's right!|Exactly!|Excellent!)/i.test(reply)
) {
  reply = `Correct! ${reply}`;
}


console.log('[LingoAI Tutor] Final correction:', correction);
console.log('[LingoAI Tutor] Final reply:', reply);

return {
  reply,
  correction,
  model: result.model
};
  } catch (err) {
    throw mapOllamaError(err);
  }
}



async function generateQuizQuestions(params) {
  const targetLangName =
    LANGUAGE_MAP[params.targetLanguage]?.name || params.targetLanguage;
  const nativeLangName =
    LANGUAGE_MAP[params.nativeLanguage]?.name || params.nativeLanguage;

  const allowedTypes = params.exerciseType === 'mixed'
    ? 'multiple_choice, translation, fill_blank, vocabulary, grammar, sentence_ordering'
    : params.exerciseType;

  const systemPrompt = `You are a language curriculum designer for LingoAI.
Target language: ${targetLangName}.
Instruction language: ${nativeLangName}.
CEFR level: ${params.level}.
Topic: ${params.topic}.
Number of questions: ${params.questionCount}.
Allowed types: ${allowedTypes}.

Return ONLY a valid JSON object:
{
  "questions": [
    {
      "id": "q1",
      "type": "multiple_choice",
      "prompt": "Question in ${nativeLangName}",
      "targetText": "Optional target-language phrase",
      "options": ["option 1", "option 2", "option 3", "option 4"],
      "tokens": [],
      "correctAnswer": "Exact correct answer",
      "explanation": "Short explanation in ${nativeLangName}"
    }
  ]
}

Rules:
- Generate exactly ${params.questionCount} questions.
- Use only these types: ${allowedTypes}.
- Multiple choice questions must have 4 distinct options.
- correctAnswer must match the correct option exactly.
- For sentence ordering, provide shuffled tokens.
- For translation, provide targetText and the expected translation.
- Keep questions suitable for the requested CEFR level.`;

  try {
    const result = await callOllama(
      [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: `Generate ${params.questionCount} ${params.level} questions about ${params.topic}.`
        }
      ],
      { temperature: 0.3, maxTokens: 1800 }
    );

    const parsed = parseJsonResponse(result.content, 'quiz');

    if (!parsed || !Array.isArray(parsed.questions)) {
      throw new AppError(
        502,
        'INVALID_AI_RESPONSE',
        'The AI quiz generator returned an invalid questions list.'
      );
    }

    return { parsed, model: result.model };
  } catch (err) {
    throw mapOllamaError(err);
  }
}

async function generateGrammarExamples({
  targetLanguage,
  nativeLanguage,
  level,
  topic
}) {
  const targetLangName =
    LANGUAGE_MAP[targetLanguage]?.name || targetLanguage;
  const nativeLangName =
    LANGUAGE_MAP[nativeLanguage]?.name || nativeLanguage;

  try {
    const result = await callOllama(
      [
        {
          role: 'system',
          content: `Return ONLY valid JSON:
{"tip":"short beginner-friendly grammar tip in ${nativeLangName}","examples":[{"target":"sentence in ${targetLangName}","translation":"translation in ${nativeLangName}","note":"brief note"}]}`
        },
        {
          role: 'user',
          content: `Provide 3 clear ${level} ${targetLangName} examples and 1 helpful tip about: "${topic}".`
        }
      ],
      { temperature: 0.3, maxTokens: 600 }
    );

    const parsed = parseJsonResponse(result.content, 'grammar');

    if (!Array.isArray(parsed.examples)) {
      throw new AppError(
        502,
        'INVALID_AI_RESPONSE',
        'Invalid grammar examples payload from AI.'
      );
    }

    return {
      tip: String(parsed.tip || ''),
      examples: parsed.examples.slice(0, 5).map((ex) => ({
        target: String(ex.target || ''),
        translation: String(ex.translation || ''),
        note: String(ex.note || '')
      }))
    };
  } catch (err) {
    throw mapOllamaError(err);
  }
}

module.exports = {
  getAiConfigStatus,
  runAiDiagnostic,
  generateTutorReply,
  generateQuizQuestions,
  generateGrammarExamples
};
