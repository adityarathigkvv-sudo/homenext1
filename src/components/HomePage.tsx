import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calculator,
  CalendarClock,
  CheckSquare,
  GitCompare,
  History,
  MessageSquare,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { SERVICE_CATEGORIES } from '../data/categories';
import type {
  AppLanguage,
  ChecklistRecord,
  NavRoute,
  ServiceCategoryId,
  ServiceHistoryRecord,
} from '../types/homenext';

interface HomePageProps {
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  onStartPrompt: (prompt: string, category?: ServiceCategoryId) => void;
  onNavigate: (route: NavRoute, category?: ServiceCategoryId) => void;
  checklists: ChecklistRecord[];
  serviceHistory: ServiceHistoryRecord[];
  remindersEnabled: boolean;
}

export function HomePage({
  language,
  onChangeLanguage,
  onStartPrompt,
  onNavigate,
  checklists,
  serviceHistory,
  remindersEnabled,
}: HomePageProps) {
  const [heroInput, setHeroInput] = useState('');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = heroInput.trim();
    if (!trimmed) {
      onNavigate('ask');
      return;
    }
    onStartPrompt(trimmed);
  };

  const quickActions: Array<{
    title: string;
    description: string;
    icon: typeof Wrench;
    action: () => void;
  }> = [
    {
      title: 'Fix a problem',
      description: 'Describe a leak, cooling drop, or electrical fault step by step.',
      icon: Wrench,
      action: () => onStartPrompt('Something needs fixing at home — help me understand the problem.'),
    },
    {
      title: 'Plan a home service',
      description: 'Prepare scope, timings, and safety checks before booking anyone.',
      icon: CalendarClock,
      action: () => onStartPrompt('I want to plan an upcoming home service without rushing.'),
    },
    {
      title: 'Understand service costs',
      description: 'See genuine inspection, labour, parts, and tax components.',
      icon: Calculator,
      action: () => onNavigate('cost'),
    },
    {
      title: 'Compare options',
      description: 'Line up quotes side by side and spot missing information.',
      icon: GitCompare,
      action: () => onNavigate('cost'),
    },
    {
      title: 'View my service history',
      description: 'Revisit past repairs, warranties, and materials used.',
      icon: History,
      action: () => onNavigate('history'),
    },
    {
      title: 'Create a checklist',
      description: 'Generate interactive tasks tailored to your exact situation.',
      icon: CheckSquare,
      action: () => onNavigate('checklists'),
    },
  ];

  const featuredWithPhotos = SERVICE_CATEGORIES.filter((c) => Boolean(c.image));
  const upcomingReminders = remindersEnabled
    ? checklists.filter((c) => c.decisionState === 'need_later' && c.reminderDate)
    : [];

  return (
    <div className="space-y-16 pb-16">
      {/* Hero Split */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 sm:pt-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
            <div className="space-y-4">
              <p className="text-xs font-medium tracking-wide text-[#0F766E]">
                Personal Home Service Assistant · English, Hindi & Hinglish
              </p>
              <h1
                className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12]"
                style={{ textWrap: 'balance' }}
              >
                What's happening at home? Let's figure it out together.
              </h1>
              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                Your personal assistant for understanding home problems, planning services and making confident decisions.
              </p>
            </div>

            {/* Conversational Prompt Box */}
            <form
              onSubmit={handleSubmit}
              className="bg-white border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3"
            >
              <label htmlFor="hero-conversational-input" className="sr-only">
                Tell HomeNext what's happening
              </label>
              <textarea
                id="hero-conversational-input"
                rows={2}
                value={heroInput}
                onChange={(e) => setHeroInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Tell HomeNext what's happening..."
                className="w-full resize-none text-base text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
              />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100">
                <div className="flex items-center gap-1.5" role="group" aria-label="Conversation language">
                  {(['English', 'Hindi', 'Hinglish'] as AppLanguage[]).map((lang) => (
                    <button
                      key={lang}
                      type="button"
                      onClick={() => onChangeLanguage(lang)}
                      className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                        language === lang
                          ? 'bg-slate-900 text-white'
                          : 'text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      {lang}
                    </button>
                  ))}
                </div>

                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <MessageSquare className="w-4 h-4" />
                  <span>Ask HomeNext</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </form>

            {/* Sample Starter Prompts */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-500">
              <span>Try asking:</span>
              <button
                type="button"
                onClick={() => onStartPrompt('My AC is running but not cooling properly.', 'AC Repair & Servicing')}
                className="text-slate-700 hover:text-[#0F766E] underline underline-offset-4 cursor-pointer"
              >
                "My AC is not cooling properly"
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onStartPrompt('Bathroom sink ke neeche se paani tapak raha hai.', 'Plumbing')}
                className="text-slate-700 hover:text-[#0F766E] underline underline-offset-4 cursor-pointer"
              >
                "Sink ke neeche se paani tapak raha hai"
              </button>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onStartPrompt('Do I have anything at home I can use to clean bathroom taps safely?', 'Bathroom Cleaning')}
                className="text-slate-700 hover:text-[#0F766E] underline underline-offset-4 cursor-pointer"
              >
                "Use products I already own"
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="relative h-64 sm:h-80 lg:h-full min-h-[280px] rounded-2xl overflow-hidden border border-slate-200 bg-slate-100">
              {!heroImgFailed ? (
                <img
                  src="/src/assets/images/hero_home_interior_1797012634254.jpg"
                  alt="Calm sunlit living room representing well-cared-for home spaces"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-slate-100 to-slate-200">
                  <ShieldCheck className="w-10 h-10 text-[#0F766E] mb-3" />
                  <p className="font-display text-base font-semibold text-slate-900">
                    Calm, transparent home decisions
                  </p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 p-5 bg-gradient-to-t from-black/75 via-black/35 to-transparent text-white">
                <p className="text-sm font-medium leading-snug">
                  Understand options before spending · Zero sales pressure
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick Actions Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
              How would you like to start?
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Jump directly to a conversation, checklist, cost breakdown, or your saved home records.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {quickActions.map((qa) => {
            const Icon = qa.icon;
            return (
              <button
                key={qa.title}
                type="button"
                onClick={qa.action}
                className="group text-left bg-white border border-slate-200 hover:border-[#0F766E] rounded-xl p-5 transition-colors cursor-pointer flex items-start gap-4"
              >
                <div className="p-2.5 rounded-lg bg-slate-100 group-hover:bg-[#0F766E]/10 text-slate-700 group-hover:text-[#0F766E] transition-colors shrink-0">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-[#0F766E] transition-colors">
                    {qa.title}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">{qa.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Workspace Snapshot (Only shown cleanly if user has saved records or reminders) */}
      {(checklists.length > 0 || serviceHistory.length > 0) && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 grid grid-cols-1 md:grid-cols-3 gap-6 divide-y md:divide-y-0 md:divide-x divide-slate-200">
            <div className="pt-2 md:pt-0">
              <p className="text-xs text-slate-500">Saved Checklists</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {checklists.length}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('checklists')}
                className="text-xs font-medium text-[#0F766E] hover:underline mt-2 cursor-pointer"
              >
                Open My Checklists
              </button>
            </div>
            <div className="pt-4 md:pt-0 md:pl-6">
              <p className="text-xs text-slate-500">Service Memory Records</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {serviceHistory.length}
              </p>
              <button
                type="button"
                onClick={() => onNavigate('history')}
                className="text-xs font-medium text-[#0F766E] hover:underline mt-2 cursor-pointer"
              >
                Review My History
              </button>
            </div>
            <div className="pt-4 md:pt-0 md:pl-6">
              <p className="text-xs text-slate-500">Scheduled Follow-ups</p>
              <p className="font-display text-2xl font-bold text-slate-900 tabular-nums mt-1">
                {upcomingReminders.length}
              </p>
              <p className="text-xs text-slate-600 mt-2 truncate">
                {!remindersEnabled
                  ? 'Reminders turned off in Settings'
                  : upcomingReminders[0]
                    ? `Next: ${upcomingReminders[0].title} (${upcomingReminders[0].reminderDate})`
                    : 'No reminders scheduled'}
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Featured Categories + All 13 Home Services */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-slate-900">
              Explore home service categories
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              You never have to pick a category before chatting — or pick one below to see tailored questions and cost drivers.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('services')}
            className="text-sm font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
          >
            View all 13 categories & owned products
          </button>
        </div>

        {/* 3 Visual Editorial Category Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {featuredWithPhotos.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('services', cat.id)}
              className="group text-left bg-white border border-slate-200 hover:border-[#0F766E] rounded-2xl overflow-hidden transition-colors cursor-pointer flex flex-col"
            >
              <div className="aspect-[4/3] w-full bg-slate-100 overflow-hidden">
                <img
                  src={cat.image}
                  alt={cat.id}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 space-y-1.5">
                <h3 className="font-display text-base font-semibold text-slate-900 group-hover:text-[#0F766E] transition-colors">
                  {cat.id}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{cat.tagline}</p>
              </div>
            </button>
          ))}
        </div>

        {/* Clean Typographic Grid for Remaining Categories */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {SERVICE_CATEGORIES.filter((c) => !c.image).map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => onNavigate('services', cat.id)}
              className="text-left bg-white border border-slate-200 hover:border-[#0F766E] rounded-xl p-4 transition-colors cursor-pointer"
            >
              <h3 className="font-display text-sm font-semibold text-slate-900">{cat.id}</h3>
              <p className="text-xs text-slate-600 mt-1 line-clamp-2">{cat.tagline}</p>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
