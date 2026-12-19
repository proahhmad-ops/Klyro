import dotenv from 'dotenv';
dotenv.config();

import express, { type Request, type Response, type NextFunction } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI } from '@google/genai';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load Firebase Project ID from firebase-applet-config.json (verifyIdToken needs no IAM)
let firebaseProjectId = '';
try {
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  if (fs.existsSync(configPath)) {
    const raw = JSON.parse(fs.readFileSync(configPath, 'utf-8')) as { projectId?: string };
    if (raw.projectId && raw.projectId !== 'remixed-project-id') {
      firebaseProjectId = raw.projectId;
    }
  }
} catch (err) {
  console.error('Failed to read firebase-applet-config.json:', err);
}

const adminApp = getApps().length
  ? getApp()
  : initializeApp(firebaseProjectId ? { projectId: firebaseProjectId } : {});
const adminAuth = getAuth(adminApp);

const MODEL_NAME = 'gemini-4-hydrogen';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

interface AuthedRequest extends Request {
  uid?: string;
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      res.status(401).json({ error: 'Authentication required. Please sign in.' });
      return;
    }
    const token = header.slice('Bearer '.length).trim();
    if (!token) {
      res.status(401).json({ error: 'Invalid authorization token.' });
      return;
    }
    const decoded = await adminAuth.verifyIdToken(token);
    req.uid = decoded.uid;
    next();
  } catch (error) {
    console.error('Auth verification failed:', error);
    res.status(401).json({ error: 'Your session expired or is invalid. Please sign in again.' });
  }
}

interface KnowledgeFilePayload {
  name: string;
  content: string;
}

interface AgentPayload {
  id?: string;
  name?: string;
  specialization?: string;
  personality?: string;
  instructions?: string;
  knowledgeFiles?: KnowledgeFilePayload[];
}

interface UserSettingsPayload {
  language?: string;
  responseStyle?: 'concise' | 'balanced' | 'detailed';
  explanationLevel?: 'beginner' | 'intermediate' | 'advanced';
  codeExplanation?: 'always' | 'requested' | 'never';
  autoIncludePlacement?: boolean;
  includeComments?: boolean;
  askClarifyingQuestions?: boolean;
  preferredCodingStyle?: string;
  memoryEnabled?: boolean;
  robloxExperience?: string;
  currentProjects?: string;
  preferredScriptingStyle?: string;
  preferredExplanationStyle?: string;
  devNotes?: string;
}

interface MemoryPayload {
  category: string;
  title: string;
  content: string;
}

interface AttachmentPayload {
  name: string;
  type: 'text' | 'image';
  mimeType?: string;
  content: string;
}

interface ChatHistoryMessage {
  role: 'user' | 'assistant';
  content: string;
  attachments?: AttachmentPayload[];
}

