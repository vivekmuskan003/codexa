'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Trash2, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { LanguageSelector } from '@/components/shared/LanguageSelector';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { RatingWidget } from '@/components/shared/RatingWidget';
import { useStream } from '@/hooks/useStream';
import { cn, extractJSON } from '@/lib/utils';
import api from '@/lib/axios';

const EXAMPLE_CODE = `function calculateTotal(items) {
  var total = 0;
  for (var i = 0; i <= items.length; i++) {
    total = total + items[i].price * items[i].qty;
  }
  return total;
}

const password = "admin123";
const apiKey = "sk-1234567890abcdef";`;

interface Finding {
  id: string;
  severity: 'CRITICAL' | 'WARNING' | 'INFO' | 'SUGGESTION';
  category: string;
  title: string;
  description: string;
  lineRef: string | null;
  fix: string | null;
}

interface ReviewResult {
  score: number;
  summary: string;
  positives: string[];
  findings: Finding[];
}

const SEV_STYLE: Record<string, string> = {
  CRITICAL: 'severity-critical',
  WARNING: 'severity-warning',
  INFO: 'severity-info',
  SUGGESTION: 'severity-suggestion',
};

function ScoreCircle({ score }: { score: number }) {
  const color = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : '#EF4444';
  const label = score >= 80 ? 'Good' : score >= 60 ? 'Fair' : 'Poor';
  const dash = (score / 100) * 251;
  return (
    <div className="flex flex-col items-center">
      <div className="relative w-20 h-20">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r="40" fill="none" stroke="var(--border)" strokeWidth="10" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="10"
            strokeDasharray={`${dash} 251`} strokeLinecap="round"
            style={{ transition: 'stroke-dasharray 0.8s ease' }} />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold" style={{ color }}>{score}</span>
        </div>
      </div>
      <span className="text-xs font-semibold mt-1" style={{ color }}>{label}</span>
    </div>
  );
}

export default function CodeReviewPage() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [context, setContext] = useState('');
  const [result, setResult] = useState<ReviewResult | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { stream, streaming, provider } = useStream();

  const handleReview = async () => {
    if (!code.trim()) { toast.error('Please enter some code'); return; }
    setResult(null);
    let full = '';
    await stream('/api/ai/code-review', { code, language, context }, {
      onToken: (t) => { full += t; },
      onDone: (meta) => {
        try { setResult(JSON.parse(extractJSON(full))); if (meta?.sessionId) setSessionId(meta.sessionId as string); }
        catch { toast.error('Failed to parse response'); }
      },
      onError: (msg) => toast.error(msg),
    });
  };

  const handleRate = async (rating: number) => {
    if (!sessionId) return;
    await api.patch(`/api/user/sessions/${sessionId}/rate`, { rating });
    toast.success('Rating saved');
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title flex items-center gap-2">
          <Code2Icon /> Code Review
        </h1>
        <p className="page-sub">AI-powered analysis with severity-ranked findings and fix suggestions</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        {/* Input */}
        <div className="space-y-3">
          <div className="glass-card p-4 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <LanguageSelector value={language} onChange={setLanguage} className="w-40" />
              <button onClick={() => setCode(EXAMPLE_CODE)} className="btn-secondary text-xs px-3 py-1.5">
                Load example
              </button>
              <button onClick={() => setCode('')} className="btn-ghost text-xs px-3 py-1.5 flex items-center gap-1">
                <Trash2 size={12} /> Clear
              </button>
            </div>
            <CodeEditor value={code} onChange={setCode} language={language} height="420px" />
            <div>
              <label className="block text-xs font-medium mb-1" style={{ color: 'var(--text-2)' }}>
                Context (optional)
              </label>
              <textarea value={context} onChange={(e) => setContext(e.target.value)}
                className="input-field text-sm h-16 resize-none font-mono"
                placeholder="e.g. This is a payment processing function..." />
            </div>
            <button onClick={handleReview} disabled={streaming}
              className="btn-primary w-full gap-2 py-2.5">
              {streaming
                ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Reviewing...</>
                : <><Play size={15} /> Review Code</>}
            </button>
          </div>
        </div>

        {/* Results */}
        <div className="space-y-3">
          {streaming && !result && (
            <div className="glass-card p-5 space-y-3 animate-pulse">
              {[80, 60, 70, 50].map((w, i) => (
                <div key={i} className="h-3 rounded-full" style={{ width: `${w}%`, background: 'var(--border)' }} />
              ))}
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3">
                {/* Score card */}
                <div className="glass-card p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <ScoreCircle score={result.score} />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide mb-1" style={{ color: 'var(--text-3)' }}>
                          Code Quality
                        </p>
                        <p className="text-sm leading-relaxed" style={{ color: 'var(--text-2)' }}>{result.summary}</p>
                      </div>
                    </div>
                    <AiProviderBadge provider={provider} />
                  </div>
                </div>

                {/* Positives */}
                <div className="glass-card p-4">
                  <p className="text-xs font-bold uppercase tracking-wide mb-3" style={{ color: 'var(--success)' }}>
                    ✓ What&apos;s good
                  </p>
                  <ul className="space-y-1.5">
                    {result.positives.map((p, i) => (
                      <li key={i} className="flex items-start gap-2 text-sm" style={{ color: 'var(--text-2)' }}>
                        <span className="mt-0.5 shrink-0" style={{ color: 'var(--success)' }}>✓</span>
                        {p}
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Findings */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <p className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>
                      {result.findings.length} Finding{result.findings.length !== 1 ? 's' : ''}
                    </p>
                    <CopyButton text={JSON.stringify(result.findings, null, 2)} label="Copy all" />
                  </div>

                  <div className="space-y-2">
                    {result.findings.map((f) => (
                      <div key={f.id} className="glass-card p-4 space-y-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className={cn('badge text-xs font-bold', SEV_STYLE[f.severity])}>{f.severity}</span>
                          <span className="badge text-xs" style={{ background: 'var(--bg-secondary)', color: 'var(--text-2)' }}>
                            {f.category}
                          </span>
                          {f.lineRef && (
                            <span className="text-xs font-mono" style={{ color: 'var(--text-3)' }}>{f.lineRef}</span>
                          )}
                        </div>
                        <p className="text-sm font-semibold" style={{ color: 'var(--text-1)' }}>{f.title}</p>
                        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-2)' }}>{f.description}</p>
                        {f.fix && (
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-medium" style={{ color: 'var(--text-3)' }}>Suggested fix</span>
                              <CopyButton text={f.fix} />
                            </div>
                            <div className="code-block text-xs">{f.fix}</div>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-1">
                  <RatingWidget onRate={handleRate} />
                  <span className="text-xs" style={{ color: 'var(--text-3)' }}>Rate this review</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

function Code2Icon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ color: 'var(--primary)' }}>
      <polyline points="16 18 22 12 16 6" /><polyline points="8 6 2 12 8 18" />
    </svg>
  );
}
