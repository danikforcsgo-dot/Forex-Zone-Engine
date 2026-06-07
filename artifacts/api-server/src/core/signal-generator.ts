import type { ZoneCandidate } from "./zone-engine.js";
import type { MarketStructureResult } from "./market-structure.js";
import type { Candle } from "./volume-profile.js";

export interface SignalCandidate {
  symbol: string;
  zoneId: number;
  direction: "buy" | "sell";
  entry: number;
  stopLoss: number;
  takeProfit1: number;
  takeProfit2: number;
  takeProfit3: number;
  rrRatio: number;
  confidence: number;
  session: string;
  notes: string;
}

interface SignalRules {
  minZoneProbability: number;
  minRRRatio: number;
  minConfidence: number;
  maxSpreadPips: number;
}

const DEFAULT_RULES: SignalRules = {
  minZoneProbability: 55,
  minRRRatio: 2.0,
  minConfidence: 50,
  maxSpreadPips: 3,
};

export class SignalGenerator {
  private rules: SignalRules;

  constructor(rules: Partial<SignalRules> = {}) {
    this.rules = { ...DEFAULT_RULES, ...rules };
  }

  generateSignal(
    zone: ZoneCandidate & { id: number },
    currentPrice: number,
    marketStructure: MarketStructureResult,
    candles: Candle[],
    session: string
  ): SignalCandidate | null {
    if (zone.probabilityScore < this.rules.minZoneProbability) return null;
    if (!this.isPriceNearZone(currentPrice, zone)) return null;
    if (!this.isAlignedWithStructure(zone, marketStructure)) return null;

    const direction = zone.type === "demand" ? "buy" : "sell";
    const { entry, stopLoss, rr } = this.calculateLevels(zone, candles, direction);
    if (rr < this.rules.minRRRatio) return null;

    const risk = Math.abs(entry - stopLoss);
    const takeProfit1 = direction === "buy" ? entry + risk * 2 : entry - risk * 2;
    const takeProfit2 = direction === "buy" ? entry + risk * 3 : entry - risk * 3;
    const takeProfit3 = direction === "buy" ? entry + risk * 5 : entry - risk * 5;

    const confidence = this.calculateConfidence(zone, marketStructure, candles);
    if (confidence < this.rules.minConfidence) return null;

    const notes = this.generateNotes(zone, marketStructure, direction);

    return {
      symbol: zone.symbol,
      zoneId: zone.id,
      direction,
      entry,
      stopLoss,
      takeProfit1,
      takeProfit2,
      takeProfit3,
      rrRatio: rr,
      confidence,
      session,
      notes,
    };
  }

  private isPriceNearZone(price: number, zone: ZoneCandidate): boolean {
    const buffer = (zone.high - zone.low) * 0.5;
    return price >= zone.low - buffer && price <= zone.high + buffer;
  }

  private isAlignedWithStructure(zone: ZoneCandidate, ms: MarketStructureResult): boolean {
    if (zone.type === "demand" && ms.trend === "uptrend") return true;
    if (zone.type === "supply" && ms.trend === "downtrend") return true;
    if (ms.trend === "ranging") return true;
    const confluenceCount = [...ms.bosLevels, ...ms.chochLevels].filter(l => {
      const mid = (zone.high + zone.low) / 2;
      return Math.abs(l.price - mid) / mid < 0.005;
    }).length;
    return confluenceCount > 0;
  }

  private calculateLevels(
    zone: ZoneCandidate,
    candles: Candle[],
    direction: "buy" | "sell"
  ): { entry: number; stopLoss: number; rr: number } {
    const recentLow = Math.min(...candles.slice(-5).map(c => c.low));
    const recentHigh = Math.max(...candles.slice(-5).map(c => c.high));

    if (direction === "buy") {
      const entry = zone.high;
      const stopLoss = zone.low - (zone.high - zone.low) * 0.1;
      const risk = Math.abs(entry - stopLoss);
      const rr = risk > 0 ? (recentHigh - entry) / risk : 0;
      return { entry, stopLoss, rr };
    } else {
      const entry = zone.low;
      const stopLoss = zone.high + (zone.high - zone.low) * 0.1;
      const risk = Math.abs(entry - stopLoss);
      const rr = risk > 0 ? (entry - recentLow) / risk : 0;
      return { entry, stopLoss, rr };
    }
  }

  private calculateConfidence(
    zone: ZoneCandidate,
    ms: MarketStructureResult,
    _candles: Candle[]
  ): number {
    let score = zone.probabilityScore * 0.5;
    if (ms.trend !== "ranging") score += 20;
    if (zone.htfConfluenceScore > 50) score += 15;
    if (zone.testCount === 0) score += 10;
    if (zone.ageDays < 7) score += 5;
    return Math.min(100, Math.max(0, score));
  }

  private generateNotes(zone: ZoneCandidate, ms: MarketStructureResult, direction: "buy" | "sell"): string {
    const parts: string[] = [];
    parts.push(`${zone.type.charAt(0).toUpperCase() + zone.type.slice(1)} zone on ${zone.timeframe}`);
    parts.push(`Strength: ${zone.strength.toFixed(0)}`);
    if (zone.htfConfluenceScore > 40) parts.push(`HTF confluence`);
    if (zone.pocPrice) parts.push(`POC at ${zone.pocPrice.toFixed(5)}`);
    if (ms.trend !== "ranging") parts.push(`Trend: ${ms.trend}`);
    parts.push(`Probability: ${zone.probabilityScore.toFixed(0)}%`);
    return parts.join(" | ");
  }
}

export function getCurrentSession(): string {
  const hour = new Date().getUTCHours();
  if (hour >= 0 && hour < 8) return "tokyo";
  if (hour >= 8 && hour < 16) return "london";
  if (hour >= 13 && hour < 22) return "newyork";
  if (hour >= 21 || hour < 2) return "sydney";
  return "london";
}

export function isKillZone(session: string): boolean {
  const hour = new Date().getUTCHours();
  switch (session) {
    case "london": return hour >= 8 && hour < 10;
    case "newyork": return hour >= 13 && hour < 15;
    case "tokyo": return hour >= 0 && hour < 2;
    case "sydney": return hour >= 21 && hour < 23;
    default: return false;
  }
}
