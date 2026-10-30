import { fetchResilient } from '../utils/fetchResilient';
import { loadSnapshot, getMarketDepth } from './priceSnapshot.js';

const GROWW_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.DEV) ? '/groww' : 'https://www.groww.in';

const ETF_PAGES = {
  'tata-silver-etf': { path: '/etfs/tata-silver-exchange-traded-fund', name: 'Tata Silver ETF', symbol: 'TATSILV' }
};

export async function fetchMarketDepth(etfType) {
  const config = ETF_PAGES[etfType];
  if (!config) return null;

  // CI bakes the Groww order book into prices.json because groww.in sends no
  // CORS headers and the public relays are unreliable.
  await loadSnapshot();
  const snapshotted = getMarketDepth(`${config.symbol}.NS`);
  if (snapshotted) {
    return { ...snapshotted, source: snapshotted.source || 'Groww (CI snapshot)' };
  }

  try {
    const response = await fetchResilient(`${GROWW_BASE}${config.path}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const html = await response.text();

    // Groww lists several ETFs on one page; scope the match to this symbol so
    // another fund's book is never shown under TATSILV.
    const symbolIndex = html.indexOf(`"${config.symbol}":{`);
    const scoped = symbolIndex >= 0 ? html.slice(symbolIndex) : html;

    const jsonPattern = /\{"close"[^}]*"cumulativeBuyQty":\d+[^}]*"cumulativeSellQty":\d+[^}]*\}/g;
    const matches = scoped.match(jsonPattern) || [];

    for (const match of matches) {
      try {
        const data = JSON.parse(match);
        const buy = data.cumulativeBuyQty || 0;
        const sell = data.cumulativeSellQty || 0;
        const total = buy + sell;

        if (total > 0) {
          const buyPct = (buy / total) * 100;
          const sellPct = (sell / total) * 100;
          const ratio = sell > 0 ? buy / sell : buy > 0 ? Infinity : 0;

          let sentiment;
          if (ratio > 1.2) sentiment = 'strong-buyers';
          else if (ratio > 1.05) sentiment = 'buyers';
          else if (ratio > 0.95) sentiment = 'neutral';
          else if (ratio > 0.8) sentiment = 'sellers';
          else sentiment = 'strong-sellers';

          return {
            symbol: config.symbol,
            name: config.name,
            buyers: buy,
            sellers: sell,
            total,
            buyPct: parseFloat(buyPct.toFixed(1)),
            sellPct: parseFloat(sellPct.toFixed(1)),
            ratio: parseFloat(ratio.toFixed(2)),
            sentiment,
            price: data.close,
            dayChange: data.dayChange,
            dayChangePerc: data.dayChangePerc,
            lastUpdated: new Date().toISOString()
          };
        }
      } catch {
        continue;
      }
    }

    return null;
  } catch (error) {
    console.error(`Failed to fetch market depth for ${etfType}:`, error);
    return null;
  }
}
