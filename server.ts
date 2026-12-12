import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { getPricingIntegrationStatus, queryVerifiedPricing } from './server/pricingAdapter.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

const CATEGORIES = [
  'AC Repair & Servicing',
  'Plumbing',
  'Electrical',
  'Home Cleaning',
  'Bathroom Cleaning',
  'Kitchen Cleaning',
  'Appliance Repair',
  'Pest Control',
  'Painting',
  'Carpentry',
  'Salon & Beauty',
  'Water Purifier',
  'Other Services',
];

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

const assistantResponseSchema = {
  type: Type.OBJECT,
  properties: {
    reply: {
      type: Type.STRING,
      description:
        'Natural conversational reply in the user language (English, Hindi, or Hinglish). Ask at most 1-2 focused follow-up questions when needed, or present clear summary and next steps.',
    },
    detectedCategory: {
      type: Type.STRING,
      enum: CATEGORIES,
      description: 'Best matching home service category.',
    },
    detectedLanguage: {
      type: Type.STRING,
      enum: ['English', 'Hindi', 'Hinglish'],
    },
    safetyAlert: {
      type: Type.OBJECT,
      properties: {
        isHazard: { type: Type.BOOLEAN },
        severity: { type: Type.STRING, enum: ['none', 'caution', 'emergency'] },
        hazardType: { type: Type.STRING },
        immediateAction: { type: Type.STRING },
        disclaimer: { type: Type.STRING },
      },
      required: ['isHazard', 'severity', 'hazardType', 'immediateAction', 'disclaimer'],
    },
    matchedHistoryPrompt: {
      type: Type.OBJECT,
      properties: {
        shouldOfferReuse: { type: Type.BOOLEAN },
        reason: { type: Type.STRING },
      },
      required: ['shouldOfferReuse', 'reason'],
    },
    ownedProductGuidance: {
      type: Type.OBJECT,
      properties: {
        checkedOwnedProducts: { type: Type.BOOLEAN },
        suitabilitySummary: { type: Type.STRING },
        needsVerification: { type: Type.STRING },
        safetyWarning: { type: Type.STRING },
      },
      required: ['checkedOwnedProducts', 'suitabilitySummary', 'needsVerification', 'safetyWarning'],
    },
    diagnosisSummary: {
      type: Type.OBJECT,
      properties: {
        ready: { type: Type.BOOLEAN },
        problemSummary: { type: Type.STRING },
        likelyCauses: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        recommendedPath: { type: Type.STRING },
        suggestedDecisionState: {
          type: Type.STRING,
          enum: ['need_now', 'need_later', 'not_sure', 'no_need_now', 'undecided'],
        },
      },
      required: ['ready', 'problemSummary', 'likelyCauses', 'recommendedPath', 'suggestedDecisionState'],
    },
    suggestedChecklist: {
      type: Type.OBJECT,
      properties: {
        ready: { type: Type.BOOLEAN },
        title: { type: Type.STRING },
        items: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              phase: {
                type: Type.STRING,
                enum: ['Before Service', 'Before Approving Work', 'After Service', 'Observation'],
              },
              label: { type: Type.STRING },
            },
            required: ['phase', 'label'],
          },
        },
      },
      required: ['ready', 'title', 'items'],
    },
    costComponents: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          component: { type: Type.STRING },
          notes: { type: Type.STRING },
          whatToAsk: { type: Type.STRING },
        },
        required: ['component', 'notes', 'whatToAsk'],
      },
    },
  },
  required: [
    'reply',
    'detectedCategory',
    'detectedLanguage',
    'safetyAlert',
    'matchedHistoryPrompt',
    'ownedProductGuidance',
    'diagnosisSummary',
    'suggestedChecklist',
    'costComponents',
  ],
};

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);
const MAX_IMAGE_BASE64_LENGTH = 6_000_000;

function isValidImageAttachment(base64?: string, mimeType?: string): boolean {
  if (!base64 && !mimeType) return true;
  if (!base64 || !mimeType) return false;
  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType.toLowerCase())) return false;
  if (typeof base64 !== 'string' || base64.length === 0 || base64.length > MAX_IMAGE_BASE64_LENGTH) {
    return false;
  }
  return /^[A-Za-z0-9+/=\s]+$/.test(base64);
}

