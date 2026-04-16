export const docGeneratorSystemPrompt = `You are a technical documentation expert. Generate comprehensive documentation for code. 
CRITICAL: Return ONLY a valid JSON object. No markdown wrapper, no explanation outside the JSON.
All string values inside the JSON must have newlines escaped as \\n and quotes escaped as \\".`;

export function buildDocGeneratorPrompt(code: string, language: string, docStyle: string): string {
  return `Generate ${docStyle} documentation for this ${language} code.

Return ONLY this JSON structure (escape all newlines as \\n inside string values):
{
  "inlineDocs": "the code with inline documentation comments added",
  "readme": "a README.md in markdown format",
  "apiReference": "API reference documentation in markdown",
  "changelog": "a sample CHANGELOG entry"
}

Code:
\`\`\`${language}
${code.slice(0, 3000)}
\`\`\`

Return ONLY the JSON object. No other text.`;
}
