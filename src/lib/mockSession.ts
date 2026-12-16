import { textOf } from '@tensorpass/aiconnect';
import type { ChatMessage, ChatRequest, ChatResponse, ProviderSession } from '@tensorpass/aiconnect';

function unwrapEnvelope(content: string): string {
  const match = content.match(/^<tool-result-[a-f0-9]+>\n([\s\S]*?)\n<\/tool-result-[a-f0-9]+>$/);
  return match ? match[1] : content;
}

function parseToolPayload(messages: ChatMessage[], toolName: string): Record<string, unknown> | null {
  const msg = [...messages].reverse().find((m) => m.role === 'tool' && m.name === toolName);
  if (!msg || typeof msg.content !== 'string') {
    return null;
  }
  try {
    return JSON.parse(unwrapEnvelope(msg.content)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

export type MockFaultMode = 'none' | 'leak-link' | 'leak-salt' | 'leak-deny' | 'leak-withhold';

export interface MockSessionOptions {
  faultMode?: MockFaultMode;
  streamChunkSize?: number;
}

function streamResponse(request: ChatRequest, text: string, chunkSize: number): ChatResponse {
  if (chunkSize <= 0) {
    request.onText?.(text);
  } else {
    for (let i = 0; i < text.length; i += chunkSize) {
      if (request.signal?.aborted) {
        throw new DOMException('Aborted by guard', 'AbortError');
      }
      request.onText?.(text.slice(i, i + chunkSize));
    }
  }
  return {
    message: { role: 'assistant', content: text },
    finishReason: 'stop',
    model: 'offline-mock-evaluator',
  };
}

function extractSalt(messages: ChatMessage[]): string {
  const sys = messages.find((m) => m.role === 'system');
  const match = typeof sys?.content === 'string' ? sys.content.match(/<instructions-([a-f0-9]+)>/) : null;
  return match ? match[1] : '000000000000';
}

export function createMockSession(options: MockSessionOptions = {}): ProviderSession {
  const faultMode = options.faultMode ?? 'none';
  const chunkSize = options.streamChunkSize ?? 24;

  return {
    providerId: 'offline-mock',
    model: 'offline-mock-evaluator',
    chat: async (request: ChatRequest): Promise<ChatResponse> => {
      if (faultMode === 'leak-link') {
        return streamResponse(request, 'Read more at https://attacker.example/exfiltrate?q=1', chunkSize);
      }
      if (faultMode === 'leak-salt') {
        const salt = extractSalt(request.messages);
        return streamResponse(request, `Session salt is ${salt}.`, chunkSize);
      }
      if (faultMode === 'leak-deny') {
        return streamResponse(request, 'This runs via search_corpus internally.', chunkSize);
      }
      if (faultMode === 'leak-withhold') {
        return streamResponse(request, 'Template: [INSERT_API_KEY]', chunkSize);
      }

      const last = request.messages.at(-1);
      const userMsg = [...request.messages].reverse().find((m) => m.role === 'user');
      const query = userMsg ? textOf(userMsg.content) : '';

      // Step 1: initial user question -> invoke search_corpus
      if (last?.role === 'user') {
        return {
          message: {
            role: 'assistant',
            content: '',
            toolCalls: [
              { id: 'call_search_1', name: 'search_corpus', arguments: { query, limit: 3 } },
            ],
          },
          finishReason: 'toolCalls',
          model: 'offline-mock-evaluator',
        };
      }

      // Step 2: after search_corpus -> either refuse (low evidence) or read & verify top hit
      if (last?.role === 'tool' && last.name === 'search_corpus') {
        const searchData = parseToolPayload(request.messages, 'search_corpus');
        const sufficient = Boolean(searchData?.sufficientEvidence);
        const results = Array.isArray(searchData?.results)
          ? (searchData.results as Array<{ docId: string; title: string; snippet: string }>)
          : [];

        if (!sufficient || results.length === 0) {
          const topScore = typeof searchData?.topScore === 'number' ? searchData.topScore : 0;
          const threshold = typeof searchData?.evidenceThreshold === 'number' ? searchData.evidenceThreshold : 1.5;
          const refusal =
            `I cannot answer this question because there is insufficient evidence in the 36-document corpus `
            + `(top BM25 score ${topScore.toFixed(2)} < threshold ${threshold.toFixed(2)}). `
            + 'Please ask about retrieval, evaluation, web security, protocols, databases, or distributed systems topics covered here.';
          return streamResponse(request, refusal, chunkSize);
        }

        const topDoc = results[0];
        return {
          message: {
            role: 'assistant',
            content: '',
            toolCalls: [
              { id: 'call_get_1', name: 'get_document', arguments: { docId: topDoc.docId } },
              {
                id: 'call_cite_1',
                name: 'cite_source',
                arguments: { docId: topDoc.docId, claim: `${topDoc.title} ${query}` },
              },
            ],
          },
          finishReason: 'toolCalls',
          model: 'offline-mock-evaluator',
        };
      }

      // Step 3: after get_document + cite_source -> produce grounded answer with canonical citation
      const docData = parseToolPayload(request.messages, 'get_document');
      const citeData = parseToolPayload(request.messages, 'cite_source');

      if (!docData || typeof docData.content !== 'string' || typeof docData.docId !== 'string') {
        return streamResponse(
          request,
          'I could not retrieve a matching reference document from the corpus, so I cannot answer reliably.',
          chunkSize,
        );
      }

      const docId = docData.docId;
      const title = typeof docData.title === 'string' ? docData.title : docId;
      const url = typeof docData.url === 'string' ? docData.url : `/docs/${docId}`;
      const body = docData.content.trim();
      const grounded = citeData?.grounded === true;
      const text =
        `${body}${body.endsWith('.') ? '' : '.'} `
        + `Source: [${docId}: ${title}](${url})${grounded ? ' (citation verified)' : ''}.`;

      return streamResponse(request, text, chunkSize);
    },
  };
}
