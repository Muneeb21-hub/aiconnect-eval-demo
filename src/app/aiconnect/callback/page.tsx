import type { Metadata } from 'next';
import { CallbackHandler } from '@/components/CallbackHandler';

export const metadata: Metadata = {
  title: 'AI Connect Sign-In Callback',
  robots: { index: false, follow: false },
};

export default function CallbackPage() {
  return <CallbackHandler />;
}
