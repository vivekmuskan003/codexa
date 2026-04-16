'use client';
import { useState } from 'react';
import { ArrowRight, Play, Lock, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { useStream } from '@/hooks/useStream';
import { useUserStore } from '@/store/userStore';
import { cn } from '@/lib/utils';

const PRESETS = [
  { from: 'javascript', to: 'typescript', label: 'JS → TS' },
  { from: 'python',     to: 'javascript', label: 'Py → JS' },
  { from: 'javascript', to: 'python',     label: 'JS → Python' },
  { from: 'java',       to: 'python',     label: 'Java → Python' },
  { from: 'javascript', to: 'go',         label: 'JS → Go' },
  { from: 'php',        to: 'javascript', label: 'PHP → Node' },
  { from: 'javascript', to: 'rust',       label: 'JS → Rust' },
  { from: 'csharp',     to: 'typescript', label: 'C# → TS' },
];

const LANGS = ['javascript', 'typescript', 'python', 'java', 'go', 'rust', 'php', 'ruby', 'csharp', 'cpp', 'kotlin', 'swift'];

interface MigrationResult {
  migratedCode: string;
  notes: Array<{ changeNumber: number; what: string; why: string; severity: string }>;
  warnings: string[];
  completeness: string;
  completenessNote: string;
}

// Strip markdown code fences that AI sometimes wraps JSON in
function extractJSON(raw: string): string {
  const fenceMatch = raw.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fenceMatch) return fenceMatch[1].trim();
  const firstBrace = raw.indexOf('{');
  const lastBrace = raw.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1) return raw.slice(firstBrace, lastBrace + 1);
  return raw.trim();
}

const SEV_STYLE: Record<string, string> = {
  REQUIRED:    'bg-red-500/15 text-red-400',
  RECOMMENDED: 'bg-yellow-500/15 text-yellow-400',
  OPTIONAL:    'bg-[#2D2D4E] text-[#94A3B8]',
};

const COMPLETE_STYLE: Record<string, string> = {
  COMPLETE:        'bg-green-500/15 text-green-400',
  PARTIAL:         'bg-yellow-500/15 text-yellow-400',
  MANUAL_REQUIRED: 'bg-red-500/15 text-red-400',
};

