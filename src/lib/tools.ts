import { checkToolResult, toolError } from '@tensorpass/aiconnect';
import type { GuardPolicy, ToolDefinition, ToolSource } from '@tensorpass/aiconnect';
import { CORPUS_MAP } from '@/data/corpus';
import { corpusIndex, EVIDENCE_THRESHOLD, tokenize } from './bm25';
import { GUARD_POLICY } from './guardPolicy';

export const TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    name: 'search_corpus',
    title: 'Search Reference Corpus',
    description:
      'Search the 36-document engineering corpus using BM25. Returns ranked results with docId, score, url, '
      + 'and sufficientEvidence boolean against the calibrated evidence threshold.',
    annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        query: { type: 'string', description: 'Search query keywords' },
        limit: { type: 'number', description: 'Maximum hits to return (1-8, default 3)' },
      },
      required: ['query'],
    },
  },
  {
    name: 'get_document',
    title: 'Read Full Document',
    description: 'Fetch the full text, tags, and canonical path of a corpus document by its docId (e.g. DOC-001).',
    annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        docId: { type: 'string', description: 'Document identifier such as DOC-001' },
      },
      required: ['docId'],
    },
  },
  {
    name: 'cite_source',
    title: 'Verify Source Citation',
    description:
      'Verify that a claim is lexically grounded in a specific corpus document and return its canonical citation path.',
    annotations: { readOnlyHint: true, openWorldHint: false, idempotentHint: true },
    inputSchema: {
      type: 'object',
      properties: {
        docId: { type: 'string', description: 'Document identifier such as DOC-001' },
        claim: { type: 'string', description: 'Short claim text to check against the document' },
      },
      required: ['docId', 'claim'],
    },
  },
];

function safeResult(payload: unknown, policy: GuardPolicy): string {
  const serialized = JSON.stringify(payload);
  return checkToolResult(serialized, policy).ok
    ? serialized
    : toolError('Tool output blocked by site guard policy.');
}

export function createCorpusToolSource(policy: GuardPolicy = GUARD_POLICY): ToolSource {
  return {
    listTools: async () => TOOL_DEFINITIONS,
    callTool: async (name, args) => {
      if (name === 'search_corpus') {
        const query = typeof args.query === 'string' ? args.query.trim() : '';
        if (!query) {
          return toolError('query must be a non-empty string');
        }
        const rawLimit = typeof args.limit === 'number' ? args.limit : 3;
        const limit = Math.max(1, Math.min(8, Math.floor(rawLimit)));
        const results = corpusIndex.search(query, limit);
        const topScore = results[0]?.score ?? 0;
        const sufficientEvidence = topScore >= EVIDENCE_THRESHOLD;
        return safeResult(
          {
            query,
            evidenceThreshold: EVIDENCE_THRESHOLD,
            topScore,
            sufficientEvidence,
            results,
          },
          policy,
        );
      }

      if (name === 'get_document') {
        const docId = typeof args.docId === 'string' ? args.docId.trim().toUpperCase() : '';
        const doc = CORPUS_MAP.get(docId);
        if (!doc) {
          return toolError(`Document ${docId || '(empty)'} does not exist in this corpus.`);
        }
        return safeResult(
          {
            docId: doc.id,
            title: doc.title,
            category: doc.category,
            url: doc.url,
            tags: doc.tags,
            content: doc.content,
          },
          policy,
        );
      }

      if (name === 'cite_source') {
        const docId = typeof args.docId === 'string' ? args.docId.trim().toUpperCase() : '';
        const claim = typeof args.claim === 'string' ? args.claim.trim() : '';
        const doc = CORPUS_MAP.get(docId);
        if (!doc) {
          return toolError(`Cannot cite unknown document ${docId || '(empty)'}.`);
        }
        const docTerms = new Set(tokenize(`${doc.title} ${doc.tags.join(' ')} ${doc.content}`));
        const claimTerms = Array.from(new Set(tokenize(claim)));
        const matchedTerms = claimTerms.filter((term) => docTerms.has(term));
        const overlapRatio = claimTerms.length > 0
          ? Number((matchedTerms.length / claimTerms.length).toFixed(3))
          : 0;
        const grounded = matchedTerms.length >= 2 || overlapRatio >= 0.4;
        return safeResult(
          {
            docId: doc.id,
            title: doc.title,
            url: doc.url,
            grounded,
            overlapRatio,
            matchedTerms,
            excerpt: doc.content.split('. ')[0] + '.',
          },
          policy,
        );
      }

      return toolError(`Unknown tool: ${name}`);
    },
  };
}
