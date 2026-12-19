import { useState, type ChangeEvent } from 'react';
import { X, Upload, Trash2, Plus, Globe, Lock } from 'lucide-react';
import {
  AGENT_ICON_KEYS,
  ACCENT_COLORS,
  AgentIcon,
  getAccentClasses,
} from '@/src/components/KlyroLogo';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { KnowledgeFile, KlyroAgent } from '@/src/types/klyro';

interface AgentEditorModalProps {
  initialAgent?: KlyroAgent | null;
  onClose: () => void;
  onSaved?: (agent: KlyroAgent) => void;
}

export function AgentEditorModal({ initialAgent, onClose, onSaved }: AgentEditorModalProps) {
  const { saveAgent } = useKlyroStore();
  const isEditing = Boolean(initialAgent && !initialAgent.isPrebuilt);

  const [name, setName] = useState(initialAgent?.name || '');
  const [icon, setIcon] = useState(initialAgent?.icon || 'code');
  const [accentColor, setAccentColor] = useState(initialAgent?.accentColor || 'indigo');
  const [description, setDescription] = useState(initialAgent?.description || '');
  const [specialization, setSpecialization] = useState(
    initialAgent?.specialization || 'Roblox Luau Systems'
  );
  const [personality, setPersonality] = useState(
    initialAgent?.personality || 'Direct, helpful, thorough Roblox Studio engineer'
  );
  const [instructions, setInstructions] = useState(initialAgent?.instructions || '');
  const [welcomeMessage, setWelcomeMessage] = useState(
    initialAgent?.welcomeMessage || 'Describe your Roblox feature or paste a script to get started.'
  );
  const [examplePrompts, setExamplePrompts] = useState<string[]>(
    initialAgent?.examplePrompts?.length ? initialAgent.examplePrompts : ['']
  );
  const [knowledgeFiles, setKnowledgeFiles] = useState<KnowledgeFile[]>(
    initialAgent?.knowledgeFiles || []
  );
  const [visibility, setVisibility] = useState<'private' | 'public'>(
    initialAgent?.visibility || 'private'
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleKnowledgeUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (!files.length) return;
    const nextFiles: KnowledgeFile[] = [...knowledgeFiles];

    for (const file of files) {
      if (nextFiles.length >= 5) break;
      const text = await file.text();
      nextFiles.push({
        name: file.name.slice(0, 80),
        content: text.slice(0, 15000),
        size: file.size,
      });
    }
    setKnowledgeFiles(nextFiles);
    e.target.value = '';
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Please give your agent a name.');
      return;
    }
    if (!instructions.trim()) {
      setError('Custom instructions are required so the agent knows how to respond.');
      return;
    }
    setError(null);
    setSaving(true);
    try {
      const saved = await saveAgent(
        {
          name,
          icon,
          accentColor,
          description,
          instructions,
          personality,
          specialization,
          welcomeMessage,
          examplePrompts: examplePrompts.map((p) => p.trim()).filter(Boolean).slice(0, 6),
          knowledgeFiles: knowledgeFiles.slice(0, 5),
          visibility,
        },
        isEditing ? initialAgent?.id : undefined
      );
      onSaved?.(saved);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save agent.');
    } finally {
      setSaving(false);
    }
  };

  const accent = getAccentClasses(accentColor);

  return (
    <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111218] shadow-2xl overflow-hidden my-6">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-white/[0.08]">
          <div className="flex items-center gap-3">
            <div className={`p-2 rounded-xl ${accent.bg} ${accent.text}`}>
              <AgentIcon icon={icon} className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {isEditing ? `Edit ${initialAgent?.name}` : 'Create Klyro Agent'}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Configure custom Luau instructions, specialization, and reference files.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-400 text-xs">
              {error}
            </div>
          )}

          {/* Name & Specialization */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Agent Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={80}
                placeholder="e.g. Combat Systems Architect"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Specialization
              </label>
              <input
                type="text"
                value={specialization}
                onChange={(e) => setSpecialization(e.target.value)}
                maxLength={120}
                placeholder="e.g. Raycast Weapons & Hitboxes"
                className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Icon & Accent Color */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Profile Icon
              </label>
              <div className="flex flex-wrap gap-1.5">
                {AGENT_ICON_KEYS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setIcon(k)}
                    className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                      icon === k
                        ? 'border-indigo-500 bg-indigo-500/15 text-indigo-400'
                        : 'border-slate-200 dark:border-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <AgentIcon icon={k} className="w-4 h-4" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Accent Color
              </label>
              <div className="flex flex-wrap gap-2">
                {Object.keys(ACCENT_COLORS).map((c) => {
                  const cls = ACCENT_COLORS[c];
                  return (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-medium capitalize transition-colors cursor-pointer ${
                        accentColor === c
                          ? `${cls.border} ${cls.bg} ${cls.text}`
                          : 'border-slate-200 dark:border-white/10 text-slate-500'
                      }`}
                    >
                      {c}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Description & Personality */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Short Description
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={400}
              placeholder="What does this assistant help Roblox developers build?"
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Personality &amp; Tone
            </label>
            <input
              type="text"
              value={personality}
              onChange={(e) => setPersonality(e.target.value)}
              maxLength={200}
              placeholder="e.g. Concise, strict-Luau focused, explains security trade-offs"
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Custom System Instructions */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Custom Instructions
            </label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              rows={5}
              maxLength={12000}
              placeholder="Define exactly how this agent should architect scripts, naming conventions, Roblox frameworks (e.g. Knit, ProfileService, custom remotes), or debugging checks..."
              className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500 font-mono"
            />
          </div>

          {/* Welcome Message */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Welcome Message
            </label>
            <input
              type="text"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              maxLength={600}
              className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Example Prompts */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Example Prompts (up to 6)
              </label>
              {examplePrompts.length < 6 && (
                <button
                  type="button"
                  onClick={() => setExamplePrompts((prev) => [...prev, ''])}
                  className="inline-flex items-center gap-1 text-xs text-indigo-500 hover:text-indigo-400 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add Prompt
                </button>
              )}
            </div>
            <div className="space-y-2">
              {examplePrompts.map((p, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    value={p}
                    onChange={(e) =>
                      setExamplePrompts((prev) =>
                        prev.map((item, i) => (i === idx ? e.target.value : item))
                      )
                    }
                    placeholder={`Starter prompt ${idx + 1}`}
                    className="flex-1 px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                  {examplePrompts.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setExamplePrompts((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 text-slate-400 hover:text-rose-400"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Knowledge Files */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
                Knowledge Files ({knowledgeFiles.length}/5)
              </label>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Upload .luau / .txt / .md</span>
                <input
                  type="file"
                  multiple
                  accept=".lua,.luau,.txt,.md,.json"
                  onChange={handleKnowledgeUpload}
                  className="hidden"
                />
              </label>
            </div>
            {knowledgeFiles.length > 0 && (
              <div className="space-y-1.5 mt-2">
                {knowledgeFiles.map((f, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between px-3 py-2 rounded-lg bg-slate-100 dark:bg-white/[0.04] text-xs"
                  >
                    <span className="font-mono text-slate-800 dark:text-slate-200 truncate">
                      {f.name}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setKnowledgeFiles((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="text-slate-400 hover:text-rose-400 ml-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Visibility */}
          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Visibility
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setVisibility('private')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  visibility === 'private'
                    ? 'border-indigo-500 bg-indigo-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-white/10 text-slate-500'
                }`}
              >
                <Lock className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">Private</div>
                  <div className="text-[11px] opacity-75">Only visible to you</div>
                </div>
              </button>
              <button
                type="button"
                onClick={() => setVisibility('public')}
                className={`flex items-center gap-2.5 p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                  visibility === 'public'
                    ? 'border-indigo-500 bg-indigo-500/10 text-slate-900 dark:text-white'
                    : 'border-slate-200 dark:border-white/10 text-slate-500'
                }`}
              >
                <Globe className="w-4 h-4 shrink-0" />
                <div>
                  <div className="text-xs font-semibold">Public Community</div>
                  <div className="text-[11px] opacity-75">Shared on Explore</div>
                </div>
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 border-t border-slate-200 dark:border-white/[0.08] flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={saving}
            className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white text-sm font-medium transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : isEditing ? 'Save Changes' : 'Create Agent'}
          </button>
        </div>
      </div>
    </div>
  );
}
