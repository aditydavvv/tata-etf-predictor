import { useMarketData } from '../hooks/useMarketData';
import { MarketDataContext } from '../hooks/useMarketDataContext.js';

export function MarketDataProvider({ children }) {
  const marketData = useMarketData();
  return (
    <MarketDataContext.Provider value={marketData}>
      {children}
    </MarketDataContext.Provider>
  );
}
