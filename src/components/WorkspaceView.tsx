import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from 'react';
import {
  Plus,
  X,
  Copy,
  Check,
  Download,
  Wand2,
  BookOpen,
  Wrench,
  FileCode2,
  AlertCircle,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { highlightLuauLines } from '@/src/lib/luauHighlighter';
import { MarkdownRenderer } from '@/src/components/MarkdownRenderer';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { ScriptType } from '@/src/types/klyro';

interface WorkspaceViewProps {
  activeScriptId: string | null;
  onSelectScriptId: (id: string | null) => void;
}

export function WorkspaceView({ activeScriptId, onSelectScriptId }: WorkspaceViewProps) {
  const { scripts, settings, getIdToken, createScript, updateScript, deleteScript } =
    useKlyroStore();

  const activeScript = useMemo(() => {
    if (scripts.length === 0) return null;
    return scripts.find((s) => s.id === activeScriptId) || scripts[0];
  }, [scripts, activeScriptId]);

  const [draftName, setDraftName] = useState('');
  const [draftType, setDraftType] = useState<ScriptType>('Script');
  const [draftPath, setDraftPath] = useState('');
  const [draftCode, setDraftCode] = useState('');
  const [dirty, setDirty] = useState(false);
  const [copied, setCopied] = useState(false);

  // Selection & AI assist state
  const [selectedCode, setSelectedCode] = useState('');
  const [modifyPrompt, setModifyPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiResult, setAiResult] = useState<{
    action: string;
    summary: string;
    explanation: string;
    updatedCode: string;
  } | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const highlightRef = useRef<HTMLDivElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const saveTimerRef = useRef<number | null>(null);

  // Sync draft when switching active tab
  useEffect(() => {
    if (!activeScript) {
      setDraftName('');
      setDraftCode('');
      setDraftPath('');
      setDirty(false);
      return;
    }
    setDraftName(activeScript.name);
    setDraftType(activeScript.scriptType);
    setDraftPath(activeScript.explorerPath);
    setDraftCode(activeScript.code);
    setDirty(false);
    setSelectedCode('');
    setAiResult(null);
    setAiError(null);
  }, [activeScript?.id]);

  // Debounced auto-save to Firestore (1.2s)
  useEffect(() => {
    if (!dirty || !activeScript) return;
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(() => {
      void updateScript(activeScript.id, {
        name: draftName,
        scriptType: draftType,
        explorerPath: draftPath,
        code: draftCode,
      }).then(() => setDirty(false));
    }, 1200);

    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [dirty, activeScript, draftName, draftType, draftPath, draftCode, updateScript]);

  const handleSyncScroll = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    if (highlightRef.current) {
      highlightRef.current.scrollTop = ta.scrollTop;
      highlightRef.current.scrollLeft = ta.scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = ta.scrollTop;
    }
  };

  const handleUpdateSelection = () => {
    const ta = textareaRef.current;
    if (!ta) return;
    const start = ta.selectionStart;
    const end = ta.selectionEnd;
    if (end > start) {
      setSelectedCode(draftCode.slice(start, end));
    } else {
      setSelectedCode('');
    }
  };

  const handleEditorKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const ta = e.currentTarget;
      const start = ta.selectionStart;
      const end = ta.selectionEnd;
      const next = draftCode.slice(0, start) + '\t' + draftCode.slice(end);
      setDraftCode(next);
      setDirty(true);
      requestAnimationFrame(() => {
        ta.selectionStart = ta.selectionEnd = start + 1;
      });
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(draftCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!activeScript) return;
    const ext =
      draftType === 'Script'
        ? '.server.luau'
        : draftType === 'LocalScript'
        ? '.client.luau'
        : '.luau';
    const blob = new Blob([draftCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(draftName || 'Script').replace(/[^a-zA-Z0-9_-]/g, '_')}${ext}`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const runAssist = async (action: 'explain' | 'fix' | 'modify') => {
    if (!activeScript) return;
    if (action === 'modify' && !modifyPrompt.trim()) {
      setAiError('Describe how you want Klyro to modify the code.');
      return;
    }
    setAiLoading(true);
    setAiError(null);
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/workspace/assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          action,
          code: draftCode,
          selectedCode: selectedCode.trim() ? selectedCode : undefined,
          scriptName: draftName,
          scriptType: draftType,
          explorerPath: draftPath,
          prompt: modifyPrompt.trim(),
          settings,
        }),
      });
      const data = await resp.json();
      if (!resp.ok) throw new Error(data.error || 'Workspace request failed');
      setAiResult({
        action,
        summary: data.summary,
        explanation: data.explanation,
        updatedCode: data.updatedCode,
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Failed to analyze script.');
    } finally {
      setAiLoading(false);
    }
  };

  const handleApplyAiCode = async () => {
    if (!aiResult?.updatedCode || !activeScript) return;
    setDraftCode(aiResult.updatedCode);
    setDirty(true);
    await updateScript(activeScript.id, { code: aiResult.updatedCode });
    setDirty(false);
  };

  const handleNewScript = async (preset?: ScriptType) => {
    const created = await createScript(
      preset
        ? {
            name:
              preset === 'LocalScript'
                ? 'ClientController'
                : preset === 'ModuleScript'
                ? 'UtilityModule'
                : 'GameServer',
            scriptType: preset,
          }
        : undefined
    );
    onSelectScriptId(created.id);
  };

  const lineCount = Math.max(1, draftCode.split('\n').length);

  if (scripts.length === 0) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-lg w-full rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111218] p-8 text-center space-y-5">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/12 text-indigo-400 flex items-center justify-center mx-auto">
            <FileCode2 className="w-6 h-6" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
              Script Workspace
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
              Create multi-tab Roblox Luau scripts with syntax highlighting, or click &ldquo;Workspace&rdquo; on any generated script in Chat to edit it here.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => void handleNewScript('Script')}
              className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
            >
              + New Server Script
            </button>
            <button
              type="button"
              onClick={() => void handleNewScript('LocalScript')}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
            >
              + New LocalScript
            </button>
            <button
              type="button"
              onClick={() => void handleNewScript('ModuleScript')}
              className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
            >
              + New ModuleScript
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col overflow-hidden">
      {/* Multi-Script Tab Bar */}
      <div className="flex items-center gap-1 px-3 pt-2.5 pb-0 border-b border-slate-200 dark:border-white/[0.08] bg-slate-100/70 dark:bg-[#0B0C11] overflow-x-auto">
        {scripts.map((sc) => {
          const isActive = activeScript?.id === sc.id;
          return (
            <div
              key={sc.id}
              onClick={() => onSelectScriptId(sc.id)}
              className={`group flex items-center gap-2 px-3 py-2 rounded-t-xl text-xs font-medium border-t border-x transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white dark:bg-[#111218] border-slate-200 dark:border-white/10 text-slate-900 dark:text-white'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <FileCode2 className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
              <span className="max-w-[140px] truncate">
                {sc.id === activeScript?.id ? draftName || sc.name : sc.name}
              </span>
              <span className="text-[10px] font-mono text-slate-400">
                {sc.scriptType === 'Script'
                  ? '.server'
                  : sc.scriptType === 'LocalScript'
                  ? '.client'
                  : '.module'}
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  void deleteScript(sc.id);
                }}
                className="p-0.5 rounded opacity-60 hover:opacity-100 hover:bg-rose-500/15 hover:text-rose-400"
                title="Close and delete script tab"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          );
        })}

        <button
          type="button"
          onClick={() => void handleNewScript()}
          className="inline-flex items-center gap-1 px-2.5 py-1.5 mb-1 ml-1 rounded-lg text-xs font-medium text-indigo-500 dark:text-indigo-400 hover:bg-indigo-500/10 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>New Script</span>
        </button>
      </div>

      {/* Metadata & Action Bar */}
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5 min-w-0">
          <input
            type="text"
            value={draftName}
            onChange={(e) => {
              setDraftName(e.target.value);
              setDirty(true);
            }}
            placeholder="ScriptName"
            className="px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white w-40 focus:outline-none focus:border-indigo-500"
          />
          <select
            value={draftType}
            onChange={(e) => {
              setDraftType(e.target.value as ScriptType);
              setDirty(true);
            }}
            className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
          >
            <option value="Script">Script</option>
            <option value="LocalScript">LocalScript</option>
            <option value="ModuleScript">ModuleScript</option>
          </select>
          <input
            type="text"
            value={draftPath}
            onChange={(e) => {
              setDraftPath(e.target.value);
              setDirty(true);
            }}
            placeholder="ServerScriptService/Systems"
            className="px-2.5 py-1 rounded-lg text-xs font-mono bg-slate-100 dark:bg-white/[0.05] border border-slate-200 dark:border-white/10 text-slate-600 dark:text-slate-300 w-56 focus:outline-none focus:border-indigo-500"
          />
          <span className="text-[11px] text-slate-400">
            {dirty ? 'Saving...' : 'Saved'}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-400" />
                <span className="text-emerald-400">Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Code</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download .luau</span>
          </button>
        </div>
      </div>

      {/* Main Split: Code Editor + Klyro AI Assistant */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-0">
        {/* Editor Pane */}
        <div className="lg:col-span-7 xl:col-span-8 flex min-h-0 bg-[#0C0E14] text-slate-100 border-b lg:border-b-0 lg:border-r border-slate-200 dark:border-white/[0.08]">
          {/* Line Numbers Gutter */}
          <div
            ref={gutterRef}
            className="w-12 py-4 pr-3 text-right font-mono text-[13px] leading-[1.6] text-slate-600 select-none overflow-hidden border-r border-white/[0.06] tabular-nums shrink-0"
          >
            {Array.from({ length: lineCount }, (_, idx) => (
              <div key={idx} className="min-h-[1.6em]">
                {idx + 1}
              </div>
            ))}
          </div>

          {/* Synchronized Syntax Overlay + Textarea */}
          <div className="relative flex-1 min-w-0 overflow-hidden">
            <div
              ref={highlightRef}
              aria-hidden="true"
              className="absolute inset-0 p-4 font-mono text-[13px] overflow-hidden pointer-events-none whitespace-pre"
            >
              {highlightLuauLines(draftCode)}
            </div>
            <textarea
              ref={textareaRef}
              value={draftCode}
              onChange={(e) => {
                setDraftCode(e.target.value);
                setDirty(true);
              }}
              onScroll={handleSyncScroll}
              onSelect={handleUpdateSelection}
              onKeyUp={handleUpdateSelection}
              onMouseUp={handleUpdateSelection}
              onKeyDown={handleEditorKeyDown}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              className="relative z-10 w-full h-full p-4 bg-transparent text-transparent caret-indigo-400 font-mono text-[13px] leading-[1.6] resize-none focus:outline-none overflow-auto whitespace-pre selection:bg-indigo-500/30"
            />
          </div>
        </div>

        {/* Klyro Workspace Assistant Pane */}
        <div className="lg:col-span-5 xl:col-span-4 flex flex-col min-h-0 bg-slate-50 dark:bg-[#0E1017]">
          <div className="px-4 py-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-indigo-400" />
              <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                Klyro Script Assistant
              </h2>
            </div>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {selectedCode.trim()
                ? `Selection (${selectedCode.split('\n').length} lines)`
                : 'Entire script'}
            </span>
          </div>

          <div className="p-4 space-y-3 border-b border-slate-200 dark:border-white/[0.08]">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAssist('explain')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141722] hover:border-indigo-500/40 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <BookOpen className="w-3.5 h-3.5 text-blue-400" />
                <span>Explain {selectedCode.trim() ? 'Selection' : 'Script'}</span>
              </button>
              <button
                type="button"
                disabled={aiLoading}
                onClick={() => void runAssist('fix')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141722] hover:border-indigo-500/40 text-xs font-medium text-slate-800 dark:text-slate-200 transition-colors cursor-pointer disabled:opacity-50"
              >
                <Wrench className="w-3.5 h-3.5 text-rose-400" />
                <span>Fix {selectedCode.trim() ? 'Selection' : 'Script'}</span>
              </button>
            </div>

            <div className="space-y-2">
              <textarea
                value={modifyPrompt}
                onChange={(e) => setModifyPrompt(e.target.value)}
                rows={2}
                placeholder={
                  selectedCode.trim()
                    ? 'Ask Klyro how to modify the selected code...'
                    : 'Ask Klyro to modify or add a feature to this script...'
                }
                className="w-full px-3 py-2 rounded-xl text-xs bg-white dark:bg-[#141722] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500 resize-none"
              />
              <button
                type="button"
                disabled={aiLoading || !modifyPrompt.trim()}
                onClick={() => void runAssist('modify')}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-45 text-white text-xs font-medium transition-colors cursor-pointer"
              >
                <Wand2 className="w-3.5 h-3.5" />
                <span>
                  {aiLoading
                    ? 'Analyzing Luau...'
                    : `Modify ${selectedCode.trim() ? 'Selected Code' : 'Script'}`}
                </span>
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            {aiError && (
              <div className="flex items-start gap-2 p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{aiError}</span>
              </div>
            )}

            {aiLoading ? (
              <div className="space-y-2.5">
                <div className="h-4 w-2/3 rounded bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
                <div className="h-24 rounded-xl bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
              </div>
            ) : aiResult ? (
              <div className="space-y-4 animate-klyro-in">
                <div className="p-3.5 rounded-xl border border-indigo-500/25 bg-indigo-500/8 space-y-1.5">
                  <div className="text-xs font-semibold text-indigo-500 dark:text-indigo-300">
                    {aiResult.summary}
                  </div>
                </div>

                <div className="text-sm">
                  <MarkdownRenderer
                    content={aiResult.explanation}
                    codeBlockTheme={settings.codeBlockTheme}
                  />
                </div>

                {aiResult.action !== 'explain' &&
                  aiResult.updatedCode &&
                  aiResult.updatedCode !== draftCode && (
                    <div className="pt-2 border-t border-slate-200 dark:border-white/[0.08] space-y-2">
                      <button
                        type="button"
                        onClick={() => void handleApplyAiCode()}
                        className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <span>Apply Changes to Editor</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
              </div>
            ) : (
              <div className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed space-y-2">
                <p>
                  Highlight any lines in the Luau editor to target your request, or run an action across the entire script.
                </p>
                <p>
                  Klyro preserves unrelated working code and lets you review explanations before applying changes.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
