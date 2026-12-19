import { useState } from 'react';
import {
  Plus,
  Compass,
  Bot,
  FolderCode,
  Settings,
  Brain,
  Search,
  MessageSquare,
  Pencil,
  Trash2,
  Check,
  X,
  LogOut,
  ChevronUp,
  PanelLeftClose,
} from 'lucide-react';
import { KlyroLogo } from '@/src/components/KlyroLogo';
import { useKlyroStore } from '@/src/hooks/useKlyroStore';
import type { NavView } from '@/src/types/klyro';

interface SidebarProps {
  activeView: NavView;
  activeChatId: string | null;
  onSelectView: (view: NavView) => void;
  onSelectChat: (chatId: string) => void;
  onNewChat: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  activeView,
  activeChatId,
  onSelectView,
  onSelectChat,
  onNewChat,
  isOpenMobile,
  onCloseMobile,
}: SidebarProps) {
  const { user, profile, chats, renameChat, deleteChat, signOutUser } = useKlyroStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [editingChatId, setEditingChatId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);

  const filteredChats = chats.filter((c) =>
    c.title.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
    c.agentName.toLowerCase().includes(searchQuery.trim().toLowerCase())
  );

  const navItems: Array<{ id: NavView; label: string; icon: typeof Compass }> = [
    { id: 'explore', label: 'Explore', icon: Compass },
    { id: 'agents', label: 'Klyro Agents', icon: Bot },
    { id: 'workspace', label: 'Script Workspace', icon: FolderCode },
    { id: 'memory', label: 'Memory', icon: Brain },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleStartRename = (chatId: string, currentTitle: string) => {
    setEditingChatId(chatId);
    setEditTitle(currentTitle);
  };

  const handleSaveRename = async (chatId: string) => {
    if (editTitle.trim()) {
      await renameChat(chatId, editTitle.trim());
    }
    setEditingChatId(null);
  };

  const sidebarContent = (
    <aside className="w-[268px] h-full flex flex-col bg-slate-50 dark:bg-[#0D0E14] border-r border-slate-200 dark:border-white/[0.08] select-none">
      {/* Brand Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <KlyroLogo size={28} />
          <span className="font-display text-base font-bold tracking-tight text-slate-900 dark:text-white">
            Klyro
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/70 dark:hover:bg-white/[0.06]"
          aria-label="Close sidebar"
        >
          <PanelLeftClose className="w-4 h-4" />
        </button>
      </div>

      {/* Primary New Chat CTA */}
      <div className="px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition-colors shadow-sm cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Primary Navigation */}
      <nav className="px-3 space-y-0.5" aria-label="Primary navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-indigo-600/12 text-indigo-600 dark:bg-indigo-500/15 dark:text-indigo-300'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Divider + Search Conversations */}
      <div className="px-3 pt-4 pb-2">
        <div className="h-px bg-slate-200 dark:bg-white/[0.07] mb-3" />
        <div className="flex items-center justify-between px-1 mb-2">
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Chat History
          </span>
          <span className="text-xs text-slate-400 dark:text-slate-500 tabular-nums">
            {chats.length}
          </span>
        </div>
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search chats..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg text-xs bg-white dark:bg-white/[0.04] border border-slate-200 dark:border-white/[0.08] text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-indigo-500/60"
          />
        </div>
      </div>

      {/* Chat List */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-0.5">
        {filteredChats.length === 0 ? (
          <div className="px-2 py-6 text-center text-xs text-slate-500 dark:text-slate-500">
            {searchQuery ? 'No matching chats' : 'Start a conversation with Klyro'}
          </div>
        ) : (
          filteredChats.map((chat) => {
            const isSelected = activeView === 'chat' && activeChatId === chat.id;
            const isEditing = editingChatId === chat.id;

            if (isEditing) {
              return (
                <div
                  key={chat.id}
                  className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-white dark:bg-white/[0.06] border border-indigo-500/40"
                >
                  <input
                    type="text"
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleSaveRename(chat.id);
                      if (e.key === 'Escape') setEditingChatId(null);
                    }}
                    autoFocus
                    className="flex-1 min-w-0 bg-transparent text-xs text-slate-900 dark:text-slate-100 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => void handleSaveRename(chat.id)}
                    className="p-1 text-emerald-500 hover:bg-emerald-500/10 rounded"
                    aria-label="Save title"
                  >
                    <Check className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditingChatId(null)}
                    className="p-1 text-slate-400 hover:bg-white/10 rounded"
                    aria-label="Cancel rename"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            }

            return (
              <div
                key={chat.id}
                className={`group flex items-center gap-2 px-2.5 py-2 rounded-xl text-xs transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-slate-200/80 dark:bg-white/[0.08] text-slate-900 dark:text-white font-medium'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200/50 dark:hover:bg-white/[0.04]'
                }`}
                onClick={() => {
                  onSelectChat(chat.id);
                  onCloseMobile();
                }}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0 opacity-70" />
                <div className="flex-1 min-w-0">
                  <div className="truncate">{chat.title}</div>
                </div>
                <div
                  className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => handleStartRename(chat.id, chat.title)}
                    className="p-1 rounded hover:bg-slate-300/60 dark:hover:bg-white/10 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                    title="Rename conversation"
                  >
                    <Pencil className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteChat(chat.id)}
                    className="p-1 rounded hover:bg-rose-500/15 text-slate-500 hover:text-rose-400"
                    title="Delete conversation"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Bottom User Profile & Account Menu */}
      <div className="relative p-3 border-t border-slate-200 dark:border-white/[0.08]">
        {accountMenuOpen && (
          <div className="absolute bottom-full left-3 right-3 mb-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161822] shadow-xl p-1.5 space-y-0.5 z-30">
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                onSelectView('memory');
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Brain className="w-3.5 h-3.5 text-indigo-400" />
              <span>Klyro Memory</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                onSelectView('settings');
                onCloseMobile();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-white/[0.06] cursor-pointer"
            >
              <Settings className="w-3.5 h-3.5 text-slate-400" />
              <span>Account &amp; Settings</span>
            </button>
            <div className="h-px bg-slate-200 dark:bg-white/[0.08] my-1" />
            <button
              type="button"
              onClick={() => {
                setAccountMenuOpen(false);
                void signOutUser();
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setAccountMenuOpen((prev) => !prev)}
          className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-xl hover:bg-slate-200/70 dark:hover:bg-white/[0.05] transition-colors cursor-pointer"
        >
          {profile?.photoURL || user?.photoURL ? (
            <img
              src={profile?.photoURL || user?.photoURL || ''}
              alt={profile?.displayName || 'User avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-lg object-cover shrink-0 border border-slate-200 dark:border-white/10"
            />
          ) : (
            <div className="w-8 h-8 rounded-lg bg-indigo-600/20 text-indigo-400 flex items-center justify-center text-xs font-semibold shrink-0">
              {(profile?.displayName || user?.email || 'K')[0].toUpperCase()}
            </div>
          )}
          <div className="flex-1 min-w-0 text-left">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
              {profile?.displayName || user?.displayName || 'Developer'}
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              {profile?.robloxHandle ? `@${profile.robloxHandle}` : user?.email}
            </div>
          </div>
          <ChevronUp
            className={`w-4 h-4 text-slate-400 transition-transform shrink-0 ${
              accountMenuOpen ? 'rotate-180' : ''
            }`}
          />
        </button>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-screen shrink-0">{sidebarContent}</div>

      {isOpenMobile && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