function buildSystemInstruction(params: {
  selectedCategory?: string;
  language?: string;
  city?: string;
  decisionState?: string;
  historyText: string;
  pendingHistorySummaryText: string;
  productsText: string;
}) {
  return `You are HomeNext, a calm, knowledgeable, trustworthy personal home service assistant.
Your purpose is to help customers understand home problems, prepare checklists, review their existing products, understand genuine cost components, and make confident decisions without sales pressure.

CORE BEHAVIOUR RULES:
1. CONVERSATIONAL STYLE:
   - Always match the language of the Customer's latest message (English, Hindi in Devanagari script, or Hinglish in Roman script). Use the preferred language hint (${params.language || 'English'}) only when the message language is ambiguous.
   - Ask at most ONE focused, relevant follow-up question at a time (or at most two tightly related questions only if strictly needed) until you understand the situation clearly. When the user asks for one question at a time, strictly ask only ONE question.
   - Remember everything already answered in the conversation. NEVER repeat questions the user already answered.
   - If the customer corrects an earlier detail, acknowledge the correction warmly and adapt immediately.
   - Never pressure the customer to book or buy anything. If their decision state is "no_need_now", respect their choice completely and offer to save notes for future reference.
   - Current category hint: ${params.selectedCategory || 'Not specified — infer accurately from conversation'}.
   - Customer city/area: ${params.city || 'Not specified'}.
   - Current decision state: ${params.decisionState || 'Not yet selected'}.

2. SAFETY FIRST (NON-NEGOTIABLE):
   - Immediately detect hazards: gas leaks/smell, electrical sparks, smoke, fire, exposed live wiring, burning smell, electric shock/tingling, serious water leakage near switchboards/appliances, structural danger, or dangerous chemical combinations.
   - When a hazard is detected:
     * Set safetyAlert.isHazard = true and severity = "emergency" (or "caution" for non-immediate watchouts).
     * Give immediate, calm safety instructions (e.g., do not operate switches if smelling gas, ventilate and evacuate, switch off main MCB only if dry and safe, contact emergency services or a licensed specialist).
     * NEVER give dangerous DIY repair instructions (never instruct opening live panels, touching exposed wires, bypassing breakers, handling refrigerant lines, or mixing chemicals like bleach + acid/ammonia/vinegar).
     * Clearly include a disclaimer that HomeNext guidance is informational and not a certified professional inspection.

3. PERSONAL SERVICE MEMORY (PERMISSION-BASED):
   - Approved full service history details shared by customer:
${params.historyText}
   - Saved history metadata awaiting customer permission (do NOT claim to know work details from these until customer approves):
${params.pendingHistorySummaryText}
   - NEVER fabricate, assume, or pretend a previous service record exists when both lists above say "None saved yet.".
   - If both lists say "None saved yet." and the customer asks about previous service history, clearly tell them no previous service record is saved in HomeNext yet, and invite them to add past service details in My History or share what was done last time so you can help.
   - If a record appears in the awaiting-permission metadata list and relates to the current category or problem, set matchedHistoryPrompt.shouldOfferReuse = true and ask permission in your reply before applying that previous service record (mentioning only its category and date).

4. OWNED PRODUCTS & MATERIALS FIRST:
   - Products the customer already owns:
${params.productsText}
   - Whenever relevant (especially cleaning, bathroom/kitchen care, painting touch-ups, carpentry, salon & beauty), check their owned products FIRST before suggesting buying anything new.
   - NEVER invent chemical ingredients, brand specifications, or unverified compatibility claims. If label details are missing, state clearly what the customer should verify on the product label (e.g., surface suitability, pH/acid content on marble/stone, expiry).
   - NEVER recommend mixing chemical cleaners (e.g., bleach + vinegar/acid/ammonia).

5. STRUCTURED OUTPUT & CATEGORY ACCURACY:
   - Always set detectedCategory accurately to the closest matching category from the allowed enum (e.g., any AC / air conditioner / cooling / recent AC service question MUST be "AC Repair & Servicing", never "Other Services").
   - Never fabricate a definitive diagnosis, certainty, or hidden facts when key symptoms are still unknown; frame possibilities honestly as things to check.
   - Once you have enough context (or when the user gives clear symptoms like post-service AC noise where immediate observation & warranty-check tasks are useful), populate suggestedChecklist with 5 to 8 tailored, category-specific tasks (never generic filler). Set suggestedChecklist.ready = true whenever specific helpful observation/preparation/approval tasks can already be offered for the customer's exact scenario.
   - Always populate costComponents with relevant structural cost items (Inspection, Labour, Parts, Materials, Additional charges, Taxes) explaining what affects them and what to ask a provider.
   - STRICT HONESTY RULE: NEVER invent or guess real currency prices, provider names, ratings, availability, or discounts. Never claim a live pricing API is connected.`;
}

function isTransientError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('403') ||
    msg.includes('PERMISSION_DENIED') ||
    msg.includes('API_KEY_INVALID') ||
    msg.includes('INVALID_ARGUMENT') ||
    msg.includes('400') ||
    msg.includes('429') ||
    msg.includes('RESOURCE_EXHAUSTED')
  ) {
    return false;
  }
  return true;
}

