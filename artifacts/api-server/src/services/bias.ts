import { generateCandles } from "./market-data.js";
import { analyzeMarketStructure } from "../core/market-structure.js";

type Bias = "bullish" | "bearish" | "neutral";

function determineBias(candles: ReturnType<typeof generateCandles>): Bias {
  if (candles.length < 10) return "neutral";
  const ema20 = calcEMA(candles.map(c => c.close), 20);
  const last = candles[candles.length - 1]!;
  const prevEma = ema20[ema20.length - 5] ?? 0;
  const lastEma = ema20[ema20.length - 1] ?? 0;
  const structure = analyzeMarketStructure(candles);
  if (structure.trend === "uptrend" && last.close > lastEma && lastEma > prevEma) return "bullish";
  if (structure.trend === "downtrend" && last.close < lastEma && lastEma < prevEma) return "bearish";
  if (last.close > lastEma * 1.001) return "bullish";
  if (last.close < lastEma * 0.999) return "bearish";
  return "neutral";
}

function calcEMA(prices: number[], period: number): number[] {
  if (prices.length < period) return prices;
  const k = 2 / (period + 1);
  const ema: number[] = [prices.slice(0, period).reduce((a, b) => a + b, 0) / period];
  for (let i = period; i < prices.length; i++) {
    ema.push(prices[i]! * k + ema[ema.length - 1]! * (1 - k));
  }
  return ema;
}

export function calculateMarketBias(symbol: string) {
  const dailyCandles = generateCandles(symbol, 30, 24);
  const h4Candles = generateCandles(symbol, 50, 4);
  const sessionCandles = generateCandles(symbol, 8, 1);

  const dailyBias = determineBias(dailyCandles);
  const h4Bias = determineBias(h4Candles);
  const sessionBias = determineBias(sessionCandles);

  const biasWeights = { bullish: 0, bearish: 0, neutral: 0 };
  biasWeights[dailyBias] += 3;
  biasWeights[h4Bias] += 2;
  biasWeights[sessionBias] += 1;

  let overallBias: Bias = "neutral";
  if (biasWeights.bullish > biasWeights.bearish && biasWeights.bullish > biasWeights.neutral) overallBias = "bullish";
  else if (biasWeights.bearish > biasWeights.bullish && biasWeights.bearish > biasWeights.neutral) overallBias = "bearish";

  const maxWeight = Math.max(biasWeights.bullish, biasWeights.bearish);
  const strength = Math.min(100, (maxWeight / 6) * 100);

  const lastCandles = h4Candles.slice(-5);
  const keyLevel = lastCandles.length
    ? parseFloat(((Math.max(...lastCandles.map(c => c.high)) + Math.min(...lastCandles.map(c => c.low))) / 2).toFixed(5))
    : null;

  const descriptions: Record<Bias, string> = {
    bullish: `${symbol} showing bullish bias: D1 momentum up, H4 structure bullish. Looking for demand zones.`,
    bearish: `${symbol} showing bearish bias: D1 momentum down, H4 structure bearish. Looking for supply zones.`,
    neutral: `${symbol} in consolidation. No clear directional bias. Wait for breakout confirmation.`,
  };

  return {
    symbol,
    overallBias,
    dailyBias,
    h4Bias,
    sessionBias,
    strength: parseFloat(strength.toFixed(1)),
    description: descriptions[overallBias],
    keyLevel,
  };
}