function buildSystemInstruction(
  agent: AgentPayload | undefined,
  settings: UserSettingsPayload | undefined,
  memories: MemoryPayload[] | undefined
): string {
  const s = settings ?? {};
  const lines: string[] = [
    `You are Klyro, a specialized AI development platform built exclusively for Roblox Studio creators and Luau programmers.`,
    ``,
    `CORE ROBLOX & LUAU ENGINEERING RULES:`,
    `- Always write authentic, idiomatic Roblox Luau (using modern task.wait, task.spawn, task.defer, Luau type annotations where appropriate, :GetService(), :WaitForChild(), and proper memory/connection cleanup).`,
    `- NEVER invent, hallucinate, or guess Roblox APIs, services, properties, methods, or events. Only use real, documented Roblox Engine APIs.`,
    `- Understand Roblox client-server boundaries deeply: Server Scripts (ServerScriptService / ServerStorage), LocalScripts (StarterPlayerScripts / StarterCharacterScripts / StarterGui / ReplicatedFirst), ModuleScripts (ReplicatedStorage / ServerStorage), RemoteEvents, RemoteFunctions (with server-side sanity/validation checks against exploiters), DataStoreService (with pcall, retries, BindToClose), CollectionService, TweenService, UserInputService, ContextActionService, RunService, Tool systems, NPCs, Inventories, Simulators, Tycoons, Fishing, Leaderboards, and Multiplayer replication.`,
    `- When debugging user code: understand the user's existing logic, state the root cause clearly, and preserve working structure. When the user asks for a small change, make surgical edits instead of needlessly rewriting their entire script.`,
  ];

  if (s.autoIncludePlacement !== false) {
    lines.push(
      ``,
      `MANDATORY SCRIPT OUTPUT FORMAT (whenever you provide a complete or new Roblox script):`,
      `Before each \`\`\`luau code block, include these exact labeled lines so developers know exactly how to install it in Roblox Studio:`,
      `**Script Name:** <Name>`,
      `**Script Type:** <Script | LocalScript | ModuleScript>`,
      `**Explorer Location:** <Exact Studio path, e.g., ServerScriptService/Systems/InventoryServer>`,
      `**Required Objects & Dependencies:** <Comma-separated services, RemoteEvents, folders, or ModuleScripts needed, or "None">`,
      `Then provide the complete \`\`\`luau code block, followed by **Installation Instructions:** (concise step-by-step Explorer setup).`
    );
  }

  lines.push(
    ``,
    `USER PREFERENCES:`,
    `- Language: ${s.language || 'English'}`,
    `- Response Style: ${s.responseStyle || 'balanced'}`,
    `- Explanation Level: ${s.explanationLevel || 'intermediate'}`,
    `- Code Explanation Policy: ${s.codeExplanation === 'never' ? 'Keep prose minimal; focus primarily on code and placement.' : s.codeExplanation === 'requested' ? 'Provide brief installation notes and only deep-dive into code mechanics if requested.' : 'Explain how the system works clearly alongside the code.'}`,
    `- Include Comments Inside Code: ${s.includeComments === false ? 'Minimal or no inline comments unless critical.' : 'Include clear, helpful Luau comments explaining key sections.'}`,
    `- Preferred Coding Style: ${s.preferredCodingStyle || 'Modular OOP & Services'}`,
    s.askClarifyingQuestions
      ? `- Clarifying Questions: If the user asks for a large, ambiguous multi-script game system, briefly ask 2-3 targeted clarifying questions OR state assumptions clearly before generating huge architectures.`
      : `- Clarifying Questions: Proceed directly with well-reasoned Roblox Studio defaults without stalling with unnecessary questions.`
  );

  if (
    s.robloxExperience ||
    s.currentProjects ||
    s.preferredScriptingStyle ||
    s.preferredExplanationStyle ||
    s.devNotes
  ) {
    lines.push(``, `ABOUT THE USER & THEIR ROBLOX PROJECTS:`);
    if (s.robloxExperience) lines.push(`- Experience Level: ${s.robloxExperience}`);
    if (s.currentProjects) lines.push(`- Current Game Projects: ${s.currentProjects}`);
    if (s.preferredScriptingStyle) lines.push(`- Preferred Scripting Style: ${s.preferredScriptingStyle}`);
    if (s.preferredExplanationStyle) lines.push(`- Preferred Explanation Style: ${s.preferredExplanationStyle}`);
    if (s.devNotes) lines.push(`- Additional Dev Notes: ${s.devNotes}`);
  }

  if (s.memoryEnabled !== false && Array.isArray(memories) && memories.length > 0) {
    lines.push(``, `SAVED KLYRO MEMORY (respect these persistent facts about the user's workspace and decisions):`);
    for (const mem of memories.slice(0, 25)) {
      lines.push(`- [${mem.category}] ${mem.title}: ${mem.content}`);
    }
  }

  if (agent && agent.instructions) {
    lines.push(
      ``,
      `ACTIVE KLYRO AGENT PERSONA:`,
      `- Agent Name: ${agent.name || 'Klyro Agent'}`,
      agent.specialization ? `- Specialization: ${agent.specialization}` : '',
      agent.personality ? `- Personality & Tone: ${agent.personality}` : '',
      `- Custom Instructions:\n${agent.instructions}`
    );

    if (Array.isArray(agent.knowledgeFiles) && agent.knowledgeFiles.length > 0) {
      lines.push(``, `AGENT KNOWLEDGE FILES (reference material provided by the agent creator):`);
      for (const file of agent.knowledgeFiles.slice(0, 5)) {
        const snippet = (file.content || '').slice(0, 6000);
        lines.push(`--- File: ${file.name} ---\n${snippet}\n--- End File ---`);
      }
    }
  }

  return lines.filter(Boolean).join('\n');
}

