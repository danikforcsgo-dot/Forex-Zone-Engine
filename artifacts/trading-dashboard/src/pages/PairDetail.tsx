import { useRoute } from "wouter";
import { useGetPair, useGetPairBias, useGetPairSignals } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, ArrowLeft } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

function BiasArrow({ bias }: { bias?: string }) {
  if (bias === "bullish") return <div className="flex items-center gap-1 text-emerald-400"><TrendingUp className="h-5 w-5" /><span className="font-semibold">Bullish</span></div>;
  if (bias === "bearish") return <div className="flex items-center gap-1 text-red-400"><TrendingDown className="h-5 w-5" /><span className="font-semibold">Bearish</span></div>;
  return <span className="text-muted-foreground">Neutral</span>;
}

function DirectionBadge({ dir }: { dir: string }) {
  if (dir === "buy") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">BUY</Badge>;
  return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">SELL</Badge>;
}

export function PairDetail() {
  const [, params] = useRoute("/pairs/:symbol");
  const symbol = params?.symbol ?? "";

  const { data, isLoading } = useGetPair(symbol, { query: { refetchInterval: 30000 } });
  const { data: bias } = useGetPairBias(symbol);
  const { data: signals } = useGetPairSignals(symbol);

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-3 gap-4">
          {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (!data) return <div className="p-6 text-muted-foreground">Pair not found</div>;

  const pair = data.pair;
  const zones = data.zones ?? [];
  const decimals = symbol === "USDJPY" ? 3 : 5;
  const isPos = (pair?.change24hPct ?? 0) >= 0;

  const supplyZones = zones.filter((z: Record<string, unknown>) => z.type === "supply");
  const demandZones = zones.filter((z: Record<string, unknown>) => z.type === "demand");

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link href="/pairs">
          <Button size="sm" variant="ghost" className="h-8 w-8 p-0"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold font-mono">{pair?.symbol}</h2>
            <span className={`text-2xl font-mono font-semibold ${isPos ? "text-emerald-400" : "text-red-400"}`}>
              {(pair?.currentPrice ?? 0).toFixed(decimals)}
            </span>
            <span className={`text-sm ${isPos ? "text-emerald-400" : "text-red-400"}`}>
              {isPos ? "+" : ""}{(pair?.change24hPct ?? 0).toFixed(2)}%
            </span>
          </div>
          <p className="text-muted-foreground text-sm mt-0.5">{pair?.name}</p>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Session Bias</p>
            <div className="mt-1"><BiasArrow bias={pair?.sessionBias ?? undefined} /></div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Spread</p>
            <p className="text-2xl font-mono font-bold mt-1">{pair?.spread}</p>
            <p className="text-xs text-muted-foreground">pips</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Active Zones</p>
            <p className="text-2xl font-mono font-bold mt-1">{zones.length}</p>
            <p className="text-xs text-muted-foreground">{supplyZones.length} supply · {demandZones.length} demand</p>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="p-4">
            <p className="text-xs text-muted-foreground">Active Signals</p>
            <p className="text-2xl font-mono font-bold mt-1">{pair?.activeSignals ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      {/* Market Bias Detail */}
      {bias && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-mono">Market Bias Analysis</CardTitle></CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
              <div>
                <p className="text-muted-foreground mb-1">Overall</p>
                <BiasArrow bias={(bias as Record<string, unknown>).overallBias as string} />
              </div>
              <div>
                <p className="text-muted-foreground mb-1">D1 Bias</p>
                <p className="font-semibold capitalize">{String((bias as Record<string, unknown>).d1Bias)}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">H4 Bias</p>
                <p className="font-semibold capitalize">{String((bias as Record<string, unknown>).h4Bias)}</p>
              </div>
              <div>
                <p className="text-muted-foreground mb-1">H1 Bias</p>
                <p className="font-semibold capitalize">{String((bias as Record<string, unknown>).h1Bias)}</p>
              </div>
            </div>
            {(bias as Record<string, unknown>).confluenceScore !== undefined && (
              <div className="mt-3 space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>Confluence Score</span>
                  <span>{Number((bias as Record<string, unknown>).confluenceScore)}/100</span>
                </div>
                <Progress value={Number((bias as Record<string, unknown>).confluenceScore)} className="h-1.5" />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Zones Split */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-red-400">Supply Zones ({supplyZones.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {supplyZones.map((zone: Record<string, unknown>) => (
              <div key={Number(zone.id)} className="flex items-center justify-between p-2 bg-red-500/5 border border-red-500/20 rounded-lg text-xs">
                <div>
                  <span className="font-mono font-semibold">{Number(zone.high).toFixed(decimals)} – {Number(zone.low).toFixed(decimals)}</span>
                  <span className="ml-2 text-muted-foreground">{String(zone.timeframe)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Str: {Number(zone.strength)}</span>
                  <span className="text-red-400 font-semibold">{Number(zone.probabilityScore)}%</span>
                </div>
              </div>
            ))}
            {supplyZones.length === 0 && <p className="text-xs text-muted-foreground text-center py-3">No supply zones</p>}
          </CardContent>
        </Card>

        <Card className="bg-card border-border">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-mono text-emerald-400">Demand Zones ({demandZones.length})</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {demandZones.map((zone: Record<string, unknown>) => (
              <div key={Number(zone.id)} className="flex items-center justify-between p-2 bg-emerald-500/5 border border-emerald-500/20 rounded-lg text-xs">
                <div>
                  <span className="font-mono font-semibold">{Number(zone.high).toFixed(decimals)} – {Number(zone.low).toFixed(decimals)}</span>
                  <span className="ml-2 text-muted-foreground">{String(zone.timeframe)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-muted-foreground">Str: {Number(zone.strength)}</span>
                  <span className="text-emerald-400 font-semibold">{Number(zone.probabilityScore)}%</span>
                </div>
              </div>
            ))}
            {demandZones.length === 0 && <p className="text-xs text-muted-foreground text-center py-3">No demand zones</p>}
          </CardContent>
        </Card>
      </div>

      {/* Signals */}
      {signals && signals.length > 0 && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-2"><CardTitle className="text-sm font-mono">Signals for {symbol}</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {signals.map((sig: Record<string, unknown>) => (
              <div key={Number(sig.id)} className="flex items-center justify-between p-3 border border-border rounded-lg">
                <div className="flex items-center gap-3">
                  <DirectionBadge dir={String(sig.direction)} />
                  <div className="text-xs">
                    <span className="font-mono">Entry: {Number(sig.entry).toFixed(decimals)}</span>
                    <span className="text-muted-foreground ml-2">SL: {Number(sig.stopLoss).toFixed(decimals)}</span>
                    <span className="text-muted-foreground ml-2">TP: {Number(sig.takeProfit1).toFixed(decimals)}</span>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <p className="font-semibold">{Number(sig.confidence)}% confidence</p>
                  <p className="text-muted-foreground">RR {Number(sig.rrRatio).toFixed(1)}</p>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
