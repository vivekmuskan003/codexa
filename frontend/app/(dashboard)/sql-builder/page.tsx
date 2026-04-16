'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, Database, ChevronDown, ChevronUp } from 'lucide-react';
import toast from 'react-hot-toast';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { RatingWidget } from '@/components/shared/RatingWidget';
import { useStream } from '@/hooks/useStream';
import { extractJSON } from '@/lib/utils';
import api from '@/lib/axios';

const DIALECTS = ['postgresql', 'mysql', 'sqlite', 'mssql', 'oracle', 'bigquery', 'snowflake'];

interface SqlResult {
  sql: string;
  explanation: string;
  indexRecommendations: Array<{ createStatement: string; reason: string }>;
  alternatives: Array<{ approach: string; sql: string; tradeoff: string }>;
  estimatedPerformance: string;
}

export default function SqlBuilderPage() {
  const [question, setQuestion] = useState('');
  const [schema, setSchema] = useState('');
  const [dialect, setDialect] = useState('postgresql');
  const [showSchema, setShowSchema] = useState(false);
  const [result, setResult] = useState<SqlResult | null>(null);
  const [activeTab, setActiveTab] = useState<'sql' | 'explanation' | 'indexes' | 'alternatives'>('sql');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { stream, streaming, provider } = useStream();

  const handleBuild = async () => {
    if (!question.trim()) { toast.error('Please enter a question'); return; }
    setResult(null);
    let fullContent = '';

    await stream('/api/ai/sql-builder', { question, schema, dialect }, {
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
    <div className="max-w-5xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">SQL Builder</h1>
        <p className="text-text-secondary text-sm mt-1">Describe what you need in plain English, get optimized SQL</p>
      </div>

      <div className="space-y-4">
        {/* Input */}
        <div className="glass-card p-5 space-y-4">
          <div className="flex items-center gap-3">
            <select value={dialect} onChange={(e) => setDialect(e.target.value)} className="input-field w-40 text-sm" aria-label="SQL dialect">
              {DIALECTS.map((d) => <option key={d} value={d}>{d.charAt(0).toUpperCase() + d.slice(1)}</option>)}
            </select>
            <Database size={16} className="text-text-secondary" />
          </div>

          <textarea
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            className="input-field text-sm h-24 resize-none"
            placeholder="e.g. Find all users who signed up in the last 30 days and have made at least one purchase over $100"
          />

          <div>
            <button
              onClick={() => setShowSchema(!showSchema)}
              className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors"
            >
              {showSchema ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              Add schema context (optional)
            </button>
            <AnimatePresence>
              {showSchema && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 overflow-hidden">
                  <CodeEditor value={schema} onChange={setSchema} language="sql" height="200px" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button onClick={handleBuild} disabled={streaming} className="btn-primary flex items-center gap-2">
            {streaming ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Building...</> : <><Play size={16} /> Build Query</>}
          </button>
        </div>

        {/* Results */}
        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="glass-card overflow-hidden">
              <div className="flex items-center justify-between p-4 border-b border-border">
                <div className="flex gap-1">
                  {(['sql', 'explanation', 'indexes', 'alternatives'] as const).map((tab) => (
                    <button
                      key={tab}
                      onClick={() => setActiveTab(tab)}
                      className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors capitalize ${activeTab === tab ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}
                    >
                      {tab === 'indexes' ? 'Indexes' : tab.charAt(0).toUpperCase() + tab.slice(1)}
                    </button>
                  ))}
                </div>
                <AiProviderBadge provider={provider} />
              </div>

              <div className="p-4">
                {activeTab === 'sql' && (
                  <div>
                    <div className="flex justify-end mb-2">
                      <CopyButton text={result.sql} label="Copy SQL" />
                    </div>
                    <CodeEditor value={result.sql} language="sql" readOnly height="300px" />
                    {result.estimatedPerformance && (
                      <p className="text-xs text-text-secondary mt-3 p-3 bg-background rounded-lg">{result.estimatedPerformance}</p>
                    )}
                  </div>
                )}

                {activeTab === 'explanation' && (
                  <p className="text-sm text-text-secondary leading-relaxed whitespace-pre-wrap">{result.explanation}</p>
                )}

                {activeTab === 'indexes' && (
                  <div className="space-y-3">
                    {result.indexRecommendations.length ? result.indexRecommendations.map((idx, i) => (
                      <div key={i} className="p-3 bg-background rounded-lg">
                        <pre className="text-xs font-mono text-text-primary mb-2">{idx.createStatement}</pre>
                        <p className="text-xs text-text-secondary">{idx.reason}</p>
                      </div>
                    )) : <p className="text-text-secondary text-sm">No index recommendations for this query.</p>}
                  </div>
                )}

                {activeTab === 'alternatives' && (
                  <div className="space-y-4">
                    {result.alternatives.map((alt, i) => (
                      <div key={i} className="p-3 bg-background rounded-lg">
                        <p className="font-medium text-sm mb-2">{alt.approach}</p>
                        <pre className="text-xs font-mono text-text-primary mb-2 overflow-x-auto">{alt.sql}</pre>
                        <p className="text-xs text-text-secondary">{alt.tradeoff}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-3 p-4 border-t border-border">
                <RatingWidget onRate={handleRate} />
                <span className="text-text-secondary text-xs">Rate this query</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
