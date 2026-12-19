export type NavView = 'chat' | 'explore' | 'agents' | 'workspace' | 'memory' | 'settings';

export type ThemeMode = 'dark' | 'light' | 'system';
export type LandingPageOption = 'chat' | 'explore' | 'agents' | 'workspace';
export type ChatLayoutMode = 'comfortable' | 'compact';
export type ResponseStyle = 'concise' | 'balanced' | 'detailed';
export type ExplanationLevel = 'beginner' | 'intermediate' | 'advanced';
export type CodeExplanationMode = 'always' | 'requested' | 'never';
export type CodeBlockTheme = 'modern-dark' | 'midnight' | 'minimalist';
export type ScriptType = 'Script' | 'LocalScript' | 'ModuleScript';
export type MemoryCategory = 'game' | 'structure' | 'style' | 'debug' | 'detail';

export interface UserSettings {
  theme: ThemeMode;
  language: string;
  defaultLandingPage: LandingPageOption;
  chatLayout: ChatLayoutMode;
  responseStyle: ResponseStyle;
  explanationLevel: ExplanationLevel;
  codeExplanation: CodeExplanationMode;
  autoIncludePlacement: boolean;
  includeComments: boolean;
  askClarifyingQuestions: boolean;
  preferredCodingStyle: string;
  enterToSend: boolean;
  showTimestamps: boolean;
  codeBlockTheme: CodeBlockTheme;
  memoryEnabled: boolean;
  autoExtractMemory: boolean;
  robloxExperience: string;
  currentProjects: string;
  preferredScriptingStyle: string;
  preferredExplanationStyle: string;
  devNotes: string;
}

export const DEFAULT_USER_SETTINGS: UserSettings = {
  theme: 'dark',
  language: 'English',
  defaultLandingPage: 'chat',
  chatLayout: 'comfortable',
  responseStyle: 'balanced',
  explanationLevel: 'intermediate',
  codeExplanation: 'always',
  autoIncludePlacement: true,
  includeComments: true,
  askClarifyingQuestions: false,
  preferredCodingStyle: 'Modular OOP & Services',
  enterToSend: true,
  showTimestamps: true,
  codeBlockTheme: 'modern-dark',
  memoryEnabled: true,
  autoExtractMemory: true,
  robloxExperience: 'Intermediate',
  currentProjects: '',
  preferredScriptingStyle: 'Strict Luau with clear ModuleScripts and Server/Client separation',
  preferredExplanationStyle: 'Step-by-step with Explorer paths and edge cases',
  devNotes: '',
};

export interface UserProfile {
  uid: string;
  displayName: string;
  robloxHandle: string;
  photoURL: string;
  settings: UserSettings;
  favoriteAgentIds: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AttachmentItem {
  name: string;
  type: 'text' | 'image';
  mimeType: string;
  content: string;
  size: number;
}

export interface ChatThread {
  id: string;
  ownerId: string;
  title: string;
  agentId: string;
  agentName: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  chatId: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  agentId: string;
  attachments: AttachmentItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KnowledgeFile {
  name: string;
  content: string;
  size: number;
}

export interface KlyroAgent {
  id: string;
  ownerId: string;
  ownerName: string;
  name: string;
  icon: string;
  accentColor: string;
  description: string;
  instructions: string;
  personality: string;
  specialization: string;
  welcomeMessage: string;
  examplePrompts: string[];
  knowledgeFiles: KnowledgeFile[];
  visibility: 'private' | 'public';
  usageCount: number;
  isPrebuilt?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface KlyroMemory {
  id: string;
  ownerId: string;
  category: MemoryCategory;
  title: string;
  content: string;
  sourceChatId: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceScript {
  id: string;
  ownerId: string;
  name: string;
  scriptType: ScriptType;
  explorerPath: string;
  code: string;
  order: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TutorialItem {
  id: string;
  title: string;
  category: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  summary: string;
  scriptName: string;
  scriptType: ScriptType;
  explorerPath: string;
  code: string;
  prompt: string;
}
