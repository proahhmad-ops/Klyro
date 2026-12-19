import { MessageSquare, FolderCode, ArrowUpRight, BookOpen, Sparkles } from 'lucide-react';
import { AgentIcon, getAccentClasses } from '@/src/components/KlyroLogo';
import {
  PREBUILT_AGENTS,
  ROBLOX_TUTORIALS,
  USEFUL_EXAMPLE_PROMPTS,
} from '@/src/data/prebuiltAgents';
import { timestampToMillis, useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { KlyroAgent, ScriptType } from '@/src/types/klyro';

interface ExploreViewProps {
  onStartChatWithAgent: (agent: KlyroAgent, prompt?: string) => void;
  onOpenTutorialInWorkspace: (script: {
    name: string;
    scriptType: ScriptType;
    explorerPath: string;
    code: string;
  }) => void;
}

export function ExploreView({
  onStartChatWithAgent,
  onOpenTutorialInWorkspace,
}: ExploreViewProps) {
  const { publicAgents, myAgents, allAgents } = useKlyroStore();

  const featuredAgents = PREBUILT_AGENTS.filter((a) => a.id !== 'klyro-core');
  const recentAgents = [...myAgents, ...publicAgents]
    .sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt))
    .slice(0, 6);

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="max-w-6xl mx-auto space-y-10">
        {/* Hero Header */}
        <section className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-6 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight [text-wrap:balance]">
              Explore Roblox Agents, Tutorials &amp; Blueprints
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Launch specialized Luau assistants, browse community-built agents, or load production Roblox patterns straight into your Script Workspace.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onStartChatWithAgent(PREBUILT_AGENTS[0])}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <MessageSquare className="w-4 h-4" />
            <span>Open Klyro Core</span>
          </button>
        </section>

        {/* Featured Official Agents */}
        <section className="space-y-4">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
              Featured AI Agents
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Official Klyro specialists tuned for Roblox Studio workflows
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {featuredAgents.map((agent) => {
              const accent = getAccentClasses(agent.accentColor);
              return (
                <button
                  key={agent.id}
                  type="button"
                  onClick={() => onStartChatWithAgent(agent)}
                  className="text-left rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-5 hover:border-indigo-500/40 transition-colors group cursor-pointer"
                >
                  <div className="flex items-center justify-between">
                    <div className={`p-2.5 rounded-xl ${accent.bg} ${accent.text}`}>
                      <AgentIcon icon={agent.icon} className="w-5 h-5" />
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white mt-3.5">
                    {agent.name}
                  </h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    {agent.specialization}
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-300 mt-2.5 line-clamp-2 leading-relaxed">
                    {agent.description}
                  </p>
                </button>
              );
            })}
          </div>
        </section>

        {/* Popular Community & Recently Created Agents */}
        <section className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Popular Community Agents
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Public assistants shared by Roblox creators
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] divide-y divide-slate-100 dark:divide-white/[0.06]">
              {publicAgents.length === 0 ? (
                <div className="p-6 text-xs text-slate-500 dark:text-slate-400">
                  No public community agents yet. Create an agent in Klyro Agents and set visibility to Public to share it here.
                </div>
              ) : (
                publicAgents.slice(0, 5).map((agent) => {
                  const accent = getAccentClasses(agent.accentColor);
                  return (
                    <div
                      key={agent.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-xl shrink-0 ${accent.bg} ${accent.text}`}>
                          <AgentIcon icon={agent.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {agent.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {agent.specialization} · {agent.ownerName}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartChatWithAgent(agent)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-white/[0.06] hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
                      >
                        Chat
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="space-y-3">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Recently Created Agents
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest custom agents from your workspace &amp; community
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] divide-y divide-slate-100 dark:divide-white/[0.06]">
              {recentAgents.length === 0 ? (
                <div className="p-6 text-xs text-slate-500 dark:text-slate-400">
                  Your newly created custom agents will appear here for quick access.
                </div>
              ) : (
                recentAgents.map((agent) => {
                  const accent = getAccentClasses(agent.accentColor);
                  return (
                    <div
                      key={agent.id}
                      className="p-4 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className={`p-2 rounded-xl shrink-0 ${accent.bg} ${accent.text}`}>
                          <AgentIcon icon={agent.icon} className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                            {agent.name}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {agent.description || agent.specialization}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onStartChatWithAgent(agent)}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 dark:bg-white/[0.06] hover:bg-indigo-600 hover:text-white text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
                      >
                        Launch
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </section>

        {/* Roblox Scripting Tutorials */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Roblox Scripting Tutorials
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Production Luau patterns you can open directly in the Script Workspace or inspect with Klyro
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ROBLOX_TUTORIALS.map((tut) => (
              <div
                key={tut.id}
                className="rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span>{tut.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{tut.difficulty}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono text-indigo-500 dark:text-indigo-300">
                      {tut.scriptType}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                    {tut.title}
                  </h3>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {tut.summary}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 dark:border-white/[0.06]">
                  <button
                    type="button"
                    onClick={() =>
                      onOpenTutorialInWorkspace({
                        name: tut.scriptName,
                        scriptType: tut.scriptType,
                        explorerPath: tut.explorerPath,
                        code: tut.code,
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <FolderCode className="w-3.5 h-3.5" />
                    <span>Open in Workspace</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onStartChatWithAgent(
                        PREBUILT_AGENTS[0],
                        `${tut.prompt}\n\n\`\`\`luau\n${tut.code}\n\`\`\``
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-slate-700 dark:text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Ask Klyro</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Useful Example Prompts */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-violet-400" />
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                Useful Example Prompts
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Click any prompt to start a tailored chat with the best-fit Klyro specialist
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {USEFUL_EXAMPLE_PROMPTS.map((item, idx) => {
              const matchedAgent =
                allAgents.find((a) => a.id === item.agentId) || PREBUILT_AGENTS[0];
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onStartChatWithAgent(matchedAgent, item.prompt)}
                  className="text-left rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-4 hover:border-indigo-500/40 transition-colors flex flex-col justify-between gap-3 cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="text-xs text-indigo-500 dark:text-indigo-300 font-medium">
                      {item.category} · {matchedAgent.name}
                    </div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">
                      {item.title}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed line-clamp-3">
                      {item.prompt}
                    </p>
                  </div>
                  <div className="text-xs font-medium text-indigo-500 dark:text-indigo-400 inline-flex items-center gap-1">
                    <span>Try prompt</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
