require('dotenv').config();

const { createApp } = require('./server/app');
const { getAiConfigStatus } = require('./server/services/openai');

const PORT = Number(process.env.PORT) || 3000;

function logStartupStatus() {
  const ai = getAiConfigStatus();
  console.log('==============================================');
  console.log('  LingoAI Server Starting');
  console.log(`  URL: http://localhost:${PORT}`);
  console.log(`  OPENAI_API_KEY configured: ${ai.apiKeyConfigured ? 'YES' : 'NO'}`);
  console.log(`  OPENAI_MODEL configured:   ${ai.modelConfigured ? ai.configuredModel : 'NO'}`);
  if (!ai.apiKeyConfigured) {
    console.warn('  [Warning] OPENAI_API_KEY is missing in .env.');
    console.warn('            Non-AI features (lessons, vocabulary, progress, feedback) will work.');
    console.warn('            Add OPENAI_API_KEY=<your-key> to .env and restart to enable AI Tutor & AI Quizzes.');
  } else if (!ai.modelConfigured) {
    console.warn('  [Warning] OPENAI_MODEL is missing in .env.');
    console.warn('            Add OPENAI_MODEL=<supported-model> (e.g. gpt-4o-mini) to .env and restart.');
  }
  console.log('==============================================');
}

const app = createApp();
const server = app.listen(PORT, () => {
  logStartupStatus();
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`[LingoAI] Port ${PORT} is already in use. Change PORT in .env or close the other process.`);
  } else {
    console.error(`[LingoAI] Server failed to start: ${err.message}`);
  }
  process.exit(1);
});
