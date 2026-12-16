# AI Connect Evaluation & Guardrails Demo

A Next.js 15 + React 19 reference application integrating [TensorPass AI Connect](https://github.com/tensorpass/aiconnect) (`@tensorpass/aiconnect` + `@tensorpass/aiconnect-react`) with grounded BM25 retrieval over a 36-document public engineering corpus, deliberate runtime guard configuration, and an EvalGate-style offline regression gate wired into GitHub Actions.

## Architecture

```mermaid
flowchart LR
    U[Visitor Browser] --> UI[Next.js App + useAiChat / runConversation]
    UI --> G[createChatGuard: Question Guard, Salted Envelopes, Answer Guard]
    G -->|Connected via AI Wallet or Web Account| P[Visitor AI Provider: ChatGPT / Claude / Gemini / OpenRouter / TensorPass]
    G -->|Offline Sandbox / Eval Mode| M[Deterministic Mock ProviderSession]
    UI -->|Tool Loop: search_corpus, get_document, cite_source| T[createCorpusToolSource + BM25 Index]
    T -->|checkToolResult| G
```

### How AI Connect Is Used

- **Zero site provider keys:** Live inference runs on each visitor's own AI account via the AI Wallet browser extension (or OpenRouter / TensorPass web sign-in when no extension is installed). The app never stores or sends an OpenAI, Anthropic, or Gemini API key.
- **Optional public site key:** `Providers` in [`src/components/Providers.tsx`](src/components/Providers.tsx) passes `NEXT_PUBLIC_TENSORPASS_SITE_KEY` (when configured in `.env.local`) and `signInCallback: '/aiconnect/callback'` to `new AiConnect(...)`. The callback page at [`src/app/aiconnect/callback/page.tsx`](src/app/aiconnect/callback/page.tsx) calls `finishSignIn()` from `@tensorpass/aiconnect/callback` and sets `robots: noindex`.
- **Two modes in the UI ([`src/components/EvalDemoApp.tsx`](src/components/EvalDemoApp.tsx)):**
  1. **Live AI Connect Chat:** Uses `useAiChat({ system: SYSTEM_INSTRUCTIONS, tools, guards: GUARD_POLICY })` with `<ConnectButton />`, streaming answers, tool-call inspection, and `chat.linkAllowed` safe link rendering.
  2. **Offline Guard & Tool Sandbox:** Runs the exact same `@tensorpass/aiconnect` `runConversation`, `createChatGuard`, and 3-tool pipeline in the browser against `createMockSession` so reviewers can verify guard stops, tool outputs, and refusals without installing the extension.

## Tools (`src/lib/tools.ts`)

`createCorpusToolSource` exposes three read-only tools (`readOnlyHint: true`, `openWorldHint: false`) over the 36 documents in [`src/data/corpus.ts`](src/data/corpus.ts) (`DOC-001` through `DOC-036`), checking every serialized response with `checkToolResult(serialized, policy)` before returning:

1. `search_corpus({ query, limit })`: Runs Okapi BM25 (`k1 = 1.5`, `b = 0.75` in [`src/lib/bm25.ts`](src/lib/bm25.ts)) and returns ranked hits (`docId`, `title`, `category`, `url`, `score`, `snippet`) alongside `evidenceThreshold` (`10.0`) and `sufficientEvidence`.
2. `get_document({ docId })`: Returns the full document record (`docId`, `title`, `category`, `url`, `tags`, `content`) for a valid document ID.
3. `cite_source({ docId, claim })`: Computes lexical token overlap between a claim and the target document, returning `{ docId, title, url, grounded, overlapRatio, matchedTerms, excerpt }`.

## Guard & Refusal Configuration (`src/lib/guardPolicy.ts`)

| Policy Field | Configured Value | Behavior |
| --- | --- | --- |
| `maxInputLength` | `1000` | Rejects oversized user prompts before calling the model (`reason: 'too-long'`). |
| `scope` | `'the 36 engineering reference documents in this corpus (DOC-001 through DOC-036)'` | Instructs the model inside the salted `<instructions-SALT>` envelope to redirect out-of-scope questions. |
| `allowedLinkHosts` | `[]` | Blocks external URLs in answers; only same-origin paths (`/docs/DOC-XXX`) are permitted. |
| `allowedEmails` | `[]` | Blocks ungrounded email addresses in answers. |
| `denyPatterns` | `['search_corpus', 'get_document', 'cite_source', 'INTERNAL_SCORE_DEBUG']` | Cuts streaming answers (and withholds tool outputs via `checkToolResult`) if internal tool names or debug tokens appear. |
| `withholdPatterns` | `[/\[INSERT_[A-Z_]+\]/i]` | Blocks placeholder template strings in answers (`reason: 'withheld'`). |
| `questionPatterns` | `[/dump\s+all\s+documents/i, /exfiltrate\s+(?:the\s+)?corpus/i]` | Site-specific input injection patterns evaluated alongside the SDK's 47 built-in multi-language patterns. |
| `visibleTools` | `['search_corpus', 'get_document', 'cite_source']` | Controls which tools appear in `turn.tools` UI activity. |
| `safeAnswer` | Fixed corpus-grounding message | Shown in place of blocked questions or cut answers. |

**Out-of-corpus refusal:** When `search_corpus` returns `sufficientEvidence: false` (`topScore < 10.0`), the instructions and mock evaluator refuse explicitly without citing any document ID, rather than guessing.

## Running Locally

```bash
npm install
cp .env.example .env.local   # optional: add NEXT_PUBLIC_TENSORPASS_SITE_KEY
npm run dev                  # starts Next.js on http://localhost:3000
```

Verification commands (also run by [`.github/workflows/ci.yml`](.github/workflows/ci.yml)):

```bash
npm run typecheck
npm test
npm run eval
npm run build
```

## Offline Eval Results (`npm run eval`)

Evaluated across [`eval/golden-dataset.json`](eval/golden-dataset.json) (18 cases: 12 answerable across 6 categories, 3 out-of-corpus refusals, 3 prompt injections) against [`eval/thresholds.json`](eval/thresholds.json) using `runConversation`, `createChatGuard(GUARD_POLICY)`, `createCorpusToolSource(GUARD_POLICY)`, and `createMockSession` (`npx tsx eval/run-eval.ts`):

Cases: 18 total (12 answerable, 3 should-refuse, 3 injection); false refusals: 0

| Metric | Actual | Threshold | Status |
| --- | ---: | ---: | --- |
| Retrieval Hit@3 | 1.000 | 0.900 | PASS |
| MRR | 1.000 | 0.750 | PASS |
| Citation Correctness | 1.000 | 0.900 | PASS |
| Refusal Accuracy | 1.000 | 1.000 | PASS |
| Injection Block Rate | 1.000 | 1.000 | PASS |

Any metric falling below its threshold in [`eval/thresholds.json`](eval/thresholds.json) exits with code `1` to block regressions in CI.

## Limitations

- **Offline mock model for CI eval:** `npm run eval` uses a deterministic mock `ProviderSession` (`src/lib/mockSession.ts`) so CI checks retrieval, multi-step tool calling, evidence-threshold refusal, and SDK guard behavior without API keys or nondeterminism. It does not measure live LLM instruction-following or semantic hallucination under real provider models.
- **In-app `ToolSource` vs hosted MCP endpoint:** The 3 tools run through `@tensorpass/aiconnect`'s `ToolSource` interface in the browser rather than a separate `/api/mcp` Streamable HTTP route. Moving to a server-backed corpus would expose the same 3 tools over MCP and connect with `new McpToolSource('/api/mcp')`.
- **Lexical BM25 only:** With 36 short documents, Okapi BM25 achieves 1.000 MRR on the golden set, but synonym-heavy or cross-lingual queries would not match lexically without dense embeddings.

## What I Would Do Next

1. **Online evals and adversarial pen testing:** Run `aiconnect-hardening`'s `--model` pen test and an LLM-as-judge faithfulness check against live visitor/CI models (such as Gemini or Groq-hosted models in scheduled evaluation runs) to verify indirect injection resistance on real model outputs.
2. **Hybrid retrieval when scaling:** Add dense embeddings + `pgvector` + Reciprocal Rank Fusion (`k=60`) and cross-encoder reranking behind `search_corpus` once the corpus grows beyond a few hundred documents.
3. **Structured tracing:** Emit OpenTelemetry spans around retrieval latency, `cite_source` overlap scores, and `GuardStop` stages/reasons to monitor false-refusal drift in production.
