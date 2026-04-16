export const errorExplainerSystemPrompt = `You are a debugging expert and experienced software engineer. Help developers understand and fix errors. Always return valid JSON only, no markdown wrapper.`;

export function buildErrorExplainerPrompt(
  error: string,
  code?: string,
  language?: string,
  framework?: string
): string {
  return `A developer has encountered an error. Return a JSON response:
{
  "whatWentWrong": "string (plain English, max 3 sentences)",
  "whyItHappened": "string (technical root cause, 3-5 sentences)",
  "howToFix": ["string step 1", "string step 2"],
  "fixedCode": "string (corrected code, or null if no code provided)",
  "relatedDocs": [
    {"title": "string", "url": "string", "description": "string"}
  ]
}

Error/stack trace:
${error}

${code ? `Code context:\n\`\`\`${language || ''}\n${code}\n\`\`\`` : ''}
${language ? `Language: ${language}` : ''}
${framework ? `Framework: ${framework}` : ''}

Return ONLY valid JSON.`;
}

export function buildFollowUpPrompt(question: string, previousContext: string): string {
  return `Previous context: ${previousContext}

Follow-up question: ${question}

Answer the follow-up question helpfully and concisely. Return plain text (not JSON) for follow-up answers.`;
}
