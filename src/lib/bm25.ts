import { CORPUS_DOCUMENTS } from '@/data/corpus';
import type { CorpusDocument } from '@/data/corpus';

export const EVIDENCE_THRESHOLD = 10.0;

const STOPWORDS = new Set([
  'a', 'an', 'and', 'are', 'as', 'at', 'be', 'by', 'can', 'do', 'does', 'for', 'from',
  'how', 'in', 'into', 'is', 'it', 'its', 'of', 'on', 'or', 'that', 'the', 'their',
  'this', 'to', 'what', 'when', 'where', 'which', 'who', 'why', 'with',
]);

export function tokenize(text: string): string[] {
  const raw = text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
  return raw
    .map((token) => (token.length > 4 && token.endsWith('s') && !token.endsWith('ss') ? token.slice(0, -1) : token))
    .filter((token) => token.length > 1 && !STOPWORDS.has(token));
}

export interface SearchHit {
  docId: string;
  title: string;
  category: string;
  url: string;
  score: number;
  snippet: string;
}

interface IndexedDoc {
  doc: CorpusDocument;
  tf: Map<string, number>;
  length: number;
}

class Bm25Index {
  private readonly docs: IndexedDoc[];
  private readonly df = new Map<string, number>();
  private readonly avgDocLength: number;
  private readonly k1 = 1.5;
  private readonly b = 0.75;

  constructor(documents: CorpusDocument[]) {
    this.docs = documents.map((doc) => {
      const tokens = [
        ...tokenize(doc.title),
        ...tokenize(doc.title),
        ...tokenize(doc.tags.join(' ')),
        ...tokenize(doc.tags.join(' ')),
        ...tokenize(doc.content),
      ];
      const tf = new Map<string, number>();
      for (const token of tokens) {
        tf.set(token, (tf.get(token) ?? 0) + 1);
      }
      for (const term of tf.keys()) {
        this.df.set(term, (this.df.get(term) ?? 0) + 1);
      }
      return { doc, tf, length: tokens.length };
    });
    const totalLength = this.docs.reduce((sum, item) => sum + item.length, 0);
    this.avgDocLength = this.docs.length > 0 ? totalLength / this.docs.length : 1;
  }

  search(query: string, limit = 5): SearchHit[] {
    const queryTerms = Array.from(new Set(tokenize(query)));
    if (queryTerms.length === 0) {
      return [];
    }
    const n = this.docs.length;
    const scored: SearchHit[] = [];

    for (const item of this.docs) {
      let score = 0;
      for (const term of queryTerms) {
        const freq = item.tf.get(term) ?? 0;
        if (freq === 0) {
          continue;
        }
        const docFreq = this.df.get(term) ?? 0;
        const idf = Math.log(1 + (n - docFreq + 0.5) / (docFreq + 0.5));
        const denom = freq + this.k1 * (1 - this.b + this.b * (item.length / this.avgDocLength));
        score += idf * ((freq * (this.k1 + 1)) / denom);
      }
      if (score > 0) {
        scored.push({
          docId: item.doc.id,
          title: item.doc.title,
          category: item.doc.category,
          url: item.doc.url,
          score: Number(score.toFixed(4)),
          snippet: item.doc.content.slice(0, 240) + (item.doc.content.length > 240 ? '...' : ''),
        });
      }
    }

    scored.sort((a, b) => b.score - a.score || a.docId.localeCompare(b.docId));
    return scored.slice(0, Math.max(1, Math.min(limit, 10)));
  }
}

export const corpusIndex = new Bm25Index(CORPUS_DOCUMENTS);
