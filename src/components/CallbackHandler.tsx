'use client';

import { useEffect } from 'react';
import { finishSignIn } from '@tensorpass/aiconnect/callback';

export function CallbackHandler() {
  useEffect(() => {
    finishSignIn();
  }, []);

  return (
    <main className="page-shell">
      <div className="panel">
        <h1>Completing AI Connect sign-in</h1>
        <p>You can close this window if it does not close automatically.</p>
      </div>
    </main>
  );
}
