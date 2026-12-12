import type { ProviderQuoteRecord } from '../types/homenext';

export interface QuoteComparisonRow {
  quote: ProviderQuoteRecord;
  componentSum: number;
  effectiveTotal: number;
  hasTotalMismatch: boolean;
  isLowest: boolean;
  deltaFromLowest: number;
  percentAboveLowest: number | null;
  missingFields: string[];
  hasMissingQualityInfo: boolean;
}

export interface ComponentDifferenceFlag {
  label: string;
  min: number;
  max: number;
  spread: number;
}

export interface QuoteComparisonAnalysis {
  comparable: boolean;
  mixedCurrencies: boolean;
  currency: string;
  lowestTotal: number | null;
  highestTotal: number | null;
  priceDifference: number | null;
  priceDifferencePercent: number | null;
  lowestQuoteIds: string[];
  canLabelLowestAsComparableBest: boolean;
  comparabilityReasons: string[];
  differenceFlags: string[];
  componentSpreads: ComponentDifferenceFlag[];
  rows: QuoteComparisonRow[];
}

export function getQuoteMissingFields(q: ProviderQuoteRecord): string[] {
  const missing: string[] = [];
  if (!q.scope.trim()) missing.push('Service scope');
  if (!q.warrantyTerms.trim()) missing.push('Warranty terms');
  if (!q.qualifications.trim()) missing.push('Qualifications');
  if (!q.ratingText.trim()) missing.push('Ratings / reviews');
  if (!q.availability.trim()) missing.push('Availability');
  if (!q.city.trim() || q.city === 'Not specified') missing.push('City / area');
  return missing;
}

export function getComponentSum(q: ProviderQuoteRecord): number {
  return (
    (Number(q.inspectionFee) || 0) +
    (Number(q.labourCost) || 0) +
    (Number(q.partsCost) || 0) +
    (Number(q.materialsCost) || 0) +
    (Number(q.additionalCharges) || 0) +
    (Number(q.taxes) || 0)
  );
}

function normalizeTokens(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length > 2)
  );
}

function areScopesRoughlyComparable(scopes: string[]): { comparable: boolean; reason?: string } {
  const nonEmpty = scopes.map((s) => s.trim()).filter(Boolean);
  if (nonEmpty.length < scopes.length) {
    return { comparable: false, reason: 'One or more quotes are missing a written service scope.' };
  }
  if (nonEmpty.length < 2) {
    return { comparable: true };
  }

  const baseTokens = normalizeTokens(nonEmpty[0]);
  for (let i = 1; i < nonEmpty.length; i++) {
    const otherTokens = normalizeTokens(nonEmpty[i]);
    let overlap = 0;
    baseTokens.forEach((tok) => {
      if (otherTokens.has(tok)) overlap++;
    });
    const union = new Set([...baseTokens, ...otherTokens]).size;
    const similarity = union > 0 ? overlap / union : 0;
    if (similarity < 0.2) {
      return {
        comparable: false,
        reason: 'Service scopes appear meaningfully different across quotes — verify what work is included in each.',
      };
    }
  }
  return { comparable: true };
}

