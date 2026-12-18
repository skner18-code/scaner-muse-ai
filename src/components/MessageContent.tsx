import React, { useState } from 'react';
import { Check, Copy, Download } from 'lucide-react';

interface MessageContentProps {
  text: string;
}

type Segment =
  | { type: 'text'; content: string }
  | { type: 'code'; language: string; content: string };

function parseSegments(raw: string): Segment[] {
  const segments: Segment[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = fenceRegex.exec(raw)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        type: 'text',
        content: raw.slice(lastIndex, match.index),
      });
    }
    segments.push({
      type: 'code',
      language: match[1] || 'texto',
      content: match[2].replace(/\n$/, ''),
    });
    lastIndex = fenceRegex.lastIndex;
  }

  if (lastIndex < raw.length) {
    segments.push({
      type: 'text',
      content: raw.slice(lastIndex),
    });
  }

  return segments;
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const parts = line.split(/(`[^`]+`|\*\*[^*]+\*\*)/g);
  return parts.map((part, idx) => {
    if (part.startsWith('`') && part.endsWith('`') && part.length >= 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono text-[0.85em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
      return (
        <strong key={idx} className="font-semibold text-slate-900 dark:text-slate-100">
          {part.slice(2, -2)}
        </strong>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function TextBlock({ content }: { content: string }) {
  const lines = content.split('\n');
  return (
    <div className="space-y-2 text-[15px] leading-[1.65] text-slate-700 dark:text-slate-300">
      {lines.map((line, idx) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return <div key={idx} className="h-1" />;
        }
        if (trimmed.startsWith('### ')) {
          return (
            <h4
              key={idx}
              className="text-base font-semibold text-slate-900 dark:text-slate-100 pt-2"
            >
              {renderInlineFormatting(trimmed.slice(4))}
            </h4>
          );
        }
        if (trimmed.startsWith('## ')) {
          return (
            <h3
              key={idx}
              className="text-lg font-semibold text-slate-900 dark:text-slate-100 pt-2"
            >
              {renderInlineFormatting(trimmed.slice(3))}
            </h3>
          );
        }
        if (trimmed.startsWith('# ')) {
          return (
            <h2
              key={idx}
              className="text-xl font-semibold text-slate-900 dark:text-slate-100 pt-2"
            >
              {renderInlineFormatting(trimmed.slice(2))}
            </h2>
          );
        }
        if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="mt-2.5 h-1.5 w-1.5 rounded-full bg-slate-400 dark:bg-slate-500 shrink-0" />
              <span className="flex-1">{renderInlineFormatting(trimmed.slice(2))}</span>
            </div>
          );
        }
        const numberedMatch = /^(\d+)\.\s+(.*)$/.exec(trimmed);
        if (numberedMatch) {
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1">
              <span className="font-mono text-xs font-medium text-slate-500 dark:text-slate-400 mt-1 tabular-nums shrink-0">
                {numberedMatch[1]}.
              </span>
              <span className="flex-1">{renderInlineFormatting(numberedMatch[2])}</span>
            </div>
          );
        }
        return <p key={idx}>{renderInlineFormatting(line)}</p>;
      })}
    </div>
  );
}

function formatLanguageLabel(rawLang: string): string {
  const key = rawLang.trim().toLowerCase();
  const labelMap: Record<string, string> = {
    json: 'JSON',
    txt: 'TXT',
    text: 'TXT',
    texto: 'TXT',
    js: 'JavaScript',
    javascript: 'JavaScript',
    jsx: 'JavaScript (JSX)',
    ts: 'TypeScript',
    typescript: 'TypeScript',
    tsx: 'TypeScript (TSX)',
    py: 'Python',
    python: 'Python',
    html: 'HTML',
    htm: 'HTML',
    css: 'CSS',
    md: 'Markdown',
    bash: 'Bash',
    sh: 'Shell',
    sql: 'SQL',
  };
  return labelMap[key] || (rawLang ? rawLang.toUpperCase() : 'TXT');
}

function CodeBlock({ language, content }: { language: string; content: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = content;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand('copy');
        setCopied(true);
        setTimeout(() => setCopied(false), 1800);
      } finally {
        document.body.removeChild(textarea);
      }
    }
  };

  const handleDownload = () => {
    const extMap: Record<string, string> = {
      typescript: 'ts',
      ts: 'ts',
      tsx: 'tsx',
      javascript: 'js',
      js: 'js',
      jsx: 'jsx',
      json: 'json',
      css: 'css',
      html: 'html',
      htm: 'html',
      python: 'py',
      py: 'py',
      bash: 'sh',
      sh: 'sh',
      md: 'md',
      markdown: 'md',
      sql: 'sql',
      txt: 'txt',
      text: 'txt',
      texto: 'txt',
    };
    const ext = extMap[language.trim().toLowerCase()] || 'txt';
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `scaner-muse-codigo.${ext}`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="my-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-950 text-slate-100 overflow-hidden">
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-800 bg-slate-900/90 text-xs text-slate-300">
        <span className="font-mono font-semibold text-emerald-300">
          {formatLanguageLabel(language)}
        </span>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Descargar</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copiado' : 'Copiar'}</span>
          </button>
        </div>
      </div>
      <pre className="p-4 overflow-x-auto text-[13px] leading-relaxed font-mono text-slate-100">
        <code>{content}</code>
      </pre>
    </div>
  );
}

export function MessageContent({ text }: MessageContentProps) {
  const segments = parseSegments(text);
  return (
    <div className="space-y-2">
      {segments.map((seg, i) =>
        seg.type === 'code' ? (
          <CodeBlock key={i} language={seg.language} content={seg.content} />
        ) : (
          <TextBlock key={i} content={seg.content} />
        )
      )}
    </div>
  );
}
