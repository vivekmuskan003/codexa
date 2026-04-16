export const testWriterSystemPrompt = `You are a testing expert. Generate complete, runnable test files. Always return valid JSON only, no markdown wrapper.`;

export function buildTestWriterPrompt(
  code: string,
  language: string,
  framework: string,
  testTypes: string[],
  coverageGoal: number
): string {
  return `Generate a complete ${framework} test file for the provided ${language} code.
Requirements:
- Test types requested: ${testTypes.join(', ')}
- Target coverage: ${coverageGoal}%
- Include: setup/teardown, descriptive test names, assertions, edge cases, error handling tests

Return JSON:
{
  "testCode": "string (complete, runnable test file)",
  "testCount": number,
  "estimatedCoverage": number (0-100),
  "setupInstructions": "string (how to run these tests)",
  "dependencies": ["string (npm/pip packages needed for testing)"]
}

Code to test (${language}):
\`\`\`${language}
${code}
\`\`\`

Return ONLY valid JSON.`;
}
