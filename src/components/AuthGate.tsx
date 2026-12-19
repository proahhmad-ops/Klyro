import { useState } from 'react';
import { Code2, Bot, Cpu, FolderCode, ArrowRight, AlertCircle } from 'lucide-react';
import { KlyroLogo } from '@/src/components/KlyroLogo';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';

export function AuthGate() {
  const { signInWithGoogle, authError } = useKlyroStore();
  const [loading, setLoading] = useState(false);

  const handleSignIn = async () => {
    setLoading(true);
    try {
      await signInWithGoogle();
    } catch {
      // handled by store authError
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#09090D] text-slate-100 flex flex-col justify-between p-6 sm:p-10">
      <header className="max-w-6xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <KlyroLogo size={32} />
          <span className="font-display text-lg font-bold tracking-tight text-white">Klyro</span>
        </div>
        <span className="text-xs text-slate-400">Roblox Luau AI Workspace</span>
      </header>

      <main className="max-w-5xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 items-center py-12">
        <div className="lg:col-span-7 space-y-6">
          <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-white leading-[1.1] [text-wrap:balance]">
            Build Roblox systems faster with an AI that knows Luau and Studio.
          </h1>
          <p className="text-base sm:text-lg text-slate-400 leading-relaxed max-w-xl">
            Write server-authoritative scripts, debug Output stack traces, design custom specialized agents, and organize multi-tab Luau modules in one focused workspace.
          </p>

          <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={handleSignIn}
              disabled={loading}
              className="inline-flex items-center justify-center gap-2.5 px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-60 text-white font-medium text-sm transition-colors shadow-lg shadow-indigo-950/50 whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>{loading ? 'Connecting account...' : 'Continue with Google'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <span className="text-xs text-slate-500">
              Syncs chats, custom agents, scripts, and Klyro Memory across sessions.
            </span>
          </div>

          {authError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl border border-rose-500/25 bg-rose-500/10 text-rose-300 text-xs max-w-xl">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{authError}</span>
            </div>
          )}
        </div>

        <div className="lg:col-span-5 rounded-2xl border border-white/10 bg-[#111218] p-6 space-y-5">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-indigo-500/12 text-indigo-400 shrink-0">
              <Code2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Studio-Ready Luau Output</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Every script includes its Script Type, exact Explorer path, required remotes, and installation steps.
              </p>
            </div>
          </div>

          <div className="h-px bg-white/[0.06]" />

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-violet-500/12 text-violet-400 shrink-0">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Custom Klyro Agents</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Build specialized assistants with custom instructions, reference files, and community sharing.
              </p>
            </div>
          </div>

          <div className="h-px bg-white/[0.06]" />

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-blue-500/12 text-blue-400 shrink-0">
              <FolderCode className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Integrated Script Workspace</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Edit multiple Luau tabs with syntax highlighting and ask Klyro to explain, fix, or refactor selections.
              </p>
            </div>
          </div>

          <div className="h-px bg-white/[0.06]" />

          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-emerald-500/12 text-emerald-400 shrink-0">
              <Cpu className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm font-semibold text-white">Persistent Klyro Memory</h2>
              <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                Remembers your Roblox game architecture, preferred coding style, and past debugging choices.
              </p>
            </div>
          </div>
        </div>
      </main>

      <footer className="max-w-6xl w-full mx-auto flex items-center justify-between text-xs text-slate-500">
        <span>Klyro Platform</span>
        <span>Built for Roblox Studio &amp; Luau</span>
      </footer>
    </div>
  );
}
