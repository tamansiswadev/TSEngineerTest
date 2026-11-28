'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function CallButton({ id, status }: { id: string; status: 'WAITING' | 'CALLED' }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await fetch(`/api/v1/queue/${id}/call`, { method: 'POST' });
        setPending(false);
        router.refresh();
      }}
    >
      {status === 'WAITING' ? 'Call' : 'Done'}
    </button>
  );
}
