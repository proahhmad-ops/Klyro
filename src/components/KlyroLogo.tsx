import {
  Code2,
  Bug,
  Layout,
  Layers,
  GraduationCap,
  Zap,
  Sparkles,
  Shield,
  Database,
  Cpu,
  Terminal,
  Compass,
  Wand2,
} from 'lucide-react';

export function KlyroLogo({ size = 28, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="klyroGradA" x1="4" y1="4" x2="32" y2="32" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#6366F1" />
          <stop offset="55%" stopColor="#7C3AED" />
          <stop offset="100%" stopColor="#3B82F6" />
        </linearGradient>
        <linearGradient id="klyroGradB" x1="12" y1="8" x2="28" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C4B5FD" />
          <stop offset="100%" stopColor="#93C5FD" />
        </linearGradient>
      </defs>
      <rect x="2" y="2" width="32" height="32" rx="9" fill="url(#klyroGradA)" />
      <rect
        x="2.5"
        y="2.5"
        width="31"
        height="31"
        rx="8.5"
        stroke="white"
        strokeOpacity="0.18"
        strokeWidth="1"
      />
      <path
        d="M11.5 10.5V25.5M11.5 18L19.5 10.5M15 14.8L22.5 25.5"
        stroke="white"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M23.5 10.5L26 13L23.5 15.5"
        stroke="url(#klyroGradB)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ICON_MAP: Record<string, typeof Code2> = {
  code: Code2,
  bug: Bug,
  layout: Layout,
  layers: Layers,
  graduation: GraduationCap,
  zap: Zap,
  sparkles: Sparkles,
  shield: Shield,
  database: Database,
  cpu: Cpu,
  terminal: Terminal,
  compass: Compass,
  wand: Wand2,
};

export const AGENT_ICON_KEYS = Object.keys(ICON_MAP);

export function AgentIcon({
  icon,
  className = 'w-4 h-4',
}: {
  icon: string;
  className?: string;
}) {
  const IconComp = ICON_MAP[icon] || Terminal;
  return <IconComp className={className} />;
}

export const ACCENT_COLORS: Record<
  string,
  { bg: string; text: string; border: string; ring: string; dot: string }
> = {
  indigo: {
    bg: 'bg-indigo-500/12',
    text: 'text-indigo-400',
    border: 'border-indigo-500/25',
    ring: 'ring-indigo-500/30',
    dot: 'bg-indigo-500',
  },
  violet: {
    bg: 'bg-violet-500/12',
    text: 'text-violet-400',
    border: 'border-violet-500/25',
    ring: 'ring-violet-500/30',
    dot: 'bg-violet-500',
  },
  blue: {
    bg: 'bg-blue-500/12',
    text: 'text-blue-400',
    border: 'border-blue-500/25',
    ring: 'ring-blue-500/30',
    dot: 'bg-blue-500',
  },
  emerald: {
    bg: 'bg-emerald-500/12',
    text: 'text-emerald-400',
    border: 'border-emerald-500/25',
    ring: 'ring-emerald-500/30',
    dot: 'bg-emerald-500',
  },
  amber: {
    bg: 'bg-amber-500/12',
    text: 'text-amber-400',
    border: 'border-amber-500/25',
    ring: 'ring-amber-500/30',
    dot: 'bg-amber-500',
  },
  rose: {
    bg: 'bg-rose-500/12',
    text: 'text-rose-400',
    border: 'border-rose-500/25',
    ring: 'ring-rose-500/30',
    dot: 'bg-rose-500',
  },
};

export function getAccentClasses(color?: string) {
  return ACCENT_COLORS[color || 'indigo'] || ACCENT_COLORS.indigo;
}
