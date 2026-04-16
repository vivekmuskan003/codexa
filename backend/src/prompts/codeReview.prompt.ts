export const codeReviewSystemPrompt = `You are a senior software engineer with 15+ years of experience conducting thorough code reviews. You are precise, constructive, and educational. Always return valid JSON only, no markdown, no explanation outside the JSON.`;

export function buildCodeReviewPrompt(code: string, language: string, context?: string): string {
  return `Review the following ${language} code and return a JSON response with this exact structure:
{
  "score": number (0-100, overall code quality),
  "summary": "string (2-3 sentence overall assessment)",
  "positives": ["string", "string", "string"],
  "findings": [
    {
      "id": "string (unique)",
      "severity": "CRITICAL|WARNING|INFO|SUGGESTION",
      "category": "BUG|SECURITY|PERFORMANCE|STYLE|BEST_PRACTICE",
      "title": "string (max 10 words)",
      "description": "string (detailed explanation, 2-4 sentences)",
      "lineRef": "string (e.g. Line 42, Lines 15-23, or null)",
      "fix": "string (corrected code snippet, or null if no code fix)"
    }
  ]
}

Code to review (${language}):
\`\`\`${language}
${code}
\`\`\`

${context ? `Context: ${context}` : ''}

Return ONLY valid JSON. No markdown, no explanation.`;
}
