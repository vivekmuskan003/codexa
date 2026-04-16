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

const DOC_STYLES = ['JSDoc', 'TSDoc', 'Google Style', 'NumPy Style', 'Sphinx', 'PHPDoc', 'Markdown README', 'API Reference'];

interface DocResult { inlineDocs: string; readme: string; apiReference: string; changelog: string; }

export default function DocGeneratorPage() {
  const [code, setCode] = useState('');
  const [language, setLanguage] = useState('javascript');
  const [docStyle, setDocStyle] = useState('JSDoc');
  const [result, setResult] = useState<DocResult | null>(null);
  const [activeTab, setActiveTab] = useState<'inlineDocs' | 'readme' | 'apiReference' | 'changelog'>('inlineDocs');
  const { stream, streaming, provider } = useStream();

  const handleGenerate = async () => {
    if (!code.trim()) { toast.error('Please enter some code'); return; }
    setResult(null);
    let fullContent = '';
    await stream('/api/ai/doc-generator', { code, language, docStyle }, {
      onToken: (t) => { fullContent += t; },
      onDone: () => {
        try {
          const cleaned = extractJSON(fullContent);
          const parsed = JSON.parse(cleaned);
          // Validate required fields exist
          if (!parsed.inlineDocs && !parsed.readme) {
            // AI returned plain text instead of JSON — wrap it
            setResult({
              inlineDocs: fullContent,
              readme: fullContent,
              apiReference: fullContent,
              changelog: '',
            });
          } else {
            setResult(parsed);
          }
        } catch {
          // If JSON parse fails, show raw content in all tabs
          setResult({
            inlineDocs: fullContent,
            readme: fullContent,
            apiReference: fullContent,
            changelog: '',
          });
          toast('Showing raw output — JSON parse failed', { icon: '⚠️' });
        }
      },
      onError: (msg) => toast.error(msg),
    });
  };

  const tabs = [
    { key: 'inlineDocs', label: 'Inline Docs' },
    { key: 'readme', label: 'README' },
    { key: 'apiReference', label: 'API Reference' },
    { key: 'changelog', label: 'Changelog' },
  ] as const;

  return (
    <div className="max-w-5xl mx-auto">
      <h1 className="text-2xl font-bold mb-2">Doc Generator</h1>
      <p className="text-text-secondary text-sm mb-6">Auto-generate documentation for any code</p>

      <div className="space-y-4">
        <div className="glass-card p-5 space-y-4">
          <div className="flex gap-3">
            <LanguageSelector value={language} onChange={setLanguage} className="w-40" />
            <select value={docStyle} onChange={(e) => setDocStyle(e.target.value)} className="input-field w-48 text-sm" aria-label="Doc style">
              {DOC_STYLES.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
          <CodeEditor value={code} onChange={setCode} language={language} height="350px" />
          <button onClick={handleGenerate} disabled={streaming} className="btn-primary flex items-center gap-2">
            {streaming ? <><span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</> : <><Play size={16} /> Generate Docs</>}
          </button>
        </div>

        {result && (
          <div className="glass-card overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-border">
              <div className="flex gap-1">
                {tabs.map((tab) => (
                  <button key={tab.key} onClick={() => setActiveTab(tab.key)} className={`px-3 py-1.5 rounded-md text-sm font-medium transition-colors ${activeTab === tab.key ? 'bg-primary text-white' : 'text-text-secondary hover:text-text-primary'}`}>
                    {tab.label}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2">
                <CopyButton text={result[activeTab]} label="Copy" />
                <AiProviderBadge provider={provider} />
              </div>
            </div>
            <div className="p-4">
              <CodeEditor value={result[activeTab]} language={activeTab === 'inlineDocs' ? language : 'markdown'} readOnly height="400px" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