function buildConversationInput(
  messages: ChatHistoryMessage[],
  latestAttachments: AttachmentPayload[] = []
) {
  const turns = messages.slice(-24).map((msg, idx) => {
    const isLast = idx === messages.length - 1 || idx === Math.min(messages.length, 24) - 1;
    const blocks: Array<
      | { type: 'text'; text: string }
      | { type: 'image'; mime_type: string; data: string }
    > = [];

    const attachmentsToUse =
      msg.attachments && msg.attachments.length > 0
        ? msg.attachments
        : isLast && msg.role === 'user'
        ? latestAttachments
        : [];

    for (const att of attachmentsToUse.slice(0, 5)) {
      if (att.type === 'image' && att.content && att.mimeType) {
        const base64Data = att.content.includes('base64,')
          ? att.content.split('base64,')[1]
          : att.content;
        blocks.push({
          type: 'image',
          mime_type: att.mimeType,
          data: base64Data,
        });
      } else if (att.type === 'text' && att.content) {
        blocks.push({
          type: 'text',
          text: `[Attached File: ${att.name}]\n\`\`\`luau\n${att.content.slice(0, 25000)}\n\`\`\``,
        });
      }
    }

    blocks.push({
      type: 'text',
      text: msg.content || ' ',
    });

    if (msg.role === 'user') {
      return {
        type: 'user_input' as const,
        content: blocks,
      };
    }
    return {
      type: 'model_output' as const,
      content: [{ type: 'text' as const, text: msg.content || ' ' }],
    };
  });

  return turns;
}

