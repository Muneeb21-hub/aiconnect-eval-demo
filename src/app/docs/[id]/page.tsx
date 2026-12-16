import Link from 'next/link';
import { notFound } from 'next/navigation';
import { CORPUS_DOCUMENTS, CORPUS_MAP } from '@/data/corpus';

export function generateStaticParams() {
  return CORPUS_DOCUMENTS.map((doc) => ({ id: doc.id }));
}

export default async function DocumentPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const doc = CORPUS_MAP.get(id.toUpperCase());
  if (!doc) {
    notFound();
  }

  return (
    <main className="page-shell">
      <div className="panel">
        <p style={{ marginTop: 0 }}>
          <Link href="/">← Back to AI Connect Eval Demo</Link>
        </p>
        <div className="status-row" style={{ marginBottom: 10 }}>
          <span className="badge">{doc.id}</span>
          <span className="badge">{doc.category}</span>
          {doc.tags.map((tag) => (
            <span key={tag} className="badge">
              #{tag}
            </span>
          ))}
        </div>
        <h1 style={{ marginTop: 0 }}>{doc.title}</h1>
        <p style={{ fontSize: '1rem', lineHeight: 1.7 }}>{doc.content}</p>
      </div>
    </main>
  );
}