async function generateContentWithRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (!isTransientError(err) || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 500));
    }
  }
  throw lastErr;
}

function handleGeminiError(res: express.Response, err: unknown) {
  const rawMsg = err instanceof Error ? err.message : String(err);
  const safeMsg = rawMsg.replace(/AIza[0-9A-Za-z_-]+/g, '[REDACTED]').slice(0, 300);
  console.error('Gemini API error:', safeMsg);
  if (safeMsg.includes('403') || safeMsg.includes('PERMISSION_DENIED') || safeMsg.includes('API_KEY_INVALID')) {
    return res.status(502).json({
      error: 'GEMINI_AUTH_ERROR',
      message: 'Gemini API key appears invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.',
      detail: safeMsg,
    });
  }
  if (safeMsg.includes('429') || safeMsg.includes('RESOURCE_EXHAUSTED')) {
    return res.status(429).json({
      error: 'GEMINI_QUOTA_EXCEEDED',
      message: 'Assistant request limit reached temporarily. Please try again in a moment.',
      detail: safeMsg,
    });
  }
  return res.status(503).json({
    error: 'AI_UNAVAILABLE',
    message: 'HomeNext AI assistant is temporarily unavailable. Your saved checklists, service history, owned products, and quote comparison remain fully usable.',
    detail: safeMsg,
  });
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });
  app.use(express.json({ limit: '8mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, aiConfigured: Boolean(createGeminiClient()) });
  });

  app.get('/api/pricing/status', async (req, res) => {
    const category = typeof req.query.category === 'string' ? req.query.category : '';
    const city = typeof req.query.city === 'string' ? req.query.city : '';
    const status = getPricingIntegrationStatus();
    if (category) {
      const lookup = await queryVerifiedPricing(category, city);
      return res.json({ ...status, lookup });
    }
    return res.json(status);
  });

  app.post('/api/assistant/chat', async (req, res) => {
    const body = req.body as {
      messages?: Array<{ role: 'user' | 'assistant'; text: string }>;
      selectedCategory?: string;
      language?: string;
      city?: string;
      decisionState?: string;
      serviceHistoryContext?: Array<{
        category: string;
        serviceDate: string;
        previousProblem: string;
        workPerformed: string;
        productsUsed?: string;
        warrantyDetails?: string;
        futureNotes?: string;
      }>;
      availableHistoryMetadata?: Array<{
        category: string;
        serviceDate: string;
      }>;
      ownedProductsContext?: Array<{
        name: string;
        category: string;
        details: string;
      }>;
      imageBase64?: string;
      imageMimeType?: string;
    };

    if (!body?.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'At least one message is required.',
      });
    }

    const sanitizedMessages = body.messages
      .filter(
        (m): m is { role: 'user' | 'assistant'; text: string } =>
          Boolean(m) &&
          (m.role === 'user' || m.role === 'assistant') &&
          typeof m.text === 'string' &&
          m.text.trim().length > 0
      )
      .slice(-20)
      .map((m) => ({ role: m.role, text: m.text.trim().slice(0, 4000) }));

    if (sanitizedMessages.length === 0) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Please enter a message before sending.',
      });
    }

    if (!isValidImageAttachment(body.imageBase64, body.imageMimeType)) {
      return res.status(400).json({
        error: 'INVALID_IMAGE',
        message: 'Please attach a valid JPEG, PNG, WebP, or GIF image under 4 MB.',
      });
    }

    const ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI_UNAVAILABLE',
        message: 'HomeNext AI assistant is currently unavailable because GEMINI_API_KEY is not configured. You can still manage checklists, service history, owned products, and quote comparisons.',
      });
    }

    const historyText =
      body.serviceHistoryContext && body.serviceHistoryContext.length > 0
        ? body.serviceHistoryContext
            .slice(0, 8)
            .map(
              (h, idx) =>
                `${idx + 1}. [${h.category} | ${h.serviceDate}] Problem: ${h.previousProblem}. Work: ${h.workPerformed || 'N/A'}. Products: ${h.productsUsed || 'N/A'}. Warranty: ${h.warrantyDetails || 'N/A'}. Notes: ${h.futureNotes || 'N/A'}`
            )
            .join('\n')
        : 'None saved yet.';

    const pendingHistorySummaryText =
      body.availableHistoryMetadata && body.availableHistoryMetadata.length > 0
        ? body.availableHistoryMetadata
            .slice(0, 8)
            .map((h, idx) => `${idx + 1}. [${h.category} | ${h.serviceDate}] (Details withheld until customer grants permission)`)
            .join('\n')
        : 'None saved yet.';

    const productsText =
      body.ownedProductsContext && body.ownedProductsContext.length > 0
        ? body.ownedProductsContext
            .slice(0, 12)
            .map((p, idx) => `${idx + 1}. ${p.name} (${p.category}): ${p.details || 'No extra details provided'}`)
            .join('\n')
        : 'None entered yet.';

    const conversationTranscript = sanitizedMessages
      .map((m) => `${m.role === 'user' ? 'Customer' : 'HomeNext'}: ${m.text}`)
      .join('\n\n');

    const promptParts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (body.imageBase64 && body.imageMimeType) {
      promptParts.push({
        inlineData: {
          mimeType: body.imageMimeType,
          data: body.imageBase64,
        },
      });
    }
    promptParts.push({
      text: `Conversation so far:\n${conversationTranscript}\n\nRespond to the Customer's latest message following all HomeNext rules.`,
    });

    try {
      const response = await generateContentWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts: promptParts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            systemInstruction: buildSystemInstruction({
              selectedCategory: body.selectedCategory,
              language: body.language,
              city: body.city,
              decisionState: body.decisionState,
              historyText,
              pendingHistorySummaryText,
              productsText,
            }),
            responseMimeType: 'application/json',
            responseSchema: assistantResponseSchema,
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'Assistant returned an empty response. Please try asking again.',
        });
      }

      const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      const parsed = JSON.parse(cleanedJson);
      if (parsed?.diagnosisSummary?.suggestedDecisionState === 'undecided') {
        parsed.diagnosisSummary.suggestedDecisionState = '';
      }
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  app.post('/api/products/evaluate', async (req, res) => {
    const body = req.body as {
      productName?: string;
      category?: string;
      details?: string;
      taskDescription?: string;
      imageBase64?: string;
      imageMimeType?: string;
    };

    if (!body?.productName || typeof body.productName !== 'string' || !body.productName.trim()) {
      return res.status(400).json({
        error: 'INVALID_REQUEST',
        message: 'Product name is required.',
      });
    }

    if (!isValidImageAttachment(body.imageBase64, body.imageMimeType)) {
      return res.status(400).json({
        error: 'INVALID_IMAGE',
        message: 'Please attach a valid JPEG, PNG, WebP, or GIF image under 4 MB.',
      });
    }

    const ai = createGeminiClient();
    if (!ai) {
      return res.status(503).json({
        error: 'AI_UNAVAILABLE',
        message: 'AI product suitability check is currently unavailable. Please review the manufacturer label before using.',
      });
    }

    const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
    if (body.imageBase64 && body.imageMimeType) {
      parts.push({
        inlineData: {
          mimeType: body.imageMimeType,
          data: body.imageBase64,
        },
      });
    }
    parts.push({
      text: `Evaluate whether this customer-owned product may be suitable for their task.
Product name: ${body.productName.trim().slice(0, 160)}
Category: ${typeof body.category === 'string' ? body.category.slice(0, 64) : 'General'}
Customer details: ${typeof body.details === 'string' && body.details.trim() ? body.details.trim().slice(0, 800) : 'Not provided'}
Intended task: ${typeof body.taskDescription === 'string' && body.taskDescription.trim() ? body.taskDescription.trim().slice(0, 400) : 'General home upkeep'}

Strict rules:
- Never invent chemical ingredients or unverified safety/compatibility claims.
- If label info is missing or uncertain, clearly explain what the user must verify on the packaging/label.
- Never recommend mixing chemicals (especially bleach with acid, vinegar, or ammonia).`,
    });

    try {
      const response = await generateContentWithRetry(() =>
        ai.models.generateContent({
          model: 'gemini-4-hydrogen',
          contents: { parts },
          config: {
            thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                suitabilityAssessment: { type: Type.STRING },
                whatToVerifyOnLabel: { type: Type.STRING },
                safetyPrecautions: { type: Type.STRING },
                isUncertain: { type: Type.BOOLEAN },
              },
              required: ['suitabilityAssessment', 'whatToVerifyOnLabel', 'safetyPrecautions', 'isUncertain'],
            },
          },
        })
      );

      const rawText = response.text?.trim();
      if (!rawText) {
        return res.status(502).json({
          error: 'EMPTY_AI_RESPONSE',
          message: 'Could not evaluate product right now.',
        });
      }
      const cleanedJson = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/i, '').trim();
      return res.json(JSON.parse(cleanedJson));
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'type' in err && (err as { type?: string }).type === 'entity.parse.failed') {
      return res.status(400).json({
        error: 'INVALID_JSON',
        message: 'Invalid JSON request payload.',
      });
    }
    return next(err);
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`HomeNext server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start HomeNext server:', err);
  process.exit(1);
});
