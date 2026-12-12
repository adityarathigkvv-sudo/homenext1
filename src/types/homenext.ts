export type ServiceCategoryId =
  | 'AC Repair & Servicing'
  | 'Plumbing'
  | 'Electrical'
  | 'Home Cleaning'
  | 'Bathroom Cleaning'
  | 'Kitchen Cleaning'
  | 'Appliance Repair'
  | 'Pest Control'
  | 'Painting'
  | 'Carpentry'
  | 'Salon & Beauty'
  | 'Water Purifier'
  | 'Other Services';

export type DecisionState = 'need_now' | 'need_later' | 'not_sure' | 'no_need_now';

export type AppLanguage = 'English' | 'Hindi' | 'Hinglish';

export type CurrencyCode = 'INR' | 'USD' | 'GBP' | 'EUR' | 'AED' | 'SGD';

export type NavRoute =
  | 'home'
  | 'ask'
  | 'services'
  | 'checklists'
  | 'cost'
  | 'history'
  | 'settings';

export interface ServiceHistoryRecord {
  id: string;
  ownerId: string;
  category: ServiceCategoryId;
  serviceDate: string;
  previousProblem: string;
  workPerformed: string;
  productsUsed: string;
  importantInstructions: string;
  warrantyDetails: string;
  futureNotes: string;
  costPaid: number;
  currency: CurrencyCode | string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChecklistItem {
  id: string;
  phase: 'Before Service' | 'Before Approving Work' | 'After Service' | 'Observation';
  label: string;
  done: boolean;
  custom?: boolean;
}

export interface ChecklistRecord {
  id: string;
  ownerId: string;
  title: string;
  category: ServiceCategoryId;
  decisionState: DecisionState;
  reminderDate: string;
  summary: string;
  items: ChecklistItem[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface OwnedProductRecord {
  id: string;
  ownerId: string;
  name: string;
  category: ServiceCategoryId;
  details: string;
  photoNote: string;
  suitabilityNote: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type PriceType = 'confirmed_quote' | 'indicative_estimate' | 'official_price';

export interface ProviderQuoteRecord {
  id: string;
  ownerId: string;
  providerName: string;
  category: ServiceCategoryId;
  city: string;
  scope: string;
  inspectionFee: number;
  labourCost: number;
  partsCost: number;
  materialsCost: number;
  additionalCharges: number;
  taxes: number;
  totalCost: number;
  currency: CurrencyCode | string;
  priceType: PriceType;
  sourceLabel: string;
  qualifications: string;
  ratingText: string;
  availability: string;
  warrantyTerms: string;
  missingInfoNotes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
  meta?: AssistantStructuredResponse;
}

export interface ConversationRecord {
  id: string;
  ownerId: string;
  title: string;
  category: ServiceCategoryId;
  language: AppLanguage;
  decisionState: DecisionState | '';
  safetyFlag: boolean;
  summary: string;
  messages: ChatMessage[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  ownerId: string;
  displayName: string;
  preferredCity: string;
  preferredLanguage: AppLanguage;
  currency: CurrencyCode;
  remindersEnabled: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AssistantSafetyAlert {
  isHazard: boolean;
  severity: 'none' | 'caution' | 'emergency';
  hazardType: string;
  immediateAction: string;
  disclaimer: string;
}

export interface AssistantStructuredResponse {
  reply: string;
  detectedCategory: ServiceCategoryId;
  detectedLanguage: AppLanguage;
  safetyAlert: AssistantSafetyAlert;
  matchedHistoryPrompt: {
    shouldOfferReuse: boolean;
    reason: string;
  };
  ownedProductGuidance: {
    checkedOwnedProducts: boolean;
    suitabilitySummary: string;
    needsVerification: string;
    safetyWarning: string;
  };
  diagnosisSummary: {
    ready: boolean;
    problemSummary: string;
    likelyCauses: string[];
    recommendedPath: string;
    suggestedDecisionState: DecisionState | '';
  };
  suggestedChecklist: {
    ready: boolean;
    title: string;
    items: Array<{
      phase: 'Before Service' | 'Before Approving Work' | 'After Service' | 'Observation';
      label: string;
    }>;
  };
  costComponents: Array<{
    component: string;
    notes: string;
    whatToAsk: string;
  }>;
}

export interface PricingApiStatus {
  connectedProviders: Array<{
    id: string;
    name: string;
    region: string;
    lastUpdated: string;
  }>;
  mode: 'manual_and_adapter_ready' | 'live_connected';
  disclaimer: string;
}
