import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  ChecklistRecord,
  ConversationRecord,
  OwnedProductRecord,
  ProviderQuoteRecord,
  ServiceHistoryRecord,
  UserProfile,
} from '../types/homenext';

const LOCAL_KEYS = {
  profile: 'homenext_local_profile_v1',
  history: 'homenext_local_history_v1',
  checklists: 'homenext_local_checklists_v1',
  products: 'homenext_local_products_v1',
  quotes: 'homenext_local_quotes_v1',
  conversations: 'homenext_local_conversations_v1',
};

export function createSafeId(prefix = 'hn'): string {
  const randomPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/[^a-zA-Z0-9_-]/g, '')
      : `${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${randomPart}`.slice(0, 64);
}

function clampStr(value: string | undefined | null, max: number): string {
  return (value ?? '').toString().trim().slice(0, max);
}

function safeNonNeg(value: number | undefined | null): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : 0;
}

function readLocalList<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalList<T>(key: string, items: T[]): void {
  try {
    localStorage.setItem(key, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function getDefaultProfile(ownerId = 'local_guest'): UserProfile {
  return {
    ownerId,
    displayName: '',
    preferredCity: '',
    preferredLanguage: 'English',
    currency: 'INR',
    remindersEnabled: true,
  };
}

// ---------------- PROFILE ----------------

export async function loadUserProfile(uid: string | null): Promise<UserProfile> {
  if (!uid) {
    try {
      const raw = localStorage.getItem(LOCAL_KEYS.profile);
      if (raw) {
        return { ...getDefaultProfile('local_guest'), ...JSON.parse(raw) };
      }
    } catch {
      // ignore
    }
    return getDefaultProfile('local_guest');
  }

  const docPath = `users/${uid}/private/profile`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'private', 'profile'));
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    return getDefaultProfile(uid);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

export async function saveUserProfile(
  uid: string | null,
  profile: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<UserProfile> {
  if (!uid) {
    const localProfile: UserProfile = {
      ownerId: 'local_guest',
      displayName: clampStr(profile.displayName, 120),
      preferredCity: clampStr(profile.preferredCity, 100),
      preferredLanguage: profile.preferredLanguage,
      currency: profile.currency,
      remindersEnabled: Boolean(profile.remindersEnabled),
    };
    localStorage.setItem(LOCAL_KEYS.profile, JSON.stringify(localProfile));
    return localProfile;
  }

  const docPath = `users/${uid}/private/profile`;
  const ref = doc(db, 'users', uid, 'private', 'profile');
  const sanitized = {
    displayName: clampStr(profile.displayName, 120),
    preferredCity: clampStr(profile.preferredCity, 100),
    preferredLanguage: profile.preferredLanguage,
    currency: profile.currency,
    remindersEnabled: Boolean(profile.remindersEnabled),
  };

  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ---------------- SERVICE HISTORY ----------------

function getTimeMillis(ts: unknown): number {
  if (!ts) return 0;
  if (typeof ts === 'object' && ts !== null && 'toMillis' in ts && typeof (ts as { toMillis: () => number }).toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  if (typeof ts === 'string') {
    const ms = Date.parse(ts);
    return Number.isFinite(ms) ? ms : 0;
  }
  return 0;
}

export async function listServiceHistory(uid: string | null): Promise<ServiceHistoryRecord[]> {
  if (!uid) {
    return readLocalList<ServiceHistoryRecord>(LOCAL_KEYS.history);
  }
  const colPath = `users/${uid}/serviceHistory`;
  try {
    const q = query(
      collection(db, 'users', uid, 'serviceHistory'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ServiceHistoryRecord), id: d.id }))
      .sort((a, b) => (b.serviceDate || '').localeCompare(a.serviceDate || ''));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertServiceHistory(
  uid: string | null,
  record: Omit<ServiceHistoryRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<ServiceHistoryRecord> {
  const id = record.id || createSafeId('hist');
  const sanitized = {
    category: record.category,
    serviceDate: clampStr(record.serviceDate, 32) || new Date().toISOString().slice(0, 10),
    previousProblem: clampStr(record.previousProblem, 1000) || 'Service entry',
    workPerformed: clampStr(record.workPerformed, 1000),
    productsUsed: clampStr(record.productsUsed, 500),
    importantInstructions: clampStr(record.importantInstructions, 1000),
    warrantyDetails: clampStr(record.warrantyDetails, 500),
    futureNotes: clampStr(record.futureNotes, 1000),
    costPaid: safeNonNeg(record.costPaid),
    currency: clampStr(record.currency, 10) || 'INR',
  };

  if (!uid) {
    const current = readLocalList<ServiceHistoryRecord>(LOCAL_KEYS.history);
    const item: ServiceHistoryRecord = { id, ownerId: 'local_guest', ...sanitized };
    const idx = current.findIndex((r) => r.id === id);
    const next = idx >= 0 ? current.map((r) => (r.id === id ? item : r)) : [item, ...current];
    writeLocalList(LOCAL_KEYS.history, next);
    return item;
  }

  const docPath = `users/${uid}/serviceHistory/${id}`;
  const ref = doc(db, 'users', uid, 'serviceHistory', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function removeServiceHistory(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const current = readLocalList<ServiceHistoryRecord>(LOCAL_KEYS.history);
    writeLocalList(
      LOCAL_KEYS.history,
      current.filter((r) => r.id !== id)
    );
    return;
  }
  const docPath = `users/${uid}/serviceHistory/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'serviceHistory', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------------- CHECKLISTS ----------------

export async function listChecklists(uid: string | null): Promise<ChecklistRecord[]> {
  if (!uid) {
    return readLocalList<ChecklistRecord>(LOCAL_KEYS.checklists);
  }
  const colPath = `users/${uid}/checklists`;
  try {
    const q = query(
      collection(db, 'users', uid, 'checklists'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ChecklistRecord), id: d.id }))
      .sort((a, b) => getTimeMillis(b.updatedAt) - getTimeMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertChecklist(
  uid: string | null,
  checklist: Omit<ChecklistRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<ChecklistRecord> {
  const id = checklist.id || createSafeId('chk');
  const boundedItems = (checklist.items || []).slice(0, 40).map((item) => ({
    id: clampStr(item.id, 64) || createSafeId('task'),
    phase: item.phase,
    label: clampStr(item.label, 240),
    done: Boolean(item.done),
    custom: Boolean(item.custom),
  }));

  const sanitized = {
    title: clampStr(checklist.title, 160) || 'Home Service Checklist',
    category: checklist.category,
    decisionState: checklist.decisionState,
    reminderDate: clampStr(checklist.reminderDate, 32),
    summary: clampStr(checklist.summary, 1200),
    items: boundedItems,
  };

  if (!uid) {
    const current = readLocalList<ChecklistRecord>(LOCAL_KEYS.checklists);
    const item: ChecklistRecord = { id, ownerId: 'local_guest', ...sanitized };
    const idx = current.findIndex((r) => r.id === id);
    const next = idx >= 0 ? current.map((r) => (r.id === id ? item : r)) : [item, ...current];
    writeLocalList(LOCAL_KEYS.checklists, next);
    return item;
  }

  const docPath = `users/${uid}/checklists/${id}`;
  const ref = doc(db, 'users', uid, 'checklists', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function removeChecklist(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const current = readLocalList<ChecklistRecord>(LOCAL_KEYS.checklists);
    writeLocalList(
      LOCAL_KEYS.checklists,
      current.filter((r) => r.id !== id)
    );
    return;
  }
  const docPath = `users/${uid}/checklists/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'checklists', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------------- OWNED PRODUCTS ----------------

export async function listOwnedProducts(uid: string | null): Promise<OwnedProductRecord[]> {
  if (!uid) {
    return readLocalList<OwnedProductRecord>(LOCAL_KEYS.products);
  }
  const colPath = `users/${uid}/ownedProducts`;
  try {
    const q = query(
      collection(db, 'users', uid, 'ownedProducts'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as OwnedProductRecord), id: d.id }))
      .sort((a, b) => getTimeMillis(b.updatedAt) - getTimeMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertOwnedProduct(
  uid: string | null,
  product: Omit<OwnedProductRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<OwnedProductRecord> {
  const id = product.id || createSafeId('prod');
  const sanitized = {
    name: clampStr(product.name, 160) || 'Unnamed product',
    category: product.category,
    details: clampStr(product.details, 800),
    photoNote: clampStr(product.photoNote, 400),
    suitabilityNote: clampStr(product.suitabilityNote, 1000),
  };

  if (!uid) {
    const current = readLocalList<OwnedProductRecord>(LOCAL_KEYS.products);
    const item: OwnedProductRecord = { id, ownerId: 'local_guest', ...sanitized };
    const idx = current.findIndex((r) => r.id === id);
    const next = idx >= 0 ? current.map((r) => (r.id === id ? item : r)) : [item, ...current];
    writeLocalList(LOCAL_KEYS.products, next);
    return item;
  }

  const docPath = `users/${uid}/ownedProducts/${id}`;
  const ref = doc(db, 'users', uid, 'ownedProducts', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function removeOwnedProduct(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const current = readLocalList<OwnedProductRecord>(LOCAL_KEYS.products);
    writeLocalList(
      LOCAL_KEYS.products,
      current.filter((r) => r.id !== id)
    );
    return;
  }
  const docPath = `users/${uid}/ownedProducts/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'ownedProducts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------------- PROVIDER QUOTES ----------------

export async function listProviderQuotes(uid: string | null): Promise<ProviderQuoteRecord[]> {
  if (!uid) {
    return readLocalList<ProviderQuoteRecord>(LOCAL_KEYS.quotes);
  }
  const colPath = `users/${uid}/providerQuotes`;
  try {
    const q = query(
      collection(db, 'users', uid, 'providerQuotes'),
      where('ownerId', '==', uid),
      limit(100)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ProviderQuoteRecord), id: d.id }))
      .sort((a, b) => getTimeMillis(b.updatedAt) - getTimeMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertProviderQuote(
  uid: string | null,
  quote: Omit<ProviderQuoteRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<ProviderQuoteRecord> {
  const id = quote.id || createSafeId('quote');
  const inspectionFee = safeNonNeg(quote.inspectionFee);
  const labourCost = safeNonNeg(quote.labourCost);
  const partsCost = safeNonNeg(quote.partsCost);
  const materialsCost = safeNonNeg(quote.materialsCost);
  const additionalCharges = safeNonNeg(quote.additionalCharges);
  const taxes = safeNonNeg(quote.taxes);
  const computedTotal =
    inspectionFee + labourCost + partsCost + materialsCost + additionalCharges + taxes;
  const totalCost = safeNonNeg(quote.totalCost) > 0 ? safeNonNeg(quote.totalCost) : computedTotal;

  const sanitized = {
    providerName: clampStr(quote.providerName, 160) || 'Provider Quote',
    category: quote.category,
    city: clampStr(quote.city, 100),
    scope: clampStr(quote.scope, 800),
    inspectionFee,
    labourCost,
    partsCost,
    materialsCost,
    additionalCharges,
    taxes,
    totalCost,
    currency: clampStr(quote.currency, 10) || 'INR',
    priceType: quote.priceType,
    sourceLabel: clampStr(quote.sourceLabel, 160) || 'Customer-entered quote',
    qualifications: clampStr(quote.qualifications, 400),
    ratingText: clampStr(quote.ratingText, 120),
    availability: clampStr(quote.availability, 160),
    warrantyTerms: clampStr(quote.warrantyTerms, 400),
    missingInfoNotes: clampStr(quote.missingInfoNotes, 400),
  };

  if (!uid) {
    const current = readLocalList<ProviderQuoteRecord>(LOCAL_KEYS.quotes);
    const item: ProviderQuoteRecord = { id, ownerId: 'local_guest', ...sanitized };
    const idx = current.findIndex((r) => r.id === id);
    const next = idx >= 0 ? current.map((r) => (r.id === id ? item : r)) : [item, ...current];
    writeLocalList(LOCAL_KEYS.quotes, next);
    return item;
  }

  const docPath = `users/${uid}/providerQuotes/${id}`;
  const ref = doc(db, 'users', uid, 'providerQuotes', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

export async function removeProviderQuote(uid: string | null, id: string): Promise<void> {
  if (!uid) {
    const current = readLocalList<ProviderQuoteRecord>(LOCAL_KEYS.quotes);
    writeLocalList(
      LOCAL_KEYS.quotes,
      current.filter((r) => r.id !== id)
    );
    return;
  }
  const docPath = `users/${uid}/providerQuotes/${id}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'providerQuotes', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

// ---------------- CONVERSATIONS ----------------

export async function listConversations(uid: string | null): Promise<ConversationRecord[]> {
  if (!uid) {
    return readLocalList<ConversationRecord>(LOCAL_KEYS.conversations);
  }
  const colPath = `users/${uid}/conversations`;
  try {
    const q = query(
      collection(db, 'users', uid, 'conversations'),
      where('ownerId', '==', uid),
      limit(30)
    );
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => ({ ...(d.data() as ConversationRecord), id: d.id }))
      .sort((a, b) => getTimeMillis(b.updatedAt) - getTimeMillis(a.updatedAt));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, colPath);
  }
}

export async function upsertConversation(
  uid: string | null,
  conv: Omit<ConversationRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
): Promise<ConversationRecord> {
  const id = conv.id || createSafeId('conv');
  const boundedMessages = (conv.messages || []).slice(-60).map((m) => ({
    id: clampStr(m.id, 64),
    role: m.role,
    text: clampStr(m.text, 4000),
    timestamp: clampStr(m.timestamp, 48),
  }));

  const sanitized = {
    title: clampStr(conv.title, 160) || 'HomeNext Session',
    category: conv.category,
    language: clampStr(conv.language, 20) as ConversationRecord['language'],
    decisionState: clampStr(conv.decisionState, 32) as ConversationRecord['decisionState'],
    safetyFlag: Boolean(conv.safetyFlag),
    summary: clampStr(conv.summary, 1500),
    messages: boundedMessages,
  };

  if (!uid) {
    const current = readLocalList<ConversationRecord>(LOCAL_KEYS.conversations);
    const item: ConversationRecord = { id, ownerId: 'local_guest', ...sanitized };
    const idx = current.findIndex((r) => r.id === id);
    const next = idx >= 0 ? current.map((r) => (r.id === id ? item : r)) : [item, ...current];
    writeLocalList(LOCAL_KEYS.conversations, next.slice(0, 20));
    return item;
  }

  const docPath = `users/${uid}/conversations/${id}`;
  const ref = doc(db, 'users', uid, 'conversations', id);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        ...sanitized,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: uid,
        ...sanitized,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ownerId: uid, ...sanitized };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

// ---------------- MIGRATION ON SIGN-IN ----------------

export async function migrateGuestDataToFirestore(uid: string): Promise<number> {
  let migrated = 0;
  const localHistory = readLocalList<ServiceHistoryRecord>(LOCAL_KEYS.history);
  const localChecklists = readLocalList<ChecklistRecord>(LOCAL_KEYS.checklists);
  const localProducts = readLocalList<OwnedProductRecord>(LOCAL_KEYS.products);
  const localQuotes = readLocalList<ProviderQuoteRecord>(LOCAL_KEYS.quotes);

  for (const h of localHistory) {
    await upsertServiceHistory(uid, h);
    migrated++;
  }
  for (const c of localChecklists) {
    await upsertChecklist(uid, c);
    migrated++;
  }
  for (const p of localProducts) {
    await upsertOwnedProduct(uid, p);
    migrated++;
  }
  for (const q of localQuotes) {
    await upsertProviderQuote(uid, q);
    migrated++;
  }

  if (migrated > 0) {
    localStorage.removeItem(LOCAL_KEYS.history);
    localStorage.removeItem(LOCAL_KEYS.checklists);
    localStorage.removeItem(LOCAL_KEYS.products);
    localStorage.removeItem(LOCAL_KEYS.quotes);
  }
  return migrated;
}

export function clearAllLocalData(): void {
  Object.values(LOCAL_KEYS).forEach((k) => localStorage.removeItem(k));
}

export async function deleteAllCloudData(uid: string): Promise<void> {
  const subcollections = [
    'serviceHistory',
    'checklists',
    'ownedProducts',
    'providerQuotes',
    'conversations',
  ] as const;

  for (const sub of subcollections) {
    const colPath = `users/${uid}/${sub}`;
    try {
      const q = query(collection(db, 'users', uid, sub), where('ownerId', '==', uid), limit(100));
      const snap = await getDocs(q);
      for (const d of snap.docs) {
        await deleteDoc(doc(db, 'users', uid, sub, d.id));
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, colPath);
    }
  }

  const profilePath = `users/${uid}/private/profile`;
  try {
    const profileRef = doc(db, 'users', uid, 'private', 'profile');
    const existing = await getDoc(profileRef);
    if (existing.exists()) {
      await deleteDoc(profileRef);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, profilePath);
  }
}
