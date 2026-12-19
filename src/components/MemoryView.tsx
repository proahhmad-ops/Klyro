import { useMemo, useState } from 'react';
import { Brain, Plus, Pencil, Trash2, Search, Check, X } from 'lucide-react';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { MemoryCategory } from '@/src/types/klyro';

const CATEGORY_LABELS: Record<MemoryCategory, string> = {
  game: 'Current Game',
  structure: 'Script Structure',
  style: 'Coding Style',
  debug: 'Debug Decision',
  detail: 'Project Detail',
};

export function MemoryView() {
  const {
    settings,
    memories,
    updateSettings,
    addMemory,
    updateMemory,
    deleteMemory,
    clearAllMemories,
  } = useKlyroStore();

  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState<'all' | MemoryCategory>('all');
  const [adding, setAdding] = useState(false);
  const [newCategory, setNewCategory] = useState<MemoryCategory>('game');
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCat, setEditCat] = useState<MemoryCategory>('game');
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);

  const filtered = useMemo(() => {
    return memories.filter((m) => {
      if (filterCat !== 'all' && m.category !== filterCat) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        m.title.toLowerCase().includes(q) || m.content.toLowerCase().includes(q)
      );
    });
  }, [memories, filterCat, search]);

  const handleAdd = async () => {
    if (!newTitle.trim() || !newContent.trim()) return;
    await addMemory(newCategory, newTitle, newContent);
    setNewTitle('');
    setNewContent('');
    setAdding(false);
  };

  const handleSaveEdit = async (id: string) => {
    if (!editTitle.trim() || !editContent.trim()) return;
    await updateMemory(id, {
      category: editCat,
      title: editTitle,
      content: editContent,
    });
    setEditingId(null);
  };

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Klyro Memory
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Control what Klyro remembers about your Roblox games, script structures, and debugging decisions.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAdding((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Add Memory</span>
          </button>
        </div>

        {/* Memory Controls */}
        <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Use Memory in Chats
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Include saved project facts in Klyro&apos;s system context
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.memoryEnabled}
              onChange={(e) =>
                void updateSettings({ memoryEnabled: e.target.checked })
              }
              className="w-4 h-4 accent-indigo-600"
            />
          </label>

          <label className="flex items-center justify-between gap-3 cursor-pointer">
            <div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                Auto-Capture Project Details
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Automatically save key Roblox decisions from chats
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.autoExtractMemory}
              onChange={(e) =>
                void updateSettings({ autoExtractMemory: e.target.checked })
              }
              className="w-4 h-4 accent-indigo-600"
            />
          </label>
        </div>

        {/* Add Memory Form */}
        {adding && (
          <div className="rounded-2xl border border-indigo-500/35 bg-white dark:bg-[#111218] p-5 space-y-4 animate-klyro-in">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Category
                </label>
                <select
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                >
                  {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                    <option key={k} value={k}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                  Title
                </label>
                <input
                  type="text"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  maxLength={120}
                  placeholder="e.g. Current Game: Skyward Fishing Simulator"
                  className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
                Memory Details
              </label>
              <textarea
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
                rows={3}
                maxLength={1500}
                placeholder="e.g. Uses ReplicatedStorage/Remotes for all client-server events and ProfileStore for player saves."
                className="w-full px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setAdding(false)}
                className="px-3.5 py-2 rounded-xl text-xs font-medium text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void handleAdd()}
                disabled={!newTitle.trim() || !newContent.trim()}
                className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                Save Memory
              </button>
            </div>
          </div>
        )}

        {/* Filter & Search */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.04] overflow-x-auto">
            <button
              type="button"
              onClick={() => setFilterCat('all')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                filterCat === 'all'
                  ? 'bg-white dark:bg-[#1A1D28] text-slate-900 dark:text-white'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              All ({memories.length})
            </button>
            {(Object.keys(CATEGORY_LABELS) as MemoryCategory[]).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilterCat(cat)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 cursor-pointer ${
                  filterCat === cat
                    ? 'bg-white dark:bg-[#1A1D28] text-slate-900 dark:text-white'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                {CATEGORY_LABELS[cat]}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search memories..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-white dark:bg-[#111218] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Memory List */}
        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-10 text-center space-y-3">
            <Brain className="w-7 h-7 text-indigo-400 mx-auto" />
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No saved memories yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Add your Roblox game details manually or chat with Klyro to automatically capture important architecture and coding preferences.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((mem) => {
              const isEditing = editingId === mem.id;
              return (
                <div
                  key={mem.id}
                  className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-4"
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <select
                          value={editCat}
                          onChange={(e) =>
                            setEditCat(e.target.value as MemoryCategory)
                          }
                          className="px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                        >
                          {Object.entries(CATEGORY_LABELS).map(([k, label]) => (
                            <option key={k} value={k}>
                              {label}
                            </option>
                          ))}
                        </select>
                        <input
                          type="text"
                          value={editTitle}
                          onChange={(e) => setEditTitle(e.target.value)}
                          className="sm:col-span-2 px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                        />
                      </div>
                      <textarea
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        rows={2}
                        className="w-full px-3 py-1.5 rounded-lg text-xs bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-white"
                        >
                          <X className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleSaveEdit(mem.id)}
                          className="p-1.5 rounded-lg text-emerald-400 hover:bg-emerald-500/10"
                        >
                          <Check className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-indigo-500 dark:text-indigo-300 font-medium">
                          <span>{CATEGORY_LABELS[mem.category]}</span>
                        </div>
                        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                          {mem.title}
                        </h3>
                        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                          {mem.content}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(mem.id);
                            setEditCat(mem.category);
                            setEditTitle(mem.title);
                            setEditContent(mem.content);
                          }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
                          title="Edit memory"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void deleteMemory(mem.id)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                          title="Delete memory"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}

            {memories.length > 0 && (
              <div className="pt-4 flex justify-end">
                {confirmClear ? (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-rose-400">Clear all memories?</span>
                    <button
                      type="button"
                      onClick={() => setConfirmClear(false)}
                      className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-white cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmClear(false);
                        void clearAllMemories();
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
                    >
                      Confirm Clear
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClear(true)}
                    className="text-xs text-rose-500 hover:text-rose-400 cursor-pointer"
                  >
                    Clear All Memories
                  </button>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
