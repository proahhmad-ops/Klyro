import { useEffect, useRef, useState } from 'react';
import { Menu } from 'lucide-react';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { AuthGate } from '@/src/components/AuthGate';
import { Sidebar } from '@/src/components/Sidebar';
import { ChatView } from '@/src/components/ChatView';
import { ExploreView } from '@/src/components/ExploreView';
import { AgentsView } from '@/src/components/AgentsView';
import { WorkspaceView } from '@/src/components/WorkspaceView';
import { MemoryView } from '@/src/components/MemoryView';
import { SettingsView } from '@/src/components/SettingsView';
import { KlyroLogo } from '@/src/components/KlyroLogo';
import { KlyroStoreProvider, useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { KlyroAgent, NavView, ScriptType } from '@/src/types/klyro';

function KlyroShell() {
  const { authReady, user, profile, settings, createScript } = useKlyroStore();

  const [activeView, setActiveView] = useState<NavView>('chat');
  const [activeChatId, setActiveChatId] = useState<string | null>(null);
  const [selectedAgentId, setSelectedAgentId] = useState<string>('klyro-core');
  const [activeScriptId, setActiveScriptId] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [queuedPrompt, setQueuedPrompt] = useState<{
    text: string;
    agentId?: string;
  } | null>(null);

  const appliedInitialLanding = useRef(false);

  useEffect(() => {
    if (profile && !appliedInitialLanding.current) {
      appliedInitialLanding.current = true;
      setActiveView(settings.defaultLandingPage || 'chat');
    }
  }, [profile, settings.defaultLandingPage]);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#09090D] text-slate-100 flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <KlyroLogo size={38} />
          <span className="text-xs text-slate-400">Initializing Klyro...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGate />;
  }

  const handleNewChat = () => {
    setActiveChatId(null);
    setActiveView('chat');
  };

  const handleSelectChat = (chatId: string) => {
    setActiveChatId(chatId);
    setActiveView('chat');
  };

  const handleStartChatWithAgent = (agent: KlyroAgent, prompt?: string) => {
    setActiveChatId(null);
    setSelectedAgentId(agent.id);
    setActiveView('chat');
    if (prompt) {
      setQueuedPrompt({ text: prompt, agentId: agent.id });
    }
  };

  const handleOpenInWorkspace = async (script: {
    name: string;
    scriptType: ScriptType;
    explorerPath: string;
    code: string;
  }) => {
    const created = await createScript(script);
    setActiveScriptId(created.id);
    setActiveView('workspace');
  };

  return (
    <div className="h-screen w-screen overflow-hidden flex bg-[#F8FAFC] dark:bg-[#09090D] text-slate-900 dark:text-slate-100">
      <Sidebar
        activeView={activeView}
        activeChatId={activeChatId}
        onSelectView={setActiveView}
        onSelectChat={handleSelectChat}
        onNewChat={handleNewChat}
        isOpenMobile={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden">
        {/* Mobile Top Trigger */}
        <div className="lg:hidden px-4 py-2.5 border-b border-slate-200 dark:border-white/[0.08] flex items-center justify-between bg-white dark:bg-[#0D0E14]">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            className="inline-flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white"
          >
            <Menu className="w-5 h-5" />
            <span>Klyro</span>
          </button>
          <span className="text-xs text-slate-500 capitalize">{activeView}</span>
        </div>

        <main className="flex-1 min-h-0 overflow-hidden">
          {activeView === 'chat' && (
            <ChatView
              activeChatId={activeChatId}
              selectedAgentId={selectedAgentId}
              onSelectChatId={setActiveChatId}
              onSelectAgentId={setSelectedAgentId}
              onOpenInWorkspace={(s) => void handleOpenInWorkspace(s)}
              queuedPrompt={queuedPrompt}
              onConsumeQueuedPrompt={() => setQueuedPrompt(null)}
            />
          )}

          {activeView === 'explore' && (
            <ExploreView
              onStartChatWithAgent={handleStartChatWithAgent}
              onOpenTutorialInWorkspace={(s) => void handleOpenInWorkspace(s)}
            />
          )}

          {activeView === 'agents' && (
            <AgentsView
              onStartChatWithAgent={(agent) => handleStartChatWithAgent(agent)}
            />
          )}

          {activeView === 'workspace' && (
            <WorkspaceView
              activeScriptId={activeScriptId}
              onSelectScriptId={setActiveScriptId}
            />
          )}

          {activeView === 'memory' && <MemoryView />}

          {activeView === 'settings' && (
            <SettingsView onNavigate={setActiveView} />
          )}
        </main>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <KlyroStoreProvider>
        <KlyroShell />
      </KlyroStoreProvider>
    </ErrorBoundary>
  );
}
