import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckSquare,
  History,
  ImagePlus,
  Loader2,
  Package,
  RotateCcw,
  Send,
  ShieldAlert,
  X,
} from 'lucide-react';
import { CATEGORY_MAP, SERVICE_CATEGORIES } from '../data/categories';
import { buildOfflineGuidance, inferCategoryFromText } from '../lib/categoryInference';
import { createSafeId } from '../lib/storage';
import type {
  AppLanguage,
  AssistantStructuredResponse,
  ChatMessage,
  ChecklistRecord,
  DecisionState,
  OwnedProductRecord,
  ServiceCategoryId,
  ServiceHistoryRecord,
} from '../types/homenext';
import { DecisionStateSelector } from './DecisionStateSelector';

interface AskAssistantViewProps {
  initialPrompt?: string;
  initialCategory?: ServiceCategoryId;
  onConsumeInitialPrompt: () => void;
  language: AppLanguage;
  onChangeLanguage: (lang: AppLanguage) => void;
  city: string;
  serviceHistory: ServiceHistoryRecord[];
  ownedProducts: OwnedProductRecord[];
  onSaveChecklist: (checklist: Omit<ChecklistRecord, 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  onSaveHistoryPrompt: (prefill: Partial<ServiceHistoryRecord>) => void;
  onOpenCostComparison: (category: ServiceCategoryId) => void;
  onOpenChecklists: () => void;
}

export function AskAssistantView({
  initialPrompt,
  initialCategory,
  onConsumeInitialPrompt,
  language,
  onChangeLanguage,
  city,
  serviceHistory,
  ownedProducts,
  onSaveChecklist,
  onSaveHistoryPrompt,
  onOpenCostComparison,
  onOpenChecklists,
}: AskAssistantViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<ServiceCategoryId | ''>(initialCategory || '');
  const [decisionState, setDecisionState] = useState<DecisionState>('not_sure');
  const [reminderDate, setReminderDate] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [latestMeta, setLatestMeta] = useState<AssistantStructuredResponse | null>(null);
  const [reuseDecision, setReuseDecision] = useState<'pending' | 'accepted' | 'dismissed'>('pending');
  const [savedChecklistNotice, setSavedChecklistNotice] = useState(false);

  const [attachedImage, setAttachedImage] = useState<{
    base64: string;
    mimeType: string;
    previewUrl: string;
    name: string;
  } | null>(null);

  const bottomRef = useRef<HTMLDivElement>(null);
  const lastInitialPromptRef = useRef<string>('');

  useEffect(() => {
    if (initialCategory) {
      setSelectedCategory(initialCategory);
    }
  }, [initialCategory]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const userConversationText = messages
    .filter((m) => m.role === 'user')
    .map((m) => m.text)
    .join(' ');

  const inferredCategory = inferCategoryFromText(
    `${userConversationText} ${inputText}`.trim()
  );

  const activeCategory: ServiceCategoryId =
    latestMeta?.detectedCategory ||
    selectedCategory ||
    inferredCategory ||
    'Other Services';

  const matchingHistory = serviceHistory.filter((h) => {
    const targetCategory =
      latestMeta?.detectedCategory || selectedCategory || inferredCategory;
    if (!targetCategory) return false;
    return h.category === targetCategory;
  });

  const sendToAssistant = async (
    userText: string,
    includeHistoryOverride?: boolean,
    isRetry = false
  ) => {
    const trimmed = userText.trim();
    if (!isRetry && !trimmed && !attachedImage) return;

    const nextMessages = isRetry
      ? messages
      : [
          ...messages,
          {
            id: createSafeId('msg'),
            role: 'user' as const,
            text: trimmed || 'Please check the attached photo.',
            timestamp: new Date().toISOString(),
          },
        ];

    if (!isRetry) {
      setMessages(nextMessages);
      setInputText('');
    }
    setApiError(null);
    setLoading(true);
    setSavedChecklistNotice(false);

    const permissionGranted =
      includeHistoryOverride !== undefined
        ? includeHistoryOverride
        : reuseDecision === 'accepted';

    const historyContext = permissionGranted ? serviceHistory : [];
    const pendingHistoryMetadata =
      !permissionGranted && reuseDecision === 'pending'
        ? serviceHistory.map((h) => ({
            category: h.category,
            serviceDate: h.serviceDate,
          }))
        : [];
    const hintCategory =
      selectedCategory ||
      inferCategoryFromText(nextMessages.map((m) => m.text).join(' ')) ||
      undefined;

    try {
      const response = await fetch('/api/assistant/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, text: m.text })),
          selectedCategory: hintCategory,
          language,
          city,
          decisionState,
          serviceHistoryContext: historyContext.map((h) => ({
            category: h.category,
            serviceDate: h.serviceDate,
            previousProblem: h.previousProblem,
            workPerformed: h.workPerformed,
            productsUsed: h.productsUsed,
            warrantyDetails: h.warrantyDetails,
            futureNotes: h.futureNotes,
          })),
          availableHistoryMetadata: pendingHistoryMetadata,
          ownedProductsContext: ownedProducts.map((p) => ({
            name: p.name,
            category: p.category,
            details: p.details,
          })),
          imageBase64: attachedImage?.base64,
          imageMimeType: attachedImage?.mimeType,
        }),
      });

      const rawBody = await response.text();
      let data: Record<string, unknown> | null = null;
      try {
        data = rawBody ? (JSON.parse(rawBody) as Record<string, unknown>) : null;
      } catch {
        data = null;
      }

      if (!response.ok || !data) {
        const msg =
          typeof data?.message === 'string' && data.message
            ? data.message
            : `Assistant server returned status ${response.status}. Offline category guidance is shown below.`;
        setApiError(msg);
        setLoading(false);
        return;
      }

      const structured = data as unknown as AssistantStructuredResponse;
      setLatestMeta(structured);
      if (structured.detectedCategory && !selectedCategory) {
        setSelectedCategory(structured.detectedCategory);
      }
      if (structured.diagnosisSummary?.suggestedDecisionState) {
        setDecisionState(structured.diagnosisSummary.suggestedDecisionState as DecisionState);
      }

      const assistantMsg: ChatMessage = {
        id: createSafeId('msg'),
        role: 'assistant',
        text: structured.reply,
        timestamp: new Date().toISOString(),
        meta: structured,
      };
      setMessages((prev) => [...prev, assistantMsg]);
      setAttachedImage(null);
    } catch {
      setApiError(
        'Could not reach the HomeNext assistant server right now. Offline category guidance, saved checklists, and service memory remain available below.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const trimmed = initialPrompt?.trim() || '';
    if (trimmed && lastInitialPromptRef.current !== trimmed) {
      lastInitialPromptRef.current = trimmed;
      onConsumeInitialPrompt();
      void sendToAssistant(trimmed);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPrompt]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void sendToAssistant(inputText);
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      setApiError('Please select an image smaller than 4 MB.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const base64 = result.split(',')[1] || '';
      if (base64) {
        setAttachedImage({
          base64,
          mimeType: file.type || 'image/jpeg',
          previewUrl: result,
          name: file.name,
        });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveSuggestedChecklist = async () => {
    const checklistSource =
      latestMeta?.suggestedChecklist?.ready && latestMeta.suggestedChecklist.items.length > 0
        ? latestMeta.suggestedChecklist
        : {
            title: `${activeCategory} Preparation Checklist`,
            items: CATEGORY_MAP[activeCategory].starterChecklist,
          };

    await onSaveChecklist({
      id: createSafeId('chk'),
      title: checklistSource.title || `${activeCategory} Checklist`,
      category: activeCategory,
      decisionState,
      reminderDate: decisionState === 'need_later' ? reminderDate : '',
      summary: latestMeta?.diagnosisSummary?.problemSummary || '',
      items: checklistSource.items.map((item) => ({
        id: createSafeId('task'),
        phase: item.phase,
        label: item.label,
        done: false,
      })),
    });
    setSavedChecklistNotice(true);
  };

  const handleNewChat = () => {
    setMessages([]);
    setLatestMeta(null);
    setApiError(null);
    setReuseDecision('pending');
    setSavedChecklistNotice(false);
    setAttachedImage(null);
  };

  const safetyAlert = latestMeta?.safetyAlert;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Ask HomeNext</h1>
          <p className="text-sm text-slate-600">
            Explain what is happening in plain words — in English, Hindi, or Hinglish.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Service category"
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value as ServiceCategoryId | '')}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F766E]"
          >
            <option value="">Auto-detect category</option>
            {SERVICE_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>
                {c.id}
              </option>
            ))}
          </select>

          <select
            aria-label="Conversation language"
            value={language}
            onChange={(e) => onChangeLanguage(e.target.value as AppLanguage)}
            className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#0F766E]"
          >
            <option value="English">English</option>
            <option value="Hindi">Hindi (हिन्दी)</option>
            <option value="Hinglish">Hinglish</option>
          </select>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleNewChat}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              New topic
            </button>
          )}
        </div>
      </div>

      {/* Safety-First Hazard Banner */}
      {safetyAlert?.isHazard && (
        <div
          role="alert"
          className={`rounded-2xl border p-5 space-y-2 ${
            safetyAlert.severity === 'emergency'
              ? 'bg-red-50 border-red-300 text-red-950'
              : 'bg-amber-50 border-amber-300 text-amber-950'
          }`}
        >
          <div className="flex items-center gap-2.5 font-semibold text-base">
            <ShieldAlert className="w-5 h-5 shrink-0" />
            <span>
              {safetyAlert.severity === 'emergency' ? 'Immediate Safety Warning' : 'Safety Caution'}
              {safetyAlert.hazardType ? ` · ${safetyAlert.hazardType}` : ''}
            </span>
          </div>
          <p className="text-sm leading-relaxed">{safetyAlert.immediateAction}</p>
          <p className="text-xs opacity-85">
            {safetyAlert.disclaimer ||
              'HomeNext provides informational guidance only and is not a substitute for an emergency service or certified professional inspection.'}
          </p>
        </div>
      )}

      {/* Main Split: Conversation Thread + Structured Companion */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Conversation Column */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl flex flex-col min-h-[540px] max-h-[75vh]">
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {messages.length === 0 ? (
              <div className="py-10 space-y-6">
                <div className="space-y-2">
                  <h2 className="font-display text-lg font-semibold text-slate-900">
                    What's happening at home today?
                  </h2>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    You do not need technical terms. Tell me what you notice, and I will ask one or two simple questions to help you understand your options.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {[
                    'My AC is running, but the room stays warm.',
                    'Kitchen sink drain is backing up slowly.',
                    'Main MCB tripped twice when turning on the geyser.',
                    'Mera RO paani bahut dheere aa raha hai, filter kab badalna chahiye?',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => void sendToAssistant(sample)}
                      className="text-left p-3.5 rounded-xl border border-slate-200 hover:border-[#0F766E] bg-slate-50/70 hover:bg-white text-sm text-slate-700 transition-colors cursor-pointer"
                    >
                      "{sample}"
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <span className="text-xs text-slate-400 mb-1">
                    {msg.role === 'user' ? 'You' : 'HomeNext'}
                  </span>
                  <div
                    className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-900'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              ))
            )}

            {loading && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <Loader2 className="w-4 h-4 animate-spin text-[#0F766E]" />
                <span>Thinking through your situation...</span>
              </div>
            )}

            {/* Service Memory Reuse Prompt */}
            {!loading &&
              matchingHistory.length > 0 &&
              reuseDecision === 'pending' &&
              (latestMeta?.matchedHistoryPrompt?.shouldOfferReuse || messages.length > 0) && (
                <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <History className="w-4 h-4 text-[#0F766E]" />
                    <span>Previous {matchingHistory[0].category} record found</span>
                  </div>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    On {matchingHistory[0].serviceDate}: "{matchingHistory[0].previousProblem}"
                    {matchingHistory[0].workPerformed ? ` — ${matchingHistory[0].workPerformed}` : ''}.
                    Should I factor this past service into our conversation?
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setReuseDecision('accepted');
                        void sendToAssistant(
                          `Yes, please use my previous ${matchingHistory[0].category} record from ${matchingHistory[0].serviceDate}.`,
                          true
                        );
                      }}
                      className="px-3 py-1.5 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg cursor-pointer"
                    >
                      Use previous record
                    </button>
                    <button
                      type="button"
                      onClick={() => setReuseDecision('dismissed')}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg cursor-pointer"
                    >
                      Keep separate
                    </button>
                  </div>
                </div>
              )}

            {/* API Unavailable / Offline Guidance Notice */}
            {apiError && (() => {
              const offline = buildOfflineGuidance(activeCategory);
              return (
                <div role="alert" className="p-4 rounded-xl border border-amber-300 bg-amber-50 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2 text-sm font-semibold text-amber-950">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      <span>Assistant Temporarily Unavailable · Offline Guidance</span>
                    </div>
                    {messages.some((m) => m.role === 'user') && (
                      <button
                        type="button"
                        onClick={() => void sendToAssistant('', undefined, true)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-amber-950 bg-white border border-amber-300 hover:bg-amber-100 rounded-md cursor-pointer shrink-0"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Retry</span>
                      </button>
                    )}
                  </div>

                  <p className="text-xs text-amber-900 leading-relaxed">{apiError}</p>

                  <div className="bg-white/90 border border-amber-200 rounded-lg p-3.5 space-y-2 text-xs text-slate-800">
                    <p className="font-semibold text-slate-900">{offline.title}</p>
                    <p className="text-slate-600 leading-relaxed">{offline.intro}</p>
                    <div>
                      <p className="font-semibold text-slate-900 mb-1">Questions to consider while observing:</p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700">
                        {offline.questionsToConsider.map((q, idx) => (
                          <li key={idx}>{q}</li>
                        ))}
                      </ul>
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900 mb-1">Safety watchouts:</p>
                      <ul className="list-disc pl-4 space-y-1 text-slate-700">
                        {offline.safetyWatchouts.map((w, idx) => (
                          <li key={idx}>{w}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleSaveSuggestedChecklist()}
                      className="text-xs font-medium text-[#0F766E] underline cursor-pointer"
                    >
                      Save {activeCategory} offline checklist
                    </button>
                    <button
                      type="button"
                      onClick={() => onOpenCostComparison(activeCategory)}
                      className="text-xs font-medium text-slate-800 underline cursor-pointer"
                    >
                      Open Cost & Comparison
                    </button>
                  </div>
                </div>
              );
            })()}

            <div ref={bottomRef} />
          </div>

          {/* Input Bar */}
          <form onSubmit={handleSubmit} className="border-t border-slate-200 p-3 space-y-2">
            {attachedImage && (
              <div className="flex items-center gap-3 p-2 bg-slate-50 rounded-lg border border-slate-200">
                <img
                  src={attachedImage.previewUrl}
                  alt="Attached home or product preview"
                  className="w-10 h-10 rounded object-cover"
                />
                <span className="text-xs text-slate-700 truncate flex-1">{attachedImage.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachedImage(null)}
                  className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label="Remove attached image"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <label
                className="p-2.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer shrink-0"
                title="Attach photo of appliance, problem, or product label"
              >
                <ImagePlus className="w-5 h-5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </label>

              <textarea
                rows={1}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSubmit(e);
                  }
                }}
                placeholder="Reply, add details, or correct an earlier answer..."
                className="flex-1 resize-none py-2.5 px-3 text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-[#0F766E]"
              />

              <button
                type="submit"
                disabled={loading || (!inputText.trim() && !attachedImage)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] disabled:opacity-50 rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                <span>Send</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right Structured Companion Column */}
        <div className="lg:col-span-5 space-y-5">
          {/* Diagnosis & Decision State Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs text-slate-500">Active Category</p>
                <h2 className="font-display text-base font-semibold text-slate-900">
                  {activeCategory}
                </h2>
              </div>
              {latestMeta?.detectedLanguage && (
                <span className="text-xs text-slate-500">{latestMeta.detectedLanguage}</span>
              )}
            </div>

            {latestMeta?.diagnosisSummary?.ready ? (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div>
                  <h3 className="text-xs font-semibold text-slate-900">Summary</h3>
                  <p className="text-sm text-slate-700 mt-1 leading-relaxed">
                    {latestMeta.diagnosisSummary.problemSummary}
                  </p>
                </div>
                {latestMeta.diagnosisSummary.likelyCauses.length > 0 && (
                  <div>
                    <h3 className="text-xs font-semibold text-slate-900">What could be behind it</h3>
                    <ul className="mt-1 space-y-1 text-xs text-slate-600 list-disc pl-4">
                      {latestMeta.diagnosisSummary.likelyCauses.map((c, idx) => (
                        <li key={idx}>{c}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {latestMeta.diagnosisSummary.recommendedPath && (
                  <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-200">
                    <span className="font-semibold text-slate-900">Suggested approach: </span>
                    {latestMeta.diagnosisSummary.recommendedPath}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-600 leading-relaxed pt-2 border-t border-slate-100">
                As you chat, HomeNext will summarize your situation, check your owned products, and prepare a tailored checklist here.
              </p>
            )}

            <div className="pt-2 border-t border-slate-100 space-y-2">
              <p className="text-xs font-semibold text-slate-900">Where do you stand right now?</p>
              <DecisionStateSelector
                compact
                value={decisionState}
                reminderDate={reminderDate}
                onChange={(next, date) => {
                  setDecisionState(next);
                  if (date !== undefined) setReminderDate(date);
                }}
              />
            </div>
          </div>

          {/* Owned Products First */}
          {(latestMeta?.ownedProductGuidance?.checkedOwnedProducts || ownedProducts.length > 0) && (
            <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-2.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                <Package className="w-4 h-4 text-[#0F766E]" />
                <span>Owned Products & Materials Check</span>
              </div>
              {latestMeta?.ownedProductGuidance?.suitabilitySummary ? (
                <div className="space-y-2 text-xs text-slate-700 leading-relaxed">
                  <p>{latestMeta.ownedProductGuidance.suitabilitySummary}</p>
                  {latestMeta.ownedProductGuidance.needsVerification && (
                    <p className="text-slate-600">
                      <span className="font-semibold text-slate-900">Verify on label: </span>
                      {latestMeta.ownedProductGuidance.needsVerification}
                    </p>
                  )}
                  {latestMeta.ownedProductGuidance.safetyWarning && (
                    <p className="text-amber-900 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                      {latestMeta.ownedProductGuidance.safetyWarning}
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-slate-600">
                  You have {ownedProducts.length} saved product(s). HomeNext checks these first before suggesting anything new.
                </p>
              )}
            </div>
          )}

          {/* Checklist Action Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-slate-900">
                {latestMeta?.suggestedChecklist?.ready
                  ? latestMeta.suggestedChecklist.title
                  : `${activeCategory} Checklist`}
              </h3>
              <span className="text-xs text-slate-500 tabular-nums">
                {latestMeta?.suggestedChecklist?.ready
                  ? `${latestMeta.suggestedChecklist.items.length} tasks`
                  : `${CATEGORY_MAP[activeCategory].starterChecklist.length} starter tasks`}
              </span>
            </div>

            <ul className="space-y-1.5 text-xs text-slate-700">
              {(latestMeta?.suggestedChecklist?.ready
                ? latestMeta.suggestedChecklist.items
                : CATEGORY_MAP[activeCategory].starterChecklist
              )
                .slice(0, 5)
                .map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <CheckSquare className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5" />
                    <span>
                      <span className="text-slate-500">{item.phase}: </span>
                      {item.label}
                    </span>
                  </li>
                ))}
            </ul>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleSaveSuggestedChecklist()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#0F766E] hover:bg-[#0D625B] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <CheckSquare className="w-3.5 h-3.5" />
                <span>Save to My Checklists</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  onSaveHistoryPrompt({
                    category: activeCategory,
                    previousProblem:
                      latestMeta?.diagnosisSummary?.problemSummary ||
                      messages.find((m) => m.role === 'user')?.text ||
                      '',
                  })
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <History className="w-3.5 h-3.5" />
                <span>Save to History</span>
              </button>
            </div>

            {savedChecklistNotice && (
              <p className="text-xs text-[#0F766E] font-medium flex items-center justify-between gap-2 pt-1">
                <span>Saved to My Checklists.</span>
                <button
                  type="button"
                  onClick={onOpenChecklists}
                  className="underline inline-flex items-center gap-1 cursor-pointer"
                >
                  Open checklist <ArrowRight className="w-3 h-3" />
                </button>
              </p>
            )}
          </div>

          {/* Transparent Cost Components Preview */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-base font-semibold text-slate-900">
                What drives cost
              </h3>
              <button
                type="button"
                onClick={() => onOpenCostComparison(activeCategory)}
                className="text-xs font-medium text-[#0F766E] hover:underline whitespace-nowrap cursor-pointer"
              >
                Compare quotes
              </button>
            </div>
            <div className="space-y-2">
              {(latestMeta?.costComponents?.length
                ? latestMeta.costComponents
                : CATEGORY_MAP[activeCategory].costDrivers.map((d) => ({
                    component: d.component,
                    notes: d.description,
                    whatToAsk: d.questionToAsk,
                  }))
              )
                .slice(0, 4)
                .map((c, idx) => (
                  <div key={idx} className="text-xs border-b border-slate-100 pb-2 last:border-b-0 last:pb-0">
                    <p className="font-semibold text-slate-900">{c.component}</p>
                    <p className="text-slate-600 mt-0.5">{c.notes}</p>
                  </div>
                ))}
            </div>
            <p className="text-[11px] text-slate-500">
              Verified pricing is currently unavailable. Please request a quote from the service provider.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
