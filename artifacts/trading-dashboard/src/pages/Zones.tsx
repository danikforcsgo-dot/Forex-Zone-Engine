import { useState } from "react";
import { useListZones } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";

function ZoneTypeBadge({ type }: { type: string }) {
  if (type === "supply") return <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">Supply</Badge>;
  return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30 text-xs">Demand</Badge>;
}

function TargetIcon({ className }: { className?: string }) {
  return <svg className={className} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>;
}

export function Zones() {
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [tfFilter, setTfFilter] = useState<string>("all");

  const { data: zones, isLoading } = useListZones(
    {
      ...(typeFilter !== "all" ? { type: typeFilter as "supply" | "demand" } : {}),
      ...(tfFilter !== "all" ? { timeframe: tfFilter } : {}),
    },
    { query: { refetchInterval: 30000 } }
  );

  const probColor = (p: number) => p >= 90 ? "text-emerald-400" : p >= 75 ? "text-amber-400" : "text-zinc-400";

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold font-mono">Zones</h2>
        <div className="flex gap-2 flex-wrap">
          <div className="flex gap-1">
            {["all", "supply", "demand"].map(t => (
              <Button key={t} size="sm" variant={typeFilter === t ? "default" : "outline"}
                onClick={() => setTypeFilter(t)} className="capitalize text-xs h-7">
                {t}
              </Button>
            ))}
          </div>
          <div className="flex gap-1">
            {["all", "H4", "D1", "W1"].map(tf => (
              <Button key={tf} size="sm" variant={tfFilter === tf ? "default" : "outline"}
                onClick={() => setTfFilter(tf)} className="text-xs h-7">
                {tf}
              </Button>
            ))}
          </div>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-44 rounded-xl" />)}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {zones?.map((zone) => {
            const decimals = zone.symbol === "USDJPY" ? 3 : 5;
            return (
              <Card key={zone.id} className="bg-card border-border hover:border-primary/20 transition-all">
                <CardContent className="p-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="font-mono font-bold text-base">{zone.symbol}</p>
                      <div className="flex items-center gap-2 mt-0.5">
                        <ZoneTypeBadge type={zone.type} />
                        <Badge variant="outline" className="text-xs">{zone.timeframe}</Badge>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-lg font-mono font-bold ${probColor(zone.probabilityScore)}`}>{zone.probabilityScore}%</p>
                      <p className="text-xs text-muted-foreground">probability</p>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Progress value={zone.probabilityScore} className="h-1.5" />
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="bg-secondary/40 rounded p-2">
                      <p className="text-muted-foreground">High</p>
                      <p className="font-mono font-semibold">{zone.high.toFixed(decimals)}</p>
                    </div>
                    <div className="bg-secondary/40 rounded p-2">
                      <p className="text-muted-foreground">Low</p>
                      <p className="font-mono font-semibold">{zone.low.toFixed(decimals)}</p>
                    </div>
                  </div>

                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>Strength: <span className="text-foreground font-semibold">{zone.strength}</span></span>
                    <span>Tests: <span className="text-foreground font-semibold">{zone.testCount}</span></span>
                    <span>Age: <span className="text-foreground font-semibold">{zone.ageDays?.toFixed(1)}d</span></span>
                  </div>

                  {zone.pocPrice && (
                    <div className="text-xs text-muted-foreground">
                      POC: <span className="font-mono text-foreground">{zone.pocPrice.toFixed(decimals)}</span>
                      <span className="ml-2">HTF conf: <span className="text-foreground">{zone.htfConfluenceScore}</span></span>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {!isLoading && zones?.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <TargetIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
          <p>No zones found for current filters</p>
        </div>
      )}
    </div>
  );
}
