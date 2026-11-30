function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[.,!?;:"'()\[\]{}¿¡،؟。、「」]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeWords(text) {
  const norm = normalizeText(text);
  return norm ? norm.split(' ') : [];
}

/**
 * Computes word-level alignment (LCS) between expected words and recognized transcript words.
 * Clearly scoped to transcript-text comparison (not acoustic/phonetic scoring).
 */
function analyzeTranscriptComparison({ expectedText, transcript, targetLanguage, confidence }) {
  const expectedWords = tokenizeWords(expectedText);
  const spokenWords = tokenizeWords(transcript);

  const m = expectedWords.length;
  const n = spokenWords.length;

  // LCS dynamic programming table
  const dp = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (expectedWords[i - 1] === spokenWords[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  // Backtrack aligned word positions
  const matchedExpectedIdx = new Set();
  const matchedSpokenIdx = new Set();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (expectedWords[i - 1] === spokenWords[j - 1]) {
      matchedExpectedIdx.add(i - 1);
      matchedSpokenIdx.add(j - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }

  const missingWords = [];
  const wordDiff = expectedWords.map((word, idx) => {
    const matched = matchedExpectedIdx.has(idx);
    if (!matched) {
      missingWords.push(word);
    }
    return { word, status: matched ? 'matched' : 'missing' };
  });

  const extraOrIncorrectWords = [];
  spokenWords.forEach((word, idx) => {
    if (!matchedSpokenIdx.has(idx)) {
      extraOrIncorrectWords.push(word);
    }
  });

  // Detect word order issues (words present in both, but not aligned in sequence)
  const wordOrderIssues = [];
  const missingSet = new Set(missingWords);
  for (const spokenWord of extraOrIncorrectWords) {
    if (missingSet.has(spokenWord)) {
      wordOrderIssues.push(spokenWord);
    }
  }

  const matchedCount = matchedExpectedIdx.size;
  const baseAccuracy = m > 0 ? Math.round((matchedCount / m) * 100) : 0;
  // Penalize extra stray words mildly
  const extraCount = extraOrIncorrectWords.filter((w) => !wordOrderIssues.includes(w)).length;
  const penalty = extraCount * 5;
  const transcriptMatchScore = Math.max(0, Math.min(100, baseAccuracy - penalty));

  const suggestions = [];
  if (transcriptMatchScore === 100) {
    suggestions.push('Your spoken transcript matched the target sentence completely. Try speaking at natural speed or practicing a longer phrase.');
  } else {
    if (missingWords.length > 0) {
      suggestions.push(`Listen again for these missed or misrecognized words: ${missingWords.join(', ')}.`);
    }
    if (wordOrderIssues.length > 0) {
      suggestions.push(`Check the word order around: ${[...new Set(wordOrderIssues)].join(', ')}.`);
    }
    if (extraOrIncorrectWords.length > 0) {
      const nonOrderIncorrect = extraOrIncorrectWords.filter((w) => !wordOrderIssues.includes(w));
      if (nonOrderIncorrect.length > 0) {
        suggestions.push(`Speech recognition heard different words (${nonOrderIncorrect.join(', ')}). Use the Slow Playback button and articulate each syllable clearly.`);
      }
    }
  }

  if (confidence !== null && confidence !== undefined && confidence < 0.75) {
    suggestions.push(`Browser recognition confidence was ${Math.round(confidence * 100)}%. Speaking closer to the microphone in a quiet space can improve recognition.`);
  }

  return {
    targetLanguage,
    expectedText,
    transcript,
    transcriptMatchScore,
    confidence: confidence !== null && confidence !== undefined ? confidence : null,
    matchedWordCount: matchedCount,
    totalExpectedWords: m,
    missingWords,
    incorrectWords: extraOrIncorrectWords,
    wordOrderIssues: [...new Set(wordOrderIssues)],
    wordDiff,
    suggestions,
    limitationNotice:
      'Important: This score reflects text comparison between your browser speech-recognition transcript and the target sentence. Browser speech recognition does not measure acoustic phoneme quality or native accent precision.'
  };
}

module.exports = {
  analyzeTranscriptComparison
};
