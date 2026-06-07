import { useState } from "react";
import { useListSignals, useUpdateSignalStatus } from "@workspace/api-client-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

function DirectionBadge({ dir }: { dir: string }) {
  if (dir === "buy") return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">BUY</Badge>;
  return <Badge className="bg-red-500/20 text-red-400 border-red-500/30">SELL</Badge>;
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, string> = {
    active: "bg-blue-500/20 text-blue-400 border-blue-500/30",
    triggered: "bg-amber-500/20 text-amber-400 border-amber-500/30",
    cancelled: "bg-zinc-500/20 text-zinc-400 border-zinc-500/30",
    hit_tp: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
    hit_sl: "bg-red-500/20 text-red-400 border-red-500/30",
  };
  return <Badge className={`text-xs ${map[status] ?? map.active}`}>{status.replace("_", " ").toUpperCase()}</Badge>;
}

const SESSION_LABELS: Record<string, string> = { london: "🇬🇧 London", newyork: "🗽 New York", tokyo: "🗼 Tokyo", sydney: "🦘 Sydney" };

export function Signals() {
  const [statusFilter, setStatusFilter] = useState<string>("active");
  const { data: signals, isLoading, refetch } = useListSignals(
    statusFilter !== "all" ? { status: statusFilter as "active" | "triggered" | "cancelled" | "hit_tp" | "hit_sl" } : {},
    { query: { refetchInterval: 15000 } }
  );
  const updateStatus = useUpdateSignalStatus();
  const { toast } = useToast();

  function handleCancel(id: number) {
    updateStatus.mutate(
      { id, data: { status: "cancelled" } },
      {
        onSuccess: () => { toast({ title: "Signal cancelled" }); refetch(); },
        onError: () => toast({ title: "Failed to cancel signal", variant: "destructive" }),
      }
    );
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <h2 className="text-2xl font-bold font-mono">Signals</h2>
        <div className="flex gap-1 flex-wrap">
          {["all", "active", "triggered", "hit_tp", "hit_sl", "cancelled"].map(s => (
            <Button key={s} size="sm" variant={statusFilter === s ? "default" : "outline"}
              onClick={() => setStatusFilter(s)} className="text-xs h-7 capitalize">
              {s.replace("_", " ")}
            </Button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-36 rounded-xl" />)}</div>
      ) : (
        <div className="space-y-3">
          {signals?.map((sig) => {
            const decimals = sig.symbol === "USDJPY" ? 3 : 5;
            const confidence = sig.confidence ?? 0;
            const confColor = confidence >= 90 ? "text-emerald-400" : confidence >= 75 ? "text-amber-400" : "text-zinc-400";

            return (
              <Card key={sig.id} className="bg-card border-border">
                <CardContent className="p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-start gap-3">
                      <DirectionBadge dir={sig.direction} />
                      <div>
                        <p className="font-mono font-bold text-base">{sig.symbol}</p>
                        <div className="flex items-center gap-2 mt-0.5">
                          <StatusBadge status={sig.status} />
                          <span className="text-xs text-muted-foreground">{SESSION_LABELS[sig.session ?? ""] ?? sig.session}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-6">
                      <div className="grid grid-cols-3 gap-4 text-xs">
                        <div>
                          <p className="text-muted-foreground">Entry</p>
                          <p className="font-mono font-semibold">{(sig.entry ?? 0).toFixed(decimals)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Stop Loss</p>
                          <p className="font-mono font-semibold text-red-400">{(sig.stopLoss ?? 0).toFixed(decimals)}</p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">TP1</p>
                          <p className="font-mono font-semibold text-emerald-400">{(sig.takeProfit1 ?? 0).toFixed(decimals)}</p>
                        </div>
                      </div>

                      <div className="text-center border-l border-border pl-4">
                        <p className={`text-xl font-mono font-bold ${confColor}`}>{confidence}%</p>
                        <p className="text-xs text-muted-foreground">confidence</p>
                        <p className="text-xs text-muted-foreground mt-0.5">RR {sig.rrRatio?.toFixed(1)}</p>
                      </div>

                      {sig.status === "active" && (
                        <Button size="sm" variant="outline" className="text-xs h-7 text-red-400 hover:text-red-300"
                          onClick={() => handleCancel(sig.id)}>
                          Cancel
                        </Button>
                      )}
                    </div>
                  </div>

                  {sig.notes && (
                    <p className="text-xs text-muted-foreground mt-3 pt-3 border-t border-border line-clamp-2">{sig.notes}</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
          {signals?.length === 0 && (
            <div className="text-center py-16 text-muted-foreground">No signals found</div>
          )}
        </div>
      )}
    </div>
  );
}