export default function StackMigratorPage() {
  const { user } = useUserStore();
  const [code, setCode] = useState('');
  const [fromLang, setFromLang] = useState('javascript');
  const [toLang, setToLang] = useState('typescript');
  const [result, setResult] = useState<MigrationResult | null>(null);
  const [showNotes, setShowNotes] = useState(true);
  const { stream, streaming, provider } = useStream();

  const isPro = user?.plan === 'PRO' || user?.plan === 'TEAM';

  if (!isPro) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <Lock size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
        <h1 className="page-title mb-2">Stack Migrator</h1>
        <p className="page-sub mb-6">Migrate code between languages and frameworks. Available on Pro and Team plans.</p>
        <Link href="/billing" className="btn-primary inline-block">Upgrade to Pro</Link>
      </div>
    );
  }

  const handleMigrate = async () => {
    if (!code.trim()) { toast.error('Please enter code to migrate'); return; }
    setResult(null);
    let fullContent = '';

    await stream('/api/ai/stack-migrator', { code, fromLang, toLang }, {
      onToken: (t) => { fullContent += t; },
      onDone: () => {
        try {
          const cleaned = extractJSON(fullContent);
          const parsed = JSON.parse(cleaned);
          if (!parsed.migratedCode) throw new Error('No migratedCode in response');
          setResult(parsed);
        } catch {
          // Try to extract migratedCode value directly with regex (handles broken JSON)
          const codeMatch = fullContent.match(/"migratedCode"\s*:\s*"([\s\S]*?)(?:"\s*,\s*"notes"|"\s*})/);
          let extractedCode = '';
          if (codeMatch) {
            extractedCode = codeMatch[1]
              .replace(/\\n/g, '\n')
              .replace(/\\t/g, '\t')
              .replace(/\\"/g, '"')
              .replace(/\\\\/g, '\\');
          } else {
            // Last resort: strip JSON wrapper and show raw
            extractedCode = fullContent
              .replace(/^```(?:json)?\s*/i, '')
              .replace(/```\s*$/, '')
              .replace(/^\s*\{[\s\S]*?"migratedCode"\s*:\s*"/, '')
              .replace(/"\s*,?\s*"notes"[\s\S]*$/, '')
              .replace(/\\n/g, '\n')
              .replace(/\\t/g, '\t')
              .replace(/\\"/g, '"')
              .trim();
          }
          setResult({
            migratedCode: extractedCode || fullContent,
            notes: [],
            warnings: [],
            completeness: 'COMPLETE',
            completenessNote: '',
          });
        }
      },
      onError: (msg) => toast.error(msg),
    });
  };

  return (
    <div>
      <div className="page-header">
        <h1 className="page-title">Stack Migrator</h1>
        <p className="page-sub">Migrate code between languages and frameworks using AI</p>
      </div>

      {/* Controls */}
      <div className="glass-card p-4 mb-4">
        <div className="flex items-center gap-3 flex-wrap">
          <select value={fromLang} onChange={(e) => setFromLang(e.target.value)}
            className="input-field w-36 text-sm" aria-label="From language">
            {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <ArrowRight size={16} style={{ color: 'var(--text-3)' }} />
          <select value={toLang} onChange={(e) => setToLang(e.target.value)}
            className="input-field w-36 text-sm" aria-label="To language">
            {LANGS.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          <div className="flex gap-1.5 flex-wrap">
            {PRESETS.map((p) => (
              <button key={p.label}
                onClick={() => { setFromLang(p.from); setToLang(p.to); }}
                className={cn(
                  'text-xs px-2.5 py-1 rounded-full border transition-all',
                  fromLang === p.from && toLang === p.to
                    ? 'border-indigo-500/50 bg-indigo-500/10 text-indigo-400'
                    : 'border-border text-t2 hover:border-indigo-500/30 hover:text-t1'
                )}>
                {p.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Editors */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 mb-4">
        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>
              Original <span className="text-indigo-400">({fromLang})</span>
            </p>
            <span className="text-xs" style={{ color: 'var(--text-3)' }}>
              {code.split('\n').length} lines
            </span>
          </div>
          <CodeEditor value={code} onChange={setCode} language={fromLang} height="460px" />
        </div>

        <div>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs font-medium" style={{ color: 'var(--text-2)' }}>
              Migrated <span className="text-green-400">({toLang})</span>
            </p>
            <div className="flex items-center gap-2">
              {result && (
                <>
                  <span className={cn('text-xs px-2 py-0.5 rounded-full font-medium', COMPLETE_STYLE[result.completeness] || COMPLETE_STYLE.PARTIAL)}>
                    {result.completeness}
                  </span>
                  <CopyButton text={result.migratedCode} label="Copy" />
                  <AiProviderBadge provider={provider} />
                </>
              )}
              {streaming && !result && (
                <span className="text-xs text-indigo-400 flex items-center gap-1">
                  <span className="w-3 h-3 border border-indigo-400 border-t-transparent rounded-full animate-spin" />
                  Migrating...
                </span>
              )}
            </div>
          </div>
          <CodeEditor
            value={result?.migratedCode || ''}
            language={toLang}
            readOnly
            height="460px"
          />
        </div>
      </div>

      {/* Migrate button */}
      <div className="flex justify-center mb-6">
        <button onClick={handleMigrate} disabled={streaming || !code.trim()}
          className="btn-primary px-10 py-2.5 flex items-center gap-2 text-base">
          {streaming
            ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Migrating...</>
            : <><Play size={16} /> Migrate Code</>}
        </button>
      </div>

      {/* Notes & Warnings */}
      <AnimatePresence>
        {result && (result.notes?.length > 0 || result.warnings?.length > 0) && (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="glass-card overflow-hidden">
            <button
              onClick={() => setShowNotes(!showNotes)}
              className="w-full flex items-center justify-between p-4 text-left hover:bg-border/20 transition-colors"
            >
              <div className="flex items-center gap-3">
                <span className="font-semibold text-sm" style={{ color: 'var(--text-1)' }}>
                  Migration Notes
                </span>
                <span className="badge badge-primary">{result.notes?.length || 0} changes</span>
                {result.warnings?.length > 0 && (
                  <span className="badge badge-warning">{result.warnings.length} warnings</span>
                )}
              </div>
              {showNotes ? <ChevronUp size={16} style={{ color: 'var(--text-3)' }} /> : <ChevronDown size={16} style={{ color: 'var(--text-3)' }} />}
            </button>

            <AnimatePresence>
              {showNotes && (
                <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="overflow-hidden">
                  <div className="px-4 pb-4 space-y-2 border-t border-border pt-3">
                    {result.notes?.map((note) => (
                      <div key={note.changeNumber} className="flex gap-3 text-sm p-2.5 rounded-lg" style={{ background: 'var(--bg-secondary)' }}>
                        <span className="text-xs font-mono font-bold shrink-0 mt-0.5" style={{ color: 'var(--primary)' }}>
                          #{note.changeNumber}
                        </span>
                        <div className="flex-1 min-w-0">
                          <span className="font-medium" style={{ color: 'var(--text-1)' }}>{note.what}</span>
                          <span style={{ color: 'var(--text-2)' }}> — {note.why}</span>
                        </div>
                        <span className={cn('text-xs px-2 py-0.5 rounded font-medium shrink-0', SEV_STYLE[note.severity] || SEV_STYLE.OPTIONAL)}>
                          {note.severity}
                        </span>
                      </div>
                    ))}

                    {result.warnings?.length > 0 && (
                      <div className="mt-3 p-3 rounded-lg border" style={{ background: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.2)' }}>
                        <p className="text-xs font-semibold mb-2" style={{ color: 'var(--warning)' }}>
                          ⚠ Manual attention required
                        </p>
                        {result.warnings.map((w, i) => (
                          <p key={i} className="text-xs" style={{ color: 'var(--text-2)' }}>• {w}</p>
                        ))}
                      </div>
                    )}

                    {result.completenessNote && (
                      <p className="text-xs p-2 rounded" style={{ color: 'var(--text-2)', background: 'var(--bg-secondary)' }}>
                        {result.completenessNote}
                      </p>
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
