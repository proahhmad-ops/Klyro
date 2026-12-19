import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  updateProfile as firebaseUpdateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
} from '@/src/lib/firebase';
import { PREBUILT_AGENTS } from '@/src/data/prebuiltAgents';
import {
  DEFAULT_USER_SETTINGS,
  type ChatMessage,
  type ChatThread,
  type KlyroAgent,
  type KlyroMemory,
  type MemoryCategory,
  type ScriptType,
  type UserProfile,
  type UserSettings,
  type WorkspaceScript,
} from '@/src/types/klyro';

function createId(prefix: string): string {
  const rand =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 16)
      : Math.random().toString(36).slice(2, 14);
  return `${prefix}_${Date.now()}_${rand}`;
}

export function timestampToMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'number') return ts;
  if (ts instanceof Date) return ts.getTime();
  if (typeof (ts as Timestamp).toMillis === 'function') {
    return (ts as Timestamp).toMillis();
  }
  if (typeof (ts as { seconds?: number }).seconds === 'number') {
    return (ts as { seconds: number }).seconds * 1000;
  }
  return 0;
}

interface KlyroStoreContextValue {
  authReady: boolean;
  user: User | null;
  profile: UserProfile | null;
  settings: UserSettings;
  chats: ChatThread[];
  myAgents: KlyroAgent[];
  publicAgents: KlyroAgent[];
  allAgents: KlyroAgent[];
  memories: KlyroMemory[];
  scripts: WorkspaceScript[];
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  getIdToken: () => Promise<string>;
  updateSettings: (patch: Partial<UserSettings>) => Promise<void>;
  updateProfileInfo: (patch: { displayName: string; robloxHandle: string }) => Promise<void>;
  toggleFavoriteAgent: (agentId: string) => Promise<void>;
  createChat: (agent: KlyroAgent, initialTitle?: string) => Promise<ChatThread>;
  renameChat: (chatId: string, title: string) => Promise<void>;
  updateChatMeta: (
    chatId: string,
    patch: Partial<Pick<ChatThread, 'title' | 'agentId' | 'agentName' | 'lastMessagePreview' | 'messageCount'>>
  ) => Promise<void>;
  deleteChat: (chatId: string) => Promise<void>;
  deleteAllChats: () => Promise<void>;
  exportAllChats: () => Promise<void>;
  saveAgent: (
    agent: Omit<KlyroAgent, 'id' | 'ownerId' | 'ownerName' | 'usageCount' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => Promise<KlyroAgent>;
  duplicateAgent: (agent: KlyroAgent) => Promise<KlyroAgent>;
  deleteAgent: (agentId: string) => Promise<void>;
  addMemory: (
    category: MemoryCategory,
    title: string,
    content: string,
    sourceChatId?: string
  ) => Promise<KlyroMemory>;
  updateMemory: (
    memoryId: string,
    patch: { category: MemoryCategory; title: string; content: string }
  ) => Promise<void>;
  deleteMemory: (memoryId: string) => Promise<void>;
  clearAllMemories: () => Promise<void>;
  createScript: (initial?: {
    name?: string;
    scriptType?: ScriptType;
    explorerPath?: string;
    code?: string;
  }) => Promise<WorkspaceScript>;
  updateScript: (
    scriptId: string,
    patch: Partial<Pick<WorkspaceScript, 'name' | 'scriptType' | 'explorerPath' | 'code' | 'order'>>
  ) => Promise<void>;
  deleteScript: (scriptId: string) => Promise<void>;
}

const KlyroStoreContext = createContext<KlyroStoreContextValue | null>(null);

export function KlyroStoreProvider({ children }: { children: ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [chats, setChats] = useState<ChatThread[]>([]);
  const [myAgents, setMyAgents] = useState<KlyroAgent[]>([]);
  const [publicAgents, setPublicAgents] = useState<KlyroAgent[]>([]);
  const [memories, setMemories] = useState<KlyroMemory[]>([]);
  const [scripts, setScripts] = useState<WorkspaceScript[]>([]);
  const [authError, setAuthError] = useState<string | null>(null);

  const settings = useMemo<UserSettings>(() => {
    return {
      ...DEFAULT_USER_SETTINGS,
      ...(profile?.settings || {}),
    };
  }, [profile]);

  // Apply theme to <html>
  useEffect(() => {
    const root = document.documentElement;
    const apply = (mode: 'dark' | 'light') => {
      if (mode === 'dark') {
        root.classList.add('dark');
        document.body.classList.add('bg-[#09090D]', 'text-slate-100');
        document.body.classList.remove('bg-[#F8FAFC]', 'text-slate-900');
      } else {
        root.classList.remove('dark');
        document.body.classList.remove('bg-[#09090D]', 'text-slate-100');
        document.body.classList.add('bg-[#F8FAFC]', 'text-slate-900');
      }
    };

    if (settings.theme === 'system') {
      const media = window.matchMedia('(prefers-color-scheme: dark)');
      apply(media.matches ? 'dark' : 'light');
      const listener = (e: MediaQueryListEvent) => apply(e.matches ? 'dark' : 'light');
      media.addEventListener('change', listener);
      return () => media.removeEventListener('change', listener);
    }
    apply(settings.theme);
  }, [settings.theme]);

  // Auth listener & UserProfile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setProfile(null);
        setChats([]);
        setMyAgents([]);
        setPublicAgents([]);
        setMemories([]);
        setScripts([]);
        setAuthReady(true);
        return;
      }

      const userRef = doc(db, 'users', nextUser.uid);
      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialProfile: UserProfile = {
            uid: nextUser.uid,
            displayName: (nextUser.displayName || nextUser.email?.split('@')[0] || 'Roblox Developer').slice(0, 80),
            robloxHandle: '',
            photoURL: (nextUser.photoURL || '').slice(0, 500),
            settings: { ...DEFAULT_USER_SETTINGS },
            favoriteAgentIds: ['klyro-coder', 'klyro-debugger'],
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, initialProfile);
          setProfile(initialProfile);
        } else {
          const data = snap.data() as UserProfile;
          setProfile({
            ...data,
            settings: { ...DEFAULT_USER_SETTINGS, ...(data.settings || {}) },
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, `users/${nextUser.uid}`);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  // Firestore live listeners gated on authReady + uid
  const uid = user?.uid;

  useEffect(() => {
    if (!authReady || !uid) return;

    const userRef = doc(db, 'users', uid);
    const unsubProfile = onSnapshot(
      userRef,
      (snap) => {
        if (snap.exists()) {
          const data = snap.data() as UserProfile;
          setProfile({
            ...data,
            settings: { ...DEFAULT_USER_SETTINGS, ...(data.settings || {}) },
          });
        }
      },
      (error) => handleFirestoreError(error, OperationType.GET, `users/${uid}`)
    );

    const chatsQuery = query(collection(db, 'chats'), where('ownerId', '==', uid), limit(80));
    const unsubChats = onSnapshot(
      chatsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as ChatThread)
          .sort((a, b) => timestampToMillis(b.updatedAt) - timestampToMillis(a.updatedAt));
        setChats(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'chats')
    );

    const myAgentsQuery = query(collection(db, 'agents'), where('ownerId', '==', uid), limit(60));
    const unsubMyAgents = onSnapshot(
      myAgentsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as KlyroAgent)
          .sort((a, b) => timestampToMillis(b.updatedAt) - timestampToMillis(a.updatedAt));
        setMyAgents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'agents')
    );

    const publicAgentsQuery = query(
      collection(db, 'agents'),
      where('visibility', '==', 'public'),
      limit(60)
    );
    const unsubPublicAgents = onSnapshot(
      publicAgentsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as KlyroAgent)
          .sort((a, b) => timestampToMillis(b.createdAt) - timestampToMillis(a.createdAt));
        setPublicAgents(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'agents')
    );

