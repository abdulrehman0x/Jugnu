# Security Summary

**Reviewed Files**: 22
**Issues Resolved**: 9

### Issues Resolved
| Area | File | Line | What Was Happening | Impact | Status | How It Was Fixed |
|---|---|---|---|---|---|---|
| Open Audio Prompt Relay & Missing Throttling | `server.ts` | 238 | The `/api/tts/punjabi` endpoint accepted arbitrary free-form text prompts without origin verification or per-IP rate limits, exposing the server's Gemini API quota to abuse. | High | Fixed | Enforced same-origin checks (`isSameOriginPost`), restricted TTS strictly to pre-registered `lafzId` entries in `aajDaLafz.json`, added per-IP sliding-window rate limits and in-flight deduplication. |
| Missing HTTP Security Headers | `server.ts` | 184 | Express responses lacked Content Security Policy (CSP), `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, and `Cross-Origin-Opener-Policy` headers. | Medium | Fixed | Added defense-in-depth security headers across all responses while preserving Google Sign-In popups (`same-origin-allow-popups`) and preview iframe compatibility. |
| Internal Project & Database ID Disclosure | `src/components/leaderboard/MoharLeaderboard.tsx` | 44 | The leaderboard component imported `firebase-applet-config.json` and rendered a full Google Cloud Console URL containing the internal project ID and Firestore database ID in the UI. | Medium | Fixed | Removed the config import and internal console URL from the UI, returning a generic user-friendly message instead. |
| PII & Diagnostic Error Leakage in UI/Logs | `src/lib/firebase.ts`, `src/App.tsx`, `src/components/ErrorBoundary.tsx` | 50 | Raw Firestore error JSON containing user emails, UIDs, and internal document paths was passed into visible alert banners, ErrorBoundary screens, and console logs. | Medium | Fixed | Added `maskEmail` and `formatSafeUserError` to redact emails in logs and replace raw error JSON with safe user-facing messages in `App.tsx` and `ErrorBoundary.tsx`. |
| Shared-Device Session Residual State | `src/App.tsx` | 636 | Signing out ended Firebase Auth without clearing in-memory or `localStorage` learning state, leaving the previous user's progress visible on shared browsers. | Medium | Fixed | Updated `handleSignOut` to reset in-memory progress, clear `cloudProfile`, and reset `localStorage` session data cleanly. |
| Leaderboard Score Spoofing & Email Leak | `firestore.rules`, `src/lib/leaderboardService.ts` | 193 | Verified users could write leaderboard scores independently of their actual `progress/main` document, and `displayName` was not restricted against `@` email strings at the database layer. | High | Fixed | Added cross-document consistency validation (`matchesOwnerProgress` via `existsAfter`/`getAfter`), banned `@` in public leaderboard `displayName`, and deployed updated rules. |
| Private Account Email Mismatch | `firestore.rules` | 45 | Private account writes validated string length on `email` without requiring regex format or matching the verified Auth token email. | Medium | Fixed | Enforced email regex validation and case-insensitive match against `request.auth.token.email` in `isValidPrivateAccount`. |
| Weak Signup Password & Reset Enumeration | `src/components/auth/OnboardingAuthPage.tsx` | 160 | Signup allowed 6-character passwords without complexity checks, password reset messages echoed the target email, and unknown auth errors surfaced raw SDK strings. | Low | Fixed | Raised signup password policy to 8+ characters with letters and numbers, generalized reset confirmation copy, and sanitized default error messages. |
| Untrusted Local Storage Deserialization | `src/lib/fsrsRepository.ts` | 149 | `JSON.parse` output from `localStorage` was spread directly into state without guarding against `__proto__`/`constructor` keys or out-of-range counters. | Low | Fixed | Replaced object spread with explicit field allowlisting, prototype-key filtering, and bounded numeric/date validation. |

### Safeguards Verified
| Area | File | How It's Protected |
|---|---|---|
| API Key & Credential Boundaries | `server.ts`, `.env.example` | `GEMINI_API_KEY` is read exclusively from server-side `process.env`, never exposed to client bundles, and upstream SDK error details are redacted from HTTP responses and server logs. |
| Firestore Isolation & Access Control | `firestore.rules`, `firebase-blueprint.json` | Default-deny root rule, strict verified-owner isolation (`isOwner`), no collection `list` on user subcollections, bounded arrays/maps, and immutable `uid`/`createdAt` fields. |
| Safe Rendering & Output Escaping | `src/components/**` | All dynamic text renders via React JSX text bindings with zero `dangerouslySetInnerHTML`, `innerHTML`, `eval`, or unsafe HTML sinks. |
| Dependency Security Check | `package.json`, `bun.lock` | `bun audit` confirmed no runtime vulnerabilities in server or browser code (only a transitive `@grpc/grpc-js` advisory inside `firebase` Node internals on the latest `firebase@13.4.0` release). |

## PoC Verification

### Unauthenticated Cross-Origin & Arbitrary Prompt Relay on `/api/tts/punjabi`

#### Summary
| Field | Value |
|---|---|
| Issue Type | Missing Origin Guard, Rate Limiting, and Input Allowlisting |
| Impact | High |
| Affected File | `server.ts:238` |
| Test Scenario | `POST /api/tts/punjabi` from `Origin: https://evil.example` with `{"shahmukhi": "arbitrary prompt text", "dialect": "majhi"}` |

#### How It Was Fixed
Added same-origin header validation (`isSameOriginPost`), removed the arbitrary `shahmukhi` text synthesis path in favor of strict `lafzId` lookup against `aajDaLafz.json`, and enforced sliding-window IP rate limits.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Request enters `/api` rate limiter at `server.ts:212` | Request count checked against `API_MAX_REQUESTS` |
| 2 | Reaches `isSameOriginPost(req)` at `server.ts:239` | `Origin` host (`evil.example`) fails host match and immediately returns HTTP `403` |
| 3 | Even for same-origin requests, `server.ts:249` checks `/^[a-zA-Z0-9_-]{1,32}$/.test(lafzId)` and `lafzMap.get(lafzId)` at `server.ts:257` | Arbitrary `shahmukhi` payloads without a valid dataset ID are rejected with HTTP `400` before `GoogleGenAI` is ever initialized |

#### Conclusion
**Fix Verified** - Cross-origin callers and arbitrary text prompts can no longer invoke the server-side Gemini TTS API or drain API quota.

---

### Leaderboard Score Spoofing & PII Leakage

#### Summary
| Field | Value |
|---|---|
| Issue Type | Cross-Document Integrity & Public PII Isolation |
| Impact | High |
| Affected File | `firestore.rules:193` |
| Test Scenario | Verified user writes `{"mohars": 999999, "displayName": "user@gmail.com"}` to `/leaderboard/{uid}` while `/users/{uid}/progress/main` has `mohars: 15` |

#### How It Was Fixed
Updated `isValidLeaderboardEntry` to forbid `@` in public `displayName` values and added `matchesOwnerProgress` using `existsAfter`/`getAfter` to verify leaderboard metrics match the owner's `progress/main` document.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | Client write hits `/leaderboard/{userId}` `allow create` / `allow update` (`firestore.rules:276`) | Ownership verified via `isOwner(userId)` |
| 2 | `isValidLeaderboardEntry` runs (`firestore.rules:172`) | `!data.displayName.matches('.*@.*')` rejects email addresses in public names |
| 3 | `matchesOwnerProgress` runs (`firestore.rules:193`) | `getAfter(.../progress/main).data.mohars` (`15`) mismatches incoming `999999` and returns `PERMISSION_DENIED` |

#### Conclusion
**Fix Verified** - Public leaderboard entries cannot expose email addresses or report scores inconsistent with the learner's persisted progress.

---

### Diagnostic Error JSON & Internal ID Exposure in UI

#### Summary
| Field | Value |
|---|---|
| Issue Type | Sensitive Error & Infrastructure Metadata Disclosure |
| Impact | Medium |
| Affected File | `src/lib/firebase.ts:50`, `src/components/leaderboard/MoharLeaderboard.tsx:44` |
| Test Scenario | Triggering a Firestore permission or quota error renders error state inside `App.tsx` `cloudError` banner or `MoharLeaderboard.tsx` |

#### How It Was Fixed
Removed `firebase-applet-config.json` imports and console URLs from `MoharLeaderboard.tsx`, masked user emails in `maskEmail`, and routed UI error banners through `formatSafeUserError`.

#### Step-by-Step Trace
| Step | What Happens in the Code | Outcome |
|---|---|---|
| 1 | `handleFirestoreError` constructs diagnostic info (`src/lib/firebase.ts:75`) | User and provider emails are masked via `maskEmail` |
| 2 | Error is caught in `App.tsx` (`src/App.tsx:270`) or `ErrorBoundary.tsx` (`src/components/ErrorBoundary.tsx:22`) | Passed through `formatSafeUserError` |
| 3 | `formatSafeUserError` detects JSON (`{`), `authInfo`, or `@` (`src/lib/firebase.ts:62`) | Replaces raw technical details with a plain, non-sensitive message |

#### Conclusion
**Fix Verified** - Internal GCP project IDs, Firestore database IDs, document paths, UIDs, and email addresses are never displayed in the browser UI.
