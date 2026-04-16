'use client';
import { useState } from 'react';
import { Play } from 'lucide-react';
import toast from 'react-hot-toast';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { LanguageSelector } from '@/components/shared/LanguageSelector';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { useStream } from '@/hooks/useStream';
import { extractJSON } from '@/lib/utils';

const FRAMEWORKS: Record<string, string[]> = {
  javascript: ['Jest', 'Vitest', 'Mocha', 'Cypress', 'Playwright'],
  typescript: ['Jest', 'Vitest', 'Mocha', 'Cypress', 'Playwright'],
  python: ['pytest', 'unittest'],
  go: ['testing'],
  java: ['JUnit 5', 'TestNG'],
  php: ['PHPUnit'],
  ruby: ['RSpec', 'Minitest'],
};

const TEST_TYPES = ['Unit tests', 'Edge cases', 'Error cases', 'Integration', 'Async/await', 'Mocks & stubs'];

interface TestResult { testCode: string; testCount: number; estimatedCoverage: number; setupInstructions: string; dependencies: string[]; }

export default function TestWriterPage() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [framework, setFramework] = useState('Jest');
  const [testTypes, setTestTypes] = useState(['Unit tests', 'Edge cases', 'Error cases']);
  const [coverageGoal, setCoverageGoal] = useState(80);
  const [result, setResult] = useState<TestResult | null>(null);
  const { stream, streaming, provider } = useStream();

  const toggleTestType = (t: string) => setTestTypes((prev) => prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]);

  const handleGenerate = async () => {
    if (!code.trim()) { toast.error('Please enter some code'); return; }
    setResult(null);
    let fullContent = '';
    await stream('/api/ai/test-writer', { code, language, framework, testTypes, coverageGoal }, {
      onToken: (t) => { fullContent += t; },
      onDone: () => { try { setResult(JSON.parse(extractJSON(fullContent))); } catch { toast.error('Parse error'); } },
      onError: (msg) => toast.error(msg),
    });
  };

  const frameworks = FRAMEWORKS[language] || ['Jest'];

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Test Writer</h1>
      <p className="text-text-secondary text-sm mb-6">Generate complete test suites with edge cases</p>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-4">
          <div className="glass-card p-5 space-y-4">
            <div className="flex gap-3">
              <LanguageSelector value={language} onChange={(v) => { setLanguage(v); setFramework(FRAMEWORKS[v]?.[0] || 'Jest'); }} className="w-40" />
              <select value={framework} onChange={(e) => setFramework(e.target.value)} className="input-field flex-1 text-sm" aria-label="Test framework">
                {frameworks.map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
            </div>

            <div>
              <p className="text-xs text-text-secondary mb-2">Test types</p>
              <div className="flex flex-wrap gap-2">
                {TEST_TYPES.map((t) => (
                  <button key={t} onClick={() => toggleTestType(t)} className={`text-xs px-2.5 py-1 rounded-full border transition-colors ${testTypes.includes(t) ? 'bg-primary/20 border-primary/50 text-primary' : 'border-border text-text-secondary hover:border-primary/30'}`}>
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-text-secondary mb-1">
                <span>Coverage target</span>
                <span>{coverageGoal}%</span>
              </div>
              <input type="range" min={50} max={100} value={coverageGoal} onChange={(e) => setCoverageGoal(parseInt(e.target.value))} className="w-full accent-primary" aria-label="Coverage target" />
            </div>

            <CodeEditor value={code} onChange={setCode} language={language} height="350px" />

            <button onClick={handleGenerate} disabled={streaming} className="btn-primary w-full flex items-center justify-center gap-2">
              {streaming ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</> : <><Play size={16} /> Generate Tests</>}
            </button>
          </div>
        </div>

        <div>
          {result && (
            <div className="glass-card overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium">{result.testCount} tests</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-success/20 text-success">~{result.estimatedCoverage}% coverage</span>
                </div>
                <div className="flex items-center gap-2">
                  <CopyButton text={result.testCode} label="Copy" />
                  <AiProviderBadge provider={provider} />
                </div>
              </div>
              <CodeEditor value={result.testCode} language={language} readOnly height="450px" />
              {result.setupInstructions && (
                <div className="p-4 border-t border-border">
                  <p className="text-xs text-text-secondary">{result.setupInstructions}</p>
                  {result.dependencies.length > 0 && (
                    <p className="text-xs text-text-secondary mt-1">Install: <code className="font-mono">{result.dependencies.join(', ')}</code></p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
