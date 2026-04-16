'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, Play, Lock } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { LanguageSelector } from '@/components/shared/LanguageSelector';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { RatingWidget } from '@/components/shared/RatingWidget';
import { useStream } from '@/hooks/useStream';
import { useUserStore } from '@/store/userStore';
import { cn, extractJSON } from '@/lib/utils';
import api from '@/lib/axios';

interface SecurityFinding {
  id: string;
  severity: 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'INFO';
  title: string;
  owaspCategory: string;
  cwe: string;
  description: string;
  affectedLines: string | null;
  risk: string;
  fix: string;
  references: Array<{ title: string; url: string }>;
}

interface SecurityResult {
  score: number;
  summary: string;
  findings: SecurityFinding[];
  summary_counts: { critical: number; high: number; medium: number; low: number; info: number };
}

const SEVERITY_STYLES: Record<string, string> = {
  CRITICAL: 'severity-critical',
  HIGH: 'severity-high',
  MEDIUM: 'severity-medium',
  LOW: 'severity-low',
  INFO: 'severity-info',
};

function ScoreGauge({ score }: { score: number }) {
  const color = score >= 81 ? '#10B981' : score >= 61 ? '#F59E0B' : score >= 31 ? '#F97316' : '#EF4444';
  const label = score >= 81 ? 'LOW RISK' : score >= 61 ? 'MEDIUM RISK' : score >= 31 ? 'HIGH RISK' : 'CRITICAL RISK';

  return (
    <div className="flex flex-col items-center">
      <div className="relative w-32 h-32">
        <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
          <circle cx="50" cy="50" r="40" fill="none" stroke="#2D2D4E" strokeWidth="10" />
          <circle cx="50" cy="50" r="40" fill="none" stroke={color} strokeWidth="10"
            strokeDasharray={`${score * 2.51} 251`} strokeLinecap="round" />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl font-bold" style={{ color }}>{score}</span>
          <span className="text-xs text-text-secondary">/100</span>
        </div>
      </div>
      <span className="text-xs font-semibold mt-2" style={{ color }}>{label}</span>
    </div>
  );
}

export default function SecurityScannerPage() {
  const { user } = useUserStore();
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [scanDepth, setScanDepth] = useState<'Quick' | 'Standard' | 'Deep'>('Standard');
  const [result, setResult] = useState<SecurityResult | null>(null);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { stream, streaming, provider } = useStream();

  const isPro = user?.plan === 'PRO' || user?.plan === 'TEAM';

  if (!isPro) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <Lock size={48} className="text-text-secondary mx-auto mb-4" />
        <h1 className="text-2xl font-bold mb-2">Security Scanner</h1>
        <p className="text-text-secondary mb-6">Find vulnerabilities with OWASP Top 10 analysis. Available on Pro and Team plans.</p>
        <Link href="/billing" className="btn-primary inline-block">Upgrade to Pro — $19/mo</Link>
      </div>
    );
  }

  const handleScan = async () => {
    if (!code.trim()) { toast.error('Please enter code to scan'); return; }
    setResult(null);
    let fullContent = '';

    await stream('/api/ai/security-scanner', { code, language, scanDepth }, {
      onToken: (t) => { fullContent += t; },
      onDone: (meta) => {
        try {
          setResult(JSON.parse(extractJSON(fullContent)));
          if (meta?.sessionId) setSessionId(meta.sessionId as string);
        } catch { toast.error('Failed to parse response'); }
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
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold flex items-center gap-2"><Shield size={24} className="text-orange-400" /> Security Scanner</h1>
        <p className="text-text-secondary text-sm mt-1">OWASP Top 10 vulnerability analysis with remediation guidance</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <LanguageSelector value={language} onChange={setLanguage} className="w-40" />
            <div className="flex gap-1">
              {(['Quick', 'Standard', 'Deep'] as const).map((d) => (
                <button key={d} onClick={() => setScanDepth(d)} className={cn('px-3 py-1.5 rounded-md text-xs font-medium transition-colors', scanDepth === d ? 'bg-primary text-white' : 'bg-card text-text-secondary hover:text-text-primary')}>
                  {d}
                </button>
              ))}
            </div>
          </div>

          <CodeEditor value={code} onChange={setCode} language={language} height="500px" />

          <button onClick={handleScan} disabled={streaming} className="btn-primary w-full flex items-center justify-center gap-2">
            {streaming ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Scanning...</> : <><Shield size={16} /> Scan for Vulnerabilities</>}
          </button>
        </div>

        <div className="space-y-4">
          {streaming && !result && (
            <div className="glass-card p-6 space-y-3">
              {[1, 2, 3, 4].map((i) => <div key={i} className="h-4 bg-border/50 rounded animate-pulse" style={{ width: `${60 + i * 10}%` }} />)}
            </div>
          )}

          <AnimatePresence>
            {result && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
                <div className="glass-card p-5">
                  <div className="flex items-center justify-between mb-4">
                    <ScoreGauge score={result.score} />
                    <div className="flex-1 ml-6">
                      <div className="grid grid-cols-5 gap-2 mb-3">
                        {Object.entries(result.summary_counts).map(([key, count]) => (
                          <div key={key} className="text-center">
                            <p className={cn('text-lg font-bold', key === 'critical' ? 'text-danger' : key === 'high' ? 'text-orange-400' : key === 'medium' ? 'text-warning' : key === 'low' ? 'text-success' : 'text-blue-400')}>{count}</p>
                            <p className="text-xs text-text-secondary capitalize">{key}</p>
                          </div>
                        ))}
                      </div>
                      <p className="text-xs text-text-secondary">{result.summary}</p>
                    </div>
                    <AiProviderBadge provider={provider} />
                  </div>
                </div>

                <div className="space-y-3">
                  {result.findings.map((f) => (
                    <div key={f.id} className="glass-card p-4 space-y-2">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={cn('text-xs px-2 py-0.5 rounded-full font-semibold', SEVERITY_STYLES[f.severity])}>{f.severity}</span>
                        <span className="text-xs text-text-secondary">{f.owaspCategory}</span>
                        <span className="text-xs text-text-secondary">{f.cwe}</span>
                        {f.affectedLines && <span className="text-xs text-text-secondary">{f.affectedLines}</span>}
                      </div>
                      <p className="font-medium text-sm">{f.title}</p>
                      <p className="text-text-secondary text-xs">{f.description}</p>
                      <p className="text-xs text-danger/80">Risk: {f.risk}</p>
                      {f.fix && (
                        <pre className="bg-background rounded p-2 text-xs font-mono overflow-x-auto text-text-primary mt-2">{f.fix}</pre>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-3">
                  <RatingWidget onRate={handleRate} />
                  <span className="text-text-secondary text-xs">Rate this scan</span>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}
