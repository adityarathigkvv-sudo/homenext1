import { useEffect, useState, type FormEvent } from 'react';
import type { User } from 'firebase/auth';
import {
  CheckCircle2,
  Cloud,
  Download,
  HardDrive,
  LogIn,
  LogOut,
  Shield,
  Trash2,
} from 'lucide-react';
import type {
  AppLanguage,
  CurrencyCode,
  UserProfile,
} from '../types/homenext';

interface SettingsViewProps {
  user: User | null;
  profile: UserProfile;
  onSaveProfile: (next: Omit<UserProfile, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSignIn: () => void;
  onSignOut: () => void;
  onExportAllData: () => void;
  onDeleteAllData: () => Promise<void>;
}

export function SettingsView({
  user,
  profile,
  onSaveProfile,
  onSignIn,
  onSignOut,
  onExportAllData,
  onDeleteAllData,
}: SettingsViewProps) {
  const [displayName, setDisplayName] = useState(profile.displayName);
  const [preferredCity, setPreferredCity] = useState(profile.preferredCity);
  const [preferredLanguage, setPreferredLanguage] = useState<AppLanguage>(profile.preferredLanguage);
  const [currency, setCurrency] = useState<CurrencyCode>(profile.currency);
  const [remindersEnabled, setRemindersEnabled] = useState(profile.remindersEnabled);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [clearedNotice, setClearedNotice] = useState(false);

  useEffect(() => {
    setDisplayName(profile.displayName);
    setPreferredCity(profile.preferredCity);
    setPreferredLanguage(profile.preferredLanguage);
    setCurrency(profile.currency);
    setRemindersEnabled(profile.remindersEnabled);
  }, [profile]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await onSaveProfile({
      displayName,
      preferredCity,
      preferredLanguage,
      currency,
      remindersEnabled,
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 3000);
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Settings & Privacy
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Control your language, service area, cloud account sync, and saved household information.
        </p>
      </div>

      {/* Account & Sync Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            {user ? (
              <Cloud className="w-5 h-5 text-[#0F766E] shrink-0 mt-0.5" />
            ) : (
              <HardDrive className="w-5 h-5 text-slate-500 shrink-0 mt-0.5" />
            )}
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900">
                {user ? 'Cloud Sync Active (Firebase Firestore)' : 'Local Browser Storage Mode'}
              </h2>
              <p className="text-sm text-slate-600 mt-0.5">
                {user
                  ? `Signed in as ${user.email || user.displayName}. Your service memory, checklists, owned products, and quotes are persisted privately in your cloud account.`
                  : 'Your records are currently stored locally in this browser. Sign in with Google to sync across devices and back up securely in Firestore.'}
              </p>
            </div>
          </div>

          {user ? (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign out</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg cursor-pointer whitespace-nowrap"
            >
              <LogIn className="w-4 h-4" />
              <span>Sign in with Google</span>
            </button>
          )}
        </div>
      </section>

      {/* Preferences Form */}
      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="bg-white border border-slate-200 rounded-2xl p-6 space-y-5"
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Household Preferences
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="s-name" className="text-xs font-medium text-slate-700">
              Name (optional)
            </label>
            <input
              id="s-name"
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="How HomeNext can address you"
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label htmlFor="s-city" className="text-xs font-medium text-slate-700">
              City / Service area
            </label>
            <input
              id="s-city"
              type="text"
              value={preferredCity}
              onChange={(e) => setPreferredCity(e.target.value)}
              placeholder="e.g., Pune, Delhi NCR, London"
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:border-[#0F766E]"
            />
          </div>

          <div>
            <label htmlFor="s-lang" className="text-xs font-medium text-slate-700">
              Preferred assistant language
            </label>
            <select
              id="s-lang"
              value={preferredLanguage}
              onChange={(e) => setPreferredLanguage(e.target.value as AppLanguage)}
              className="mt-1 w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="English">English</option>
              <option value="Hindi">Hindi (हिन्दी)</option>
              <option value="Hinglish">Hinglish</option>
            </select>
          </div>

          <div>
            <label htmlFor="s-curr" className="text-xs font-medium text-slate-700">
              Default currency for quotes & records
            </label>
            <select
              id="s-curr"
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

        <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={remindersEnabled}
            onChange={(e) => setRemindersEnabled(e.target.checked)}
            className="rounded border-slate-300 text-[#0F766E] focus:ring-[#0F766E]"
          />
          <span>Show upcoming "Need Later" checklist reminders on the Home screen</span>
        </label>

        <div className="flex items-center gap-3 pt-2">
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg cursor-pointer"
          >
            Save preferences
          </button>
          {savedNotice && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]">
              <CheckCircle2 className="w-4 h-4" />
              Preferences saved
            </span>
          )}
        </div>
      </form>

      {/* Customer Privacy & Data Control */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-[#0F766E]" />
          <h2 className="font-display text-base font-semibold text-slate-900">
            Your Privacy & Data Control
          </h2>
        </div>

        <ul className="text-sm text-slate-600 space-y-2 list-disc pl-5 leading-relaxed">
          <li>
            HomeNext collects only the household service details you choose to enter — no phone numbers, street addresses, or payment cards are required.
          </li>
          <li>
            When signed in, your records are isolated in your private Firebase Firestore space protected by strict owner-only security rules.
          </li>
          <li>
            AI conversations are processed server-side via Google Gemini without exposing API keys in your browser.
          </li>
        </ul>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <button
            type="button"
            onClick={onExportAllData}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export all my data (JSON)</span>
          </button>

          {!confirmDelete ? (
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-red-700 bg-red-50 hover:bg-red-100 rounded-lg cursor-pointer whitespace-nowrap"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>{user ? 'Delete all cloud & local records' : 'Clear local browser data'}</span>
            </button>
          ) : (
            <div className="inline-flex flex-wrap items-center gap-2 p-2 rounded-lg bg-red-50 border border-red-200">
              <span className="text-xs font-medium text-red-900">
                Delete all saved history, checklists, products, and quotes?
              </span>
              <button
                type="button"
                disabled={deleting}
                onClick={async () => {
                  setDeleting(true);
                  try {
                    await onDeleteAllData();
                    setConfirmDelete(false);
                    setClearedNotice(true);
                    setTimeout(() => setClearedNotice(false), 3000);
                  } finally {
                    setDeleting(false);
                  }
                }}
                className="px-3 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-md cursor-pointer"
              >
                {deleting ? 'Deleting...' : 'Confirm delete all'}
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={() => setConfirmDelete(false)}
                className="px-3 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {clearedNotice && (
            <span className="text-xs text-slate-600">
              {user ? 'All cloud and local records deleted.' : 'Local browser data cleared.'}
            </span>
          )}
        </div>
      </section>
    </div>
  );
}
