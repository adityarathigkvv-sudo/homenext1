export interface VerifiedPriceRecord {
  providerId: string;
  providerName: string;
  category: string;
  city: string;
  source: string;
  lastUpdated: string;
  priceType: 'official_price' | 'indicative_estimate' | 'confirmed_quote';
  currency: string;
  inspectionFee: number | null;
  labourCost: number | null;
  partsCost: number | null;
  materialsCost: number | null;
  additionalCharges: number | null;
  taxes: number | null;
  totalCost: number | null;
}

export interface PricingProviderAdapter {
  id: string;
  name: string;
  region: string;
  isConfigured(): boolean;
  fetchQuotes(params: { category: string; city: string }): Promise<VerifiedPriceRecord[]>;
}

/**
 * Registry of external verified pricing adapters.
 * Currently no live third-party pricing API is connected, so this adapter registry
 * returns an empty connected list and honestly informs the client.
 */
const registeredAdapters: PricingProviderAdapter[] = [];

export function getPricingIntegrationStatus() {
  const active = registeredAdapters.filter((adapter) => adapter.isConfigured());
  return {
    connectedProviders: active.map((adapter) => ({
      id: adapter.id,
      name: adapter.name,
      region: adapter.region,
      lastUpdated: new Date().toISOString(),
    })),
    mode: active.length > 0 ? ('live_connected' as const) : ('manual_and_adapter_ready' as const),
    disclaimer:
      active.length > 0
        ? 'Showing verified provider pricing from connected integrations.'
        : 'Verified pricing is currently unavailable. Please request a quote from the service provider.',
  };
}

export async function queryVerifiedPricing(category: string, city: string): Promise<{
  available: boolean;
  message: string;
  records: VerifiedPriceRecord[];
}> {
  const active = registeredAdapters.filter((adapter) => adapter.isConfigured());
  if (active.length === 0) {
    return {
      available: false,
      message: 'Verified pricing is currently unavailable. Please request a quote from the service provider.',
      records: [],
    };
  }

  const results = await Promise.all(
    active.map((adapter) => adapter.fetchQuotes({ category, city }))
  );
  const records = results.flat();

  return {
    available: records.length > 0,
    message:
      records.length > 0
        ? `Found ${records.length} verified pricing source(s).`
        : 'Verified pricing is currently unavailable. Please request a quote from the service provider.',
    records,
  };
}
