'use client';
import dynamic from 'next/dynamic';
import { usePreferencesStore } from '@/store/preferencesStore';

const MonacoEditor = dynamic(() => import('@monaco-editor/react'), { ssr: false });

interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  readOnly?: boolean;
  height?: string;
  className?: string;
  minimap?: boolean;
}

export function CodeEditor({
  value,
  onChange,
  language = 'javascript',
  readOnly = false,
  height = '400px',
  className,
  minimap = false,
}: CodeEditorProps) {
  const { editorFontSize, editorFontFamily } = usePreferencesStore();

  return (
    <div className={`rounded-lg overflow-hidden border border-border ${className || ''}`} style={{ height }}>
      <MonacoEditor
        height="100%"
        language={language}
        value={value}
        onChange={(v) => onChange?.(v || '')}
        theme="vs-dark"
        options={{
          readOnly,
          fontSize: editorFontSize,
          fontFamily: editorFontFamily,
          minimap: { enabled: minimap },
          scrollBeyondLastLine: false,
          wordWrap: 'on',
          lineNumbers: 'on',
          renderLineHighlight: 'line',
          padding: { top: 12, bottom: 12 },
          smoothScrolling: true,
          cursorBlinking: 'smooth',
          formatOnPaste: true,
          automaticLayout: true,
        }}
      />
    </div>
  );
}
