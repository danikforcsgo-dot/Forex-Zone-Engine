import type { Candle } from "./volume-profile.js";

export interface StructureLevel {
  price: number;
  type: "bos" | "choch";
  direction: "bullish" | "bearish";
  timestamp: string;
  broken: boolean;
}

export interface LiquidityLevel {
  price: number;
  type: "equal_highs" | "equal_lows" | "swing_high" | "swing_low" | "round_number";
  strength: number;
  swept: boolean;
}

export interface MarketStructureResult {
  trend: "uptrend" | "downtrend" | "ranging";
  bosLevels: StructureLevel[];
  chochLevels: StructureLevel[];
  liquidityLevels: LiquidityLevel[];
}

const SWING_LOOKBACK = 5;
const EQUAL_LEVEL_TOLERANCE = 0.0005;

function findSwingHighs(candles: Candle[]): Array<{ price: number; idx: number; timestamp: string }> {
  const swings: Array<{ price: number; idx: number; timestamp: string }> = [];
  for (let i = SWING_LOOKBACK; i < candles.length - SWING_LOOKBACK; i++) {
    const current = candles[i]!;
    let isHigh = true;
    for (let j = i - SWING_LOOKBACK; j <= i + SWING_LOOKBACK; j++) {
      if (j !== i && candles[j] && candles[j]!.high >= current.high) { isHigh = false; break; }
    }
    if (isHigh) swings.push({ price: current.high, idx: i, timestamp: current.timestamp });
  }
  return swings;
}

function findSwingLows(candles: Candle[]): Array<{ price: number; idx: number; timestamp: string }> {
  const swings: Array<{ price: number; idx: number; timestamp: string }> = [];
  for (let i = SWING_LOOKBACK; i < candles.length - SWING_LOOKBACK; i++) {
    const current = candles[i]!;
    let isLow = true;
    for (let j = i - SWING_LOOKBACK; j <= i + SWING_LOOKBACK; j++) {
      if (j !== i && candles[j] && candles[j]!.low <= current.low) { isLow = false; break; }
    }
    if (isLow) swings.push({ price: current.low, idx: i, timestamp: current.timestamp });
  }
  return swings;
}

export function analyzeMarketStructure(candles: Candle[]): MarketStructureResult {
  if (candles.length < 20) {
    return { trend: "ranging", bosLevels: [], chochLevels: [], liquidityLevels: [] };
  }

  const swingHighs = findSwingHighs(candles);
  const swingLows = findSwingLows(candles);
  const bosLevels: StructureLevel[] = [];
  const chochLevels: StructureLevel[] = [];

  for (let i = 1; i < swingHighs.length; i++) {
    const prev = swingHighs[i - 1]!;
    const curr = swingHighs[i]!;
    const lastCandles = candles.slice(prev.idx, curr.idx + 1);
    const closedAbove = lastCandles.some(c => c.close > prev.price);
    if (closedAbove) {
      bosLevels.push({ price: prev.price, type: "bos", direction: "bullish", timestamp: curr.timestamp, broken: true });
    }
  }

  for (let i = 1; i < swingLows.length; i++) {
    const prev = swingLows[i - 1]!;
    const curr = swingLows[i]!;
    const lastCandles = candles.slice(prev.idx, curr.idx + 1);
    const closedBelow = lastCandles.some(c => c.close < prev.price);
    if (closedBelow) {
      bosLevels.push({ price: prev.price, type: "bos", direction: "bearish", timestamp: curr.timestamp, broken: true });
    }
  }

  if (swingHighs.length >= 2 && swingLows.length >= 2) {
    const lastHigh = swingHighs[swingHighs.length - 1];
    const prevHigh = swingHighs[swingHighs.length - 2];
    const lastLow = swingLows[swingLows.length - 1];
    const prevLow = swingLows[swingLows.length - 2];

    if (lastHigh && prevHigh && lastLow && lastHigh.price < prevHigh.price && lastLow.price < (prevLow?.price ?? Infinity)) {
      chochLevels.push({ price: lastHigh.price, type: "choch", direction: "bearish", timestamp: lastHigh.timestamp, broken: false });
    }
    if (lastLow && prevLow && lastHigh && lastLow.price > prevLow.price && lastHigh.price > (prevHigh?.price ?? 0)) {
      chochLevels.push({ price: lastLow.price, type: "choch", direction: "bullish", timestamp: lastLow.timestamp, broken: false });
    }
  }

  const liquidityLevels: LiquidityLevel[] = [];

  for (const sh of swingHighs.slice(-10)) {
    const nearEqual = swingHighs.filter(s => s !== sh && Math.abs(s.price - sh.price) / sh.price < EQUAL_LEVEL_TOLERANCE);
    if (nearEqual.length >= 1) {
      liquidityLevels.push({ price: sh.price, type: "equal_highs", strength: 80 + nearEqual.length * 5, swept: false });
    } else {
      liquidityLevels.push({ price: sh.price, type: "swing_high", strength: 60, swept: false });
    }
  }

  for (const sl of swingLows.slice(-10)) {
    const nearEqual = swingLows.filter(s => s !== sl && Math.abs(s.price - sl.price) / sl.price < EQUAL_LEVEL_TOLERANCE);
    if (nearEqual.length >= 1) {
      liquidityLevels.push({ price: sl.price, type: "equal_lows", strength: 80 + nearEqual.length * 5, swept: false });
    } else {
      liquidityLevels.push({ price: sl.price, type: "swing_low", strength: 60, swept: false });
    }
  }

  const price = candles[candles.length - 1]?.close ?? 0;
  const roundLevels = [
    Math.round(price * 10) / 10,
    Math.round(price * 100) / 100,
    Math.ceil(price * 100) / 100,
  ];
  for (const rp of roundLevels) {
    liquidityLevels.push({ price: rp, type: "round_number", strength: 70, swept: false });
  }

  const trend = determineTrend(swingHighs, swingLows);

  return {
    trend,
    bosLevels: bosLevels.slice(-6),
    chochLevels: chochLevels.slice(-4),
    liquidityLevels: liquidityLevels.slice(0, 15),
  };
}

function determineTrend(
  swingHighs: Array<{ price: number }>,
  swingLows: Array<{ price: number }>
): "uptrend" | "downtrend" | "ranging" {
  if (swingHighs.length < 2 || swingLows.length < 2) return "ranging";
  const higherHighs = swingHighs[swingHighs.length - 1]!.price > swingHighs[swingHighs.length - 2]!.price;
  const higherLows = swingLows[swingLows.length - 1]!.price > swingLows[swingLows.length - 2]!.price;
  const lowerHighs = swingHighs[swingHighs.length - 1]!.price < swingHighs[swingHighs.length - 2]!.price;
  const lowerLows = swingLows[swingLows.length - 1]!.price < swingLows[swingLows.length - 2]!.price;
  if (higherHighs && higherLows) return "uptrend";
  if (lowerHighs && lowerLows) return "downtrend";
  return "ranging";
}
