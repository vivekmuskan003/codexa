export const stackMigratorSystemPrompt = `You are an expert polyglot programmer specializing in code migration. 
CRITICAL: Return ONLY a valid JSON object. All string values must have newlines escaped as \\n, tabs as \\t, and quotes as \\".
Never include literal newlines inside JSON string values.`;

export function buildStackMigratorPrompt(code: string, fromLang: string, toLang: string): string {
  return `Migrate the following code from ${fromLang} to ${toLang}.

Return ONLY this JSON (escape ALL newlines as \\n inside string values, never use literal newlines in strings):
{"migratedCode":"string with \\n for newlines","notes":[{"changeNumber":1,"what":"string","why":"string","severity":"REQUIRED|RECOMMENDED|OPTIONAL"}],"warnings":["string"],"completeness":"COMPLETE|PARTIAL|MANUAL_REQUIRED","completenessNote":"string"}

Original ${fromLang} code:
\`\`\`${fromLang}
${code.slice(0, 3000)}
\`\`\`

Return ONLY the JSON object. Use \\n for newlines in code strings.`;
}
