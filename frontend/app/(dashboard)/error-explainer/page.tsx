'use client';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import toast from 'react-hot-toast';
import { CodeEditor } from '@/components/editor/CodeEditor';
import { AiProviderBadge } from '@/components/shared/AiProviderBadge';
import { CopyButton } from '@/components/shared/CopyButton';
import { RatingWidget } from '@/components/shared/RatingWidget';
import { useStream } from '@/hooks/useStream';
import { extractJSON } from '@/lib/utils';
import api from '@/lib/axios';

interface ErrorResult {
  whatWentWrong: string;
  whyItHappened: string;
  howToFix: string[];
  fixedCode: string | null;
  relatedDocs: Array<{ title: string; url: string; description: string }>;
}

export default function ErrorExplainerPage() {
  const [errorText, setErrorText] = useState('');
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [framework, setFramework] = useState('');
  const [showContext, setShowContext] = useState(false);
  const [result, setResult] = useState<ErrorResult | null>(null);
  const [followUp, setFollowUp] = useState('');
  const [followUpAnswer, setFollowUpAnswer] = useState('');
  const [sessionId, setSessionId] = useState<string | null>(null);
  const { stream, streaming, provider } = useStream();
  const { stream: streamFollowUp, streaming: streamingFollowUp } = useStream();

  const handleExplain = async () => {
    if (!errorText.trim()) { toast.error('Please paste an error or stack trace'); return; }
    setResult(null);
    setFollowUpAnswer('');
    let fullContent = '';

    await stream('/api/ai/error-explainer', { error: errorText, code, language, framework }, {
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

  const handleFollowUp = async () => {
    if (!followUp.trim()) return;
    setFollowUpAnswer('');
    const q = followUp;
    setFollowUp('');

    await streamFollowUp('/api/ai/error-explainer', {
      error: errorText,
      code,
      language,
      framework,
      conversationHistory: [{ role: 'user', content: q }],
    }, {
      onToken: (t) => setFollowUpAnswer((prev) => prev + t),
      onError: (msg) => toast.error(msg),
    });
  };

  const handleRate = async (rating: number) => {
    if (!sessionId) return;
    await api.patch(`/api/user/sessions/${sessionId}/rate`, { rating });
    toast.success('Rating saved');
  };

  return (
    <div className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold">Error Explainer</h1>
        <p className="text-text-secondary text-sm mt-1">Paste any error or stack trace and get a clear explanation with fixes</p>
      </div>

      <div className="space-y-4">
        <div className="glass-card p-5 space-y-4">
          <textarea
            value={errorText}
            onChange={(e) => setErrorText(e.target.value)}
            className="input-field font-mono text-sm h-40 resize-none"
            placeholder="Paste your error or stack trace here..."
          />

          <div>
            <button onClick={() => setShowContext(!showContext)} className="flex items-center gap-2 text-sm text-text-secondary hover:text-text-primary transition-colors">
              {showContext ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
              Add code context & environment (optional)
            </button>
            <AnimatePresence>
              {showContext && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="mt-3 space-y-3 overflow-hidden">
                  <div className="flex gap-3">
                    <select value={language} onChange={(e) => setLanguage(e.target.value)} className="input-field text-sm w-40" aria-label="Language">
                      {['javascript', 'typescript', 'python', 'java', 'go', 'rust', 'php', 'ruby'].map((l) => (
                        <option key={l} value={l}>{l}</option>
                      ))}
                    </select>
                    <input value={framework} onChange={(e) => setFramework(e.target.value)} className="input-field text-sm flex-1" placeholder="Framework (e.g. React, Express, Django)" />
                  </div>
                  <CodeEditor value={code} onChange={setCode} language={language} height="200px" />
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button onClick={handleExplain} disabled={streaming} className="btn-primary flex items-center gap-2">
            {streaming ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Analyzing...</> : <><Play size={16} /> Explain Error</>}
          </button>
        </div>

        <AnimatePresence>
          {result && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
              <div className="flex justify-end">
                <AiProviderBadge provider={provider} />
              </div>

              {[
                { title: 'What went wrong', content: result.whatWentWrong, color: 'text-danger' },
                { title: 'Why it happened', content: result.whyItHappened, color: 'text-warning' },
              ].map((card) => (
                <div key={card.title} className="glass-card p-5">
                  <h3 className={`font-semibold mb-2 ${card.color}`}>{card.title}</h3>
                  <p className="text-text-secondary text-sm leading-relaxed">{card.content}</p>
                </div>
              ))}

              <div className="glass-card p-5">
                <h3 className="font-semibold text-success mb-3">How to fix it</h3>
                <ol className="space-y-2">
                  {result.howToFix.map((step, i) => (
                    <li key={i} className="flex gap-3 text-sm">
                      <span className="w-5 h-5 rounded-full bg-success/20 text-success flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">{i + 1}</span>
                      <span className="text-text-secondary">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {result.fixedCode && (
                <div className="glass-card p-5">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="font-semibold">Fixed code</h3>
                    <CopyButton text={result.fixedCode} label="Copy" />
                  </div>
                  <CodeEditor value={result.fixedCode} language={language} readOnly height="250px" />
                </div>
              )}

              {result.relatedDocs.length > 0 && (
                <div className="glass-card p-5">
                  <h3 className="font-semibold mb-3">Related documentation</h3>
                  <div className="space-y-2">
                    {result.relatedDocs.map((doc, i) => (
                      <a key={i} href={doc.url} target="_blank" rel="noopener noreferrer" className="flex items-start gap-2 p-2 rounded-lg hover:bg-border/50 transition-colors group">
                        <ExternalLink size={14} className="text-primary mt-0.5 shrink-0" />
                        <div>
                          <p className="text-sm font-medium text-primary group-hover:underline">{doc.title}</p>
                          <p className="text-xs text-text-secondary">{doc.description}</p>
                        </div>
                      </a>
                    ))}
                  </div>
                  <p className="text-xs text-text-secondary mt-2">⚠️ Links are AI-suggested. Verify before using.</p>
                </div>
              )}

              {/* Follow-up chat */}
              <div className="glass-card p-5">
                <h3 className="font-semibold mb-3">Ask a follow-up question</h3>
                {followUpAnswer && (
                  <div className="mb-4 p-3 bg-background rounded-lg text-sm text-text-secondary whitespace-pre-wrap">
                    {followUpAnswer}
                    {streamingFollowUp && <span className="inline-block w-2 h-4 bg-primary animate-pulse ml-0.5" />}
                  </div>
                )}
                <div className="flex gap-2">
                  <input
                    value={followUp}
                    onChange={(e) => setFollowUp(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleFollowUp()}
                    className="input-field text-sm flex-1"
                    placeholder="Ask a follow-up question about this error..."
                  />
                  <button onClick={handleFollowUp} disabled={streamingFollowUp} className="btn-primary px-4">
                    Ask
                  </button>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <RatingWidget onRate={handleRate} />
                <span className="text-text-secondary text-xs">Rate this explanation</span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