export function analyzeQuotes(quotes: ProviderQuoteRecord[]): QuoteComparisonAnalysis {
  if (quotes.length === 0) {
    return {
      comparable: false,
      mixedCurrencies: false,
      currency: '',
      lowestTotal: null,
      highestTotal: null,
      priceDifference: null,
      priceDifferencePercent: null,
      lowestQuoteIds: [],
      canLabelLowestAsComparableBest: false,
      comparabilityReasons: [],
      differenceFlags: [],
      componentSpreads: [],
      rows: [],
    };
  }

  const currencies = Array.from(new Set(quotes.map((q) => (q.currency || 'INR').toUpperCase())));
  const mixedCurrencies = currencies.length > 1;
  const currency = mixedCurrencies ? 'MIXED' : currencies[0];

  const baseData = quotes.map((q) => {
    const componentSum = getComponentSum(q);
    const storedTotal = Number(q.totalCost) || 0;
    const effectiveTotal = storedTotal > 0 ? storedTotal : componentSum;
    const hasTotalMismatch =
      storedTotal > 0 && Math.abs(storedTotal - componentSum) > 0.01;
    const missingFields = getQuoteMissingFields(q);
    const hasMissingQualityInfo =
      !q.scope.trim() ||
      !q.warrantyTerms.trim() ||
      !q.qualifications.trim() ||
      !q.ratingText.trim();
    return {
      quote: q,
      componentSum,
      effectiveTotal,
      hasTotalMismatch,
      missingFields,
      hasMissingQualityInfo,
    };
  });

  if (mixedCurrencies) {
    return {
      comparable: false,
      mixedCurrencies: true,
      currency,
      lowestTotal: null,
      highestTotal: null,
      priceDifference: null,
      priceDifferencePercent: null,
      lowestQuoteIds: [],
      canLabelLowestAsComparableBest: false,
      comparabilityReasons: [
        `Quotes use different currencies (${currencies.join(', ')}). Use a single currency to compare totals accurately.`,
      ],
      differenceFlags: [`Mixed currencies detected: ${currencies.join(', ')}.`],
      componentSpreads: [],
      rows: baseData.map((d) => ({
        ...d,
        isLowest: false,
        deltaFromLowest: 0,
        percentAboveLowest: null,
      })),
    };
  }

  const totals = baseData.map((d) => d.effectiveTotal);
  const lowestTotal = Math.min(...totals);
  const highestTotal = Math.max(...totals);
  const priceDifference = Number((highestTotal - lowestTotal).toFixed(2));
  const priceDifferencePercent =
    lowestTotal > 0 ? Number(((priceDifference / lowestTotal) * 100).toFixed(1)) : null;

  const lowestQuoteIds = baseData
    .filter((d) => d.effectiveTotal === lowestTotal)
    .map((d) => d.quote.id);

  const rows: QuoteComparisonRow[] = baseData.map((d) => {
    const isLowest = d.effectiveTotal === lowestTotal;
    const deltaFromLowest = Number((d.effectiveTotal - lowestTotal).toFixed(2));
    const percentAboveLowest =
      lowestTotal > 0 && deltaFromLowest > 0
        ? Number(((deltaFromLowest / lowestTotal) * 100).toFixed(1))
        : isLowest
          ? 0
          : null;
    return {
      ...d,
      isLowest,
      deltaFromLowest,
      percentAboveLowest,
    };
  });

  // Component spreads & difference flags
  const componentDefs: Array<{ label: string; getter: (q: ProviderQuoteRecord) => number }> = [
    { label: 'Inspection', getter: (q) => Number(q.inspectionFee) || 0 },
    { label: 'Labour', getter: (q) => Number(q.labourCost) || 0 },
    { label: 'Parts', getter: (q) => Number(q.partsCost) || 0 },
    { label: 'Materials', getter: (q) => Number(q.materialsCost) || 0 },
    { label: 'Additional charges', getter: (q) => Number(q.additionalCharges) || 0 },
    { label: 'Taxes', getter: (q) => Number(q.taxes) || 0 },
  ];

  const componentSpreads: ComponentDifferenceFlag[] = [];
  const differenceFlags: string[] = [];

  if (quotes.length >= 2) {
    for (const def of componentDefs) {
      const vals = quotes.map(def.getter);
      const min = Math.min(...vals);
      const max = Math.max(...vals);
      const spread = Number((max - min).toFixed(2));
      if (spread > 0) {
        componentSpreads.push({ label: def.label, min, max, spread });
        differenceFlags.push(
          `${def.label} differs by ${currency} ${spread.toLocaleString()} (${min.toLocaleString()} vs ${max.toLocaleString()}).`
        );
      }
    }
  }

  // Scope, price type, category & quality comparability checks
  const comparabilityReasons: string[] = [];
  const categories = Array.from(new Set(quotes.map((q) => q.category)));
  if (categories.length > 1) {
    comparabilityReasons.push(
      `Quotes span different categories (${categories.join(', ')}).`
    );
    differenceFlags.push(`Different service categories: ${categories.join(' vs ')}.`);
  }

  const priceTypes = Array.from(new Set(quotes.map((q) => q.priceType)));
  if (priceTypes.length > 1) {
    comparabilityReasons.push(
      'Price certainty differs across quotes (e.g., confirmed quote vs indicative estimate).'
    );
    differenceFlags.push('Mixed price certainty: confirmed quote vs indicative/official price.');
  }

  const scopeCheck = areScopesRoughlyComparable(quotes.map((q) => q.scope));
  if (!scopeCheck.comparable && scopeCheck.reason) {
    comparabilityReasons.push(scopeCheck.reason);
    differenceFlags.push(scopeCheck.reason);
  }

  const quotesWithMissingQuality = rows.filter((r) => r.hasMissingQualityInfo);
  if (quotesWithMissingQuality.length > 0) {
    comparabilityReasons.push(
      `Quality or coverage details (scope, warranty, qualifications, or reviews) are missing on ${quotesWithMissingQuality
        .map((r) => r.quote.providerName)
        .join(', ')}.`
    );
  }

  const warranties = Array.from(
    new Set(quotes.map((q) => q.warrantyTerms.trim().toLowerCase()).filter(Boolean))
  );
  if (quotes.length >= 2 && warranties.length > 1) {
    differenceFlags.push('Warranty terms differ between providers.');
  }

  const taxZeros = quotes.filter((q) => (Number(q.taxes) || 0) === 0).length;
  if (quotes.length >= 2 && taxZeros > 0 && taxZeros < quotes.length) {
    differenceFlags.push(
      'Some quotes show 0 tax while others include taxes — confirm whether taxes are already included or extra.'
    );
  }

  const zeroTotalQuotes = rows.filter((r) => r.effectiveTotal <= 0);
  if (zeroTotalQuotes.length > 0) {
    comparabilityReasons.push(
      `Zero total on ${zeroTotalQuotes.map((r) => r.quote.providerName).join(', ')} — confirm whether pricing is still awaited.`
    );
    differenceFlags.push('At least one quote shows a 0 total.');
  }

  const mismatchQuotes = rows.filter((r) => r.hasTotalMismatch);
  if (mismatchQuotes.length > 0) {
    differenceFlags.push(
      `Total price differs from component sum on ${mismatchQuotes
        .map((r) => r.quote.providerName)
        .join(', ')}.`
    );
  }

  const canLabelLowestAsComparableBest =
    quotes.length >= 2 &&
    comparabilityReasons.length === 0 &&
    quotesWithMissingQuality.length === 0;

  return {
    comparable: quotes.length >= 2,
    mixedCurrencies: false,
    currency,
    lowestTotal,
    highestTotal,
    priceDifference,
    priceDifferencePercent,
    lowestQuoteIds,
    canLabelLowestAsComparableBest,
    comparabilityReasons,
    differenceFlags,
    componentSpreads,
    rows,
  };
}
