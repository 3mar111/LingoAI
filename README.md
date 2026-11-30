# LingoAI — AI-Powered Language Learning Platform

LingoAI is a full-stack language-learning web application combining structured, Duolingo-inspired sequential lessons, XP, streaks, hearts, and achievements with an OpenAI-powered conversational language tutor, AI-generated quizzes, a pronunciation practice lab, vocabulary flashcards, grammar lessons, listening comprehension, and real SQLite persistence.

---

## Features

- **9-Step Onboarding Wizard**: Name, searchable native language selector (13+ languages), live interface localization (including Right-to-Left layout for Arabic), target language selection with native-language safeguard, CEFR proficiency levels (A0–C2), learning goals, daily study target, and personalized learning path generation.
- **Personalized Dashboard**: Live stats (Level, Total XP, Current Streak, Completed Lessons, Learning Accuracy, Study Time), daily XP goal progress bar, Continue Learning card, Daily Challenge, and Recent Activity feed.
- **Sequential Learning Path**: 4 structured units × 6 lessons (including Unit Review Quizzes) across 13 languages, enforcing backend sequential unlocking and featuring 9 interactive exercise types (Vocabulary, Grammar, Translation, Listening, Sentence Construction tiles, Multiple Choice, Fill in the Blanks, Speaking with text fallback, and Reading Comprehension).
- **Gamification**: Hearts system (5 hearts, automatic time-based recovery + quick practice recovery), XP rewards with duplicate-submission protection, XP levels, timezone-safe local-date streaks, and persistent achievements.
- **AI Language Tutor**: OpenAI-powered conversational tutor with setup controls (language, CEFR level, 11 topics, 6 tutor modes, difficulty, correction preference), persistent SQLite chat history, structured mistake corrections, Enter/Shift+Enter support, and clear error diagnostics.
- **AI-Generated Quizzes**: Backend-validated 5-question quizzes generated via OpenAI with strict JSON schema verification and server-side grading.
- **Smart Pronunciation Lab**: Speech synthesis playback (normal and slow), browser Web Speech Recognition with text-input fallback, word-by-word diffing (missing, unmatched, and reordered words), recognition confidence display, and an explicit note distinguishing transcript comparison from acoustic phonetic scoring.
- **Vocabulary, Grammar & Listening Modules**: Interactive flashcards with spaced-repetition tracking (`new`, `practicing`, `known`, `mastered`), level-adapted grammar lessons with optional AI extra examples, and browser speech-synthesis listening comprehension clips.
- **Progress Analytics, Profile, Settings & Working Feedback**: Real database-driven charts, weekly summary, multi-language course progress preservation, theme switching (Light/Dark), live AI diagnostics, progress reset confirmation, and persistent feedback submissions (`POST /api/feedback`).

---

## Technology Stack

- **Frontend**: HTML5, CSS3 (modular CSS variables, responsive layout, RTL support), Vanilla JavaScript (ES6+), Fetch API, Web Speech API (`SpeechSynthesis` & `SpeechRecognition`).
- **Backend**: Node.js (`>=22.13.0`), Express.js, Official OpenAI Node SDK (`openai`), `dotenv`, `helmet`, `express-rate-limit`.
- **Database**: Built-in SQLite (`node:sqlite` `DatabaseSync`) stored persistently at `data/lingoai.db`.

---

## Folder Structure

```text
LingoAI/
├── public/
│   ├── index.html
│   ├── css/
│   │   ├── style.css
│   │   ├── dashboard.css
│   │   ├── lessons.css
│   │   └── responsive.css
│   ├── js/
│   │   ├── api.js
│   │   ├── app.js
│   │   ├── dashboard.js
│   │   ├── grammar.js
│   │   ├── i18n.js
│   │   ├── lessons.js
│   │   ├── listening.js
│   │   ├── onboarding.js
│   │   ├── profile.js
│   │   ├── progress.js
│   │   ├── pronunciation.js
│   │   ├── quiz.js
│   │   ├── settings.js
│   │   ├── speech.js
│   │   ├── tutor.js
│   │   └── vocabulary.js
│   └── assets/icons/logo.svg
├── server/
│   ├── config/constants.js
│   ├── data/
│   │   ├── curriculum.js
│   │   └── phrasebook.js
│   ├── database/
│   │   ├── db.js
│   │   └── schema.sql
│   ├── middleware/
│   │   ├── errorHandler.js
│   │   └── validation.js
│   ├── routes/
│   │   ├── chat.js
│   │   ├── feedback.js
│   │   ├── learning.js
│   │   ├── profile.js
│   │   ├── progress.js
│   │   ├── pronunciation.js
│   │   └── quiz.js
│   ├── services/
│   │   ├── openai.js
│   │   ├── progressService.js
│   │   └── quizService.js
│   └── app.js
├── tests/api.test.js
├── data/
├── .env.example
├── .gitignore
├── install.bat
├── run.bat
├── package.json
├── server.js
└── README.md
```

