'use client';

const LANGUAGES = [
  'javascript', 'typescript', 'python', 'java', 'go', 'rust',
  'php', 'ruby', 'csharp', 'cpp', 'kotlin', 'swift', 'sql',
  'html', 'css', 'bash', 'yaml', 'json', 'markdown',
];

interface LanguageSelectorProps {
  value: string;
  onChange: (v: string) => void;
  className?: string;
}

export function LanguageSelector({ value, onChange, className }: LanguageSelectorProps) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`input-field text-sm ${className || ''}`}
      aria-label="Select programming language"
    >
      {LANGUAGES.map((lang) => (
        <option key={lang} value={lang}>
          {lang.charAt(0).toUpperCase() + lang.slice(1)}
        </option>
      ))}
    </select>
  );
}
