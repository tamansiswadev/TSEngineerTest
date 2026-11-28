'use client';

import { useEffect, useState } from 'react';

interface StockLevel {
  drug: string;
  onHand: number;
  reorderAt: number;
}

/** Warns pharmacy staff about drugs below their reorder level. */
export function StockBanner() {
  const [low, setLow] = useState<StockLevel[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch('/api/v1/stock-levels')
      .then(async (res) => {
        if (!res.ok) throw new Error(`Stock levels request failed with ${res.status}`);
        const levels = (await res.json()) as StockLevel[];
        setLow(levels.filter((l) => l.onHand < l.reorderAt));
      })
      .catch((err: Error) => {
        console.error('Failed to load stock levels:', err.message);
        setFailed(true);
      });
  }, []);
  if (failed) return <div className="banner">Stock levels are unavailable right now.</div>;
  if (!low || low.length === 0) return null;
  return <div className="banner">Low stock: {low.map((l) => `${l.drug} (${l.onHand} left)`).join(', ')}</div>;
}
