import { useState, type FormEvent } from 'react';
import {
  CheckSquare,
  Download,
  Plus,
  Square,
  Trash2,
} from 'lucide-react';
import { CATEGORY_MAP, SERVICE_CATEGORIES } from '../data/categories';
import { exportChecklistAsMarkdown } from '../lib/exportUtils';
import { createSafeId } from '../lib/storage';
import type {
  ChecklistItem,
  ChecklistRecord,
  DecisionState,
  ServiceCategoryId,
} from '../types/homenext';
import { DecisionStateSelector } from './DecisionStateSelector';

interface MyChecklistsViewProps {
  checklists: ChecklistRecord[];
  onSaveChecklist: (checklist: Omit<ChecklistRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteChecklist: (id: string) => Promise<void>;
}

export function MyChecklistsView({
  checklists,
  onSaveChecklist,
  onDeleteChecklist,
}: MyChecklistsViewProps) {
  const [selectedId, setSelectedId] = useState<string>(checklists[0]?.id || '');
  const [newTitle, setNewTitle] = useState('');
  const [newCategory, setNewCategory] = useState<ServiceCategoryId>('AC Repair & Servicing');
  const [customTaskText, setCustomTaskText] = useState('');
  const [customTaskPhase, setCustomTaskPhase] = useState<ChecklistItem['phase']>('Before Service');

  const activeChecklist =
    checklists.find((c) => c.id === selectedId) || checklists[0] || null;

  const handleCreateChecklist = async (e: FormEvent) => {
    e.preventDefault();
    const template = CATEGORY_MAP[newCategory];
    const id = createSafeId('chk');
    await onSaveChecklist({
      id,
      title: newTitle.trim() || `${newCategory} Checklist`,
      category: newCategory,
      decisionState: 'not_sure',
      reminderDate: '',
      summary: template.tagline,
      items: template.starterChecklist.map((item) => ({
        id: createSafeId('task'),
        phase: item.phase,
        label: item.label,
        done: false,
      })),
    });
    setNewTitle('');
    setSelectedId(id);
  };

  const toggleItem = async (checklist: ChecklistRecord, itemId: string) => {
    const nextItems = checklist.items.map((item) =>
      item.id === itemId ? { ...item, done: !item.done } : item
    );
    await onSaveChecklist({ ...checklist, items: nextItems });
  };

  const addCustomTask = async (e: FormEvent, checklist: ChecklistRecord) => {
    e.preventDefault();
    const label = customTaskText.trim();
    if (!label) return;
    const nextItems: ChecklistItem[] = [
      ...checklist.items,
      {
        id: createSafeId('task'),
        phase: customTaskPhase,
        label,
        done: false,
        custom: true,
      },
    ];
    await onSaveChecklist({ ...checklist, items: nextItems });
    setCustomTaskText('');
  };

  const removeTask = async (checklist: ChecklistRecord, itemId: string) => {
    const nextItems = checklist.items.filter((item) => item.id !== itemId);
    await onSaveChecklist({ ...checklist, items: nextItems });
  };

  const updateDecisionState = async (
    checklist: ChecklistRecord,
    nextState: DecisionState,
    nextReminderDate?: string
  ) => {
    await onSaveChecklist({
      ...checklist,
      decisionState: nextState,
      reminderDate: nextReminderDate !== undefined ? nextReminderDate : checklist.reminderDate,
    });
  };

  const doneCount = activeChecklist ? activeChecklist.items.filter((i) => i.done).length : 0;
  const totalCount = activeChecklist ? activeChecklist.items.length : 0;
  const pct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My Checklists
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Interactive preparation and work-approval checklists saved automatically across sessions.
          </p>
        </div>
      </div>

      {/* Create Checklist Strip */}
      <form
        onSubmit={(e) => void handleCreateChecklist(e)}
        className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-wrap items-end gap-3"
      >
        <div className="flex-1 min-w-[200px] space-y-1">
          <label htmlFor="chk-new-title" className="text-xs font-medium text-slate-700">
            Checklist title
          </label>
          <input
            id="chk-new-title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g., Bedroom Split AC Summer Check"
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
          />
        </div>

        <div className="w-full sm:w-56 space-y-1">
          <label htmlFor="chk-new-cat" className="text-xs font-medium text-slate-700">
            Category template
          </label>
          <select
            id="chk-new-cat"
            value={newCategory}
            onChange={(e) => setNewCategory(e.target.value as ServiceCategoryId)}
            className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
          >
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Create checklist</span>
        </button>
      </form>

      {checklists.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-3">
          <CheckSquare className="w-9 h-9 text-slate-400 mx-auto" />
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No checklists saved yet
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Create a checklist above from any of the 13 categories, or ask HomeNext to generate one tailored to your conversation.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Checklist List */}
          <div className="lg:col-span-4 space-y-2">
            {checklists.map((chk) => {
              const done = chk.items.filter((i) => i.done).length;
              const total = chk.items.length;
              const itemPct = total > 0 ? Math.round((done / total) * 100) : 0;
              const isSelected = activeChecklist?.id === chk.id;

              return (
                <button
                  key={chk.id}
                  type="button"
                  onClick={() => setSelectedId(chk.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white border-[#0F766E]'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                    <span className="truncate">{chk.category}</span>
                    <span className="font-mono tabular-nums">{itemPct}%</span>
                  </div>
                  <h3 className="font-display text-sm font-semibold text-slate-900 mt-1 truncate">
                    {chk.title}
                  </h3>
                  <div className="w-full h-1.5 bg-slate-100 rounded-full mt-2.5 overflow-hidden">
                    <div
                      className="h-full bg-[#0F766E] transition-all"
                      style={{ width: `${itemPct}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Active Checklist Editor */}
          {activeChecklist && (
            <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-slate-200">
                <div>
                  <p className="text-xs text-slate-500">
                    {activeChecklist.category} ·{' '}
                    <span className="font-mono tabular-nums">
                      {doneCount}/{totalCount} completed ({pct}%)
                    </span>
                  </p>
                  <h2 className="font-display text-xl font-bold text-slate-900 mt-1">
                    {activeChecklist.title}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => exportChecklistAsMarkdown(activeChecklist)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export Markdown</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteChecklist(activeChecklist.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer whitespace-nowrap"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>

              {/* Decision State Switcher */}
              <div className="space-y-2">
                <h3 className="text-xs font-semibold text-slate-900">Your Decision State</h3>
                <DecisionStateSelector
                  value={activeChecklist.decisionState}
                  reminderDate={activeChecklist.reminderDate}
                  onChange={(nextState, nextDate) =>
                    void updateDecisionState(activeChecklist, nextState, nextDate)
                  }
                />
              </div>

              {/* Interactive Checklist Items */}
              <div className="space-y-2">
                {activeChecklist.items.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 hover:bg-slate-50/70 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => void toggleItem(activeChecklist, item.id)}
                      className="flex items-start gap-3 text-left flex-1 cursor-pointer"
                    >
                      {item.done ? (
                        <CheckSquare className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
                      ) : (
                        <Square className="w-5 h-5 text-slate-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <span className="text-[11px] font-medium text-slate-500 block">
                          {item.phase}
                          {item.custom ? ' · Custom' : ''}
                        </span>
                        <span
                          className={`text-sm ${
                            item.done ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {item.label}
                        </span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => void removeTask(activeChecklist, item.id)}
                      className="p-1 text-slate-400 hover:text-red-600 cursor-pointer shrink-0"
                      aria-label="Remove task"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Add Custom Task */}
              <form
                onSubmit={(e) => void addCustomTask(e, activeChecklist)}
                className="pt-4 border-t border-slate-200 flex flex-wrap items-center gap-2"
              >
                <select
                  aria-label="Task phase"
                  value={customTaskPhase}
                  onChange={(e) => setCustomTaskPhase(e.target.value as ChecklistItem['phase'])}
                  className="px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg text-slate-900"
                >
                  <option value="Before Service">Before Service</option>
                  <option value="Before Approving Work">Before Approving Work</option>
                  <option value="After Service">After Service</option>
                  <option value="Observation">Observation</option>
                </select>
                <input
                  type="text"
                  value={customTaskText}
                  onChange={(e) => setCustomTaskText(e.target.value)}
                  placeholder="Add a custom task to this checklist..."
                  className="flex-1 min-w-[200px] px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
                <button
                  type="submit"
                  disabled={!customTaskText.trim()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add task</span>
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
