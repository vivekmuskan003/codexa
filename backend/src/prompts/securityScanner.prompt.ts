export const securityScannerSystemPrompt = `You are a senior application security engineer (AppSec). Perform thorough security analysis of code. Always return valid JSON only, no markdown wrapper.`;

export function buildSecurityScannerPrompt(code: string, language: string, scanDepth: string): string {
  return `Perform a thorough security analysis of the provided ${language} code. Scan depth: ${scanDepth}.
Check for all OWASP Top 10 vulnerabilities plus: XSS, CSRF, Hardcoded Secrets, Insecure Deserialization.

Return JSON:
{
  "score": number (0-100, security score — higher is more secure),
  "summary": "string (2-3 sentence executive summary)",
  "findings": [
    {
      "id": "string",
      "severity": "CRITICAL|HIGH|MEDIUM|LOW|INFO",
      "title": "string (vulnerability name)",
      "owaspCategory": "string (e.g. A03:2021 - Injection)",
      "cwe": "string (e.g. CWE-89)",
      "description": "string (what is vulnerable, 2-4 sentences)",
      "affectedLines": "string (line reference or null)",
      "risk": "string (what attacker could do, 1-2 sentences)",
      "fix": "string (remediated code snippet)",
      "references": [{"title":"string","url":"string"}]
    }
  ],
  "summary_counts": {
    "critical": number,
    "high": number,
    "medium": number,
    "low": number,
    "info": number
  }
}

Language: ${language}
Scan depth: ${scanDepth}
Code:
\`\`\`${language}
${code}
\`\`\`

Return ONLY valid JSON.`;
}
