import { useState } from "react";
import { useListPairs, useToggleFavorite } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Star, TrendingUp, TrendingDown } from "lucide-react";
import { Link } from "wouter";

function BiasIndicator({ bias }: { bias?: string }) {
  if (bias === "bullish") return (
    <div className="flex items-center gap-1 text-emerald-400">
      <TrendingUp className="h-3 w-3" />
      <span className="text-xs">Bullish</span>
    </div>
  );
  if (bias === "bearish") return (
    <div className="flex items-center gap-1 text-red-400">
      <TrendingDown className="h-3 w-3" />
      <span className="text-xs">Bearish</span>
    </div>
  );
  return <span className="text-xs text-muted-foreground">Neutral</span>;
}

export function Pairs() {
  const [filter, setFilter] = useState<"all" | "majors" | "minors" | "favorites">("all");
  const { data: pairs, isLoading, refetch } = useListPairs(
    filter === "favorites" ? { favorites: true } : filter === "majors" ? { category: "major" } : filter === "minors" ? { category: "minor" } : {},
    { query: { refetchInterval: 15000 } }
  );
  const toggleFav = useToggleFavorite();

  function handleFav(e: React.MouseEvent, symbol: string) {
    e.preventDefault();
    e.stopPropagation();
    toggleFav.mutate({ symbol }, { onSuccess: () => refetch() });
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold font-mono">Pairs</h2>
        <div className="flex gap-2">
          {(["all", "majors", "minors", "favorites"] as const).map(f => (
            <Button key={f} size="sm" variant={filter === f ? "default" : "outline"}
              onClick={() => setFilter(f)} className="capitalize text-xs h-7">
              {f}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-2">{[...Array(7)].map((_, i) => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-2">
          {pairs?.map((pair) => {
            const isPos = (pair.change24hPct ?? 0) >= 0;
            const decimals = pair.symbol === "USDJPY" ? 3 : 5;
            return (
              <Link key={pair.symbol} href={`/pairs/${pair.symbol}`}>
                <Card className="bg-card border-border hover:border-primary/30 transition-all cursor-pointer">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button
                          onClick={(e) => handleFav(e, pair.symbol)}
                          className="text-muted-foreground hover:text-amber-400 transition-colors"
                        >
                          <Star className={`h-4 w-4 ${pair.isFavorite ? "fill-amber-400 text-amber-400" : ""}`} />
                        </button>
                        <div>
                          <p className="text-base font-mono font-bold">{pair.symbol}</p>
                          <p className="text-xs text-muted-foreground">{pair.name}</p>
                        </div>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="text-right">
                          <p className="text-lg font-mono font-semibold">{(pair.currentPrice ?? 0).toFixed(decimals)}</p>
                          <div className="flex items-center gap-1 justify-end">
                            <span className={`text-xs ${isPos ? "text-emerald-400" : "text-red-400"}`}>
                              {isPos ? "+" : ""}{(pair.change24hPct ?? 0).toFixed(2)}%
                            </span>
                          </div>
                        </div>

                        <div className="text-center">
                          <BiasIndicator bias={pair.sessionBias ?? undefined} />
                        </div>

                        <div className="flex gap-3 text-xs text-muted-foreground">
                          <div className="text-center">
                            <p className="font-semibold text-foreground">{pair.activeZones ?? 0}</p>
                            <p>Zones</p>
                          </div>
                          <div className="text-center">
                            <p className="font-semibold text-foreground">{pair.activeSignals ?? 0}</p>
                            <p>Signals</p>
                          </div>
                        </div>

                        <Badge variant="outline" className="text-xs capitalize">{pair.category}</Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
