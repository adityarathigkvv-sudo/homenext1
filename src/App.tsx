import { useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import { AskAssistantView } from './components/AskAssistantView';
import { CostComparisonView } from './components/CostComparisonView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomePage } from './components/HomePage';
import { MyChecklistsView } from './components/MyChecklistsView';
import { MyHistoryView } from './components/MyHistoryView';
import { MyServicesView } from './components/MyServicesView';
import { SettingsView } from './components/SettingsView';
import { TopNav } from './components/TopNav';
import { exportAllDataAsJson } from './lib/exportUtils';
import { auth, googleProvider } from './lib/firebase';
import {
  clearAllLocalData,
  deleteAllCloudData,
  getDefaultProfile,
  listChecklists,
  listOwnedProducts,
  listProviderQuotes,
  listServiceHistory,
  loadUserProfile,
  migrateGuestDataToFirestore,
  removeChecklist,
  removeOwnedProduct,
  removeProviderQuote,
  removeServiceHistory,
  saveUserProfile,
  upsertChecklist,
  upsertOwnedProduct,
  upsertProviderQuote,
  upsertServiceHistory,
} from './lib/storage';
import type {
  AppLanguage,
  ChecklistRecord,
  NavRoute,
  OwnedProductRecord,
  ProviderQuoteRecord,
  ServiceCategoryId,
  ServiceHistoryRecord,
  UserProfile,
} from './types/homenext';

function HomeNextApp() {
  const [route, setRoute] = useState<NavRoute>('home');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authBanner, setAuthBanner] = useState<string | null>(null);

  const [profile, setProfile] = useState<UserProfile>(getDefaultProfile());
  const [serviceHistory, setServiceHistory] = useState<ServiceHistoryRecord[]>([]);
  const [checklists, setChecklists] = useState<ChecklistRecord[]>([]);
  const [ownedProducts, setOwnedProducts] = useState<OwnedProductRecord[]>([]);
  const [providerQuotes, setProviderQuotes] = useState<ProviderQuoteRecord[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  const [pendingPrompt, setPendingPrompt] = useState<string>('');
  const [pendingCategory, setPendingCategory] = useState<ServiceCategoryId | undefined>(undefined);
  const [historyPrefill, setHistoryPrefill] = useState<Partial<ServiceHistoryRecord> | null>(null);

  const refreshWorkspace = useCallback(async (uid: string | null) => {
    setDataLoading(true);
    try {
      const [loadedProfile, loadedHistory, loadedChecklists, loadedProducts, loadedQuotes] =
        await Promise.all([
          loadUserProfile(uid),
          listServiceHistory(uid),
          listChecklists(uid),
          listOwnedProducts(uid),
          listProviderQuotes(uid),
        ]);
      setProfile(loadedProfile);
      setServiceHistory(loadedHistory);
      setChecklists(loadedChecklists);
      setOwnedProducts(loadedProducts);
      setProviderQuotes(loadedQuotes);
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      if (nextUser) {
        try {
          await migrateGuestDataToFirestore(nextUser.uid);
        } catch (err) {
          console.error('Guest migration warning:', err);
        }
        await refreshWorkspace(nextUser.uid);
      } else {
        await refreshWorkspace(null);
      }
    });
    return unsubscribe;
  }, [refreshWorkspace]);

  const handleSignIn = async () => {
    setAuthBanner(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in cancelled or blocked.';
      setAuthBanner(`Could not sign in right now: ${msg}`);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const navigate = (nextRoute: NavRoute, category?: ServiceCategoryId) => {
    if (category) {
      setPendingCategory(category);
    }
    setRoute(nextRoute);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartPrompt = (prompt: string, category?: ServiceCategoryId) => {
    setPendingPrompt(prompt);
    if (category) setPendingCategory(category);
    setRoute('ask');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const uid = user?.uid ?? null;

  const handleLanguageChange = async (lang: AppLanguage) => {
    const next = { ...profile, preferredLanguage: lang };
    setProfile(next);
    await saveUserProfile(uid, next);
  };

  const handleSaveProfile = async (
    next: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const saved = await saveUserProfile(uid, next);
    setProfile(saved);
  };

  const handleSaveHistory = async (
    record: Omit<ServiceHistoryRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const saved = await upsertServiceHistory(uid, record);
    setServiceHistory((prev) => {
      const exists = prev.some((r) => r.id === saved.id);
      return exists ? prev.map((r) => (r.id === saved.id ? saved : r)) : [saved, ...prev];
    });
  };

  const handleDeleteHistory = async (id: string) => {
    await removeServiceHistory(uid, id);
    setServiceHistory((prev) => prev.filter((r) => r.id !== id));
  };

  const handleSaveChecklist = async (
    checklist: Omit<ChecklistRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const saved = await upsertChecklist(uid, checklist);
    setChecklists((prev) => {
      const exists = prev.some((c) => c.id === saved.id);
      return exists ? prev.map((c) => (c.id === saved.id ? saved : c)) : [saved, ...prev];
    });
  };

  const handleDeleteChecklist = async (id: string) => {
    await removeChecklist(uid, id);
    setChecklists((prev) => prev.filter((c) => c.id !== id));
  };

  const handleSaveProduct = async (
    product: Omit<OwnedProductRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const saved = await upsertOwnedProduct(uid, product);
    setOwnedProducts((prev) => {
      const exists = prev.some((p) => p.id === saved.id);
      return exists ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev];
    });
  };

  const handleDeleteProduct = async (id: string) => {
    await removeOwnedProduct(uid, id);
    setOwnedProducts((prev) => prev.filter((p) => p.id !== id));
  };

  const handleSaveQuote = async (
    quote: Omit<ProviderQuoteRecord, 'ownerId' | 'createdAt' | 'updatedAt'>
  ) => {
    const saved = await upsertProviderQuote(uid, quote);
    setProviderQuotes((prev) => {
      const exists = prev.some((q) => q.id === saved.id);
      return exists ? prev.map((q) => (q.id === saved.id ? saved : q)) : [saved, ...prev];
    });
  };

  const handleDeleteQuote = async (id: string) => {
    await removeProviderQuote(uid, id);
    setProviderQuotes((prev) => prev.filter((q) => q.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-[#111827]">
      <TopNav
        activeRoute={route}
        onNavigate={(r) => navigate(r)}
        user={user}
        authReady={authReady}
        onSignIn={() => void handleSignIn()}
        onSignOut={() => void handleSignOut()}
      />

      {authBanner && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-2.5 text-center text-xs text-amber-900">
          {authBanner}
        </div>
      )}

      <main className="flex-1">
        {dataLoading && !authReady ? (
          <div className="max-w-7xl mx-auto px-4 py-20 text-center text-sm text-slate-500">
            Loading your HomeNext workspace...
          </div>
        ) : (
          <>
            {route === 'home' && (
              <HomePage
                language={profile.preferredLanguage}
                onChangeLanguage={(lang) => void handleLanguageChange(lang)}
                onStartPrompt={handleStartPrompt}
                onNavigate={navigate}
                checklists={checklists}
                serviceHistory={serviceHistory}
                remindersEnabled={profile.remindersEnabled}
              />
            )}

            {route === 'ask' && (
              <AskAssistantView
                initialPrompt={pendingPrompt}
                initialCategory={pendingCategory}
                onConsumeInitialPrompt={() => setPendingPrompt('')}
                language={profile.preferredLanguage}
                onChangeLanguage={(lang) => void handleLanguageChange(lang)}
                city={profile.preferredCity}
                serviceHistory={serviceHistory}
                ownedProducts={ownedProducts}
                onSaveChecklist={handleSaveChecklist}
                onSaveHistoryPrompt={(prefill) => {
                  setHistoryPrefill(prefill);
                  navigate('history');
                }}
                onOpenCostComparison={(cat) => navigate('cost', cat)}
                onOpenChecklists={() => navigate('checklists')}
              />
            )}

            {route === 'services' && (
              <MyServicesView
                initialCategory={pendingCategory}
                ownedProducts={ownedProducts}
                onSaveProduct={handleSaveProduct}
                onDeleteProduct={handleDeleteProduct}
                onAskAboutCategory={(cat, prompt) =>
                  handleStartPrompt(
                    prompt || `I need help planning or checking ${cat}.`,
                    cat
                  )
                }
                onSaveStarterChecklist={handleSaveChecklist}
                onOpenCostComparison={(cat) => navigate('cost', cat)}
              />
            )}

            {route === 'checklists' && (
              <MyChecklistsView
                checklists={checklists}
                onSaveChecklist={handleSaveChecklist}
                onDeleteChecklist={handleDeleteChecklist}
              />
            )}

            {route === 'cost' && (
              <CostComparisonView
                initialCategory={pendingCategory}
                defaultCity={profile.preferredCity}
                defaultCurrency={profile.currency}
                quotes={providerQuotes}
                onSaveQuote={handleSaveQuote}
                onDeleteQuote={handleDeleteQuote}
              />
            )}

            {route === 'history' && (
              <MyHistoryView
                records={serviceHistory}
                defaultCurrency={profile.currency}
                prefillRecord={historyPrefill}
                onConsumePrefill={() => setHistoryPrefill(null)}
                onSaveRecord={handleSaveHistory}
                onDeleteRecord={handleDeleteHistory}
                onReuseInAssistant={(rec) =>
                  handleStartPrompt(
                    `I want to follow up on a previous ${rec.category} issue from ${rec.serviceDate} ("${rec.previousProblem}"). Please factor in my saved service history.`,
                    rec.category
                  )
                }
              />
            )}

            {route === 'settings' && (
              <SettingsView
                user={user}
                profile={profile}
                onSaveProfile={handleSaveProfile}
                onSignIn={() => void handleSignIn()}
                onSignOut={() => void handleSignOut()}
                onExportAllData={() =>
                  exportAllDataAsJson({
                    profile,
                    serviceHistory,
                    checklists,
                    ownedProducts,
                    providerQuotes,
                  })
                }
                onDeleteAllData={async () => {
                  clearAllLocalData();
                  if (uid) {
                    await deleteAllCloudData(uid);
                  }
                  await refreshWorkspace(uid);
                }}
              />
            )}
          </>
        )}
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <p>
            HomeNext · Informational home guidance only — consult qualified professionals for urgent repairs or safety hazards.
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => navigate('settings')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Privacy & Data Export
            </button>
            <button
              type="button"
              onClick={() => navigate('cost')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Pricing Honesty
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HomeNextApp />
    </ErrorBoundary>
  );
}
