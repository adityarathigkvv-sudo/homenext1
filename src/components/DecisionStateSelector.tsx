import { Calendar, CheckCircle2, Clock, HelpCircle, PauseCircle } from 'lucide-react';
import type { DecisionState } from '../types/homenext';

interface DecisionStateSelectorProps {
  value: DecisionState;
  reminderDate?: string;
  onChange: (nextState: DecisionState, nextReminderDate?: string) => void;
  compact?: boolean;
}

const DECISION_OPTIONS: Array<{
  id: DecisionState;
  code: string;
  label: string;
  guidance: string;
  icon: typeof CheckCircle2;
}> = [
  {
    id: 'need_now',
    code: 'A',
    label: 'Need Now',
    guidance: 'Focus on safety checks, preparation tasks, and clear scope questions before anyone visits.',
    icon: CheckCircle2,
  },
  {
    id: 'need_later',
    code: 'B',
    label: 'Need Later',
    guidance: 'Save your plan and optionally set a reminder date so everything is ready when you are.',
    icon: Clock,
  },
  {
    id: 'not_sure',
    code: 'C',
    label: 'Not Sure',
    guidance: 'List what to observe first so you can tell whether a quick check or a specialist visit makes sense.',
    icon: HelpCircle,
  },
  {
    id: 'no_need_now',
    code: 'D',
    label: 'No Need Right Now',
    guidance: 'Totally fine. Save your notes for reference without any pressure to book or spend.',
    icon: PauseCircle,
  },
];

export function DecisionStateSelector({
  value,
  reminderDate = '',
  onChange,
  compact = false,
}: DecisionStateSelectorProps) {
  const activeOption = DECISION_OPTIONS.find((o) => o.id === value) || DECISION_OPTIONS[0];

  return (
    <div className="space-y-3">
      <div className={`grid gap-2 ${compact ? 'grid-cols-2' : 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'}`}>
        {DECISION_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id, reminderDate)}
              className={`text-left p-3 rounded-xl border transition-colors cursor-pointer ${
                active
                  ? 'border-[#0F766E] bg-[#0F766E]/5 text-slate-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-mono text-slate-500">{opt.code}</span>
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#0F766E]' : 'text-slate-400'}`} />
              </div>
              <div className="text-sm font-semibold text-slate-900 whitespace-nowrap truncate">
                {opt.label}
              </div>
            </button>
          );
        })}
      </div>

      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-2">
        <p className="leading-relaxed">
          <span className="font-semibold text-slate-900">{activeOption.label}: </span>
          {activeOption.guidance}
        </p>
        {value === 'need_later' && (
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <label className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700">
              <Calendar className="w-3.5 h-3.5 text-[#0F766E]" />
              <span>Optional reminder date</span>
            </label>
            <input
              type="date"
              value={reminderDate}
              onChange={(e) => onChange('need_later', e.target.value)}
              className="px-2.5 py-1.5 text-xs bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        )}
      </div>
    </div>
  );
}
