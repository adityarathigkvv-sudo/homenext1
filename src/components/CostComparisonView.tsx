import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Edit3,
  Info,
  Plus,
  Scale,
  Trash2,
} from 'lucide-react';
import { CATEGORY_MAP, SERVICE_CATEGORIES } from '../data/categories';
import { analyzeQuotes } from '../lib/quoteComparison';
import { createSafeId } from '../lib/storage';
import type {
  CurrencyCode,
  PriceType,
  PricingApiStatus,
  ProviderQuoteRecord,
  ServiceCategoryId,
} from '../types/homenext';

interface CostComparisonViewProps {
  initialCategory?: ServiceCategoryId;
  defaultCity: string;
  defaultCurrency: CurrencyCode;
  quotes: ProviderQuoteRecord[];
  onSaveQuote: (quote: Omit<ProviderQuoteRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onDeleteQuote: (id: string) => Promise<void>;
}

const PRICE_TYPE_LABELS: Record<PriceType, string> = {
  confirmed_quote: 'Confirmed quote',
  indicative_estimate: 'Indicative estimate',
  official_price: 'Official price',
};

export function CostComparisonView({
  initialCategory,
  defaultCity,
  defaultCurrency,
  quotes,
  onSaveQuote,
  onDeleteQuote,
}: CostComparisonViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryId>(
    initialCategory || 'AC Repair & Servicing'
  );
  const [comparisonFilter, setComparisonFilter] = useState<'ALL' | 'CATEGORY'>('ALL');
  const [city, setCity] = useState(defaultCity);
  const [pricingStatus, setPricingStatus] = useState<PricingApiStatus | null>(null);
  const [statusLoading, setStatusLoading] = useState(false);

  // Quote Form State
  const [editingId, setEditingId] = useState<string>('');
  const [providerName, setProviderName] = useState('');
  const [scope, setScope] = useState('');
  const [inspectionFee, setInspectionFee] = useState('0');
  const [labourCost, setLabourCost] = useState('0');
  const [partsCost, setPartsCost] = useState('0');
  const [materialsCost, setMaterialsCost] = useState('0');
  const [additionalCharges, setAdditionalCharges] = useState('0');
  const [taxes, setTaxes] = useState('0');
  const [currency, setCurrency] = useState<CurrencyCode>(defaultCurrency);
  const [priceType, setPriceType] = useState<PriceType>('confirmed_quote');
  const [sourceLabel, setSourceLabel] = useState('Provider quote entered by me');
  const [qualifications, setQualifications] = useState('');
  const [ratingText, setRatingText] = useState('');
  const [availability, setAvailability] = useState('');
  const [warrantyTerms, setWarrantyTerms] = useState('');

  useEffect(() => {
    if (initialCategory) setSelectedCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    setCity(defaultCity);
  }, [defaultCity]);

  useEffect(() => {
    setCurrency(defaultCurrency);
  }, [defaultCurrency]);

  useEffect(() => {
    let active = true;
    setStatusLoading(true);
    fetch(
      `/api/pricing/status?category=${encodeURIComponent(selectedCategory)}&city=${encodeURIComponent(city)}`
    )
      .then((res) => res.json())
      .then((data) => {
        if (active) setPricingStatus(data);
      })
      .catch(() => {
        if (active) {
          setPricingStatus({
            connectedProviders: [],
            mode: 'manual_and_adapter_ready',
            disclaimer:
              'Verified pricing is currently unavailable. Please request a quote from the service provider.',
          });
        }
      })
      .finally(() => {
        if (active) setStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedCategory, city]);

  const computedTotal =
    (Number(inspectionFee) || 0) +
    (Number(labourCost) || 0) +
    (Number(partsCost) || 0) +
    (Number(materialsCost) || 0) +
    (Number(additionalCharges) || 0) +
    (Number(taxes) || 0);

  const resetForm = () => {
    setEditingId('');
    setProviderName('');
    setScope('');
    setInspectionFee('0');
    setLabourCost('0');
    setPartsCost('0');
    setMaterialsCost('0');
    setAdditionalCharges('0');
    setTaxes('0');
    setPriceType('confirmed_quote');
    setSourceLabel('Provider quote entered by me');
    setQualifications('');
    setRatingText('');
    setAvailability('');
    setWarrantyTerms('');
  };

  const handleSaveQuote = async (e: FormEvent) => {
    e.preventDefault();
    if (!providerName.trim()) return;

    const missingFields: string[] = [];
    if (!scope.trim()) missingFields.push('Service scope');
    if (!qualifications.trim()) missingFields.push('Qualifications');
    if (!ratingText.trim()) missingFields.push('Ratings / reviews');
    if (!availability.trim()) missingFields.push('Availability');
    if (!warrantyTerms.trim()) missingFields.push('Warranty terms');

    await onSaveQuote({
      id: editingId || createSafeId('quote'),
      providerName: providerName.trim(),
      category: selectedCategory,
      city: city.trim() || 'Not specified',
      scope: scope.trim(),
      inspectionFee: Math.max(0, Number(inspectionFee) || 0),
      labourCost: Math.max(0, Number(labourCost) || 0),
      partsCost: Math.max(0, Number(partsCost) || 0),
      materialsCost: Math.max(0, Number(materialsCost) || 0),
      additionalCharges: Math.max(0, Number(additionalCharges) || 0),
      taxes: Math.max(0, Number(taxes) || 0),
      totalCost: computedTotal,
      currency,
      priceType,
      sourceLabel: sourceLabel.trim() || 'Customer-entered quote',
      qualifications: qualifications.trim(),
      ratingText: ratingText.trim(),
      availability: availability.trim(),
      warrantyTerms: warrantyTerms.trim(),
      missingInfoNotes:
        missingFields.length > 0 ? `Missing: ${missingFields.join(', ')}` : 'All comparison fields supplied',
    });

    resetForm();
  };

  const startEdit = (q: ProviderQuoteRecord) => {
    setEditingId(q.id);
    setSelectedCategory(q.category);
    setCity(q.city);
    setProviderName(q.providerName);
    setScope(q.scope);
    setInspectionFee(String(q.inspectionFee));
    setLabourCost(String(q.labourCost));
    setPartsCost(String(q.partsCost));
    setMaterialsCost(String(q.materialsCost));
    setAdditionalCharges(String(q.additionalCharges));
    setTaxes(String(q.taxes));
    setCurrency((q.currency as CurrencyCode) || defaultCurrency);
    setPriceType(q.priceType);
    setSourceLabel(q.sourceLabel);
    setQualifications(q.qualifications);
    setRatingText(q.ratingText);
    setAvailability(q.availability);
    setWarrantyTerms(q.warrantyTerms);
    document.getElementById('quote-entry-form')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const catInfo = CATEGORY_MAP[selectedCategory];
  const categoryQuotes = useMemo(
    () => quotes.filter((q) => q.category === selectedCategory),
    [quotes, selectedCategory]
  );

  const displayedQuotes =
    comparisonFilter === 'ALL' ? quotes : categoryQuotes;

  const analysis = useMemo(() => analyzeQuotes(displayedQuotes), [displayedQuotes]);

  const formatMoney = (val: number, curr: string) =>
    `${curr} ${Number(val || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* Header & Filters */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Cost & Comparison
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Understand genuine cost components and compare provider quotes side by side without fabricated estimates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div>
            <label htmlFor="cost-cat" className="block text-[11px] font-medium text-slate-500 mb-1">
              Category
            </label>
            <select
              id="cost-cat"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as ServiceCategoryId)}
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            >
              {SERVICE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.id}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cost-city" className="block text-[11px] font-medium text-slate-500 mb-1">
              City / Service area
            </label>
            <input
              id="cost-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Bengaluru, Mumbai, London"
              className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>
        </div>
      </div>

      {/* Honest Verified Pricing Availability Notice */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-start gap-3">
          <Info className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-base font-semibold text-slate-900">
              Verified External Pricing Status
              {city.trim() ? ` · ${city.trim()}` : ''}
            </h2>
            <p className="text-sm text-slate-700 font-medium">
              {statusLoading
                ? 'Checking connected pricing sources...'
                : pricingStatus?.disclaimer ||
                  'Verified pricing is currently unavailable. Please request a quote from the service provider.'}
            </p>
            <p className="text-xs text-slate-500 leading-relaxed">
              Source: No live third-party pricing API connected · Location: {city.trim() || 'Not specified'} · Last checked:{' '}
              {new Date().toLocaleDateString()}. HomeNext never invents prices, provider quotes, ratings, availability, or discounts.
            </p>
          </div>
        </div>

        {/* Genuine Cost Components Breakdown for Selected Category */}
        <div className="pt-4 border-t border-slate-100">
          <h3 className="text-xs font-semibold text-slate-900 mb-3">
            Cost components to confirm for {selectedCategory}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {catInfo.costDrivers.map((d, idx) => (
              <div key={idx} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1">
                <p className="text-xs font-semibold text-slate-900">{d.component}</p>
                <p className="text-xs text-slate-600">{d.description}</p>
                <p className="text-[11px] text-[#0F766E] pt-1">Ask: "{d.questionToAsk}"</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Side-by-Side Comparison Workspace (Full-Width when quotes exist) */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-slate-900">
              Side-by-Side Quote Comparison
            </h2>
            <p className="text-xs text-slate-600 mt-0.5">
              Compare total price, exact breakdown, scope, warranty, and missing details across your saved quotes.
            </p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
            <button
              type="button"
              onClick={() => setComparisonFilter('ALL')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                comparisonFilter === 'ALL'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All saved quotes ({quotes.length})
            </button>
            <button
              type="button"
              onClick={() => setComparisonFilter('CATEGORY')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                comparisonFilter === 'CATEGORY'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {selectedCategory} ({categoryQuotes.length})
            </button>
          </div>
        </div>

        {displayedQuotes.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center space-y-2">
            <Scale className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="font-display text-base font-semibold text-slate-900">
              {comparisonFilter === 'ALL'
                ? 'No saved quotes yet'
                : `No quotes saved for ${selectedCategory} yet`}
            </h3>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              Enter provider quotes in the form below to compare total price, breakdown, scope, warranty, and missing information side by side.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Price Difference & Comparability Summary Strip */}
            {displayedQuotes.length >= 2 && (
              <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200">
                  <div className="pt-1 sm:pt-0">
                    <p className="text-xs text-slate-500">Lowest Quoted Total</p>
                    <p className="font-display text-xl font-bold text-[#0F766E] font-mono tabular-nums mt-0.5">
                      {analysis.mixedCurrencies || analysis.lowestTotal === null
                        ? 'Mixed currencies'
                        : formatMoney(analysis.lowestTotal, analysis.currency)}
                    </p>
                    {!analysis.mixedCurrencies && (
                      <p className="text-xs text-slate-600 mt-1">
                        {analysis.canLabelLowestAsComparableBest
                          ? 'Scope & quality info are comparable across quotes'
                          : 'Lowest price — NOT automatically best (see differences below)'}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 sm:pt-0 sm:pl-4">
                    <p className="text-xs text-slate-500">Price Difference (Lowest vs Highest)</p>
                    <p className="font-display text-xl font-bold text-slate-900 font-mono tabular-nums mt-0.5">
                      {analysis.mixedCurrencies || analysis.priceDifference === null
                        ? 'Convert currency first'
                        : `${formatMoney(analysis.priceDifference, analysis.currency)}${
                            analysis.priceDifferencePercent !== null
                              ? ` (${analysis.priceDifferencePercent}%)`
                              : ''
                          }`}
                    </p>
                    {!analysis.mixedCurrencies && analysis.highestTotal !== null && (
                      <p className="text-xs text-slate-600 mt-1 font-mono tabular-nums">
                        Range: {formatMoney(analysis.lowestTotal || 0, analysis.currency)} –{' '}
                        {formatMoney(analysis.highestTotal, analysis.currency)}
                      </p>
                    )}
                  </div>

                  <div className="pt-3 sm:pt-0 sm:pl-4">
                    <p className="text-xs text-slate-500">Comparability Check</p>
                    <div className="flex items-center gap-1.5 mt-1">
                      {analysis.canLabelLowestAsComparableBest ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-[#0F766E] shrink-0" />
                          <span className="text-sm font-semibold text-slate-900">
                            Scope & quality comparable
                          </span>
                        </>
                      ) : (
                        <>
                          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                          <span className="text-sm font-semibold text-amber-950">
                            Differences or missing details found
                          </span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {analysis.canLabelLowestAsComparableBest
                        ? 'All quotes include scope, warranty, qualifications, and reviews.'
                        : 'Never pick strictly by lowest price when scope or quality details differ.'}
                    </p>
                  </div>
                </div>

                {(analysis.comparabilityReasons.length > 0 || analysis.differenceFlags.length > 0) && (
                  <div className="pt-4 border-t border-slate-100 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {analysis.comparabilityReasons.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                        <p className="font-semibold text-amber-950 flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>Why lowest price is not labelled "Best Option"</span>
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-amber-900">
                          {analysis.comparabilityReasons.map((reason, idx) => (
                            <li key={idx}>{reason}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {analysis.differenceFlags.length > 0 && (
                      <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5">
                        <p className="font-semibold text-slate-900 flex items-center gap-1.5">
                          <Info className="w-3.5 h-3.5 text-[#0F766E] shrink-0" />
                          <span>Flagged Cost & Scope Differences</span>
                        </p>
                        <ul className="list-disc pl-4 space-y-1 text-slate-700">
                          {analysis.differenceFlags.map((flag, idx) => (
                            <li key={idx}>{flag}</li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Side-by-Side Matrix Table */}
            <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50">
                      <th className="py-3.5 px-4 font-semibold text-slate-700 min-w-[170px] align-top">
                        Comparison Criteria
                      </th>
                      {analysis.rows.map((row) => {
                        const q = row.quote;
                        return (
                          <th
                            key={q.id}
                            className={`py-3.5 px-4 min-w-[230px] align-top border-l border-slate-200 ${
                              row.isLowest ? 'bg-[#0F766E]/5' : ''
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="font-display text-sm font-bold text-slate-900">
                                  {q.providerName}
                                </div>
                                <div className="text-[11px] font-normal text-slate-500 mt-0.5">
                                  {q.category} · {q.city || 'City N/A'}
                                </div>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => startEdit(q)}
                                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                                  aria-label={`Edit ${q.providerName}`}
                                >
                                  <Edit3 className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void onDeleteQuote(q.id)}
                                  className="p-1 text-slate-400 hover:text-red-600 cursor-pointer"
                                  aria-label={`Delete ${q.providerName}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>

                            {row.isLowest && displayedQuotes.length >= 2 && (
                              <div className="mt-2 text-[11px] font-medium text-[#0F766E]">
                                {analysis.canLabelLowestAsComparableBest
                                  ? 'Lowest Total (Comparable Scope & Quality)'
                                  : 'Lowest Total Price — Compare Scope & Missing Info'}
                              </div>
                            )}
                          </th>
                        );
                      })}
                    </tr>
                  </thead>

                  <tbody className="divide-y divide-slate-100">
                    {/* Total Price & Difference */}
                    <tr>
                      <th className="py-3 px-4 font-semibold text-slate-700 bg-slate-50/50 align-top">
                        Total Price & Difference
                      </th>
                      {analysis.rows.map((row) => (
                        <td
                          key={row.quote.id}
                          className={`py-3 px-4 border-l border-slate-200 align-top ${
                            row.isLowest ? 'bg-[#0F766E]/5' : ''
                          }`}
                        >
                          <div className="font-mono tabular-nums text-base font-bold text-slate-900">
                            {formatMoney(row.effectiveTotal, row.quote.currency)}
                          </div>
                          {displayedQuotes.length >= 2 && !analysis.mixedCurrencies && (
                            <div
                              className={`text-[11px] font-mono tabular-nums mt-0.5 ${
                                row.isLowest ? 'text-[#0F766E] font-medium' : 'text-slate-600'
                              }`}
                            >
                              {row.isLowest
                                ? analysis.lowestQuoteIds.length > 1
                                  ? 'Tied for lowest quote'
                                  : 'Baseline lowest quote'
                                : `+${formatMoney(row.deltaFromLowest, row.quote.currency)}${
                                    row.percentAboveLowest !== null
                                      ? ` (+${row.percentAboveLowest}%)`
                                      : ''
                                  }`}
                            </div>
                          )}
                          {row.hasTotalMismatch && (
                            <div className="text-[11px] text-amber-800 mt-1">
                              Note: Component sum is {formatMoney(row.componentSum, row.quote.currency)}
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Price Label & Source */}
                    <tr>
                      <th className="py-2.5 px-4 font-medium text-slate-600 bg-slate-50/50 align-top">
                        Price Label & Source
                      </th>
                      {analysis.rows.map((row) => (
                        <td key={row.quote.id} className="py-2.5 px-4 border-l border-slate-200 text-slate-700 align-top">
                          <div className="font-medium text-slate-900">
                            {PRICE_TYPE_LABELS[row.quote.priceType]}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5">{row.quote.sourceLabel}</div>
                        </td>
                      ))}
                    </tr>

                    {/* Cost Component Rows */}
                    {(
                      [
                        ['Inspection', (q: ProviderQuoteRecord) => q.inspectionFee],
                        ['Labour', (q: ProviderQuoteRecord) => q.labourCost],
                        ['Parts', (q: ProviderQuoteRecord) => q.partsCost],
                        ['Materials', (q: ProviderQuoteRecord) => q.materialsCost],
                        ['Additional Charges', (q: ProviderQuoteRecord) => q.additionalCharges],
                        ['Taxes', (q: ProviderQuoteRecord) => q.taxes],
                      ] as Array<[string, (q: ProviderQuoteRecord) => number]>
                    ).map(([label, getter]) => (
                      <tr key={label}>
                        <th className="py-2.5 px-4 font-medium text-slate-600 bg-slate-50/50 align-top">
                          {label}
                        </th>
                        {analysis.rows.map((row) => (
                          <td
                            key={row.quote.id}
                            className="py-2.5 px-4 border-l border-slate-200 font-mono tabular-nums text-slate-800 align-top"
                          >
                            {formatMoney(getter(row.quote), row.quote.currency)}
                          </td>
                        ))}
                      </tr>
                    ))}

                    {/* Service Scope */}
                    <tr>
                      <th className="py-3 px-4 font-medium text-slate-600 bg-slate-50/50 align-top">
                        Service Scope
                      </th>
                      {analysis.rows.map((row) => (
                        <td key={row.quote.id} className="py-3 px-4 border-l border-slate-200 align-top">
                          {row.quote.scope.trim() ? (
                            <span className="text-slate-800 leading-relaxed">{row.quote.scope}</span>
                          ) : (
                            <span className="text-amber-800 font-medium">Missing — ask provider for written scope</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Warranty */}
                    <tr>
                      <th className="py-3 px-4 font-medium text-slate-600 bg-slate-50/50 align-top">
                        Warranty Terms
                      </th>
                      {analysis.rows.map((row) => (
                        <td key={row.quote.id} className="py-3 px-4 border-l border-slate-200 align-top">
                          {row.quote.warrantyTerms.trim() ? (
                            <span className="text-slate-800">{row.quote.warrantyTerms}</span>
                          ) : (
                            <span className="text-amber-800 font-medium">Missing — confirm service & parts warranty</span>
                          )}
                        </td>
                      ))}
                    </tr>

                    {/* Quality & Availability */}
                    <tr>
                      <th className="py-3 px-4 font-medium text-slate-600 bg-slate-50/50 align-top">
                        Qualifications, Reviews & Availability
                      </th>
                      {analysis.rows.map((row) => (
                        <td key={row.quote.id} className="py-3 px-4 border-l border-slate-200 space-y-1 align-top">
                          <div>
                            <span className="text-slate-500">Qualifications: </span>
                            <span className={row.quote.qualifications.trim() ? 'text-slate-800' : 'text-amber-800'}>
                              {row.quote.qualifications.trim() || 'Missing'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">Reviews: </span>
                            <span className={row.quote.ratingText.trim() ? 'text-slate-800' : 'text-amber-800'}>
                              {row.quote.ratingText.trim() || 'Missing'}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-500">Availability: </span>
                            <span className={row.quote.availability.trim() ? 'text-slate-800' : 'text-amber-800'}>
                              {row.quote.availability.trim() || 'Missing'}
                            </span>
                          </div>
                        </td>
                      ))}
                    </tr>

                    {/* Missing Information Summary */}
                    <tr>
                      <th className="py-3 px-4 font-semibold text-slate-700 bg-slate-50/50 align-top">
                        Missing Information
                      </th>
                      {analysis.rows.map((row) => (
                        <td key={row.quote.id} className="py-3 px-4 border-l border-slate-200 align-top">
                          {row.missingFields.length > 0 ? (
                            <div className="flex items-start gap-1.5 text-amber-800">
                              <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                              <span>Missing: {row.missingFields.join(', ')}</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[#0F766E] font-medium">
                              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                              <span>All comparison details provided</span>
                            </div>
                          )}
                        </td>
                      ))}
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Quote Entry Form */}
      <section id="quote-entry-form" className="max-w-3xl">
        <form
          onSubmit={(e) => void handleSaveQuote(e)}
          className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {editingId ? 'Edit Provider Quote' : `Add a Quote (${selectedCategory})`}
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-1">
              <label htmlFor="q-provider" className="text-xs font-medium text-slate-700">
                Provider / Technician name *
              </label>
              <input
                id="q-provider"
                type="text"
                required
                value={providerName}
                onChange={(e) => setProviderName(e.target.value)}
                placeholder="e.g., Local Authorised AC Centre"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label htmlFor="q-pricetype" className="text-xs font-medium text-slate-700">
                Price label
              </label>
              <select
                id="q-pricetype"
                value={priceType}
                onChange={(e) => setPriceType(e.target.value as PriceType)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                <option value="confirmed_quote">Confirmed quote</option>
                <option value="indicative_estimate">Indicative estimate</option>
                <option value="official_price">Official price</option>
              </select>
            </div>

            <div>
              <label htmlFor="q-currency" className="text-xs font-medium text-slate-700">
                Currency
              </label>
              <select
                id="q-currency"
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
              >
                {(['INR', 'USD', 'GBP', 'EUR', 'AED', 'SGD'] as CurrencyCode[]).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="q-scope" className="text-xs font-medium text-slate-700">
                Service scope
              </label>
              <input
                id="q-scope"
                type="text"
                value={scope}
                onChange={(e) => setScope(e.target.value)}
                placeholder="e.g., Jet-wash indoor & outdoor coils, drain flush"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>

            <div>
              <label htmlFor="q-source" className="text-xs font-medium text-slate-700">
                Quote source
              </label>
              <input
                id="q-source"
                type="text"
                value={sourceLabel}
                onChange={(e) => setSourceLabel(e.target.value)}
                placeholder="e.g., Written WhatsApp quote from provider"
                className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
              />
            </div>
          </div>

          {/* 6 Component Numeric Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
            {[
              { id: 'q-insp', label: 'Inspection', val: inspectionFee, set: setInspectionFee },
              { id: 'q-lab', label: 'Labour', val: labourCost, set: setLabourCost },
              { id: 'q-part', label: 'Parts', val: partsCost, set: setPartsCost },
              { id: 'q-mat', label: 'Materials', val: materialsCost, set: setMaterialsCost },
              { id: 'q-add', label: 'Additional', val: additionalCharges, set: setAdditionalCharges },
              { id: 'q-tax', label: 'Taxes', val: taxes, set: setTaxes },
            ].map((field) => (
              <div key={field.id}>
                <label htmlFor={field.id} className="text-[11px] font-medium text-slate-600">
                  {field.label}
                </label>
                <input
                  id={field.id}
                  type="number"
                  min="0"
                  step="any"
                  value={field.val}
                  onChange={(e) => field.set(e.target.value)}
                  className="mt-1 w-full px-2.5 py-1.5 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
                />
              </div>
            ))}
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-xs font-semibold text-slate-700">Calculated Total</span>
            <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
              {currency} {computedTotal.toLocaleString()}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="q-qual" className="text-xs font-medium text-slate-700">
                Qualifications (optional)
              </label>
              <input
                id="q-qual"
                type="text"
                value={qualifications}
                onChange={(e) => setQualifications(e.target.value)}
                placeholder="e.g., OEM certified"
                className="mt-1 w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="q-rat" className="text-xs font-medium text-slate-700">
                Ratings / reviews (optional)
              </label>
              <input
                id="q-rat"
                type="text"
                value={ratingText}
                onChange={(e) => setRatingText(e.target.value)}
                placeholder="e.g., Referred by neighbour"
                className="mt-1 w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="q-avail" className="text-xs font-medium text-slate-700">
                Availability (optional)
              </label>
              <input
                id="q-avail"
                type="text"
                value={availability}
                onChange={(e) => setAvailability(e.target.value)}
                placeholder="e.g., Tomorrow 10am–1pm"
                className="mt-1 w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
            <div>
              <label htmlFor="q-war" className="text-xs font-medium text-slate-700">
                Warranty terms (optional)
              </label>
              <input
                id="q-war"
                type="text"
                value={warrantyTerms}
                onChange={(e) => setWarrantyTerms(e.target.value)}
                placeholder="e.g., 30 days on service"
                className="mt-1 w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-lg"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={!providerName.trim()}
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-lg cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>{editingId ? 'Update quote' : 'Save quote for comparison'}</span>
          </button>
        </form>
      </section>
    </div>
  );
}
