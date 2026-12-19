import React, { useState } from 'react';
import { Check, Copy, Download, FolderCode, FileCode2 } from 'lucide-react';
import { highlightLuauLines } from '@/src/lib/luauHighlighter';
import type { CodeBlockTheme, ScriptType } from '@/src/types/klyro';

interface ExtractedScriptMeta {
  name: string;
  scriptType: ScriptType;
  explorerPath: string;
}

interface MarkdownRendererProps {
  content: string;
  codeBlockTheme?: CodeBlockTheme;
  onOpenInWorkspace?: (script: {
    name: string;
    scriptType: ScriptType;
    explorerPath: string;
    code: string;
  }) => void;
}

function renderInline(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = [];
  // Match **bold**, *italic*, `code`, or [label](url)
  const regex = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[[^\]]+\]\([^)]+\))/g;
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let keyIdx = 0;

  while ((match = regex.exec(text)) !== null) {
    if (match.index > lastIndex) {
      parts.push(text.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('**') && token.endsWith('**')) {
      parts.push(
        <strong key={keyIdx++} className="font-semibold text-slate-900 dark:text-slate-50">
          {token.slice(2, -2)}
        </strong>
      );
    } else if (token.startsWith('*') && token.endsWith('*')) {
      parts.push(
        <em key={keyIdx++} className="italic text-slate-700 dark:text-slate-200">
          {token.slice(1, -1)}
        </em>
      );
    } else if (token.startsWith('`') && token.endsWith('`')) {
      parts.push(
        <code
          key={keyIdx++}
          className="px-1.5 py-0.5 mx-0.5 rounded-md bg-slate-200/80 dark:bg-white/[0.08] text-indigo-700 dark:text-indigo-300 font-mono text-[0.86em]"
        >
          {token.slice(1, -1)}
        </code>
      );
    } else if (token.startsWith('[')) {
      const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
      if (linkMatch) {
        const label = linkMatch[1];
        const rawUrl = linkMatch[2].trim();
        const isSafe = rawUrl.startsWith('https://') || rawUrl.startsWith('http://');
        if (isSafe) {
          parts.push(
            <a
              key={keyIdx++}
              href={rawUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-indigo-600 dark:text-indigo-400 underline underline-offset-2 hover:text-indigo-500"
            >
              {label}
            </a>
          );
        } else {
          parts.push(label);
        }
      }
    }
    lastIndex = regex.lastIndex;
  }

  if (lastIndex < text.length) {
    parts.push(text.slice(lastIndex));
  }

  return parts;
}

function extractScriptMetadata(precedingText: string): ExtractedScriptMeta {
  const tail = precedingText.slice(-700);
  const nameMatch = tail.match(/\*\*Script Name:\*\*\s*([^\n\r]+)/i);
  const typeMatch = tail.match(/\*\*Script Type:\*\*\s*([^\n\r]+)/i);
  const locMatch = tail.match(/\*\*Explorer Location:\*\*\s*([^\n\r]+)/i);

  let scriptType: ScriptType = 'Script';
  const rawType = (typeMatch?.[1] || '').toLowerCase();
  if (rawType.includes('local')) scriptType = 'LocalScript';
  else if (rawType.includes('module')) scriptType = 'ModuleScript';

  const cleanName = (nameMatch?.[1] || 'RobloxScript')
    .replace(/`/g, '')
    .replace(/\.(server|client)?\.lua(u)?$/i, '')
    .trim()
    .slice(0, 80);

  const cleanPath = (locMatch?.[1] || 'ServerScriptService')
    .replace(/`/g, '')
    .trim()
    .slice(0, 180);

  return {
    name: cleanName || 'RobloxScript',
    scriptType,
    explorerPath: cleanPath || 'ServerScriptService',
  };
}

function CodeBlockCard({
  code,
  lang,
  meta,
  theme,
  onOpenInWorkspace,
}: {
  code: string;
  lang: string;
  meta: ExtractedScriptMeta;
  theme: CodeBlockTheme;
  onOpenInWorkspace?: MarkdownRendererProps['onOpenInWorkspace'];
}) {
  const [copied, setCopied] = useState(false);
  const isLuau = !lang || lang === 'luau' || lang === 'lua';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard denial
    }
  };

  const handleDownload = () => {
    const ext = meta.scriptType === 'Script' ? '.server.luau' : meta.scriptType === 'LocalScript' ? '.client.luau' : '.luau';
    const filename = `${meta.name.replace(/[^a-zA-Z0-9_-]/g, '_')}${ext}`;
    const blob = new Blob([code], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const containerClasses =
    theme === 'midnight'
      ? 'bg-[#05060A] border-white/10'
      : theme === 'minimalist'
      ? 'bg-slate-900/95 dark:bg-[#11131B] border-slate-300/20 dark:border-white/10'
      : 'bg-[#0C0E14] border-white/10';

  return (
    <div className={`my-4 rounded-xl border overflow-hidden ${containerClasses}`}>
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-white/[0.07] bg-white/[0.02]">
        <div className="flex items-center gap-2 min-w-0">
          <FileCode2 className="w-4 h-4 text-indigo-400 shrink-0" />
          <div className="flex items-center gap-2 text-xs text-slate-300 truncate">
            <span className="font-semibold text-slate-100 truncate">
              {isLuau ? meta.name : lang.toUpperCase()}
            </span>
            {isLuau && (
              <>
                <span aria-hidden="true" className="text-slate-600">
                  ·
                </span>
                <span className="text-indigo-300 font-mono">{meta.scriptType}</span>
                <span aria-hidden="true" className="text-slate-600 hidden sm:inline">
                  ·
                </span>
                <span className="text-slate-400 font-mono truncate hidden sm:inline max-w-[260px]">
                  {meta.explorerPath}
                </span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {isLuau && onOpenInWorkspace && (
            <button
              type="button"
              onClick={() =>
                onOpenInWorkspace({
                  name: meta.name,
                  scriptType: meta.scriptType,
                  explorerPath: meta.explorerPath,
                  code,
                })
              }
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-indigo-300 hover:text-white hover:bg-indigo-500/20 transition-colors whitespace-nowrap shrink-0"
              title="Open in Script Workspace"
            >
              <FolderCode className="w-3.5 h-3.5" />
              <span>Workspace</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-medium text-slate-400 hover:text-slate-100 hover:bg-white/[0.06] transition-colors whitespace-nowrap shrink-0"
            title="Download .luau file"
          >
            <Download className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/[0.08] transition-colors whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto p-4 text-[13px] font-mono">
        {isLuau ? (
          <div className="min-w-max">{highlightLuauLines(code)}</div>
        ) : (
          <pre className="text-slate-200 leading-[1.6] whitespace-pre">{code}</pre>
        )}
      </div>
    </div>
  );
}

function renderProseSegment(
  segment: string,
  baseKey: string
): React.ReactNode {
  const lines = segment.split('\n');
  const elements: React.ReactNode[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      i++;
      continue;
    }

    // Headings
    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      const level = headingMatch[1].length;
      const text = headingMatch[2];
      const sizes: Record<number, string> = {
        1: 'text-xl font-bold mt-5 mb-2.5 text-slate-900 dark:text-slate-50',
        2: 'text-lg font-semibold mt-4 mb-2 text-slate-900 dark:text-slate-100',
        3: 'text-base font-semibold mt-3.5 mb-1.5 text-slate-900 dark:text-slate-100',
        4: 'text-sm font-semibold mt-3 mb-1 text-slate-800 dark:text-slate-200',
      };
      elements.push(
        <div key={`${baseKey}-h-${i}`} className={sizes[level] || sizes[3]}>
          {renderInline(text)}
        </div>
      );
      i++;
      continue;
    }

    // Markdown Table
    if (trimmed.startsWith('|') && i + 1 < lines.length && lines[i + 1].trim().includes('---')) {
      const headerCells = trimmed
        .split('|')
        .map((c) => c.trim())
        .filter(Boolean);
      const rows: string[][] = [];
      let r = i + 2;
      while (r < lines.length && lines[r].trim().startsWith('|')) {
        rows.push(
          lines[r]
            .trim()
            .split('|')
            .map((c) => c.trim())
            .filter(Boolean)
        );
        r++;
      }
      elements.push(
        <div key={`${baseKey}-tbl-${i}`} className="my-3 overflow-x-auto rounded-xl border border-slate-200 dark:border-white/10">
          <table className="w-full text-left text-sm border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-white/10 bg-slate-100/70 dark:bg-white/[0.03]">
                {headerCells.map((cell, ci) => (
                  <th key={ci} className="px-3.5 py-2 font-semibold text-slate-800 dark:text-slate-200">
                    {renderInline(cell)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row, ri) => (
                <tr key={ri} className="border-b last:border-b-0 border-slate-200/70 dark:border-white/[0.06]">
                  {row.map((cell, ci) => (
                    <td key={ci} className="px-3.5 py-2 text-slate-700 dark:text-slate-300">
                      {renderInline(cell)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
      i = r;
      continue;
    }

    // Blockquote (subtle hairline surface, no thick left bar)
    if (trimmed.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i++;
      }
      elements.push(
        <div
          key={`${baseKey}-q-${i}`}
          className="my-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-100/60 dark:bg-white/[0.03] text-sm text-slate-700 dark:text-slate-300"
        >
          {renderInline(quoteLines.join(' '))}
        </div>
      );
      continue;
    }

    // Unordered List
    if (/^[-*]\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i++;
      }
      elements.push(
        <ul key={`${baseKey}-ul-${i}`} className="my-2.5 pl-5 space-y-1.5 list-disc text-slate-700 dark:text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      );
      continue;
    }

    // Ordered List
    if (/^\d+\.\s+/.test(trimmed)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i++;
      }
      elements.push(
        <ol key={`${baseKey}-ol-${i}`} className="my-2.5 pl-5 space-y-1.5 list-decimal text-slate-700 dark:text-slate-200">
          {items.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ol>
      );
      continue;
    }

    // Regular paragraph (group contiguous non-special lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !/^(#{1,4})\s+/.test(lines[i].trim()) &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('|')
    ) {
      paraLines.push(lines[i].trim());
      i++;
    }

    elements.push(
      <p key={`${baseKey}-p-${i}`} className="my-2 leading-[1.65] text-slate-700 dark:text-slate-200">
        {renderInline(paraLines.join(' '))}
      </p>
    );
  }

  return elements;
}

export function MarkdownRenderer({
  content,
  codeBlockTheme = 'modern-dark',
  onOpenInWorkspace,
}: MarkdownRendererProps) {
  const blocks: React.ReactNode[] = [];
  const fenceRegex = /```([a-zA-Z0-9_-]*)\n([\s\S]*?)```/g;
  let lastIdx = 0;
  let match: RegExpExecArray | null;
  let blockKey = 0;

  while ((match = fenceRegex.exec(content)) !== null) {
    const proseBefore = content.slice(lastIdx, match.index);
    if (proseBefore.trim()) {
      blocks.push(
        <div key={`prose-${blockKey++}`}>{renderProseSegment(proseBefore, `p-${blockKey}`)}</div>
      );
    }

    const lang = (match[1] || 'luau').toLowerCase();
    const code = match[2].replace(/\n$/, '');
    const meta = extractScriptMetadata(proseBefore);

    blocks.push(
      <CodeBlockCard
        key={`code-${blockKey++}`}
        code={code}
        lang={lang}
        meta={meta}
        theme={codeBlockTheme}
        onOpenInWorkspace={onOpenInWorkspace}
      />
    );

    lastIdx = fenceRegex.lastIndex;
  }

  // Handle trailing unclosed code block during SSE streaming gracefully
  const remaining = content.slice(lastIdx);
  const openFenceIdx = remaining.indexOf('```');
  if (openFenceIdx !== -1) {
    const beforeOpen = remaining.slice(0, openFenceIdx);
    if (beforeOpen.trim()) {
      blocks.push(
        <div key={`prose-tail-${blockKey++}`}>{renderProseSegment(beforeOpen, `pt-${blockKey}`)}</div>
      );
    }
    const afterOpen = remaining.slice(openFenceIdx + 3);
    const newlineIdx = afterOpen.indexOf('\n');
    const lang = newlineIdx !== -1 ? afterOpen.slice(0, newlineIdx).trim().toLowerCase() : 'luau';
    const partialCode = newlineIdx !== -1 ? afterOpen.slice(newlineIdx + 1) : '';
    const meta = extractScriptMetadata(beforeOpen);

    blocks.push(
      <CodeBlockCard
        key={`code-stream-${blockKey++}`}
        code={partialCode}
        lang={lang}
        meta={meta}
        theme={codeBlockTheme}
        onOpenInWorkspace={onOpenInWorkspace}
      />
    );
  } else if (remaining.trim()) {
    blocks.push(
      <div key={`prose-end-${blockKey++}`}>{renderProseSegment(remaining, `pe-${blockKey}`)}</div>
    );
  }

  return <div className="text-[15px] space-y-1 break-words">{blocks}</div>;
}
