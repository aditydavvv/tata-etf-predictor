# Silver ETF Predictor

A React dashboard for Tata Silver ETF (`TATSILV.NS`) that tracks live prices, order-book depth, and a daily directional signal with an accuracy log.

Live demo: https://aditydavvv.github.io/tata-etf-predictor/

## How it works

The site is a static bundle on GitHub Pages. Yahoo Finance and Groww don't send CORS headers, so a scheduled GitHub Actions workflow (`npm run fetch:prices`) pulls the data server-side and writes `public/prices.json` before `vite build`:

- 16 quotes (Indian and US ETFs, futures, FX, indices)
- 5 years of daily history for `TATSILV.NS`, `TATAGOLD.NS`, `SI=F`, `GC=F`, `USDINR=X`
- Tata Silver ETF buy/sell depth from Groww's embedded order book

The workflow runs every 20 minutes during NSE hours (04:00–10:00 UTC, Mon–Fri). On the client, `src/services/priceSnapshot.js` reads that snapshot, marks it stale after an hour, and never invents numbers when a feed is missing.

## Signals

`src/services/livePredictionService.js` combines three weighted votes into a score from -1 to +1:

1. **Order-book imbalance** — buyers vs sellers from the Groww snapshot
2. **5-session price momentum** — trailing return from daily closes
3. **Global events** — a curated event list scored against silver's historical reactions

`src/services/predictionEngine.js` journals one call per IST trading day, scores each against the next *final* close, and adjusts its bias, order-book weight, and confidence scale from the accumulated error. It seeds the track record with a 90-session walk-forward backfill using momentum only, so no future events leak into historical calls. Everything is stored in `localStorage`; there is no backend.

The app also has manual position tracking with exit/sell-signal rules (`src/services/positionAdvisor.js`).

## Run locally

```bash
npm ci
npm run fetch:prices   # generates public/prices.json
npm run dev            # Vite proxies /yahoo and /groww for local development
```

Other scripts: `npm run build`, `npm run lint`, `npm test`.

## Known limits

- Prices refresh only while the CI workflow runs; outside market hours the snapshot is deliberately stale and the UI says so.
- The daily signal is a heuristic with self-calibrating weights, not a trained ML model.
- Prediction history lives in the browser, so it resets if you clear site data or switch devices.
- For research/informational use only — not financial advice.
