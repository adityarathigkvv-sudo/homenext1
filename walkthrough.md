# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 6

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Permission-Gated History | `src/components/AskAssistantView.tsx` | 140 | Full past service details were included on the first AI request before the user approved reuse. | Medium | Fixed | Restricted pending state to category/date metadata (`availableHistoryMetadata`); full `serviceHistoryContext` is sent only after explicit user confirmation. |
| CSV Formula Neutralization | `src/lib/exportUtils.ts` | 56 | Exported CSV cells starting with `=`, `+`, `-`, or `@` were not neutralized for spreadsheet software. | Medium | Fixed | Prefixed formula-trigger characters with a leading single quote inside `escapeCsv`. |
| API Input & Attachment Validation | `server.ts` | 157, 311, 409 | `/api/assistant/chat` and `/api/products/evaluate` did not strictly validate message entries, image MIME types, or malformed JSON parse errors. | Medium | Fixed | Added `isValidImageAttachment` allowlist (`jpeg`, `png`, `webp`, `gif`), message array sanitization, and a JSON syntax error handler returning HTTP 400 JSON. |
| Security Response Headers | `server.ts` | 264 | Express `X-Powered-By` header was enabled and `X-Content-Type-Options` / `Referrer-Policy` headers were unset. | Low | Fixed | Disabled `x-powered-by` and added `X-Content-Type-Options: nosniff` and `Referrer-Policy: strict-origin-when-cross-origin` without blocking iframe previews. |
| Firestore Query Compatibility | `src/lib/storage.ts` | 168 | Owner-filtered Firestore list queries combined `where('ownerId', '==', uid)` with `orderBy(...)`, risking missing-index failures without custom composite indexes. | High | Fixed | Removed `orderBy` from Firestore queries and sorted bounded (`limit(100)`) results deterministically in client memory. |
| Cloud Data Deletion | `src/components/SettingsView.tsx` | 248 | Signed-in users lacked an in-app option to delete all cloud-stored records from Settings. | Medium | Fixed | Added `deleteAllCloudData(uid)` and an inline two-step confirmation control in Settings for both guest and signed-in accounts. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Key Isolation | `server.ts`, `vite.config.ts` | `GEMINI_API_KEY` is read exclusively server-side via `process.env.GEMINI_API_KEY` and scrubbed from error logs; built client bundles in `dist/assets/` contain zero Gemini keys. |
| Firestore Access Rules | `firestore.rules` | Default-deny root rule, strict `isOwner(userId)` + `isVerifiedUser()` checks, field allowlists, `ownerId == request.auth.uid`, length limits, and `npx eslint firestore.rules` passing with 0 errors. |
| Dependency Security | `package.json`, `bun.lock` | `bun audit` verified 443 packages with 0 known vulnerabilities. |
| Safe Rendering | `src/components/*.tsx` | React text bindings are used throughout; no `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or `window.open`/`window.alert` calls exist. |

## PoC Verification

### Unapproved History Context Guard
#### Summary
| Field | Value |
|---|---|
| Issue Type | Pre-permission data sharing in AI request |
| Impact | Medium |
| Affected File | `src/components/AskAssistantView.tsx:140` |
| Test Scenario | User has a saved AC record in `My History` and sends an initial chat prompt while `reuseDecision === 'pending'`. |

#### How It Was Fixed
Split `AskAssistantView.tsx` context into `serviceHistoryContext` (sent only when `reuseDecision === 'accepted'`) and `availableHistoryMetadata` (category + date only while `pending`).

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | User submits initial question in `AskAssistantView.tsx` | `reuseDecision` is `'pending'` |
| 2 | `permissionGranted` evaluates to `false` at `AskAssistantView.tsx:140` | `serviceHistoryContext` is set to `[]` |
| 3 | Request arrives at `/api/assistant/chat` in `server.ts:346` | Gemini receives only category/date metadata and prompts user for permission |

#### Conclusion
**Fix Verified** - Full private service history notes and warranty details cannot leave the browser for AI processing until the customer explicitly clicks "Use previous record".

### Spreadsheet Formula Neutralization in CSV Export
#### Summary
| Field | Value |
|---|---|
| Issue Type | Formula injection in CSV export |
| Impact | Medium |
| Affected File | `src/lib/exportUtils.ts:56` |
| Test Scenario | Exporting a service history record with `previousProblem` set to `=CMD|"/C calc"!A0`. |

#### How It Was Fixed
Updated `escapeCsv` in `src/lib/exportUtils.ts` to prepend a single quote (`'`) whenever a cell begins with `=`, `+`, `-`, `@`, `\t`, or `\r`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `exportServiceHistoryAsCsv` iterates record fields at `src/lib/exportUtils.ts:62` | Raw value `=CMD|"/C calc"!A0` enters `escapeCsv` |
| 2 | Regex `/^[=+\-@\t\r]/` matches at `src/lib/exportUtils.ts:58` | Value becomes `'=CMD|"/C calc"!A0` inside quotes |
| 3 | Automated test asserts exported CSV contains `"'=CMD"` | **Handled Safely** |

#### Conclusion
**Fix Verified** - Spreadsheet applications treat exported values starting with formula characters as plain text.

### Invalid Attachment & Malformed JSON Handling
#### Summary
| Field | Value |
|---|---|
| Issue Type | Unvalidated upload MIME type & malformed JSON handling |
| Impact | Medium |
| Affected File | `server.ts:157, 329, 472` |
| Test Scenario | `POST /api/assistant/chat` with `imageMimeType: "text/html"` and `POST /api/assistant/chat` with `{not-valid-json`. |

#### How It Was Fixed
Added `isValidImageAttachment` MIME/size/base64 checks on both AI endpoints and an Express `entity.parse.failed` JSON error middleware.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request with `imageMimeType: "text/html"` hits `/api/assistant/chat` | Caught by `isValidImageAttachment` at `server.ts:329` |
| 2 | Server returns HTTP `400` `{ error: 'INVALID_IMAGE' }` | Request never reaches Gemini |
| 3 | Request with `{not-valid-json` hits JSON parser middleware at `server.ts:472` | Returns HTTP `400` `{ error: 'INVALID_JSON' }` |

#### Conclusion
**Fix Verified** - Tested live against `http://localhost:3000`; both invalid inputs returned clean `400` JSON responses.
