import React from 'react';

const KEYWORDS = new Set([
  'local',
  'function',
  'end',
  'if',
  'then',
  'else',
  'elseif',
  'for',
  'in',
  'do',
  'while',
  'repeat',
  'until',
  'return',
  'break',
  'continue',
  'type',
  'export',
  'and',
  'or',
  'not',
]);

const LITERALS = new Set(['true', 'false', 'nil', 'self']);

const ROBLOX_GLOBALS = new Set([
  'game',
  'workspace',
  'script',
  'plugin',
  'shared',
  '_G',
  'Instance',
  'Vector3',
  'Vector2',
  'CFrame',
  'Color3',
  'BrickColor',
  'UDim2',
  'UDim',
  'Rect',
  'Ray',
  'RaycastParams',
  'OverlapParams',
  'TweenInfo',
  'NumberRange',
  'NumberSequence',
  'ColorSequence',
  'Enum',
  'task',
  'math',
  'table',
  'string',
  'coroutine',
  'bit32',
  'utf8',
  'debug',
  'os',
  'ipairs',
  'pairs',
  'next',
  'select',
  'typeof',
  'type',
  'tonumber',
  'tostring',
  'pcall',
  'xpcall',
  'error',
  'warn',
  'print',
  'assert',
  'require',
  'setmetatable',
  'getmetatable',
  'rawget',
  'rawset',
]);

const SERVICES = new Set([
  'ReplicatedStorage',
  'ServerScriptService',
  'ServerStorage',
  'StarterPlayer',
  'StarterPlayerScripts',
  'StarterCharacterScripts',
  'StarterGui',
  'StarterPack',
  'Players',
  'RunService',
  'UserInputService',
  'ContextActionService',
  'TweenService',
  'DataStoreService',
  'MarketplaceService',
  'CollectionService',
  'PathfindingService',
  'PhysicsService',
  'HttpService',
  'SoundService',
  'Lighting',
  'Debris',
  'ProximityPromptService',
]);

interface Token {
  type: 'comment' | 'string' | 'keyword' | 'literal' | 'global' | 'service' | 'number' | 'method' | 'operator' | 'plain';
  text: string;
}

export function tokenizeLuauLine(line: string, inBlockComment: boolean): { tokens: Token[]; endsInBlockComment: boolean } {
  const tokens: Token[] = [];
  let i = 0;
  let block = inBlockComment;

  if (block) {
    const closeIdx = line.indexOf(']]');
    if (closeIdx === -1) {
      return { tokens: [{ type: 'comment', text: line }], endsInBlockComment: true };
    }
    tokens.push({ type: 'comment', text: line.slice(0, closeIdx + 2) });
    i = closeIdx + 2;
    block = false;
  }

  while (i < line.length) {
    // Block comment start
    if (line.startsWith('--[[', i)) {
      const closeIdx = line.indexOf(']]', i + 4);
      if (closeIdx === -1) {
        tokens.push({ type: 'comment', text: line.slice(i) });
        return { tokens, endsInBlockComment: true };
      }
      tokens.push({ type: 'comment', text: line.slice(i, closeIdx + 2) });
      i = closeIdx + 2;
      continue;
    }

    // Single-line comment
    if (line.startsWith('--', i)) {
      tokens.push({ type: 'comment', text: line.slice(i) });
      break;
    }

    // Strings ("...", '...', `...`)
    const ch = line[i];
    if (ch === '"' || ch === "'" || ch === '`') {
      const quote = ch;
      let j = i + 1;
      while (j < line.length) {
        if (line[j] === '\\') {
          j += 2;
          continue;
        }
        if (line[j] === quote) {
          j++;
          break;
        }
        j++;
      }
      tokens.push({ type: 'string', text: line.slice(i, j) });
      i = j;
      continue;
    }

    // Numbers (hex, binary, float, int)
    if (/[0-9]/.test(ch)) {
      const match = line.slice(i).match(/^(0x[0-9a-fA-F_]+|0b[01_]+|[0-9][0-9_]*(\.[0-9_]+)?([eE][+-]?[0-9_]+)?)/);
      if (match) {
        tokens.push({ type: 'number', text: match[0] });
        i += match[0].length;
        continue;
      }
    }

    // Method call :MethodName
    if (ch === ':' && /[a-zA-Z_]/.test(line[i + 1] || '')) {
      const match = line.slice(i + 1).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      if (match) {
        tokens.push({ type: 'operator', text: ':' });
        tokens.push({ type: 'method', text: match[0] });
        i += 1 + match[0].length;
        continue;
      }
    }

    // Identifiers & Keywords
    if (/[a-zA-Z_]/.test(ch)) {
      const match = line.slice(i).match(/^[a-zA-Z_][a-zA-Z0-9_]*/);
      if (match) {
        const word = match[0];
        let type: Token['type'] = 'plain';
        if (KEYWORDS.has(word)) type = 'keyword';
        else if (LITERALS.has(word)) type = 'literal';
        else if (SERVICES.has(word)) type = 'service';
        else if (ROBLOX_GLOBALS.has(word)) type = 'global';
        tokens.push({ type, text: word });
        i += word.length;
        continue;
      }
    }

    // Operators / punctuation
    if (/[=+\-*/%^#<>~.:,;()[\]{}]/.test(ch)) {
      tokens.push({ type: 'operator', text: ch });
      i++;
      continue;
    }

    // Whitespace or other
    const wsMatch = line.slice(i).match(/^\s+/);
    if (wsMatch) {
      tokens.push({ type: 'plain', text: wsMatch[0] });
      i += wsMatch[0].length;
      continue;
    }

    tokens.push({ type: 'plain', text: ch });
    i++;
  }

  return { tokens, endsInBlockComment: false };
}

const TOKEN_COLORS: Record<Token['type'], string> = {
  comment: 'text-slate-500 italic',
  string: 'text-emerald-400',
  keyword: 'text-violet-400 font-medium',
  literal: 'text-amber-300',
  global: 'text-sky-400',
  service: 'text-indigo-300',
  number: 'text-amber-400',
  method: 'text-blue-300',
  operator: 'text-slate-400',
  plain: 'text-slate-100',
};

const LIGHT_TOKEN_COLORS: Record<Token['type'], string> = {
  comment: 'text-slate-400 italic',
  string: 'text-emerald-700',
  keyword: 'text-violet-700 font-medium',
  literal: 'text-amber-700',
  global: 'text-sky-700',
  service: 'text-indigo-700',
  number: 'text-amber-600',
  method: 'text-blue-700',
  operator: 'text-slate-500',
  plain: 'text-slate-900',
};

export function highlightLuauLines(code: string, lightMode = false): React.ReactNode[] {
  const lines = code.split('\n');
  let inBlockComment = false;
  const palette = lightMode ? LIGHT_TOKEN_COLORS : TOKEN_COLORS;

  return lines.map((line, lineIdx) => {
    const { tokens, endsInBlockComment } = tokenizeLuauLine(line, inBlockComment);
    inBlockComment = endsInBlockComment;

    return (
      <div key={lineIdx} className="leading-[1.6] min-h-[1.6em]">
        {tokens.length === 0 ? (
          <span>{' '}</span>
        ) : (
          tokens.map((tok, tokIdx) => (
            <span key={tokIdx} className={palette[tok.type]}>
              {tok.text}
            </span>
          ))
        )}
      </div>
    );
  });
}
