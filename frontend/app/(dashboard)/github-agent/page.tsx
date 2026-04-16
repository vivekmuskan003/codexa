'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import { Github, FolderOpen, GitBranch, AlertCircle, GitPullRequest, Send, Loader2, Lock, Unlink, RefreshCw, FileCode, Star, Eye, Sparkles } from 'lucide-react';
import toast from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useUserStore } from '@/store/userStore';
import { useStream } from '@/hooks/useStream';
import Link from 'next/link';
import { formatRelativeTime } from '@/lib/utils';
import { MarkdownMessage } from '@/components/shared/MarkdownMessage';

interface Repo {
  name: string;
  full_name: string;
  description: string;
  language: string;
  stargazers_count: number;
  updated_at: string;
  private: boolean;
  html_url: string;
}

interface Message { role: 'user' | 'assistant'; content: string; }

const LANG_COLORS: Record<string, string> = {
  JavaScript: '#f1e05a', TypeScript: '#3178c6', Python: '#3572A5',
  Java: '#b07219', Go: '#00ADD8', Rust: '#dea584', PHP: '#4F5D95',
  Ruby: '#701516', 'C#': '#178600', 'C++': '#f34b7d',
};

export default function GitHubAgentPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <GitHubAgentContent />
    </Suspense>
  );
}

