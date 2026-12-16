'use client';

import { useMemo } from 'react';
import type { ReactNode } from 'react';
import { AiConnect } from '@tensorpass/aiconnect';
import { AiConnectProvider } from '@tensorpass/aiconnect-react';

export function Providers({ children }: { children: ReactNode }) {
  const client = useMemo(
    () =>
      new AiConnect({
        siteKey: process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY || undefined,
        signInCallback: '/aiconnect/callback',
      }),
    [],
  );

  return (
    <AiConnectProvider client={client} locale="en">
      {children}
    </AiConnectProvider>
  );
}
