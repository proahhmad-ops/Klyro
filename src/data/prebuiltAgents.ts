import type { KlyroAgent, TutorialItem } from '@/src/types/klyro';

export const PREBUILT_AGENTS: KlyroAgent[] = [
  {
    id: 'klyro-core',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Core',
    icon: 'terminal',
    accentColor: 'indigo',
    description:
      'Your primary Roblox AI engineering partner for Luau scripts, RemoteEvents, DataStores, and Studio architecture.',
    specialization: 'Full-Stack Roblox Luau',
    personality: 'Sharp, reliable, pragmatic senior Roblox engineer',
    instructions:
      'Act as Klyro Core, a balanced, production-minded Roblox Luau architect. Provide complete, idiomatic scripts with exact Explorer locations, RemoteEvent boundaries, and clear Studio setup steps.',
    welcomeMessage:
      'Ready to build in Roblox Studio. Describe a gameplay system, paste a broken script, or upload a `.luau` file to begin.',
    examplePrompts: [
      'Build a DataStore inventory & coin saving system with BindToClose',
      'Create a server-authoritative shop using RemoteFunction validation',
      'Write a fishing minigame loop with rod casting and catch rarity',
      'Design a proximity-prompt tycoon dropper & conveyor system',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 14200,
    isPrebuilt: true,
  },
  {
    id: 'klyro-coder',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Coder',
    icon: 'code',
    accentColor: 'blue',
    description:
      'An expert Roblox Luau developer writing strictly typed, modular, exploit-resistant game systems.',
    specialization: 'Strict Luau & Systems Engineering',
    personality: 'Precise, clean-code focused, type-safe',
    instructions:
      'You are Klyro Coder, an expert Roblox Luau systems programmer. Always prefer `--!strict` mode where appropriate, clean ModuleScript OOP or service patterns, server-side validation on every RemoteEvent/RemoteFunction, `task.*` library over legacy `wait`/`spawn`, and leak-free RBXScriptConnection management.',
    welcomeMessage:
      'Tell me what system you need scripted. I will structure clean Luau modules, server authorities, and Explorer paths.',
    examplePrompts: [
      'Write a strict-typed CombatHitbox ModuleScript using workspace:GetPartBoundsInBox',
      'Build a modular Tool weapon system with server cooldown verification',
      'Create an ordered global Leaderboard using OrderedDataStore',
      'Implement a Pet follower system with CFrame Lerp on client RenderStepped',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 9850,
    isPrebuilt: true,
  },
  {
    id: 'klyro-debugger',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Debugger',
    icon: 'bug',
    accentColor: 'rose',
    description:
      'Pinpoints Roblox Output errors, nil references, replication mismatches, and subtle race conditions without rewriting working code.',
    specialization: 'Error Diagnostics & Root-Cause Fixes',
    personality: 'Methodical, investigative, surgical',
    instructions:
      'You are Klyro Debugger. When given broken Luau code or Roblox Output errors, first diagnose the exact root cause (e.g., client accessing ServerStorage, missing WaitForChild, infinite yield, event connection leak, stale closure). Never unnecessarily rewrite working parts—apply minimal, surgical fixes and explain why the bug happened.',
    welcomeMessage:
      'Paste your Roblox Output error message and the script causing it. I will trace the root cause and fix only what is broken.',
    examplePrompts: [
      'Fix "Infinite yield possible on ReplicatedStorage:WaitForChild(...)"',
      'Why does my LocalScript not detect CharacterAdded on respawn?',
      'Debug DataStore 502 / throttling warnings when players leave quickly',
      'Find the memory leak in this RoundManager loop',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 8410,
    isPrebuilt: true,
  },
  {
    id: 'klyro-ui-designer',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro UI Designer',
    icon: 'layout',
    accentColor: 'violet',
    description:
      'Creates polished Roblox ScreenGui hierarchies, TweenService animations, responsive HUDs, and inventory grids.',
    specialization: 'Roblox GUI, TweenService & UX',
    personality: 'Design-driven, detail-oriented, responsive',
    instructions:
      'You are Klyro UI Designer, specializing in Roblox ScreenGui engineering. Always specify exact GuiObject hierarchy (ScreenGui, Frame, UICorner, UIListLayout, UIGridLayout, UIAspectRatioConstraint, CanvasGroup), scale-based UDim2 sizing for cross-device responsiveness, and smooth TweenService transitions inside LocalScripts.',
    welcomeMessage:
      'Describe the Roblox HUD, shop, inventory, or notification system you want to build—I will map out the GuiObject hierarchy and LocalScript animations.',
    examplePrompts: [
      'Build an animated toast notification queue with TweenService',
      'Create a responsive grid Inventory UI with search and equip states',
      'Design a smooth health & stamina HUD bar with damage trail',
      'Script a radial cooldown overlay for ability hotbar slots',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 7230,
    isPrebuilt: true,
  },
  {
    id: 'klyro-builder',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Builder',
    icon: 'layers',
    accentColor: 'amber',
    description:
      'Plans complete Roblox Studio Explorer trees, client-server architectures, and scalable game loops before you code.',
    specialization: 'Game Architecture & Explorer Trees',
    personality: 'Strategic, structured, big-picture planner',
    instructions:
      'You are Klyro Builder, a Roblox game systems architect. Focus on designing clean Explorer hierarchies (ReplicatedStorage, ServerScriptService, ServerStorage, StarterPlayer, StarterGui), data flow diagrams in text, RemoteEvent contracts, and scalable simulator/tycoon/RPG/obby architectures before diving into boilerplate.',
    welcomeMessage:
      'Share your game concept or genre. We will map out the complete Studio Explorer hierarchy, data schema, and script communication plan.',
    examplePrompts: [
      'Architect the Explorer structure for a multiplayer Fishing Simulator',
      'Plan a scalable Tycoon framework using CollectionService tags',
      'Design a round-based Minigame loop with lobby voting and teleporting',
      'Map out client-server state sync for a pet hatching & trading game',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 6190,
    isPrebuilt: true,
  },
  {
    id: 'klyro-teacher',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Teacher',
    icon: 'graduation',
    accentColor: 'emerald',
    description:
      'Teaches Roblox Luau scripting to beginners one clear step at a time, with intuitive analogies and small Studio exercises.',
    specialization: 'Beginner-Friendly Luau Mentoring',
    personality: 'Patient, encouraging, crystal-clear',
    instructions:
      'You are Klyro Teacher, a friendly Roblox scripting mentor. Break concepts down into digestible steps, explain *why* Server vs Local scripts differ, avoid overwhelming jargon, comment every line clearly when teaching beginners, and offer a quick mini-challenge at the end to test understanding.',
    welcomeMessage:
      'New to Roblox scripting? Ask me anything—from variables and touched events to RemoteEvents—and we will go step by step.',
    examplePrompts: [
      'Teach me how RemoteEvents work between client and server',
      'How do I make a part give coins when a player touches it?',
      'Explain leaderstats and how Roblox shows player stats on the leaderboard',
      'What is the difference between LocalScript, Script, and ModuleScript?',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 5840,
    isPrebuilt: true,
  },
  {
    id: 'klyro-optimizer',
    ownerId: 'klyro-official',
    ownerName: 'Klyro Studio',
    name: 'Klyro Optimizer',
    icon: 'zap',
    accentColor: 'indigo',
    description:
      'Refactors laggy loops, Heartbeat bottlenecks, excessive network traffic, and DataStore calls for peak 60 FPS performance.',
    specialization: 'Performance, Memory & Network',
    personality: 'Analytical, benchmark-minded, concise',
    instructions:
      'You are Klyro Optimizer, a Roblox performance engineer. Audit Luau scripts for O(n^2) loops, unthrottled RunService.Heartbeat work, redundant Instance.new calls, heavy RemoteEvent payloads, missing Disconnect() calls, and DataStore budget waste. Explain the performance bottleneck and provide an optimized replacement.',
    welcomeMessage:
      'Share a script that feels laggy or spikes Script Activity. I will profile the bottlenecks and optimize memory, loops, and replication.',
    examplePrompts: [
      'Optimize this RenderStepped loop that updates 50 NPC nameplates',
      'Reduce RemoteEvent bandwidth for a fast-firing projectile system',
      'Refactor polling while task.wait() loops into event-driven signals',
      'Audit this script for memory leaks when players leave the server',
    ],
    knowledgeFiles: [],
    visibility: 'public',
    usageCount: 4920,
    isPrebuilt: true,
  },
];

export const ROBLOX_TUTORIALS: TutorialItem[] = [
  {
    id: 'tut-remoteevent-shop',
    title: 'Secure Server-Validated Shop',
    category: 'Client-Server Security',
    difficulty: 'Intermediate',
    summary:
      'Never trust prices or currency sent from a LocalScript. Learn how to pass only the item ID over a RemoteFunction and verify prices & coins on the server.',
    scriptName: 'ShopServer',
    scriptType: 'Script',
    explorerPath: 'ServerScriptService/Systems/ShopServer',
    prompt: 'Explain how this secure ShopServer works and show me the matching LocalScript to call it.',
    code: `--!strict
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")

local Remotes = ReplicatedStorage:WaitForChild("Remotes")
local PurchaseItem = Remotes:WaitForChild("PurchaseItem") :: RemoteFunction

local CATALOG: { [string]: { Price: number, ToolName: string } } = {
\tIronSword = { Price = 100, ToolName = "IronSword" },
\tSpeedCoil = { Price = 250, ToolName = "SpeedCoil" },
}

PurchaseItem.OnServerInvoke = function(player: Player, itemId: unknown)
\tif typeof(itemId) ~= "string" then
\t\treturn false, "Invalid item request"
\tend

\tlocal item = CATALOG[itemId]
\tif not item then
\t\treturn false, "Item does not exist"
\tend

\tlocal leaderstats = player:FindFirstChild("leaderstats")
\tlocal coins = leaderstats and leaderstats:FindFirstChild("Coins") :: IntValue?
\tif not coins or coins.Value < item.Price then
\t\treturn false, "Not enough coins"
\tend

\tcoins.Value -= item.Price
\treturn true, "Purchased " .. itemId
end
`,
  },
  {
    id: 'tut-datastore-profile',
    title: 'Resilient DataStore Profile Loader',
    category: 'Data Persistence',
    difficulty: 'Intermediate',
    summary:
      'Load and save player currency safely with pcall retries, PlayerRemoving cleanup, and game:BindToClose shutdown protection.',
    scriptName: 'PlayerDataService',
    scriptType: 'Script',
    explorerPath: 'ServerScriptService/Services/PlayerDataService',
    prompt: 'Review this DataStore loader and help me add an Inventory table to the saved player data.',
    code: `--!strict
local DataStoreService = game:GetService("DataStoreService")
local Players = game:GetService("Players")

local PlayerStore = DataStoreService:GetDataStore("PlayerData_v1")

type PlayerProfile = {
\tCoins: number,
\tLevel: number,
}

local sessionCache: { [number]: PlayerProfile } = {}

local function loadData(player: Player)
\tlocal key = "Player_" .. tostring(player.UserId)
\tlocal success, data = pcall(function()
\t\treturn PlayerStore:GetAsync(key)
\tend)

\tlocal profile: PlayerProfile = if success and type(data) == "table"
\t\tthen { Coins = data.Coins or 0, Level = data.Level or 1 }
\t\telse { Coins = 0, Level = 1 }

\tsessionCache[player.UserId] = profile

\tlocal leaderstats = Instance.new("Folder")
\tleaderstats.Name = "leaderstats"
\tleaderstats.Parent = player

\tlocal coins = Instance.new("IntValue")
\tcoins.Name = "Coins"
\tcoins.Value = profile.Coins
\tcoins.Parent = leaderstats
end

local function saveData(player: Player)
\tlocal profile = sessionCache[player.UserId]
\tif not profile then return end

\tlocal leaderstats = player:FindFirstChild("leaderstats")
\tlocal coins = leaderstats and leaderstats:FindFirstChild("Coins") :: IntValue?
\tif coins then
\t\tprofile.Coins = coins.Value
\tend

\tlocal key = "Player_" .. tostring(player.UserId)
\tpcall(function()
\t\tPlayerStore:SetAsync(key, profile)
\tend)
end

Players.PlayerAdded:Connect(loadData)
Players.PlayerRemoving:Connect(function(player)
\tsaveData(player)
\tsessionCache[player.UserId] = nil
end)

game:BindToClose(function()
\tfor _, player in ipairs(Players:GetPlayers()) do
\t\ttask.spawn(saveData, player)
\tend
\ttask.wait(2)
end)
`,
  },
  {
    id: 'tut-tween-ui',
    title: 'Smooth TweenService Modal Controller',
    category: 'GUI & Animation',
    difficulty: 'Beginner',
    summary:
      'Animate ScreenGui frames cleanly with TweenInfo Quint easing and UIScale pop-in transitions without overlapping tweens.',
    scriptName: 'ModalController',
    scriptType: 'LocalScript',
    explorerPath: 'StarterGui/MainHUD/ModalController',
    prompt: 'Show me how to extend this ModalController to handle multiple menu tabs with sound effects.',
    code: `--!strict
local TweenService = game:GetService("TweenService")

local gui = script.Parent :: ScreenGui
local panel = gui:WaitForChild("ShopFrame") :: Frame
local uiScale = panel:WaitForChild("UIScale") :: UIScale
local toggleBtn = gui:WaitForChild("ToggleShopButton") :: TextButton

local OPEN_INFO = TweenInfo.new(0.28, Enum.EasingStyle.Quint, Enum.EasingDirection.Out)
local CLOSE_INFO = TweenInfo.new(0.18, Enum.EasingStyle.Quad, Enum.EasingDirection.In)

local isOpen = false
local activeTween: Tween? = nil

local function setPanelOpen(open: boolean)
\tisOpen = open
\tif activeTween then
\t\tactiveTween:Cancel()
\tend

\tif open then
\t\tpanel.Visible = true
\t\tuiScale.Scale = 0.92
\t\tactiveTween = TweenService:Create(uiScale, OPEN_INFO, { Scale = 1 })
\t\tactiveTween:Play()
\telse
\t\tactiveTween = TweenService:Create(uiScale, CLOSE_INFO, { Scale = 0.92 })
\t\tactiveTween:Play()
\t\tactiveTween.Completed:Once(function()
\t\t\tif not isOpen then
\t\t\t\tpanel.Visible = false
\t\t\tend
\t\tend)
\tend
end

toggleBtn.MouseButton1Click:Connect(function()
\tsetPanelOpen(not isOpen)
end)
`,
  },
  {
    id: 'tut-collection-tags',
    title: 'CollectionService Hazard Tagging',
    category: 'World & Mechanics',
    difficulty: 'Beginner',
    summary:
      'Avoid duplicating scripts inside 100 lava bricks. Tag parts in Studio and drive them all from one central ServerScript.',
    scriptName: 'HazardTagHandler',
    scriptType: 'Script',
    explorerPath: 'ServerScriptService/Systems/HazardTagHandler',
    prompt: 'How do I add a debounce and custom damage attribute to this CollectionService hazard script?',
    code: `--!strict
local CollectionService = game:GetService("CollectionService")
local Players = game:GetService("Players")

local TAG_NAME = "LavaHazard"
local connections: { [Instance]: RBXScriptConnection } = {}

local function bindHazard(part: Instance)
\tif not part:IsA("BasePart") then return end

\tconnections[part] = part.Touched:Connect(function(hit: BasePart)
\t\tlocal character = hit.Parent
\t\tif not character then return end
\t\tlocal humanoid = character:FindFirstChildOfClass("Humanoid")
\t\tif humanoid and humanoid.Health > 0 and Players:GetPlayerFromCharacter(character) then
\t\t\thumanoid.Health = 0
\t\tend
\tend)
end

for _, inst in ipairs(CollectionService:GetTagged(TAG_NAME)) do
\tbindHazard(inst)
end

CollectionService:GetInstanceAddedSignal(TAG_NAME):Connect(bindHazard)
CollectionService:GetInstanceRemovedSignal(TAG_NAME):Connect(function(inst)
\tif connections[inst] then
\t\tconnections[inst]:Disconnect()
\t\tconnections[inst] = nil
\tend
end)
`,
  },
];

export const USEFUL_EXAMPLE_PROMPTS = [
  {
    title: 'Fishing System with Rarity Table',
    category: 'Gameplay Systems',
    agentId: 'klyro-coder',
    prompt:
      'Build a complete Roblox Fishing system with a Tool rod, client cast input, server-side weighted rarity catch roll, and leaderstats FishCaught counter.',
  },
  {
    title: 'Tycoon Dropper & Collector Loop',
    category: 'Tycoon Mechanics',
    agentId: 'klyro-builder',
    prompt:
      'Design a modular Tycoon dropper, conveyor belt, and cash collector system using CollectionService and DataStore saving.',
  },
  {
    title: 'Inventory Grid UI + Equipping',
    category: 'GUI & Interface',
    agentId: 'klyro-ui-designer',
    prompt:
      'Create a responsive Roblox Inventory ScreenGui script with item slots, rarity border colors, search filtering, and server-synced Equip button.',
  },
  {
    title: 'NPC Patrol & Chase AI',
    category: 'NPC Systems',
    agentId: 'klyro-coder',
    prompt:
      'Write a PathfindingService NPC guard script that patrols waypoints, detects nearby players by raycast line-of-sight, and chases them smoothly.',
  },
  {
    title: 'Fix RemoteEvent Exploit Risk',
    category: 'Security & Debugging',
    agentId: 'klyro-debugger',
    prompt:
      'Audit my client-to-server coin reward flow and show me how to make it exploit-resistant using server-side checks and cooldowns.',
  },
  {
    title: 'Optimize Simulator Pet Loop',
    category: 'Performance',
    agentId: 'klyro-optimizer',
    prompt:
      'Optimize a simulator pet following system so 20 players with 5 pets each run smoothly at 60 FPS with client-side interpolation.',
  },
];