function GitHubAgentContent() {
  const { user } = useUserStore();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const [selectedRepo, setSelectedRepo] = useState<Repo | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [activeTab, setActiveTab] = useState<'repos' | 'chat'>('repos');
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { stream, streaming } = useStream();

  const isPro = user?.plan === 'PRO' || user?.plan === 'TEAM';

  useEffect(() => {
    if (searchParams.get('connected') === 'true') {
      toast.success('GitHub connected!');
      qc.invalidateQueries({ queryKey: ['github-status'] });
      qc.invalidateQueries({ queryKey: ['github-repos'] });
    }
  }, [searchParams, qc]);

  const { data: statusData } = useQuery({
    queryKey: ['github-status'],
    queryFn: () => api.get('/api/agents/github/status').then((r) => r.data),
    enabled: isPro,
    retry: false,
  });

  const connected = statusData?.connected === true;

  const { data: reposData, isLoading: loadingRepos, refetch } = useQuery({
    queryKey: ['github-repos'],
    queryFn: () => api.get('/api/agents/github/repos').then((r) => r.data),
    enabled: isPro && connected,
    retry: false,
  });

  const handleConnect = async () => {
    const res = await api.get('/api/agents/github/connect');
    window.location.href = res.data.url;
  };

  const handleDisconnect = async () => {
    await api.delete('/api/agents/github/disconnect');
    qc.invalidateQueries({ queryKey: ['github-status'] });
    qc.invalidateQueries({ queryKey: ['github-repos'] });
    toast.success('GitHub disconnected');
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);

    let reply = '';
    const repoFullName = selectedRepo?.full_name || '';

    await stream('/api/agents/github/chat', { message: userMsg, repoFullName }, {
      onToken: (t) => { reply += t; },
      onDone: () => setMessages((prev) => [...prev, { role: 'assistant', content: reply }]),
      onError: (msg) => toast.error(msg),
    });
  };

  const handleAnalyzeRepo = () => {
    if (!selectedRepo) return;
    setActiveTab('chat');
    setInput(`Analyze the ${selectedRepo.name} repository. Check for errors, suggest improvements, and tell me what each key file does.`);
  };

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!isPro) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/10 flex items-center justify-center mx-auto mb-4">
          <Github size={32} className="text-indigo-400" />
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-1)' }}>GitHub Agent</h1>
        <p className="mb-2" style={{ color: 'var(--text-2)' }}>Connect your GitHub, browse repos, and chat with an AI that understands your codebase.</p>
        <p className="text-sm mb-6" style={{ color: 'var(--text-3)' }}>Available on Pro and Team plans</p>
        <Link href="/billing" className="btn-primary inline-flex items-center gap-2">
          <Lock size={14} /> Upgrade to Pro
        </Link>
      </div>
    );
  }

  const repos: Repo[] = reposData?.repos || [];
  const username = reposData?.username;

  return (
    <div className="h-[calc(100vh-5rem)] flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#1A1A2E] border border-border flex items-center justify-center">
            <Github size={20} style={{ color: 'var(--text-1)' }} />
          </div>
          <div>
            <h1 className="text-lg font-bold" style={{ color: 'var(--text-1)' }}>GitHub Agent</h1>
            {username && <p className="text-xs" style={{ color: 'var(--text-3)' }}>@{username} · {repos.length} repos</p>}
          </div>
        </div>
        <div className="flex items-center gap-2">
          {connected ? (
            <>
              <button onClick={() => refetch()} className="btn-ghost p-2 rounded-lg" aria-label="Refresh">
                <RefreshCw size={14} />
              </button>
              <button onClick={handleDisconnect} className="btn-secondary text-xs flex items-center gap-1.5 px-3 py-1.5">
                <Unlink size={12} /> Disconnect
              </button>
            </>
          ) : (
            <button onClick={handleConnect} className="btn-primary flex items-center gap-2 text-sm">
              <Github size={14} /> Connect GitHub
            </button>
          )}
        </div>
      </div>

      {!connected && !loadingRepos ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center glass-card p-10 max-w-md">
            <Github size={48} className="mx-auto mb-4" style={{ color: 'var(--text-3)' }} />
            <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-1)' }}>Connect your GitHub</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>
              Browse repos, analyze code, review PRs, and automate workflows with AI.
            </p>
            <button onClick={handleConnect} className="btn-primary flex items-center gap-2 mx-auto">
              <Github size={16} /> Authorize GitHub
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex gap-4 min-h-0">
          {/* Repos panel */}
          <div className="w-72 shrink-0 flex flex-col glass-card overflow-hidden">
            <div className="p-3 border-b border-border">
              <div className="flex gap-1">
                {(['repos', 'chat'] as const).map((t) => (
                  <button key={t} onClick={() => setActiveTab(t)}
                    className={`flex-1 py-1.5 rounded-md text-xs font-medium transition-colors capitalize ${activeTab === t ? 'bg-primary text-white' : 'text-t2 hover:text-t1'}`}>
                    {t === 'repos' ? `Repos (${repos.length})` : 'Chat'}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {loadingRepos ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 size={20} className="animate-spin text-primary" />
                </div>
              ) : repos.map((repo) => (
                <button key={repo.full_name} onClick={() => { setSelectedRepo(repo); setActiveTab('chat'); }}
                  className={`w-full text-left p-3 rounded-lg transition-all ${selectedRepo?.full_name === repo.full_name ? 'bg-primary/10 border border-primary/30' : 'hover:bg-border/50'}`}>
                  <div className="flex items-center gap-2 mb-1">
                    <FolderOpen size={13} style={{ color: 'var(--primary)' }} />
                    <span className="text-xs font-semibold truncate" style={{ color: 'var(--text-1)' }}>{repo.name}</span>
                    {repo.private && <span className="text-[9px] px-1 rounded bg-border" style={{ color: 'var(--text-3)' }}>private</span>}
                  </div>
                  {repo.description && (
                    <p className="text-[10px] truncate mb-1.5" style={{ color: 'var(--text-3)' }}>{repo.description}</p>
                  )}
                  <div className="flex items-center gap-2">
                    {repo.language && (
                      <span className="flex items-center gap-1 text-[10px]" style={{ color: 'var(--text-3)' }}>
                        <span className="w-2 h-2 rounded-full" style={{ background: LANG_COLORS[repo.language] || '#94A3B8' }} />
                        {repo.language}
                      </span>
                    )}
                    <span className="flex items-center gap-0.5 text-[10px]" style={{ color: 'var(--text-3)' }}>
                      <Star size={9} /> {repo.stargazers_count}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Chat panel */}
          <div className="flex-1 flex flex-col glass-card overflow-hidden">
            {/* Selected repo header */}
            {selectedRepo && (
              <div className="p-3 border-b border-border flex items-center gap-3" style={{ background: 'var(--bg-secondary)' }}>
                <FileCode size={14} style={{ color: 'var(--primary)' }} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium truncate" style={{ color: 'var(--text-1)' }}>{selectedRepo.full_name}</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                    {selectedRepo.language} · Updated {formatRelativeTime(selectedRepo.updated_at)}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={handleAnalyzeRepo}
                    className="text-xs px-2.5 py-1 rounded-lg font-medium transition-all flex items-center gap-1"
                    style={{ background: 'var(--primary-soft)', color: 'var(--primary)' }}
                    title="Analyze full repo">
                    <Sparkles size={11} /> Analyze
                  </button>
                  <a href={selectedRepo.html_url} target="_blank" rel="noopener noreferrer"
                    className="btn-ghost p-1.5 rounded text-xs flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
                    <Eye size={12} /> View
                  </a>
                </div>
              </div>
            )}

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-12">
                  <Github size={32} className="mx-auto mb-3" style={{ color: 'var(--text-3)' }} />
                  <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-2)' }}>GitHub Agent ready</p>
                  <p className="text-xs" style={{ color: 'var(--text-3)' }}>
                    {selectedRepo ? `Ask me anything about ${selectedRepo.name}` : 'Select a repo or ask a general question'}
                  </p>
                  <div className="flex flex-wrap gap-2 justify-center mt-4">
                    {(selectedRepo ? [
                      `Analyze ${selectedRepo.name} for bugs and errors`,
                      `What does ${selectedRepo.name} do?`,
                      `Suggest improvements for ${selectedRepo.name}`,
                      `Review code structure of ${selectedRepo.name}`,
                      `What files should I refactor in ${selectedRepo.name}?`,
                    ] : [
                      'What repos do I have?',
                      'Which repo should I work on?',
                      'Find my most active repos',
                      'Show my JavaScript repos',
                    ]).map((s) => (
                      <button key={s} onClick={() => setInput(s)}
                        className="text-xs px-3 py-1.5 rounded-full border border-border hover:border-primary/50 hover:text-primary transition-all"
                        style={{ color: 'var(--text-2)' }}>
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((msg, i) => (
                <motion.div key={i} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div className={`max-w-[85%] rounded-2xl px-4 py-3 ${
                    msg.role === 'user'
                      ? 'bg-primary text-white rounded-br-sm text-sm'
                      : 'rounded-bl-sm'
                  }`} style={msg.role === 'assistant' ? {
                    background: 'var(--card)',
                    border: '1px solid var(--border)',
                    color: 'var(--text-1)',
                  } : {}}>
                    {msg.role === 'user'
                      ? <p className="whitespace-pre-wrap leading-relaxed text-sm">{msg.content}</p>
                      : <MarkdownMessage content={msg.content} />
                    }
                  </div>
                </motion.div>
              ))}

              {streaming && (
                <div className="flex justify-start">
                  <div className="rounded-2xl rounded-bl-sm px-4 py-3" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                    <div className="flex gap-1">
                      {[0, 1, 2].map((i) => (
                        <div key={i} className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
                      ))}
                    </div>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input */}
            <div className="p-3 border-t border-border">
              <div className="flex gap-2">
                <input value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                  className="input-field text-sm flex-1"
                  placeholder={selectedRepo ? `Ask about ${selectedRepo.name}...` : 'Ask about your repos...'} />
                <button onClick={handleSend} disabled={streaming || !input.trim()}
                  className="btn-primary px-4 flex items-center gap-1.5 shrink-0">
                  {streaming ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
