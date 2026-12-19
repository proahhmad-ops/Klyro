import {
  useEffect,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type KeyboardEvent,
} from 'react';
import {
  Send,
  Square,
  Paperclip,
  Copy,
  Check,
  RotateCcw,
  Pencil,
  ChevronDown,
  Brain,
  FileCode2,
  Image as ImageIcon,
  X,
  AlertCircle,
} from 'lucide-react';
import {
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/src/lib/firebase';
import { AgentIcon, getAccentClasses } from '@/src/components/KlyroLogo';
import { MarkdownRenderer } from '@/src/components/MarkdownRenderer';
import { PREBUILT_AGENTS } from '@/src/data/prebuiltAgents';
import { timestampToMillis, useKlyroStore } from '@/src/hooks/useKlyroStore';
import type {
  AttachmentItem,
  ChatMessage,
  KlyroAgent,
  MemoryCategory,
  ScriptType,
} from '@/src/types/klyro';

interface ChatViewProps {
  activeChatId: string | null;
  selectedAgentId: string;
  onSelectChatId: (chatId: string) => void;
  onSelectAgentId: (agentId: string) => void;
  onOpenInWorkspace: (script: {
    name: string;
    scriptType: ScriptType;
    explorerPath: string;
    code: string;
  }) => void;
  queuedPrompt: { text: string; agentId?: string } | null;
  onConsumeQueuedPrompt: () => void;
}

function makeMsgId(): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
      : Math.random().toString(36).slice(2, 12);
  return `msg_${Date.now()}_${rand}`;
}

