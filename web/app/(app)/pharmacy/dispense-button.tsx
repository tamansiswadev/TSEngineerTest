'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

export function DispenseButton({ id }: { id: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  return (
    <button
      className="primary"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await fetch(`/api/v1/prescriptions/${id}/dispense`, { method: 'POST' });
        setPending(false);
        router.refresh();
      }}
    >
      Dispense
    </button>
  );
}
