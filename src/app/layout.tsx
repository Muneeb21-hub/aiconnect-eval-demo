import type { Metadata } from 'next';
import { Providers } from '@/components/Providers';
import './globals.css';

export const metadata: Metadata = {
  title: 'AI Connect Eval Demo — Grounded RAG + Guardrails',
  description:
    'Next.js reference chat using @tensorpass/aiconnect and @tensorpass/aiconnect-react with BM25 retrieval, '
    + 'runtime guards, and an EvalGate-style offline regression harness.',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
