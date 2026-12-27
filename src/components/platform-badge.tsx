import type { Platform } from '@/types';

const colors: Record<Platform, string> = {
  PC: '!bg-blue-500/20 !border-blue-400/35 !text-blue-200',
  Steam: '!bg-violet-500/25 !border-violet-400/35 !text-violet-100',
  Xbox: '!bg-emerald-500/20 !border-emerald-400/35 !text-emerald-200',
  PlayStation: '!bg-indigo-500/25 !border-indigo-400/35 !text-indigo-100',
  Mobile: '!bg-cyan-500/20 !border-cyan-400/35 !text-cyan-100',
  'Cross-platform': '!bg-fuchsia-500/20 !border-fuchsia-400/35 !text-fuchsia-100'
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  return <span className={`chip ${colors[platform]}`}>{platform}</span>;
}
