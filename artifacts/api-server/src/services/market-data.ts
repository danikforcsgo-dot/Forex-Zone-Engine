import type { Candle } from "../core/volume-profile.js";

const PAIRS_CONFIG: Record<string, { name: string; category: string; basePrice: number; pip: number }> = {
  EURUSD: { name: "Euro / US Dollar", category: "major", basePrice: 1.0850, pip: 0.0001 },
  GBPUSD: { name: "British Pound / US Dollar", category: "major", basePrice: 1.2710, pip: 0.0001 },
  USDJPY: { name: "US Dollar / Japanese Yen", category: "major", basePrice: 149.50, pip: 0.01 },
  USDCHF: { name: "US Dollar / Swiss Franc", category: "major", basePrice: 0.9010, pip: 0.0001 },
  AUDUSD: { name: "Australian Dollar / US Dollar", category: "major", basePrice: 0.6530, pip: 0.0001 },
  NZDUSD: { name: "New Zealand Dollar / US Dollar", category: "minor", basePrice: 0.6010, pip: 0.0001 },
  USDCAD: { name: "US Dollar / Canadian Dollar", category: "major", basePrice: 1.3650, pip: 0.0001 },
};

function seededRandom(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 1664525 + 1013904223) & 0xffffffff;
    return (s >>> 0) / 0xffffffff;
  };
}

export function generateCandles(symbol: string, count: number = 100, timeframeHours: number = 4): Candle[] {
  const config = PAIRS_CONFIG[symbol];
  if (!config) return [];

  const rand = seededRandom(symbol.charCodeAt(0) * 31 + symbol.charCodeAt(1) * 7);
  const candles: Candle[] = [];
  let price = config.basePrice;
  const now = Date.now();
  const tfMs = timeframeHours * 60 * 60 * 1000;

  for (let i = count; i >= 0; i--) {
    const timestamp = new Date(now - i * tfMs).toISOString();
    const volatility = config.pip * 20;
    const drift = (rand() - 0.495) * volatility * 2;
    const range = volatility * (0.5 + rand() * 1.5);
    const open = price;
    const close = open + drift;
    const high = Math.max(open, close) + range * rand();
    const low = Math.min(open, close) - range * rand();
    const volume = 1000 + rand() * 9000;

    candles.push({
      timestamp,
      open: parseFloat(open.toFixed(5)),
      high: parseFloat(high.toFixed(5)),
      low: parseFloat(Math.max(0.001, low).toFixed(5)),
      close: parseFloat(close.toFixed(5)),
      volume: parseFloat(volume.toFixed(2)),
    });
    price = close;
  }
  return candles;
}

export function getCurrentPrice(symbol: string): number {
  const config = PAIRS_CONFIG[symbol];
  if (!config) return 0;
  const candles = generateCandles(symbol, 5, 1);
  return candles[candles.length - 1]?.close ?? config.basePrice;
}

export function get24hChange(symbol: string): { change: number; pct: number } {
  const config = PAIRS_CONFIG[symbol];
  if (!config) return { change: 0, pct: 0 };
  const candles = generateCandles(symbol, 24, 1);
  if (candles.length < 2) return { change: 0, pct: 0 };
  const open = candles[0]!.open;
  const close = candles[candles.length - 1]!.close;
  const change = close - open;
  const pct = (change / open) * 100;
  return { change: parseFloat(change.toFixed(5)), pct: parseFloat(pct.toFixed(3)) };
}

export function getPairsConfig() {
  return PAIRS_CONFIG;
}

export function getSessionBias(symbol: string): "bullish" | "bearish" | "neutral" {
  const rand = seededRandom(symbol.charCodeAt(0) + Math.floor(Date.now() / (1000 * 60 * 60 * 4)));
  const r = rand();
  if (r < 0.35) return "bullish";
  if (r < 0.65) return "bearish";
  return "neutral";
}
