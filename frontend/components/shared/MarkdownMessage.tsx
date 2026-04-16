'use client';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { CopyButton } from './CopyButton';

interface Props {
  content: string;
  className?: string;
}

export function MarkdownMessage({ content, className }: Props) {
  return (
    <div className={`markdown-body text-sm leading-relaxed ${className || ''}`}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          // Code blocks
          code({ node, className, children, ...props }) {
            const isInline = !className;
            const code = String(children).replace(/\n$/, '');
            if (isInline) {
              return (
                <code className="px-1.5 py-0.5 rounded text-xs font-mono"
                  style={{ background: 'var(--bg-secondary)', color: 'var(--primary)', border: '1px solid var(--border)' }}
                  {...props}>
                  {children}
                </code>
              );
            }
            return (
              <div className="relative my-3 rounded-lg overflow-hidden" style={{ background: 'var(--bg-secondary)', border: '1px solid var(--border)' }}>
                <div className="flex items-center justify-between px-3 py-1.5" style={{ borderBottom: '1px solid var(--border)' }}>
                  <span className="text-[10px] font-mono" style={{ color: 'var(--text-3)' }}>
                    {className?.replace('language-', '') || 'code'}
                  </span>
                  <CopyButton text={code} />
                </div>
                <pre className="p-3 overflow-x-auto text-xs font-mono" style={{ color: 'var(--text-1)', margin: 0 }}>
                  <code>{children}</code>
                </pre>
              </div>
            );
          },
          // Paragraphs
          p({ children }) {
            return <p className="mb-2 last:mb-0" style={{ color: 'var(--text-1)' }}>{children}</p>;
          },
          // Bold
          strong({ children }) {
            return <strong className="font-semibold" style={{ color: 'var(--text-1)' }}>{children}</strong>;
          },
          // Lists
          ul({ children }) {
            return <ul className="mb-2 pl-4 space-y-1 list-disc" style={{ color: 'var(--text-1)' }}>{children}</ul>;
          },
          ol({ children }) {
            return <ol className="mb-2 pl-4 space-y-1 list-decimal" style={{ color: 'var(--text-1)' }}>{children}</ol>;
          },
          li({ children }) {
            return <li style={{ color: 'var(--text-1)' }}>{children}</li>;
          },
          // Headings
          h1({ children }) { return <h1 className="text-base font-bold mb-2 mt-3" style={{ color: 'var(--text-1)' }}>{children}</h1>; },
          h2({ children }) { return <h2 className="text-sm font-bold mb-2 mt-3" style={{ color: 'var(--text-1)' }}>{children}</h2>; },
          h3({ children }) { return <h3 className="text-sm font-semibold mb-1 mt-2" style={{ color: 'var(--text-1)' }}>{children}</h3>; },
          // Blockquote
          blockquote({ children }) {
            return (
              <blockquote className="pl-3 my-2 italic" style={{ borderLeft: '3px solid var(--primary)', color: 'var(--text-2)' }}>
                {children}
              </blockquote>
            );
          },
          // Links
          a({ href, children }) {
            return <a href={href} target="_blank" rel="noopener noreferrer" className="underline hover:opacity-80" style={{ color: 'var(--primary)' }}>{children}</a>;
          },
          // Horizontal rule
          hr() { return <hr className="my-3" style={{ borderColor: 'var(--border)' }} />; },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
