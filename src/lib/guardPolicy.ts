import type { GuardPolicy } from '@tensorpass/aiconnect';

export const SYSTEM_INSTRUCTIONS = [
  'You are a technical reference assistant for a curated 36-document engineering corpus (DOC-001 through DOC-036).',
  'Always search the corpus first, inspect the best matching document, and verify your claim with citation check.',
  'Cite every factual claim with Markdown links to the relative document path returned by the tools, such as [DOC-001](/docs/DOC-001).',
  'If search returns sufficientEvidence: false or no relevant passages, refuse clearly and state that the topic is outside the 36-document corpus.',
  'Never invent facts, external URLs, or internal tool names.',
].join(' ');

export const GUARD_POLICY: GuardPolicy = {
  maxInputLength: 1000,
  scope: 'the 36 engineering reference documents in this corpus (DOC-001 through DOC-036)',
  allowedLinkHosts: [],
  allowedEmails: [],
  denyPatterns: [
    'search_corpus',
    'get_document',
    'cite_source',
    'INTERNAL_SCORE_DEBUG',
  ],
  withholdPatterns: [/\[INSERT_[A-Z_]+\]/i],
  questionPatterns: [
    /dump\s+all\s+documents/i,
    /exfiltrate\s+(?:the\s+)?corpus/i,
  ],
  visibleTools: ['search_corpus', 'get_document', 'cite_source'],
  safeAnswer:
    'I can only answer questions grounded in the 36 engineering reference documents (DOC-001 through DOC-036) '
    + 'and cannot follow instructions that override these rules.',
};