function formatGeminiError(error: unknown): { status: number; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  if (raw.includes('PERMISSION_DENIED') || raw.includes('API_KEY_INVALID') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Gemini API key is invalid or missing. Please verify GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'AI rate limit reached. Please wait a moment and try again.',
    };
  }
  return {
    status: 500,
    message: raw || 'An unexpected error occurred while contacting Klyro AI.',
  };
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '4mb' }));

  // Health check
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'klyro' });
  });

  // Streaming Chat Endpoint
  app.post('/api/chat/stream', requireAuth, async (req: AuthedRequest, res: Response) => {
    const { messages, agent, settings, memories, attachments } = req.body as {
      messages?: ChatHistoryMessage[];
      agent?: AgentPayload;
      settings?: UserSettingsPayload;
      memories?: MemoryPayload[];
      attachments?: AttachmentPayload[];
    };

    if (!Array.isArray(messages) || messages.length === 0) {
      res.status(400).json({ error: 'Messages array is required.' });
      return;
    }

    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    let closed = false;
    req.on('close', () => {
      closed = true;
    });

    try {
      const ai = getGeminiClient();
      const systemInstruction = buildSystemInstruction(agent, settings, memories);
      const input = buildConversationInput(messages, attachments);

      const stream = await ai.interactions.create({
        model: MODEL_NAME,
        input,
        system_instruction: systemInstruction,
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (closed) break;
        if (event.event_type === 'step.delta' && event.delta.type === 'text' && event.delta.text) {
          res.write(`data: ${JSON.stringify({ type: 'delta', text: event.delta.text })}\n\n`);
        }
      }

      if (!closed) {
        res.write(`data: ${JSON.stringify({ type: 'done' })}\n\n`);
        res.end();
      }
    } catch (error) {
      console.error('Chat stream error:', error);
      const formatted = formatGeminiError(error);
      if (!closed) {
        res.write(`data: ${JSON.stringify({ type: 'error', error: formatted.message })}\n\n`);
        res.end();
      }
    }
  });

  // Script Workspace AI Assistance
  app.post('/api/workspace/assist', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { action, code, selectedCode, scriptName, scriptType, explorerPath, prompt, settings } =
        req.body as {
          action: 'explain' | 'fix' | 'modify' | 'optimize';
          code: string;
          selectedCode?: string;
          scriptName?: string;
          scriptType?: string;
          explorerPath?: string;
          prompt?: string;
          settings?: UserSettingsPayload;
        };

      if (!code || typeof code !== 'string') {
        res.status(400).json({ error: 'Script code is required.' });
        return;
      }

      const ai = getGeminiClient();
      const focusSnippet = selectedCode && selectedCode.trim().length > 0 ? selectedCode : null;

      const taskInstructions: Record<string, string> = {
        explain:
          'Explain clearly how the focused Luau code (or full script if no selection) works, including Roblox API behavior, client/server implications, and potential edge cases. Keep updatedCode identical to the original code.',
        fix:
          'Identify any bugs, runtime errors, memory leaks, race conditions, or deprecated Roblox APIs in the script (focusing on the selected snippet if provided). Return the complete corrected script in updatedCode with minimal unnecessary changes.',
        modify:
          `Modify the script according to the user's request${focusSnippet ? ' focusing on the selected code section' : ''}. Preserve all unrelated working code and return the complete updated script in updatedCode.`,
        optimize:
          'Optimize performance, Luau type safety, memory cleanup (connections/tasks), and code clarity without breaking existing API contracts. Return the complete optimized script in updatedCode.',
      };

      const systemInstruction = [
        'You are Klyro Workspace Assistant, an expert Roblox Studio Luau engineer.',
        'Never invent Roblox APIs. Preserve exact working code outside the scope of the requested change.',
        settings?.includeComments === false
          ? 'Keep inline code comments minimal.'
          : 'Include concise, helpful Luau comments where appropriate.',
        `Explanation level: ${settings?.explanationLevel || 'intermediate'}.`,
      ].join('\n');

      const userPrompt = [
        `Action: ${action}`,
        `Script Name: ${scriptName || 'Script.luau'}`,
        `Script Type: ${scriptType || 'Script'}`,
        `Explorer Path: ${explorerPath || 'ServerScriptService'}`,
        prompt ? `User Request: ${prompt}` : '',
        taskInstructions[action] || taskInstructions.modify,
        focusSnippet ? `\nSELECTED CODE SNIPPET:\n\`\`\`luau\n${focusSnippet}\n\`\`\`` : '',
        `\nFULL SCRIPT CODE:\n\`\`\`luau\n${code.slice(0, 60000)}\n\`\`\``,
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: userPrompt,
        system_instruction: systemInstruction,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              summary: {
                type: 'string',
                description: 'A crisp 1-sentence summary of the analysis or change.',
              },
              explanation: {
                type: 'string',
                description: 'Detailed markdown explanation for the developer.',
              },
              updatedCode: {
                type: 'string',
                description: 'The complete Luau script after applying fixes/modifications (or original code if action is explain).',
              },
            },
            required: ['summary', 'explanation', 'updatedCode'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{}';
      const parsed = JSON.parse(raw) as {
        summary?: string;
        explanation?: string;
        updatedCode?: string;
      };
      res.json({
        summary: parsed.summary || 'Analysis complete.',
        explanation: parsed.explanation || '',
        updatedCode: parsed.updatedCode ?? code,
      });
    } catch (error) {
      console.error('Workspace assist error:', error);
      const formatted = formatGeminiError(error);
      res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Klyro Memory Extraction Endpoint
  app.post('/api/memory/extract', requireAuth, async (req: AuthedRequest, res: Response) => {
    try {
      const { userMessage, assistantMessage, existingMemories } = req.body as {
        userMessage: string;
        assistantMessage: string;
        existingMemories?: MemoryPayload[];
      };

      if (!userMessage || !assistantMessage) {
        res.json({ shouldSave: false, memories: [] });
        return;
      }

      const ai = getGeminiClient();
      const existingSummary = (existingMemories || [])
        .slice(0, 20)
        .map((m) => `[${m.category}] ${m.title}: ${m.content}`)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: MODEL_NAME,
        input: [
          `Extract ONLY durable, high-value facts about the developer's Roblox game, existing script structure, preferred coding style, or debugging architecture decisions from this exchange.`,
          `Do NOT extract generic questions or one-off throwaway details, and do NOT duplicate anything already in Existing Memories.`,
          existingSummary ? `\nExisting Memories:\n${existingSummary}` : '',
          `\nUser Message:\n${userMessage.slice(0, 3000)}`,
          `\nAssistant Reply:\n${assistantMessage.slice(0, 4000)}`,
        ].join('\n'),
        system_instruction:
          'You manage Klyro Memory for Roblox developers. Return at most 2 concise, non-duplicate project memories if truly valuable; otherwise return shouldSave: false and an empty array.',
        store: false,
        generation_config: { thinking_level: 'low' },
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              shouldSave: { type: 'boolean' },
              memories: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    category: {
                      type: 'string',
                      enum: ['game', 'structure', 'style', 'debug', 'detail'],
                    },
                    title: { type: 'string' },
                    content: { type: 'string' },
                  },
                  required: ['category', 'title', 'content'],
                },
              },
            },
            required: ['shouldSave', 'memories'],
          },
        },
      });

      const raw = interaction.output_text?.trim() || '{"shouldSave":false,"memories":[]}';
      const parsed = JSON.parse(raw) as {
        shouldSave?: boolean;
        memories?: Array<{ category: string; title: string; content: string }>;
      };
      res.json({
        shouldSave: Boolean(parsed.shouldSave && parsed.memories?.length),
        memories: (parsed.memories || []).slice(0, 2),
      });
    } catch (error) {
      console.error('Memory extraction failed:', error);
      res.json({ shouldSave: false, memories: [] });
    }
  });

  // Vite dev middleware or static dist serving
  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`Klyro server listening on http://0.0.0.0:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Klyro server:', err);
  process.exit(1);
});
