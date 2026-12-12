import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  ImagePlus,
  Loader2,
  Package,
  Plus,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { CATEGORY_MAP, SERVICE_CATEGORIES } from '../data/categories';
import { createSafeId } from '../lib/storage';
import type {
  ChecklistRecord,
  OwnedProductRecord,
  ServiceCategoryId,
} from '../types/homenext';

interface MyServicesViewProps {
  initialCategory?: ServiceCategoryId;
  ownedProducts: OwnedProductRecord[];
  onSaveProduct: (product: Omit<OwnedProductRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteProduct: (id: string) => Promise<void>;
  onAskAboutCategory: (category: ServiceCategoryId, prompt?: string) => void;
  onSaveStarterChecklist: (checklist: Omit<ChecklistRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onOpenCostComparison: (category: ServiceCategoryId) => void;
}

export function MyServicesView({
  initialCategory,
  ownedProducts,
  onSaveProduct,
  onDeleteProduct,
  onAskAboutCategory,
  onSaveStarterChecklist,
  onOpenCostComparison,
}: MyServicesViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryId>(
    initialCategory || 'AC Repair & Servicing'
  );
  const [checklistSavedMsg, setChecklistSavedMsg] = useState(false);

  // Owned product form
  const [productName, setProductName] = useState('');
  const [productCategory, setProductCategory] = useState<ServiceCategoryId>('Home Cleaning');
  const [productDetails, setProductDetails] = useState('');
  const [taskToCheck, setTaskToCheck] = useState('');
  const [photoPreview, setPhotoPreview] = useState<{
    base64: string;
    mimeType: string;
    name: string;
  } | null>(null);
  const [evaluating, setEvaluating] = useState(false);
  const [evalError, setEvalError] = useState<string | null>(null);
  const [savingProduct, setSavingProduct] = useState(false);

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
      setChecklistSavedMsg(false);
    }
  }, [initialCategory]);

  const catInfo = CATEGORY_MAP[selectedCategory];

  const handlePhotoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setEvalError('Please choose a product photo under 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      if (base64) {
        setPhotoPreview({
          base64,
          mimeType: file.type || 'image/jpeg',
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddProduct = async (e: FormEvent, runAiCheck: boolean) => {
    e.preventDefault();
    if (!productName.trim()) return;
    setEvalError(null);
    let suitabilityNote =
      'Verify surface suitability, dilution, and expiry instructions on the product label before use.';

    if (runAiCheck) {
      setEvaluating(true);
      try {
        const res = await fetch('/api/products/evaluate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            productName: productName.trim(),
            category: productCategory,
            details: productDetails.trim(),
            taskDescription: taskToCheck.trim() || `${productCategory} upkeep`,
            imageBase64: photoPreview?.base64,
            imageMimeType: photoPreview?.mimeType,
          }),
        });
        const rawBody = await res.text();
        let data: Record<string, unknown> | null = null;
        try {
          data = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
        } catch {
          data = null;
        }
        if (!res.ok || !data) {
          const msg =
            typeof data?.message === 'string' && data.message
              ? data.message
              : 'Product AI evaluation is temporarily unavailable. Saved with standard label-check reminder.';
          setEvalError(msg);
        } else {
          suitabilityNote = `${String(data.suitabilityAssessment || '')} Verify on label: ${String(data.whatToVerifyOnLabel || '')} Safety: ${String(data.safetyPrecautions || '')}`;
        }
      } catch {
        setEvalError(
          'Could not reach product evaluator right now. Saved to your list with label-check reminder.'
        );
      } finally {
        setEvaluating(false);
      }
    }

    setSavingProduct(true);
    try {
      await onSaveProduct({
        id: createSafeId('prod'),
        name: productName.trim(),
        category: productCategory,
        details: productDetails.trim(),
        photoNote: photoPreview ? `Photo reviewed: ${photoPreview.name}` : '',
        suitabilityNote,
      });
      setProductName('');
      setProductDetails('');
      setTaskToCheck('');
      setPhotoPreview(null);
    } finally {
      setSavingProduct(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-12">
      {/* Section 1: 13 Service Categories */}
      <section className="space-y-6">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            My Services & Owned Products
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Explore tailored diagnostic questions, safety watchouts, and cost drivers across all 13 home service categories, or manage materials you already own.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Category Rail */}
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-2xl p-2 space-y-1">
            {SERVICE_CATEGORIES.map((cat) => {
              const active = cat.id === selectedCategory;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => {
                    setSelectedCategory(cat.id);
                    setChecklistSavedMsg(false);
                  }}
                  className={`w-full text-left px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                    active
                      ? 'bg-[#0F766E] text-white'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <span className="truncate">{cat.id}</span>
                  <ArrowRight className={`w-3.5 h-3.5 shrink-0 ${active ? 'opacity-100' : 'opacity-40'}`} />
                </button>
              );
            })}
          </div>

          {/* Selected Category Workspace */}
          <div className="lg:col-span-8 bg-white border border-slate-200 rounded-2xl p-6 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
              <div className="space-y-1 max-w-xl">
                <h2 className="font-display text-xl font-bold text-slate-900">{catInfo.id}</h2>
                <p className="text-sm text-slate-600">{catInfo.tagline}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onAskAboutCategory(catInfo.id)}
                  className="px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Ask HomeNext about {catInfo.shortTitle}
                </button>
                <button
                  type="button"
                  onClick={() => onOpenCostComparison(catInfo.id)}
                  className="px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  Cost & quotes
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900">Key questions to clarify first</h3>
                <ul className="space-y-2 text-sm text-slate-700">
                  {catInfo.keyQuestions.map((q, idx) => (
                    <li key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                      {q}
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-2.5">
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                  <ShieldAlert className="w-4 h-4 text-amber-600" />
                  <span>Safety watchouts</span>
                </h3>
                <ul className="space-y-2 text-sm text-amber-950">
                  {catInfo.safetyWatchouts.map((w, idx) => (
                    <li key={idx} className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                      {w}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900">Starter checklist preview</h3>
                <button
                  type="button"
                  onClick={async () => {
                    await onSaveStarterChecklist({
                      id: createSafeId('chk'),
                      title: `${catInfo.id} Starter Checklist`,
                      category: catInfo.id,
                      decisionState: 'not_sure',
                      reminderDate: '',
                      summary: catInfo.tagline,
                      items: catInfo.starterChecklist.map((item) => ({
                        id: createSafeId('task'),
                        phase: item.phase,
                        label: item.label,
                        done: false,
                      })),
                    });
                    setChecklistSavedMsg(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/15 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                >
                  <CheckSquare className="w-3.5 h-3.5" />
                  <span>Add starter checklist to My Checklists</span>
                </button>
              </div>
              {checklistSavedMsg && (
                <p className="text-xs text-[#0F766E] font-medium">
                  Added "{catInfo.id} Starter Checklist" to My Checklists.
                </p>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {catInfo.starterChecklist.map((item, idx) => (
                  <div key={idx} className="p-3 rounded-xl border border-slate-200 text-xs text-slate-700">
                    <span className="text-slate-500 block mb-0.5">{item.phase}</span>
                    {item.label}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Product & Material Assistant ("What I Already Own") */}
      <section className="space-y-6 pt-8 border-t border-slate-200">
        <div>
          <h2 className="font-display text-xl sm:text-2xl font-bold text-slate-900">
            Products & Materials I Already Own
          </h2>
          <p className="text-sm text-slate-600 mt-1 max-w-3xl">
            HomeNext prioritizes items you already own before suggesting anything new. We never invent product ingredients or compatibility claims, and never recommend dangerous chemical mixtures.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Add Product Form */}
          <form
            onSubmit={(e) => void handleAddProduct(e, true)}
            className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-5 space-y-4"
          >
            <h3 className="font-display text-base font-semibold text-slate-900">
              Add an existing product
            </h3>

            <div className="space-y-1.5">
              <label htmlFor="owned-prod-name" className="text-xs font-medium text-slate-700">
                Product name *
              </label>
              <input
                id="owned-prod-name"
                type="text"
                required
                value={productName}
                onChange={(e) => setProductName(e.target.value)}
                placeholder="e.g., Neutral floor cleaner, PTFE tape, silicone spray"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="owned-prod-cat" className="text-xs font-medium text-slate-700">
                Related service category
              </label>
              <select
                id="owned-prod-cat"
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value as ServiceCategoryId)}
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              >
                {SERVICE_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.id}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="owned-prod-details" className="text-xs font-medium text-slate-700">
                Optional product details / label notes
              </label>
              <textarea
                id="owned-prod-details"
                rows={2}
                value={productDetails}
                onChange={(e) => setProductDetails(e.target.value)}
                placeholder="Surface warnings, active ingredients listed on label, approximate age"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="owned-prod-task" className="text-xs font-medium text-slate-700">
                Task you want to check suitability for
              </label>
              <input
                id="owned-prod-task"
                type="text"
                value={taskToCheck}
                onChange={(e) => setTaskToCheck(e.target.value)}
                placeholder="e.g., Removing limescale on chrome bathroom taps"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-700 block">
                Optional product photo (for label check)
              </span>
              <label className="inline-flex items-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer">
                <ImagePlus className="w-4 h-4" />
                <span>{photoPreview ? photoPreview.name : 'Upload product photo'}</span>
                <input type="file" accept="image/*" onChange={handlePhotoUpload} className="sr-only" />
              </label>
            </div>

            {evalError && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{evalError}</span>
              </div>
            )}

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="submit"
                disabled={evaluating || savingProduct || !productName.trim()}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-lg cursor-pointer"
              >
                {evaluating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Checking suitability...</span>
                  </>
                ) : (
                  <>
                    <Plus className="w-3.5 h-3.5" />
                    <span>Check Suitability & Save</span>
                  </>
                )}
              </button>

              <button
                type="button"
                disabled={evaluating || savingProduct || !productName.trim()}
                onClick={(e) => void handleAddProduct(e as unknown as FormEvent, false)}
                className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 rounded-lg cursor-pointer"
              >
                Save without AI check
              </button>
            </div>
          </form>

          {/* Saved Owned Products List */}
          <div className="lg:col-span-7 space-y-3">
            {ownedProducts.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
                <Package className="w-8 h-8 text-slate-400 mx-auto" />
                <h3 className="font-display text-base font-semibold text-slate-900">
                  No owned products saved yet
                </h3>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Add cleaners, lubricants, spare filters, or leftover paint you already have at home so HomeNext checks them before suggesting purchases.
                </p>
              </div>
            ) : (
              ownedProducts.map((prod) => (
                <div
                  key={prod.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500">
                        {prod.category}
                        {prod.photoNote ? ` · ${prod.photoNote}` : ''}
                      </p>
                      <h3 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                        {prod.name}
                      </h3>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() =>
                          onAskAboutCategory(
                            prod.category,
                            `Can I safely use "${prod.name}" (${prod.details || 'details in my inventory'}) for my ${prod.category} task?`
                          )
                        }
                        className="px-3 py-1.5 text-xs font-medium text-[#0F766E] bg-[#0F766E]/10 hover:bg-[#0F766E]/15 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        Ask if suitable
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDeleteProduct(prod.id)}
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg cursor-pointer"
                        aria-label={`Delete ${prod.name}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {prod.details && <p className="text-sm text-slate-700">{prod.details}</p>}
                  {prod.suitabilityNote && (
                    <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl p-3 leading-relaxed">
                      {prod.suitabilityNote}
                    </p>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