---

## Requirements

- **Node.js 22.13.0 or newer** (tested on Node.js 26.x with built-in `node:sqlite`).
- **Google Chrome or Microsoft Edge** (recommended for Web Speech API support in the Pronunciation Lab).
- An **OpenAI API key** (required only for AI Tutor, AI Quizzes, and AI Grammar Extra Examples; all core lessons, vocabulary, grammar, listening, progress, and feedback features work even before adding a key).

---

## Installation & Setup (Windows)

### Option A: Using the Windows Batch Scripts (Easiest)

1. Double-click **`install.bat`** (or run `install.bat` in Command Prompt).
   - It checks Node.js, runs `npm.cmd install`, and creates `.env` from `.env.example` if needed.
2. Open `.env` in Notepad or your code editor and configure your OpenAI credentials (see next section).
3. Double-click **`run.bat`** to start the Express server.
4. Keep the terminal window open, open **Chrome** or **Microsoft Edge** separately, and enter **`http://localhost:3000`** in the browser address bar.

### Option B: Manual Terminal Commands

In **Command Prompt (CMD)**:
```cmd
npm install
copy .env.example .env
npm start
```

In **PowerShell** (note the `.cmd` suffix — see Windows troubleshooting below):
```powershell
npm.cmd install
Copy-Item .env.example .env
npm.cmd start
```

---

## Configuring Your OpenAI API Key

1. Sign in to the OpenAI Platform at https://platform.openai.com/ and create an API key under **API Keys**.
2. Open the `.env` file in the project root (never commit `.env` to Git):
   ```env
   OPENAI_API_KEY=sk-your-actual-key-here
   OPENAI_MODEL=gpt-4o-mini
   PORT=3000
   ```
   > **Important:** Set `OPENAI_MODEL` to a model supported by your OpenAI account (such as `gpt-4o-mini` or `gpt-4o`). LingoAI does not hardcode or assume a model without your configuration.
3. Restart the server (`run.bat` or `Ctrl+C` then `npm.cmd start`) whenever you edit `.env`.

---

## Diagnosing Errors & Troubleshooting

### Built-in Diagnostics
- Click the **AI Status Pill** in the top-right bar (or go to **Settings → AI & Backend Diagnostics → Run Live Diagnostics**) and click **Verify OpenAI API Live**.
- Or visit `http://localhost:3000/api/health` in your browser to inspect:
  - `apiKeyConfigured` (`true` / `false`)
  - `modelConfigured` (`true` / `false`)
  - `configuredModel`
  - `aiServiceConfigured`

### Common Error Codes
- `BACKEND_UNAVAILABLE`: The browser cannot reach the Express server. Ensure `run.bat` or `npm.cmd start` is running and keep the terminal window open.
- `API_KEY_MISSING`: `OPENAI_API_KEY` is empty in `.env`. Add your key and restart the server.
- `MODEL_NOT_CONFIGURED`: `OPENAI_MODEL` is empty in `.env`. Add a supported model name and restart.
- `INVALID_API_KEY`: OpenAI rejected your key (`401`). Verify the key in `.env` has no extra quotes/spaces and is active.
- `INVALID_MODEL`: Your OpenAI account does not have access to the configured `OPENAI_MODEL`.
- `RATE_LIMIT_EXCEEDED`: OpenAI returned `429` (rate limit or insufficient quota/billing).

### Windows-Specific Troubleshooting
1. **PowerShell blocks `npm` (`running scripts is disabled on this system` / `npm.ps1`)**:
   Use `npm.cmd` instead of `npm`:
   ```powershell
   npm.cmd install
   npm.cmd start
   ```
   Or use **Command Prompt (`cmd.exe`)** where `npm` invokes `npm.cmd` directly.
2. **Do not type `http://localhost:3000` into PowerShell or CMD**:
   Start the server in your terminal, leave that terminal open, and open **Chrome** or **Microsoft Edge** separately to type `http://localhost:3000` in the browser address bar.
3. **Port 3000 already in use (`EADDRINUSE`)**:
   Change `PORT=3001` in `.env`, restart the server, and open `http://localhost:3001`.

---

## Running Automated Tests

```powershell
npm.cmd test
```

---

## Safe Deployment Notes

- Never expose `.env` or commit it to source control (it is listed in `.gitignore`).
- Always run LingoAI behind HTTPS with a reverse proxy (e.g., Nginx, Caddy, or a managed Node host) in production, and configure `OPENAI_API_KEY` and `OPENAI_MODEL` via your host's secure environment variable manager.
- Back up `data/lingoai.db` regularly if deploying persistently.
