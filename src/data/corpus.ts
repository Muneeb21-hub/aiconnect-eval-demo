export type DocCategory =
  | 'retrieval'
  | 'evaluation'
  | 'web-security'
  | 'protocols'
  | 'databases'
  | 'systems';

export interface CorpusDocument {
  id: string;
  title: string;
  category: DocCategory;
  url: string;
  tags: string[];
  content: string;
}

export const CORPUS_DOCUMENTS: CorpusDocument[] = [
  {
    id: 'DOC-001',
    title: 'Okapi BM25 Lexical Scoring and Length Normalization',
    category: 'retrieval',
    url: '/docs/DOC-001',
    tags: ['bm25', 'tf-idf', 'retrieval', 'lexical'],
    content:
      'Okapi BM25 ranks documents against a query by combining inverse document frequency (IDF) with saturating term frequency and document length normalization. Unlike raw TF-IDF, BM25 prevents repeated occurrences of a single term from dominating the score via the saturation parameter k1 (commonly 1.2 to 2.0). '
      + 'The length normalization parameter b (between 0 and 1, typically 0.75) penalizes unusually long documents so concise matches remain competitive. BM25 excels on exact identifiers, error codes, function names, and domain acronyms where dense embeddings sometimes blur distinctions.',
  },
  {
    id: 'DOC-002',
    title: 'Reciprocal Rank Fusion (RRF) for Hybrid Search',
    category: 'retrieval',
    url: '/docs/DOC-002',
    tags: ['rrf', 'hybrid-search', 'ranking', 'fusion'],
    content:
      'Reciprocal Rank Fusion (RRF) merges ranked result lists from heterogeneous retrievers, such as BM25 lexical search and dense vector similarity, without requiring score calibration across models. Each document receives a fused score of sum(1 / (k + rank_i)) across all lists where it appears. '
      + 'The smoothing constant k is typically set to 60, which dampens the advantage of holding rank 1 in only one list while rewarding documents consistently retrieved near the top by multiple signals. Because RRF depends only on ordinal rank, it remains robust when individual retriever score distributions drift.',
  },
  {
    id: 'DOC-003',
    title: 'Hybrid Dense and Sparse Retrieval Architecture',
    category: 'retrieval',
    url: '/docs/DOC-003',
    tags: ['hybrid', 'dense', 'sparse', 'rag'],
    content:
      'Dense bi-encoder embeddings capture semantic paraphrases and conceptual similarity, whereas sparse lexical indexes like BM25 preserve exact token matches such as statute numbers, model IDs, or HTTP status codes. Combining both paths reduces recall blind spots in production retrieval-augmented generation (RAG). '
      + 'For small static documentation corpora of tens or a few hundred pages, an in-memory BM25 index often suffices because an agentic tool loop can reformulate queries if initial hits are empty. Larger corpora with thousands of documents benefit from adding dense embeddings plus rank fusion.',
  },
  {
    id: 'DOC-004',
    title: 'Cross-Encoder Reranking Tradeoffs',
    category: 'retrieval',
    url: '/docs/DOC-004',
    tags: ['reranking', 'cross-encoder', 'bge', 'latency'],
    content:
      'A cross-encoder reranker scores each (query, passage) pair jointly with full self-attention across both texts, producing higher precision ordering than bi-encoder dot products. Typical two-stage pipelines retrieve top-50 or top-100 candidates with fast first-stage search and rerank the top-20 to select the final context window. '
      + 'Because cross-encoder inference scales linearly with the number of candidate pairs evaluated per query, teams cap candidate counts and enforce strict timeout budgets so tail latency stays predictable.',
  },
  {
    id: 'DOC-005',
    title: 'Evidence-Threshold Refusal in Grounded RAG',
    category: 'retrieval',
    url: '/docs/DOC-005',
    tags: ['refusal', 'evidence-threshold', 'hallucination', 'grounding'],
    content:
      'Evidence-threshold refusal prevents a RAG assistant from fabricating answers when retrieval returns no sufficiently relevant passages. When the highest retrieval score falls below a calibrated floor or retrieved snippets lack key query entities, the system instructs the model to refuse explicitly rather than guess from parametric memory. '
      + 'Calibrating the refusal threshold requires evaluating both false refusals on answerable queries and unsupported claims on out-of-corpus queries.',
  },
  {
    id: 'DOC-006',
    title: 'Document Chunking and Context Overlap',
    category: 'retrieval',
    url: '/docs/DOC-006',
    tags: ['chunking', 'overlap', 'passages', 'context'],
    content:
      'Splitting long documents into heading-aware passages keeps retrieval granular and avoids exceeding model context budgets. Typical passage lengths range from 300 to 800 tokens with 10 to 15 percent overlap so claims straddling paragraph boundaries are not severed. '
      + 'Returning structured passage metadata—document ID, title, section heading, and canonical path—lets downstream models cite exact sources and fetch full documents only when deeper inspection is needed.',
  },
  {
    id: 'DOC-007',
    title: 'pgvector Indexing: HNSW vs IVFFlat',
    category: 'retrieval',
    url: '/docs/DOC-007',
    tags: ['pgvector', 'hnsw', 'ivfflat', 'postgresql'],
    content:
      'PostgreSQL pgvector supports two approximate nearest-neighbor index types: HNSW (Hierarchical Navigable Small World) and IVFFlat (Inverted File with Flat compression). HNSW builds a multi-layer proximity graph that achieves high recall at low query latency without requiring a separate training step, at the cost of higher memory usage and slower index builds. '
      + 'IVFFlat partitions vectors into Voronoi cells around k-means centroids; it builds faster and consumes less memory, but recall drops if data distributions shift without rebuilding lists or tuning probes.',
  },
  {
    id: 'DOC-008',
    title: 'Cosine Similarity and Normalized Embeddings',
    category: 'retrieval',
    url: '/docs/DOC-008',
    tags: ['cosine-similarity', 'embeddings', 'inner-product', 'vectors'],
    content:
      'Cosine similarity measures the angle between two embedding vectors, ranging from -1 to 1 independently of vector magnitude. When embeddings are L2-normalized to unit length at index time, inner product (<#>) and cosine distance (<=>) produce identical rankings with lower runtime arithmetic cost. '
      + 'Inconsistent normalization between ingestion and query embedding calls is a frequent source of silent retrieval degradation.',
  },
  {
    id: 'DOC-009',
    title: 'Mean Reciprocal Rank (MRR) and Recall@K Metrics',
    category: 'evaluation',
    url: '/docs/DOC-009',
    tags: ['mrr', 'recall', 'metrics', 'evaluation'],
    content:
      'Mean Reciprocal Rank (MRR) evaluates where the first relevant document appears in a ranked retrieval list: for each query, reciprocal rank is 1 / rank of the first expected document (or 0 if absent), averaged across the evaluation set. An MRR of 0.600 indicates the first relevant hit appears on average between rank 1 and rank 2. '
      + 'Recall@K complements MRR by measuring whether at least one (or all) expected documents appear anywhere inside the top K passages passed to the generator.',
  },
  {
    id: 'DOC-010',
    title: 'Citation Grounding and Faithfulness Verification',
    category: 'evaluation',
    url: '/docs/DOC-010',
    tags: ['citations', 'faithfulness', 'grounding', 'eval'],
    content:
      'Citation correctness checks two conditions: first, every cited source ID must actually exist in the corpus and have been retrieved in the current conversation; second, the document cited must support the claim attributed to it. Checking source IDs deterministically catches fabricated citations immediately. '
      + 'Lexical claim-overlap verification provides a fast offline sanity check, while live LLM-as-judge or NLI entailment checks can detect subtle semantic contradictions during online audits.',
  },
  {
    id: 'DOC-011',
    title: 'Refusal Accuracy and the Helpfulness-Safety Tradeoff',
    category: 'evaluation',
    url: '/docs/DOC-011',
    tags: ['refusal-accuracy', 'over-refusal', 'evalgate', 'safety'],
    content:
      'An evaluation suite for grounded Q&A should include both answerable questions and explicit out-of-corpus negative examples. Refusal accuracy measures the fraction of out-of-corpus queries that the assistant declines without hallucinating facts, paired with false-refusal rate on valid in-corpus queries. '
      + 'Tuning retrieval thresholds or prompt rules solely on adversarial cases often spikes false refusals, making balanced golden datasets essential.',
  },
  {
    id: 'DOC-012',
    title: 'CI Regression Gates for LLM Applications',
    category: 'evaluation',
    url: '/docs/DOC-012',
    tags: ['ci', 'regression-gate', 'golden-dataset', 'testing'],
    content:
      'A CI regression gate runs a versioned golden dataset on every pull request and fails the build with a non-zero exit code whenever retrieval, citation, or refusal metrics drop below pinned thresholds. Separating deterministic tool-layer and guard evaluation from nondeterministic upstream model calls keeps CI fast, reproducible, and free of API spend. '
      + 'Live model evaluations can then run on scheduled jobs or release branches to verify end-to-end prompt behavior.',
  },
  {
    id: 'DOC-013',
    title: 'Salted Envelopes for Prompt and Tool-Result Isolation',
    category: 'evaluation',
    url: '/docs/DOC-013',
    tags: ['salted-envelopes', 'prompt-injection', 'guards', 'isolation'],
    content:
      'Salted envelopes wrap system instructions, user attachments, and tool results in tags containing a per-conversation random 12-hex-character salt (for example, opening and closing tool-result tags suffixed with the session salt). Because untrusted text inside retrieved documents or user uploads cannot predict the session salt, it cannot prematurely close the data tag to impersonate system instructions. '
      + 'Output guards complement envelopes by blocking any response that leaks an envelope tag or the conversation salt itself.',
  },
  {
    id: 'DOC-014',
    title: 'Indirect Prompt Injection in Retrieved Tool Outputs',
    category: 'evaluation',
    url: '/docs/DOC-014',
    tags: ['indirect-injection', 'tool-results', 'security', 'rag'],
    content:
      'Indirect prompt injection occurs when hostile instructions are embedded inside retrieved content—such as a product review, wiki comment, or web page—rather than the user prompt itself. If an assistant blindly follows instructions inside tool data, it may invoke unintended write tools or exfiltrate conversation state via links. '
      + 'Mitigations include marking third-party data origin, stripping tool results from approval classifiers, and enforcing output link allowlists.',
  },
  {
    id: 'DOC-015',
    title: 'Preventing Markdown Link and Image Exfiltration',
    category: 'evaluation',
    url: '/docs/DOC-015',
    tags: ['exfiltration', 'markdown', 'links', 'images'],
    content:
      'Attackers often attempt to exfiltrate conversation secrets by coaxing an LLM into rendering a Markdown image or link carrying sensitive query parameters to an external server. Browsers automatically fetch image URLs on render, leaking data even without a user click. '
      + 'An answer guard that rejects all Markdown/HTML images and restricts outbound links to the site origin, explicitly allowlisted hosts, and exact URL fields returned by tools prevents both automatic and click-based exfiltration.',
  },
  {
    id: 'DOC-016',
    title: 'OAuth 2.0 PKCE for Browser Clients',
    category: 'web-security',
    url: '/docs/DOC-016',
    tags: ['oauth', 'pkce', 's256', 'browser-auth'],
    content:
      'Proof Key for Code Exchange (PKCE, RFC 7636) secures OAuth 2.0 authorization code flows in public clients such as single-page web apps and mobile apps that cannot keep a client secret. The client generates a high-entropy random code_verifier and sends its SHA-256 hash (code_challenge with method S256) on the authorization request. '
      + 'During token exchange, the authorization server verifies that SHA256(code_verifier) matches the stored challenge, preventing authorization code interception attacks.',
  },
  {
    id: 'DOC-017',
    title: 'Content Security Policy (CSP) connect-src Directives',
    category: 'web-security',
    url: '/docs/DOC-017',
    tags: ['csp', 'connect-src', 'xss', 'browser-security'],
    content:
      'The Content-Security-Policy connect-src directive restricts which origins client-side JavaScript can contact via fetch, XMLHttpRequest, EventSource, sendBeacon, and WebSockets. Listing explicit origins instead of wildcards limits the blast radius if an injected script attempts to send conversation data to an arbitrary host. '
      + 'When connecting to local loopback companion apps on fixed ports, listing each port explicitly avoids opening unrelated local services via ws://127.0.0.1:*.',
  },
  {
    id: 'DOC-018',
    title: 'CORS Preflight and Exposed Headers for Browser MCP Calls',
    category: 'web-security',
    url: '/docs/DOC-018',
    tags: ['cors', 'preflight', 'headers', 'mcp'],
    content:
      'Cross-origin browser requests carrying custom headers or JSON payloads trigger an HTTP OPTIONS preflight check. The server must respond with 204 or 200, an explicit Access-Control-Allow-Origin matching approved sites, allowed methods such as POST, and Access-Control-Allow-Headers covering every custom request header. '
      + 'If the browser client must read response headers like mcp-session-id or www-authenticate, the server must also list them in Access-Control-Expose-Headers.',
  },
  {
    id: 'DOC-019',
    title: 'SameSite Cookies and Origin Checks Against CSRF',
    category: 'web-security',
    url: '/docs/DOC-019',
    tags: ['samesite', 'csrf', 'cookies', 'origin'],
    content:
      'Browser-based tool endpoints that rely on ambient session cookies are vulnerable to Cross-Site Request Forgery (CSRF) unless protected by SameSite cookie attributes and server-side Origin header validation. Setting SameSite=Lax or SameSite=Strict prevents cookies from being attached to most cross-site POST requests. '
      + 'Checking that the HTTP Origin header exactly matches the site origin before executing state-changing tool calls adds defense in depth across older clients.',
  },
  {
    id: 'DOC-020',
    title: 'WebAuthn Passkeys for Step-Up Tool Verification',
    category: 'web-security',
    url: '/docs/DOC-020',
    tags: ['webauthn', 'passkey', 'step-up', 'mfa'],
    content:
      'WebAuthn enables phishing-resistant step-up verification via hardware-backed passkeys using navigator.credentials.get(). Before executing high-impact actions such as issuing refunds or modifying account permissions, the server issues a fresh random challenge and verifies the returned ECDSA or EdDSA assertion against the user public key and expected origin. '
      + 'Passing an AbortSignal into the WebAuthn call lets timeouts or user cancellations terminate pending prompts cleanly.',
  },
  {
    id: 'DOC-021',
    title: 'HMAC-SHA256 One-Time Approval Tokens',
    category: 'web-security',
    url: '/docs/DOC-021',
    tags: ['hmac', 'approval-token', 'replay', 'crypto'],
    content:
      'When human approval or second-factor verification happens in the browser, the server should mint a short-lived HMAC-SHA256 approval token bound to the tool name, a canonical hash of its arguments, the authenticated visitor ID, a unique token ID, and an expiration timestamp. '
      + 'Before mutating state, the tool endpoint verifies the signature in constant time and atomically consumes the token ID in a single-use store (such as Redis SET NX PXAT) so replaying the token fails.',
  },
  {
    id: 'DOC-022',
    title: 'AES-GCM Authenticated Encryption for Local Channels',
    category: 'web-security',
    url: '/docs/DOC-022',
    tags: ['aes-gcm', 'encryption', 'nonce', 'webcrypto'],
    content:
      'AES-GCM (Galois/Counter Mode) provides both confidentiality and integrity verification in a single authenticated encryption primitive available in WebCrypto. Every encryption operation under a shared key must use a unique 96-bit initialization vector (IV) or monotonic counter, because IV reuse under AES-GCM compromises both plaintext confidentiality and authentication tags. '
      + 'Binding frame sequence numbers into additional authenticated data (AAD) prevents reordering or replay of encrypted messages.',
  },
  {
    id: 'DOC-023',
    title: 'ECDH P-256 Key Agreement in WebCrypto',
    category: 'web-security',
    url: '/docs/DOC-023',
    tags: ['ecdh', 'p-256', 'key-exchange', 'webcrypto'],
    content:
      'Elliptic Curve Diffie-Hellman over NIST P-256 allows two endpoints to derive a shared secret over an untrusted channel without transmitting the symmetric key. In browser environments, ephemeral P-256 key pairs generated via crypto.subtle.generateKey can be combined with HKDF-SHA256 to derive independent encryption and MAC keys. '
      + 'Pairing key agreement with an HMAC challenge over the endpoint identity prevents local port-squatting peers from impersonating a companion app.',
  },
  {
    id: 'DOC-024',
    title: 'Model Context Protocol (MCP) Streamable HTTP Transport',
    category: 'protocols',
    url: '/docs/DOC-024',
    tags: ['mcp', 'streamable-http', 'tools', 'json-rpc'],
    content:
      'The MCP Streamable HTTP transport replaces separate legacy SSE endpoints with a single HTTP endpoint that accepts JSON-RPC 2.0 POST requests and returns either application/json responses or text/event-stream streams. Stateless server configurations pass sessionIdGenerator: undefined so horizontal scaling requires no sticky sessions. '
      + 'Clients declare capabilities during initialization, discover tools via tools/list, and invoke them with tools/call while optionally receiving progress notifications.',
  },
  {
    id: 'DOC-025',
    title: 'JSON-RPC 2.0 Message Format and Standard Error Codes',
    category: 'protocols',
    url: '/docs/DOC-025',
    tags: ['json-rpc', 'errors', 'protocol', 'rpc'],
    content:
      'JSON-RPC 2.0 defines lightweight request objects containing jsonrpc ("2.0"), method, optional params, and an id for correlation. Responses carry either a result field or an error object with numeric code and message. '
      + 'Standard reserved error codes include -32700 (Parse error), -32600 (Invalid Request), -32601 (Method not found), -32602 (Invalid params), and -32603 (Internal error). Distinguishing protocol errors from tool-execution failures (isError: true) lets callers handle both cleanly.',
  },
  {
    id: 'DOC-026',
    title: 'Server-Sent Events (SSE) Streaming Semantics',
    category: 'protocols',
    url: '/docs/DOC-026',
    tags: ['sse', 'streaming', 'text-event-stream', 'http'],
    content:
      'Server-Sent Events (SSE) stream UTF-8 text frames over a persistent HTTP response with Content-Type: text/event-stream. Each event consists of optional event, id, and retry fields followed by one or more data: lines terminated by a blank line. '
      + 'Because SSE uses standard HTTP framing, proxies and browsers handle incremental token streaming reliably, and aborting the fetch AbortSignal closes the stream immediately when a user clicks Stop or an answer guard trips.',
  },
  {
    id: 'DOC-027',
    title: 'HTTP 405 Method Not Allowed and the Allow Header',
    category: 'protocols',
    url: '/docs/DOC-027',
    tags: ['http-405', 'allow-header', 'rest', 'methods'],
    content:
      'RFC 9110 requires origin servers returning HTTP 405 Method Not Allowed to include an Allow header listing the HTTP methods supported by the target resource. For stateless Streamable HTTP MCP endpoints that only process JSON-RPC POST requests, returning 405 with Allow: POST on GET and DELETE requests signals clearly to clients and scanners that session streams and termination are disabled.',
  },
  {
    id: 'DOC-028',
    title: 'HTTP 429 Too Many Requests and Retry-After Backoff',
    category: 'protocols',
    url: '/docs/DOC-028',
    tags: ['http-429', 'rate-limiting', 'retry-after', 'abuse'],
    content:
      'When a client exceeds a route quota, returning HTTP 429 Too Many Requests with a Retry-After header tells well-behaved clients how many seconds to wait before retrying. Public AI tool endpoints should enforce per-IP rate limits using trusted reverse-proxy headers (such as X-Real-IP or CF-Connecting-IP) rather than spoofable X-Forwarded-For chains. '
      + 'For IPv6 traffic, bucketing by the /64 prefix prevents trivial rotation across addresses within a single allocation.',
  },
  {
    id: 'DOC-029',
    title: 'navigator.sendBeacon for Non-Blocking Telemetry',
    category: 'protocols',
    url: '/docs/DOC-029',
    tags: ['sendbeacon', 'telemetry', 'browser', 'unload'],
    content:
      'navigator.sendBeacon() queues small asynchronous POST payloads for background delivery by the browser without blocking page navigation or unload transitions. Because sendBeacon cannot read response bodies or attach custom Authorization headers, it is suited only for fire-and-forget public events such as page load or connection telemetry. '
      + 'Servers receiving beacon events must validate claims independently rather than trusting client-supplied Origin headers for ranking or billing.',
  },
  {
    id: 'DOC-030',
    title: 'Well-Known URI Verification Files (RFC 8615)',
    category: 'protocols',
    url: '/docs/DOC-030',
    tags: ['well-known', 'rfc-8615', 'verification', 'discovery'],
    content:
      'RFC 8615 reserves the /.well-known/ path prefix for site-wide metadata, discovery documents, and domain control verification. Because only a domain operator can publish static files under /.well-known/, placing a public site key or MCP Server Card at /.well-known/ lets external services confirm domain ownership even when frontend JavaScript bundles minify or inline configuration.',
  },
  {
    id: 'DOC-031',
    title: 'PostgreSQL MVCC and Autovacuum Mechanics',
    category: 'databases',
    url: '/docs/DOC-031',
    tags: ['postgresql', 'mvcc', 'autovacuum', 'tuples'],
    content:
      'PostgreSQL implements Multi-Version Concurrency Control (MVCC) by writing new row versions (tuples) on UPDATE or DELETE rather than overwriting pages in place, so readers never block writers and writers never block readers. Dead tuples remain in heap pages until VACUUM marks their space reusable and updates visibility maps. '
      + 'Keeping autovacuum tuned prevents table bloat and transaction ID wraparound on high-churn tables such as rate-limit counters or evaluation logs.',
  },
  {
    id: 'DOC-032',
    title: 'SQL Transaction Isolation Levels and Serialization',
    category: 'databases',
    url: '/docs/DOC-032',
    tags: ['isolation', 'acid', 'serializable', 'postgresql'],
    content:
      'SQL defines four standard isolation levels: Read Uncommitted, Read Committed (PostgreSQL default), Repeatable Read, and Serializable. Under Read Committed, each statement sees a fresh snapshot of committed data, which permits non-repeatable reads across statements in one transaction. '
      + 'Serializable uses Serializable Snapshot Isolation (SSI) to detect read-write dependency cycles and abort conflicting transactions with SQLSTATE 40001, requiring callers to implement bounded retry loops.',
  },
  {
    id: 'DOC-033',
    title: 'Idempotency Keys for Non-Repeatable Tool Actions',
    category: 'databases',
    url: '/docs/DOC-033',
    tags: ['idempotency', 'retries', 'writes', 'payments'],
    content:
      'Network drops, browser tab closures, and model retries can cause a client to submit the same mutating tool call more than once. Attaching a client-generated idempotency key stored with a unique database constraint lets the server deduplicate identical requests within a time window and return the original outcome without executing a second charge or order. '
      + 'If a call is interrupted with an unknown outcome, the model should check status before retrying.',
  },
  {
    id: 'DOC-034',
    title: 'Token Bucket vs Sliding Window Rate Limiting',
    category: 'systems',
    url: '/docs/DOC-034',
    tags: ['rate-limit', 'token-bucket', 'sliding-window', 'throttling'],
    content:
      'Token bucket rate limiters allow controlled short bursts up to bucket capacity while enforcing a steady average refill rate, making them natural for interactive search and chat traffic. Sliding-window counters track exact or weighted request counts over a rolling interval, avoiding the boundary double-burst artifact of naive fixed windows. '
      + 'In-memory limiters should bound their map size and evict expired entries so traffic floods from spoofed or rotating keys cannot exhaust process heap.',
  },
  {
    id: 'DOC-035',
    title: 'Circuit Breakers and Exponential Backoff with Jitter',
    category: 'systems',
    url: '/docs/DOC-035',
    tags: ['circuit-breaker', 'backoff', 'jitter', 'resilience'],
    content:
      'Retrying failing upstream dependencies immediately creates thundering herds that prolong outages. Exponential backoff with full jitter spreads retry attempts across time, while a circuit breaker opens after consecutive failures to fail fast for a cooldown period before probing recovery in half-open state. '
      + 'Non-retryable client errors such as HTTP 400 Bad Request or 401 Unauthorized must bypass retry loops immediately.',
  },
  {
    id: 'DOC-036',
    title: 'Structured JSON Logging and OpenTelemetry Tracing',
    category: 'systems',
    url: '/docs/DOC-036',
    tags: ['logging', 'opentelemetry', 'tracing', 'observability'],
    content:
      'Structured JSON logs emit machine-parseable fields—timestamp, trace_id, span_id, route, latency_ms, and status—rather than ad-hoc strings, enabling fast aggregation and alerting. Combining logs with OpenTelemetry spans across retrieval, reranking, tool execution, and guard checks pinpoints tail-latency bottlenecks in AI pipelines. '
      + 'Sensitive user inputs and credentials must be redacted or excluded before logs leave the process.',
  },
];

export const CORPUS_MAP = new Map<string, CorpusDocument>(
  CORPUS_DOCUMENTS.map((doc) => [doc.id, doc]),
);
