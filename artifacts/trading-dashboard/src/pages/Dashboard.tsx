import { useGetDashboardSummary, useListSessions } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { TrendingUp, TrendingDown, Minus, Target, Zap, BookOpen, Clock } from "lucide-react";
import { Link } from "wouter";

function SessionBadge({ bias }: { bias?: string }) {
  if (bias === "bullish") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Bullish</Badge>;
  if (bias === "bearish") return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">Bearish</Badge>;
  return <Badge className="bg-zinc-500/20 text-zinc-400 border-zinc-500/30">Neutral</Badge>;
}

function DirectionBadge({ dir }: { dir: string }) {
  if (dir === "buy") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">BUY</Badge>;
  return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">SELL</Badge>;
}

function ConfidenceDot({ confidence }: { confidence: number }) {
  const color = confidence >= 90 ? "bg-emerald-400" : confidence >= 75 ? "bg-amber-400" : "bg-zinc-400";
  return (
    <div className="flex items-center gap-1">
      <div className={`w-2 h-2 rounded-full ${color}`} />
      <span className="text-xs text-muted-foreground">{confidence}%</span>
    </div>
  );
}

function PriceChange({ pct }: { pct?: number }) {
  if (pct === undefined || pct === null) return null;
  const isPos = pct >= 0;
  return (
    <span className={`flex items-center gap-0.5 text-xs ${isPos ? "text-emerald-400" : "text-red-400"}`}>
      {isPos ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
      {isPos ? "+" : ""}{pct.toFixed(2)}%
    </span>
  );
}

export function Dashboard() {
  const { data: summary, isLoading } = useGetDashboardSummary({ query: { refetchInterval: 30000 } });
  const { data: sessions } = useListSessions({ query: { refetchInterval: 60000 } });

  if (isLoading) {
    return (
      <div className="p-6 space-y-6">
        <h2 className="text-2xl font-bold font-mono">Dashboard</h2>
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const s = summary;

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold font-mono">Dashboard</h2>
        {s?.currentSession && (
          <div className="flex items-center gap-2 text-sm">
            <div className={`w-2 h-2 rounded-full ${s.currentSession.isKillZone ? "bg-amber-400 animate-pulse" : "bg-emerald-400"}`} />
            <span className="text-muted-foreground">{s.currentSession.displayName} Session</span>
            {s.currentSession.isKillZone && <Badge className="bg-amber-500/20 text-amber-400 border-amber-500/30 text-xs">Kill Zone</Badge>}
          </div>
        )}
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-border">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Active Pairs</p>
                <p className="text-3xl font-bold font-mono mt-1">{s?.totalPairs ?? 0}</p>
              </div>
              <div className="bg-primary/10 p-2 rounded-lg"><Target className="h-5 w-5 text-primary" /></div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Active Zones</p>
                <p className="text-3xl font-bold font-mono mt-1">{s?.activeZones ?? 0}</p>
                <p className="text-xs text-muted-foreground mt-1">{s?.highProbabilityZones ?? 0} high probability</p>
              </div>
              <div className="bg-blue-500/10 p-2 rounded-lg"><Target className="h-5 w-5 text-blue-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Active Signals</p>
                <p className="text-3xl font-bold font-mono mt-1">{s?.activeSignals ?? 0}</p>
              </div>
              <div className="bg-amber-500/10 p-2 rounded-lg"><Zap className="h-5 w-5 text-amber-400" /></div>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-card border-border">
          <CardContent className="pt-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-xs text-muted-foreground font-medium">Win Rate</p>
                <p className="text-3xl font-bold font-mono mt-1 text-emerald-400">{s?.journalStats?.winRate?.toFixed(0) ?? 0}%</p>
                <p className="text-xs text-muted-foreground mt-1">{s?.journalStats?.totalTrades ?? 0} trades</p>
              </div>
              <div className="bg-emerald-500/10 p-2 rounded-lg"><BookOpen className="h-5 w-5 text-emerald-400" /></div>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Top Pairs */}
        <Card className="bg-card border-border lg:col-span-2">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold font-mono">Top Pairs</CardTitle>
              <Link href="/pairs" className="text-xs text-primary hover:underline">View all</Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {s?.topPairs?.map((pair: Record<string, unknown>) => (
                <Link href={`/pairs/${pair.symbol}`} key={String(pair.symbol)}>
                  <div className="flex items-center justify-between p-3 rounded-lg hover:bg-secondary/50 transition-colors cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div>
                        <p className="text-sm font-mono font-semibold">{String(pair.symbol)}</p>
                        <p className="text-xs text-muted-foreground">{String(pair.name)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-sm font-mono">{Number(pair.currentPrice).toFixed(pair.symbol === "USDJPY" ? 3 : 5)}</p>
                        <PriceChange pct={Number(pair.change24hPct)} />
                      </div>
                      <SessionBadge bias={String(pair.sessionBias)} />
                      <div className="text-xs text-muted-foreground text-right">
                        <div>{Number(pair.activeZones)} zones</div>
                        <div>{Number(pair.activeSignals)} signals</div>
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Sessions */}
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold font-mono flex items-center gap-2">
              <Clock className="h-4 w-4" /> Sessions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {sessions?.map((session: Record<string, unknown>) => (
                <div key={String(session.name)} className={`p-3 rounded-lg border ${session.isActive ? "border-primary/30 bg-primary/5" : "border-border"}`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full`} style={{ backgroundColor: String(session.color) }} />
                      <span className="text-sm font-medium">{String(session.displayName)}</span>
                    </div>
                    {session.isActive && <Badge className="text-xs bg-primary/20 text-primary border-primary/30">Active</Badge>}
                    {session.isKillZone && <Badge className="text-xs bg-amber-500/20 text-amber-400 border-amber-500/30">KZ</Badge>}
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{String(session.killZoneStart)}:00 - {String(session.killZoneEnd)}:00 UTC</p>
                  <div className="flex gap-1 mt-2 flex-wrap">
                    {(session.pairs as string[]).map((p: string) => (
                      <span key={p} className="text-xs bg-secondary px-1.5 py-0.5 rounded font-mono">{p}</span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Recent Signals */}
      <Card className="bg-card border-border">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-semibold font-mono">Recent Signals</CardTitle>
            <Link href="/signals" className="text-xs text-primary hover:underline">View all</Link>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {s?.recentSignals?.map((sig: Record<string, unknown>) => (
              <div key={Number(sig.id)} className="flex items-center justify-between p-3 rounded-lg border border-border">
                <div className="flex items-center gap-3">
                  <DirectionBadge dir={String(sig.direction)} />
                  <div>
                    <p className="text-sm font-mono font-semibold">{String(sig.symbol)}</p>
                    <p className="text-xs text-muted-foreground">Entry: {Number(sig.entry).toFixed(sig.symbol === "USDJPY" ? 3 : 5)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right text-xs text-muted-foreground">
                    <div>RR: {Number(sig.rrRatio).toFixed(1)}</div>
                    <div className="uppercase">{String(sig.session)}</div>
                  </div>
                  <ConfidenceDot confidence={Number(sig.confidence)} />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Journal Summary */}
      {s?.journalStats && (
        <Card className="bg-card border-border">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="text-sm font-semibold font-mono">Performance Summary</CardTitle>
              <Link href="/journal" className="text-xs text-primary hover:underline">View journal</Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-secondary/30 rounded-lg">
                <p className="text-2xl font-bold font-mono text-emerald-400">{s.journalStats.wins}</p>
                <p className="text-xs text-muted-foreground mt-1">Wins</p>
              </div>
              <div className="text-center p-3 bg-secondary/30 rounded-lg">
                <p className="text-2xl font-bold font-mono text-red-400">{s.journalStats.losses}</p>
                <p className="text-xs text-muted-foreground mt-1">Losses</p>
              </div>
              <div className="text-center p-3 bg-secondary/30 rounded-lg">
                <p className="text-2xl font-bold font-mono">{s.journalStats.totalPnlPips} pips</p>
                <p className="text-xs text-muted-foreground mt-1">Total P&L</p>
              </div>
              <div className="text-center p-3 bg-secondary/30 rounded-lg">
                <p className="text-2xl font-bold font-mono">{Number(s.journalStats.avgRR).toFixed(2)}</p>
                <p className="text-xs text-muted-foreground mt-1">Avg RR</p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
