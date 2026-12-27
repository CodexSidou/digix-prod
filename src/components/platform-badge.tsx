import type { Platform } from '@/types';

const colors: Record<Platform, string> = {
  PC: '!bg-blue-50 !border-blue-200 !text-blue-700',
  Steam: '!bg-violet-50 !border-violet-200 !text-violet-700',
  Xbox: '!bg-emerald-50 !border-emerald-200 !text-emerald-700',
  PlayStation: '!bg-indigo-50 !border-indigo-200 !text-indigo-700',
  Mobile: '!bg-cyan-50 !border-cyan-200 !text-cyan-700',
  'Cross-platform': '!bg-fuchsia-50 !border-fuchsia-200 !text-fuchsia-700'
};

export function PlatformBadge({ platform }: { platform: Platform }) {
  return <span className={`chip ${colors[platform]}`}>{platform}</span>;
}