    const memoriesQuery = query(collection(db, 'memories'), where('ownerId', '==', uid), limit(100));
    const unsubMemories = onSnapshot(
      memoriesQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as KlyroMemory)
          .sort((a, b) => timestampToMillis(b.updatedAt) - timestampToMillis(a.updatedAt));
        setMemories(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'memories')
    );

    const scriptsQuery = query(collection(db, 'scripts'), where('ownerId', '==', uid), limit(50));
    const unsubScripts = onSnapshot(
      scriptsQuery,
      (snap) => {
        const list = snap.docs
          .map((d) => d.data() as WorkspaceScript)
          .sort((a, b) => a.order - b.order);
        setScripts(list);
      },
      (error) => handleFirestoreError(error, OperationType.LIST, 'scripts')
    );

    return () => {
      unsubProfile();
      unsubChats();
      unsubMyAgents();
      unsubPublicAgents();
      unsubMemories();
      unsubScripts();
    };
  }, [authReady, uid]);

  const allAgents = useMemo(() => {
    const map = new Map<string, KlyroAgent>();
    for (const a of PREBUILT_AGENTS) map.set(a.id, a);
    for (const a of publicAgents) map.set(a.id, a);
    for (const a of myAgents) map.set(a.id, a);
    return Array.from(map.values());
  }, [myAgents, publicAgents]);

  const signInWithGoogle = useCallback(async () => {
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to sign in with Google.';
      setAuthError(msg);
      throw err;
    }
  }, []);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const getIdToken = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Please sign in first.');
    return auth.currentUser.getIdToken();
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<UserSettings>) => {
      if (!uid) return;
      const merged: UserSettings = {
        ...DEFAULT_USER_SETTINGS,
        ...(profile?.settings || {}),
        ...patch,
      };
      const userRef = doc(db, 'users', uid);
      try {
        await updateDoc(userRef, {
          settings: merged,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid, profile?.settings]
  );

  const updateProfileInfo = useCallback(
    async (patch: { displayName: string; robloxHandle: string }) => {
      if (!uid || !auth.currentUser) return;
      const cleanName = patch.displayName.trim().slice(0, 80) || 'Roblox Developer';
      const cleanHandle = patch.robloxHandle.trim().slice(0, 60);
      try {
        await firebaseUpdateProfile(auth.currentUser, { displayName: cleanName });
        await updateDoc(doc(db, 'users', uid), {
          displayName: cleanName,
          robloxHandle: cleanHandle,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid]
  );

  const toggleFavoriteAgent = useCallback(
    async (agentId: string) => {
      if (!uid || !profile) return;
      const current = profile.favoriteAgentIds || [];
      const exists = current.includes(agentId);
      const next = exists
        ? current.filter((id) => id !== agentId)
        : [agentId, ...current].slice(0, 50);
      try {
        await updateDoc(doc(db, 'users', uid), {
          favoriteAgentIds: next,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [uid, profile]
  );

  const createChat = useCallback(
    async (agent: KlyroAgent, initialTitle = 'New Roblox Script'): Promise<ChatThread> => {
      if (!uid) throw new Error('Not authenticated');
      const id = createId('chat');
      const thread: ChatThread = {
        id,
        ownerId: uid,
        title: initialTitle.slice(0, 160),
        agentId: agent.id,
        agentName: agent.name.slice(0, 80),
        lastMessagePreview: '',
        messageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'chats', id), thread);
        return thread;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `chats/${id}`);
      }
    },
    [uid]
  );

  const renameChat = useCallback(async (chatId: string, title: string) => {
    const clean = title.trim().slice(0, 160);
    if (!clean) return;
    try {
      await updateDoc(doc(db, 'chats', chatId), {
        title: clean,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
    }
  }, []);

  const updateChatMeta = useCallback(
    async (
      chatId: string,
      patch: Partial<Pick<ChatThread, 'title' | 'agentId' | 'agentName' | 'lastMessagePreview' | 'messageCount'>>
    ) => {
      try {
        await updateDoc(doc(db, 'chats', chatId), {
          ...patch,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `chats/${chatId}`);
      }
    },
    []
  );

  const deleteChat = useCallback(
    async (chatId: string) => {
      if (!uid) return;
      try {
        const msgSnap = await getDocs(
          query(collection(db, 'chats', chatId, 'messages'), where('ownerId', '==', uid), limit(200))
        );
        const batch = writeBatch(db);
        msgSnap.docs.forEach((d) => batch.delete(d.ref));
        batch.delete(doc(db, 'chats', chatId));
        await batch.commit();
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `chats/${chatId}`);
      }
    },
    [uid]
  );

  const deleteAllChats = useCallback(async () => {
    if (!uid) return;
    for (const c of chats) {
      await deleteChat(c.id);
    }
  }, [uid, chats, deleteChat]);

  const exportAllChats = useCallback(async () => {
    if (!uid) return;
    const exported: Array<{ thread: ChatThread; messages: ChatMessage[] }> = [];
    for (const c of chats) {
      try {
        const snap = await getDocs(
          query(collection(db, 'chats', c.id, 'messages'), where('ownerId', '==', uid), limit(200))
        );
        const msgs = snap.docs
          .map((d) => d.data() as ChatMessage)
          .sort((a, b) => timestampToMillis(a.createdAt) - timestampToMillis(b.createdAt));
        exported.push({ thread: c, messages: msgs });
      } catch (err) {
        handleFirestoreError(err, OperationType.LIST, `chats/${c.id}/messages`);
      }
    }

    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), chats: exported }, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `klyro-chats-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, [uid, chats]);

  const saveAgent = useCallback(
    async (
      agentInput: Omit<KlyroAgent, 'id' | 'ownerId' | 'ownerName' | 'usageCount' | 'createdAt' | 'updatedAt'>,
      existingId?: string
    ): Promise<KlyroAgent> => {
      if (!uid) throw new Error('Not authenticated');
      const ownerName = (profile?.displayName || user?.displayName || 'Developer').slice(0, 80);

      if (existingId) {
        const ref = doc(db, 'agents', existingId);
        const payload = {
          name: agentInput.name.trim().slice(0, 80),
          icon: agentInput.icon.slice(0, 40),
          accentColor: agentInput.accentColor.slice(0, 32),
          description: agentInput.description.trim().slice(0, 400),
          instructions: agentInput.instructions.trim().slice(0, 12000),
          personality: agentInput.personality.trim().slice(0, 200),
          specialization: agentInput.specialization.trim().slice(0, 120),
          welcomeMessage: agentInput.welcomeMessage.trim().slice(0, 600),
          examplePrompts: agentInput.examplePrompts.filter((p) => p.trim()).slice(0, 6),
          knowledgeFiles: agentInput.knowledgeFiles.slice(0, 5),
          visibility: agentInput.visibility,
          ownerName,
          updatedAt: serverTimestamp(),
        };
        try {
          await updateDoc(ref, payload);
          return {
            ...(myAgents.find((a) => a.id === existingId) || ({} as KlyroAgent)),
            ...payload,
            id: existingId,
            ownerId: uid,
          };
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `agents/${existingId}`);
        }
      }

      const id = createId('agent');
      const newAgent: KlyroAgent = {
        id,
        ownerId: uid,
        ownerName,
        name: agentInput.name.trim().slice(0, 80),
        icon: agentInput.icon.slice(0, 40) || 'terminal',
        accentColor: agentInput.accentColor.slice(0, 32) || 'indigo',
        description: agentInput.description.trim().slice(0, 400),
        instructions: agentInput.instructions.trim().slice(0, 12000),
        personality: agentInput.personality.trim().slice(0, 200),
        specialization: agentInput.specialization.trim().slice(0, 120),
        welcomeMessage: agentInput.welcomeMessage.trim().slice(0, 600),
        examplePrompts: agentInput.examplePrompts.filter((p) => p.trim()).slice(0, 6),
        knowledgeFiles: agentInput.knowledgeFiles.slice(0, 5),
        visibility: agentInput.visibility,
        usageCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'agents', id), newAgent);
        return newAgent;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `agents/${id}`);
      }
    },
    [uid, profile?.displayName, user?.displayName, myAgents]
  );

  const duplicateAgent = useCallback(
    async (agent: KlyroAgent): Promise<KlyroAgent> => {
      return saveAgent({
        name: `${agent.name} Copy`.slice(0, 80),
        icon: agent.icon,
        accentColor: agent.accentColor,
        description: agent.description,
        instructions: agent.instructions,
        personality: agent.personality,
        specialization: agent.specialization,
        welcomeMessage: agent.welcomeMessage,
        examplePrompts: agent.examplePrompts,
        knowledgeFiles: agent.knowledgeFiles,
        visibility: 'private',
      });
    },
    [saveAgent]
  );

  const deleteAgent = useCallback(async (agentId: string) => {
    try {
      await deleteDoc(doc(db, 'agents', agentId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `agents/${agentId}`);
    }
  }, []);

  const addMemory = useCallback(
    async (
      category: MemoryCategory,
      title: string,
      content: string,
      sourceChatId = ''
    ): Promise<KlyroMemory> => {
      if (!uid) throw new Error('Not authenticated');
      const id = createId('mem');
      const item: KlyroMemory = {
        id,
        ownerId: uid,
        category,
        title: title.trim().slice(0, 120),
        content: content.trim().slice(0, 1500),
        sourceChatId: sourceChatId.slice(0, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'memories', id), item);
        return item;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `memories/${id}`);
      }
    },
    [uid]
  );

  const updateMemory = useCallback(
    async (
      memoryId: string,
      patch: { category: MemoryCategory; title: string; content: string }
    ) => {
      try {
        await updateDoc(doc(db, 'memories', memoryId), {
          category: patch.category,
          title: patch.title.trim().slice(0, 120),
          content: patch.content.trim().slice(0, 1500),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `memories/${memoryId}`);
      }
    },
    []
  );

  const deleteMemory = useCallback(async (memoryId: string) => {
    try {
      await deleteDoc(doc(db, 'memories', memoryId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `memories/${memoryId}`);
    }
  }, []);

  const clearAllMemories = useCallback(async () => {
    if (!uid) return;
    try {
      const batch = writeBatch(db);
      memories.forEach((m) => batch.delete(doc(db, 'memories', m.id)));
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, 'memories');
    }
  }, [uid, memories]);

  const createScript = useCallback(
    async (initial?: {
      name?: string;
      scriptType?: ScriptType;
      explorerPath?: string;
      code?: string;
    }): Promise<WorkspaceScript> => {
      if (!uid) throw new Error('Not authenticated');
      const id = createId('script');
      const nextOrder = scripts.length > 0 ? Math.max(...scripts.map((s) => s.order)) + 1 : 0;
      const scriptType: ScriptType = initial?.scriptType || 'Script';
      const defaultCode =
        initial?.code ??
        `--!strict\nlocal ReplicatedStorage = game:GetService("ReplicatedStorage")\nlocal Players = game:GetService("Players")\n\n-- Write your Roblox Luau logic here\n`;
      const newScript: WorkspaceScript = {
        id,
        ownerId: uid,
        name: (initial?.name || `Script_${scripts.length + 1}`).slice(0, 100),
        scriptType,
        explorerPath: (
          initial?.explorerPath ||
          (scriptType === 'LocalScript'
            ? 'StarterPlayer/StarterPlayerScripts'
            : scriptType === 'ModuleScript'
            ? 'ReplicatedStorage/Modules'
            : 'ServerScriptService')
        ).slice(0, 200),
        code: defaultCode.slice(0, 200000),
        order: Math.min(nextOrder, 500),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(doc(db, 'scripts', id), newScript);
        return newScript;
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `scripts/${id}`);
      }
    },
    [uid, scripts]
  );

  const updateScript = useCallback(
    async (
      scriptId: string,
      patch: Partial<Pick<WorkspaceScript, 'name' | 'scriptType' | 'explorerPath' | 'code' | 'order'>>
    ) => {
      const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (patch.name !== undefined) cleanPatch.name = patch.name.trim().slice(0, 100) || 'Untitled';
      if (patch.scriptType !== undefined) cleanPatch.scriptType = patch.scriptType;
      if (patch.explorerPath !== undefined) cleanPatch.explorerPath = patch.explorerPath.slice(0, 200);
      if (patch.code !== undefined) cleanPatch.code = patch.code.slice(0, 200000);
      if (patch.order !== undefined) cleanPatch.order = Math.max(0, Math.min(500, patch.order));
      try {
        await updateDoc(doc(db, 'scripts', scriptId), cleanPatch);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `scripts/${scriptId}`);
      }
    },
    []
  );

  const deleteScript = useCallback(async (scriptId: string) => {
    try {
      await deleteDoc(doc(db, 'scripts', scriptId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `scripts/${scriptId}`);
    }
  }, []);

  const value: KlyroStoreContextValue = {
    authReady,
    user,
    profile,
    settings,
    chats,
    myAgents,
    publicAgents,
    allAgents,
    memories,
    scripts,
    authError,
    signInWithGoogle,
    signOutUser,
    getIdToken,
    updateSettings,
    updateProfileInfo,
    toggleFavoriteAgent,
    createChat,
    renameChat,
    updateChatMeta,
    deleteChat,
    deleteAllChats,
    exportAllChats,
    saveAgent,
    duplicateAgent,
    deleteAgent,
    addMemory,
    updateMemory,
    deleteMemory,
    clearAllMemories,
    createScript,
    updateScript,
    deleteScript,
  };

  return <KlyroStoreContext.Provider value={value}>{children}</KlyroStoreContext.Provider>;
}

export function useKlyroStore() {
  const ctx = useContext(KlyroStoreContext);
  if (!ctx) {
    throw new Error('useKlyroStore must be used inside KlyroStoreProvider');
  }
  return ctx;
}
