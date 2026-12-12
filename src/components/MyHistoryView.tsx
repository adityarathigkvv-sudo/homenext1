import { useEffect, useState, type FormEvent } from 'react';
import {
  Download,
  Edit3,
  History,
  MessageSquare,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/categories';
import { exportServiceHistoryAsCsv } from '../lib/exportUtils';
import { createSafeId } from '../lib/storage';
import type {
  CurrencyCode,
  ServiceCategoryId,
  ServiceHistoryRecord,
} from '../types/homenext';

interface MyHistoryViewProps {
  records: ServiceHistoryRecord[];
  defaultCurrency: CurrencyCode;
  prefillRecord?: Partial<ServiceHistoryRecord> | null;
  onConsumePrefill: () => void;
  onSaveRecord: (record: Omit<ServiceHistoryRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteRecord: (id: string) => Promise<void>;
  onReuseInAssistant: (record: ServiceHistoryRecord) => void;
}

export function MyHistoryView({
  records,
  defaultCurrency,
  prefillRecord,
  onConsumePrefill,
  onSaveRecord,
  onDeleteRecord,
  onReuseInAssistant,
}: MyHistoryViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('ALL');

  const [editingId, setEditingId] = useState('');
  const [category, setCategory] = useState<ServiceCategoryId>('AC Repair & Servicing');
  const [serviceDate, setServiceDate] = useState(new Date().toISOString().slice(0, 10));
  const [previousProblem, setPreviousProblem] = useState('');
  const [workPerformed, setWorkPerformed] = useState('');
  const [productsUsed, setProductsUsed] = useState('');
  const [importantInstructions, setImportantInstructions] = useState('');
  const [warrantyDetails, setWarrantyDetails] = useState('');
  const [futureNotes, setFutureNotes] = useState('');
  const [costPaid, setCostPaid] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);

  useEffect(() => {
    setCurrency(defaultCurrency);
  }, [defaultCurrency]);

  useEffect(() => {
    if (prefillRecord) {
      if (prefillRecord.category) setCategory(prefillRecord.category);
      if (prefillRecord.previousProblem) setPreviousProblem(prefillRecord.previousProblem);
      onConsumePrefill();
    }
  }, [prefillRecord, onConsumePrefill]);

  const resetForm = () => {
    setEditingId('');
    setCategory('AC Repair & Servicing');
    setServiceDate(new Date().toISOString().slice(0, 10));
    setPreviousProblem('');
    setWorkPerformed('');
    setProductsUsed('');
    setImportantInstructions('');
    setWarrantyDetails('');
    setFutureNotes('');
    setCostPaid('0');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!previousProblem.trim()) return;
    await onSaveRecord({
      id: editingId || createSafeId('hist'),
      category,
      serviceDate,
      previousProblem: previousProblem.trim(),
      workPerformed: workPerformed.trim(),
      productsUsed: productsUsed.trim(),
      importantInstructions: importantInstructions.trim(),
      warrantyDetails: warrantyDetails.trim(),
      futureNotes: futureNotes.trim(),
      costPaid: Math.max(0, Number(costPaid) || 0),
      currency,
    });
    resetForm();
  };

  const startEdit = (rec: ServiceHistoryRecord) => {
    setEditingId(rec.id);
    setCategory(rec.category);
    setServiceDate(rec.serviceDate);
    setPreviousProblem(rec.previousProblem);
    setWorkPerformed(rec.workPerformed);
    setProductsUsed(rec.productsUsed);
    setImportantInstructions(rec.importantInstructions);
    setWarrantyDetails(rec.warrantyDetails);
    setFutureNotes(rec.futureNotes);
    setCostPaid(String(rec.costPaid || 0));
    setCurrency((rec.currency as CurrencyCode) || defaultCurrency);
    document.getElementById('history-entry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const filteredRecords = records.filter((rec) => {
    const matchesCat = filterCategory === 'ALL' || rec.category === filterCategory;
    const term = searchTerm.trim().toLowerCase();
    if (!term) return matchesCat;
    const haystack = [
      rec.category,
      rec.previousProblem,
      rec.workPerformed,
      rec.productsUsed,
      rec.importantInstructions,
      rec.warrantyDetails,
      rec.futureNotes,
    ]
      .join(' ')
      .toLowerCase();
    return matchesCat && haystack.includes(term);
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My History — Personal Service Memory
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Keep track of past repairs, materials used, warranties, and notes so HomeNext remembers what worked last time.
          </p>
        </div>

        <button
          type="button"
          disabled={filteredRecords.length === 0}
          onClick={() => exportServiceHistoryAsCsv(filteredRecords)}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV ({filteredRecords.length})</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Add / Edit Form */}
        <form
          id="history-entry-form"
          onSubmit={(e) => void handleSubmit(e)}
          className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-3.5"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {editingId ? 'Edit Service Record' : 'Add Service Record'}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                Cancel edit
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="h-cat" className="text-xs font-medium text-slate-700">
                Service category
              </label>
              <select
                id="h-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value as ServiceCategoryId)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="h-date" className="text-xs font-medium text-slate-700">
                Service date
              </label>
              <input
                id="h-date"
                type="date"
                required
                value={serviceDate}
                onChange={(e) => setServiceDate(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="h-prob" className="text-xs font-medium text-slate-700">
              Previous problem *
            </label>
            <input
              id="h-prob"
              type="text"
              required
              value={previousProblem}
              onChange={(e) => setPreviousProblem(e.target.value)}
              placeholder="e.g., Master bedroom AC cooling dropped & indoor drain dripped"
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label htmlFor="h-work" className="text-xs font-medium text-slate-700">
              Work performed
            </label>
            <textarea
              id="h-work"
              rows={2}
              value={workPerformed}
              onChange={(e) => setWorkPerformed(e.target.value)}
              placeholder="e.g., Jet-cleaned indoor evaporator coil and cleared drain line"
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="h-prod" className="text-xs font-medium text-slate-700">
                Products / materials used
              </label>
              <input
                id="h-prod"
                type="text"
                value={productsUsed}
                onChange={(e) => setProductsUsed(e.target.value)}
                placeholder="e.g., R32 refrigerant, foam cleaner"
                className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label htmlFor="h-war" className="text-xs font-medium text-slate-700">
                Warranty details
              </label>
              <input
                id="h-war"
                type="text"
                value={warrantyDetails}
                onChange={(e) => setWarrantyDetails(e.target.value)}
                placeholder="e.g., 90 days on drain leak"
                className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <div>
            <label htmlFor="h-inst" className="text-xs font-medium text-slate-700">
              Important instructions
            </label>
            <input
              id="h-inst"
              type="text"
              value={importantInstructions}
              onChange={(e) => setImportantInstructions(e.target.value)}
              placeholder="e.g., Keep outdoor unit fins clear of balcony plants"
              className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div>
            <label htmlFor="h-notes" className="text-xs font-medium text-slate-700">
              Notes for future services
            </label>
            <input
              id="h-notes"
              type="text"
              value={futureNotes}
              onChange={(e) => setFutureNotes(e.target.value)}
              placeholder="e.g., Ask technician to check capacitor next summer"
              className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="h-cost" className="text-xs font-medium text-slate-700">
                Amount paid (optional)
              </label>
              <input
                id="h-cost"
                type="number"
                min="0"
                step="any"
                value={costPaid}
                onChange={(e) => setCostPaid(e.target.value)}
                className="mt-1 w-full px-3 py-2 text-xs font-mono tabular-nums bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="h-curr" className="text-xs font-medium text-slate-700">
                Currency
              </label>
              <select
                id="h-curr"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full px-3 py-2 text-xs bg-white border border-slate-300 rounded-lg"
              >
                {(['INR', 'USD', 'GBP', 'EUR', 'AED', 'SGD'] as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={!previousProblem.trim()}
            className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{editingId ? 'Save changes' : 'Save service record'}</span>
          </button>
        </form>

        {/* Search & Records List */}
        <div className="lg:col-span-7 space-y-4">
          <div className="flex flex-wrap gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search service problems, materials, warranties..."
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <select
              aria-label="Filter history by category"
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="ALL">All categories</option>
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>

          {filteredRecords.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
              <History className="w-8 h-8 text-slate-400 mx-auto" />
              <h3 className="font-display text-base font-semibold text-slate-900">
                {records.length === 0 ? 'No service history saved yet' : 'No records match your search'}
              </h3>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Save details of past servicing, repairs, warranties, and notes on the left so HomeNext can reference them whenever a similar problem comes up.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredRecords.map((rec) => (
                <div
                  key={rec.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {rec.serviceDate} · {rec.category}
                        {rec.costPaid > 0 ? ` · ${rec.currency} ${rec.costPaid.toLocaleString()}` : ''}
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 mt-1">
                        {rec.previousProblem}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onReuseInAssistant(rec)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/15 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <MessageSquare className="w-3.5 h-3.5" />
                        <span>Reuse in chat</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => startEdit(rec)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 rounded-lg cursor-pointer"
                        aria-label={`Edit ${rec.previousProblem}`}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteRecord(rec.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        aria-label={`Delete ${rec.previousProblem}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {rec.workPerformed && (
                    <p className="text-sm text-slate-700 leading-relaxed">
                      <span className="font-semibold text-slate-900">Work done: </span>
                      {rec.workPerformed}
                    </p>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    {rec.productsUsed && (
                      <div>
                        <span className="font-semibold text-slate-800">Materials: </span>
                        {rec.productsUsed}
                      </div>
                    )}
                    {rec.warrantyDetails && (
                      <div>
                        <span className="font-semibold text-slate-800">Warranty: </span>
                        {rec.warrantyDetails}
                      </div>
                    )}
                    {rec.importantInstructions && (
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-slate-800">Instructions: </span>
                        {rec.importantInstructions}
                      </div>
                    )}
                    {rec.futureNotes && (
                      <div className="sm:col-span-2">
                        <span className="font-semibold text-slate-800">Future notes: </span>
                        {rec.futureNotes}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
