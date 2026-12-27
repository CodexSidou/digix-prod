import { Database } from 'lucide-react';

export function SetupNotice({ title = 'Database not connected', hint }: { title?: string; hint: string }) {
  return (
    <div className="rounded-2xl p-6 border border-amber-200 bg-amber-50">
      <div className="flex items-start gap-3.5">
        <div className="h-9 w-9 rounded-xl bg-amber-100 border border-amber-200 grid place-items-center text-amber-700 shrink-0">
          <Database size={18} />
        </div>
        <div>
          <h2 className="font-semibold text-amber-900">{title}</h2>
          <p className="text-sm text-amber-800 mt-1 leading-6 break-words">{hint}</p>
        </div>
      </div>
    </div>
  );
}
