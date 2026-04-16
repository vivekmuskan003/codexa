'use client';
import { useState, useEffect, useRef, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import { Mail, Send, Loader2, Lock, Unlink, RefreshCw, Inbox, PenSquare, Reply, Sparkles, X, ChevronRight } from 'lucide-react';
import toast from 'react-hot-toast';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import api from '@/lib/axios';
import { useUserStore } from '@/store/userStore';
import { useStream } from '@/hooks/useStream';
import Link from 'next/link';
import { MarkdownMessage } from '@/components/shared/MarkdownMessage';

interface Email { id: string; subject: string; from: string; date: string; snippet: string; }
interface FullEmail extends Email { to: string; body: string; }
interface Message { role: 'user' | 'assistant'; content: string; }

// Strip HTML tags and decode HTML entities
function cleanEmailBody(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s{3,}/g, '\n\n')
    .replace(/https?:\/\/[^\s]{60,}/g, '[link]') // shorten long URLs
    .trim();
}

export default function GmailAgentPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center h-64"><div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" /></div>}>
      <GmailAgentContent />
    </Suspense>
  );
}

function GmailAgentContent() {
  const { user } = useUserStore();
  const searchParams = useSearchParams();
  const qc = useQueryClient();
  const [selectedEmail, setSelectedEmail] = useState<FullEmail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [composeOpen, setComposeOpen] = useState(false);
  const [compose, setCompose] = useState({ to: '', subject: '', body: '' });
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingEmail, setLoadingEmail] = useState(false);
  const [panelWidth, setPanelWidth] = useState(280);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const { stream, streaming } = useStream();

  const isPro = user?.plan === 'PRO' || user?.plan === 'TEAM';

  useEffect(() => {
    if (searchParams.get('connected') === 'true') {
      toast.success('Gmail connected!');
      qc.invalidateQueries({ queryKey: ['gmail-status'] });
      qc.invalidateQueries({ queryKey: ['gmail-emails'] });
    }
  }, [searchParams, qc]);

  // Check connection status from DB (not local state)
  const { data: statusData, isLoading: checkingStatus } = useQuery({
    queryKey: ['gmail-status'],
    queryFn: () => api.get('/api/agents/gmail/status').then((r) => r.data),
    enabled: isPro,
    retry: false,
  });

  const isConnected = statusData?.connected === true;

  const { data: emailsData, isLoading: loadingEmails, refetch } = useQuery({
    queryKey: ['gmail-emails', searchQuery],
    queryFn: () => api.get(`/api/agents/gmail/emails?q=${encodeURIComponent(searchQuery)}`).then((r) => r.data),
    enabled: isPro && isConnected,
    retry: false,
  });

  const handleConnect = async () => {
    try {
      const res = await api.get('/api/agents/gmail/connect');
      window.location.href = res.data.url;
    } catch { toast.error('Failed to start Gmail authorization'); }
  };

  const handleDisconnect = async () => {
    await api.delete('/api/agents/gmail/disconnect');
    qc.invalidateQueries({ queryKey: ['gmail-status'] });
    qc.invalidateQueries({ queryKey: ['gmail-emails'] });
    setSelectedEmail(null);
    toast.success('Gmail disconnected');
  };

  const handleSelectEmail = async (email: Email) => {
    setLoadingEmail(true);
    try {
      const res = await api.get(`/api/agents/gmail/emails/${email.id}`);
      const raw = res.data.email as FullEmail;
      setSelectedEmail({ ...raw, body: cleanEmailBody(raw.body) });
    } catch { toast.error('Failed to load email'); }
    finally { setLoadingEmail(false); }
  };

  const handleSend = async () => {
    if (!input.trim() || streaming) return;
    const userMsg = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMsg }]);
    let reply = '';
    const emailContext = selectedEmail
      ? `Subject: ${selectedEmail.subject}\nFrom: ${selectedEmail.from}\nBody:\n${selectedEmail.body?.slice(0, 800)}`
      : '';
    await stream('/api/agents/gmail/chat', { message: userMsg, emailContext }, {
      onToken: (t) => { reply += t; },
      onDone: () => setMessages((prev) => [...prev, { role: 'assistant', content: reply }]),
      onError: (msg) => toast.error(msg),
    });
  };

  const handleSendEmail = async () => {
    if (!compose.to || !compose.subject || !compose.body) { toast.error('Fill all fields'); return; }
    await api.post('/api/agents/gmail/send', compose);
    toast.success('Email sent!');
    setComposeOpen(false);
    setCompose({ to: '', subject: '', body: '' });
  };

  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages]);

  if (!isPro) {
    return (
      <div className="max-w-2xl mx-auto text-center py-20">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 flex items-center justify-center mx-auto mb-4">
          <Mail size={32} className="text-red-400" />
        </div>
        <h1 className="text-2xl font-bold mb-2" style={{ color: 'var(--text-1)' }}>Gmail Agent</h1>
        <p className="mb-6" style={{ color: 'var(--text-2)' }}>Connect Gmail, read emails, draft replies, and automate your inbox with AI. Pro feature.</p>
        <Link href="/billing" className="btn-primary inline-flex items-center gap-2"><Lock size={14} /> Upgrade to Pro</Link>
      </div>
    );
  }

  if (checkingStatus) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 size={24} className="animate-spin text-primary" />
      </div>
    );
  }

  const emails: Email[] = emailsData?.emails || [];

  return (
    <div className="flex flex-col" style={{ height: 'calc(100vh - 5rem)' }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center">
            <Mail size={18} className="text-red-400" />
          </div>
          <div>
            <h1 className="text-base font-bold" style={{ color: 'var(--text-1)' }}>Gmail Agent</h1>
            <p className="text-xs" style={{ color: 'var(--text-3)' }}>
              {isConnected ? `${emails.length} emails loaded` : 'Not connected'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isConnected ? (
            <>
              <button onClick={() => setComposeOpen(true)} className="btn-primary text-xs flex items-center gap-1.5 px-3 py-1.5">
                <PenSquare size={12} /> Compose
              </button>
              <button onClick={() => refetch()} className="btn-ghost p-2 rounded-lg" aria-label="Refresh"><RefreshCw size={13} /></button>
              <button onClick={handleDisconnect} className="btn-secondary text-xs flex items-center gap-1.5 px-3 py-1.5">
                <Unlink size={12} /> Disconnect
              </button>
            </>
          ) : (
            <button onClick={handleConnect} className="btn-primary flex items-center gap-2 text-sm">
              <Mail size={14} /> Connect Gmail
            </button>
          )}
        </div>
      </div>

      {!isConnected ? (
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center glass-card p-10 max-w-md">
            <Mail size={48} className="mx-auto mb-4 text-red-400" />
            <h2 className="text-lg font-semibold mb-2" style={{ color: 'var(--text-1)' }}>Connect your Gmail</h2>
            <p className="text-sm mb-6" style={{ color: 'var(--text-2)' }}>Read emails, draft replies, summarize threads, and automate your inbox with AI.</p>
            <button onClick={handleConnect} className="btn-primary flex items-center gap-2 mx-auto">
              <Mail size={16} /> Authorize Gmail
            </button>
          </div>
        </div>
      ) : (
        <div className="flex-1 flex gap-3 min-h-0">
          {/* Resizable email list */}
          <div className="flex flex-col glass-card overflow-hidden shrink-0" style={{ width: panelWidth }}>
            <div className="p-2 border-b border-border">
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                className="input-field text-xs py-1.5" placeholder="Search emails..." />
            </div>
            <div className="flex-1 overflow-y-auto">
              {loadingEmails ? (
                <div className="flex items-center justify-center py-8"><Loader2 size={18} className="animate-spin text-primary" /></div>
              ) : emails.length === 0 ? (
                <div className="text-center py-8"><Inbox size={20} className="mx-auto mb-2" style={{ color: 'var(--text-3)' }} /><p className="text-xs" style={{ color: 'var(--text-3)' }}>No emails</p></div>
              ) : emails.map((email) => (
                <button key={email.id} onClick={() => handleSelectEmail(email)}
                  className={`w-full text-left p-3 border-b border-border hover:bg-border/30 transition-colors ${selectedEmail?.id === email.id ? 'bg-primary/5 border-l-2 border-l-primary' : ''}`}>
                  <p className="text-xs font-semibold truncate" style={{ color: 'var(--text-1)' }}>{email.subject || '(no subject)'}</p>
                  <p className="text-[10px] truncate mt-0.5" style={{ color: 'var(--text-3)' }}>{email.from?.split('<')[0].trim()}</p>
                  <p className="text-[10px] truncate mt-0.5" style={{ color: 'var(--text-3)' }}>{email.snippet}</p>
                </button>
              ))}
            </div>
            {/* Resize handle */}
            <div
              className="absolute top-0 right-0 w-1 h-full cursor-col-resize hover:bg-primary/30 transition-colors"
              onMouseDown={(e) => {
                const startX = e.clientX;
                const startW = panelWidth;
                const onMove = (ev: MouseEvent) => setPanelWidth(Math.max(200, Math.min(500, startW + ev.clientX - startX)));
                const onUp = () => { document.removeEventListener('mousemove', onMove); document.removeEventListener('mouseup', onUp); };
                document.addEventListener('mousemove', onMove);
                document.addEventListener('mouseup', onUp);
              }}
            />
          </div>

          {/* Right: email preview + chat */}
          <div className="flex-1 flex flex-col gap-3 min-w-0">
            {/* Email preview */}
            {selectedEmail && (
              <div className="glass-card p-4 shrink-0" style={{ maxHeight: '40%', overflowY: 'auto' }}>
                <div className="flex items-start justify-between mb-2">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm truncate" style={{ color: 'var(--text-1)' }}>{selectedEmail.subject}</p>
                    <p className="text-xs mt-0.5" style={{ color: 'var(--text-3)' }}>From: {selectedEmail.from}</p>
                  </div>
                  <div className="flex gap-1 shrink-0 ml-2">
                    <button onClick={() => setInput(`Write a professional reply to this email from ${selectedEmail.from.split('<')[0].trim()} about "${selectedEmail.subject}"`)}
                      className="btn-ghost p-1.5 rounded text-xs flex items-center gap-1" style={{ color: 'var(--text-2)' }}>
                      <Reply size={11} /> Reply with AI
                    </button>
                    <button onClick={() => setSelectedEmail(null)} className="btn-ghost p-1.5 rounded" aria-label="Close"><X size={12} /></button>
                  </div>
                </div>
                {loadingEmail ? (
                  <div className="flex items-center gap-2 py-2"><Loader2 size={14} className="animate-spin text-primary" /><span className="text-xs" style={{ color: 'var(--text-3)' }}>Loading...</span></div>
                ) : (
                  <p className="text-xs leading-relaxed whitespace-pre-wrap" style={{ color: 'var(--text-2)' }}>
                    {selectedEmail.body?.slice(0, 1000)}{selectedEmail.body?.length > 1000 ? '\n\n[truncated — ask AI to summarize]' : ''}
                  </p>
                )}
              </div>
            )}

            {/* Chat */}
            <div className="flex-1 flex flex-col glass-card overflow-hidden min-h-0">
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length === 0 && (
                  <div className="text-center py-6">
                    <Sparkles size={24} className="mx-auto mb-2 text-primary" />
                    <p className="text-sm font-medium mb-1" style={{ color: 'var(--text-2)' }}>Gmail AI Assistant</p>
                    <p className="text-xs mb-4" style={{ color: 'var(--text-3)' }}>
                      {selectedEmail ? 'Ask about this email or draft a reply' : 'Select an email or ask anything'}
                    </p>
                    <div className="flex flex-wrap gap-2 justify-center">
                      {['Summarize my inbox', 'Draft a follow-up email', 'Write a professional reply', 'Compose a meeting request'].map((s) => (
                        <button key={s} onClick={() => setInput(s)}
                          className="text-xs px-3 py-1.5 rounded-full border border-border hover:border-primary/50 hover:text-primary transition-all"
                          style={{ color: 'var(--text-2)' }}>{s}</button>
                      ))}
                    </div>
                  </div>
                )}
                {messages.map((msg, i) => (
                  <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }}
                    className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'user' ? 'bg-primary text-white rounded-br-sm' : 'rounded-bl-sm'}`}
                      style={msg.role === 'assistant' ? { background: 'var(--card)', color: 'var(--text-1)', border: '1px solid var(--border)' } : {}}>
                      {msg.role === 'user'
                        ? <p className="whitespace-pre-wrap leading-relaxed">{msg.content}</p>
                        : <MarkdownMessage content={msg.content} />
                      }
                    </div>
                  </motion.div>
                ))}
                {streaming && (
                  <div className="flex justify-start">
                    <div className="rounded-2xl rounded-bl-sm px-4 py-3" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                      <div className="flex gap-1">{[0,1,2].map((i) => <div key={i} className="w-1.5 h-1.5 rounded-full bg-primary animate-bounce" style={{ animationDelay: `${i*0.15}s` }} />)}</div>
                    </div>
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>
              <div className="p-3 border-t border-border">
                <div className="flex gap-2">
                  <input value={input} onChange={(e) => setInput(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                    className="input-field text-sm flex-1"
                    placeholder={selectedEmail ? 'Ask about this email...' : 'Ask about emails, draft a reply...'} />
                  <button onClick={handleSend} disabled={streaming || !input.trim()}
                    className="btn-primary px-4 flex items-center gap-1.5 shrink-0">
                    {streaming ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Compose modal */}
      {composeOpen && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="glass-card w-full max-w-lg p-6 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold" style={{ color: 'var(--text-1)' }}>Compose Email</h3>
              <button onClick={() => setComposeOpen(false)} className="btn-ghost p-1.5 rounded" aria-label="Close"><X size={16} /></button>
            </div>
            <input value={compose.to} onChange={(e) => setCompose({ ...compose, to: e.target.value })} className="input-field text-sm" placeholder="To: email@example.com" />
            <input value={compose.subject} onChange={(e) => setCompose({ ...compose, subject: e.target.value })} className="input-field text-sm" placeholder="Subject" />
            <textarea value={compose.body} onChange={(e) => setCompose({ ...compose, body: e.target.value })} className="input-field text-sm h-40 resize-none" placeholder="Email body..." />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setComposeOpen(false)} className="btn-secondary text-sm">Cancel</button>
              <button onClick={handleSendEmail} className="btn-primary text-sm flex items-center gap-2"><Send size={14} /> Send</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
