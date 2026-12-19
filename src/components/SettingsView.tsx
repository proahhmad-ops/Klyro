import { useState } from 'react';
import {
  Sliders,
  Cpu,
  UserCircle2,
  MessageSquare,
  Shield,
  Download,
  Trash2,
  LogOut,
  Check,
  Brain,
} from 'lucide-react';
import { updatePassword } from 'firebase/auth';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type {
  ChatLayoutMode,
  CodeBlockTheme,
  CodeExplanationMode,
  ExplanationLevel,
  LandingPageOption,
  NavView,
  ResponseStyle,
  ThemeMode,
} from '@/src/types/klyro';

type SettingsSection =
  | 'general'
  | 'ai'
  | 'personalization'
  | 'chat'
  | 'account';

interface SettingsViewProps {
  onNavigate: (view: NavView) => void;
}

export function SettingsView({ onNavigate }: SettingsViewProps) {
  const {
    user,
    profile,
    settings,
    chats,
    memories,
    updateSettings,
    updateProfileInfo,
    exportAllChats,
    deleteAllChats,
    clearAllMemories,
    signOutUser,
  } = useKlyroStore();

  const [section, setSection] = useState<SettingsSection>('general');
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  // Personalization local state
  const [robloxExperience, setRobloxExperience] = useState(settings.robloxExperience);
  const [currentProjects, setCurrentProjects] = useState(settings.currentProjects);
  const [preferredScriptingStyle, setPreferredScriptingStyle] = useState(
    settings.preferredScriptingStyle
  );
  const [preferredExplanationStyle, setPreferredExplanationStyle] = useState(
    settings.preferredExplanationStyle
  );
  const [devNotes, setDevNotes] = useState(settings.devNotes);

  // Profile local state
  const [displayName, setDisplayName] = useState(profile?.displayName || '');
  const [robloxHandle, setRobloxHandle] = useState(profile?.robloxHandle || '');

  // Password change state (for password-provider accounts)
  const [newPassword, setNewPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState<string | null>(null);

  const [confirmDeleteChats, setConfirmDeleteChats] = useState(false);

  const flashSaved = (msg = 'Settings saved') => {
    setSavedNotice(msg);
    setTimeout(() => setSavedNotice(null), 2000);
  };

  const handleSaveSetting = async (patch: Parameters<typeof updateSettings>[0]) => {
    await updateSettings(patch);
    flashSaved();
  };

  const handleSavePersonalization = async () => {
    await updateSettings({
      robloxExperience,
      currentProjects,
      preferredScriptingStyle,
      preferredExplanationStyle,
      devNotes,
    });
    flashSaved('Personalization saved');
  };

  const handleSaveProfile = async () => {
    await updateProfileInfo({ displayName, robloxHandle });
    flashSaved('Profile updated');
  };

  const hasPasswordProvider = Boolean(
    user?.providerData?.some((p) => p.providerId === 'password')
  );

  const handleChangePassword = async () => {
    if (!user || !newPassword.trim()) return;
    setPasswordStatus(null);
    try {
      await updatePassword(user, newPassword.trim());
      setNewPassword('');
      setPasswordStatus('Password updated successfully.');
    } catch (err) {
      setPasswordStatus(
        err instanceof Error
          ? err.message
          : 'Please sign in again recently before updating your password.'
      );
    }
  };

  const nav: Array<{ id: SettingsSection; label: string; icon: typeof Sliders }> = [
    { id: 'general', label: 'General', icon: Sliders },
    { id: 'ai', label: 'AI Preferences', icon: Cpu },
    { id: 'personalization', label: 'Personalization', icon: UserCircle2 },
    { id: 'chat', label: 'Chat Settings', icon: MessageSquare },
    { id: 'account', label: 'Account & Privacy', icon: Shield },
  ];

  return (
    <div className="h-full overflow-y-auto px-6 py-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white tracking-tight">
              Klyro Settings
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
              Customize appearance, Luau generation style, project context, and privacy controls.
            </p>
          </div>
          {savedNotice && (
            <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/15 text-emerald-500 dark:text-emerald-400 text-xs font-medium animate-klyro-in">
              <Check className="w-3.5 h-3.5" />
              <span>{savedNotice}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Category Nav */}
          <div className="md:col-span-3 flex md:flex-col gap-1 overflow-x-auto pb-2 md:pb-0">
            {nav.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    active
                      ? 'bg-indigo-600/12 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.04]'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>

          {/* Content Card */}
          <div className="md:col-span-9 rounded-2xl border border-slate-200 dark:border-white/[0.08] bg-white dark:bg-[#111218] p-6 space-y-6">
            {section === 'general' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    General
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Interface theme, language, and workspace defaults.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Theme
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Choose Dark, Light, or follow your OS theme
                      </div>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
                      {(['dark', 'light', 'system'] as ThemeMode[]).map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          onClick={() => void handleSaveSetting({ theme: mode })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                            settings.theme === mode
                              ? 'bg-white dark:bg-[#1C1F2B] text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Language
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Preferred response language for Klyro explanations
                      </div>
                    </div>
                    <select
                      value={settings.language}
                      onChange={(e) =>
                        void handleSaveSetting({ language: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="English">English</option>
                      <option value="Spanish">Spanish</option>
                      <option value="Portuguese">Portuguese</option>
                      <option value="French">French</option>
                      <option value="German">German</option>
                      <option value="Japanese">Japanese</option>
                      <option value="Korean">Korean</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Default Landing Page
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Screen shown when opening Klyro
                      </div>
                    </div>
                    <select
                      value={settings.defaultLandingPage}
                      onChange={(e) =>
                        void handleSaveSetting({
                          defaultLandingPage: e.target.value as LandingPageOption,
                        })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="chat">AI Chat</option>
                      <option value="explore">Explore</option>
                      <option value="agents">Klyro Agents</option>
                      <option value="workspace">Script Workspace</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Chat Layout Density
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Adjust vertical spacing between messages
                      </div>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-white/[0.05]">
                      {(['comfortable', 'compact'] as ChatLayoutMode[]).map((layout) => (
                        <button
                          key={layout}
                          type="button"
                          onClick={() => void handleSaveSetting({ chatLayout: layout })}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                            settings.chatLayout === layout
                              ? 'bg-white dark:bg-[#1C1F2B] text-slate-900 dark:text-white shadow-xs'
                              : 'text-slate-500 dark:text-slate-400'
                          }`}
                        >
                          {layout}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {section === 'ai' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    AI Preferences
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Control how Klyro structures Luau scripts, placement guides, and explanations.
                  </p>
                </div>

                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Response Style
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Length and depth of responses
                      </div>
                    </div>
                    <select
                      value={settings.responseStyle}
                      onChange={(e) =>
                        void handleSaveSetting({
                          responseStyle: e.target.value as ResponseStyle,
                        })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="concise">Concise</option>
                      <option value="balanced">Balanced</option>
                      <option value="detailed">Detailed</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Explanation Level
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Tailor Roblox concepts to your skill level
                      </div>
                    </div>
                    <select
                      value={settings.explanationLevel}
                      onChange={(e) =>
                        void handleSaveSetting({
                          explanationLevel: e.target.value as ExplanationLevel,
                        })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="beginner">Beginner</option>
                      <option value="intermediate">Intermediate</option>
                      <option value="advanced">Advanced</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Code Explanation
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        When to walk through generated Luau line-by-line
                      </div>
                    </div>
                    <select
                      value={settings.codeExplanation}
                      onChange={(e) =>
                        void handleSaveSetting({
                          codeExplanation: e.target.value as CodeExplanationMode,
                        })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="always">Always</option>
                      <option value="requested">When requested</option>
                      <option value="never">Never</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Preferred Coding Style
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Default Luau architecture pattern
                      </div>
                    </div>
                    <select
                      value={settings.preferredCodingStyle}
                      onChange={(e) =>
                        void handleSaveSetting({ preferredCodingStyle: e.target.value })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="Modular OOP & Services">Modular OOP &amp; Services</option>
                      <option value="Strict Typed Luau (--!strict)">Strict Typed Luau (--!strict)</option>
                      <option value="Functional & Utility Modules">Functional &amp; Utility Modules</option>
                      <option value="Simple & Linear Scripts">Simple &amp; Linear Scripts</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Automatically Include Script Placement
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Include Script Name, Script Type, Explorer Location, and dependencies
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.autoIncludePlacement}
                      onChange={(e) =>
                        void handleSaveSetting({ autoIncludePlacement: e.target.checked })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Include Comments in Code
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Add helpful Luau comments inside generated scripts
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.includeComments}
                      onChange={(e) =>
                        void handleSaveSetting({ includeComments: e.target.checked })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Ask Clarifying Questions for Complex Scripts
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Prompt for key requirements before generating large multi-script systems
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.askClarifyingQuestions}
                      onChange={(e) =>
                        void handleSaveSetting({ askClarifyingQuestions: e.target.checked })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>
                </div>
              </div>
            )}

            {section === 'personalization' && (
              <div className="space-y-5">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    About You &amp; Your Roblox Projects
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Klyro automatically weaves these details into every future conversation.
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Roblox Experience Level
                  </label>
                  <select
                    value={robloxExperience}
                    onChange={(e) => setRobloxExperience(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                  >
                    <option value="Beginner (Learning Luau basics)">Beginner (Learning Luau basics)</option>
                    <option value="Intermediate (Building full game loops)">Intermediate (Building full game loops)</option>
                    <option value="Advanced (Frameworks, replication, optimization)">Advanced (Frameworks, replication, optimization)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Current Game Projects
                  </label>
                  <textarea
                    value={currentProjects}
                    onChange={(e) => setCurrentProjects(e.target.value)}
                    rows={3}
                    maxLength={1500}
                    placeholder="e.g. Working on a multiplayer RPG dungeon crawler with custom abilities, ProfileService data, and an inventory grid."
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Preferred Scripting Style
                  </label>
                  <input
                    type="text"
                    value={preferredScriptingStyle}
                    onChange={(e) => setPreferredScriptingStyle(e.target.value)}
                    maxLength={300}
                    placeholder="e.g. Strict Luau, camelCase variables, PascalCase modules, single-script architecture"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Preferred Explanation Style
                  </label>
                  <input
                    type="text"
                    value={preferredExplanationStyle}
                    onChange={(e) => setPreferredExplanationStyle(e.target.value)}
                    maxLength={300}
                    placeholder="e.g. Highlight security risks and edge cases concisely"
                    className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Other Useful Development Information
                  </label>
                  <textarea
                    value={devNotes}
                    onChange={(e) => setDevNotes(e.target.value)}
                    rows={3}
                    maxLength={1500}
                    placeholder="e.g. Targeting mobile + console + PC; using Knit or custom ReplicatedStorage/Remotes folder."
                    className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white focus:outline-none focus:border-indigo-500"
                  />
                </div>

                <div className="pt-2 flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleSavePersonalization()}
                    className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors cursor-pointer"
                  >
                    Save Personalization
                  </button>
                </div>
              </div>
            )}

            {section === 'chat' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Chat Settings
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Composer shortcuts, code block appearance, and conversation history management.
                  </p>
                </div>

                <div className="space-y-4">
                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Enter to Send
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Press Enter to send (Shift+Enter for new line). When off, use Ctrl+Enter.
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.enterToSend}
                      onChange={(e) =>
                        void handleSaveSetting({ enterToSend: e.target.checked })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  <label className="flex items-center justify-between gap-3 cursor-pointer">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Show Message Timestamps
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Display time sent next to messages
                      </div>
                    </div>
                    <input
                      type="checkbox"
                      checked={settings.showTimestamps}
                      onChange={(e) =>
                        void handleSaveSetting({ showTimestamps: e.target.checked })
                      }
                      className="w-4 h-4 accent-indigo-600"
                    />
                  </label>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Code Block Appearance
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Surface contrast for rendered Luau code blocks
                      </div>
                    </div>
                    <select
                      value={settings.codeBlockTheme}
                      onChange={(e) =>
                        void handleSaveSetting({
                          codeBlockTheme: e.target.value as CodeBlockTheme,
                        })
                      }
                      className="px-3 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    >
                      <option value="modern-dark">Modern Dark</option>
                      <option value="midnight">Midnight Contrast</option>
                      <option value="minimalist">Minimalist Slate</option>
                    </select>
                  </div>

                  <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-slate-900 dark:text-white">
                        Export Conversations
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Download all {chats.length} conversations and scripts as JSON
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void exportAllChats()}
                      disabled={chats.length === 0}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] disabled:opacity-40 text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>Export JSON</span>
                    </button>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="text-sm font-medium text-rose-500">
                        Delete All Conversations
                      </div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        Permanently remove all chat threads and messages
                      </div>
                    </div>
                    {confirmDeleteChats ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteChats(false)}
                          className="px-3 py-1.5 rounded-lg text-xs text-slate-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setConfirmDeleteChats(false);
                            void deleteAllChats();
                            flashSaved('All conversations deleted');
                          }}
                          className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteChats(true)}
                        disabled={chats.length === 0}
                        className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 disabled:opacity-40 text-xs font-medium cursor-pointer whitespace-nowrap"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete All</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {section === 'account' && (
              <div className="space-y-6">
                <div>
                  <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-white">
                    Account &amp; Privacy
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    Manage your profile details, saved memory data, security, and session.
                  </p>
                </div>

                {/* Profile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Display Name
                    </label>
                    <input
                      type="text"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      maxLength={80}
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                      Roblox Studio Handle
                    </label>
                    <input
                      type="text"
                      value={robloxHandle}
                      onChange={(e) => setRobloxHandle(e.target.value)}
                      maxLength={60}
                      placeholder="YourRobloxUsername"
                      className="w-full px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Signed in as <span className="font-medium text-slate-800 dark:text-slate-200">{user?.email}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleSaveProfile()}
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium cursor-pointer"
                  >
                    Save Profile
                  </button>
                </div>

                <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                {/* Password / Auth Provider */}
                <div className="space-y-2.5">
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Password &amp; Authentication
                  </div>
                  {hasPasswordProvider ? (
                    <div className="flex flex-col sm:flex-row gap-2.5">
                      <input
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="Enter new password (min 6 chars)"
                        className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-slate-50 dark:bg-white/[0.04] border border-slate-200 dark:border-white/10 text-slate-900 dark:text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleChangePassword()}
                        className="px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-slate-100 dark:hover:bg-white/[0.06] text-xs font-medium text-slate-800 dark:text-slate-200 cursor-pointer"
                      >
                        Change Password
                      </button>
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                      Your account is secured via Google Sign-In. Password management is handled through your Google Account security settings.
                    </p>
                  )}
                  {passwordStatus && (
                    <p className="text-xs text-indigo-400">{passwordStatus}</p>
                  )}
                </div>

                <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                {/* Saved Information & Privacy Controls */}
                <div className="space-y-3">
                  <div className="text-sm font-medium text-slate-900 dark:text-white">
                    Saved Information &amp; Privacy
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      {memories.length} saved memories active in your private workspace
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onNavigate('memory')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
                      >
                        <Brain className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Manage Memories</span>
                      </button>
                      <button
                        type="button"
                        disabled={memories.length === 0}
                        onClick={() => {
                          void clearAllMemories();
                          flashSaved('Memories cleared');
                        }}
                        className="px-3 py-1.5 rounded-xl border border-rose-500/30 text-rose-500 hover:bg-rose-500/10 disabled:opacity-40 text-xs font-medium cursor-pointer"
                      >
                        Clear Memories
                      </button>
                    </div>
                  </div>
                </div>

                <div className="h-px bg-slate-100 dark:bg-white/[0.06]" />

                {/* Sign Out */}
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-sm font-medium text-slate-900 dark:text-white">
                      Session
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">
                      Sign out of Klyro on this browser
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void signOutUser()}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-white/10 hover:bg-rose-500/10 hover:text-rose-400 hover:border-rose-500/30 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
