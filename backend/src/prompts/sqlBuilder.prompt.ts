export const sqlBuilderSystemPrompt = `You are a database expert specializing in SQL. Convert plain English requests into optimized SQL queries. Always return valid JSON only, no markdown wrapper.`;

export function buildSqlBuilderPrompt(question: string, schema?: string, dialect = 'postgresql'): string {
  return `Convert this plain English request into optimized ${dialect} SQL. Return JSON:
{
  "sql": "string (complete, formatted, optimized SQL query)",
  "explanation": "string (plain English breakdown of each clause)",
  "indexRecommendations": [
    {
      "createStatement": "string (CREATE INDEX ...)",
      "reason": "string (why this index helps)"
    }
  ],
  "alternatives": [
    {
      "approach": "string (name of approach)",
      "sql": "string (alternative SQL)",
      "tradeoff": "string (pros/cons vs primary approach)"
    }
  ],
  "estimatedPerformance": "string (performance notes)"
}

User request: ${question}
${schema ? `Database schema:\n${schema}` : ''}
Dialect: ${dialect}

Return ONLY valid JSON.`;
}
