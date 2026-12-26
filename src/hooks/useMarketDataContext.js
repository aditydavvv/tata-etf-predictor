import { createContext, useContext } from 'react';

export const MarketDataContext = createContext(null);

export function useMarketDataContext() {
  const ctx = useContext(MarketDataContext);
  if (!ctx) throw new Error('useMarketDataContext must be used within MarketDataProvider');
  return ctx;
}