export function ChatView({
  activeChatId,
  selectedAgentId,
  onSelectChatId,
  onSelectAgentId,
  onOpenInWorkspace,
  queuedPrompt,
  onConsumeQueuedPrompt,
}: ChatViewProps) {
  const {
    authReady,
    user,
    settings,
    chats,
    allAgents,
    memories,
    getIdToken,
    createChat,
    updateChatMeta,
    updateSettings,
    addMemory,
  } = useKlyroStore();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<AttachmentItem[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingMsgId, setEditingMsgId] = useState<string | null>(null);
  const [editingText, setEditingText] = useState('');
  const [agentMenuOpen, setAgentMenuOpen] = useState(false);
  const [draggingOver, setDraggingOver] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const currentChat = chats.find((c) => c.id === activeChatId) || null;
  const activeAgent: KlyroAgent =
    allAgents.find((a) => a.id === (currentChat?.agentId || selectedAgentId)) ||
    PREBUILT_AGENTS[0];
  const accent = getAccentClasses(activeAgent.accentColor);

  // Load messages for activeChatId
  useEffect(() => {
    if (!authReady || !user?.uid || !activeChatId) {
      setMessages([]);
      setLoadingMessages(false);
      return;
    }

    setLoadingMessages(true);
    const path = `chats/${activeChatId}/messages`;
    const q = query(
      collection(db, 'chats', activeChatId, 'messages'),
      where('ownerId', '==', user.uid),
      limit(200)
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as ChatMessage)
          .sort((a, b) => timestampToMillis(a.createdAt) - timestampToMillis(b.createdAt));
        setMessages(list);
        setLoadingMessages(false);
      },
      (err) => {
        setLoadingMessages(false);
        handleFirestoreError(err, OperationType.LIST, path);
      }
    );

    return () => unsub();
  }, [authReady, user?.uid, activeChatId]);

  // Auto-scroll
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, streamingText]);

  // Handle queued prompt from Explore / Tutorials
  useEffect(() => {
    if (queuedPrompt && queuedPrompt.text && !streaming) {
      const targetAgent =
        (queuedPrompt.agentId && allAgents.find((a) => a.id === queuedPrompt.agentId)) ||
        activeAgent;
      if (queuedPrompt.agentId) onSelectAgentId(queuedPrompt.agentId);
      const text = queuedPrompt.text;
      onConsumeQueuedPrompt();
      void sendPrompt(text, [], undefined, targetAgent);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  const handleFilesSelected = async (files: FileList | File[]) => {
    const fileList = Array.from(files);
    if (!fileList.length) return;
    const next: AttachmentItem[] = [...attachments];

    for (const file of fileList) {
      if (next.length >= 5) break;
      if (file.type.startsWith('image/')) {
        if (file.size > 2.5 * 1024 * 1024) {
          setErrorMsg(`Image "${file.name}" exceeds 2.5 MB limit.`);
          continue;
        }
        const dataUrl = await new Promise<string>((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ''));
          reader.onerror = () => reject(new Error('Failed to read image'));
          reader.readAsDataURL(file);
        });
        next.push({
          name: file.name.slice(0, 80),
          type: 'image',
          mimeType: file.type,
          content: dataUrl,
          size: file.size,
        });
      } else {
        const text = await file.text();
        next.push({
          name: file.name.slice(0, 80),
          type: 'text',
          mimeType: file.type || 'text/plain',
          content: text.slice(0, 25000),
          size: file.size,
        });
      }
    }
    setAttachments(next);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) {
      void handleFilesSelected(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDraggingOver(false);
    if (e.dataTransfer.files?.length) {
      void handleFilesSelected(e.dataTransfer.files);
    }
  };

  const runMemoryExtraction = async (
    userText: string,
    assistantText: string,
    chatId: string
  ) => {
    if (!settings.memoryEnabled || !settings.autoExtractMemory) return;
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/memory/extract', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          userMessage: userText,
          assistantMessage: assistantText,
          existingMemories: memories.map((m) => ({
            category: m.category,
            title: m.title,
            content: m.content,
          })),
        }),
      });
      if (!resp.ok) return;
      const data = (await resp.json()) as {
        shouldSave?: boolean;
        memories?: Array<{ category: MemoryCategory; title: string; content: string }>;
      };
      if (data.shouldSave && data.memories?.length) {
        for (const mem of data.memories) {
          await addMemory(mem.category, mem.title, mem.content, chatId);
        }
      }
    } catch {
      // silent background optimization
    }
  };

  const sendPrompt = async (
    promptText: string,
    promptAttachments: AttachmentItem[] = [],
    overrideHistory?: ChatMessage[],
    overrideAgent?: KlyroAgent
  ) => {
    if (!user?.uid) return;
    const cleanText = promptText.trim();
    if (!cleanText && promptAttachments.length === 0) return;

    setErrorMsg(null);
    const agentToUse = overrideAgent || activeAgent;
    let resolvedChatId: string;
    let existingCount = messages.length;

    if (!activeChatId) {
      const title = cleanText.slice(0, 64) || 'Uploaded Script Review';
      const created = await createChat(agentToUse, title);
      resolvedChatId = created.id;
      onSelectChatId(created.id);
      existingCount = 0;
    } else {
      resolvedChatId = activeChatId;
    }
    const targetChatId: string = resolvedChatId;

    const userMsgId = makeMsgId();
    const userMsg: ChatMessage = {
      id: userMsgId,
      chatId: targetChatId,
      ownerId: user.uid,
      role: 'user',
      content: cleanText,
      agentId: agentToUse.id,
      attachments: promptAttachments.map((a) => ({
        ...a,
        content: a.type === 'image' ? a.content.slice(0, 500) : a.content.slice(0, 20000),
      })),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'chats', targetChatId, 'messages', userMsgId), userMsg);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `chats/${targetChatId}/messages/${userMsgId}`);
    }

    const baseHistory = overrideHistory ?? messages;
    const historyForApi = [
      ...baseHistory.map((m) => ({
        role: m.role,
        content: m.content,
        attachments: m.attachments,
      })),
      {
        role: 'user' as const,
        content: cleanText,
        attachments: promptAttachments,
      },
    ];

    setStreaming(true);
    setStreamingText('');
    const controller = new AbortController();
    abortRef.current = controller;

    let accumulated = '';
    try {
      const token = await getIdToken();
      const resp = await fetch('/api/chat/stream', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          messages: historyForApi,
          agent: {
            id: agentToUse.id,
            name: agentToUse.name,
            specialization: agentToUse.specialization,
            personality: agentToUse.personality,
            instructions: agentToUse.instructions,
            knowledgeFiles: agentToUse.knowledgeFiles,
          },
          settings,
          memories: settings.memoryEnabled
            ? memories.map((m) => ({
                category: m.category,
                title: m.title,
                content: m.content,
              }))
            : [],
          attachments: promptAttachments,
        }),
      });

      if (!resp.ok || !resp.body) {
        const errBody = await resp.json().catch(() => ({ error: 'Failed to reach Klyro AI.' }));
        throw new Error(errBody.error || `Request failed (${resp.status})`);
      }

      const reader = resp.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const events = buffer.split('\n\n');
        buffer = events.pop() || '';

        for (const evt of events) {
          const line = evt.trim();
          if (!line.startsWith('data:')) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          const payload = JSON.parse(jsonStr) as {
            type: 'delta' | 'done' | 'error';
            text?: string;
            error?: string;
          };
          if (payload.type === 'delta' && payload.text) {
            accumulated += payload.text;
            setStreamingText(accumulated);
          } else if (payload.type === 'error') {
            throw new Error(payload.error || 'Generation interrupted');
          }
        }
      }
    } catch (err) {
      if ((err as Error).name !== 'AbortError') {
        setErrorMsg(err instanceof Error ? err.message : 'Something went wrong generating a response.');
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }

    if (accumulated.trim()) {
      const assistantId = makeMsgId();
      const assistantMsg: ChatMessage = {
        id: assistantId,
        chatId: targetChatId,
        ownerId: user.uid,
        role: 'assistant',
        content: accumulated,
        agentId: agentToUse.id,
        attachments: [],
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'chats', targetChatId, 'messages', assistantId), assistantMsg);
        const isFirstTurn = existingCount === 0;
        await updateChatMeta(targetChatId, {
          ...(isFirstTurn ? { title: (cleanText || 'Roblox Script').slice(0, 64) } : {}),
          lastMessagePreview: accumulated.replace(/[#*`]/g, '').slice(0, 120),
          messageCount: existingCount + 2,
        });
      } catch (err) {
        handleFirestoreError(
          err,
          OperationType.CREATE,
          `chats/${targetChatId}/messages/${assistantId}`
        );
      }

      setStreamingText('');
      void runMemoryExtraction(cleanText, accumulated, targetChatId);
    } else {
      setStreamingText('');
    }
  };

  const handleSubmit = async () => {
    if (streaming) return;
    const textToSend = input;
    const filesToSend = attachments;
    setInput('');
    setAttachments([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = 'auto';
    }
    await sendPrompt(textToSend, filesToSend);
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (settings.enterToSend) {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        void handleSubmit();
      }
    } else if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      void handleSubmit();
    }
  };

  const handleStop = () => {
    abortRef.current?.abort();
  };

  const handleRegenerate = async () => {
    if (streaming || !activeChatId || messages.length === 0) return;
    // Find last user message
    const lastUserIdx = [...messages].reverse().findIndex((m) => m.role === 'user');
    if (lastUserIdx === -1) return;
    const actualIdx = messages.length - 1 - lastUserIdx;
    const targetUserMsg = messages[actualIdx];
    const trailingMessages = messages.slice(actualIdx);

    // Remove trailing assistant/user messages from Firestore and re-send
    for (const m of trailingMessages) {
      try {
        await deleteDoc(doc(db, 'chats', activeChatId, 'messages', m.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chats/${activeChatId}/messages/${m.id}`);
      }
    }

    await sendPrompt(
      targetUserMsg.content,
      targetUserMsg.attachments || [],
      messages.slice(0, actualIdx)
    );
  };

  const handleSaveEditAndResend = async (msg: ChatMessage) => {
    if (streaming || !activeChatId || !editingText.trim()) return;
    const idx = messages.findIndex((m) => m.id === msg.id);
    if (idx === -1) return;

    const toDelete = messages.slice(idx);
    for (const m of toDelete) {
      try {
        await deleteDoc(doc(db, 'chats', activeChatId, 'messages', m.id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chats/${activeChatId}/messages/${m.id}`);
      }
    }

    setEditingMsgId(null);
    await sendPrompt(editingText.trim(), msg.attachments || [], messages.slice(0, idx));
  };

  const handleCopyMessage = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // ignore
    }
  };

  const handleSwitchAgent = async (agent: KlyroAgent) => {
    onSelectAgentId(agent.id);
    setAgentMenuOpen(false);
    if (activeChatId) {
      await updateChatMeta(activeChatId, {
        agentId: agent.id,
        agentName: agent.name,
      });
    }
  };

  const formatMsgTime = (ts: unknown) => {
    const ms = timestampToMillis(ts);
    if (!ms) return '';
    return new Date(ms).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div
      className="h-full flex flex-col relative"
      onDragOver={(e) => {
        e.preventDefault();
        setDraggingOver(true);
      }}
      onDragLeave={() => setDraggingOver(false)}
      onDrop={handleDrop}
    >
      {/* Top Bar */}
      <header className="px-4 sm:px-6 py-3 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between gap-4 bg-white/70 dark:bg-[#0B0C11]/80 backdrop-blur-md z-20">
        <div className="relative">
          <button
            type="button"
            onClick={() => setAgentMenuOpen((o) => !o)}
            className="inline-flex items-center gap-2.5 px-3 py-1.5 rounded-xl hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <div className={`p-1.5 rounded-lg ${accent.bg} ${accent.text}`}>
              <AgentIcon icon={activeAgent.icon} className="w-4 h-4" />
            </div>
            <div className="text-left">
              <div className="text-sm font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                <span>{activeAgent.name}</span>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>
            </div>
          </button>

          {agentMenuOpen && (
            <div className="absolute left-0 top-full mt-2 w-72 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#141620] shadow-2xl p-1.5 max-h-80 overflow-y-auto z-40">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                Select Active Klyro Agent
              </div>
              {allAgents.map((ag) => {
                const agAccent = getAccentClasses(ag.accentColor);
                const selected = ag.id === activeAgent.id;
                return (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => void handleSwitchAgent(ag)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                      selected
                        ? 'bg-indigo-500/12 text-indigo-600 dark:text-indigo-300'
                        : 'hover:bg-slate-100 dark:hover:bg-white/[0.05] text-slate-700 dark:text-slate-200'
                    }`}
                  >
                    <div className={`p-1.5 rounded-lg shrink-0 ${agAccent.bg} ${agAccent.text}`}>
                      <AgentIcon icon={ag.icon} className="w-3.5 h-3.5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold truncate">{ag.name}</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {ag.specialization}
                      </div>
                    </div>
                    {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void updateSettings({ memoryEnabled: !settings.memoryEnabled })}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              settings.memoryEnabled
                ? 'border-indigo-500/30 bg-indigo-500/10 text-indigo-600 dark:text-indigo-300'
                : 'border-slate-200 dark:border-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
            }`}
            title="Toggle Klyro Memory for conversations"
          >
            <Brain className="w-3.5 h-3.5" />
            <span>Memory {settings.memoryEnabled ? 'On' : 'Off'}</span>
          </button>
        </div>
      </header>

      {/* Messages Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6">
        <div className="max-w-3xl mx-auto space-y-6">
          {loadingMessages ? (
            <div className="space-y-4 py-8">
              <div className="h-16 rounded-2xl bg-slate-200/70 dark:bg-white/[0.04] animate-pulse" />
              <div className="h-28 rounded-2xl bg-slate-200/70 dark:bg-white/[0.04] animate-pulse" />
            </div>
          ) : messages.length === 0 && !streaming ? (
            <div className="py-10 sm:py-16 space-y-8 animate-klyro-in">
              <div className="space-y-3">
                <div className={`inline-flex p-3 rounded-2xl ${accent.bg} ${accent.text}`}>
                  <AgentIcon icon={activeAgent.icon} className="w-6 h-6" />
                </div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {activeAgent.name}
                </h1>
                <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
                  {activeAgent.welcomeMessage || activeAgent.description}
                </p>
              </div>

              {activeAgent.examplePrompts?.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {activeAgent.examplePrompts.slice(0, 4).map((prompt, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void sendPrompt(prompt)}
                      className="p-4 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] hover:border-indigo-500/40 text-left transition-colors group cursor-pointer"
                    >
                      <div className="text-sm font-medium text-slate-800 dark:text-slate-200 group-hover:text-indigo-500 dark:group-hover:text-indigo-300 transition-colors leading-snug">
                        {prompt}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : (
            messages.map((msg, index) => {
              const isUser = msg.role === 'user';
              const isLastAssistant =
                !isUser && index === messages.length - 1 && !streaming;
              const spacingClass =
                settings.chatLayout === 'compact' ? 'py-2' : 'py-3';

              return (
                <div key={msg.id} className={`group ${spacingClass}`}>
                  {isUser ? (
                    <div className="flex flex-col items-end space-y-1.5">
                      {editingMsgId === msg.id ? (
                        <div className="w-full max-w-xl rounded-2xl border border-indigo-500/40 bg-white dark:bg-[#151722] p-3 space-y-2.5">
                          <textarea
                            value={editingText}
                            onChange={(e) => setEditingText(e.target.value)}
                            rows={3}
                            className="w-full bg-transparent text-sm text-slate-900 dark:text-white focus:outline-none resize-y"
                          />
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setEditingMsgId(null)}
                              className="px-3 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveEditAndResend(msg)}
                              className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                            >
                              Save &amp; Resend
                            </button>
                          </div>
                        </div>
                      ) : (
                        <>
                          <div className="max-w-[85%] rounded-2xl px-4 py-3 bg-indigo-600 text-white text-[15px] leading-relaxed whitespace-pre-wrap">
                            {msg.attachments && msg.attachments.length > 0 && (
                              <div className="flex flex-wrap gap-1.5 mb-2">
                                {msg.attachments.map((att, aIdx) => (
                                  <span
                                    key={aIdx}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/20 text-xs font-mono"
                                  >
                                    {att.type === 'image' ? (
                                      <ImageIcon className="w-3 h-3" />
                                    ) : (
                                      <FileCode2 className="w-3 h-3" />
                                    )}
                                    {att.name}
                                  </span>
                                ))}
                              </div>
                            )}
                            {msg.content}
                          </div>
                          <div className="flex items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity text-[11px] text-slate-500">
                            {settings.showTimestamps && Boolean(msg.createdAt) && (
                              <span className="tabular-nums">{formatMsgTime(msg.createdAt)}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingMsgId(msg.id);
                                setEditingText(msg.content);
                              }}
                              className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white cursor-pointer"
                            >
                              <Pencil className="w-3 h-3" />
                              <span>Edit</span>
                            </button>
                          </div>
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                        <div className={`p-1 rounded-md ${accent.bg} ${accent.text}`}>
                          <AgentIcon icon={activeAgent.icon} className="w-3.5 h-3.5" />
                        </div>
                        <span className="font-semibold text-slate-800 dark:text-slate-200">
                          {activeAgent.name}
                        </span>
                        {settings.showTimestamps && Boolean(msg.createdAt) && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{formatMsgTime(msg.createdAt)}</span>
                          </>
                        )}
                      </div>

                      <MarkdownRenderer
                        content={msg.content}
                        codeBlockTheme={settings.codeBlockTheme}
                        onOpenInWorkspace={onOpenInWorkspace}
                      />

                      <div className="flex items-center gap-3 pt-1">
                        <button
                          type="button"
                          onClick={() => void handleCopyMessage(msg.id, msg.content)}
                          className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                        >
                          {copiedId === msg.id ? (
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

                        {isLastAssistant && (
                          <button
                            type="button"
                            onClick={() => void handleRegenerate()}
                            className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>Regenerate</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}

          {/* Live Streaming Assistant Response */}
          {streaming && (
            <div className="py-3 space-y-2.5 animate-klyro-in">
              <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <div className={`p-1 rounded-md ${accent.bg} ${accent.text}`}>
                  <AgentIcon icon={activeAgent.icon} className="w-3.5 h-3.5" />
                </div>
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  {activeAgent.name}
                </span>
                <span aria-hidden="true">·</span>
                <span className="text-indigo-400">Generating Luau...</span>
              </div>

              {streamingText ? (
                <MarkdownRenderer
                  content={streamingText}
                  codeBlockTheme={settings.codeBlockTheme}
                  onOpenInWorkspace={onOpenInWorkspace}
                />
              ) : (
                <div className="space-y-2 py-2">
                  <div className="h-4 w-3/4 rounded bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
                  <div className="h-4 w-1/2 rounded bg-slate-200 dark:bg-white/[0.06] animate-pulse" />
                </div>
              )}
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-400 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Composer */}
      <div className="px-4 sm:px-6 pb-5 pt-2">
        <div className="max-w-3xl mx-auto">
          <div
            className={`rounded-2xl border transition-colors bg-white dark:bg-[#111218] p-3 ${
              draggingOver
                ? 'border-indigo-500 ring-2 ring-indigo-500/20'
                : 'border-slate-200 dark:border-white/10 focus-within:border-indigo-500/60'
            }`}
          >
            {/* Attached files bar */}
            {attachments.length > 0 && (
              <div className="flex flex-wrap gap-2 pb-2.5 mb-2 border-b border-slate-100 dark:border-white/[0.06]">
                {attachments.map((att, idx) => (
                  <div
                    key={idx}
                    className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-white/[0.06] text-xs text-slate-800 dark:text-slate-200"
                  >
                    {att.type === 'image' ? (
                      <ImageIcon className="w-3.5 h-3.5 text-blue-400" />
                    ) : (
                      <FileCode2 className="w-3.5 h-3.5 text-indigo-400" />
                    )}
                    <span className="font-mono max-w-[160px] truncate">{att.name}</span>
                    <button
                      type="button"
                      onClick={() =>
                        setAttachments((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-400 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <textarea
              ref={textareaRef}
              value={input}
              onChange={(e) => {
                setInput(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = `${Math.min(e.target.scrollHeight, 200)}px`;
              }}
              onKeyDown={handleKeyDown}
              rows={1}
              placeholder={`Ask ${activeAgent.name} to write, debug, or architect Roblox Luau...`}
              className="w-full bg-transparent text-sm sm:text-[15px] text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none resize-none max-h-[200px] leading-relaxed"
            />

            <div className="flex items-center justify-between gap-3 pt-2.5">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  multiple
                  accept=".lua,.luau,.txt,.md,.json,image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  <span>Attach Script or Image</span>
                </button>
              </div>

              <div className="flex items-center gap-2">
                <span className="hidden sm:inline text-[11px] text-slate-400">
                  {settings.enterToSend ? 'Enter to send' : 'Ctrl+Enter to send'}
                </span>
                {streaming ? (
                  <button
                    type="button"
                    onClick={handleStop}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Square className="w-3.5 h-3.5 fill-current" />
                    <span>Stop</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleSubmit()}
                    disabled={!input.trim() && attachments.length === 0}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send</span>
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
