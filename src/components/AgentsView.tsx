import { useMemo, useState } from 'react';
import {
  Plus,
  Search,
  Star,
  Copy,
  Pencil,
  Trash2,
  MessageSquare,
  Globe,
  Lock,
} from 'lucide-react';
import { AgentIcon, getAccentClasses } from '@/src/components/KlyroLogo';
import { AgentEditorModal } from '@/src/components/AgentEditorModal';
import { PREBUILT_AGENTS } from '@/src/data/prebuiltAgents';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { KlyroAgent } from '@/src/types/klyro';

interface AgentsViewProps {
  onStartChatWithAgent: (agent: KlyroAgent) => void;
}

type AgentTab = 'all' | 'prebuilt' | 'mine' | 'community' | 'favorites';

export function AgentsView({ onStartChatWithAgent }: AgentsViewProps) {
  const {
    user,
    profile,
    myAgents,
    publicAgents,
    toggleFavoriteAgent,
    duplicateAgent,
    deleteAgent,
  } = useKlyroStore();

  const [tab, setTab] = useState<AgentTab>('all');
  const [search, setSearch] = useState('');
  const [editorAgent, setEditorAgent] = useState<KlyroAgent | null | undefined>(undefined);

  const favoriteIds = useMemo(
    () => new Set(profile?.favoriteAgentIds || []),
    [profile?.favoriteAgentIds]
  );

  const displayedAgents = useMemo(() => {
    const mergedMap = new Map<string, KlyroAgent>();
    for (const a of PREBUILT_AGENTS) mergedMap.set(a.id, a);
    for (const a of publicAgents) mergedMap.set(a.id, a);
    for (const a of myAgents) mergedMap.set(a.id, a);

    let list = Array.from(mergedMap.values());
    if (tab === 'prebuilt') list = PREBUILT_AGENTS;
    else if (tab === 'mine') list = myAgents;
    else if (tab === 'community') list = publicAgents;
    else if (tab === 'favorites') list = list.filter((a) => favoriteIds.has(a.id));

    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.description.toLowerCase().includes(q) ||
          a.specialization.toLowerCase().includes(q)
      );
    }
    return list;
  }, [tab, search, myAgents, publicAgents, favoriteIds]);

  const tabs: Array<{ id: AgentTab; label: string }> = [
    { id: 'all', label: 'All Agents' },
    { id: 'prebuilt', label: 'Official Klyro' },
    { id: 'mine', label: 'My Agents' },
    { id: 'community', label: 'Community' },
    { id: 'favorites', label: 'Favorites' },
  ];

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Klyro Agents
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Specialized Roblox AI assistants with custom instructions, personalities, and project files.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setEditorAgent(null)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Create Agent</span>
          </button>
        </div>

        {/* Filter & Search Bar */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-200/70 dark:bg-white/[0.04] overflow-x-auto">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tab === t.id
                    ? 'bg-white dark:bg-[#1A1D28] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full md:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search agents by skill or name..."
              className="w-full pl-9 pr-3 py-2 rounded-xl text-sm bg-white dark:bg-[#111218] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white placeholder:text-slate-400 focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Agent Grid */}
        {displayedAgents.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#111218] p-10 text-center space-y-3">
            <p className="text-sm font-medium text-slate-900 dark:text-white">
              No agents match this filter yet
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              Create your own custom Roblox agent with tailored Luau conventions, or explore official Klyro specialists.
            </p>
            <button
              type="button"
              onClick={() => setEditorAgent(null)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Create Custom Agent</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {displayedAgents.map((agent) => {
              const accent = getAccentClasses(agent.accentColor);
              const isFav = favoriteIds.has(agent.id);
              const isMine = !agent.isPrebuilt && agent.ownerId === user?.uid;

              return (
                <div
                  key={agent.id}
                  className="flex flex-col justify-between rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-5 hover:border-indigo-500/40 transition-colors"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2.5 rounded-xl shrink-0 ${accent.bg} ${accent.text}`}>
                          <AgentIcon icon={agent.icon} className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white truncate">
                            {agent.name}
                          </h3>
                          <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400 truncate">
                            <span className="truncate">{agent.specialization}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 shrink-0">
                              {agent.visibility === 'public' ? (
                                <Globe className="w-3 h-3" />
                              ) : (
                                <Lock className="w-3 h-3" />
                              )}
                              {agent.isPrebuilt ? 'Official' : agent.ownerName}
                            </span>
                          </div>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => void toggleFavoriteAgent(agent.id)}
                        className={`p-1.5 rounded-lg transition-colors shrink-0 cursor-pointer ${
                          isFav
                            ? 'text-amber-400 bg-amber-500/10'
                            : 'text-slate-400 hover:text-amber-400 hover:bg-slate-100 dark:hover:bg-white/[0.06]'
                        }`}
                        title={isFav ? 'Remove from favorites' : 'Save to favorites'}
                      >
                        <Star className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                      </button>
                    </div>

                    <p className="text-sm text-slate-600 dark:text-slate-300 mt-3.5 leading-relaxed line-clamp-3">
                      {agent.description}
                    </p>
                  </div>

                  <div className="pt-4 mt-4 border-t border-slate-100 dark:border-white/[0.06] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onStartChatWithAgent(agent)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>Chat</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => void duplicateAgent(agent)}
                        className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
                        title="Duplicate agent"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                      {isMine && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditorAgent(agent)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
                            title="Edit agent"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void deleteAgent(agent.id)}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
                            title="Delete agent"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {editorAgent !== undefined && (
        <AgentEditorModal
          initialAgent={editorAgent}
          onClose={() => setEditorAgent(undefined)}
        />
      )}
    </div>
  );
}
