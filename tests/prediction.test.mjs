import test from 'node:test';
import assert from 'node:assert/strict';
import { parseGrowwMarketDepth } from '../scripts/fetchPrices.mjs';
import { computeLivePrediction } from '../src/services/livePredictionService.js';

const growwHtml = `...metadata...{"shortName":"TATSILV","bseScriptCode":"590161"}...
"livePriceData":{"590161":{"close":14.04,"cumulativeBuyQty":98389,"cumulativeSellQty":83130,"dayChange":0.38,"dayChangePerc":2.707,"ltp":14.42,"volume":445216},
"TATSILV":{"close":14.04,"cumulativeBuyQty":0,"cumulativeSellQty":105194,"dayChange":0.38,"dayChangePerc":2.707,"ltp":14.42}}`;

test('reads the two-sided Groww order book rather than the zero-buy ticker row', () => {
  const depth = parseGrowwMarketDepth(growwHtml, {
    ticker: 'TATSILV',
    symbol: 'TATSILV.NS',
    name: 'Tata Silver ETF'
  });

  assert.ok(depth);
  assert.equal(depth.buyers, 98389);
  assert.equal(depth.sellers, 83130);
  assert.equal(depth.buyPct, 54.2);
  assert.equal(depth.sellPct, 45.8);
  assert.equal(depth.sentiment, 'buyers');
  assert.equal(depth.price, 14.42);
});

test('returns null when no usable order book is present', () => {
  assert.equal(parseGrowwMarketDepth('<html></html>', {
    ticker: 'TATSILV', symbol: 'TATSILV.NS', name: 'Tata Silver ETF'
  }), null);
});

test('prediction needs at least one input', () => {
  const prediction = computeLivePrediction({ marketDepth: null, events: [], history: [] });
  assert.equal(prediction.hasData, false);
  assert.equal(prediction.direction, 'neutral');
});

test('order-book pressure drives the direction', () => {
  const buyers = computeLivePrediction({
    marketDepth: { total: 1000, buyPct: 80, sellPct: 20, ratio: 4 },
    events: [],
    history: []
  });
  const sellers = computeLivePrediction({
    marketDepth: { total: 1000, buyPct: 20, sellPct: 80, ratio: 0.25 },
    events: [],
    history: []
  });

  assert.equal(buyers.direction, 'positive');
  assert.equal(sellers.direction, 'negative');
  assert.ok(buyers.confidence >= 30 && buyers.confidence <= 94);
});
